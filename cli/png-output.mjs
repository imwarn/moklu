/**
 * [INPUT]: depends on Node.js Buffer binary readers (no external module imports)
 * [OUTPUT]: exports decodeValidatedPng, decodeValidatedJpeg, and decodeValidatedExportImage
 * [POS]: PNG/JPEG data-URL binary decoder, IHDR/SOF dimension gate, and max-bytes enforcer in cli/, called by cli/export.mjs before writing exported files
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

function assertExpectedDimensions(width, height) {
  if (!Number.isSafeInteger(width) || width <= 0 || !Number.isSafeInteger(height) || height <= 0) {
    throw new Error('CLI export result has missing or invalid expected dimensions')
  }
}

function assertMaxBytes(bytes, maxBytes) {
  if (maxBytes === undefined) return
  if (!Number.isFinite(maxBytes) || maxBytes <= 0) {
    throw new Error('CLI export maxBytes option must be a positive finite number')
  }
  if (bytes.length > maxBytes) {
    throw new Error(`CLI export image size ${bytes.length} bytes exceeds maxBytes limit of ${maxBytes} bytes`)
  }
}

/** Decode the headless browser's PNG and reject any incorrect output before disk writes. */
export function decodeValidatedPng(dataUrl, expectedWidth, expectedHeight) {
  assertExpectedDimensions(expectedWidth, expectedHeight)
  const match = typeof dataUrl === 'string'
    ? /^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/i.exec(dataUrl)
    : null
  if (!match) throw new Error('CLI export result is not a PNG data URL')
  const bytes = Buffer.from(match[1], 'base64')
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  if (bytes.length < 33 || !bytes.subarray(0, 8).equals(signature) ||
      bytes.readUInt32BE(8) !== 13 || bytes.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error('CLI export PNG is missing a valid signature or IHDR')
  }
  const actualWidth = bytes.readUInt32BE(16)
  const actualHeight = bytes.readUInt32BE(20)
  if (actualWidth !== expectedWidth || actualHeight !== expectedHeight) {
    throw new Error(`CLI PNG dimensions mismatch: expected ${expectedWidth}×${expectedHeight}, got ${actualWidth}×${actualHeight}`)
  }
  return bytes
}

function parseJpegSofDimensions(bytes) {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error('CLI export JPEG is missing a valid SOI marker (0xFFD8)')
  }
  if (bytes[bytes.length - 2] !== 0xff || bytes[bytes.length - 1] !== 0xd9) {
    throw new Error('CLI export JPEG is missing a valid EOI marker (0xFFD9)')
  }

  let offset = 2
  while (offset < bytes.length) {
    if (bytes[offset] !== 0xff) {
      throw new Error('CLI export JPEG has a malformed segment marker')
    }
    while (offset < bytes.length && bytes[offset] === 0xff) {
      offset += 1
    }
    if (offset >= bytes.length) break

    const marker = bytes[offset]
    offset += 1

    // EOI or Start of Scan (SOF must appear before SOS).
    if (marker === 0xd9 || marker === 0xda) break
    // Standalone markers without a 2-byte length prefix.
    if (marker === 0x01 || marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7)) continue

    if (offset + 2 > bytes.length) {
      throw new Error('CLI export JPEG has a truncated segment header')
    }
    const segmentLength = bytes.readUInt16BE(offset)
    if (segmentLength < 2 || offset + segmentLength > bytes.length) {
      throw new Error('CLI export JPEG has an invalid segment length')
    }

    // SOF0 (Baseline DCT), SOF1 (Extended Sequential DCT), SOF2 (Progressive DCT).
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if (segmentLength < 8) {
        throw new Error('CLI export JPEG has a truncated SOF frame header')
      }
      const height = bytes.readUInt16BE(offset + 3)
      const width = bytes.readUInt16BE(offset + 5)
      if (width <= 0 || height <= 0) {
        throw new Error('CLI export JPEG SOF frame header has non-positive dimensions')
      }
      return { width, height }
    }

    offset += segmentLength
  }

  throw new Error('CLI export JPEG is missing a valid SOF0/SOF1/SOF2 frame header')
}

function isProportionalDownscale(actualWidth, actualHeight, expectedWidth, expectedHeight) {
  if (actualWidth <= 0 || actualHeight <= 0) return false
  if (actualWidth > expectedWidth || actualHeight > expectedHeight) return false
  // Allow up to ±2 px cumulative integer rounding error across progressive 0.85x steps.
  const crossDelta = Math.abs(actualWidth * expectedHeight - actualHeight * expectedWidth)
  return crossDelta <= 2 * (expectedWidth + expectedHeight)
}

function decodeValidatedJpegWithMeta(dataUrl, expectedWidth, expectedHeight, options = { allowDownscaled: false, maxBytes: undefined }) {
  assertExpectedDimensions(expectedWidth, expectedHeight)
  const { allowDownscaled = false, maxBytes = undefined } = options ?? {}

  const match = typeof dataUrl === 'string'
    ? /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/i.exec(dataUrl)
    : null
  if (!match) throw new Error('CLI export result is not a JPEG data URL')

  const bytes = Buffer.from(match[1], 'base64')
  const { width: actualWidth, height: actualHeight } = parseJpegSofDimensions(bytes)

  const exactMatch = actualWidth === expectedWidth && actualHeight === expectedHeight
  if (!exactMatch) {
    if (!allowDownscaled || !isProportionalDownscale(actualWidth, actualHeight, expectedWidth, expectedHeight)) {
      const hint = allowDownscaled ? ' (or proportional downscale)' : ''
      throw new Error(`CLI JPEG dimensions mismatch: expected ${expectedWidth}×${expectedHeight}${hint}, got ${actualWidth}×${actualHeight}`)
    }
  }

  assertMaxBytes(bytes, maxBytes)
  return { bytes, width: actualWidth, height: actualHeight }
}

/** Decode the headless browser's JPEG, verifying SOI/EOI, SOF dimensions, and optional byte ceiling. */
export function decodeValidatedJpeg(
  dataUrl,
  expectedWidth,
  expectedHeight,
  options = { allowDownscaled: false, maxBytes: undefined },
) {
  return decodeValidatedJpegWithMeta(dataUrl, expectedWidth, expectedHeight, options).bytes
}

/**
 * Unified validator for headless CLI export outputs (PNG or JPEG).
 * Returns decoded binary bytes, verified MIME type, file extension, and actual pixel dimensions.
 */
export function decodeValidatedExportImage(
  dataUrl,
  expectedWidth,
  expectedHeight,
  options = { allowDownscaled: false, maxBytes: undefined },
) {
  if (typeof dataUrl !== 'string') {
    throw new Error('CLI export result must be a PNG or JPEG data URL')
  }
  if (/^data:image\/png;base64,/i.test(dataUrl)) {
    const bytes = decodeValidatedPng(dataUrl, expectedWidth, expectedHeight)
    assertMaxBytes(bytes, options?.maxBytes)
    return {
      bytes,
      mimeType: 'image/png',
      extension: 'png',
      width: expectedWidth,
      height: expectedHeight,
    }
  }
  if (/^data:image\/jpeg;base64,/i.test(dataUrl)) {
    const { bytes, width, height } = decodeValidatedJpegWithMeta(dataUrl, expectedWidth, expectedHeight, options)
    return {
      bytes,
      mimeType: 'image/jpeg',
      extension: 'jpg',
      width,
      height,
    }
  }
  throw new Error('CLI export result must be a PNG or JPEG data URL')
}
