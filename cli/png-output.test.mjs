/**
 * [INPUT]: depends on vitest, node:zlib, and decodeValidatedPng/decodeValidatedJpeg/decodeValidatedExportImage from ./png-output.mjs
 * [OUTPUT]: Vitest suite verifying PNG IHDR, JPEG SOI/SOF0-SOF2/EOI, proportional downscale, and maxBytes binary validation
 * [POS]: automated unit test suite for cli/png-output.mjs
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { describe, expect, it } from 'vitest'
import { deflateSync } from 'node:zlib'
import { decodeValidatedExportImage, decodeValidatedJpeg, decodeValidatedPng } from './png-output.mjs'

// Produce a standards-compliant PNG in memory so the CLI integrity contract
// does not depend on an externally generated or potentially corrupt fixture.
function crc32(bytes) {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const name = Buffer.from(type, 'ascii')
  const size = Buffer.alloc(4)
  size.writeUInt32BE(data.length)
  const payload = Buffer.concat([name, data])
  const checksum = Buffer.alloc(4)
  checksum.writeUInt32BE(crc32(payload))
  return Buffer.concat([size, payload, checksum])
}

function transparentPng(width, height) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // 8-bit per channel
  ihdr[9] = 6 // RGBA
  const rows = Buffer.alloc(height * (1 + width * 4)) // filter byte + transparent pixels
  return Buffer.concat([signature, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))])
}

function syntheticJpeg(width, height, { sofMarker = 0xc0, extraPaddingBytes = 0, includeEoi = true, includeSof = true } = {}) {
  const soi = Buffer.from([0xff, 0xd8])
  // APP0 JFIF segment: marker (2) + length 16 (2) + 14-byte payload
  const app0 = Buffer.from([
    0xff, 0xe0, 0x00, 0x10,
    0x4a, 0x46, 0x49, 0x46, 0x00,
    0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
  ])
  // SOF0/SOF1/SOF2 segment: marker (2) + length 11 (2) + precision (1) + height (2) + width (2) + 1 component (4)
  const sof = Buffer.alloc(13)
  sof[0] = 0xff
  sof[1] = sofMarker
  sof.writeUInt16BE(11, 2)
  sof[4] = 8
  sof.writeUInt16BE(height, 5)
  sof.writeUInt16BE(width, 7)
  sof[9] = 1
  sof[10] = 1
  sof[11] = 0x11
  sof[12] = 0

  // SOS segment + minimal scan payload
  const sos = Buffer.from([0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x00])
  const pad = extraPaddingBytes > 0 ? Buffer.alloc(extraPaddingBytes, 0x11) : Buffer.alloc(0)
  const eoi = includeEoi ? Buffer.from([0xff, 0xd9]) : Buffer.alloc(0)
  return Buffer.concat([soi, app0, ...(includeSof ? [sof] : []), sos, pad, eoi])
}

const golden = transparentPng(240, 240)
const asDataUrl = 'data:image/png;base64,' + golden.toString('base64')

describe('CLI PNG output', () => {
  it('decodes a real transparent PNG only at the exact dimensions', () => {
    expect(decodeValidatedPng(asDataUrl, 240, 240).equals(golden)).toBe(true)
    expect(() => decodeValidatedPng(asDataUrl, 239, 240)).toThrow(/dimensions mismatch/)
    expect(() => decodeValidatedPng(asDataUrl, 240, 241)).toThrow(/dimensions mismatch/)
  })
  it('rejects malformed output, bad MIME type, and absent dimension metadata', () => {
    expect(() => decodeValidatedPng('data:image/png;base64,AAAA', 240, 240)).toThrow(/signature|IHDR/)
    expect(() => decodeValidatedPng('data:text/html;base64,AAAA', 240, 240)).toThrow(/not a PNG/)
    expect(() => decodeValidatedPng(asDataUrl, undefined, 240)).toThrow(/expected dimensions/)
  })
})

describe('CLI JPEG output', () => {
  it('decodes valid SOF0, SOF1, and SOF2 JPEGs at exact dimensions', () => {
    for (const sofMarker of [0xc0, 0xc1, 0xc2]) {
      const jpg = syntheticJpeg(1080, 1920, { sofMarker })
      const url = 'data:image/jpeg;base64,' + jpg.toString('base64')
      expect(decodeValidatedJpeg(url, 1080, 1920).equals(jpg)).toBe(true)
    }
  })

  it('rejects mismatched dimensions unless proportional downscale is allowed', () => {
    const downscaled = syntheticJpeg(918, 1632) // 0.85x of 1080x1920
    const downscaledUrl = 'data:image/jpeg;base64,' + downscaled.toString('base64')

    expect(() => decodeValidatedJpeg(downscaledUrl, 1080, 1920)).toThrow(/dimensions mismatch/)
    expect(decodeValidatedJpeg(downscaledUrl, 1080, 1920, { allowDownscaled: true }).equals(downscaled)).toBe(true)

    // Non-proportional crop/stretch must still be rejected even with allowDownscaled
    const distorted = syntheticJpeg(540, 1920)
    const distortedUrl = 'data:image/jpeg;base64,' + distorted.toString('base64')
    expect(() => decodeValidatedJpeg(distortedUrl, 1080, 1920, { allowDownscaled: true })).toThrow(/dimensions mismatch/)

    // Upscaled image must be rejected even with allowDownscaled
    const upscaled = syntheticJpeg(1200, 2133)
    const upscaledUrl = 'data:image/jpeg;base64,' + upscaled.toString('base64')
    expect(() => decodeValidatedJpeg(upscaledUrl, 1080, 1920, { allowDownscaled: true })).toThrow(/dimensions mismatch/)
  })

  it('enforces maxBytes ceiling on decoded JPEG buffers', () => {
    const jpg = syntheticJpeg(1080, 1920, { extraPaddingBytes: 500 })
    const url = 'data:image/jpeg;base64,' + jpg.toString('base64')

    expect(decodeValidatedJpeg(url, 1080, 1920, { maxBytes: jpg.length }).equals(jpg)).toBe(true)
    expect(() => decodeValidatedJpeg(url, 1080, 1920, { maxBytes: jpg.length - 1 })).toThrow(/exceeds maxBytes/)
  })

  it('rejects missing SOI, missing EOI, missing SOF, and wrong MIME types', () => {
    const noSoi = Buffer.from([0x00, 0x00, 0xff, 0xd9])
    expect(() => decodeValidatedJpeg('data:image/jpeg;base64,' + noSoi.toString('base64'), 100, 100)).toThrow(/SOI/)

    const noEoi = syntheticJpeg(100, 100, { includeEoi: false })
    expect(() => decodeValidatedJpeg('data:image/jpeg;base64,' + noEoi.toString('base64'), 100, 100)).toThrow(/EOI/)

    const noSof = syntheticJpeg(100, 100, { includeSof: false })
    expect(() => decodeValidatedJpeg('data:image/jpeg;base64,' + noSof.toString('base64'), 100, 100)).toThrow(/SOF/)

    expect(() => decodeValidatedJpeg(asDataUrl, 240, 240)).toThrow(/not a JPEG/)
  })
})

describe('CLI unified export image validator', () => {
  it('dispatches PNG and JPEG data URLs and enforces maxBytes on both', () => {
    const pngRes = decodeValidatedExportImage(asDataUrl, 240, 240, { maxBytes: golden.length })
    expect(pngRes).toEqual({
      bytes: golden,
      mimeType: 'image/png',
      extension: 'png',
      width: 240,
      height: 240,
    })
    expect(() => decodeValidatedExportImage(asDataUrl, 240, 240, { maxBytes: golden.length - 1 })).toThrow(/exceeds maxBytes/)

    const jpg = syntheticJpeg(918, 1632)
    const jpgUrl = 'data:image/jpeg;base64,' + jpg.toString('base64')
    const jpgRes = decodeValidatedExportImage(jpgUrl, 1080, 1920, { allowDownscaled: true, maxBytes: 1_000_000 })
    expect(jpgRes).toEqual({
      bytes: jpg,
      mimeType: 'image/jpeg',
      extension: 'jpg',
      width: 918,
      height: 1632,
    })

    expect(() => decodeValidatedExportImage('data:image/webp;base64,AAAA', 240, 240)).toThrow(/PNG or JPEG/)
  })
})
