# utils/
> L2 | Parent: ../GEMINI.md

Pure domain engines, canvas-format projection, localization, rich-text rendering, template instantiation, and PNG/ZIP export pipelines for Moklu Studio and Quick Workspace.

## Member list
- `alignLayers.ts`: Konva bounding-box delta alignment calculator (`getLayerBBox`, `getUnionBBox`, `computeAlignPatch`).
- `backgroundAccents.ts`: Pure background-accent opacity and render-color mutation helpers (`updateBackgroundAccentAt`, `getBackgroundAccentOpacity`, `getBackgroundAccentRenderColor`, `getNextBackgroundAccentIndex`).
- `backgroundAccents.test.ts`: Vitest suite verifying background-accent color/opacity clamping and insertion indexing.
- `brandColors.ts`: Brand color token parser and fill resolver (`isBrandToken`, `toBrandToken`, `parseBrandToken`, `resolveBrandColor`, `resolveFill`).
- `brandColors.test.ts`: Vitest suite verifying brand token syntax and fill resolution.
- `canvasFormatLayout.ts`: Locale-adjust delta composition (`applyLayoutDelta`, `applyLocaleAdjust`, `applyLocaleAdjustToGroup`, `resolveLayerLocaleAdjustBaseOnly`), combined view resolvers (`resolveGroupView`, `resolveProjectView`), and layer-tree format override/visibility/ownership helpers.
- `canvasFormatProjection.ts`: Geometric format projection engine (`rebasePhoneModelSwap` with optional `nextOrientation` + parametric `getPhoneSpec`, `getFormatScaleFactor`, `scaleLayerToCanvas`, `resolveLayerFormat` auto-projecting `foldable-inner` for `foldable` and `'landscape'` for landscape phone/tablet presets, `applyCanvasFormatToGroup`, `applyCanvasFormat`, `mapLayerToAuthoringSpace`).
- `canvasFormatRegistry.ts`: 18-preset built-in store format table (`CANVAS_FORMAT_PRESETS` including `android-phone-landscape`, `android-tablet-7`, `android-tablet-landscape`, `foldable`, `play-feature-graphic`), family/platform/delta constants (`FAMILY_SURFACE` mapping desktop -> `macbook-pro` and Wear OS Android -> frameless `screen-1-1`; `FORMAT_FORK_KEYS` including `deviceOrientation`), `FormatFamilyKey`, and pure metadata lookup helpers (`getCanvasFormat`, `getFormatLabel`, `getFormatPlatform`, `getFormatFamilyKey`, `getFormatCanvasDims`).
- `canvasFormatSelectors.ts`: Project/group format-family selectors, counterpart matching, fork-source selection, and active-format normalizers (`groupTargetsFormat`, `selectFamilyGroups`, `resolveCounterpartGroup`, `normalizeActiveFormats`, `getExportTargets`).
- `canvasFormats.ts`: Barrel facade re-exporting the complete `canvasFormatRegistry`, `canvasFormatSelectors`, `canvasFormatProjection`, and `canvasFormatLayout` API.
- `canvasFormats.test.ts`: Vitest suite covering format registry, family selectors, projection math, phone model swaps, and override lifecycle helpers.
- `canvasFormats.locale-adjust.test.ts`: Vitest suite verifying 3-tier `localeAdjust` delta composition and base/format scope separation.
- `canvasResize.ts`: Authoring canvas dimension presets, validation, and layer recenter/fit resizer (`CANVAS_PRESETS`, `validateCanvasDimensions`, `resizeCanvasLayers`).
- `canvasResize.test.ts`: Vitest suite verifying canvas dimension validation and center/fit layer resizing.
- `chunkRecovery.ts`: Deploy-rollover dynamic-import recovery guard and `vite:preloadError` + `unhandledrejection` listener (`isChunkLoadError`, `attemptChunkErrorRecovery`, `handleVitePreloadError`, `installChunkRecoveryListener`).
- `chunkRecovery.test.ts`: Vitest suite verifying chunk-error detection, leaf dynamic-import `attemptChunkErrorRecovery`, reload cooldown guards, and preload/`unhandledrejection` handling.
- `contentSync.ts`: Cross-family content synchronization planner (`CONTENT_SYNC_KEYS`, `planContentSync`) preserving layout, model, and fill independence.
- `contentSync.test.ts`: Vitest suite verifying cross-family layer pairing and content-only sync plans.
- `export.ts`: Konva stage rasterizer, store-compliant 24-bit opaque PNG/JPEG + `<1MB` (OPPO) / `<2MB` (Huawei/vivo) / custom numeric `maxBytes` binary-search encoder (`ExportImageFormat`, `ExportMaxBytesPreset`, `ExportEncodeOptions`, `EXPORT_MAX_BYTES`, `estimateDataUrlBytes`, `getExportFileExtension`, `encodeCompliantSlideDataUrl`), and extension-normalizing browser download helper (`exportSlide`, `exportAllSlides`, `exportWholeGroup`, `exportGroupImages`, `downloadDataUrl`).
- `export.test.ts`: Vitest suite verifying single-slide, split-pano, whole-pano, byte estimation, dynamic extension normalization, and compliant 24-bit PNG/JPEG encoding pipelines.
- `exportPlan.ts`: Deterministic multi-format/multi-locale export planner and path sanitizer (`safeExportSegment`, `buildExportFileTarget`, `buildExportPlan`).
- `exportPlan.test.ts`: Vitest suite verifying export batching, filename sanitization, and format/locale targeting.
- `exportZip.ts`: Offline CSP-safe ZIP builder and File System Access directory writer with dynamic `.png`/`.jpg` extension resolution (`decodeDataUrlToBytes`, `buildExportZipBlob`, `writeExportDirectoryFile`, `zipFileNameFor`).
- `exportZip.test.ts`: Vitest suite verifying ZIP archive creation, data-URL decoding, dynamic `.jpg`/`.png` filenames, and directory export writes.
- `files.ts`: Minimal browser `FileReader` helper converting a `File` to a data URL (`fileToDataUrl`).
- `fonts.ts`: Curated Google Fonts catalog (`FONT_LIST`, `WEB_SAFE_FONTS`) and dynamic/custom `FontFace` loader (`loadGoogleFonts`, `ensureFontReady`, `loadCustomFont`, `registerCustomFonts`).
- `gradients.ts`: Color alpha and linear/radial gradient converters bridging `FillValue` to Konva props, CSS strings, and HTML5 Canvas gradients (`fillToKonvaProps`, `fillToCss`, `createCanvasGradient`).
- `gradients.test.ts`: Vitest suite verifying color alpha parsing and Konva/CSS/Canvas gradient conversions.
- `importValidation.ts`: Bounded JSON parser and schema validator for imported projects and templates (`IMPORT_LIMITS`, `checkImportFileSize`, `parseBoundedImportJson`, `validateProjectImport`, `validateTemplateImport`).
- `importValidation.test.ts`: Vitest suite verifying import byte limits, nesting bounds, and schema validation errors.
- `konvaFill.ts`: Brand-token-aware fill adapter translating `FillValue` to Konva shape props (`layerFillToKonvaProps`).
- `konvaFill.test.ts`: Vitest suite verifying brand-token resolution and gradient fill adaptation for Konva nodes.
- `layerTree.ts`: Recursive `Layer` tree traversal and immutable update primitives (`forEachLayerTree`, `mapLayerTree`, `findLayerInTree`, `updateLayerInTree`).
- `layerTree.test.ts`: Vitest suite verifying pre-order traversal, nested group mapping, and immutable layer updates.
- `locale.ts`: Project localization resolver (`applyLocaleToGroup`), manifest extractor/importer (`buildLocaleManifest`, `applyLocaleManifest`), and language catalog (`LANGUAGES`, `detectLocaleFromFilename`).
- `locale.test.ts`: Vitest suite verifying locale content merging, completeness checks, manifest round-trips, and filename locale detection.
- `multiFormatExport.ts`: Multi-locale/multi-format batch capture orchestrator (`exportProjectImages`, `ProjectImageExportOptions` forwarding `imageFormat`, `maxBytesPreset`, and `opaqueBackground`, `ExportCancelledError`) coordinating store switching under capture lock.
- `multiFormatExport.test.ts`: Vitest suite verifying multi-format/locale batch export ordering, compliant encode-option forwarding, cancellation, and store restoration.
- `panoGeometry.ts`: Panoramic multi-slide width, gap-compensation, and slide offset geometry (`normalizePanoCompensationPx`, `getPanoGapPx`, `getPanoTotalWidth`, `getPanoSlideX`, `getEffectivePano`).
- `panoGeometry.test.ts`: Vitest suite verifying pano gap clamping, total width, and per-slide X offsets.
- `pngIntegrity.ts`: Fast PNG signature and IHDR dimension validator (`readPngDataUrlDimensions`, `assertPngExportDimensions`).
- `pngIntegrity.test.ts`: Vitest suite verifying PNG header signature and IHDR width/height validation.
- `previewKey.ts`: Fast FNV-1a cache key generator (`getGroupPreviewKey`) for slide thumbnail invalidation.
- `projectAssets.ts`: Project asset-key collector and portable JSON bundle serializer (`collectAssetKeys`, `buildProjectExportBundle`, `isProjectExportBundle`).
- `projectAssets.test.ts`: Vitest suite verifying recursive asset key collection and export bundle round-trips.
- `quickDesign.ts`: Quick Workspace mockup size/theme/device presets covering all 23 primary `PhoneModel` frames grouped across 6 `MockupCategory` buckets (including `'desktop'`), parametric `frameOptions`-aware placement calculator, and layer builder (`QUICK_SIZES`, `QUICK_THEMES`, `QUICK_MOCKUP_CATEGORIES`, `QUICK_MOCKUPS`, `getQuickMockupsByCategory`, `getQuickMockupPlacement`, `makeQuickLayers`).
- `quickDesign.test.ts`: Vitest suite verifying 23-device 6-category coverage, desktop/landscape placement math, and generated layer trees.
- `quickPreview.ts`: Lightweight parametric SVG mockup preview geometry and data-URL helper (`screenshotPreserveAspectRatio`, `getQuickPreviewGeometry` accepting `DeviceFrameOptions`, `makeSvgImageDataUrl`).
- `quickPreview.test.ts`: Vitest suite verifying SVG aspect-ratio fit modes, landscape transposition, and preview geometry alignment.
- `richText.ts`: Range-based rich-text mark model and `contentEditable` DOM serializer/selection bridge (`segmentMarks`, `normalizeMarks`, `applyMarkStyle`, `marksToHtml`, `parseEditorDom`).
- `richText.test.ts`: Vitest suite verifying mark normalization, style application, and DOM round-trips.
- `scopedEditingIndicator.ts`: Active locale/format edit-scope status resolver (`getScopedEditingIndicator`) for Studio editing badges.
- `screenshotAssets.ts`: Screenshot upload type/size validator and asset-key preparer (`MAX_SCREENSHOT_BYTES`, `validateScreenshotFile`, `prepareScreenshotUpload`).
- `screenshotAssets.test.ts`: Vitest suite verifying screenshot MIME type, size bounds, and upload preparation.
- `stageCapture.ts`: Exclusive Konva stage capture lock, overlay isolation, and image/font settle synchronizer (`acquireCaptureLock`, `withHiddenEditorOverlays`, `withIdentityTransform`, `waitForStageCaptureReady`).
- `stageCapture.test.ts`: Vitest suite verifying capture lock exclusion, image classification, and stage settle synchronization.
- `stageRegistry.ts`: Singleton Konva `Stage` registry (`registerStage`, `getStage`) bridging `StageCanvas` to non-canvas panels.
- `telemetry.ts`: Privacy-first client-side funnel telemetry utility (`DEFAULT_MOKLU_TELEMETRY_ENDPOINT`, `FunnelEventName`, `NotFoundTelemetryProps`, `buildNotFoundTelemetryProps`, `resolveAnalyticsEndpoint`, `trackFunnelEvent`, `getRecentFunnelEvents`, `clearFunnelEvents`) stripping PII/filename/URL keys, bucketing `not_found_view` paths safely, retaining a bounded 100-event ring buffer, and dispatching same-origin `/_telemetry` beacons on `moklu.app` (or custom `VITE_ANALYTICS_ENDPOINT`).
- `telemetry.test.ts`: Vitest suite verifying PII/filename/URL stripping, safe metadata retention, `not_found_view` path/hash bucketing, ring-buffer bounds, `moklu.app` same-origin endpoint resolution, and `sendBeacon` resilience.
- `templateAppearance.ts`: Selective style-only template applier (`DEFAULT_APPEARANCE_PARTS`, `applyTemplateAppearance`) transferring background, typography, and capability-aware parametric phone frame styling (`frameFinish`, `showCameraCutout`, `deviceOrientation`, `browserChrome`, `statusBar`, and primary/secondary donor pairing) while preserving slide content and layout.
- `templateAppearance.test.ts`: Vitest suite verifying selective background, typography, parametric frame finishes/orientations/browser chrome, and multi-device donor appearance transfers.
- `templateSlots.ts`: Slot-preserving template applier (`findScreenshotTarget`, `findSecondaryScreenshotTarget`, `applyTemplateToCanvas`) rebinding both `primary-screenshot` and `secondary-screenshot` assets onto scaled multi-device template layers.
- `templateSlots.test.ts`: Vitest suite verifying primary/secondary screenshot slot discovery and scaled multi-device template binding.
- `templates.ts`: Template serialization, inline-image stripping, ID regeneration, and instantiation engine (`projectToTemplate`, `applyTemplate`, `extractInlineScreenshots`, `isTemplate`).
- `templates.test.ts`: Vitest suite verifying template export/import, deterministic IDs, image extraction, and full on-disk validation of all 7 built-in templates in `public/templates/index.json`.
- `textRendering.ts`: Rich-text line wrapper and offscreen HTML5 Canvas span renderer (`layerToLines`, `wrapFragmentLines`, `renderSpansToCanvas`, `spansRenderKey`, `spansToMarks`).
- `textRendering.test.ts`: Vitest suite verifying line wrapping, render keys, and span-to-mark conversion.
- `thumbnailRender.ts`: Slide-navigator thumbnail capture geometry, expensive-effect stripping, and queue prioritization (`NAV_THUMB_CAPTURE_HEIGHT_PX`, `stripExpensiveEffects`, `getThumbnailStageGeometry`, `enqueueRequests`).
- `thumbnailRender.test.ts`: Vitest suite verifying effect stripping, thumbnail stage geometry, and request queueing.

[PROTOCOL]: Update this header on change, then check GEMINI.md
