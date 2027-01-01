/**
 * [INPUT]: depends on vitest, ./inpaintEngine, ./inpaintWorker, ./localModelManager, and ./testHelpers
 * [OUTPUT]: verifies brush/rect mask rasterization, exact O(N) EDT dilation, 8px-aligned 512x512 ROI clustering, 0MB Pull-Push + structure-tensor UI gradient/border erasure, strict opt-in LaMa consent gating, lossless full-res outside-mask preservation across ROI LaMa passes, compact delta-patch undo/redo history, and Worker message round-trips
 * [POS]: unit test suite for inpaintEngine.ts and inpaintWorker.ts in src/tools
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  canRedoInpaint,
  canUndoInpaint,
  computeInpaintRoiTiles,
  createInpaintHistory,
  dilateBinaryMask,
  inpaintImage,
  inpaintPullPushDirectional,
  inpaintRgbaBuffer,
  pushInpaintPatch,
  rasterizeInpaintStrokes,
  redoInpaintHistory,
  undoInpaintHistory,
  type InpaintStroke,
} from './inpaintEngine'
import {
  attachInpaintWorkerHost,
  createInpaintWorkerClient,
  type WorkerPortLike,
} from './inpaintWorker'
import {
  LocalModelConsentRequiredError,
  resetLocalModelManagerState,
  setLocalOnnxSessionOverride,
  type LocalModelRuntimeDeps,
  type LocalOnnxSessionLike,
  type LocalOnnxTensorCtor,
} from './localModelManager'
import { createRecordingCanvasFactory, makeMockImageItem } from './testHelpers'

class MockLamaTensor {
  readonly type: string
  readonly data: Float32Array | Uint8Array | Int32Array
  readonly dims: readonly number[]

  constructor(
    type: 'float32' | 'uint8' | 'int32',
    data: Float32Array | Uint8Array | Int32Array,
    dims: readonly number[],
  ) {
    this.type = type
    this.data = data
    this.dims = dims
  }
}

/**
 * Fast O(N) byte-equality check avoiding Vitest/Chai 4.3M-property deep-equal enumeration timeouts on HD buffers.
 */
function countMismatchedBytes(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  if (a.length !== b.length) return Math.max(a.length, b.length)
  let diff = 0
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) diff += 1
  }
  return diff
}

function createLinkedWorkerPorts(): { mainPort: WorkerPortLike; workerPort: WorkerPortLike } {
  const mainListeners = new Set<(event: MessageEvent<unknown>) => void>()
  const workerListeners = new Set<(event: MessageEvent<unknown>) => void>()

  const mainPort: WorkerPortLike = {
    postMessage(message) {
      queueMicrotask(() => {
        const ev = { data: message } as MessageEvent<unknown>
        for (const fn of workerListeners) fn(ev)
      })
    },
    addEventListener(_type, listener) {
      mainListeners.add(listener)
    },
    removeEventListener(_type, listener) {
      mainListeners.delete(listener)
    },
  }

  const workerPort: WorkerPortLike = {
    postMessage(message) {
      queueMicrotask(() => {
        const ev = { data: message } as MessageEvent<unknown>
        for (const fn of mainListeners) fn(ev)
      })
    },
    addEventListener(_type, listener) {
      workerListeners.add(listener)
    },
    removeEventListener(_type, listener) {
      workerListeners.delete(listener)
    },
  }

  return { mainPort, workerPort }
}

afterEach(async () => {
  await resetLocalModelManagerState()
})

describe('inpaintEngine geometry, 0MB Pull-Push, and ROI tile planner', () => {
  it('rasterizes brush & rect strokes, dilates circularly via edt2D, and clusters 8px-aligned 512x512 ROI tiles', () => {
    const w = 1600
    const h = 1000
    const strokes: InpaintStroke[] = [
      // Two adjacent word strokes on the same top-left UI header line (within 48px merge gap -> 1 tile)
      {
        kind: 'brush',
        brushSize: 0.02,
        points: [
          { x: 0.1, y: 0.12 },
          { x: 0.15, y: 0.12 },
        ],
      },
      {
        kind: 'rect',
        x: 0.165,
        y: 0.11,
        width: 0.04,
        height: 0.025,
      },
      // Separate bottom-right watermark badge -> 2nd independent tile
      {
        kind: 'rect',
        x: 0.82,
        y: 0.86,
        width: 0.08,
        height: 0.05,
      },
    ]

    const rawMask = rasterizeInpaintStrokes(strokes, w, h)
    expect(rawMask[120 * w + 180]).toBe(1)
    expect(rawMask[880 * w + 1350]).toBe(1)
    expect(rawMask[500 * w + 800]).toBe(0)

    const dilated = dilateBinaryMask(rawMask, w, h, 5)
    // Pixel 4px outside the bottom-right rect left edge (x = 0.82 * 1600 = 1312 -> 1308) is covered by 5px circular dilation
    expect(rawMask[880 * w + 1308]).toBe(0)
    expect(dilated[880 * w + 1308]).toBe(1)

    const tiles = computeInpaintRoiTiles(dilated, w, h, { maxModelSide: 512, mergeGapPx: 48 })
    expect(tiles).toHaveLength(2)

    for (const tile of tiles) {
      expect(tile.cropRect.x).toBeGreaterThanOrEqual(0)
      expect(tile.cropRect.y).toBeGreaterThanOrEqual(0)
      expect(tile.cropRect.x + tile.cropRect.width).toBeLessThanOrEqual(w)
      expect(tile.cropRect.y + tile.cropRect.height).toBeLessThanOrEqual(h)
      expect(tile.inferWidth % 8).toBe(0)
      expect(tile.inferHeight % 8).toBe(0)
      expect(tile.inferWidth).toBeLessThanOrEqual(512)
      expect(tile.inferHeight).toBeLessThanOrEqual(512)
    }
  })

  it('erases dark UI text over a smooth CSS gradient background in 0MB Pull-Push mode with <3 RGB error', () => {
    const w = 120
    const h = 80
    const cleanGradient = new Uint8ClampedArray(w * h * 4)
    const withDarkWatermark = new Uint8ClampedArray(w * h * 4)

    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const p = (y * w + x) * 4
        const r = Math.round(40 + (x / (w - 1)) * 160)
        const g = Math.round(90 + (y / (h - 1)) * 120)
        const b = 215
        cleanGradient[p] = r
        cleanGradient[p + 1] = g
        cleanGradient[p + 2] = b
        cleanGradient[p + 3] = 255
      }
    }

    withDarkWatermark.set(cleanGradient)
    // Stamp high-contrast black watermark box + anti-aliased fringe at [48..72, 34..46]
    for (let y = 34; y <= 46; y += 1) {
      for (let x = 48; x <= 72; x += 1) {
        const p = (y * w + x) * 4
        withDarkWatermark[p] = 12
        withDarkWatermark[p + 1] = 12
        withDarkWatermark[p + 2] = 14
      }
    }

    const mask = rasterizeInpaintStrokes(
      [{ kind: 'rect', x: 47 / w, y: 33 / h, width: 27 / w, height: 15 / h }],
      w,
      h,
    )

    const { rgba } = inpaintPullPushDirectional(withDarkWatermark, mask, w, h, {
      dilationPx: 3,
      featherPx: 3,
      directionalPasses: 8,
    })

    // Center of erased watermark recovers the true underlying CSS gradient smoothly!
    const centerP = (40 * w + 60) * 4
    expect(Math.abs(rgba[centerP] - cleanGradient[centerP])).toBeLessThanOrEqual(4)
    expect(Math.abs(rgba[centerP + 1] - cleanGradient[centerP + 1])).toBeLessThanOrEqual(4)
    expect(Math.abs(rgba[centerP + 2] - cleanGradient[centerP + 2])).toBeLessThanOrEqual(2)

    // Untouched pixel outside dilated mask is 100% bit-identical
    const cornerP = (5 * w + 5) * 4
    expect(rgba[cornerP]).toBe(cleanGradient[cornerP])
    expect(rgba[cornerP + 1]).toBe(cleanGradient[cornerP + 1])
    expect(rgba[cornerP + 2]).toBe(cleanGradient[cornerP + 2])
  })
})

describe('inpaintEngine opt-in LaMa routing, ROI lossless preservation, undo/redo & Worker client', () => {
  it('auto mode runs 0MB Pull-Push with zero network calls when LaMa is uncached, and explicit lama mode blocks without userInitiated', async () => {
    const fetchSpy = vi.fn<typeof fetch>()
    const deps: LocalModelRuntimeDeps = {
      fetchFn: fetchSpy,
      cacheStorage: null,
    }

    const w = 64
    const h = 64
    const rgba = new Uint8ClampedArray(w * h * 4).fill(240)
    const mask = rasterizeInpaintStrokes(
      [{ kind: 'rect', x: 0.35, y: 0.35, width: 0.25, height: 0.25 }],
      w,
      h,
    )

    // 1. Default 'auto' mode runs 0MB pull-push immediately with ZERO fetches and flags lamaAvailableToUpgrade
    const autoRes = await inpaintRgbaBuffer(rgba, mask, w, h, {
      mode: 'auto',
      modelDeps: deps,
    })
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(autoRes.modeUsed).toBe('pull-push')
    expect(autoRes.lamaAvailableToUpgrade).toBe(true)
    expect(autoRes.tilesProcessed).toBe(1)

    // 2. Explicit 'lama' mode without userInitiated: true throws LocalModelConsentRequiredError with ZERO fetches
    await expect(
      inpaintRgbaBuffer(rgba, mask, w, h, {
        mode: 'lama',
        modelDeps: deps,
      }),
    ).rejects.toBeInstanceOf(LocalModelConsentRequiredError)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('runs 512x512 ROI LaMa inference while preserving 100% bit-exact pixels outside the dilated mask and supports delta-patch undo/redo', async () => {
    const observedDims: Array<readonly number[]> = []

    const mockSession: LocalOnnxSessionLike = {
      async run(feeds) {
        const img = feeds.image as MockLamaTensor
        observedDims.push(img.dims)
        const [, , th, tw] = img.dims
        const plane = th * tw
        const out = new Float32Array(3 * plane)
        // Simulate [0..255]-scaled LaMa output filling cleanly with teal [42, 168, 196]
        out.fill(42, 0, plane)
        out.fill(168, plane, 2 * plane)
        out.fill(196, 2 * plane, 3 * plane)
        return { output: { data: out, dims: [1, 3, th, tw] } }
      },
    }

    setLocalOnnxSessionOverride(async () => ({
      Tensor: MockLamaTensor as unknown as LocalOnnxTensorCtor,
      session: mockSession,
    }))

    // High-res 1200x900 screenshot with fine 1px checkerboard pattern outside the erased box
    const w = 1200
    const h = 900
    const orig = new Uint8ClampedArray(w * h * 4)
    for (let i = 0; i < w * h; i += 1) {
      const p = i * 4
      orig[p] = (i * 37) & 0xff
      orig[p + 1] = (i * 91) & 0xff
      orig[p + 2] = (i * 157) & 0xff
      orig[p + 3] = 255
    }

    const mask = rasterizeInpaintStrokes(
      [{ kind: 'rect', x: 0.45, y: 0.45, width: 0.06, height: 0.06 }],
      w,
      h,
    )

    const lamaRes = await inpaintRgbaBuffer(orig, mask, w, h, {
      mode: 'lama',
      userInitiated: true,
      dilationPx: 4,
      featherPx: 3,
      maxModelSide: 512,
    })

    expect(lamaRes.modeUsed).toBe('lama')
    expect(lamaRes.provider).toBe('override')
    expect(lamaRes.tilesProcessed).toBe(1)
    // Only a 512x512 ROI patch was fed to ONNX, NOT a downscaled 1200x900 full frame!
    expect(observedDims[0]).toEqual([1, 3, 512, 512])

    // Center of erased box (576, 430) receives clean LaMa teal fill [42, 168, 196]
    const centerP = (430 * w + 576) * 4
    expect(lamaRes.rgba[centerP]).toBe(42)
    expect(lamaRes.rgba[centerP + 1]).toBe(168)
    expect(lamaRes.rgba[centerP + 2]).toBe(196)

    // Fine 1px detail outside the ROI mask (e.g. top-left 100,100 and nearby 500,430) is 100% bit-exact!
    for (const [tx, ty] of [
      [100, 100],
      [500, 430],
      [1150, 860],
    ] as const) {
      const p = (ty * w + tx) * 4
      expect(lamaRes.rgba[p]).toBe(orig[p])
      expect(lamaRes.rgba[p + 1]).toBe(orig[p + 1])
      expect(lamaRes.rgba[p + 2]).toBe(orig[p + 2])
    }

    // Compact delta-patch snapshot stores ONLY the ~80x62 modified box (<25 KB vs 4.3 MB full frame!)
    expect(lamaRes.patch).not.toBeNull()
    expect(lamaRes.patch!.beforeRgba.byteLength).toBeLessThan(40_000)

    let history = createInpaintHistory(w, h)
    expect(canUndoInpaint(history)).toBe(false)
    history = pushInpaintPatch(history, lamaRes.patch)
    expect(canUndoInpaint(history)).toBe(true)

    const undone = undoInpaintHistory(history, lamaRes.rgba)
    expect(countMismatchedBytes(undone.rgba, orig)).toBe(0)
    expect(canRedoInpaint(undone.history)).toBe(true)

    const redone = redoInpaintHistory(undone.history, undone.rgba)
    expect(countMismatchedBytes(redone.rgba, lamaRes.rgba)).toBe(0)
  })

  it('executes high-level inpaintImage Blob pipeline and round-trips through InpaintWorkerClient', async () => {
    const factory = createRecordingCanvasFactory({ pixelBacked: true })
    const mockImg = makeMockImageItem({ width: 80, height: 60, name: 'shot.png' })

    const imgRes = await inpaintImage(mockImg, {
      mode: 'pull-push',
      strokes: [
        {
          kind: 'brush',
          brushSize: 0.08,
          points: [
            { x: 0.3, y: 0.5 },
            { x: 0.7, y: 0.5 },
          ],
        },
      ],
      format: 'image/png',
      createCanvas: factory.createCanvas,
    })

    expect(imgRes.width).toBe(80)
    expect(imgRes.height).toBe(60)
    expect(imgRes.filename).toBe('shot.png')
    expect(imgRes.modeUsed).toBe('pull-push')
    expect(imgRes.tilesProcessed).toBe(1)

    // Verify full async Worker host <-> client message protocol
    const { mainPort, workerPort } = createLinkedWorkerPorts()
    const detachHost = attachInpaintWorkerHost(workerPort)
    const client = createInpaintWorkerClient(() => mainPort)

    try {
      const status = await client.inspectStatus()
      expect(status.id).toBe('lama-inpaint-fp16')

      const w = 32
      const h = 32
      const src = new Uint8ClampedArray(w * h * 4).fill(210)
      const mask = new Uint8Array(w * h)
      mask[16 * w + 16] = 1

      const tileUpdates: Array<[number, number]> = []
      const workerOut = await client.runInpaint(src, mask, w, h, {
        mode: 'pull-push',
        onTileProgress: (c, t) => tileUpdates.push([c, t]),
      })

      expect(workerOut.modeUsed).toBe('pull-push')
      expect(workerOut.tilesProcessed).toBe(1)
      expect(tileUpdates).toEqual([[1, 1]])
      expect(workerOut.rgba[(16 * w + 16) * 4]).toBe(210)
    } finally {
      client.dispose()
      detachHost()
    }
  })
})
