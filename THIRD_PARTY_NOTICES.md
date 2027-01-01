# Third-Party Notices & Asset Provenance / 第三方许可声明与素材来源盘点

Moklu (`https://moklu.app`, `https://github.com/imwarn/moklu`) is distributed under the MIT License (see [`LICENSE`](./LICENSE)). This document records upstream attribution, runtime dependency licenses, and provenance for static and visual assets under `public/` and `src/assets/`.

---

## 1. Upstream Base Project: PixelDeck (MIT License)

Moklu Studio's multi-layer canvas editor is built on the MIT-licensed open-source project **PixelDeck** (`https://github.com/Pr0xS/PixelDeck`). Moklu retains PixelDeck's original copyright notice and MIT license text in full below and in [`LICENSE`](./LICENSE):

```text
MIT License

Copyright (c) 2025-2026 PixelDeck contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 2. Runtime Dependencies (`package.json` `dependencies`)

License metadata below is verified against each installed package's `package.json` and `LICENSE` file in `node_modules/`.

| Package | Version Spec | License | Upstream / Notes |
| --- | --- | --- | --- |
| `@fontsource-variable/geist` | `^5.3.0` | `OFL-1.1` | Geist variable sans font by The Geist Project Authors (`https://github.com/vercel/geist-font`), packaged via Fontsource (`https://github.com/fontsource/font-files`). Copyright 2024 The Geist Project Authors. |
| `@fontsource-variable/geist-mono` | `^5.3.0` | `OFL-1.1` | Geist Mono variable font by The Geist Project Authors (`https://github.com/vercel/geist-font`), packaged via Fontsource (`https://github.com/fontsource/font-files`). |
| `konva` | `^10.3.0` | `MIT` | HTML5 2D Canvas framework (`https://github.com/konvajs/konva`). |
| `react-konva` | `^19.2.4` | `MIT` | React bindings for Konva (`https://github.com/konvajs/react-konva`). |
| `use-image` | `^1.1.4` | `MIT` | React image loader hook (`https://github.com/konvajs/use-image`). |
| `@dnd-kit/core` | `^6.3.1` | `MIT` | Accessible drag-and-drop toolkit (`https://github.com/clauderic/dnd-kit`). |
| `@dnd-kit/sortable` | `^10.0.0` | `MIT` | Sortable preset for dnd-kit (`https://github.com/clauderic/dnd-kit`). |
| `@dnd-kit/utilities` | `^3.2.2` | `MIT` | Utility helpers for dnd-kit (`https://github.com/clauderic/dnd-kit`). |
| `jszip` | `^3.10.1` | `(MIT OR GPL-3.0-or-later)` | Client-side ZIP archive generator (`https://github.com/Stuk/jszip`); used by Moklu under the **MIT** license option. |
| `@jsquash/webp` | `^1.5.0` | `Apache-2.0` | Client-side libwebp WASM encoder (`https://github.com/jamsinclair/jSquash`), repackaged from Google Squoosh (`libwebp`, BSD-3-Clause). Dynamically loaded via `import('@jsquash/webp/encode')` with bundled local `.wasm` assets only when native Canvas WebP encoding is unavailable (e.g. iOS Safari / WebKit). |
| `heic-to` | `^1.6.7` | `LGPL-3.0` | Client-side HEIC/HEIF decoder (`https://github.com/hoppergee/heic-to`), bundling Emscripten-compiled `libheif` 1.23.7 (`https://github.com/strukturag/libheif`, LGPL-3.0) and `libde265` (LGPL-3.0). Dynamically loaded via `import('heic-to/csp')` (zero `eval`/`new Function`) only when native browser HEIC decoding is unavailable. |
| `onnxruntime-web` | `^1.31.1` | `MIT` | Client-side ONNX Runtime Web inference engine (`https://github.com/microsoft/onnxruntime`). Dynamically imported via `onnxruntime-web/wasm` and `onnxruntime-web/webgpu` with same-origin bundled `.wasm` assets only when user triggers portrait matting, LaMa inpainting, or AI depth estimation. |
| `react` | `^19.2.6` | `MIT` | UI runtime (`https://github.com/facebook/react`). |
| `react-dom` | `^19.2.6` | `MIT` | React DOM & SSR renderer (`https://github.com/facebook/react`). |
| `zustand` | `^5.0.14` | `MIT` | State management (`https://github.com/pmndrs/zustand`). |
| `zundo` | `^2.3.0` | `MIT` | Undo/redo middleware for Zustand (`https://github.com/charkour/zundo`). |
| `js-yaml` | `^4.3.1` | `MIT` | YAML parser/serializer (`https://github.com/nodeca/js-yaml`). |
| `nanoid` | `^5.1.16` | `MIT` | Compact ID generator (`https://github.com/ai/nanoid`). |
| `react-markdown` | `10.1.0` | `MIT` | Markdown renderer (`https://github.com/remarkjs/react-markdown`). |
| `rehype-raw` | `7.0.0` | `MIT` | Raw HTML rehype plugin (`https://github.com/rehypejs/rehype-raw`). |
| `remark-gfm` | `4.0.1` | `MIT` | GitHub Flavored Markdown plugin (`https://github.com/remarkjs/remark-gfm`). |
| `@playwright/test` | `^1.61.1` | `Apache-2.0` | Headless browser runner for CLI export & E2E tests (`https://github.com/microsoft/playwright`). |

---

## 3. Asset Provenance Inventory (`public/` and `src/assets/`)

All files currently tracked under `public/` and `src/assets/` were audited against git history and upstream `pixeldeck/main`.

### 3.1 `public/`

| Asset Path | Origin / Source | License / Status | Notes |
| --- | --- | --- | --- |
| `public/favicon.svg`, `public/logo.svg`, `public/logo-dark.svg`, `public/logo-light.svg`, `public/logo-mono.svg`, `public/apple-touch-icon.png`, `public/og-image.png` | Moklu contributors (original Nested Mockup Frame brand mark & OG card, commit `80d16ed`) | `MIT` (Moklu) | Original vector & raster brand assets created for Moklu. |
| `public/_headers` | Moklu contributors | `MIT` (Moklu) | Cloudflare Pages / Netlify HTTP security & CSP header configuration. |
| `public/theme-init.js`, `public/healthz.txt`, `public/healthz/index.html`, `public/fb6946466b9027e3bbb1506815e0f52e.txt` | Moklu contributors | `MIT` (Moklu) | Pre-paint FOUC theme guard, static healthcheck endpoints, and IndexNow verification key. |
| `public/models/modnet-fp16.onnx` | Upstream MODNet portrait matting weights (`ZHKKKe/MODNet`), converted to FP16 ONNX | `Apache-2.0` | Self-hosted same-origin portrait matting weights (~12.4 MB), loaded lazily only on ID Photo and Fuse-Bead AI cutout actions. |
| `public/templates/index.json`, `public/templates/deep-focus.template.json`, `public/templates/ledger-dark.template.json`, `public/templates/nutrition-coach.template.json`, `public/templates/wanderlight.template.json` | 布局数据，作者署名 PixelDeck（0 embedded bitmap images, `assets: {}`） | `MIT`（按 MIT 授权保留） | Pure vector/text JSON layout data (`Flowly`, `Ledgr`, `NutriCoach`, `Wander` placeholder copy); zero third-party photographs or copyrighted screenshots embedded. |
| `public/templates/saas-desktop-mobile.template.json`, `public/templates/harmony-multi-device.template.json`, `public/templates/google-play-launch.template.json`, `public/templates/thumbs/*.webp` | Moklu contributors (original multi-device layout JSONs + synthetic SVG-rendered 640x360 WebP preview cards via `scripts/render-template-thumbs.mjs`) | `MIT` (Moklu) | Pure vector/text multi-device template presets and deterministically rendered synthetic preview cards; zero third-party photographs embedded. |

### 3.2 `src/assets/`

| Asset Path | Origin / Source | License / Status | Notes |
| --- | --- | --- | --- |
| `src/assets/mockups/browser.ts`, `src/assets/mockups/browser.test.ts`, `src/assets/mockups/registry.ts`, `src/assets/mockups/frameTransform.ts`, `src/assets/mockups/mockups.test.ts` | Moklu contributors (original hollow browser window SVGs: Chrome, Safari, Minimal, plus orientation/cutout transforms and registry) | `MIT` (Moklu) | Original geometric SVG chrome generators and transforms. Browser names (Chrome, Safari) are trademarks of their respective owners, used solely to describe frame layout styles. |
| `src/assets/mockups/macbook-pro.ts`, `src/assets/mockups/macbook-air.ts`, `src/assets/mockups/pc-laptop.ts`, `src/assets/mockups/imac-24.ts`, `src/assets/mockups/studio-display.ts`, `src/assets/mockups/ipad-mini.ts`, `src/assets/mockups/galaxy-s-ultra.ts`, `src/assets/mockups/huawei-mate.ts`, `src/assets/mockups/cn-android-flagship.ts`, `src/assets/mockups/foldable-inner.ts`, `src/assets/mockups/apple-watch-ultra.ts` | Moklu contributors (original clean-room geometric vector SVG device bezel silhouettes) | `MIT` (Moklu) | Pure geometric vector SVG bezel silhouettes with zero vendor logos or photographic hardware renders. Brand/device names are trademarks of their respective owners, used solely to describe screen proportions. |
| `src/assets/mockups/iphone-16-pro.ts`, `src/assets/mockups/iphone-16-pro-plain.ts`, `src/assets/mockups/pixel-9.ts`, `src/assets/mockups/pixel-9-plain.ts`, `src/assets/mockups/apple-watch.ts`, `src/assets/mockups/wear-os.ts`, `src/assets/mockups/ipad.ts`, `src/assets/mockups/android-tablet.ts`, `src/assets/mockups/specs.ts` | Inherited from PixelDeck (`https://github.com/Pr0xS/PixelDeck`) | `MIT` (PixelDeck) | Pure vector SVG bezel silhouettes and geometry specs (`390x844`, `380x820`, etc.); zero photographic hardware renders or vendor trademarked logos. Device names (iPhone, iPad, Apple Watch, Pixel, Wear OS, Android) are trademarks of their respective owners. |
| `src/assets/GEMINI.md`, `src/assets/mockups/GEMINI.md` | Moklu contributors | `MIT` (Moklu) | GEB architecture documentation maps. |

---

## 4. Font Licensing Summary (SIL OFL 1.1)

Moklu self-hosts **Geist** and **Geist Mono** (`.woff2` variable fonts via `@fontsource-variable/geist` and `@fontsource-variable/geist-mono`) under the **SIL Open Font License, Version 1.1 (OFL-1.1)**. In compliance with OFL-1.1:
- The fonts are bundled and served strictly as part of the Moklu web application and are not sold standalone.
- Full OFL-1.1 license text is included in `node_modules/@fontsource-variable/geist/LICENSE` and `node_modules/@fontsource-variable/geist-mono/LICENSE`.

---

## 5. Dynamic LGPL-3.0 HEIC Decoder Provenance (`heic-to` / `libheif`)

Moklu supports local, zero-upload HEIC/HEIF decoding in browsers that lack native HEIC support (e.g., Chromium and Firefox) by dynamically importing the CSP-safe `heic-to/csp` chunk (`heic-to@^1.6.7`, **GNU Lesser General Public License v3.0**):

- **Upstream Repository**: `https://github.com/hoppergee/heic-to` (wrapping `libheif` v1.23.7 from `https://github.com/strukturag/libheif` and `libde265`, both LGPL-3.0).
- **Dynamic Separation**: `src/tools/heicDecoder.ts` attempts native browser decoding (`createImageBitmap` / `HTMLImageElement`) first and only loads `import('heic-to/csp')` as a separate lazy ESM chunk on demand. The main application bundle carries 0 KB of `heic-to` code.
- **CSP Compliance**: Moklu strictly uses the `heic-to/csp` entry point (compiled with `USE_UNSAFE_EVAL=0`, containing zero `eval` or `new Function` calls) alongside `'wasm-unsafe-eval'` in `public/_headers` while keeping `'unsafe-eval'` forbidden.
- **LGPL-3.0 Compliance**: Full LGPL-3.0 license text is distributed in `node_modules/heic-to/LICENSE`. Because Moklu is open-source (MIT) and dynamically imports `heic-to` as a replaceable npm package, users may freely inspect, modify, or relink `heic-to` / `libheif` via `package.json` and `npm run build`.

---

## 6. Dynamic Apache-2.0 WebP WASM Encoder Provenance (`@jsquash/webp` / `libwebp`)

Moklu supports local, zero-upload WebP encoding in browsers whose `HTMLCanvasElement.toBlob('image/webp')` falls back to uncompressed PNG (e.g. iOS Safari / WebKit) by dynamically importing `@jsquash/webp/encode` (`@jsquash/webp@^1.5.0`, **Apache License 2.0**, bundling `libwebp`, **BSD-3-Clause**):

- **Upstream Repository**: `https://github.com/jamsinclair/jSquash` (repackaged from Google Squoosh wrapping `https://github.com/webmproject/libwebp`).
- **Dynamic Separation**: `src/tools/canvasHelpers.ts` and `src/workspace/canvasUtils.ts` use native browser Canvas WebP encoding first and only call `src/tools/webpEncoder.ts` on fallback. Native-WebP browsers never download the lazy JS or `.wasm` chunks, and the main bundle carries 0 KB of `@jsquash/webp`.
- **CSP Compliance**: Local `.wasm` binaries (`webp_enc.wasm` and `webp_enc_simd.wasm`) are bundled as same-origin Vite assets under `dist/assets/` with zero `eval`, zero `new Function`, and zero external CDN fetches, running under `script-src 'self' 'wasm-unsafe-eval'` and `connect-src 'self'`.
- **License Text**: Full Apache-2.0 license text is distributed in `node_modules/@jsquash/webp/LICENSE`.

---

## 7. Lazy Browser-Local ONNX Runtime & Opt-In Vision Weights (`onnxruntime-web`, MIT / Apache-2.0)

Moklu executes client-side neural inference 100% locally inside the user's browser via lazy-loaded `onnxruntime-web` (`MIT` license, `node_modules/onnxruntime-web/LICENSE`) under `script-src 'self' 'wasm-unsafe-eval'` and `connect-src 'self'`:

- **Bundled Self-Hosted Portrait Matting Weights (`public/models/modnet-fp16.onnx`)**: MODNet portrait matting architecture and weights (`Apache-2.0`), loaded lazily only on ID Photo and Fuse-Bead AI Cutout actions.
- **Opt-In Chunked Local Enhancement Weights (`/models/*.manifest.json` + `.partNN.bin`)**:
  - `lama-inpaint-fp16` (LaMa 512x512 high-resolution inpainting weights, `Apache-2.0`, upstream `advimman/lama`, `Carve/LaMa-ONNX`, `ipsilondev/lama-onnx`; executes via `WebGPU -> SIMD WASM` automatic fallback).
  - `depth-anything-v2-small` (Depth Anything V2 Small ViT-S Q8 monocular relative depth weights, `Apache-2.0`, upstream `DepthAnything/Depth-Anything-V2`, `onnx-community/depth-anything-v2-small`; executes via SIMD WASM reusing MODNet's WASM runtime).
  - Both >15 MiB models enforce strict `userInitiated: true` consent gating via `src/tools/localModelManager.ts` (zero silent background downloads on page load) and fall back cleanly to 0 MB mathematical engines when uncached or undeployed. See [`docs/local-onnx-models.md`](./docs/local-onnx-models.md) for deployment and SHA-256 manifest verification details.
