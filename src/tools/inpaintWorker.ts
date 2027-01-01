/**
 * [INPUT]: depends on inpaintRgbaBuffer, InpaintBufferOptions, & ResolvedInpaintMode from ./inpaintEngine and BUILTIN_LOCAL_MODELS, clearAllCachedLocalModels, deleteCachedLocalModel, inspectLocalModelStatus, LocalModelProgressEvent, LocalModelStatusReport, & LocalOnnxExecutionProvider from ./localModelManager
 * [OUTPUT]: exports InpaintWorkerRequest, InpaintWorkerResponse, InpaintWorkerClient, attachInpaintWorkerHost, and createInpaintWorkerClient
 * [POS]: zero-copy Web Worker message protocol, worker host binder, and main-thread Promise/AbortSignal client in src/tools offloading LaMa ONNX and Pull-Push pixel passes off the React UI thread
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import {
  inpaintRgbaBuffer,
  type InpaintBufferOptions,
  type InpaintBufferResult,
  type InpaintMode,
  type ResolvedInpaintMode,
} from './inpaintEngine'
import {
  BUILTIN_LOCAL_MODELS,
  clearAllCachedLocalModels,
  deleteCachedLocalModel,
  inspectLocalModelStatus,
  type LocalModelProgressEvent,
  type LocalModelStatusReport,
  type LocalOnnxExecutionProvider,
} from './localModelManager'

export type InpaintWorkerRequest =
  | {
      readonly type: 'inspect-status'
      readonly requestId: string
    }
  | {
      readonly type: 'evict-model'
      readonly requestId: string
      readonly clearAll?: boolean
    }
  | {
      readonly type: 'cancel'
      readonly targetRequestId: string
    }
  | {
      readonly type: 'inpaint'
      readonly requestId: string
      readonly rgbaBuffer: ArrayBuffer
      readonly maskBuffer: ArrayBuffer
      readonly width: number
      readonly height: number
      readonly mode?: InpaintMode
      readonly dilationPx?: number
      readonly featherPx?: number
      readonly directionalPasses?: number
      readonly userInitiated?: boolean
    }

export type InpaintWorkerResponse =
  | {
      readonly type: 'status-result'
      readonly requestId: string
      readonly status: LocalModelStatusReport
    }
  | {
      readonly type: 'evict-result'
      readonly requestId: string
      readonly evicted: boolean
    }
  | {
      readonly type: 'progress'
      readonly requestId: string
      readonly modelProgress?: LocalModelProgressEvent
      readonly tileProgress?: { readonly completed: number; readonly total: number }
    }
  | {
      readonly type: 'inpaint-result'
      readonly requestId: string
      readonly rgbaBuffer: ArrayBuffer
      readonly width: number
      readonly height: number
      readonly modeUsed: ResolvedInpaintMode
      readonly provider?: LocalOnnxExecutionProvider
      readonly lamaAvailableToUpgrade: boolean
      readonly tilesProcessed: number
    }
  | {
      readonly type: 'error'
      readonly requestId: string
      readonly errorName: string
      readonly message: string
    }

export interface WorkerPortLike {
  postMessage(message: unknown, transfer?: Transferable[]): void
  addEventListener(type: 'message', listener: (event: MessageEvent<unknown>) => void): void
  removeEventListener(type: 'message', listener: (event: MessageEvent<unknown>) => void): void
  terminate?: () => void
}

export interface InpaintWorkerClient {
  inspectStatus(): Promise<LocalModelStatusReport>
  evictModel(clearAll?: boolean): Promise<boolean>
  runInpaint(
    srcRgba: Uint8ClampedArray,
    rawMask: Uint8Array,
    width: number,
    height: number,
    options?: Pick<
      InpaintBufferOptions,
      | 'mode'
      | 'dilationPx'
      | 'featherPx'
      | 'directionalPasses'
      | 'userInitiated'
      | 'signal'
      | 'onModelProgress'
      | 'onTileProgress'
    >,
  ): Promise<Omit<InpaintBufferResult, 'patch'>>
  dispose(): void
}

/**
 * Attach message handlers inside a dedicated Web Worker (or an in-memory MessagePort pair for tests).
 */
export function attachInpaintWorkerHost(port: WorkerPortLike): () => void {
  const inflightControllers = new Map<string, AbortController>()
  const lamaSpec = BUILTIN_LOCAL_MODELS['lama-inpaint-fp16']

  const onMessage = (event: MessageEvent<unknown>): void => {
    const msg = event.data as InpaintWorkerRequest | undefined
    if (!msg || typeof msg !== 'object' || !('type' in msg)) return

    if (msg.type === 'cancel') {
      const ctrl = inflightControllers.get(msg.targetRequestId)
      ctrl?.abort()
      inflightControllers.delete(msg.targetRequestId)
      return
    }

    if (msg.type === 'inspect-status') {
      void inspectLocalModelStatus(lamaSpec)
        .then((status) => {
          const reply: InpaintWorkerResponse = {
            type: 'status-result',
            requestId: msg.requestId,
            status,
          }
          port.postMessage(reply)
        })
        .catch((err: unknown) => {
          const errorObj = err instanceof Error ? err : new Error(String(err))
          const reply: InpaintWorkerResponse = {
            type: 'error',
            requestId: msg.requestId,
            errorName: errorObj.name || 'Error',
            message: errorObj.message,
          }
          port.postMessage(reply)
        })
      return
    }

    if (msg.type === 'evict-model') {
      const action = msg.clearAll
        ? clearAllCachedLocalModels()
        : deleteCachedLocalModel(lamaSpec)
      void action
        .then((evicted) => {
          const reply: InpaintWorkerResponse = {
            type: 'evict-result',
            requestId: msg.requestId,
            evicted,
          }
          port.postMessage(reply)
        })
        .catch((err: unknown) => {
          const errorObj = err instanceof Error ? err : new Error(String(err))
          const reply: InpaintWorkerResponse = {
            type: 'error',
            requestId: msg.requestId,
            errorName: errorObj.name || 'Error',
            message: errorObj.message,
          }
          port.postMessage(reply)
        })
      return
    }

    if (msg.type === 'inpaint') {
      const controller = new AbortController()
      inflightControllers.set(msg.requestId, controller)

      const srcRgba = new Uint8ClampedArray(msg.rgbaBuffer)
      const rawMask = new Uint8Array(msg.maskBuffer)

      void inpaintRgbaBuffer(srcRgba, rawMask, msg.width, msg.height, {
        mode: msg.mode,
        dilationPx: msg.dilationPx,
        featherPx: msg.featherPx,
        directionalPasses: msg.directionalPasses,
        userInitiated: msg.userInitiated,
        signal: controller.signal,
        onModelProgress: (modelProgress) => {
          const progressMsg: InpaintWorkerResponse = {
            type: 'progress',
            requestId: msg.requestId,
            modelProgress,
          }
          port.postMessage(progressMsg)
        },
        onTileProgress: (completed, total) => {
          const progressMsg: InpaintWorkerResponse = {
            type: 'progress',
            requestId: msg.requestId,
            tileProgress: { completed, total },
          }
          port.postMessage(progressMsg)
        },
      })
        .then((result) => {
          inflightControllers.delete(msg.requestId)
          const outCopy = new Uint8ClampedArray(result.rgba.length)
          outCopy.set(result.rgba)
          const reply: InpaintWorkerResponse = {
            type: 'inpaint-result',
            requestId: msg.requestId,
            rgbaBuffer: outCopy.buffer,
            width: result.width,
            height: result.height,
            modeUsed: result.modeUsed,
            provider: result.provider,
            lamaAvailableToUpgrade: result.lamaAvailableToUpgrade,
            tilesProcessed: result.tilesProcessed,
          }
          port.postMessage(reply, [outCopy.buffer])
        })
        .catch((err: unknown) => {
          inflightControllers.delete(msg.requestId)
          const errorObj = err instanceof Error ? err : new Error(String(err))
          const reply: InpaintWorkerResponse = {
            type: 'error',
            requestId: msg.requestId,
            errorName: errorObj.name || 'Error',
            message: errorObj.message,
          }
          port.postMessage(reply)
        })
    }
  }

  port.addEventListener('message', onMessage)
  return () => {
    port.removeEventListener('message', onMessage)
    for (const ctrl of inflightControllers.values()) {
      ctrl.abort()
    }
    inflightControllers.clear()
  }
}

let workerReqSeq = 0

/**
 * Create a main-thread async client wrapping a `Worker` (or injected `WorkerPortLike` for tests).
 */
export function createInpaintWorkerClient(
  workerFactory?: () => WorkerPortLike,
): InpaintWorkerClient {
  const port: WorkerPortLike = workerFactory
    ? workerFactory()
    : (new Worker(new URL('./inpaintWorker.ts', import.meta.url), {
        type: 'module',
      }) as unknown as WorkerPortLike)

  interface PendingCall {
    resolve: (msg: InpaintWorkerResponse) => void
    reject: (err: Error) => void
    onModelProgress?: (ev: LocalModelProgressEvent) => void
    onTileProgress?: (completed: number, total: number) => void
  }

  const pending = new Map<string, PendingCall>()

  const onMessage = (event: MessageEvent<unknown>): void => {
    const msg = event.data as InpaintWorkerResponse | undefined
    if (!msg || typeof msg !== 'object' || !('requestId' in msg)) return

    const entry = pending.get(msg.requestId)
    if (!entry) return

    if (msg.type === 'progress') {
      if (msg.modelProgress) entry.onModelProgress?.(msg.modelProgress)
      if (msg.tileProgress) {
        entry.onTileProgress?.(msg.tileProgress.completed, msg.tileProgress.total)
      }
      return
    }

    pending.delete(msg.requestId)
    if (msg.type === 'error') {
      const err = new Error(msg.message)
      err.name = msg.errorName
      entry.reject(err)
      return
    }

    entry.resolve(msg)
  }

  port.addEventListener('message', onMessage)

  const nextId = (): string => {
    workerReqSeq += 1
    return `inpaint-req-${workerReqSeq}`
  }

  return {
    async inspectStatus() {
      const requestId = nextId()
      const res = await new Promise<InpaintWorkerResponse>((resolve, reject) => {
        pending.set(requestId, { resolve, reject })
        const req: InpaintWorkerRequest = { type: 'inspect-status', requestId }
        port.postMessage(req)
      })
      if (res.type !== 'status-result') {
        throw new Error('Unexpected worker response for inspect-status.')
      }
      return res.status
    },

    async evictModel(clearAll = false) {
      const requestId = nextId()
      const res = await new Promise<InpaintWorkerResponse>((resolve, reject) => {
        pending.set(requestId, { resolve, reject })
        const req: InpaintWorkerRequest = { type: 'evict-model', requestId, clearAll }
        port.postMessage(req)
      })
      if (res.type !== 'evict-result') {
        throw new Error('Unexpected worker response for evict-model.')
      }
      return res.evicted
    },

    async runInpaint(srcRgba, rawMask, width, height, options = {}) {
      if (options.signal?.aborted) {
        const err = new Error('Inpainting aborted before dispatch.')
        err.name = 'AbortError'
        throw err
      }

      const requestId = nextId()
      const rgbaCopy = new Uint8ClampedArray(srcRgba.length)
      rgbaCopy.set(srcRgba)
      const maskCopy = new Uint8Array(rawMask.length)
      maskCopy.set(rawMask)

      const onAbort = (): void => {
        const cancelMsg: InpaintWorkerRequest = { type: 'cancel', targetRequestId: requestId }
        port.postMessage(cancelMsg)
      }
      options.signal?.addEventListener('abort', onAbort, { once: true })

      try {
        const res = await new Promise<InpaintWorkerResponse>((resolve, reject) => {
          pending.set(requestId, {
            resolve,
            reject,
            onModelProgress: options.onModelProgress,
            onTileProgress: options.onTileProgress,
          })
          const req: InpaintWorkerRequest = {
            type: 'inpaint',
            requestId,
            rgbaBuffer: rgbaCopy.buffer,
            maskBuffer: maskCopy.buffer,
            width,
            height,
            mode: options.mode,
            dilationPx: options.dilationPx,
            featherPx: options.featherPx,
            directionalPasses: options.directionalPasses,
            userInitiated: options.userInitiated,
          }
          port.postMessage(req, [rgbaCopy.buffer, maskCopy.buffer])
        })

        if (res.type !== 'inpaint-result') {
          throw new Error('Unexpected worker response for inpaint.')
        }

        return {
          rgba: new Uint8ClampedArray(res.rgbaBuffer),
          width: res.width,
          height: res.height,
          modeUsed: res.modeUsed,
          provider: res.provider,
          lamaAvailableToUpgrade: res.lamaAvailableToUpgrade,
          tilesProcessed: res.tilesProcessed,
        }
      } finally {
        options.signal?.removeEventListener('abort', onAbort)
      }
    },

    dispose() {
      port.removeEventListener('message', onMessage)
      for (const entry of pending.values()) {
        const err = new Error('Inpaint worker disposed.')
        err.name = 'AbortError'
        entry.reject(err)
      }
      pending.clear()
      port.terminate?.()
    },
  }
}

// Auto-bind when executed inside a real DedicatedWebWorker global scope
const maybeWorkerGlobal = globalThis as unknown as {
  WorkerGlobalScope?: unknown
  postMessage?: (message: unknown, transfer?: Transferable[]) => void
  addEventListener?: (type: 'message', listener: (event: MessageEvent<unknown>) => void) => void
  removeEventListener?: (type: 'message', listener: (event: MessageEvent<unknown>) => void) => void
}

if (
  typeof maybeWorkerGlobal.WorkerGlobalScope !== 'undefined' &&
  typeof maybeWorkerGlobal.postMessage === 'function' &&
  typeof maybeWorkerGlobal.addEventListener === 'function' &&
  typeof maybeWorkerGlobal.removeEventListener === 'function'
) {
  attachInpaintWorkerHost(maybeWorkerGlobal as unknown as WorkerPortLike)
}
