/**
 * [INPUT]: depends on Layer, PhoneLayer, SlideGroup, Template, and ProjectSettings from @/types; depends on forEachLayerTree and mapLayerTree from @/utils/layerTree, scaleLayerToCanvas from @/utils/canvasFormats, and applyTemplate from @/utils/templates
 * [OUTPUT]: exports ScreenshotBinding, findScreenshotTarget, findSecondaryScreenshotTarget, and applyTemplateToCanvas
 * [POS]: slot-preserving template application helper in src/utils; maps template layers onto the active canvas size while rebinding primary and secondary user screenshots across multi-device layouts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { Layer, PhoneLayer, SlideGroup, Template, ProjectSettings } from '@/types'
import { forEachLayerTree, mapLayerTree } from '@/utils/layerTree'
import { scaleLayerToCanvas } from '@/utils/canvasFormats'
import { applyTemplate } from '@/utils/templates'

export type ScreenshotBinding = Pick<PhoneLayer, 'screenshotPath' | 'screenshotDataUrl' | 'localeContent'>

export function findScreenshotTarget(layers: Layer[]): PhoneLayer | undefined {
  let primary: PhoneLayer | undefined
  let fallback: PhoneLayer | undefined
  forEachLayerTree(layers, (layer) => {
    if (layer.type !== 'phone') return
    if (layer.templateSlot === 'primary-screenshot') primary ??= layer
    fallback ??= layer
  })
  return primary ?? fallback
}

export function findSecondaryScreenshotTarget(
  layers: Layer[],
  excludeId?: string,
): PhoneLayer | undefined {
  let secondary: PhoneLayer | undefined
  forEachLayerTree(layers, (layer) => {
    if (layer.type !== 'phone' || layer.id === excludeId) return
    if (layer.templateSlot === 'secondary-screenshot') secondary ??= layer
  })
  return secondary
}

function collectSourceScreenshots(layers: Layer[]): PhoneLayer[] {
  const candidates: PhoneLayer[] = []
  forEachLayerTree(layers, (layer) => {
    if (layer.type === 'phone' && (layer.screenshotPath || layer.screenshotDataUrl)) {
      candidates.push(layer)
    }
  })
  return candidates
}

function rebindSlotLayer(
  layer: PhoneLayer,
  slot: 'primary-screenshot' | 'secondary-screenshot',
  source?: PhoneLayer,
): PhoneLayer {
  return {
    ...layer,
    templateSlot: slot,
    ...(source ? {
      screenshotPath: source.screenshotPath,
      screenshotDataUrl: source.screenshotDataUrl,
      screenshotFit: source.screenshotFit,
      // User-authored browser labels survive layout/style switches.
      browserChrome: source.browserChrome
        ? { ...source.browserChrome }
        : layer.browserChrome,
      localeContent: source.localeContent
        ? structuredClone(source.localeContent)
        : layer.localeContent,
    } : {}),
  }
}

/**
 * Bake a template's first slide into an existing independent artboard.
 * Preserve its own size, id, source image asset references (primary & secondary) and locale payloads.
 * The returned layers are new, editable objects; source and template are unchanged.
 */
export function applyTemplateToCanvas(template: Template, destination: SlideGroup): {
  layers: Layer[]
  settings?: Partial<ProjectSettings>
  selectedLayerId: string | null
} {
  if (destination.numSlides !== 1) {
    throw new Error('Apply to current canvas supports only single-slide artboards.')
  }
  const { slideGroups, settings } = applyTemplate(template)
  const source = slideGroups.find((group) => group.layers.some((l) => l.type === 'phone' || (l.type === 'group' && l.children.length > 0))) ?? slideGroups[0]
  if (!source) throw new Error('This template does not contain a slide.')
  if (source.numSlides !== 1) throw new Error('This template uses a panoramic slide; please add it as slides instead.')

  const sx = destination.slideWidth / source.slideWidth
  const sy = destination.slideHeight / source.slideHeight
  const layers = source.layers.map((layer) => {
    if (layer.type === 'background') {
      return { ...layer, x: 0, y: 0, accents: layer.accents.map((accent) => ({
        ...accent, rx: accent.rx * sx, ry: accent.ry * sy,
      })) }
    }
    return scaleLayerToCanvas(layer, source.slideWidth, source.slideHeight,
      destination.slideWidth, destination.slideHeight)
  })

  // Explicit primary slot wins; legacy templates map to the first device.
  const primaryTarget = findScreenshotTarget(layers)
  const secondaryTarget = findSecondaryScreenshotTarget(layers, primaryTarget?.id)

  const candidates = collectSourceScreenshots(destination.layers)
  const explicitPrimary = candidates.find((l) => l.templateSlot === 'primary-screenshot')
  const explicitSecondary = candidates.find((l) => l.templateSlot === 'secondary-screenshot')

  const previousPrimary = secondaryTarget
    ? (explicitPrimary ?? candidates.find((l) => l.templateSlot !== 'secondary-screenshot'))
    : (explicitPrimary ?? candidates[0])
  const previousSecondary = secondaryTarget
    ? (explicitSecondary ?? candidates.find((l) => l.id !== previousPrimary?.id))
    : undefined

  const rebound = (primaryTarget || secondaryTarget)
    ? mapLayerTree(layers, (layer): Layer => {
      if (layer.type !== 'phone') return layer
      if (primaryTarget && layer.id === primaryTarget.id) {
        return rebindSlotLayer(layer, 'primary-screenshot', previousPrimary)
      }
      if (secondaryTarget && layer.id === secondaryTarget.id) {
        return rebindSlotLayer(layer, 'secondary-screenshot', previousSecondary)
      }
      return layer
    })
    : layers

  return { layers: rebound, settings, selectedLayerId: primaryTarget?.id ?? secondaryTarget?.id ?? null }
}
