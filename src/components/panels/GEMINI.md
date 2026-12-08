# panels/
> L2 | Parent: ../GEMINI.md

Floating-island Studio panels, unified bottom slide dock, and workflow dialogs orchestrating layer management, property inspection, multi-format export, previews, templates, projects, and in-app help.

## Member list
- `ApiKeysModal.tsx`: Standalone AI configuration modal (`ApiKeysModal`) wrapping `AiProviderSettings` inside `ModalShell`.
- `CanvasSizeModal.tsx`: Non-destructive artboard dimension editor (`CanvasSizeModal`) supporting format presets and proportional layout scaling.
- `ContentSyncModal.tsx`: Cross-family content synchronization dialog (`ContentSyncModal`) launched from `EditingContextBar` to propagate text/assets across format families.
- `CreateFormatLayoutModal.tsx`: Format-family layout fork dialog (`CreateFormatLayoutModal`) launched from `EditingContextBar` to scaffold derived canvas formats.
- `ExportModal.tsx`: Batch multi-format and multi-locale store-compliant export modal (`ExportModal`) supporting 24-bit opaque PNG / JPEG selection, `< 1 MB` (OPPO) / `< 2 MB` (Huawei/vivo) file-size caps, and ZIP/directory export coordinating offscreen stage captures.
- `HelpModal.tsx`: Interactive Moklu user guide modal (`HelpModal`) rendering grouped chapters from `help/loadHelpChapters` via `help/HelpMarkdown`.
- `LayersPanel.tsx`: Collapsible left floating-island Studio sidebar (`LayersPanel`) pairing a compact single-row borderless Insert icon rail with `[Layers | Assets]` segmented tabs and the `dnd-kit` sortable layer tree.
- `PreviewModal.tsx`: Full-strip slide preview modal (`PreviewModal`) comparing rendered thumbnails across canvas formats, project content locales, and live-synced 3-tone (`dark` / `gray` / `light`) store shelf backdrops.
- `ProjectsModal.tsx`: Local IndexedDB project manager (`ProjectsModal`) for switching, creating, renaming, importing, exporting `.moklu`/`.json` backups (updating `markProjectBackedUp`), and deleting projects with `Intl.RelativeTimeFormat` timestamps.
- `PropertiesPanel.tsx`: Selection-driven right floating-island Studio inspector (`PropertiesPanel`) sliding in when a layer is active with explicit close button, Layout/Style/Content segmented tabs, alignment bar, copy/paste style, and dispatching to `src/components/properties/*`.
- `QuickDesignModal.tsx`: Guided single-canvas mockup wizard (`QuickDesignModal`) launched from `Toolbar` with localized 6-category 23-device selector and live `QuickDesignPreview`.
- `QuickDesignPreview.tsx`: Lightweight live parametric SVG mockup preview (`QuickDesignPreview`, `QuickDesignPreviewProps` accepting `frameOptions?: DeviceFrameOptions`) supporting `'modal'` (default step header + disclaimer) and `'workspace'` (clean responsive stage) variants, shared by `QuickDesignModal` and Quick Workspace `MockupQuickTool`.
- `SettingsModal.tsx`: Global AI provider and per-project Brand Kit / Pano preferences dialog (`SettingsModal`) supporting `initialTab` deep-linking and embedding `AiProviderSettings` and `BrandColorList`.
- `SlideNavigator.tsx`: Unified 46px centered floating bottom dock (`SlideNavigator`) combining numbered slide pills, expandable `dnd-kit` thumbnail filmstrip drawer, slide layout/background popover, preview trigger, 3-tone canvas backdrop switcher, fit, and zoom controls.
- `TemplatesModal.tsx`: 4-locale template gallery (`TemplatesModal`) rendering static pre-rendered WebP thumbnail cards with graceful fallback, localized template metadata (`entry.i18n?.[locale]`), bilingual canonical+localized search, JSON/ZIP import/export, and selective appearance restyling.
- `help/`: In-app help Markdown renderer (`HelpMarkdown`), typography primitives (`HelpPrimitives`), and build-time chapter loader (`loadHelpChapters`).
- `layers/`: `LayersPanel` subcomponents (`AssetsSection`, `SortableLayerRow`, `LayerContextMenu`) and shared drag/icon contracts (`constants`).

[PROTOCOL]: Update this header on change, then check GEMINI.md
