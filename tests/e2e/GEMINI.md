# e2e/
> L2 | Parent: ../GEMINI.md

## Member list
- `seo-and-tools.spec.mjs`: Playwright E2E suite verifying zero-splash Quick Workspace, core image tools, inline `AnnotateModal`, Studio handoff, 4-locale SEO metadata, 184 pre-rendered SSG HTML/sitemap/`llms.txt` artifacts, and JS-disabled / hard-reload zero-FOUC parity.
- `id-photo.spec.mjs`: Playwright E2E suite verifying 1024px desktop header fit, real `onnxruntime-web/wasm` + `/models/modnet-fp16.onnx` portrait matting, `<=30KB` exam JPEG target cap, 4-color compare & Trio ZIP download, 6-inch 300 DPI JPEG/PNG/PDF print sheets (with 4R tight vs safe-margin toggle), localized preset tab routing, and 2-layer Studio handoff.
- `tools-directory-bead.spec.mjs`: Playwright E2E suite verifying 1024px & 1280px zero-overflow header across EN/ZH/JA/KO with accessible `More` dropdown navigation, `/tools/` real-time search & category filters with empty-state clear recovery (`40` directory items incl. Magic Eraser, Film & Bokeh Darkroom, and Fuse-Bead Generator), and `/perler-bead-pattern-generator/` demo render, brand switching (Perler <-> MARD 221), Preview/Blueprint view tabs, pixel brush edit + Undo, BOM out-of-stock exclusion/restore, and Blueprint PNG / multi-page A4 PDF / BOM CSV downloads.
- `export.browser.spec.mjs`: Multi-browser Playwright E2E suite verifying pixel-accurate Konva Studio slide export.

[PROTOCOL]: Update this header on change, then check GEMINI.md
