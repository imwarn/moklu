# pages/
> L2 | Parent: ../GEMINI.md

## Member list
- `ToolLandingPage.tsx`: Zero-splash SEO landing page wiring `SiteHeader` (with responsive `More` dropdown), `ToolsDirectoryContent` on `/tools/`, isolated `ExtendedToolShell` on extended tool routes (e.g. `/perler-bead-pattern-generator/`), `NotFoundContent` on fallback 404 routes (emitting privacy-safe `not_found_view` telemetry instead of `tool_view`), `InfoPageContent` on `/about`/`/privacy`/`/terms`, `QuickWorkspace` (imported directly from `@/workspace/QuickWorkspace`) with lazy `createToolsWorkspaceEngines()`, a compact Hub & Spoke quick-links pill strip (`getHubQuickLinks`) directly beneath `QuickWorkspace` on cluster routes, `SeoLandingSections`, `SiteFooter`, lazy-loaded `PricingModal`, and on-demand dynamic `stageImagesIntoStudio()` handoff.
- `StudioPage.tsx`: Lazy-loaded canvas-first floating-island Konva multi-layer editor with dual light/dark theme sync, GPU-composited enter/exit transitions (`aria-hidden`/`inert`, `prefers-reduced-motion` compliant) on the collapsible left Layers/Assets island, selection-driven right Properties inspector, and mobile drawer backdrop, unified bottom SlideNavigator dock, on-demand EditingContext pill, ExportModal/PreviewModal, keyboard shortcuts, localization mode with Suspense skeleton, and `← Tools` home link.
- `studioShortcuts.ts`: Pure keyboard shortcut command resolver and locked/background layer mutability guards consumed by `StudioPage.tsx`.
- `studioShortcuts.test.ts`: Vitest unit tests covering case-insensitive shortcuts, view gating, mobile drawer Escape handling, and locked/background layer protection.
- `LocalizationView.tsx`: Embedded multi-locale copy translation and preview workspace inside Studio subscribing reactively to `useAssetStore.assets`, forwarding `ThumbnailMap` slide previews, and supporting both BYOK API and Zero-Key Web AI copy/paste bulk translation.
- `ExportApp.tsx`: Headless Playwright CLI export renderer triggered when `window.__EXPORT_CONFIG__` is present, running `encodeCompliantSlideDataUrl` for store-compliant PNG/JPEG/byte-cap/opaque output and reporting actual dimensions, MIME type, and file extension via `window.__EXPORT_RESULTS__`.
- `localization/`: Helper modules, Zero-Key dual-track translation modal/parser, and unit tests supporting `LocalizationView.tsx`.

[PROTOCOL]: Update this header on change, then check GEMINI.md
