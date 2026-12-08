# toolbar/
> L2 | Parent: ../GEMINI.md

Top Studio application bar hosting project identity, Quick Design, Canvas Size, history undo/redo, `.moklu` local backup reminder, screenshot replacement, brand kit, localization toggle, export, and language switching.

## Member list
- `BrandKitButton.tsx`: Toolbar popover trigger (`BrandKitButton`) exposing project brand color swatches and rendering `BrandColorList` in a viewport-clamped `document.body` portal dialog.
- `Logo.tsx`: Pure inline-SVG Moklu Studio emblem and responsive wordmark (`Logo`) used in `Toolbar` and `AppLoadingScreen`.
- `projectBackupStorage.ts`: Pure `localStorage` (`moklu-backup-state`) edit-count tracker, threshold predicate (`>= 15` edits or `>= 3` slide groups), and `.moklu` portable bundle export helper.
- `ProjectBackupBadge.tsx`: Non-intrusive local-only storage reminder pill (`ProjectBackupBadge`) subscribing to project edits and triggering one-click `.moklu` portable bundle exports.
- `ProjectBackupBadge.test.tsx`: Vitest suite verifying backup threshold logic, `localStorage` persistence, `.moklu` bundle generation, and localized SSR rendering.
- `ReplaceScreenshotButton.tsx`: One-click screenshot replacement button (`ReplaceScreenshotButton`) consuming `useReplaceScreenshot` or externally shared state.
- `useReplaceScreenshot.ts`: Shared screenshot-replacement state hook (`useReplaceScreenshot`, `ReplaceScreenshotState`) resolving the active phone/image target and updating `useAssetStore` and `useEditorStore`.
- `Toolbar.tsx`: Floating-island Studio top bar (`Toolbar`) orchestrating project controls, Quick Design, Canvas Size, undo/redo, `ProjectBackupBadge`, light/dark theme toggle synced with canvas backdrop, quick PNG + primary Export CTA, Studio UI language switcher, always-available `ToolbarMoreMenu`, lazy `HelpModal` behind `ChunkErrorBoundary`, and landing-page return link.
- `ToolbarMoreMenu.tsx`: Keyboard-accessible portal overflow menu (`ToolbarMoreMenu`, `ToolbarMoreMenuProps`) consolidating secondary Studio actions (`Projects`, `Templates`, `Brand Kit`, `Replace Screenshot`, `Canvas format` bar toggle via `showFormatsBar`/`onToggleFormatsBar`, `Settings`, `Help`, `GitHub`, plus mobile `Canvas Size`/history/localization) at all viewport widths.
- `Toolbar.test.tsx`: Vitest suite verifying `Toolbar` store subscription, SVG icon accessibility, absence of `overflow-x-auto` clipping, `More` menu trigger and `ToolbarMoreMenu` items (including `Canvas format` toggle), `BrandKitButton` dialog rendering, and Emoji-free Insert/Toolbar icons.

[PROTOCOL]: Update this header on change, then check GEMINI.md
