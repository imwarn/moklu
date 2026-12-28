# src/workspace/extended/ — Extended Tools Interactive Workspaces

Standalone, code-split creative & utility tool UIs mounted by `ExtendedToolShell` outside the 8-tab Tier-1 `QuickWorkspace` bar. Every extended tool is 100% browser-local, zero-watermark, SSR-safe, WCAG-compliant, and theme-tokenized via `src/workspace/themeTokens.ts`.

## File Inventory

| File | Responsibility |
| --- | --- |
| `BeadPatternTool.tsx` | Main 3-column desktop / collapsible mobile Fuse-Bead Pattern Generator (`BeadPatternToolProps`, `BeadPatternTool`). Wires HEIC decode (`@/tools/heicDecoder`), drag-and-drop & clipboard paste, programmatic Moklu fox mascot demo, 4 bead brand palettes (`MARD 221`, `Perler`, `Hama`, `Artkal`), dual local background removal (zero-byte border flood-fill + lazy dynamic `import('@/tools/portraitMatting')` MODNet FP16 with per-image cache), undo/redo pixel editing, PNG/A4-PDF/CSV/Per-Board-Print exports, IndexedDB draft auto-save, privacy-safe funnel telemetry, and Moklu Studio handoff (`onOpenInStudio`). |
| `BeadPatternCanvas.tsx` | Center interactive viewport (`BeadPatternCanvas`, `BeadViewMode`, `BeadEditTool`, `BeadCellCoord`). Segmented Original / 3D Bead Preview / Color-Code Blueprint tabs, multi-board (`Full Pattern` vs `A/B/C...`) selector, pixel touch-up toolbar (`Inspect / Pan`, `Brush`, `Eraser`, `Eyedropper`, `Undo`, `Redo`, brush color picker), wheel & two-finger pinch zoom, Space/middle-click/inspect drag pan, 4-sided 5-unit coordinate rulers, 3D-to-Blueprint peg zoom-jump, arrow-key cell stepping, and live coordinate readout. |
| `BeadPatternBomSidebar.tsx` | Right material list sidebar (`BeadPatternBomSidebar`). Live summary stats (`Boards`, `Colors`, `Beads`, `Empty`), native `<progress>` prep checklist, one-click `Merge rare (<=2)` stray-color reducer, hover-to-spotlight + click-to-lock color highlight, `Excluded (N)` chips bar with 1-click restore & Restore all, and native `<dialog>` Swap / Merge color modal. |
| `beadPatternDraft.ts` | SSR-safe, quota-safe IndexedDB draft storage (`moklu-bead-pattern-drafts`) for user source image, settings, excluded codes, and manual pixel-edit grids, plus `localStorage` per-scope (`all` / board index) BOM prep checklist helpers. |
| `locales/beadPattern/index.ts` | Lazy-loaded 4-locale UI dictionary registry (`en`, `zh`, `ja`, `ko`) with automatic eager preload in SSR/Node/Vitest and dynamic code-splitting on client. |
| `locales/beadPattern/{en,zh,ja,ko}.ts` | Per-locale UI copy and `BeadBlueprintLabels` builders for English, Simplified Chinese, Japanese, and Korean. |
| `BeadPatternTool.test.tsx` | Vitest suite covering 4-locale light/dark SSR rendering, locale brand defaults, lazy MODNet import isolation, em/en-dash hygiene, BOM/Canvas component contracts, and IndexedDB + localStorage persistence. |

[PROTOCOL]: Update this header on change, then check GEMINI.md
