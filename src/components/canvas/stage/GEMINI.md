# stage/
> L2 | Parent: ../GEMINI.md

Decomposed viewport, geometry, selection, drag-and-drop, multi-drag, and overlay modules orchestrated by `StageCanvas`.

## Member list
- `backdropPresets.ts`: Non-destructive 3-tone canvas & preview-filmstrip surround presets plus cross-component reactive `localStorage` store auto-synced to `useThemeStore` (`CanvasBackdropTone`, `CanvasBackdropPreset`, `STUDIO_BACKDROP_STORAGE_KEY`, `CANVAS_BACKDROP_PRESETS`, `loadStoredCanvasBackdropOverride`, `loadStoredCanvasBackdrop`, `persistCanvasBackdrop`, `clearStoredCanvasBackdrop`, `subscribeCanvasBackdrop`, `useCanvasBackdrop`).
- `canvasInteraction.test.ts`: Vitest suite verifying multi-drag resolution, viewport transitions, fit calculations, and Space-pan target guards.
- `multiDrag.ts`: Pure multi-selection drag coordinate resolver (`MultiDragStartEntry`, `resolveMultiDragStartPositions`) computing start positions against view-resolved layers.
- `StageLayerItem.tsx`: Memoized per-layer store bridge (`StageLayerItem`) binding selection, drag/transform, group-edit, and background-accent mutations to `LayerNode`.
- `StageOverlays.tsx`: Viewport overlay chrome (`BackdropSwitcher`, `CanvasShadow`, `SeamGuides`, `StageChrome`) rendering panoramic slide seams, asset drop highlights, optional group-edit bar, and toggleable (`showControls`) zoom/Fit + 3-tone `BackdropSwitcher` reused by `SlideNavigator` and `PreviewModal`.
- `useAssetDropTarget.ts`: Stage drag-and-drop hook (`useAssetDropTarget`, `AssetDropHighlight`) resolving dropped library assets or image files into phone/image replacements or new image layers.
- `useRubberBandSelection.ts`: Marquee drag-selection hook (`useRubberBandSelection`) selecting non-background layers fully contained within the dragged box.
- `useSelectionTransformers.ts`: Konva transformer sync hook (`useSelectionTransformers`) attaching primary selection, background-accent, and group-edit outline transformers while detaching during text edits.
- `useStageGeometry.ts`: Panoramic stage sizing helper (`useStageGeometry`) computing compensation, gap width, total logical canvas dimensions, and zoom-scaled display dimensions.
- `useStageViewport.ts`: Viewport pan/zoom/fit/resize controller (`useStageViewport`, `ViewportSnapshot`, `ViewportState`, `ViewportInsets`, `ViewportTransitionInput`, `computeFitViewport`, `computeViewportTransition`, `shouldIgnoreSpacePanTarget`) supporting safe chrome insets.

[PROTOCOL]: Update this header on change, then check GEMINI.md
