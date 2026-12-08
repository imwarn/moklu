# localization/
> L2 | Parent: ../GEMINI.md

## Member list

- `types.ts`: shared TypeScript contracts (`LocalizableRow`, `UploadTarget`, `CellStatus`, `CellKey`) and `cellKey` builder
- `helpers.ts`: pure utilities for slide background preview, row collection, override completeness, safe renderable image resolution (`isRenderableImageSrc`, `resolveLocalizationImage`), locale asset keys, generated-prefix-stripping file label formatting, and platform badges
- `helpers.test.ts`: Vitest unit suite for `buildLocaleAssetKey`, `getFileLabel`, `isRenderableImageSrc`, and `resolveLocalizationImage`
- `keylessTranslate.ts`: pure Zero-Key Web AI prompt builder (`serializeMarkedText`) and JSON/fenced-block response parser (`parseMarkedText` with `stripMarkTags` fallback)
- `KeylessTranslateModal.tsx`: dual-track bulk translation modal pairing BYOK API mode with Zero-Key copy/paste web AI mode committing via one undoable `setLocaleContentBatch`
- `keylessTranslate.test.tsx`: Vitest suite verifying `<mN>` tag serialization, raw/fenced JSON parsing, malformed-tag fallback, `BulkTranslateBar` dual-track buttons, `KeylessTranslateModal` rendering, and `setLocaleContentBatch` commit
- `LocaleBar.tsx`: project language switcher bar harmonized with Studio's Neutral Zinc + Signal Orange palette, default-language picker trigger, preview button, and editor return action localized via `useStudioLocale`
- `LanguagePopover.tsx`: portal-anchored searchable language combobox supporting custom BCP-47 codes localized via `useStudioLocale`
- `BulkTranslateBar.tsx`: bulk AI translation control bar with overwrite toggle, non-disabled dual-track trigger, explicit Zero-Key copy/paste button, progress/stop actions, and API-key CTA localized via `useStudioLocale`
- `ModeSelector.tsx`: per-layer localization mode (`auto`/`manual`/`skip`) compact segmented pill control localized via `useStudioLocale`
- `SlideGroupSection.tsx`: collapsible slide group localization matrix with slide index badge, aspect-matched slide preview thumbnail, geometric `LayerTypeIcon` badges, and aligned row spacing localized via `useStudioLocale`
- `TextOverrideCell.tsx`: text layer translation cell with rich-text editor, AI translate/retry states, and formatting drift alerts localized via `useStudioLocale`
- `ImageOverrideCell.tsx`: phone/image layer screenshot override cell with safe asset resolution, 64×64 checkerboard thumbnail well, click-to-preview Lightbox, non-broken missing-asset fallback, and upload/clear actions localized via `useStudioLocale`
- `imageOverrideCell.test.tsx`: Vitest regression suite covering `ImageOverrideCell` loaded/fallback/missing/empty/skipped states, `SlideGroupSection` thumbnail/icon polish, and reactive `useAssetStore` hydration in `LocalizationView`
- `PromoteLocaleDialog.tsx`: confirmation modal reviewing coverage and affected layers before promoting a language to default, localized via `useStudioLocale`

[PROTOCOL]: Update this header on change, then check GEMINI.md
