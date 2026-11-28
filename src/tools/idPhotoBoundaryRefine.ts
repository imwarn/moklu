/**
 * [INPUT]: depends on clampNumber from ./canvasHelpers, boxFilter2D, decontaminatePixelRgb, & estimateOuterBackgroundRgb from ./portraitMattingMath, and LocalBackgroundGrid, PortraitFramingHints, Rect from ./types
 * [OUTPUT]: exports buildLocalBackgroundGrid, sampleLocalBackgroundRgb, refineCroppedBoundaryMatte, and BoundaryRefineOptions
 * [POS]: zero-halo cropped boundary post-processor & spatially varying background field solver in src/tools combining exterior-connected BFS, color-affinity pure foreground propagation, warm-skin-protected physical alpha projection, and luminance-adaptive ceiling unmixing
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { clampNumber } from './canvasHelpers'
import {
  boxFilter2D,
  decontaminatePixelRgb,
  estimateOuterBackgroundRgb,
} from './portraitMattingMath'
import type { LocalBackgroundGrid, PortraitFramingHints, Rect } from './types'

/**
 * Build a smooth coarse 2D RGB grid of local background lighting (shadows, wall gradients)
 * from confident exterior background pixels (`alpha < 0.025`) with neighbor diffusion fill.
 */
export function buildLocalBackgroundGrid(
  rgba: Uint8ClampedArray,
  alpha: Float32Array,
  width: number,
  height: number,
  gridW = 32,
  gridH = 32,
): LocalBackgroundGrid {
  const safeW = Math.max(2, Math.floor(gridW))
  const safeH = Math.max(2, Math.floor(gridH))
  const totalCells = safeW * safeH
  const sumR = new Float64Array(totalCells)
  const sumG = new Float64Array(totalCells)
  const sumB = new Float64Array(totalCells)
  const counts = new Int32Array(totalCells)

  if (width > 0 && height > 0) {
    const step = Math.max(1, Math.floor(Math.min(width, height) / 400))
    for (let y = 0; y < height; y += step) {
      const gy = Math.min(safeH - 1, Math.floor((y * safeH) / height))
      for (let x = 0; x < width; x += step) {
        const idx = y * width + x
        if ((alpha[idx] ?? 0) < 0.025) {
          const gx = Math.min(safeW - 1, Math.floor((x * safeW) / width))
          const cell = gy * safeW + gx
          const p = idx * 4
          sumR[cell] += rgba[p]
          sumG[cell] += rgba[p + 1]
          sumB[cell] += rgba[p + 2]
          counts[cell] += 1
        }
      }
    }
  }

  const bgR = new Float64Array(totalCells)
  const bgG = new Float64Array(totalCells)
  const bgB = new Float64Array(totalCells)
  const known = new Uint8Array(totalCells)

  let globalR = 0
  let globalG = 0
  let globalB = 0
  let globalN = 0
  for (let c = 0; c < totalCells; c += 1) {
    if (counts[c] >= 2) {
      bgR[c] = sumR[c] / counts[c]
      bgG[c] = sumG[c] / counts[c]
      bgB[c] = sumB[c] / counts[c]
      known[c] = 1
      globalR += bgR[c]
      globalG += bgG[c]
      globalB += bgB[c]
      globalN += 1
    }
  }

  const fallback =
    globalN > 0
      ? ([globalR / globalN, globalG / globalN, globalB / globalN] as const)
      : estimateOuterBackgroundRgb(rgba, width, height, alpha)

  for (let pass = 0; pass < safeW + safeH; pass += 1) {
    let anyMissing = false
    for (let gy = 0; gy < safeH; gy += 1) {
      for (let gx = 0; gx < safeW; gx += 1) {
        const c = gy * safeW + gx
        if (known[c]) continue
        let sr = 0
        let sg = 0
        let sb = 0
        let k = 0
        if (gx > 0 && known[c - 1] === 1) {
          sr += bgR[c - 1]; sg += bgG[c - 1]; sb += bgB[c - 1]; k += 1
        }
        if (gx + 1 < safeW && known[c + 1] === 1) {
          sr += bgR[c + 1]; sg += bgG[c + 1]; sb += bgB[c + 1]; k += 1
        }
        if (gy > 0 && known[c - safeW] === 1) {
          sr += bgR[c - safeW]; sg += bgG[c - safeW]; sb += bgB[c - safeW]; k += 1
        }
        if (gy + 1 < safeH && known[c + safeW] === 1) {
          sr += bgR[c + safeW]; sg += bgG[c + safeW]; sb += bgB[c + safeW]; k += 1
        }
        if (k > 0) {
          bgR[c] = sr / k
          bgG[c] = sg / k
          bgB[c] = sb / k
          known[c] = 2
        } else {
          anyMissing = true
        }
      }
    }
    for (let c = 0; c < totalCells; c += 1) {
      if (known[c] === 2) known[c] = 1
    }
    if (!anyMissing) break
  }

  for (let c = 0; c < totalCells; c += 1) {
    if (!known[c]) {
      bgR[c] = fallback[0]
      bgG[c] = fallback[1]
      bgB[c] = fallback[2]
    }
  }

  return {
    gridW: safeW,
    gridH: safeH,
    bgR: boxFilter2D(bgR, safeW, safeH, 1),
    bgG: boxFilter2D(bgG, safeW, safeH, 1),
    bgB: boxFilter2D(bgB, safeW, safeH, 1),
  }
}

/**
 * Bilinearly sample spatially varying background RGB at normalized coordinates `(u, v)` in `[0, 1]`.
 */
export function sampleLocalBackgroundRgb(
  grid: LocalBackgroundGrid,
  u: number,
  v: number,
): [number, number, number] {
  const gx = clampNumber(u * (grid.gridW - 1), 0, grid.gridW - 1)
  const gy = clampNumber(v * (grid.gridH - 1), 0, grid.gridH - 1)
  const x0 = Math.floor(gx)
  const y0 = Math.floor(gy)
  const x1 = Math.min(grid.gridW - 1, x0 + 1)
  const y1 = Math.min(grid.gridH - 1, y0 + 1)
  const fx = gx - x0
  const fy = gy - y0

  const w00 = (1 - fx) * (1 - fy)
  const w10 = fx * (1 - fy)
  const w01 = (1 - fx) * fy
  const w11 = fx * fy

  const i00 = y0 * grid.gridW + x0
  const i10 = y0 * grid.gridW + x1
  const i01 = y1 * grid.gridW + x0
  const i11 = y1 * grid.gridW + x1

  return [
    grid.bgR[i00] * w00 + grid.bgR[i10] * w10 + grid.bgR[i01] * w01 + grid.bgR[i11] * w11,
    grid.bgG[i00] * w00 + grid.bgG[i10] * w10 + grid.bgG[i01] * w01 + grid.bgG[i11] * w11,
    grid.bgB[i00] * w00 + grid.bgB[i10] * w10 + grid.bgB[i01] * w01 + grid.bgB[i11] * w11,
  ]
}

export interface BoundaryRefineOptions {
  rgb: Uint8ClampedArray
  alpha: Float32Array
  width: number
  height: number
  cropRect: Rect
  srcW: number
  srcH: number
  estimatedBgRgb: readonly [number, number, number]
  localBgGrid?: LocalBackgroundGrid
  framing: PortraitFramingHints
  decontaminate: number
}

/**
 * Reconstruct clean foreground colors and recalibrate bloated soft boundary alpha across
 * the exterior background-connected contour band while guaranteeing 100% interior solidity.
 */
export function refineCroppedBoundaryMatte(
  opts: BoundaryRefineOptions,
): { rgb: Uint8ClampedArray; alpha: Float32Array } {
  const {
    rgb,
    alpha,
    width,
    height,
    cropRect,
    srcW,
    srcH,
    estimatedBgRgb,
    localBgGrid,
    framing,
  } = opts
  const strength = clampNumber(opts.decontaminate, 0, 1)
  const n = width * height

  if (n === 0 || strength <= 0) {
    return { rgb, alpha }
  }

  // For tiny synthetic grids without spatial interior structure, run per-pixel unmixing directly.
  if (width < 12 || height < 12) {
    const outRgb = new Uint8ClampedArray(n * 3)
    for (let i = 0; i < n; i += 1) {
      const p = i * 3
      const [fr, fg, fb] = decontaminatePixelRgb(
        rgb[p],
        rgb[p + 1],
        rgb[p + 2],
        alpha[i],
        estimatedBgRgb,
        strength,
      )
      outRgb[p] = Math.round(fr)
      outRgb[p + 1] = Math.round(fg)
      outRgb[p + 2] = Math.round(fb)
    }
    return { rgb: outRgb, alpha }
  }

  // Step A: 4-connected BFS marking ONLY exterior background-reachable boundary pixels (alpha < 0.94
  // reachable from alpha < 0.12). Protects interior neck/collar & temple/sideburn junctions 100%.
  const isExteriorBand = new Uint8Array(n)
  const queue = new Int32Array(n)
  let qHead = 0
  let qTail = 0

  for (let i = 0; i < n; i += 1) {
    if (alpha[i] < 0.12) {
      isExteriorBand[i] = 1
      queue[qTail] = i
      qTail += 1
    }
  }

  while (qHead < qTail) {
    const pos = queue[qHead]
    qHead += 1
    const x = pos % width
    const y = (pos - x) / width

    if (x > 0 && !isExteriorBand[pos - 1] && alpha[pos - 1] < 0.94) {
      isExteriorBand[pos - 1] = 1
      queue[qTail] = pos - 1
      qTail += 1
    }
    if (x + 1 < width && !isExteriorBand[pos + 1] && alpha[pos + 1] < 0.94) {
      isExteriorBand[pos + 1] = 1
      queue[qTail] = pos + 1
      qTail += 1
    }
    if (y > 0 && !isExteriorBand[pos - width] && alpha[pos - width] < 0.94) {
      isExteriorBand[pos - width] = 1
      queue[qTail] = pos - width
      qTail += 1
    }
    if (y + 1 < height && !isExteriorBand[pos + width] && alpha[pos + width] < 0.94) {
      isExteriorBand[pos + width] = 1
      queue[qTail] = pos + width
      qTail += 1
    }
  }

  // Step B: Seed pure interior foreground colors (eroded alpha >= 0.94 or enclosed interior)
  // and propagate them outward with color-affinity weighting so hair/skin/cloth never cross-bleed.
  const seedMask = new Uint8Array(n)
  const pureRgb = new Float32Array(n * 3)

  for (let y = 0; y < height; y += 1) {
    const ym1 = Math.max(0, y - 1)
    const yp1 = Math.min(height - 1, y + 1)
    for (let x = 0; x < width; x += 1) {
      const xm1 = Math.max(0, x - 1)
      const xp1 = Math.min(width - 1, x + 1)
      const i = y * width + x
      const p = i * 3

      if (!isExteriorBand[i]) {
        seedMask[i] = 1
        pureRgb[p] = rgb[p]
        pureRgb[p + 1] = rgb[p + 1]
        pureRgb[p + 2] = rgb[p + 2]
        continue
      }

      const minA = Math.min(
        alpha[i],
        alpha[ym1 * width + x],
        alpha[yp1 * width + x],
        alpha[y * width + xm1],
        alpha[y * width + xp1],
      )
      if (minA >= 0.94) {
        seedMask[i] = 1
        pureRgb[p] = rgb[p]
        pureRgb[p + 1] = rgb[p + 1]
        pureRgb[p + 2] = rgb[p + 2]
      }
    }
  }

  const nextMask = new Uint8Array(n)
  const nextRgb = new Float32Array(n * 3)
  const maxPasses = Math.round(clampNumber(Math.max(width, height) / 36, 8, 22))

  for (let pass = 0; pass < maxPasses; pass += 1) {
    nextMask.set(seedMask)
    nextRgb.set(pureRgb)
    let changed = false

    for (let y = 0; y < height; y += 1) {
      const ym1 = Math.max(0, y - 1)
      const yp1 = Math.min(height - 1, y + 1)
      for (let x = 0; x < width; x += 1) {
        const i = y * width + x
        if (seedMask[i]) continue
        const xm1 = Math.max(0, x - 1)
        const xp1 = Math.min(width - 1, x + 1)
        const p = i * 3
        const ir = rgb[p]
        const ig = rgb[p + 1]
        const ib = rgb[p + 2]

        let sr = 0
        let sg = 0
        let sb = 0
        let wsum = 0
        const neighbors = [
          ym1 * width + x,
          yp1 * width + x,
          y * width + xm1,
          y * width + xp1,
          ym1 * width + xm1,
          ym1 * width + xp1,
          yp1 * width + xm1,
          yp1 * width + xp1,
        ]
        for (let k = 0; k < 8; k += 1) {
          const ni = neighbors[k]
          if (seedMask[ni]) {
            const np = ni * 3
            const nr = pureRgb[np]
            const ng = pureRgb[np + 1]
            const nb = pureRgb[np + 2]
            const dr = ir - nr
            const dg = ig - ng
            const db = ib - nb
            const distSq = dr * dr + dg * dg + db * db
            const baseW = k < 4 ? 1 : 0.7
            const w = baseW * (0.02 + Math.exp(-distSq / 1800))
            sr += nr * w
            sg += ng * w
            sb += nb * w
            wsum += w
          }
        }

        if (wsum > 0) {
          nextMask[i] = 1
          nextRgb[p] = sr / wsum
          nextRgb[p + 1] = sg / wsum
          nextRgb[p + 2] = sb / wsum
          changed = true
        }
      }
    }

    seedMask.set(nextMask)
    pureRgb.set(nextRgb)
    if (!changed) break
  }

  // Step C: Physical alpha recalibration + luminance-adaptive unmixing & halo ceiling clamp
  const outAlpha = new Float32Array(n)
  const outRgb = new Uint8ClampedArray(n * 3)
  const lowerFaceYNorm = framing.headTopRatio + framing.headHeightRatio * 0.5
  const safeSrcW = Math.max(1, srcW)
  const safeSrcH = Math.max(1, srcH)

  for (let y = 0; y < height; y += 1) {
    const sy = cropRect.y + ((y + 0.5) / height) * cropRect.height
    const vNorm = sy / safeSrcH
    const isBelowHairZone = vNorm > lowerFaceYNorm
    const lowFloor = (isBelowHairZone ? 0.085 : 0.045) * strength
    const invSpan = 1 / Math.max(0.1, 0.98 - lowFloor)

    for (let x = 0; x < width; x += 1) {
      const sx = cropRect.x + ((x + 0.5) / width) * cropRect.width
      const uNorm = sx / safeSrcW
      const i = y * width + x
      const p = i * 3
      const r = rgb[p]
      const g = rgb[p + 1]
      const b = rgb[p + 2]

      if (!isExteriorBand[i]) {
        outAlpha[i] = alpha[i] >= 0.5 ? 1 : alpha[i]
        outRgb[p] = r
        outRgb[p + 1] = g
        outRgb[p + 2] = b
        continue
      }

      let a = alpha[i]
      if (a <= 0.02 * strength) {
        outAlpha[i] = 0
        outRgb[p] = seedMask[i] ? Math.round(pureRgb[p]) : r
        outRgb[p + 1] = seedMask[i] ? Math.round(pureRgb[p + 1]) : g
        outRgb[p + 2] = seedMask[i] ? Math.round(pureRgb[p + 2]) : b
        continue
      }

      const bg = localBgGrid
        ? sampleLocalBackgroundRgb(localBgGrid, uNorm, vNorm)
        : estimatedBgRgb
      const bgR = bg[0]
      const bgG = bg[1]
      const bgB = bg[2]

      const fR = seedMask[i] ? pureRgb[p] : r
      const fG = seedMask[i] ? pureRgb[p + 1] : g
      const fB = seedMask[i] ? pureRgb[p + 2] : b

      const dfR = fR - bgR
      const dfG = fG - bgG
      const dfB = fB - bgB
      const distSq = dfR * dfR + dfG * dfG + dfB * dfB
      const skinWarmth = r - b - (bgR - bgB)

      if (distSq > 1600 && seedMask[i] && skinWarmth <= 22) {
        const aPhys = clampNumber(
          ((r - bgR) * dfR + (g - bgG) * dfG + (b - bgB) * dfB) / distSq,
          0,
          1,
        )
        const contrastWeight = clampNumber((Math.sqrt(distSq) - 40) / 80, 0, 0.85) * strength
        a = a * (1 - contrastWeight) + Math.min(a, aPhys * 1.06) * contrastWeight
      }

      if (a < lowFloor) {
        outAlpha[i] = 0
        outRgb[p] = Math.round(fR)
        outRgb[p + 1] = Math.round(fG)
        outRgb[p + 2] = Math.round(fB)
        continue
      }

      a = clampNumber(a * (1 - strength) + clampNumber((a - lowFloor) * invSpan, 0, 1) * strength, 0, 1)
      outAlpha[i] = a

      const [unmixedR, unmixedG, unmixedB] = decontaminatePixelRgb(r, g, b, a, bg, strength)
      let ur = unmixedR
      let ug = unmixedG
      let ub = unmixedB

      if (seedMask[i]) {
        const inwardWeight = clampNumber((1 - a * 0.85) * strength, 0, 0.95)
        ur = ur * (1 - inwardWeight) + fR * inwardWeight
        ug = ug * (1 - inwardWeight) + fG * inwardWeight
        ub = ub * (1 - inwardWeight) + fB * inwardWeight

        const fLuma = 0.299 * fR + 0.587 * fG + 0.114 * fB
        const ceiling = fLuma < 95 ? 6 : 16
        if (bgR > fR + 12) ur = ur * (1 - strength) + Math.min(ur, fR + ceiling) * strength
        if (bgG > fG + 12) ug = ug * (1 - strength) + Math.min(ug, fG + ceiling) * strength
        if (bgB > fB + 12) ub = ub * (1 - strength) + Math.min(ub, fB + ceiling) * strength
      }

      outRgb[p] = Math.round(clampNumber(ur, 0, 255))
      outRgb[p + 1] = Math.round(clampNumber(ug, 0, 255))
      outRgb[p + 2] = Math.round(clampNumber(ub, 0, 255))
    }
  }

  return { rgb: outRgb, alpha: outAlpha }
}
