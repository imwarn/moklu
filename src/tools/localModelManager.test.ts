/**
 * [INPUT]: depends on vitest and ./localModelManager
 * [OUTPUT]: verifies zero-network status inspection, explicit userInitiated consent enforcement for >15MB models, <=16MB static chunk manifest streaming reassembly, SHA-256 & HTML-poison guards, AbortSignal cancellation, Cache API persistence/eviction, and WebGPU -> WASM ONNX provider fallback
 * [POS]: pure Web-API unit test suite for localModelManager.ts in src/tools
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  BUILTIN_LOCAL_MODELS,
  LOCAL_MODEL_CACHE_NAME,
  LocalModelConsentRequiredError,
  LocalModelIntegrityError,
  clearAllCachedLocalModels,
  deleteCachedLocalModel,
  ensureLocalModelBytes,
  inspectLocalModelStatus,
  listCachedLocalModels,
  loadLocalOnnxSession,
  resetLocalModelManagerState,
  setLocalOnnxSessionOverride,
  type LocalModelProgressEvent,
  type LocalModelRuntimeDeps,
  type LocalModelSpec,
  type LocalOnnxSessionLike,
  type LocalOnnxTensorCtor,
  type OrtRuntimeAdapter,
  type SplitModelChunkEntry,
  type SplitModelManifest,
} from './localModelManager'

class InMemoryCache {
  private readonly store = new Map<string, Response>()

  private keyOf(req: RequestInfo | URL): string {
    if (typeof req === 'string') return req
    if (req instanceof URL) return req.toString()
    return req.url
  }

  async match(req: RequestInfo | URL): Promise<Response | undefined> {
    const hit = this.store.get(this.keyOf(req))
    return hit ? hit.clone() : undefined
  }

  async put(req: RequestInfo | URL, res: Response): Promise<void> {
    this.store.set(this.keyOf(req), res.clone())
  }

  async delete(req: RequestInfo | URL): Promise<boolean> {
    return this.store.delete(this.keyOf(req))
  }
}

class InMemoryCacheStorage {
  private readonly buckets = new Map<string, InMemoryCache>()

  async open(name: string): Promise<Cache> {
    let bucket = this.buckets.get(name)
    if (!bucket) {
      bucket = new InMemoryCache()
      this.buckets.set(name, bucket)
    }
    return bucket as unknown as Cache
  }

  async delete(name: string): Promise<boolean> {
    return this.buckets.delete(name)
  }
}

class MockTensor {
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

function buildDeterministicPayload(length: number): Uint8Array {
  const bytes = new Uint8Array(length)
  for (let i = 0; i < length; i += 1) {
    bytes[i] = (i * 73 + 19) & 0xff
  }
  return bytes
}

async function sha256HexWeb(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  const digest = await globalThis.crypto.subtle.digest('SHA-256', copy.buffer)
  const arr = new Uint8Array(digest)
  let hex = ''
  for (let i = 0; i < arr.length; i += 1) {
    hex += arr[i].toString(16).padStart(2, '0')
  }
  return hex
}

async function buildChunkedFixture(
  rawModel: Uint8Array,
  id: string,
  chunkBytes: number,
): Promise<{
  manifest: SplitModelManifest
  urlTable: Map<string, Uint8Array>
}> {
  const fullSha = await sha256HexWeb(rawModel)
  const chunkCount = Math.ceil(rawModel.byteLength / chunkBytes)
  const chunks: SplitModelChunkEntry[] = []
  const urlTable = new Map<string, Uint8Array>()

  for (let index = 0; index < chunkCount; index += 1) {
    const start = index * chunkBytes
    const end = Math.min(rawModel.byteLength, start + chunkBytes)
    const slice = rawModel.slice(start, end)
    const url = `/models/${id}.v1.part${String(index).padStart(2, '0')}.bin`
    chunks.push({
      index,
      url,
      bytes: slice.byteLength,
      sha256: await sha256HexWeb(slice),
    })
    urlTable.set(url, slice)
  }

  return {
    manifest: {
      schemaVersion: 1,
      id,
      version: 'v1',
      license: 'Apache-2.0',
      totalBytes: rawModel.byteLength,
      sha256: fullSha,
      chunkBytes,
      chunks,
    },
    urlTable,
  }
}

afterEach(async () => {
  await resetLocalModelManagerState()
})

describe('localModelManager', () => {
  it('enforces zero network requests during inspectLocalModelStatus and blocks unconsented >15MB downloads', async () => {
    const fetchSpy = vi.fn<typeof fetch>()
    const cacheStorage = new InMemoryCacheStorage() as unknown as CacheStorage
    const deps: LocalModelRuntimeDeps = {
      fetchFn: fetchSpy,
      cacheStorage,
      storageManager: {
        estimate: async () => ({ usage: 20_000_000, quota: 520_000_000 }),
      },
      subtleCrypto: globalThis.crypto.subtle,
    }

    const lamaSpec = BUILTIN_LOCAL_MODELS['lama-inpaint-fp16']
    const status = await inspectLocalModelStatus(lamaSpec, deps)

    expect(fetchSpy).not.toHaveBeenCalled()
    expect(status.cached).toBe(false)
    expect(status.requiresExplicitConsent).toBe(true)
    expect(status.quotaAvailableBytes).toBe(500_000_000)

    // Calling ensureLocalModelBytes or loadLocalOnnxSession without userInitiated: true MUST reject with 0 fetches!
    await expect(ensureLocalModelBytes(lamaSpec, { deps })).rejects.toBeInstanceOf(
      LocalModelConsentRequiredError,
    )
    await expect(loadLocalOnnxSession(lamaSpec, { deps })).rejects.toBeInstanceOf(
      LocalModelConsentRequiredError,
    )
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('streams, verifies SHA-256 chunks, caches assembled model for 0-fetch offline reuse, and evicts cleanly', async () => {
    const rawModel = buildDeterministicPayload(96_000)
    const { manifest, urlTable } = await buildChunkedFixture(rawModel, 'lama-mini', 35_000)

    const spec: LocalModelSpec = {
      id: 'lama-mini',
      version: 'v1',
      displayName: 'LaMa Mini Test',
      license: 'Apache-2.0',
      estimatedBytes: rawModel.byteLength,
      cacheKey: '/models/__assembled__/lama-mini.v1.onnx',
      requiresExplicitConsent: true,
      source: {
        kind: 'chunked',
        manifestUrl: '/models/lama-mini.v1.manifest.json',
      },
    }

    const fetchSpy = vi.fn<typeof fetch>(async (input) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      if (url === '/models/lama-mini.v1.manifest.json') {
        return new Response(JSON.stringify(manifest), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      const chunk = urlTable.get(url)
      if (chunk) {
        const copy = new Uint8Array(chunk.byteLength)
        copy.set(chunk)
        return new Response(copy.buffer, {
          status: 200,
          headers: {
            'Content-Type': 'application/octet-stream',
            'Content-Length': String(chunk.byteLength),
          },
        })
      }
      return new Response('not found', { status: 404, headers: { 'Content-Type': 'text/plain' } })
    })

    const cacheStorage = new InMemoryCacheStorage() as unknown as CacheStorage
    const deps: LocalModelRuntimeDeps = {
      fetchFn: fetchSpy,
      cacheStorage,
      subtleCrypto: globalThis.crypto.subtle,
    }

    const progressEvents: LocalModelProgressEvent[] = []
    const downloaded = await ensureLocalModelBytes(spec, {
      userInitiated: true,
      deps,
      onProgress: (ev) => progressEvents.push(ev),
    })

    expect(downloaded).toEqual(rawModel)
    // 1 manifest fetch + 3 chunk fetches = 4 HTTP calls
    expect(fetchSpy).toHaveBeenCalledTimes(4)
    expect(progressEvents.some((e) => e.stage === 'downloading')).toBe(true)
    expect(progressEvents.some((e) => e.stage === 'verifying')).toBe(true)
    expect(progressEvents[progressEvents.length - 1]?.stage).toBe('ready')

    // Subsequent call WITHOUT userInitiated: true hits Cache API directly with ZERO network calls!
    fetchSpy.mockClear()
    const offlineHit = await ensureLocalModelBytes(spec, { deps })
    expect(offlineHit).toEqual(rawModel)
    expect(fetchSpy).not.toHaveBeenCalled()

    const listed = await listCachedLocalModels([spec], deps)
    expect(listed[0]?.cached).toBe(true)
    expect(listed[0]?.cachedBytes).toBe(rawModel.byteLength)

    // Delete single cached model and confirm consent gate re-arms
    expect(await deleteCachedLocalModel(spec, deps)).toBe(true)
    const afterDelete = await inspectLocalModelStatus(spec, deps)
    expect(afterDelete.cached).toBe(false)
    await expect(ensureLocalModelBytes(spec, { deps })).rejects.toBeInstanceOf(
      LocalModelConsentRequiredError,
    )
  })

  it('rejects tampered chunk bytes, SPA HTML fallback poison, and honors AbortSignal cancellation', async () => {
    const rawModel = buildDeterministicPayload(20_000)
    const { manifest, urlTable } = await buildChunkedFixture(rawModel, 'tamper-test', 12_000)

    const spec: LocalModelSpec = {
      id: 'tamper-test',
      version: 'v1',
      displayName: 'Tamper Test',
      license: 'Apache-2.0',
      estimatedBytes: rawModel.byteLength,
      cacheKey: '/models/__assembled__/tamper-test.v1.onnx',
      requiresExplicitConsent: true,
      source: {
        kind: 'chunked',
        manifestUrl: '/models/tamper-test.v1.manifest.json',
      },
    }

    const cacheStorage = new InMemoryCacheStorage() as unknown as CacheStorage

    // 1. Corrupt byte 0 of chunk 0 -> SHA-256 integrity error, nothing cached
    const corruptedFetch: typeof fetch = async (input) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      if (url.endsWith('.manifest.json')) {
        return new Response(JSON.stringify(manifest), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      const match = urlTable.get(url)!
      const bad = new Uint8Array(match)
      bad[0] ^= 0xff
      return new Response(bad.buffer, {
        status: 200,
        headers: { 'Content-Type': 'application/octet-stream' },
      })
    }

    await expect(
      ensureLocalModelBytes(spec, {
        userInitiated: true,
        deps: { fetchFn: corruptedFetch, cacheStorage, subtleCrypto: globalThis.crypto.subtle },
      }),
    ).rejects.toBeInstanceOf(LocalModelIntegrityError)

    expect(
      (
        await inspectLocalModelStatus(spec, {
          fetchFn: corruptedFetch,
          cacheStorage,
          subtleCrypto: globalThis.crypto.subtle,
        })
      ).cached,
    ).toBe(false)

    // 2. HTML fallback poison on missing model -> rejected immediately
    const htmlFallbackFetch: typeof fetch = async () =>
      new Response('<!doctype html><title>404</title>', {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })

    await expect(
      ensureLocalModelBytes(BUILTIN_LOCAL_MODELS['modnet-fp16'], {
        deps: { fetchFn: htmlFallbackFetch, cacheStorage },
      }),
    ).rejects.toBeInstanceOf(LocalModelIntegrityError)

    // 3. AbortController mid-download cancels cleanly
    const controller = new AbortController()
    controller.abort()
    await expect(
      ensureLocalModelBytes(spec, {
        userInitiated: true,
        signal: controller.signal,
        deps: { fetchFn: corruptedFetch, cacheStorage },
      }),
    ).rejects.toThrow(/abort/i)
  })

  it('falls back automatically from WebGPU to SIMD WASM when WebGPU session creation fails and supports test overrides', async () => {
    const rawBytes = buildDeterministicPayload(4096)
    const spec: LocalModelSpec = {
      id: 'fallback-model',
      version: 'v1',
      displayName: 'Fallback Model',
      license: 'Apache-2.0',
      estimatedBytes: rawBytes.byteLength,
      cacheKey: '/models/fallback-model.v1.onnx',
      requiresExplicitConsent: true,
      preferredProviders: ['webgpu', 'wasm'],
      source: {
        kind: 'single',
        url: '/models/fallback-model.v1.onnx',
      },
    }

    const attemptedProviders: string[] = []
    let releasedCount = 0

    const mockSession: LocalOnnxSessionLike = {
      async run() {
        return { output: { data: new Float32Array([1, 2, 3]), dims: [1, 3] } }
      },
      release() {
        releasedCount += 1
      },
    }

    const ortAdapter: OrtRuntimeAdapter = {
      async createSession(_bytes, provider) {
        attemptedProviders.push(provider)
        if (provider === 'webgpu') {
          throw new Error('WebGPU kernel compilation unsupported for custom op')
        }
        return {
          Tensor: MockTensor as unknown as LocalOnnxTensorCtor,
          session: mockSession,
        }
      },
    }

    const cacheStorage = new InMemoryCacheStorage() as unknown as CacheStorage
    const fetchFn: typeof fetch = async () => {
      const copy = new Uint8Array(rawBytes.byteLength)
      copy.set(rawBytes)
      return new Response(copy.buffer, {
        status: 200,
        headers: { 'Content-Type': 'application/octet-stream' },
      })
    }

    const deps: LocalModelRuntimeDeps = {
      fetchFn,
      cacheStorage,
      probeWebGpu: async () => true,
      ortAdapter,
    }

    const bundle = await loadLocalOnnxSession(spec, { userInitiated: true, deps })
    expect(attemptedProviders).toEqual(['webgpu', 'wasm'])
    expect(bundle.provider).toBe('wasm')

    // Second load reuses the warm session without re-initializing ORT
    const warmBundle = await loadLocalOnnxSession(spec, { deps })
    expect(warmBundle).toBe(bundle)
    expect(attemptedProviders).toHaveLength(2)

    // Clear all cached models releases the warm session and wipes the bucket
    expect(await clearAllCachedLocalModels(deps)).toBe(true)
    expect(releasedCount).toBe(1)

    const cache = await cacheStorage.open(LOCAL_MODEL_CACHE_NAME)
    expect(await cache.match(spec.cacheKey)).toBeUndefined()

    // Deterministic test override bypasses network and ORT completely
    setLocalOnnxSessionOverride(async () => ({
      Tensor: MockTensor as unknown as LocalOnnxTensorCtor,
      session: mockSession,
    }))
    const overridden = await loadLocalOnnxSession(spec)
    expect(overridden.provider).toBe('override')
  })
})
