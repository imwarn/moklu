# 按需分片本地 ONNX 模型部署与运维指南 (`local-onnx-models.md`)

本文档说明 Moklu 纯前端视觉工作台中 **大于 15 MiB 的按需本地 AI 模型**（无痕擦除 `LaMa` 与单目 3D 景深 `Depth Anything V2 Small`）的分片构建、静态托管、Cloudflare 边缘缓存、CSP 安全边界与故障排查流程。

## 1. 设计原则与内置模型清单

为兼顾首屏零负担、用户流量控制与 Cloudflare Pages 单文件 `25 MiB` 静态上限，Moklu 统一通过 `src/tools/localModelManager.ts` 与 `scripts/split-onnx-model.mjs` 管理本地 ONNX 权重：

1. **绝不静默自动下载**：凡是 `requiresExplicitConsent: true`（或体积 `> 15 MiB` / 分片模式）的模型，页面加载与默认操作期间**零网络请求**；仅当用户主动点击界面上的「下载本地 AI 增强引擎」按钮（传入 `userInitiated: true`）后才拉取分片。
2. **0 MB 数学引擎永久兜底**：未部署线上权重或用户未点击下载时，无痕擦除默认运行 `0 MB` 多尺度 Pull-Push + 结构张量方向填充，胶片暗房默认运行 `0 MB` 人像径向 / 移轴光学虚化，工具核心流程始终 100% 可用。
3. **`<= 16 MiB` 分片 + SHA-256 完整性校验 + Cache API 持久化**：大模型在发布前切分为 `<= 16 MiB` 的 `.partNN.bin` 静态块与 `.manifest.json` 清单；浏览器流式拉取并对每个分片及合并后的完整字节执行 WebCrypto `SHA-256` 校验，校验通过后写入同源 Cache API（`moklu-ai-models-v1`），后续离线秒开，且支持用户一键清除本地缓存。

### 内置模型注册表（`BUILTIN_LOCAL_MODELS`）

| 模型 ID (`--id`) | 版本 (`--version`) | 许可协议 | 预估体积 | 清单 / 静态路径 | 挂载工具与输入输出签名 |
| --- | --- | --- | --- | --- | --- |
| `modnet-fp16` | `v1` | `Apache-2.0` | ~13.4 MB | `/models/modnet-fp16.onnx`（单文件，已在仓库 `public/models/` 内） | 证件照抠图与拼豆主体抠图 |
| `lama-inpaint-fp16` | `v1` | `Apache-2.0` | ~101.3 MB | `/models/lama-inpaint-fp16.v1.manifest.json` + `.partNN.bin` | 截图打码无痕擦除画笔、`/magic-eraser/` 独立无痕擦除页；固定 `512x512` ROI 输入：`image` (`float32 [1,3,512,512]`, `0..1`) + `mask` (`float32 [1,1,512,512]`, `{0,1}`)，输出 `[1,3,512,512]`（自动兼容 `0..1` 或 `0..255` 量纲） |
| `depth-anything-v2-small` | `v1` | `Apache-2.0` | ~27.3 MB (`27,258,801` B) | `/models/depth-anything-v2-small.v1.manifest.json` + `.partNN.bin` | `/film-photo-editor/` 胶片与景深相框暗房（AI 3D 景深重对焦 + 深度热力图）；输入 `pixel_values` (`float32 [1,3,364,364]`, ImageNet 归一化)，输出 `predicted_depth` (`float32 [1,364,364]`)；默认走 SIMD WASM（复用 MODNet 运行时，规避 Q8 量化算子在 WebGPU 下的阻塞） |

> 注：为避免 Git 仓库体积膨胀，`.gitignore` 默认忽略 `public/models/*.part*.bin` 与 `public/models/*.manifest.json`，分片产物在构建机、对象存储或静态发布目录中生成与挂载。

## 2. 上游开源权重获取与格式要求

所有可选模型均采用与 MIT 兼容的 **Apache-2.0** 开源权重，且必须为**单文件内联权重（无外部 `.onnx_data` 伴随文件）**的 `.onnx` 文件：

1. **`lama-inpaint-fp16`（LaMa 512x512 FP16）**：
   - 推荐上游来源：Hugging Face `ipsilondev/lama-onnx`（FP16 `512x512` 权重，约 `101 MB`，Apache-2.0）或 `Carve/LaMa-ONNX`（Opset 17 固定 `512x512` 导出，Apache-2.0；若使用 FP32 原版约 `198 MB` 同样支持自动分片，建议优先使用 FP16 单文件版本以节省用户带宽）。
   - 张量核对：输入节点包含 `image` 与 `mask`（空间维度 `512x512`），输出单张 RGB 修复张量。
2. **`depth-anything-v2-small`（Depth Anything V2 Small Quantized / FP16）**：
   - 推荐上游来源：Hugging Face `onnx-community/depth-anything-v2-small`（Apache-2.0）中的单文件量化权重 `onnx/model_quantized.onnx`（约 `27.3 MB`，Q8 单文件，无需 `.onnx_data`）或单文件 FP16 导出版本。
   - 张量核对：ViT-S Patch 14 架构，支持 `pixel_values` `[1, 3, 364, 364]` 输入并返回 `[1, 364, 364]` 相对深度张量。

## 3. 本地分片构建与完整性校验命令

拿到上游 `.onnx` 单文件后，在仓库根目录执行内置零依赖分片脚本 `npm run models:split`（对应 `scripts/split-onnx-model.mjs`）：

### 3.1 切分 LaMa 无痕擦除权重

```bash
npm run models:split -- \
  --input /path/to/lama_fp16.onnx \
  --id lama-inpaint-fp16 \
  --version v1 \
  --license Apache-2.0 \
  --chunk-mb 16 \
  --out-dir public/models
```

生成产物（位于 `public/models/`）：
- `lama-inpaint-fp16.v1.manifest.json`
- `lama-inpaint-fp16.v1.part00.bin` .. `lama-inpaint-fp16.v1.part06.bin`（每片 `<= 16 MiB`）

### 3.2 切分 Depth Anything V2 Small 景深权重

```bash
npm run models:split -- \
  --input /path/to/depth_anything_v2_small_quantized.onnx \
  --id depth-anything-v2-small \
  --version v1 \
  --license Apache-2.0 \
  --chunk-mb 16 \
  --out-dir public/models
```

生成产物（位于 `public/models/`）：
- `depth-anything-v2-small.v1.manifest.json`
- `depth-anything-v2-small.v1.part00.bin`、`depth-anything-v2-small.v1.part01.bin`

### 3.3 独立校验分片与重组 SHA-256

脚本在切分完成后会自动重组校验一次；在 CI 或服务器上也可随时单独校验任一清单：

```bash
node scripts/split-onnx-model.mjs --verify public/models/lama-inpaint-fp16.v1.manifest.json
node scripts/split-onnx-model.mjs --verify public/models/depth-anything-v2-small.v1.manifest.json
```

当输出 `"ok": true` 时，说明所有分片字节长度、分片级 SHA-256 与重组全量 SHA-256 均 100% 匹配。

## 4. 三种线上部署拓扑（严格同源 CSP 兼容）

Moklu 的生产级 `Content-Security-Policy` 强制限制 `connect-src 'self' ...`（不放行第三方模型 CDN），且 `localModelManager.ts` 会校验清单内每个分片 `url` 必须以 `/` 同源相对路径开头。因此线上推荐以下三种同源部署方式之一：

### 方案 A：构建前注入 `public/models/`（适用于 Cloudflare Pages / Coolify 构建流水线）

在 CI 或构建脚本执行 `npm run build` 之前，先从私有制品库 / R2 拉取已切分好的 `.manifest.json` 与 `.partNN.bin` 放入 `public/models/`（或在构建机直接执行 `npm run models:split`）：

```bash
# Vite build 会自动把 public/models/* 原样复制到 dist/models/*
npm run build
```

由于每个 `.partNN.bin` 固定 `<= 16 MiB`，完全满足 Cloudflare Pages 单文件 `25 MiB` 限制，无需改动任何路由配置。

### 方案 B：Coolify / Nginx / Caddy 持久化目录挂载（推荐自托管源站）

若不想每次前端发版都在构建容器内搬运上百 MB 权重，可在 Coolify 宿主机维护一个只读持久化目录（例如 `/data/moklu-models/`），存放：
- `modnet-fp16.onnx`
- `lama-inpaint-fp16.v1.manifest.json` + `lama-inpaint-fp16.v1.part*.bin`
- `depth-anything-v2-small.v1.manifest.json` + `depth-anything-v2-small.v1.part*.bin`

在容器 Nginx / 静态服务器中将 `/models/` 指向该目录，并**务必禁用 SPA `index.html` 回退**（缺失文件必须返回真实 `404`，严禁返回 `200 text/html`）：

```nginx
location /models/ {
    alias /data/moklu-models/;
    add_header Cache-Control "public, max-age=31536000, immutable" always;
    try_files $uri =404;
}
```

### 方案 C：Cloudflare R2 + 现有 `moklu-telemetry` Edge Worker 同源挂载（当前生产方案）

`workers/telemetry/wrangler.jsonc` 已默认绑定 Cloudflare R2 存储桶 `moklu-models`（绑定名 `MODELS_BUCKET`），在 `workers/telemetry/src/index.ts` 中优先从 R2 读取 `/models/<filename>`（键名 `models/<filename>`），命中后直接流式返回并写入 `moklu-edge-v4` 边缘缓存，未命中时再平滑回落至源站：
1. 将 `*.manifest.json`、`*.part*.bin` 及 `modnet-fp16.onnx` 上传至 R2 存储桶 `moklu-models`（键名保持 `models/<filename>`）：
   ```bash
   npx wrangler r2 object put moklu-models/models/depth-anything-v2-small.v1.manifest.json \
     --file public/models/depth-anything-v2-small.v1.manifest.json \
     --content-type "application/json; charset=utf-8" \
     --cache-control "public, max-age=31536000, immutable" --remote
   ```
2. 执行 `npm run cf:deploy-telemetry` 发布 Worker。
3. 浏览器侧依旧视为 `same-origin` 请求，零 CORS 预检、零 CSP 放宽、零源站带宽消耗，且自动享受 `workers/telemetry/src/headersPolicy.ts` 中已内置的：
   - `.onnx` / `.bin` -> `Content-Type: application/octet-stream`
   - `.json` -> `Content-Type: application/json; charset=utf-8`
   - `Cache-Control: public, max-age=31536000, immutable` 与 `moklu-edge-v4` 1 年边缘强缓存。

## 5. 上线后冒烟核验清单

权重上线后，将 `SITE_ORIGIN` 设为本地预览服务地址或线上主站点源地址，使用 `curl` 核验以下 3 项指标：

```bash
# 将 SITE_ORIGIN 替换为当前验证的站点 Origin
# 1. 清单必须返回 200 application/json 与 1 年 immutable 缓存头
curl -sSI "$SITE_ORIGIN/models/depth-anything-v2-small.v1.manifest.json"

# 2. 分片必须返回 200 application/octet-stream 与 1 年 immutable 缓存头
curl -sSI "$SITE_ORIGIN/models/depth-anything-v2-small.v1.part00.bin"

# 3. 不存在的模型路径必须返回真实 404 text/plain（绝不能返回 200 text/html 污染缓存）
curl -sSI "$SITE_ORIGIN/models/non-existent-check.bin"
```

随后在浏览器打开 `/zh/magic-eraser/` 与 `/zh/film-photo-editor/`：
1. 打开 DevTools -> **Network**，确认首屏加载与默认涂抹/调色期间**没有任何 `/models/*.manifest.json` 或 `.part*.bin` 请求**。
2. 点击「下载本地 AI 增强引擎」/「下载 AI 景深引擎 (~27 MB)」，确认进度条按分片推进，完成后在 DevTools -> **Application -> Cache Storage -> `moklu-ai-models-v1`** 中可见合并后的虚拟键 `/models/__assembled__/...`。
3. 刷新页面或断开网络后再次使用 AI 模式，确认直接命中本地 Cache API 零流量秒开。

## 6. 模型版本升级规范 (`v1 -> v2`)

由于 `/models/*` 配置了 `max-age=31536000, immutable` 边缘与浏览器强缓存，**切勿原地覆盖同名 `v1` 分片文件**：
1. 升级权重时将 `--version` 递增为 `v2`（生成 `*.v2.manifest.json` 与 `*.v2.partNN.bin`）。
2. 同步更新 `src/tools/localModelManager.ts` 中对应模型的 `version: 'v2'`、`cacheKey`、`estimatedBytes` 与 `manifestUrl`。
3. 旧版缓存可由用户在工具面板点击「清除本地模型缓存」释放，或随新版部署完全隔离，零脏缓存冲突。
