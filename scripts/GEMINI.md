# scripts/
> L2 | Parent: ../GEMINI.md

## Member list
- `prerender-seo.mjs`: Post-build Node ESM SSG runner compiling `src/seo/ssrEntry.ts` via Vite SSR into a temporary directory, materializing all 184 localized `dist/<route>/index.html` files (46 slugs x 4 locales, mapping `EXTENDED_ROUTE_SLUGS` to `locales/extended/<locale>.ts`, `STORE_MOCKUP_ROUTE_SLUGS` to `*StoreMockupRoutes.ts`, and `LONG_TAIL_ROUTE_SLUGS` to `*LongTailRoutes.ts` for git `lastmod`) with real React-rendered markup, `dist/404.html` + `dist/{zh,ja,ko}/404.html`, `dist/sitemap.xml`, `dist/robots.txt`, and `dist/llms.txt`, then removing the temp SSR bundle.
- `check-headers.mjs`: Mechanical verifier asserting `public/_headers` CSP directives (including `'wasm-unsafe-eval'` for lazy HEIC/ONNX WASM execution, minimal Cloudflare Web Analytics origins, and no `unsafe-inline`/`unsafe-eval` scripts), `Cross-Origin-Opener-Policy`, `/models/*` immutable model caching, bfcache-safe HTML `Cache-Control` + `CDN-Cache-Control`, short-TTL static/crawler caching, and lightweight `public/healthz*` no-store contracts match runtime requirements.
- `verify-release.mjs`: Post-build release smoke gate checking `dist/index.html` and non-empty JS/CSS build artifacts.
- `serve-headers.mjs`: Local static server applying `public/_headers` rules with content-negotiated 4-locale HTTP `404` HTML fallback (`dist/{,zh/,ja/,ko/}404.html` -> `dist/404.html` -> `dist/index.html` with `Cache-Control: no-store`, `Vary`, and `X-Robots-Tag: noindex, follow` on unknown document routes or `noindex, nofollow` on browser navigations to missing static assets), `404 text/plain` for missing static subresources/`curl`, and `.txt`/`.onnx`/`.bin` MIME support for CI CSP and healthcheck testing.
- `check-deployment.mjs`: Deployment verification helper for live hosted builds.
- `license-inventory.mjs`: Dependency license inventory generator.
- `sync-cf-headers.mjs`: Zero-drift Cloudflare API deployer syncing `public/_headers` `/*` security, COOP, and CSP headers to `moklu.app`'s `http_response_headers_transform` phase ruleset.
- `query-funnel.mjs`: Zero-secret Cloudflare D1 SQL reporter querying `moklu-funnel` (`funnel_daily`) conversion funnel, top localized slugs, rejected file extensions, and `not_found_view` 404 routes via local Wrangler CLI.
- `push-indexnow.mjs`: Post-deploy IndexNow notifier submitting all 184 canonical URLs from `dist/sitemap.xml` authenticated by `public/fb6946466b9027e3bbb1506815e0f52e.txt`.
- `verify-deploy.sh`: End-to-end staged deployment verification shell script checking `/` + lazy `StudioPage-*.js` (`toolbar-right`, `SettingsModal-*.js` git SHA) + `IdPhotoQuickTool-*.js` build identity, CSP/security headers, module JS/WASM MIME types, `/models/modnet-fp16.onnx` immutable edge cache, and `/studio/` Playwright UI probes.
- `render-template-thumbs.mjs`: Repeatable headless Playwright Chromium thumbnail generator serving `dist/` via `cli/export.mjs`, injecting synthetic SVG mock screens into every built-in template from `public/templates/index.json`, rendering up to the first 3 slides via `ExportApp`, and compositing `640×360` WebP cards into `public/templates/thumbs/<slug>.webp`.
- `split-onnx-model.mjs`: Zero-dependency Node ESM asset splitter (`npm run models:split`) slicing `>25 MiB` `.onnx` models into Cloudflare-Pages-safe `<=16 MiB` immutable `.partNN.bin` chunks + SHA-256 `.manifest.json` under `public/models/`, paired with `--verify` integrity auditing.
- `split-onnx-model.test.mjs`: Vitest unit tests verifying `<=24 MiB` chunk ceiling enforcement, path-traversal/same-origin CSP guards, disk splitting, and SHA-256 reassembly verification.

[PROTOCOL]: Update this header on change, then check GEMINI.md
