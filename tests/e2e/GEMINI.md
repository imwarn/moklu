# e2e/
> L2 | Parent: ../GEMINI.md

## Member list
- `seo-and-tools.spec.mjs`: Playwright E2E suite verifying zero-splash Quick Workspace, core image tools, inline `AnnotateModal`, Studio handoff, 4-locale SEO metadata, 160 pre-rendered SSG HTML/sitemap/`llms.txt` artifacts, and JS-disabled / hard-reload zero-FOUC parity.
- `id-photo.spec.mjs`: Playwright E2E suite verifying 1024px 8-pill desktop header fit, real `onnxruntime-web/wasm` + `/models/modnet-fp16.onnx` portrait matting, `<=30KB` exam JPEG target cap, 4-color compare & Trio ZIP download, 6-inch 300 DPI JPEG/PNG/PDF print sheets (with 4R tight vs safe-margin toggle), localized preset tab routing, and 2-layer Studio handoff.
- `export.browser.spec.mjs`: Multi-browser Playwright E2E suite verifying pixel-accurate Konva Studio slide export.

[PROTOCOL]: Update this header on change, then check GEMINI.md
