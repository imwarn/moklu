/**
 * [INPUT]: depends on clampNumber from ./canvasHelpers and lazy dynamic imports of onnxruntime-web/webgpu (+ ort-wasm-simd-threaded.asyncify.wasm?url) and onnxruntime-web/wasm (+ ort-wasm-simd-threaded.wasm?url)
 * [OUTPUT]: exports LOCAL_MODEL_CACHE_NAME, BUILTIN_LOCAL_MODELS, LocalModelConsentRequiredError, LocalModelIntegrityError, inspectLocalModelStatus, ensureLocalModelBytes, loadLocalOnnxSession, deleteCachedLocalModel, clearAllCachedLocalModels, listCachedLocalModels, setLocalOnnxSessionOverride, resetLocalModelManagerState, and model/session interfaces
 * [POS]: opt-in client-side ONNX model manager in src/tools enforcing zero silent background downloads for >15MB models, <=16MB static chunk reassembly with SHA-256 verification, Cache API persistence, AbortSignal cancellation, and WebGPU -> SIMD WASM provider fallback
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import { clampNumber } from './canvasHelpers'

export const LOCAL_MODEL_CACHE_NAME = 'moklu-ai-models-v1'
export const EXPLICIT_CONSENT_BYTE_THRESHOLD = 15 * 1024 * 1024

export type LocalOnnxExecutionProvider = 'webgpu' | 'wasm' | 'override'

export type LocalModelDownloadStage =
  | 'checking-cache'
  | 'fetching-manifest'
  | 'downloading'
  | 'verifying'
  | 'initializing-session'
  | 'ready'

export interface SplitModelChunkEntry {
  readonly index: number
  readonly url: string
  readonly bytes: number
  readonly sha256: string
}

export interface SplitModelManifest {
  readonly schemaVersion: 1
  readonly id: string
  readonly version: string
  readonly license: string
  readonly totalBytes: number
  readonly sha256: string
  readonly chunkBytes: number
  readonly chunks: readonly SplitModelChunkEntry[]
}

export type LocalModelSource =
  | {
      readonly kind: 'single'
      readonly url: string
      readonly sha256?: string
    }
  | {
      readonly kind: 'chunked'
      readonly manifestUrl: string
    }

export interface LocalModelSpec {
  readonly id: string
  readonly version: string
  readonly displayName: string
  readonly license: string
  /** Approximate or exact total byte size displayed in the consent UI before any network call. */
  readonly estimatedBytes: number
  /** Canonical same-origin path key stored inside `caches.open('moklu-ai-models-v1')`. */
  readonly cacheKey: string
  /** When true (or omitted and `estimatedBytes > 15 MiB` / chunked), uncached downloads throw unless `userInitiated: true`. */
  readonly requiresExplicitConsent?: boolean
  readonly preferredProviders?: readonly ('webgpu' | 'wasm')[]
  readonly source: LocalModelSource
}

export interface LocalModelStatusReport {
  readonly id: string
  readonly version: string
  readonly cached: boolean
  readonly sessionWarm: boolean
  readonly cachedBytes: number | null
  readonly requiresExplicitConsent: boolean
  readonly estimatedBytes: number
  readonly license: string
  readonly quotaAvailableBytes: number | null
}

export interface LocalModelProgressEvent {
  readonly stage: LocalModelDownloadStage
  /** Overall 0..1 progress across manifest, chunk bytes, verification, and session startup. */
  readonly progress: number
  readonly receivedBytes: number
  readonly totalBytes: number
  readonly chunkIndex?: number
  readonly chunkCount?: number
}

export interface LocalOnnxTensorLike {
  readonly data: ArrayLike<number>
  readonly dims: readonly number[]
}

export interface LocalOnnxTensorCtor {
  new (
    type: 'float32' | 'uint8' | 'int32',
    data: Float32Array | Uint8Array | Int32Array,
    dims: readonly number[],
  ): unknown
}

export interface LocalOnnxSessionLike {
  run(feeds: Record<string, unknown>): Promise<Record<string, LocalOnnxTensorLike>>
  release?: () => Promise<void> | void
}

export interface LocalOnnxSessionBundle {
  readonly modelId: string
  readonly version: string
  readonly provider: LocalOnnxExecutionProvider
  readonly Tensor: LocalOnnxTensorCtor
  readonly session: LocalOnnxSessionLike
}

export interface OrtRuntimeAdapter {
  createSession(
    modelBytes: Uint8Array,
    provider: 'webgpu' | 'wasm',
  ): Promise<{ Tensor: LocalOnnxTensorCtor; session: LocalOnnxSessionLike }>
}

export interface LocalModelRuntimeDeps {
  readonly fetchFn?: typeof fetch
  readonly cacheStorage?: CacheStorage | null
  readonly storageManager?: Pick<StorageManager, 'estimate'> | null
  readonly subtleCrypto?: Pick<SubtleCrypto, 'digest'> | null
  readonly probeWebGpu?: () => Promise<boolean>
  readonly ortAdapter?: OrtRuntimeAdapter
}

export interface EnsureLocalModelOptions {
  /** Must be `true` when downloading an uncached model whose `requiresExplicitConsent` resolves true. */
  readonly userInitiated?: boolean
  readonly signal?: AbortSignal
  readonly onProgress?: (event: LocalModelProgressEvent) => void
  readonly deps?: LocalModelRuntimeDeps
}

export type LocalOnnxSessionOverrideFn = (
  spec: LocalModelSpec,
) => Promise<{ Tensor: LocalOnnxTensorCtor; session: LocalOnnxSessionLike }>

export class LocalModelConsentRequiredError extends Error {
  readonly modelId: string
  readonly estimatedBytes: number

  constructor(spec: LocalModelSpec) {
    super(
      `Model "${spec.displayName}" (~${Math.round(spec.estimatedBytes / (1024 * 1024))} MB) is not cached locally and requires explicit user consent (userInitiated: true) before downloading.`,
    )
    this.name = 'LocalModelConsentRequiredError'
    this.modelId = spec.id
    this.estimatedBytes = spec.estimatedBytes
  }
}

export class LocalModelIntegrityError extends Error {
  readonly modelId: string

  constructor(modelId: string, detail: string) {
    super(`Integrity verification failed for local model "${modelId}": ${detail}`)
    this.name = 'LocalModelIntegrityError'
    this.modelId = modelId
  }
}

/**
 * Canonical catalog of browser-local ONNX models used or planned across Moklu tools.
 * Heavy models (>15 MiB) enforce strict opt-in consent and <=16 MiB static chunk manifests.
 */
export const BUILTIN_LOCAL_MODELS: Readonly<Record<string, LocalModelSpec>> = {
  'modnet-fp16': {
    id: 'modnet-fp16',
    version: 'v1',
    displayName: 'MODNet Portrait Matting (FP16)',
    license: 'Apache-2.0',
    estimatedBytes: 13_421_772,
    cacheKey: '/models/modnet-fp16.onnx',
    requiresExplicitConsent: false,
    preferredProviders: ['wasm'],
    source: {
      kind: 'single',
      url: '/models/modnet-fp16.onnx',
    },
  },
  'lama-inpaint-fp16': {
    id: 'lama-inpaint-fp16',
    version: 'v1',
    displayName: 'LaMa High-Resolution Inpainting (FP16)',
    license: 'Apache-2.0',
    estimatedBytes: 106_183_330,
    cacheKey: '/models/__assembled__/lama-inpaint-fp16.v1.onnx',
    requiresExplicitConsent: true,
    preferredProviders: ['webgpu', 'wasm'],
    source: {
      kind: 'chunked',
      manifestUrl: '/models/lama-inpaint-fp16.v1.manifest.json',
    },
  },
  'depth-anything-v2-small': {
    id: 'depth-anything-v2-small',
    version: 'v1',
    displayName: 'Depth Anything V2 Small (Q8)',
    license: 'Apache-2.0',
    estimatedBytes: 27_258_801,
    cacheKey: '/models/__assembled__/depth-anything-v2-small.v1.onnx',
    requiresExplicitConsent: true,
    // Q8 INT8-quantized ViT-S runs in ~1.4s on SIMD WASM (reusing MODNet's WASM runtime),
    // whereas WebGPU EP stalls on DynamicQuantizeLinear/MatMulInteger fallback nodes.
    preferredProviders: ['wasm'],
    source: {
      kind: 'chunked',
      manifestUrl: '/models/depth-anything-v2-small.v1.manifest.json',
    },
  },
}

const activeSessionPromises = new Map<string, Promise<LocalOnnxSessionBundle>>()
const resolvedSessions = new Map<string, LocalOnnxSessionBundle>()
const activeDownloadPromises = new Map<string, Promise<Uint8Array>>()
let sessionOverride: LocalOnnxSessionOverrideFn | null = null

export function setLocalOnnxSessionOverride(fn: LocalOnnxSessionOverrideFn | null): void {
  sessionOverride = fn
}

export async function resetLocalModelManagerState(): Promise<void> {
  sessionOverride = null
  activeDownloadPromises.clear()
  activeSessionPromises.clear()
  const entries = [...resolvedSessions.values()]
  resolvedSessions.clear()
  for (const bundle of entries) {
    try {
      await bundle.session.release?.()
    } catch {
      // Ignore disposal errors during test/session cleanup.
    }
  }
}

export function requiresExplicitUserConsent(spec: LocalModelSpec): boolean {
  if (typeof spec.requiresExplicitConsent === 'boolean') {
    return spec.requiresExplicitConsent
  }
  return spec.source.kind === 'chunked' || spec.estimatedBytes > EXPLICIT_CONSENT_BYTE_THRESHOLD
}

function sessionMapKey(spec: LocalModelSpec): string {
  return `${spec.id}@${spec.version}::${spec.cacheKey}`
}

function resolveCacheStorage(deps?: LocalModelRuntimeDeps): CacheStorage | null {
  if (deps && 'cacheStorage' in deps) {
    return deps.cacheStorage ?? null
  }
  if (typeof caches !== 'undefined' && typeof caches.open === 'function') {
    return caches
  }
  return null
}

function resolveFetch(deps?: LocalModelRuntimeDeps): typeof fetch {
  if (deps?.fetchFn) return deps.fetchFn
  return fetch
}

function resolveSubtleCrypto(deps?: LocalModelRuntimeDeps): Pick<SubtleCrypto, 'digest'> | null {
  if (deps && 'subtleCrypto' in deps) {
    return deps.subtleCrypto ?? null
  }
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
    return crypto.subtle
  }
  return null
}

function resolveStorageManager(deps?: LocalModelRuntimeDeps): Pick<StorageManager, 'estimate'> | null {
  if (deps && 'storageManager' in deps) {
    return deps.storageManager ?? null
  }
  if (
    typeof navigator !== 'undefined' &&
    navigator.storage &&
    typeof navigator.storage.estimate === 'function'
  ) {
    return navigator.storage
  }
  return null
}

function normalizeCacheUrl(cacheKey: string): string {
  if (/^https?:\/\//i.test(cacheKey)) return cacheKey
  const origin =
    typeof location !== 'undefined' && location.origin && location.origin !== 'null'
      ? location.origin
      : 'https://moklu.local'
  return new URL(cacheKey.startsWith('/') ? cacheKey : `/${cacheKey}`, origin).toString()
}

function throwIfAborted(signal?: AbortSignal): void {
  if (!signal?.aborted) return
  const reason = signal.reason
  if (reason instanceof Error) throw reason
  const err = new Error('Local model download aborted by user.')
  err.name = 'AbortError'
  throw err
}

function isHtmlPoisonResponse(response: Response): boolean {
  const ct = (response.headers.get('content-type') ?? '').toLowerCase()
  return ct.includes('text/html')
}

async function computeSha256Hex(
  bytes: Uint8Array,
  subtle: Pick<SubtleCrypto, 'digest'> | null,
): Promise<string | null> {
  if (!subtle) return null
  const view =
    bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
      ? (bytes.buffer as ArrayBuffer)
      : (bytes.slice().buffer as ArrayBuffer)
  const digest = await subtle.digest('SHA-256', view)
  const hashBytes = new Uint8Array(digest)
  let hex = ''
  for (let i = 0; i < hashBytes.length; i += 1) {
    hex += hashBytes[i].toString(16).padStart(2, '0')
  }
  return hex
}

async function readCachedBytes(
  spec: LocalModelSpec,
  cacheStorage: CacheStorage | null,
): Promise<Uint8Array | null> {
  if (!cacheStorage) return null
  try {
    const cache = await cacheStorage.open(LOCAL_MODEL_CACHE_NAME)
    const matched =
      (await cache.match(spec.cacheKey)) ?? (await cache.match(normalizeCacheUrl(spec.cacheKey)))
    if (!matched || isHtmlPoisonResponse(matched)) {
      return null
    }
    const buf = await matched.arrayBuffer()
    if (buf.byteLength === 0) return null
    return new Uint8Array(buf)
  } catch {
    return null
  }
}

async function writeCachedBytes(
  spec: LocalModelSpec,
  bytes: Uint8Array,
  sha256: string | undefined,
  cacheStorage: CacheStorage | null,
): Promise<void> {
  if (!cacheStorage) return
  try {
    const cache = await cacheStorage.open(LOCAL_MODEL_CACHE_NAME)
    const headers: Record<string, string> = {
      'Content-Type': 'application/octet-stream',
      'Content-Length': String(bytes.byteLength),
      'X-Moklu-Model-Id': spec.id,
      'X-Moklu-Model-Version': spec.version,
    }
    if (sha256) {
      headers['X-Moklu-Model-Sha256'] = sha256.toLowerCase()
    }
    const copy = new Uint8Array(bytes.byteLength)
    copy.set(bytes)
    await cache.put(normalizeCacheUrl(spec.cacheKey), new Response(copy.buffer, { status: 200, headers }))
  } catch {
    // Non-fatal when private browsing or storage quota blocks Cache API persistence.
  }
}

async function streamResponseBytes(params: {
  response: Response
  signal?: AbortSignal
  onChunkBytes?: (deltaBytes: number) => void
}): Promise<Uint8Array> {
  const { response, signal, onChunkBytes } = params
  throwIfAborted(signal)

  if (response.body && typeof response.body.getReader === 'function') {
    const reader = response.body.getReader()
    const chunks: Uint8Array[] = []
    let received = 0

    const onAbort = () => {
      void reader.cancel().catch(() => {})
    }
    signal?.addEventListener('abort', onAbort, { once: true })

    try {
      for (;;) {
        throwIfAborted(signal)
        const { done, value } = await reader.read()
        if (done) break
        if (value && value.byteLength > 0) {
          chunks.push(value)
          received += value.byteLength
          onChunkBytes?.(value.byteLength)
        }
      }
    } finally {
      signal?.removeEventListener('abort', onAbort)
    }

    throwIfAborted(signal)
    const merged = new Uint8Array(received)
    let offset = 0
    for (const chunk of chunks) {
      merged.set(chunk, offset)
      offset += chunk.byteLength
    }
    return merged
  }

  const buf = await response.arrayBuffer()
  throwIfAborted(signal)
  const out = new Uint8Array(buf)
  onChunkBytes?.(out.byteLength)
  return out
}

function validateManifest(raw: unknown, modelId: string): SplitModelManifest {
  if (!raw || typeof raw !== 'object') {
    throw new LocalModelIntegrityError(modelId, 'Manifest payload is not a JSON object.')
  }
  const obj = raw as Partial<SplitModelManifest>
  if (obj.schemaVersion !== 1) {
    throw new LocalModelIntegrityError(
      modelId,
      `Unsupported manifest schemaVersion "${String(obj.schemaVersion)}".`,
    )
  }
  if (
    typeof obj.totalBytes !== 'number' ||
    !Number.isInteger(obj.totalBytes) ||
    obj.totalBytes <= 0
  ) {
    throw new LocalModelIntegrityError(modelId, 'Manifest totalBytes must be a positive integer.')
  }
  if (typeof obj.sha256 !== 'string' || !/^[0-9a-f]{64}$/i.test(obj.sha256)) {
    throw new LocalModelIntegrityError(modelId, 'Manifest sha256 must be a 64-char hex digest.')
  }
  if (!Array.isArray(obj.chunks) || obj.chunks.length === 0) {
    throw new LocalModelIntegrityError(modelId, 'Manifest chunks list must be non-empty.')
  }

  let sumBytes = 0
  for (let i = 0; i < obj.chunks.length; i += 1) {
    const c = obj.chunks[i] as Partial<SplitModelChunkEntry>
    if (
      !c ||
      c.index !== i ||
      typeof c.url !== 'string' ||
      !c.url.startsWith('/') ||
      typeof c.bytes !== 'number' ||
      c.bytes <= 0 ||
      typeof c.sha256 !== 'string' ||
      !/^[0-9a-f]{64}$/i.test(c.sha256)
    ) {
      throw new LocalModelIntegrityError(
        modelId,
        `Manifest chunk #${i} is malformed or uses a non-same-origin URL.`,
      )
    }
    sumBytes += c.bytes
  }

  if (sumBytes !== obj.totalBytes) {
    throw new LocalModelIntegrityError(
      modelId,
      `Manifest chunk byte sum (${sumBytes}) does not match totalBytes (${obj.totalBytes}).`,
    )
  }

  return obj as SplitModelManifest
}

/**
 * Zero-network status check inspecting local Cache API presence and remaining browser storage quota.
 * Safe to call unconditionally on component mount without triggering any HTTP traffic.
 */
export async function inspectLocalModelStatus(
  spec: LocalModelSpec,
  deps?: LocalModelRuntimeDeps,
): Promise<LocalModelStatusReport> {
  const cacheStorage = resolveCacheStorage(deps)
  const storageManager = resolveStorageManager(deps)
  let cachedBytes: number | null = null

  if (cacheStorage) {
    try {
      const cache = await cacheStorage.open(LOCAL_MODEL_CACHE_NAME)
      const matched =
        (await cache.match(spec.cacheKey)) ?? (await cache.match(normalizeCacheUrl(spec.cacheKey)))
      if (matched && !isHtmlPoisonResponse(matched)) {
        const headerLen = Number(matched.headers.get('content-length') ?? '0')
        if (Number.isFinite(headerLen) && headerLen > 0) {
          cachedBytes = headerLen
        } else {
          const buf = await matched.clone().arrayBuffer()
          if (buf.byteLength > 0) cachedBytes = buf.byteLength
        }
      }
    } catch {
      cachedBytes = null
    }
  }

  let quotaAvailableBytes: number | null = null
  if (storageManager) {
    try {
      const est = await storageManager.estimate()
      if (typeof est.quota === 'number' && typeof est.usage === 'number') {
        quotaAvailableBytes = Math.max(0, est.quota - est.usage)
      }
    } catch {
      quotaAvailableBytes = null
    }
  }

  return {
    id: spec.id,
    version: spec.version,
    cached: cachedBytes !== null && cachedBytes > 0,
    sessionWarm: resolvedSessions.has(sessionMapKey(spec)),
    cachedBytes,
    requiresExplicitConsent: requiresExplicitUserConsent(spec),
    estimatedBytes: spec.estimatedBytes,
    license: spec.license,
    quotaAvailableBytes,
  }
}

/**
 * Ensure verified model bytes exist in local memory / Cache API.
 * Never downloads uncached consent-gated models unless `options.userInitiated === true`.
 */
export async function ensureLocalModelBytes(
  spec: LocalModelSpec,
  options: EnsureLocalModelOptions = {},
): Promise<Uint8Array> {
  const { userInitiated = false, signal, onProgress, deps } = options
  throwIfAborted(signal)

  const cacheStorage = resolveCacheStorage(deps)
  onProgress?.({
    stage: 'checking-cache',
    progress: 0,
    receivedBytes: 0,
    totalBytes: spec.estimatedBytes,
  })

  const cached = await readCachedBytes(spec, cacheStorage)
  if (cached) {
    onProgress?.({
      stage: 'ready',
      progress: 1,
      receivedBytes: cached.byteLength,
      totalBytes: cached.byteLength,
    })
    return cached
  }

  if (requiresExplicitUserConsent(spec) && !userInitiated) {
    throw new LocalModelConsentRequiredError(spec)
  }

  const dlKey = sessionMapKey(spec)
  const existingDownload = !signal ? activeDownloadPromises.get(dlKey) : undefined
  if (existingDownload) {
    return existingDownload
  }

  const fetchFn = resolveFetch(deps)
  const subtle = resolveSubtleCrypto(deps)

  const downloadTask = (async (): Promise<Uint8Array> => {
    if (spec.source.kind === 'single') {
      const response = await fetchFn(spec.source.url, {
        credentials: 'same-origin',
        signal,
      })
      if (!response.ok) {
        throw new Error(
          `Failed to download model "${spec.id}" (${response.status} ${response.statusText}).`,
        )
      }
      if (isHtmlPoisonResponse(response)) {
        throw new LocalModelIntegrityError(
          spec.id,
          `Unexpected HTML fallback returned for binary model URL "${spec.source.url}".`,
        )
      }

      const contentLen = Number(response.headers.get('content-length') ?? '0')
      const totalBytes = contentLen > 0 ? contentLen : spec.estimatedBytes
      let receivedBytes = 0

      const bytes = await streamResponseBytes({
        response,
        signal,
        onChunkBytes: (delta) => {
          receivedBytes += delta
          onProgress?.({
            stage: 'downloading',
            progress: clampNumber(totalBytes > 0 ? receivedBytes / totalBytes : 0.5, 0, 0.96),
            receivedBytes,
            totalBytes,
            chunkIndex: 0,
            chunkCount: 1,
          })
        },
      })

      if (bytes.byteLength === 0) {
        throw new LocalModelIntegrityError(spec.id, 'Downloaded model payload is empty.')
      }

      if (spec.source.sha256) {
        onProgress?.({
          stage: 'verifying',
          progress: 0.98,
          receivedBytes: bytes.byteLength,
          totalBytes: bytes.byteLength,
        })
        const actualHash = await computeSha256Hex(bytes, subtle)
        if (actualHash && actualHash.toLowerCase() !== spec.source.sha256.toLowerCase()) {
          throw new LocalModelIntegrityError(
            spec.id,
            `SHA-256 mismatch (expected ${spec.source.sha256}, got ${actualHash}).`,
          )
        }
      }

      await writeCachedBytes(spec, bytes, spec.source.sha256, cacheStorage)
      onProgress?.({
        stage: 'ready',
        progress: 1,
        receivedBytes: bytes.byteLength,
        totalBytes: bytes.byteLength,
      })
      return bytes
    }

    // Chunked static manifest flow (bypasses Cloudflare Pages 25 MiB single-file limit cleanly)
    onProgress?.({
      stage: 'fetching-manifest',
      progress: 0.01,
      receivedBytes: 0,
      totalBytes: spec.estimatedBytes,
    })

    const manifestRes = await fetchFn(spec.source.manifestUrl, {
      credentials: 'same-origin',
      signal,
    })
    if (!manifestRes.ok) {
      throw new Error(
        `Failed to fetch manifest for "${spec.id}" (${manifestRes.status} ${manifestRes.statusText}).`,
      )
    }
    if (isHtmlPoisonResponse(manifestRes)) {
      throw new LocalModelIntegrityError(
        spec.id,
        `Unexpected HTML fallback returned for manifest URL "${spec.source.manifestUrl}".`,
      )
    }

    const manifestJson: unknown = await manifestRes.json()
    const manifest = validateManifest(manifestJson, spec.id)

    const assembled = new Uint8Array(manifest.totalBytes)
    let writeOffset = 0
    let receivedBytes = 0
    const chunkCount = manifest.chunks.length

    for (let i = 0; i < chunkCount; i += 1) {
      throwIfAborted(signal)
      const chunkEntry = manifest.chunks[i]
      const chunkRes = await fetchFn(chunkEntry.url, {
        credentials: 'same-origin',
        signal,
      })
      if (!chunkRes.ok) {
        throw new Error(
          `Failed to fetch chunk ${i + 1}/${chunkCount} for "${spec.id}" (${chunkRes.status} ${chunkRes.statusText}).`,
        )
      }
      if (isHtmlPoisonResponse(chunkRes)) {
        throw new LocalModelIntegrityError(
          spec.id,
          `Unexpected HTML fallback returned for chunk URL "${chunkEntry.url}".`,
        )
      }

      const chunkBytes = await streamResponseBytes({
        response: chunkRes,
        signal,
        onChunkBytes: (delta) => {
          receivedBytes += delta
          onProgress?.({
            stage: 'downloading',
            progress: clampNumber(receivedBytes / manifest.totalBytes, 0.02, 0.96),
            receivedBytes,
            totalBytes: manifest.totalBytes,
            chunkIndex: i,
            chunkCount,
          })
        },
      })

      if (chunkBytes.byteLength !== chunkEntry.bytes) {
        throw new LocalModelIntegrityError(
          spec.id,
          `Chunk #${i} byte length mismatch (expected ${chunkEntry.bytes}, got ${chunkBytes.byteLength}).`,
        )
      }

      const chunkHash = await computeSha256Hex(chunkBytes, subtle)
      if (chunkHash && chunkHash.toLowerCase() !== chunkEntry.sha256.toLowerCase()) {
        throw new LocalModelIntegrityError(
          spec.id,
          `Chunk #${i} SHA-256 mismatch (expected ${chunkEntry.sha256}, got ${chunkHash}).`,
        )
      }

      assembled.set(chunkBytes, writeOffset)
      writeOffset += chunkBytes.byteLength
    }

    onProgress?.({
      stage: 'verifying',
      progress: 0.98,
      receivedBytes: assembled.byteLength,
      totalBytes: manifest.totalBytes,
      chunkIndex: chunkCount - 1,
      chunkCount,
    })

    const fullHash = await computeSha256Hex(assembled, subtle)
    if (fullHash && fullHash.toLowerCase() !== manifest.sha256.toLowerCase()) {
      throw new LocalModelIntegrityError(
        spec.id,
        `Assembled model SHA-256 mismatch (expected ${manifest.sha256}, got ${fullHash}).`,
      )
    }

    await writeCachedBytes(spec, assembled, manifest.sha256, cacheStorage)
    onProgress?.({
      stage: 'ready',
      progress: 1,
      receivedBytes: assembled.byteLength,
      totalBytes: assembled.byteLength,
      chunkIndex: chunkCount - 1,
      chunkCount,
    })
    return assembled
  })()

  if (!signal) {
    activeDownloadPromises.set(dlKey, downloadTask)
  }
  try {
    return await downloadTask
  } finally {
    if (!signal) {
      activeDownloadPromises.delete(dlKey)
    }
  }
}

async function defaultProbeWebGpu(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('gpu' in navigator)) {
    return false
  }
  try {
    const gpu = (navigator as Navigator & { gpu?: { requestAdapter?: () => Promise<unknown> } }).gpu
    if (!gpu || typeof gpu.requestAdapter !== 'function') return false
    const adapter = await gpu.requestAdapter()
    return Boolean(adapter)
  } catch {
    return false
  }
}

const defaultOrtAdapter: OrtRuntimeAdapter = {
  async createSession(modelBytes, provider) {
    if (provider === 'webgpu') {
      const [ortGpu, asyncifyWasmUrlMod] = await Promise.all([
        import('onnxruntime-web/webgpu'),
        import('onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url'),
      ])
      ortGpu.env.wasm.numThreads = 1
      ortGpu.env.wasm.wasmPaths = { wasm: asyncifyWasmUrlMod.default }
      const session = await ortGpu.InferenceSession.create(modelBytes, {
        executionProviders: ['webgpu'],
        graphOptimizationLevel: 'all',
      })
      return {
        Tensor: ortGpu.Tensor as unknown as LocalOnnxTensorCtor,
        session: session as unknown as LocalOnnxSessionLike,
      }
    }

    const [ortWasm, simdWasmUrlMod] = await Promise.all([
      import('onnxruntime-web/wasm'),
      import('onnxruntime-web/ort-wasm-simd-threaded.wasm?url'),
    ])
    ortWasm.env.wasm.numThreads = 1
    ortWasm.env.wasm.wasmPaths = { wasm: simdWasmUrlMod.default }
    const session = await ortWasm.InferenceSession.create(modelBytes, {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
    })
    return {
      Tensor: ortWasm.Tensor as unknown as LocalOnnxTensorCtor,
      session: session as unknown as LocalOnnxSessionLike,
    }
  },
}

/**
 * Load and cache a ready-to-run local ONNX Runtime session with automatic `WebGPU -> SIMD WASM`
 * execution provider fallback and strict opt-in download gating for >15 MiB models.
 */
export async function loadLocalOnnxSession(
  spec: LocalModelSpec,
  options: EnsureLocalModelOptions = {},
): Promise<LocalOnnxSessionBundle> {
  if (sessionOverride) {
    const custom = await sessionOverride(spec)
    return {
      modelId: spec.id,
      version: spec.version,
      provider: 'override',
      Tensor: custom.Tensor,
      session: custom.session,
    }
  }

  const key = sessionMapKey(spec)
  const existingWarm = resolvedSessions.get(key)
  if (existingWarm) {
    options.onProgress?.({
      stage: 'ready',
      progress: 1,
      receivedBytes: spec.estimatedBytes,
      totalBytes: spec.estimatedBytes,
    })
    return existingWarm
  }

  const inflight = !options.signal ? activeSessionPromises.get(key) : undefined
  if (inflight) return inflight

  const task = (async (): Promise<LocalOnnxSessionBundle> => {
    const modelBytes = await ensureLocalModelBytes(spec, options)
    throwIfAborted(options.signal)

    options.onProgress?.({
      stage: 'initializing-session',
      progress: 0.99,
      receivedBytes: modelBytes.byteLength,
      totalBytes: modelBytes.byteLength,
    })

    const adapter = options.deps?.ortAdapter ?? defaultOrtAdapter
    const probeGpu = options.deps?.probeWebGpu ?? defaultProbeWebGpu
    const preferred = spec.preferredProviders ?? ['webgpu', 'wasm']

    for (const candidate of preferred) {
      if (candidate === 'webgpu') {
        const gpuAvailable = await probeGpu()
        if (!gpuAvailable) continue
        try {
          const created = await adapter.createSession(modelBytes, 'webgpu')
          const bundle: LocalOnnxSessionBundle = {
            modelId: spec.id,
            version: spec.version,
            provider: 'webgpu',
            Tensor: created.Tensor,
            session: created.session,
          }
          resolvedSessions.set(key, bundle)
          options.onProgress?.({
            stage: 'ready',
            progress: 1,
            receivedBytes: modelBytes.byteLength,
            totalBytes: modelBytes.byteLength,
          })
          return bundle
        } catch {
          // Fall through cleanly to SIMD WASM when WebGPU kernel compilation fails.
          continue
        }
      }

      if (candidate === 'wasm') {
        const created = await adapter.createSession(modelBytes, 'wasm')
        const bundle: LocalOnnxSessionBundle = {
          modelId: spec.id,
          version: spec.version,
          provider: 'wasm',
          Tensor: created.Tensor,
          session: created.session,
        }
        resolvedSessions.set(key, bundle)
        options.onProgress?.({
          stage: 'ready',
          progress: 1,
          receivedBytes: modelBytes.byteLength,
          totalBytes: modelBytes.byteLength,
        })
        return bundle
      }
    }

    // Guaranteed fallback if preferredProviders only listed 'webgpu' and WebGPU failed
    const fallback = await adapter.createSession(modelBytes, 'wasm')
    const bundle: LocalOnnxSessionBundle = {
      modelId: spec.id,
      version: spec.version,
      provider: 'wasm',
      Tensor: fallback.Tensor,
      session: fallback.session,
    }
    resolvedSessions.set(key, bundle)
    options.onProgress?.({
      stage: 'ready',
      progress: 1,
      receivedBytes: modelBytes.byteLength,
      totalBytes: modelBytes.byteLength,
    })
    return bundle
  })()

  if (!options.signal) {
    activeSessionPromises.set(key, task)
  }
  try {
    return await task
  } finally {
    if (!options.signal) {
      activeSessionPromises.delete(key)
    }
  }
}

/**
 * Evict a single model from Cache API and release its warm ONNX session if loaded.
 */
export async function deleteCachedLocalModel(
  spec: LocalModelSpec,
  deps?: LocalModelRuntimeDeps,
): Promise<boolean> {
  const key = sessionMapKey(spec)
  activeSessionPromises.delete(key)
  const warm = resolvedSessions.get(key)
  if (warm) {
    resolvedSessions.delete(key)
    try {
      await warm.session.release?.()
    } catch {
      // Ignore disposal failure.
    }
  }

  const cacheStorage = resolveCacheStorage(deps)
  if (!cacheStorage) return false
  try {
    const cache = await cacheStorage.open(LOCAL_MODEL_CACHE_NAME)
    const deletedRaw = await cache.delete(spec.cacheKey)
    const deletedNorm = await cache.delete(normalizeCacheUrl(spec.cacheKey))
    return deletedRaw || deletedNorm
  } catch {
    return false
  }
}

/**
 * Evict the entire `moklu-ai-models-v1` Cache API bucket and release all active ONNX sessions.
 */
export async function clearAllCachedLocalModels(deps?: LocalModelRuntimeDeps): Promise<boolean> {
  await resetLocalModelManagerState()
  const cacheStorage = resolveCacheStorage(deps)
  if (!cacheStorage) return false
  try {
    return await cacheStorage.delete(LOCAL_MODEL_CACHE_NAME)
  } catch {
    return false
  }
}

/**
 * Inspect cache status across a list of model specs (defaults to `BUILTIN_LOCAL_MODELS`) with zero HTTP requests.
 */
export async function listCachedLocalModels(
  specs: readonly LocalModelSpec[] = Object.values(BUILTIN_LOCAL_MODELS),
  deps?: LocalModelRuntimeDeps,
): Promise<LocalModelStatusReport[]> {
  return Promise.all(specs.map((spec) => inspectLocalModelStatus(spec, deps)))
}
