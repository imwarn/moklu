/**
 * [INPUT]: depends on clampNumber from ./canvasHelpers and PortraitFramingHints from ./types
 * [OUTPUT]: exports srgbByteToLinear, linearToSrgbByte, Edt2DResult, edt2D, computeExclusionBandRadius, boxFilter2D, guidedFilterAlpha, adaptiveGuidedFilterAlpha, estimateOuterBackgroundRgb, computePureBackdropAlpha, decontaminatePixelRgb, and detectPortraitFramingFromAlpha
 * [POS]: pure CPU pixel-math primitives for cache-sequential O(N) separable 2D Euclidean Distance Transform (EDT), sRGB/linear LUT conversion, single/dual-channel Guided Filter edge refinement, Exclusion-Band backdrop estimation, CIELAB studio backdrop matting, linear-light ridge anti-halo color decontamination, and portrait framing in src/tools
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { clampNumber } from './canvasHelpers'
import type { PortraitFramingHints } from './types'

// ============================================================================
// Precomputed IEC 61966-2-1 sRGB <-> Linear Light Conversion Primitives
// ============================================================================

const SRGB_TO_LINEAR_LUT = (() => {
  const lut = new Float32Array(256)
  for (let i = 0; i < 256; i += 1) {
    const v = i / 255
    lut[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  }
  return lut
})()

/**
 * Convert an sRGB channel value in `[0, 255]` to scene-linear light in `[0, 1]`.
 * Uses an O(1) precomputed LUT for integer byte values and exact analytical evaluation for fractional inputs.
 */
export function srgbByteToLinear(c: number): number {
  if (c <= 0) return 0
  if (c >= 255) return 1
  const rounded = c | 0
  if (rounded === c) {
    return SRGB_TO_LINEAR_LUT[rounded]
  }
  const v = c / 255
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
}

/**
 * Convert a scene-linear light value in `[0, 1]` back to continuous sRGB byte scale `[0, 255]`.
 */
export function linearToSrgbByte(linear: number): number {
  if (linear <= 0) return 0
  if (linear >= 1) return 255
  const encoded =
    linear <= 0.0031308 ? 12.92 * linear : 1.055 * Math.pow(linear, 1 / 2.4) - 0.055
  return clampNumber(encoded * 255, 0, 255)
}

// ============================================================================
// Exact O(N) Separable 2D Euclidean Distance Transform (EDT) & Exclusion Band
// ============================================================================

export interface Edt2DResult {
  /** Exact squared Euclidean distance (px^2) to the nearest non-zero seed pixel (`+Infinity` if zero seeds exist). */
  readonly distSq: Float32Array
  /** Flat pixel index (`y * width + x`) of the nearest non-zero seed pixel (`-1` if zero seeds exist). */
  readonly nearestIdx: Int32Array
}

/**
 * Compute the exact 2D squared Euclidean Distance Transform and Voronoi nearest-seed index map
 * in strict O(W * H) time using cache-sequential vertical sweeps and Felzenszwalb & Huttenlocher
 * horizontal lower-envelope parabolas.
 */
export function edt2D(
  seedMask: Uint8Array,
  width: number,
  height: number,
): Edt2DResult {
  const w = Math.max(0, Math.floor(width))
  const h = Math.max(0, Math.floor(height))
  const n = w * h
  const distSq = new Float32Array(n)
  const nearestIdx = new Int32Array(n)

  if (n === 0) {
    return { distSq, nearestIdx }
  }

  let hasAnySeed = false
  for (let i = 0; i < n; i += 1) {
    if (seedMask[i] !== 0) {
      hasAnySeed = true
      break
    }
  }

  if (!hasAnySeed) {
    distSq.fill(Number.POSITIVE_INFINITY)
    nearestIdx.fill(-1)
    return { distSq, nearestIdx }
  }

  const INF = 1e20
  // IEEE-754 Float32 represents all integer squared distances <= 2^24 (up to 2896x2896) with zero rounding error.
  const colDistSq = new Float32Array(n)
  const colSeedY = new Int32Array(n)
  const colTracker = new Int32Array(w).fill(-1)

  // Pass 1A: cache-sequential row-major downward vertical distance sweep
  for (let y = 0; y < h; y += 1) {
    const rowOffset = y * w
    for (let x = 0; x < w; x += 1) {
      const idx = rowOffset + x
      if (seedMask[idx] !== 0) {
        colTracker[x] = y
      }
      const ly = colTracker[x]
      if (ly >= 0) {
        const dy = y - ly
        colDistSq[idx] = dy * dy
        colSeedY[idx] = ly
      } else {
        colDistSq[idx] = INF
        colSeedY[idx] = -1
      }
    }
  }

  // Pass 1B: cache-sequential row-major upward vertical distance sweep
  colTracker.fill(-1)
  for (let y = h - 1; y >= 0; y -= 1) {
    const rowOffset = y * w
    for (let x = 0; x < w; x += 1) {
      const idx = rowOffset + x
      if (seedMask[idx] !== 0) {
        colTracker[x] = y
      }
      const ny = colTracker[x]
      if (ny >= 0) {
        const dy = ny - y
        const d2 = dy * dy
        if (d2 < colDistSq[idx]) {
          colDistSq[idx] = d2
          colSeedY[idx] = ny
        }
      }
    }
  }

  // Pass 2: exact 1D horizontal lower envelope of parabolas f_q(x) = (x - q)^2 + colDistSq(q)
  const v = new Int32Array(w)
  const z = new Float64Array(w + 1)

  for (let y = 0; y < h; y += 1) {
    const rowOffset = y * w
    let k = -1

    for (let q = 0; q < w; q += 1) {
      if (colSeedY[rowOffset + q] < 0) {
        continue
      }
      const gq = colDistSq[rowOffset + q]
      let s = -INF

      while (k >= 0) {
        const u = v[k]
        const gu = colDistSq[rowOffset + u]
        s = (gq + q * q - (gu + u * u)) / (2 * (q - u))
        if (s > z[k]) {
          break
        }
        k -= 1
      }

      k += 1
      v[k] = q
      z[k] = k === 0 ? -INF : s
      z[k + 1] = INF
    }

    let ptr = 0
    for (let x = 0; x < w; x += 1) {
      while (ptr < k && z[ptr + 1] < x) {
        ptr += 1
      }
      const bestQ = v[ptr]
      const bestY = colSeedY[rowOffset + bestQ]
      const dx = x - bestQ
      distSq[rowOffset + x] = dx * dx + colDistSq[rowOffset + bestQ]
      nearestIdx[rowOffset + x] = bestY * w + bestQ
    }
  }

  return { distSq, nearestIdx }
}

/**
 * Resolution-adaptive foreground Exclusion Band width (in pixels) keeping 3x-4x upsampled
 * wispy hair and motion-blurred clothing spill out of clean background color estimation.
 */
export function computeExclusionBandRadius(
  width: number,
  height: number,
  overridePx?: number,
): number {
  if (overridePx !== undefined && Number.isFinite(overridePx)) {
    return Math.max(0, Math.round(overridePx))
  }
  const maxDim = Math.max(width, height)
  if (maxDim < 24) return 1
  return Math.round(clampNumber(maxDim / 160, 2, 14))
}

// ============================================================================
// O(N) Separable Box Filter & Guided Filter Alpha Refinement
// ============================================================================

export function boxFilter2D(
  src: Float32Array | Float64Array,
  width: number,
  height: number,
  radius: number,
): Float64Array {
  const size = width * height
  const temp = new Float64Array(size)
  const out = new Float64Array(size)
  const r = Math.max(1, Math.floor(radius))

  // Horizontal sliding window pass
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * width
    let sum = 0
    const initialRight = Math.min(width - 1, r)
    for (let x = 0; x <= initialRight; x += 1) {
      sum += src[rowOffset + x]
    }
    for (let x = 0; x < width; x += 1) {
      const left = Math.max(0, x - r)
      const right = Math.min(width - 1, x + r)
      temp[rowOffset + x] = sum / (right - left + 1)

      const nextAdd = x + r + 1
      if (nextAdd < width) sum += src[rowOffset + nextAdd]
      const prevRemove = x - r
      if (prevRemove >= 0) sum -= src[rowOffset + prevRemove]
    }
  }

  // Vertical cache-sequential sliding accumulator pass
  const colSum = new Float64Array(width)
  const initialBottom = Math.min(height - 1, r)
  for (let y = 0; y <= initialBottom; y += 1) {
    const rowOffset = y * width
    for (let x = 0; x < width; x += 1) {
      colSum[x] += temp[rowOffset + x]
    }
  }

  for (let y = 0; y < height; y += 1) {
    const top = Math.max(0, y - r)
    const bottom = Math.min(height - 1, y + r)
    const invCount = 1 / (bottom - top + 1)
    const rowOffset = y * width

    for (let x = 0; x < width; x += 1) {
      out[rowOffset + x] = colSum[x] * invCount
    }

    const nextAddY = y + r + 1
    if (nextAddY < height) {
      const addOffset = nextAddY * width
      for (let x = 0; x < width; x += 1) {
        colSum[x] += temp[addOffset + x]
      }
    }
    const prevRemoveY = y - r
    if (prevRemoveY >= 0) {
      const remOffset = prevRemoveY * width
      for (let x = 0; x < width; x += 1) {
        colSum[x] -= temp[remOffset + x]
      }
    }
  }

  return out
}

/**
 * Edge-preserving O(N) Guided Image Filter snapping upsampled matting alpha to full-resolution hair boundaries.
 */
export function guidedFilterAlpha(
  guideRgba: Uint8ClampedArray,
  rawAlpha: Float32Array,
  width: number,
  height: number,
  radius = 4,
  eps = 1e-3,
): Float32Array {
  const n = width * height
  const result = new Float32Array(n)
  if (n === 0) return result

  if (radius <= 0 || width < 2 || height < 2) {
    for (let i = 0; i < n; i += 1) {
      result[i] = clampNumber(rawAlpha[i] ?? 0, 0, 1)
    }
    return result
  }

  const guide = new Float64Array(n)
  const p = new Float64Array(n)
  const ii = new Float64Array(n)
  const ip = new Float64Array(n)

  for (let i = 0; i < n; i += 1) {
    const idx = i * 4
    const lum = (0.299 * guideRgba[idx] + 0.587 * guideRgba[idx + 1] + 0.114 * guideRgba[idx + 2]) / 255
    const alpha = clampNumber(rawAlpha[i] ?? 0, 0, 1)
    guide[i] = lum
    p[i] = alpha
    ii[i] = lum * lum
    ip[i] = lum * alpha
  }

  const meanI = boxFilter2D(guide, width, height, radius)
  const meanP = boxFilter2D(p, width, height, radius)
  const corrI = boxFilter2D(ii, width, height, radius)
  const corrIP = boxFilter2D(ip, width, height, radius)

  const a = new Float64Array(n)
  const b = new Float64Array(n)
  const safeEps = Math.max(1e-6, eps)

  for (let i = 0; i < n; i += 1) {
    const varI = Math.max(0, corrI[i] - meanI[i] * meanI[i])
    const covIP = corrIP[i] - meanI[i] * meanP[i]
    const coeffA = covIP / (varI + safeEps)
    a[i] = coeffA
    b[i] = meanP[i] - coeffA * meanI[i]
  }

  const meanA = boxFilter2D(a, width, height, radius)
  const meanB = boxFilter2D(b, width, height, radius)

  for (let i = 0; i < n; i += 1) {
    result[i] = clampNumber(meanA[i] * guide[i] + meanB[i], 0, 1)
  }

  return result
}

function erodeAlpha2D(
  alpha: Float32Array,
  width: number,
  height: number,
  radius: number,
): Float32Array {
  const n = width * height
  const r = Math.max(1, Math.floor(radius))
  const temp = new Float32Array(n)
  const out = new Float32Array(n)

  for (let y = 0; y < height; y += 1) {
    const row = y * width
    for (let x = 0; x < width; x += 1) {
      const left = Math.max(0, x - r)
      const right = Math.min(width - 1, x + r)
      let m = 1
      for (let k = left; k <= right; k += 1) {
        const v = alpha[row + k]
        if (v < m) m = v
      }
      temp[row + x] = m
    }
  }

  for (let y = 0; y < height; y += 1) {
    const top = Math.max(0, y - r)
    const bottom = Math.min(height - 1, y + r)
    const row = y * width
    for (let x = 0; x < width; x += 1) {
      let m = 1
      for (let k = top; k <= bottom; k += 1) {
        const v = temp[k * width + x]
        if (v < m) m = v
      }
      out[row + x] = m
    }
  }

  return out
}

/**
 * Resolution-adaptive dual-channel (Luminance + Warm/Cool Chroma) Guided Filter with interior
 * core solidity protection so 3x-4x upsampled MODNet boundaries snap to hair & clothing edges
 * without punching holes at bright-skin / dark-collar T-junctions.
 */
export function adaptiveGuidedFilterAlpha(
  guideRgba: Uint8ClampedArray,
  rawAlpha: Float32Array,
  width: number,
  height: number,
): Float32Array {
  const n = width * height
  if (n === 0) return new Float32Array(0)
  if (width < 16 || height < 16) {
    return guidedFilterAlpha(guideRgba, rawAlpha, width, height, 2, 1e-3)
  }

  const maxDim = Math.max(width, height)
  const radius = Math.round(clampNumber(maxDim / 155, 5, 12))
  const eps = 8e-4

  const gL = new Float64Array(n)
  const gC = new Float64Array(n)
  const p = new Float64Array(n)
  const ll = new Float64Array(n)
  const cc = new Float64Array(n)
  const lp = new Float64Array(n)
  const cp = new Float64Array(n)

  for (let i = 0; i < n; i += 1) {
    const idx = i * 4
    const r = guideRgba[idx] / 255
    const g = guideRgba[idx + 1] / 255
    const b = guideRgba[idx + 2] / 255
    const lum = 0.299 * r + 0.587 * g + 0.114 * b
    const chr = (r - b) * 0.7 + (r - g) * 0.3
    const a = clampNumber(rawAlpha[i] ?? 0, 0, 1)
    gL[i] = lum
    gC[i] = chr
    p[i] = a
    ll[i] = lum * lum
    cc[i] = chr * chr
    lp[i] = lum * a
    cp[i] = chr * a
  }

  const meanL = boxFilter2D(gL, width, height, radius)
  const meanC = boxFilter2D(gC, width, height, radius)
  const meanP = boxFilter2D(p, width, height, radius)
  const corrLL = boxFilter2D(ll, width, height, radius)
  const corrCC = boxFilter2D(cc, width, height, radius)
  const corrLP = boxFilter2D(lp, width, height, radius)
  const corrCP = boxFilter2D(cp, width, height, radius)

  const aL = new Float64Array(n)
  const aC = new Float64Array(n)
  const b0 = new Float64Array(n)

  for (let i = 0; i < n; i += 1) {
    const varL = Math.max(0, corrLL[i] - meanL[i] * meanL[i])
    const varC = Math.max(0, corrCC[i] - meanC[i] * meanC[i])
    const covLP = corrLP[i] - meanL[i] * meanP[i]
    const covCP = corrCP[i] - meanC[i] * meanP[i]
    const wL = covLP / (varL + eps)
    const wC = covCP / (varC + eps * 0.5)
    const totVar = varL + varC + 1e-6
    const fL = (varL + 0.5 * eps) / (totVar + eps)
    const fC = (varC + 0.5 * eps) / (totVar + eps)
    aL[i] = wL * fL
    aC[i] = wC * fC
    b0[i] = meanP[i] - aL[i] * meanL[i] - aC[i] * meanC[i]
  }

  const meanAL = boxFilter2D(aL, width, height, radius)
  const meanAC = boxFilter2D(aC, width, height, radius)
  const meanB0 = boxFilter2D(b0, width, height, radius)

  const coreRadius = Math.max(2, Math.round(radius * 0.35))
  const coreAlpha = erodeAlpha2D(rawAlpha, width, height, coreRadius)

  const out = new Float32Array(n)
  for (let i = 0; i < n; i += 1) {
    let val = clampNumber(meanAL[i] * gL[i] + meanAC[i] * gC[i] + meanB0[i], 0, 1)
    const ca = coreAlpha[i]
    if (ca > 0.9) {
      const floorVal = clampNumber((ca - 0.9) / 0.06, 0, 1)
      if (val < floorVal) val = floorVal
    }
    out[i] = val
  }

  return out
}

// ============================================================================
// Exclusion-Band Background Estimation, CIELAB Matting & Linear Unmixing
// ============================================================================

function trimmedChannelMean(values: number[]): number {
  if (values.length === 0) return 255
  values.sort((a, b) => a - b)
  const trim = Math.floor(values.length * 0.2)
  const start = trim
  const end = Math.max(start + 1, values.length - trim)
  let sum = 0
  for (let i = start; i < end; i += 1) {
    sum += values[i]
  }
  return Math.round(sum / (end - start))
}

/**
 * Estimate the dominant backdrop RGB using a robust trimmed mean over clean background pixels
 * outside an O(N) EDT foreground Exclusion Band (or the outer 4% border ring when alpha is absent).
 */
export function estimateOuterBackgroundRgb(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  alpha?: Float32Array,
  exclusionRadiusPx?: number,
): [number, number, number] {
  const n = width * height
  if (n === 0) return [255, 255, 255]

  const rs: number[] = []
  const gs: number[] = []
  const bs: number[] = []

  if (alpha && alpha.length >= n) {
    const rExcl = computeExclusionBandRadius(width, height, exclusionRadiusPx)
    const minDistSq = rExcl * rExcl
    const fgMask = new Uint8Array(n)
    for (let i = 0; i < n; i += 1) {
      if (alpha[i] >= 0.04) {
        fgMask[i] = 1
      }
    }
    const { distSq } = edt2D(fgMask, width, height)
    const step = Math.max(1, Math.floor(n / 4096))

    for (let i = 0; i < n; i += step) {
      if (alpha[i] < 0.02 && distSq[i] > minDistSq) {
        const idx = i * 4
        rs.push(rgba[idx])
        gs.push(rgba[idx + 1])
        bs.push(rgba[idx + 2])
      }
    }

    // Fallback when tight framing leaves < 16 samples outside the Exclusion Band
    if (rs.length < 16) {
      rs.length = 0
      gs.length = 0
      bs.length = 0
      for (let i = 0; i < n; i += step) {
        if (alpha[i] < 0.03) {
          const idx = i * 4
          rs.push(rgba[idx])
          gs.push(rgba[idx + 1])
          bs.push(rgba[idx + 2])
        }
      }
    }
  }

  if (rs.length < 16) {
    rs.length = 0
    gs.length = 0
    bs.length = 0

    const borderX = Math.max(1, Math.round(width * 0.04))
    const borderY = Math.max(1, Math.round(height * 0.04))
    const sideMaxY = Math.max(borderY, Math.round(height * 0.85))
    const step = Math.max(1, Math.floor(Math.max(width, height) / 256))

    for (let y = 0; y < borderY; y += step) {
      for (let x = 0; x < width; x += step) {
        const idx = (y * width + x) * 4
        rs.push(rgba[idx])
        gs.push(rgba[idx + 1])
        bs.push(rgba[idx + 2])
      }
    }
    for (let y = borderY; y < sideMaxY; y += step) {
      for (let x = 0; x < borderX; x += step) {
        const leftIdx = (y * width + x) * 4
        rs.push(rgba[leftIdx])
        gs.push(rgba[leftIdx + 1])
        bs.push(rgba[leftIdx + 2])

        const rightX = width - 1 - x
        if (rightX >= borderX) {
          const rightIdx = (y * width + rightX) * 4
          rs.push(rgba[rightIdx])
          gs.push(rgba[rightIdx + 1])
          bs.push(rgba[rightIdx + 2])
        }
      }
    }
  }

  return [trimmedChannelMean(rs), trimmedChannelMean(gs), trimmedChannelMean(bs)]
}

function labPivot(t: number): number {
  return t > 0.008856451679 ? Math.cbrt(t) : 7.787037037 * t + 16 / 116
}

function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  const rl = srgbByteToLinear(r)
  const gl = srgbByteToLinear(g)
  const bl = srgbByteToLinear(b)

  const x = (0.4124564 * rl + 0.3575761 * gl + 0.1804375 * bl) / 0.95047
  const y = 0.2126729 * rl + 0.7151522 * gl + 0.072175 * bl
  const z = (0.0193339 * rl + 0.119192 * gl + 0.9503041 * bl) / 1.08883

  const fx = labPivot(x)
  const fy = labPivot(y)
  const fz = labPivot(z)

  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}

/**
 * Zero-model studio backdrop alpha estimator combining CIELAB perceptual deltaE ramp
 * with border-connected flood fill so interior white features (eyes, teeth, shirt collars) stay opaque.
 */
export function computePureBackdropAlpha(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): Float32Array {
  const n = width * height
  const alpha = new Float32Array(n)
  if (n === 0) return alpha

  const [bgR, bgG, bgB] = estimateOuterBackgroundRgb(rgba, width, height)
  const [bgL, bgA, bgLabB] = rgbToLab(bgR, bgG, bgB)

  const deltaE = new Float32Array(n)
  const low = 8
  const high = 26
  const invRange = 1 / (high - low)

  for (let i = 0; i < n; i += 1) {
    const idx = i * 4
    const [l, a, b] = rgbToLab(rgba[idx], rgba[idx + 1], rgba[idx + 2])
    const dl = l - bgL
    const da = a - bgA
    const db = b - bgLabB
    deltaE[i] = Math.sqrt(dl * dl + da * da + db * db)
  }

  const visited = new Uint8Array(n)
  const queue = new Int32Array(n)
  let head = 0
  let tail = 0

  const trySeed = (pos: number): void => {
    if (visited[pos] === 0 && deltaE[pos] < high) {
      visited[pos] = 1
      queue[tail] = pos
      tail += 1
    }
  }

  for (let x = 0; x < width; x += 1) trySeed(x)
  for (let y = 1; y < height; y += 1) {
    trySeed(y * width)
    if (width > 1) trySeed(y * width + (width - 1))
  }
  const bottomStart = (height - 1) * width
  const leftCornerEnd = Math.floor(width * 0.15)
  const rightCornerStart = Math.ceil(width * 0.85)
  for (let x = 1; x < leftCornerEnd; x += 1) trySeed(bottomStart + x)
  for (let x = rightCornerStart; x < width - 1; x += 1) trySeed(bottomStart + x)

  while (head < tail) {
    const pos = queue[head]
    head += 1
    const x = pos % width
    const y = (pos - x) / width

    if (x > 0) {
      const left = pos - 1
      if (visited[left] === 0 && deltaE[left] < high) {
        visited[left] = 1
        queue[tail] = left
        tail += 1
      }
    }
    if (x + 1 < width) {
      const right = pos + 1
      if (visited[right] === 0 && deltaE[right] < high) {
        visited[right] = 1
        queue[tail] = right
        tail += 1
      }
    }
    if (y > 0) {
      const up = pos - width
      if (visited[up] === 0 && deltaE[up] < high) {
        visited[up] = 1
        queue[tail] = up
        tail += 1
      }
    }
    if (y + 1 < height) {
      const down = pos + width
      if (visited[down] === 0 && deltaE[down] < high) {
        visited[down] = 1
        queue[tail] = down
        tail += 1
      }
    }
  }

  for (let i = 0; i < n; i += 1) {
    alpha[i] = visited[i] === 0 ? 1 : clampNumber((deltaE[i] - low) * invRange, 0, 1)
  }

  return guidedFilterAlpha(rgba, alpha, width, height, 2, 1e-3)
}

/**
 * Unmix source backdrop spill from semi-transparent portrait boundary pixels in scene-linear light
 * (`I_lin = alpha * F_lin + (1 - alpha) * B_lin`), with optional inward foreground prior ridge
 * regularization (`fgPriorRgb`) so dark hair against bright walls recovers true strand darkness
 * without gamma-curve gray halos or small-alpha division noise.
 */
export function decontaminatePixelRgb(
  r: number,
  g: number,
  b: number,
  alpha: number,
  bgRgb: readonly [number, number, number],
  strength = 0.88,
  fgPriorRgb?: readonly [number, number, number],
): [number, number, number] {
  if (alpha <= 0.015 || alpha >= 0.985 || strength <= 0) {
    return [clampNumber(r, 0, 255), clampNumber(g, 0, 255), clampNumber(b, 0, 255)]
  }

  const s = clampNumber(strength, 0, 1)
  const invAlpha = 1 - alpha

  const iLinR = srgbByteToLinear(r)
  const iLinG = srgbByteToLinear(g)
  const iLinB = srgbByteToLinear(b)

  const bLinR = srgbByteToLinear(bgRgb[0])
  const bLinG = srgbByteToLinear(bgRgb[1])
  const bLinB = srgbByteToLinear(bgRgb[2])

  let fLinR: number
  let fLinG: number
  let fLinB: number

  if (fgPriorRgb) {
    const pLinR = srgbByteToLinear(fgPriorRgb[0])
    const pLinG = srgbByteToLinear(fgPriorRgb[1])
    const pLinB = srgbByteToLinear(fgPriorRgb[2])
    const lambda = 0.06 * invAlpha * invAlpha + 0.004
    const denom = alpha * alpha + lambda

    fLinR = clampNumber((alpha * (iLinR - invAlpha * bLinR) + lambda * pLinR) / denom, 0, 1)
    fLinG = clampNumber((alpha * (iLinG - invAlpha * bLinG) + lambda * pLinG) / denom, 0, 1)
    fLinB = clampNumber((alpha * (iLinB - invAlpha * bLinB) + lambda * pLinB) / denom, 0, 1)
  } else {
    const denom = Math.max(alpha, 0.15)
    fLinR = clampNumber((iLinR - invAlpha * bLinR) / denom, 0, 1)
    fLinG = clampNumber((iLinG - invAlpha * bLinG) / denom, 0, 1)
    fLinB = clampNumber((iLinB - invAlpha * bLinB) / denom, 0, 1)
  }

  let fr = linearToSrgbByte(fLinR)
  let fg = linearToSrgbByte(fLinG)
  let fb = linearToSrgbByte(fLinB)

  if (alpha < 0.65) {
    const bgLuma = 0.299 * bgRgb[0] + 0.587 * bgRgb[1] + 0.114 * bgRgb[2]
    const bcr = bgRgb[0] - bgLuma
    const bcg = bgRgb[1] - bgLuma
    const bcb = bgRgb[2] - bgLuma
    const bgChromaSq = bcr * bcr + bcg * bcg + bcb * bcb

    if (bgChromaSq > 625) {
      const fLuma = 0.299 * fr + 0.587 * fg + 0.114 * fb
      const fcr = fr - fLuma
      const fcg = fg - fLuma
      const fcb = fb - fLuma
      const proj = (fcr * bcr + fcg * bcg + fcb * bcb) / bgChromaSq
      if (proj > 0) {
        const spillFactor = Math.min(0.6, proj * invAlpha * s * 0.65)
        fr = clampNumber(fr - bcr * spillFactor, 0, 255)
        fg = clampNumber(fg - bcg * spillFactor, 0, 255)
        fb = clampNumber(fb - bcb * spillFactor, 0, 255)
      }
    }
  }

  return [
    clampNumber(r * (1 - s) + fr * s, 0, 255),
    clampNumber(g * (1 - s) + fg * s, 0, 255),
    clampNumber(b * (1 - s) + fb * s, 0, 255),
  ]
}

// ============================================================================
// Portrait Auto-Framing Heuristics From Matte Alpha
// ============================================================================

const DEFAULT_FRAMING: PortraitFramingHints = {
  centerX: 0.5,
  centerY: 0.45,
  zoom: 1,
  headTopRatio: 0.1,
  headHeightRatio: 0.58,
}

/**
 * Estimate head top, head height, horizontal centroid, and recommended ID-photo pan/zoom
 * from a foreground portrait alpha matte, falling back cleanly on uniform or degenerate masks.
 */
export function detectPortraitFramingFromAlpha(
  alpha: Float32Array,
  width: number,
  height: number,
): PortraitFramingHints {
  const n = width * height
  if (width < 4 || height < 4 || alpha.length < n) {
    return { ...DEFAULT_FRAMING }
  }

  const rowCounts = new Int32Array(height)
  const rowMinX = new Int32Array(height)
  const rowMaxX = new Int32Array(height)
  let totalFg = 0

  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * width
    let count = 0
    let minX = width
    let maxX = -1
    for (let x = 0; x < width; x += 1) {
      if (alpha[rowOffset + x] >= 0.5) {
        count += 1
        if (x < minX) minX = x
        if (x > maxX) maxX = x
      }
    }
    rowCounts[y] = count
    rowMinX[y] = minX
    rowMaxX[y] = maxX
    totalFg += count
  }

  const fgCoverage = totalFg / n
  if (fgCoverage < 0.005 || fgCoverage > 0.985) {
    return { ...DEFAULT_FRAMING }
  }

  const minRowFg = Math.max(2, Math.ceil(width * 0.015))
  let headTopY = -1
  for (let y = 0; y < height; y += 1) {
    if (rowCounts[y >= 0 ? y : 0] >= minRowFg) {
      headTopY = y
      break
    }
  }
  if (headTopY < 0) return { ...DEFAULT_FRAMING }

  const scanEndY = Math.min(height - 1, headTopY + Math.round(height * 0.35))
  let peakHeadWidth = 0
  let reachedPeak = false
  for (let y = headTopY; y <= scanEndY; y += 1) {
    const span = rowMaxX[y] >= rowMinX[y] ? rowMaxX[y] - rowMinX[y] + 1 : 0
    if (span >= peakHeadWidth) {
      peakHeadWidth = span
      if (y - headTopY >= Math.max(2, Math.round(height * 0.04))) {
        reachedPeak = true
      }
    } else if (reachedPeak && span < peakHeadWidth * 0.82) {
      break
    }
  }

  if (peakHeadWidth <= 0) return { ...DEFAULT_FRAMING }

  const estimatedHeadHeightPx = peakHeadWidth * 1.28
  const headTopRatio = clampNumber(headTopY / height, 0, 0.75)
  const headHeightRatio = clampNumber(estimatedHeadHeightPx / height, 0.18, 0.72)

  const headBottomY = Math.min(height - 1, Math.round(headTopY + headHeightRatio * height))
  let sumX = 0
  let weightSum = 0
  for (let y = headTopY; y <= headBottomY; y += 1) {
    const rowOffset = y * width
    for (let x = 0; x < width; x += 1) {
      const a = alpha[rowOffset + x]
      if (a >= 0.5) {
        sumX += x * a
        weightSum += a
      }
    }
  }

  const centerX = weightSum > 0 ? clampNumber(sumX / weightSum / width, 0.15, 0.85) : 0.5
  const cropHeightFrac = clampNumber(headHeightRatio / 0.6, 0.45, 1)
  const zoom = clampNumber(1 / cropHeightFrac, 1, 2.2)
  const cropTopFrac = headTopRatio - 0.1 * cropHeightFrac
  const centerY = clampNumber(cropTopFrac + cropHeightFrac / 2, 0.2, 0.8)

  return {
    centerX,
    centerY,
    zoom,
    headTopRatio,
    headHeightRatio,
  }
}
