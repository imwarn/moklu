#!/usr/bin/env node
/**
 * [INPUT]: depends on node:crypto, node:fs/promises, node:path, and node:url; reads a local .onnx binary and CLI flags (--input, --id, --version, --license, --out-dir, --url-prefix, --chunk-mb)
 * [OUTPUT]: exports MAX_CLOUDFLARE_SAFE_CHUNK_MB, DEFAULT_CHUNK_MB, sha256Hex, splitModelBuffer, splitModelFile, verifySplitModelDirectory, and CLI entry writing immutable <=16 MiB .partNN.bin chunks + .manifest.json
 * [POS]: build/asset-prep utility in scripts/ splitting >25 MiB ONNX models into Cloudflare-Pages-safe immutable chunks consumed by src/tools/localModelManager.ts under public/models/
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const MAX_CLOUDFLARE_SAFE_CHUNK_MB = 24
export const DEFAULT_CHUNK_MB = 16

const SAFE_TOKEN_RE = /^[a-z0-9][a-z0-9._-]{0,63}$/i

export function sha256Hex(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

function assertSafeToken(label, value) {
  if (typeof value !== 'string' || !SAFE_TOKEN_RE.test(value) || value.includes('..')) {
    throw new Error(`Invalid ${label} "${String(value)}": use alphanumeric, '.', '_', or '-' only.`)
  }
}

/**
 * Split an in-memory ONNX binary buffer into fixed-size `<= 24 MiB` chunks and return
 * the manifest JSON object plus `{ filename, bytes }` chunk payloads.
 */
export function splitModelBuffer({
  buffer,
  id,
  version = 'v1',
  license = 'Apache-2.0',
  urlPrefix = '/models',
  chunkBytes = DEFAULT_CHUNK_MB * 1024 * 1024,
}) {
  assertSafeToken('model id', id)
  assertSafeToken('model version', version)

  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
  if (bytes.byteLength === 0) {
    throw new Error(`Cannot split empty model buffer for "${id}".`)
  }

  const maxChunkBytes = MAX_CLOUDFLARE_SAFE_CHUNK_MB * 1024 * 1024
  if (!Number.isInteger(chunkBytes) || chunkBytes <= 0 || chunkBytes > maxChunkBytes) {
    throw new Error(
      `chunkBytes (${chunkBytes}) must be a positive integer <= ${maxChunkBytes} (24 MiB Cloudflare Pages ceiling).`,
    )
  }

  const normalizedPrefix = urlPrefix.replace(/\/+$/, '') || '/models'
  if (!normalizedPrefix.startsWith('/')) {
    throw new Error(`urlPrefix "${urlPrefix}" must start with "/" for same-origin CSP compliance.`)
  }

  const fullSha256 = sha256Hex(bytes)
  const chunkCount = Math.ceil(bytes.byteLength / chunkBytes)
  const padWidth = Math.max(2, String(chunkCount - 1).length)
  const chunkFiles = []
  const manifestChunks = []

  for (let index = 0; index < chunkCount; index += 1) {
    const start = index * chunkBytes
    const end = Math.min(bytes.byteLength, start + chunkBytes)
    const slice = bytes.subarray(start, end)
    const filename = `${id}.${version}.part${String(index).padStart(padWidth, '0')}.bin`
    const chunkSha = sha256Hex(slice)

    chunkFiles.push({
      filename,
      bytes: slice,
    })
    manifestChunks.push({
      index,
      url: `${normalizedPrefix}/${filename}`,
      bytes: slice.byteLength,
      sha256: chunkSha,
    })
  }

  const manifestFilename = `${id}.${version}.manifest.json`
  const manifest = {
    schemaVersion: 1,
    id,
    version,
    license,
    totalBytes: bytes.byteLength,
    sha256: fullSha256,
    chunkBytes,
    chunks: manifestChunks,
  }

  return {
    manifestFilename,
    manifest,
    chunkFiles,
  }
}

/**
 * Read a `.onnx` file from disk, split it into immutable `.partNN.bin` files, and write the `.manifest.json`.
 */
export async function splitModelFile({
  inputPath,
  outDir = 'public/models',
  id,
  version = 'v1',
  license = 'Apache-2.0',
  urlPrefix = '/models',
  chunkMb = DEFAULT_CHUNK_MB,
}) {
  if (!inputPath) {
    throw new Error('Missing required --input <path-to-model.onnx>.')
  }
  const chunkBytes = Math.round(Number(chunkMb) * 1024 * 1024)
  const rawBuffer = await readFile(inputPath)
  const inferredId =
    id ??
    path
      .basename(inputPath)
      .replace(/\.onnx$/i, '')
      .replace(/[^a-z0-9._-]+/gi, '-')

  const result = splitModelBuffer({
    buffer: new Uint8Array(rawBuffer),
    id: inferredId,
    version,
    license,
    urlPrefix,
    chunkBytes,
  })

  await mkdir(outDir, { recursive: true })
  for (const part of result.chunkFiles) {
    await writeFile(path.join(outDir, part.filename), part.bytes)
  }
  const manifestPath = path.join(outDir, result.manifestFilename)
  await writeFile(manifestPath, `${JSON.stringify(result.manifest, null, 2)}\n`, 'utf8')

  return {
    manifestPath,
    manifest: result.manifest,
    writtenChunks: result.chunkFiles.map((f) => path.join(outDir, f.filename)),
  }
}

/**
 * Verify every chunk file and total SHA-256 checksum declared in a written `.manifest.json`.
 */
export async function verifySplitModelDirectory(manifestPath) {
  const dir = path.dirname(manifestPath)
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  const assembled = new Uint8Array(manifest.totalBytes)
  let offset = 0

  for (const entry of manifest.chunks) {
    const filename = path.basename(entry.url)
    const partBytes = new Uint8Array(await readFile(path.join(dir, filename)))
    if (partBytes.byteLength !== entry.bytes) {
      throw new Error(
        `Chunk ${filename} size mismatch: expected ${entry.bytes}, got ${partBytes.byteLength}`,
      )
    }
    const actualChunkHash = sha256Hex(partBytes)
    if (actualChunkHash !== entry.sha256) {
      throw new Error(
        `Chunk ${filename} SHA-256 mismatch: expected ${entry.sha256}, got ${actualChunkHash}`,
      )
    }
    assembled.set(partBytes, offset)
    offset += partBytes.byteLength
  }

  if (offset !== manifest.totalBytes) {
    throw new Error(`Reassembled byte count ${offset} !== manifest.totalBytes ${manifest.totalBytes}`)
  }
  const fullHash = sha256Hex(assembled)
  if (fullHash !== manifest.sha256) {
    throw new Error(`Reassembled SHA-256 mismatch: expected ${manifest.sha256}, got ${fullHash}`)
  }
  return { ok: true, totalBytes: manifest.totalBytes, chunks: manifest.chunks.length, sha256: fullHash }
}

function parseCliArgs(argv) {
  const opts = {}
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--verify') {
      opts.verify = argv[i + 1]
      i += 1
    } else if (arg === '--input') {
      opts.inputPath = argv[i + 1]
      i += 1
    } else if (arg === '--id') {
      opts.id = argv[i + 1]
      i += 1
    } else if (arg === '--version') {
      opts.version = argv[i + 1]
      i += 1
    } else if (arg === '--license') {
      opts.license = argv[i + 1]
      i += 1
    } else if (arg === '--out-dir') {
      opts.outDir = argv[i + 1]
      i += 1
    } else if (arg === '--url-prefix') {
      opts.urlPrefix = argv[i + 1]
      i += 1
    } else if (arg === '--chunk-mb') {
      opts.chunkMb = Number(argv[i + 1])
      i += 1
    } else if (arg === '--help' || arg === '-h') {
      opts.help = true
    } else {
      throw new Error(`Unknown CLI flag: ${arg}`)
    }
  }
  return opts
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))

if (isMainModule) {
  const args = parseCliArgs(process.argv.slice(2))
  if (args.help) {
    console.log(
      [
        'Usage:',
        '  node scripts/split-onnx-model.mjs --input <model.onnx> [--id lama-inpaint-fp16] [--version v1] [--license Apache-2.0] [--chunk-mb 16] [--out-dir public/models]',
        '  node scripts/split-onnx-model.mjs --verify <public/models/model.v1.manifest.json>',
      ].join('\n'),
    )
    process.exit(0)
  }

  if (args.verify) {
    const verified = await verifySplitModelDirectory(args.verify)
    console.log(JSON.stringify(verified, null, 2))
  } else {
    const written = await splitModelFile(args)
    const verified = await verifySplitModelDirectory(written.manifestPath)
    console.log(
      JSON.stringify(
        {
          manifestPath: written.manifestPath,
          chunks: written.writtenChunks.length,
          totalBytes: verified.totalBytes,
          sha256: verified.sha256,
        },
        null,
        2,
      ),
    )
  }
}
