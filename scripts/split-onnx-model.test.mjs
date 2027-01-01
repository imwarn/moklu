/**
 * [INPUT]: depends on node:fs/promises, node:os, node:path, vitest, and ./split-onnx-model.mjs
 * [OUTPUT]: verifies <=24 MiB Cloudflare Pages chunk enforcement, path-traversal token guards, disk chunk splitting, and SHA-256 directory verification
 * [POS]: Node-environment unit test suite for scripts/split-onnx-model.mjs
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  splitModelBuffer,
  splitModelFile,
  verifySplitModelDirectory,
} from './split-onnx-model.mjs'

describe('scripts/split-onnx-model.mjs', () => {
  it('splits a binary ONNX file into <=16 MiB immutable chunks + SHA-256 manifest and verifies on disk', async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'moklu-model-split-'))
    try {
      const rawBytes = new Uint8Array(2_500_000)
      for (let i = 0; i < rawBytes.byteLength; i += 1) {
        rawBytes[i] = (i * 73 + 19) & 0xff
      }
      const inputOnnx = path.join(tmpDir, 'raw-lama.onnx')
      const outDir = path.join(tmpDir, 'out-models')
      await writeFile(inputOnnx, rawBytes)

      const written = await splitModelFile({
        inputPath: inputOnnx,
        outDir,
        id: 'lama-test',
        version: 'v1',
        license: 'Apache-2.0',
        chunkMb: 1,
      })

      expect(written.manifest.chunks).toHaveLength(3)
      expect(written.manifest.totalBytes).toBe(rawBytes.byteLength)
      expect(written.manifest.chunks[0].url).toBe('/models/lama-test.v1.part00.bin')
      expect(written.manifest.chunks[2].url).toBe('/models/lama-test.v1.part02.bin')

      const verified = await verifySplitModelDirectory(written.manifestPath)
      expect(verified.ok).toBe(true)
      expect(verified.totalBytes).toBe(rawBytes.byteLength)
      expect(verified.chunks).toBe(3)
    } finally {
      await rm(tmpDir, { recursive: true, force: true })
    }
  })

  it('rejects unsafe path tokens, non-root URL prefixes, and >24 MiB chunk sizes', () => {
    expect(() =>
      splitModelBuffer({
        buffer: new Uint8Array(64),
        id: 'bad-size',
        chunkBytes: 25 * 1024 * 1024,
      }),
    ).toThrow(/24 MiB/)

    expect(() =>
      splitModelBuffer({
        buffer: new Uint8Array(64),
        id: '../escape',
      }),
    ).toThrow(/Invalid model id/)

    expect(() =>
      splitModelBuffer({
        buffer: new Uint8Array(64),
        id: 'valid-id',
        urlPrefix: 'https://external.cdn/models',
      }),
    ).toThrow(/same-origin CSP/)
  })
})
