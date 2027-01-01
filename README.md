# Moklu

**Local-first browser mockup studio & online image toolkit | 纯本地浏览器截图套壳与在线图片处理工作台**

> **Try the live zero-upload workbench right now: [https://moklu.app/](https://moklu.app/)**
> 46 dedicated browser-local routes across 4 languages (184 static SSG URLs), zero server uploads, zero account walls, zero forced watermarks.
>
> **立即体验纯本地在线工作台：[https://moklu.app/zh/](https://moklu.app/zh/)**
> 覆盖 46 个高频专题页、四语 184 条静态 SSG 路由：全部处理均在本机浏览器内存内完成，零上传、免登录、高清导出零水印。

- Live workbench / 官方网站: [https://moklu.app/](https://moklu.app/) ([EN](https://moklu.app/) · [中文](https://moklu.app/zh/) · [日本語](https://moklu.app/ja/) · [한국어](https://moklu.app/ko/))
- All tools directory / 全部工具目录: [https://moklu.app/tools/](https://moklu.app/tools/) ([中文](https://moklu.app/zh/tools/) · [日本語](https://moklu.app/ja/tools/) · [한국어](https://moklu.app/ko/tools/))
- Popular instant tools / 热门直达: [Magic Eraser](https://moklu.app/magic-eraser/) · [Film & Bokeh Darkroom](https://moklu.app/film-photo-editor/) · [Passport & ID Photo Maker](https://moklu.app/passport-photo-maker/) · [Perler Bead Pattern Generator](https://moklu.app/perler-bead-pattern-generator/) · [Merge Images](https://moklu.app/merge-images/) · [Compress to 200KB](https://moklu.app/compress-image-to-200kb/) · [HEIC to JPG](https://moklu.app/heic-to-jpg/) · [Annotate Image](https://moklu.app/annotate-image/) · [Moklu Studio](https://moklu.app/studio/)
- Source code / 开源仓库: [https://github.com/imwarn/moklu](https://github.com/imwarn/moklu) (MIT License)

---

## English

Moklu is an open-source, 100% browser-local visual workbench at **[https://moklu.app](https://moklu.app)** shipping **46 dedicated slugs / 184 localized SSG routes** (`en`, `zh`, `ja`, `ko`) organized into an 8-tab **Quick Workspace**, a searchable **`/tools/`** directory, **3 isolated Extended Tools**, and the multi-layer **Moklu Studio**. Every mockup render, portrait cutout, object erasure, film darkroom grade, optical bokeh pass, fuse-bead chart, long-screenshot stitch, HEIC/AVIF decode, EXIF scan, target-KB compression, and A4 PDF build runs directly in browser RAM with zero server uploads and zero forced watermarks.

### Complete Feature Matrix (46 Slugs / 184 Localized Routes)

| Tool Family | Dedicated Routes | Key Capabilities | Output & Limits |
| --- | --- | --- | --- |
| **Device & Browser Mockups + Local Redaction** | `/`, `/browser-mockup`, `/macbook-mockup`, `/iphone-mockup`, `/ipad-mockup`, `/watch-mockup`, `/device-mockup`, `/app-store-screenshots`, `/android-store-screenshots`, `/redact-screenshot` | **23 primary (25 total) vector device & browser frames** across 6 categories (Chrome/Safari/Minimal, MacBook Pro/Air, PC Laptop, Studio Display, iMac 24", iPhone 16 Pro, Pixel 9, Galaxy S Ultra, Huawei Mate, CN Android Flagship, Foldable Inner, iPad 13"/Mini, Android Tablet, Apple Watch/Ultra, Wear OS, Frameless) with parametric orientation, camera-cutout toggle, and metallic finishes; **3-second local Redact** (Blur, Pixelate, Spotlight, 1-click Magic Erase launcher) | High-res 2K/4K PNG + 1-click non-destructive handoff to Moklu Studio |
| **ID & Passport Photo Maker (Zero-Halo Edge Refinement)** | `/passport-photo-maker`, `/ds-160-photo-tool`, `/dv-lottery-photo-tool`, `/id-photo-background-changer`, `/id-photo-print-sheet` | **Lazy local MODNet FP16 ONNX** portrait matting + **Exclusion-Band spatially varying background solver, dual-EDT Voronoi clean priors, scene-linear physical alpha projection, and ridge-regularized color decontamination** for zero-halo hair edges; pure-backdrop 0 MB Lab flood-fill mode; global presets (CN 1"/2"/Exam, US DS-160/DV Lottery, Schengen, UK, JP, KR, custom); live compliance badges & target-KB binary search | Single photo, White/Blue/Red **Trio ZIP**, and **300 DPI 4x6" (4R) / A4 printable sheets** (PNG/JPEG/PDF) |
| **Image Annotator & Magic Eraser (0 MB + Opt-In LaMa)** | `/annotate-image`, `/draw-on-image`, `/magic-eraser` | Vector shapes, arrows, editable text, brush markup with 8-handle resize & contrast halos; **dual-tier local Magic Eraser** (Brush `B` + Rectangle `R`, 50-step Undo/Redo, Hold-to-Compare `Space`, bit-exact pixel preservation outside mask): **0 MB multi-scale Pull-Push + structure-tensor directional inpainting** default + **opt-in ~101 MB Apache-2.0 LaMa 512x512 ROI ONNX** (WebGPU/WASM fallback, explicit consent required, SHA-256 verified, Cache API offline reuse) | Full-res PNG, WebP, JPEG, Copy to Clipboard, and Studio handoff |
| **Film Color, Optical Bokeh & EXIF Gallery Frame** | `/film-photo-editor` | **6 scene-linear 35mm film stocks** (`Gold 200`, `Portra 400`, `Classic 400`, `Cine 800T`, `Tri-X 400`, `RAW`), two-scale red-layer halation, midtone-weighted organic silver grain, optical vignette; **dual-tier click-to-refocus optical bokeh** (0 MB Radial & Tilt-Shift default + **opt-in ~27 MB Apache-2.0 Depth Anything V2 Small Q8 ONNX** on SIMD WASM with depth heatmap overlay); **GPS-stripped EXIF exhibition frames** (`Gallery Bottom`, `Polaroid`, `Cinema Matte`) | High-res JPEG, PNG, WebP (GPS stripped on export), Clipboard copy, Studio handoff |
| **Fuse-Bead Pattern Generator** | `/perler-bead-pattern-generator` | Clean-room **4-brand OKLab palettes** (`MARD 221`, `Perler`, `Hama`, `Artkal`); 3 sampling modes (illustration/photo/pixel); border flood-fill + lazy MODNet AI cutout; interactive 3D preview & blueprint zoom/pan/pixel touch-up; live BOM checklist, rare-color merge & out-of-stock color remap | Blueprint PNG, 3D Preview PNG, Multi-Board **A4 PDF**, **BOM CSV**, Studio handoff |
| **Online Image Merger & Multi-Page PDF** | `/merge-images`, `/combine-photos-side-by-side`, `/stitch-images-vertically`, `/stitch-screenshots`, `/photo-collage-grid`, `/merge-photos-to-pdf` | Horizontal, vertical (with main-thread-yielding local pixel-matching long-screenshot overlap removal, fixed bar trimming, and interactive ghost-overlay seam fine-tuning), and 2 to 6 column grid; `match-min`/`match-max`/`original` alignment; drag-and-drop reorder, Reverse, 90 deg rotation, borders (`0-24px`), IndexedDB draft autosave | PNG, WebP, JPEG, **Mode A Multi-Page A4/Fit PDF 1.4**, **Mode B Single-Page Long PDF 1.4**, Clipboard copy, lossless multi-layer Studio handoff (`8192px / 64MP` cap) |
| **Local Compressor, HEIC/AVIF, Pure-TS PNG, Target-KB & EXIF** | `/compress-image`, `/compress-image-to-50kb`, `/compress-image-to-100kb`, `/compress-image-to-200kb`, `/heic-to-jpg`, `/remove-exif`, `/convert-image-format`, `/png-to-webp` | Native + lazy `heic-to/csp` WASM HEIC/AVIF decode; lazy `@jsquash/webp` WASM fallback for WebKit/Safari; **pure-TS lossless & quantized PNG codec + lossless metadata chunk stripper**; **Lanczos-3 downsampling & auto-trim margin detection**; `Max Edge` batch cap; deterministic **Target-KB binary search** with anti-bloat protection; zero-dependency binary **EXIF/GPS inspector & remover**; interactive zoom/pan before-after slider | Clean metadata-free JPEG, WebP, or PNG (individual files or 1-click local ZIP) |
| **Carousel Splitter, Resize/Crop & Offline ID Watermark** | `/carousel-splitter`, `/image-grid-splitter`, `/resize-image`, `/discord-emoji-resizer`, `/crop-image`, `/add-border-to-photo`, `/id-card-watermark` | Seamless swipeable panorama slices (`4:5`, `3:4`, `1:1`) & `1-6 x 1-6` grid splits; Lanczos-3 pixel/% batch resize, 128x128 `<256KB` Discord emoji resizer with local solid-backdrop removal, social crop & uncropped border pad; ISO/IEC 7810 ID-1 (`85.6 x 54 mm`) offline A4 ID-card anti-fraud watermark | Numbered PNG slices ZIP, PNG/WebP/JPEG/ZIP, print-ready 300/150 DPI A4 PNG |
| **Directory, Moklu Studio & Headless CLI** | `/tools`, `/studio`, `/about`, `/privacy`, `/terms` | Searchable `/tools/` catalog; Konva multi-layer **Moklu Studio** with 23+ vector frames, 18 store canvas formats (incl. Play Feature Graphic & foldable/landscape), 7 built-in localized templates, brand kits, non-destructive redaction, store-compliant opaque & `<1MB`/`<2MB` binary-search export, and **Zero-Key Studio translation** | Multi-slide PNG/JPEG/ZIP exports + **Playwright headless CLI** (`cli/`) |

### Privacy & Local AI Model Boundaries

- **100% browser-local execution**: Every image pipeline runs in browser RAM via HTML5 Canvas 2D, `DataView` binary parsers, lazy local WASM (`heic-to/csp`, `@jsquash/webp`), and lazy same-origin `onnxruntime-web`. No user image is ever uploaded to any server.
- **Strict opt-in consent for heavy AI weights (`> 15 MiB`)**:
  - `modnet-fp16.onnx` (~12.4 MB) is bundled under `public/models/` and loaded lazily only when triggering ID Photo or Fuse-Bead AI cutout.
  - `lama-inpaint-fp16` (~101 MB, Magic Eraser AI) and `depth-anything-v2-small` (~27 MB, Film Darkroom 3D depth) are **never downloaded automatically on page load**. Both tools default to instant **0 MB mathematical engines** and only fetch `<= 16 MiB` same-origin chunks after explicit user click, verifying every chunk and reassembled payload via WebCrypto `SHA-256` before saving to Cache API (`moklu-ai-models-v1`) for offline reuse.
  - Heavy split model chunks (`public/models/*.part*.bin` and `*.manifest.json`) are gitignored; see [docs/local-onnx-models.md](./docs/local-onnx-models.md) for slicing (`npm run models:split`) and self-hosting instructions.
- **Explicit capability boundaries**:
  - PDF export builds **Mode A Multi-Page A4 / Fit PDF 1.4** and **Mode B Single-Page Long PDF 1.4** from images; it does not merge existing PDF documents.
  - Canvas outputs enforce an `8192px / 64MP` safety ceiling with automatic proportional scaling.
  - Trust & GEO routes: `/about`, `/privacy`, `/terms` (in EN, ZH, JA, KO) and `/llms.txt`.

---

## 简体中文

Moklu（**[https://moklu.app](https://moklu.app)**）是一款开源、100% 浏览器本地运行的截图套壳与在线图片处理工作台，现已覆盖 **46 个专题路由 / 184 条四语静态 SSG URL**（`en` / `zh` / `ja` / `ko`），包含 8 合 1 快捷工作台、可搜索的 **`/zh/tools/`** 完整目录、**3 个独立扩展工作台**以及多图层 **Moklu Studio**。所有样机渲染、人像发丝抠图、无痕消除、胶片冲印与景深虚化、拼豆图纸生成、长图拼接、HEIC/AVIF 解码、EXIF 清除、控 KB 压缩与多页 A4 PDF 生成均在浏览器本地内存中完成，零服务器上传，免登录注册，高清导出零水印。

### 完整功能一览（46 个专题页 / 184 条四语路由）

| 工具模块 | 专题页面 | 核心能力 | 导出与安全边界 |
| --- | --- | --- | --- |
| **多设备样机套壳与本地打码** | `/zh`、`/zh/browser-mockup`、`/zh/macbook-mockup`、`/zh/iphone-mockup`、`/zh/ipad-mockup`、`/zh/watch-mockup`、`/zh/device-mockup`、`/zh/app-store-screenshots`、`/zh/android-store-screenshots`、`/zh/redact-screenshot` | **23 款主推（共 25 款）六大类纯矢量设备与浏览器样机**（Chrome/Safari/极简窗口、MacBook Pro/Air、PC 笔记本、Studio Display、iMac 24"、iPhone 16 Pro、Pixel 9、Galaxy S Ultra、华为 Mate、无品牌国产安卓旗舰、折叠屏内屏、iPad 13"/Mini、安卓平板、Apple Watch/Ultra、Wear OS、无边框），支持横竖屏切换、挖孔开关与金属材质；**3 秒本地打码**（模糊、马赛克、聚光灯高亮、一键呼出无痕消除笔） | 2K/4K 无水印高清 PNG，支持一键无损转入 Moklu Studio 多图层精修 |
| **证件照制作（边缘防白边精修）** | `/zh/passport-photo-maker`、`/zh/ds-160-photo-tool`、`/zh/dv-lottery-photo-tool`、`/zh/id-photo-background-changer`、`/zh/id-photo-print-sheet` | **按需本地 MODNet FP16 ONNX** 发丝抠图 + **排除带（Exclusion-Band）空间渐变背景场、双路 EDT Voronoi 洁净先验、线性光物理 Alpha 重投影与岭回归前景去溢色**，显著消除发丝白边与灰边；另附 0 MB 纯色底极速换色模式；内置一寸/二寸/考编/美签 DS-160/DV 抽签/申根/日韩等全球规格与实时合规徽章、精确控 KB 二分压缩 | 单张证件照、白/蓝/红 **三底色套装 ZIP**、**300 DPI 六寸（4R）/ A4 冲印排版**（PNG/JPEG/PDF） |
| **图片标注与无痕消除笔（0 MB + 按需 LaMa）** | `/zh/annotate-image`、`/zh/draw-on-image`、`/zh/magic-eraser` | 矢量矩形/箭头/可编辑文字/画笔标注与高对比度描边；**双引擎纯本地无痕消除笔**（画笔 `B` + 矩形框选 `R`、50 步撤销重做、按住 `Space` 对比原图、掩码外像素 100% 逐比特无损）：默认 **0 MB 多尺度 Pull-Push + 结构张量方向修补** 秒开免下载，可选**手动授权加载本地 ~101 MB Apache-2.0 LaMa 512×512 ROI ONNX**（WebGPU/WASM 自动回退、SHA-256 校验与 Cache API 离线复用） | 原图分辨率 PNG/WebP/JPEG、剪贴板复制、转入 Moklu Studio |
| **胶片色彩、光学虚化与相机 EXIF 画框** | `/zh/film-photo-editor` | **6 款线性光物理 35mm 胶片模拟**（`Gold 200`、`Portra 400`、`Classic 400`、`Cine 800T`、`Tri-X 400`、数码原色）、双尺度高光红层光晕（Halation）、中间调加权银盐颗粒与光学暗角；**双档点击重对焦光学景深虚化**（默认 0 MB 径向人像光斑/移轴微缩 + **按需手动加载 ~27 MB Apache-2.0 Depth Anything V2 Small Q8 ONNX**，SIMD WASM 秒级推理并支持深度热力图预览）；**自动剥离 GPS 的相机 EXIF 展陈画框**（底部参数栏、拍立得、四边画廊框） | 高清 JPEG/PNG/WebP（自动剥离 GPS 隐私）、剪贴板复制、转入 Studio |
| **拼豆图纸生成器** | `/zh/perler-bead-pattern-generator` | 洁净室 **4 品牌 OKLab 感知色号库**（`MARD 221`、`Perler`、`Hama`、`Artkal`）；插画/照片/像素三档采样；边缘漫水去底 + 按需 MODNet AI 抠图；3D 立体预览与带坐标尺的施工图纸、像素画笔微调；实时 BOM 备料清单、罕见色合并与缺货色号替换 | 施工图纸 PNG、3D 预览 PNG、多板 **A4 打印 PDF**、**BOM CSV**、转入 Studio |
| **在线图片拼接与多页 PDF** | `/zh/merge-images`、`/zh/combine-photos-side-by-side`、`/zh/stitch-images-vertically`、`/zh/stitch-screenshots`、`/zh/photo-collage-grid`、`/zh/merge-photos-to-pdf` | 横向并排、竖向长图（主线程让渡式纯本地像素匹配智能长截图去重叠、固定顶/底栏裁剪与半透明重影接缝微调）、2–6 列宫格；按最小/最大/原尺寸对齐；拖拽排序、反转、90° 旋转、描边边框（`0–24px`）与 IndexedDB 草稿自动保存 | PNG/WebP/JPEG、**模式 A 多页 A4/自适应 PDF 1.4**、**模式 B 单页长图 PDF 1.4**、多图层无损移交 Studio（`8192px / 64MP` 上限） |
| **本地压缩、HEIC/AVIF、纯 TS PNG 引擎、控 KB 与 EXIF** | `/zh/compress-image`、`/zh/compress-image-to-50kb`、`/zh/compress-image-to-100kb`、`/zh/compress-image-to-200kb`、`/zh/heic-to-jpg`、`/zh/remove-exif`、`/zh/convert-image-format`、`/zh/png-to-webp` | 浏览器原生 + 按需 `heic-to/csp` WASM 解码；Safari/WebKit 按需 `@jsquash/webp` WASM 兜底；**纯 TypeScript 无损/量化 PNG 编解码与元数据块无损剥离**；**Lanczos-3 高清降采样与自动裁去纯色/透明白边**；`Max Edge` 批量限边；**确定性目标 KB 二分查找**与防体积反涨保护；零依赖二进制 **EXIF/GPS 体检清除**；可缩放拖拽的前后对比滑块 | 无元数据纯净 JPEG/WebP/PNG，单张保存或一键本地 ZIP 打包 |
| **切图宫格、尺寸裁剪与离线身份证水印** | `/zh/carousel-splitter`、`/zh/image-grid-splitter`、`/zh/resize-image`、`/zh/discord-emoji-resizer`、`/zh/crop-image`、`/zh/add-border-to-photo`、`/zh/id-card-watermark` | 小红书 `3:4`/IG `4:5`/`1:1` 无缝轮播切图与 `1–6 × 1–6` 宫格切图；Lanczos-3 批量改尺寸、Discord `128×128 <=256KB` 表情缩放与本地纯色去底、裁剪与留白加边；ISO/IEC 7810 ID-1（`85.6 × 54 mm`）纯离线 A4 身份证防盗水印 | 按序编号 PNG ZIP、PNG/WebP/JPEG/ZIP、300/150 DPI 打印级 A4 PNG |
| **全部工具目录、Moklu Studio 与无头 CLI** | `/zh/tools`、`/zh/studio`、`/zh/about`、`/zh/privacy`、`/zh/terms` | 可搜索分类的 `/zh/tools/` 目录；基于 Konva 的多图层 **Moklu Studio**（23+ 样机、18 种商店画布含 Google Play 置顶大图与折叠屏、7 套内置四语模板、品牌色板、应用商店不透明与 `<1MB`/`<2MB` 控体积导出、**Zero-Key 零密钥多语言翻译**） | 多画布 PNG/JPEG/ZIP 导出 + **Playwright 无头 CLI**（`cli/`） |

### 隐私架构与本地 AI 模型边界

- **100% 本地零上传**：所有处理均在浏览器内存、HTML5 Canvas 2D、`DataView` 二进制解析器、按需本地 WASM（`heic-to/csp`、`@jsquash/webp`）与同源 `onnxruntime-web` 中执行，可在 DevTools Network 面板核验零图片上传。
- **大模型（`> 15 MiB`）严格按需手动授权**：
  - `modnet-fp16.onnx`（约 12.4 MB）随仓库内置于 `public/models/`，仅在点击证件照或拼豆 AI 抠图时按需加载。
  - `lama-inpaint-fp16`（约 101 MB，无痕消除 AI 增强）与 `depth-anything-v2-small`（约 27 MB，胶片暗房 AI 3D 景深）**页面加载与默认使用时绝不静默下载**；两者默认均以 **0 MB 数学引擎**运行，仅在用户主动点击下载按钮后流式拉取 `<= 16 MiB` 同源分片，经 WebCrypto `SHA-256` 逐片与全量校验后写入同源 Cache API（`moklu-ai-models-v1`）离线复用。
  - 为控制开源仓库体积，`public/models/*.part*.bin` 与 `*.manifest.json` 已加入 `.gitignore`，自托管切分与部署流程见 [docs/local-onnx-models.md](./docs/local-onnx-models.md)。
- **清晰透明的能力边界**：
  - PDF 导出用于由图片生成 **模式 A 多页 A4 / 自适应 PDF 1.4** 与 **模式 B 单页长图 PDF 1.4**，不用于合并已有 PDF 文档。
  - 拼图与暗房导出画布设置 `8192px / 64MP` 安全上限，超限时自动等比缩放。
  - 信任与站点说明：四语 `/about`、`/privacy`、`/terms` 与 `/llms.txt`。

---

## Quick Start & Development / 本地开发与构建

Requires Node.js 22+ and npm.

```bash
npm ci
npm run dev
```

Verification and production SSG build (generates all 184 localized HTML routes, 4-locale `404.html`, `sitemap.xml`, `robots.txt`, and `llms.txt`):

```bash
npm run typecheck
npm run lint
node scripts/check-headers.mjs
npm test
npm run build
```

Optional: slice self-hosted Apache-2.0 `.onnx` enhancement weights (`LaMa` / `Depth Anything V2 Small`) into `<= 16 MiB` immutable chunks under `public/models/` (gitignored):

```bash
npm run models:split -- --input /path/to/model.onnx --id depth-anything-v2-small --version v1 --license Apache-2.0 --chunk-mb 16 --out-dir public/models
```

Additional engineering documentation:
- [Engineering docs index](./docs/README.md)
- [Local ONNX models deployment guide](./docs/local-onnx-models.md)
- [Cloudflare response headers & CSP guide](./docs/cloudflare-response-headers.md)
- [Development plan](./docs/development-plan.md)
- [Benchmark plan](./docs/benchmark-plan.md)
- [Release checklist](./docs/release-checklist.md)

## Architecture & Attribution / 技术栈与开源致谢

- **Stack**: React 19 + TypeScript 6 + Vite 8 + Tailwind CSS 4 + Geist (self-hosted, OFL-1.1) + Konva 10 + Zustand 5 + JSZip 3 + `onnxruntime-web` (lazy WASM/WebGPU) + `heic-to` (lazy WASM) + `@jsquash/webp` (lazy WASM) + Vitest 4 + Playwright.
- **License & Notices**: MIT License (see [`LICENSE`](./LICENSE) and [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md)).
- **Credit / 致谢**:
  - Moklu Studio is built on the MIT-licensed open-source project **[PixelDeck](https://github.com/Pr0xS/PixelDeck)**, retaining its original copyright and MIT license notice, combined with original Moklu quick image tools, extended local AI workspaces, vector device frames, and multilingual SSG/GEO architecture.
  - Studio 编辑器基于 MIT 协议的开源项目 **[PixelDeck](https://github.com/Pr0xS/PixelDeck)**，保留其原有版权与 MIT 许可声明，并由 Moklu 独立新增纯本地图片快速工具、独立扩展暗房/消除笔/拼豆工作台、23+ 矢量设备样机、本地隐私处理引擎与四语 SSG/GEO 架构。

Website: [https://moklu.app](https://moklu.app)
