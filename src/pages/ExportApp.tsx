/**
 * [INPUT]: depends on react, react-konva, editor/asset/font stores, buildExportPlan, stageCapture, fonts, LayerNode, assertPngExportDimensions, and encodeCompliantSlideDataUrl/getExportFileExtension from @/utils/export
 * [OUTPUT]: exports ExportApp component and ExportConfig/ExportResult window contract types
 * [POS]: headless Playwright CLI export renderer in src/pages/; mounted by src/main.tsx when window.__EXPORT_CONFIG__ is injected, applies store-compliant PNG/JPEG/byte-cap encoding, and reports results or errors via window.__EXPORT_* globals
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Stage, Layer } from 'react-konva'
import type Konva from 'konva'
import { useEditorStore } from '@/store'
import { useAssetStore } from '@/store/assets'
import { useFontStore } from '@/store/fontStore'
import { getProjectBaseFormat } from '@/utils/canvasFormats'
import { buildExportPlan, type ExportPlanBatch } from '@/utils/exportPlan'
import { acquireCaptureLock, waitForStage, waitForStageCaptureReady } from '@/utils/stageCapture'
import { loadGoogleFonts, registerCustomFonts } from '@/utils/fonts'
import { LayerNode } from '@/components/canvas/LayerNode'
import { assertPngExportDimensions } from '@/utils/pngIntegrity'
import {
  encodeCompliantSlideDataUrl,
  getExportFileExtension,
  type ExportEncodeOptions,
  type ExportImageFormat,
  type ExportMaxBytesPreset,
} from '@/utils/export'
import type { Layer as AppLayer, Project, SlideGroup } from '@/types'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ExportConfig {
  project: Project
  assets: Record<string, string>   // filename → dataUrl (images)
  fonts?: Record<string, string>   // filename → dataUrl (custom fonts)
  /** Locale to export. Defaults to project.settings.defaultLocale if omitted. */
  locale?: string
  /** Target output format ('png' | 'jpeg'). Defaults to 'png'. */
  imageFormat?: ExportImageFormat
  /** Store byte-budget preset ('unlimited' | '1mb' | '2mb'). */
  maxBytesPreset?: ExportMaxBytesPreset
  /** Explicit numeric byte ceiling; takes precedence over maxBytesPreset when finite > 0. */
  maxBytes?: number
  /** Flatten transparent pixels onto an opaque #ffffff 24-bit canvas before encoding. */
  opaqueBackground?: boolean
}

export interface ExportResult {
  name: string      // slide filename (without extension)
  dataUrl: string   // PNG or JPEG data URL
  width: number
  height: number
  expectedWidth?: number
  expectedHeight?: number
  mimeType?: 'image/png' | 'image/jpeg'
  extension?: 'png' | 'jpg'
}

declare global {
  interface Window {
    __EXPORT_CONFIG__?: unknown
    __EXPORT_RESULTS__?: ExportResult[]
    __EXPORT_DONE__?: boolean
    __EXPORT_ERROR__?: string
  }
}

function readEncodedDimensions(
  dataUrl: string,
  fallbackWidth: number,
  fallbackHeight: number,
): Promise<{ width: number; height: number }> {
  if (typeof Image === 'undefined') {
    return Promise.resolve({ width: fallbackWidth, height: fallbackHeight })
  }
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width || fallbackWidth,
        height: img.naturalHeight || img.height || fallbackHeight,
      })
    }
    img.onerror = () => resolve({ width: fallbackWidth, height: fallbackHeight })
    img.src = dataUrl
  })
}

// ─── Single-group headless canvas ────────────────────────────────────────────

interface HeadlessCanvasProps {
  group: SlideGroup
  stageRef: React.RefObject<Konva.Stage | null>
}

function HeadlessCanvas({ group, stageRef }: HeadlessCanvasProps) {
  const totalWidth = group.slideWidth * group.numSlides
  const totalHeight = group.slideHeight
  const noop = () => {}

  return (
    <Stage ref={stageRef} width={totalWidth} height={totalHeight}>
      <Layer>
        {group.layers.map((layer) => (
          <LayerNode
            key={layer.id}
            layer={layer as AppLayer}
            isSelected={false}
            onSelect={noop}
            onDragEnd={noop}
            onTransformEnd={noop}
            canvasWidth={totalWidth}
            canvasHeight={totalHeight}
          />
        ))}
      </Layer>
    </Stage>
  )
}

// ─── Main ExportApp ───────────────────────────────────────────────────────────

export function ExportApp() {
  const stageRef = useRef<Konva.Stage | null>(null)
  const [currentBatchIndex, setCurrentBatchIndex] = useState(0)
  const [phase, setPhase] = useState<'loading' | 'rendering' | 'done'>('loading')
  const resultsRef = useRef<ExportResult[]>([])

  const importProject = useEditorStore((s) => s.importProject)
  const project = useEditorStore((s) => s.project)
  const setActiveSlideGroup = useEditorStore((s) => s.setActiveSlideGroup)
  const activeLocale = useEditorStore((s) => s.activeLocale)
  const addAsset = useAssetStore((s) => s.addAsset)
  const addFont = useFontStore((s) => s.addFont)
  const getFont = useFontStore((s) => s.getFont)
  // Headless export should follow the project's active format matrix; the base
  // sentinel alone excludes format-family-scoped groups (PixelDeck issue #58).
  // NOTE (v0.4.x): CLI output filenames use the shared planner naming —
  // `<group>__<slide>.png`, sanitized and collision-safe. This intentionally
  // replaced the old raw `<slide>.png` naming, which let two groups with the
  // same slide names overwrite each other's files. See cli/README.md.
  const exportPlan = useMemo(
    () => buildExportPlan(project, {
      formatIds: project.settings.activeFormats?.length ? project.settings.activeFormats.filter((id) => id !== 'base') : [getProjectBaseFormat(project)],
      locales: [activeLocale],
      scope: 'project',
    }),
    [project, activeLocale],
  )

  const config = window.__EXPORT_CONFIG__ as ExportConfig | undefined

  const captureBatch = async (batch: ExportPlanBatch) => {
    const stage = stageRef.current
    if (!stage) throw new Error(`Stage not ready for group ${batch.group.id}`)

    const encodeOptions: ExportEncodeOptions | undefined =
      config && (
        config.imageFormat !== undefined ||
        config.maxBytesPreset !== undefined ||
        config.maxBytes !== undefined ||
        config.opaqueBackground !== undefined
      )
        ? {
            imageFormat: config.imageFormat,
            maxBytesPreset: config.maxBytesPreset,
            maxBytes: config.maxBytes,
            opaqueBackground: config.opaqueBackground,
          }
        : undefined

    const batchResults: ExportResult[] = []
    for (const entry of batch.entries) {
      if (entry.slideIndex === null) continue
      try {
        const expectedWidth = batch.group.slideWidth
        const expectedHeight = batch.group.slideHeight
        const rawPngDataUrl = stage.toDataURL({
          x: entry.slideIndex * expectedWidth,
          y: 0,
          width: expectedWidth,
          height: expectedHeight,
          pixelRatio: 1,
          mimeType: 'image/png',
        })
        assertPngExportDimensions(rawPngDataUrl, expectedWidth, expectedHeight)
        const finalDataUrl = await encodeCompliantSlideDataUrl(
          rawPngDataUrl,
          expectedWidth,
          expectedHeight,
          encodeOptions,
        )
        const extension = getExportFileExtension(finalDataUrl)
        const mimeType: 'image/png' | 'image/jpeg' = extension === 'jpg' ? 'image/jpeg' : 'image/png'
        const { width, height } = finalDataUrl === rawPngDataUrl
          ? { width: expectedWidth, height: expectedHeight }
          : await readEncodedDimensions(finalDataUrl, expectedWidth, expectedHeight)
        batchResults.push({
          name: entry.name,
          dataUrl: finalDataUrl,
          width,
          height,
          expectedWidth,
          expectedHeight,
          mimeType,
          extension,
        })
        console.log(`[ExportApp] captured ${entry.name}.${extension} (${width}×${height})`)
      } catch (err) {
        throw new Error(`Unable to export ${entry.name}: ${err instanceof Error ? err.message : String(err)}`, { cause: err })
      }
    }
    // Do not report partial successful batch results when one image failed.
    resultsRef.current.push(...batchResults)
  }

  const finalize = () => {
    window.__EXPORT_RESULTS__ = resultsRef.current
    window.__EXPORT_DONE__ = true
    console.log(`[ExportApp] done — ${resultsRef.current.length} slides exported`)
    setPhase('done')
  }

  // ── Phase 1: Load config into stores ────────────────────────────────────────
  useEffect(() => {
    if (!config) {
      window.__EXPORT_ERROR__ = 'window.__EXPORT_CONFIG__ not found'
      window.__EXPORT_DONE__ = true
      return
    }

    // Load project and initial store state — surface setup errors to the CLI instead of hanging
    try {
      importProject(JSON.stringify(config.project))

      // Apply locale if specified
      const locale = config.locale ?? config.project.settings?.defaultLocale ?? 'en'
      useEditorStore.getState().setActiveLocale(locale)

      // Start with first group
      const firstId = config.project.slideGroups?.[0]?.id
      if (firstId) setActiveSlideGroup(firstId)

      // Populate font store with custom fonts from config
      for (const [filename, dataUrl] of Object.entries(config.fonts ?? {})) {
        addFont(filename, dataUrl)
      }
    } catch (err) {
      window.__EXPORT_ERROR__ = err instanceof Error ? err.message : String(err)
      window.__EXPORT_DONE__ = true
      return
    }

    // Pre-decode all asset images so use-image resolves from cache during render.
    let cancelled = false
    const preload = async () => {
      try {
        // Headless mode still uses an explicit project scope. Wait for hydration
        // before adding CLI-provided assets so an async scope load cannot replace them.
        await useAssetStore.getState().setActiveProject(config.project.id)
        if (cancelled) return
        for (const [filename, dataUrl] of Object.entries(config.assets ?? {})) {
          addAsset(filename, dataUrl)
        }

        await Promise.all(
          Object.values(config.assets ?? {}).map(
            (dataUrl) =>
              new Promise<void>((resolve) => {
                const img = new Image()
                img.onload = () => resolve()
                img.onerror = () => resolve()
                img.src = dataUrl
              }),
          ),
        )
        if (cancelled) return

        // Load Google Fonts stylesheet
        loadGoogleFonts()

        // Load custom fonts from project registry
        if (config.project.customFonts?.length) {
          await registerCustomFonts(config.project.customFonts, getFont)
        }
        if (cancelled) return

        // Wait for all fonts (Google + custom) to be parsed and available
        try {
          await document.fonts.ready
        } catch {
          // FontFaceSet unavailable in this environment — continue
        }
        if (cancelled) return

        setPhase('rendering')
      } catch (err) {
        if (cancelled) return
        console.error('[ExportApp] preload failed:', err)
        window.__EXPORT_ERROR__ = err instanceof Error ? err.message : String(err)
        window.__EXPORT_DONE__ = true
        setPhase('done')
      }
    }
    void preload()

    return () => { cancelled = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Phase 2: Iterate groups, render + capture ────────────────────────────────
  useEffect(() => {
    if (phase !== 'rendering') return

    const batches = exportPlan.batches
    if (batches.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      finalize()
      return
    }

    const batch = batches[currentBatchIndex]
    if (!batch) {
      finalize()
      return
    }

    let cancelled = false
    const run = async () => {
      // Secondary font-readiness guard — fonts are already loaded in Phase 1,
      // but this covers any late-injected webfonts triggered by first render.
      try {
        await document.fonts.ready
      } catch {
        // FontFaceSet unavailable — rely on the settle polling below
      }
      const release = await acquireCaptureLock()
      try {
        if (cancelled) return
        useEditorStore.getState().setActiveLocale(batch.locale)
        useEditorStore.getState().setActiveCanvasFormat(batch.formatId)
        setActiveSlideGroup(batch.group.id)

        const stage = await waitForStage(stageRef)
        if (stage) await waitForStageCaptureReady(stage)
        if (cancelled) return

        await captureBatch(batch)
        if (cancelled) return

        const next = currentBatchIndex + 1
        if (next < batches.length) {
          setCurrentBatchIndex(next)
        } else {
          finalize()
        }
      } catch (err) {
        console.error('[ExportApp] export failed:', err)
        window.__EXPORT_ERROR__ = err instanceof Error ? err.message : String(err)
        window.__EXPORT_DONE__ = true
        setPhase('done')
      } finally {
        release()
      }
    }
    void run()

    return () => { cancelled = true }
  }, [phase, currentBatchIndex]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Render ────────────────────────────────────────────────────────────────
  if (!config) {
    return <div style={{ color: 'red' }}>No export config</div>
  }

  const group = exportPlan.batches[currentBatchIndex]?.group

  if (phase === 'loading' || !group) {
    return <div style={{ color: '#888', padding: 20 }}>Loading…</div>
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: 0, left: 0,
        // Render at full resolution but out of sight — Chromium still renders it
        pointerEvents: 'none',
        background: '#000',
      }}
    >
      <HeadlessCanvas group={group} stageRef={stageRef} />
    </div>
  )
}
