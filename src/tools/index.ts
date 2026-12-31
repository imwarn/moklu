/**
 * [INPUT]: depends on ./types, ./canvasHelpers, ./pdfHelper, ./stitchOverlap, ./heicDecoder, ./webpEncoder, ./pngEncoder, ./resample, ./exifReader, ./mergeEngine, ./splitEngine, ./compressEngine, ./transformEngine, ./idCardEngine, ./annotateEngine, ./idPhotoSpecs, ./portraitMatting, ./idPhotoBoundaryRefine, and ./idPhotoEngine
 * [OUTPUT]: re-exports all client-side image processing engines, pure-TS lossless/lossy PNG encoder & metadata stripper, separable Lanczos-3 resampler & margin detector, ID photo & portrait matting engine, vector annotation engine, HEIC decoder, lazy WASM WebP encoder, EXIF inspector, overlap detector & seam override resolver, single-/multi-page PDF builders, helpers, constants, and TypeScript interfaces
 * [POS]: sole public barrel entry point of src/tools; imported by workspace tools and integration adapters
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

export type {
  AspectPreset,
  BackgroundFill,
  CanvasContextLike,
  CanvasFactory,
  CanvasGradientLike,
  CanvasLike,
  CarouselAspect,
  ClampedDimensions,
  CompressBatchResult,
  CompressOptions,
  CompressResultItem,
  Dimensions,
  EngineRuntimeOptions,
  ExtractPortraitMatteOptions,
  GradientStop,
  GridCellAspect,
  IdCardDpi,
  IdCardSheetLayout,
  IdCardSheetOptions,
  IdCardSheetResult,
  IdCardSlotLayout,
  IdCardWatermarkMode,
  IdCardWatermarkOptions,
  IdCardWatermarkPlacement,
  IdPhotoBackgroundPreset,
  IdPhotoMattingMode,
  IdPhotoOutputFormat,
  IdPhotoPrintSheetFormat,
  IdPhotoPrintSheetLayout,
  IdPhotoPrintSheetOptions,
  IdPhotoPrintSheetResult,
  IdPhotoRenderResult,
  IdPhotoSheetFormat,
  IdPhotoSheetLayoutMode,
  IdPhotoSheetPaper,
  IdPhotoSpecPreset,
  ImageDataLike,
  ImageDrawable,
  ImageFormat,
  ImageInputSource,
  LinearGradientFill,
  LoadedImageItem,
  LocalBackgroundGrid,
  MergeAlign,
  MergeLayout,
  MergeLayoutItem,
  MergeMode,
  MergeNormalizeMode,
  MergeOptions,
  MergeOutputFormat,
  MergePdfMargin,
  MergePdfMode,
  MergePdfOrientation,
  MergePdfPageSize,
  MergePlacement,
  MergeResult,
  MergeRotation,
  MergeSeamInfo,
  NormalizedCropRect,
  ObjectFitMode,
  PairOverlapMatch,
  PortraitFramingHints,
  PortraitMatteData,
  Rect,
  RefineAndCompositeIdPhotoOptions,
  RgbaRaster,
  RowProfile,
  SplitMode,
  SplitOptions,
  SplitResult,
  SplitSlice,
  SplitSlicePlan,
  TransformBatchResult,
  TransformCropOptions,
  TransformGeometry,
  TransformMode,
  TransformOptions,
  TransformPadOptions,
  TransformResizeOptions,
  TransformResultItem,
  VerticalItemTrim,
  VerticalOverlapOptions,
  VerticalOverlapPlan,
  ZipFileEntry,
} from './types'

export {
  MAX_CANVAS_DIMENSION,
  MAX_CANVAS_PIXELS,
  canEncodeCanvasFormat,
  canvasToBlob,
  clampCanvasDimensions,
  clampNumber,
  clampQuality,
  clipRoundedRect,
  computeObjectFitRects,
  createCanvas,
  dataUrlToBlob,
  disposeImageItems,
  extensionForFormat,
  fillBackground,
  formatBytes,
  get2dContext,
  loadImageItem,
  loadImageItems,
  packBlobsToZip,
  replaceFileExtension,
  resetCanvasFormatProbeCache,
  resolveEncodedImageFormat,
  sanitizeFilenameStem,
  traceRoundedRectPath,
} from './canvasHelpers'

export {
  decodeHeicToBlob,
  isHeicFile,
  type DecodeHeicOptions,
  type DecodeHeicOutputType,
  type DecodeHeicStage,
  type HeicNativeDecoder,
  type HeicWasmDecoder,
} from './heicDecoder'

export {
  encodeWebpWithWasm,
  resetWebpWasmEncoderCache,
  setWebpWasmEncoderOverride,
  type EncodeWebpWasmOptions,
  type WebpWasmEncoder,
} from './webpEncoder'

export {
  parseExifFromBuffer,
  readExifSummary,
  type ExifGpsCoordinates,
  type ExifSummary,
} from './exifReader'

export { computeMergeLayout, mergeImages } from './mergeEngine'

export {
  DEFAULT_ANALYSIS_WIDTH,
  applySeamOverlapOverrides,
  computeRowProfile,
  detectPairOverlap,
  detectVerticalStitchOverlaps,
  extractNormalizedRaster,
} from './stitchOverlap'

export {
  A4_HEIGHT_PT,
  A4_WIDTH_PT,
  NORMAL_MARGIN_PT,
  buildMultiPagePdfBytes,
  buildSinglePagePdfBytes,
  createMultiPagePdfFromJpegs,
  createSinglePagePdfFromJpeg,
  type MultiPagePdfOptions,
  type MultiPagePdfPageInput,
  type PdfPageOptions,
} from './pdfHelper'

export {
  CAROUSEL_PRESET_SIZES,
  computeCarouselSlices,
  computeGridSlices,
  computeSplitPlan,
  splitImage,
} from './splitEngine'

export {
  compressImage,
  compressImages,
  computeCompressedDimensions,
} from './compressEngine'

export {
  encodeOptimizedPng,
  qualityToPngColorCount,
  stripPngMetadataChunks,
  type PngEncodeMode,
  type PngEncodeOptions,
  type PngEncodeResult,
  type StripPngMetadataResult,
} from './pngEncoder'

export {
  detectTrimMarginRect,
  drawHighQualityResized,
  lanczos3DownscaleImageData,
  lanczos3Kernel,
  type HighQualityResizeOptions,
  type TrimMarginAnalysis,
  type TrimMarginOptions,
} from './resample'

export {
  ASPECT_RATIOS,
  computeCropGeometry,
  computePadGeometry,
  computeResizeGeometry,
  computeTransformGeometry,
  transformImage,
  transformImages,
} from './transformEngine'

export {
  A4_DIMENSIONS,
  ID1_CARD_DIMENSIONS,
  composeIdCardSheet,
  computeIdCardSheetLayout,
} from './idCardEngine'

export {
  ANNOTATION_PRESET_COLORS,
  DEFAULT_ANNOTATION_COLOR,
  DEFAULT_ANNOTATION_FONT_SIZE,
  DEFAULT_ANNOTATION_STROKE_WIDTH,
  buildSmoothSvgPath,
  canRedoAnnotation,
  canUndoAnnotation,
  computeResizedBounds,
  createAnnotationHistory,
  getAnnotationBounds,
  hitTestAnnotationLayers,
  moveAnnotationLayer,
  pushAnnotationHistory,
  redoAnnotationHistory,
  renderAnnotatedImageToBlob,
  renderAnnotationsToCanvas,
  resizeAnnotationLayer,
  simplifyBrushPoints,
  undoAnnotationHistory,
  type AnnotationBounds,
  type AnnotationCanvasContext,
  type AnnotationHistoryState,
  type AnnotationLayer,
  type AnnotationPoint,
  type AnnotationResizeHandle,
  type AnnotationToolMode,
  type ArrowAnnotationLayer,
  type BaseAnnotationLayer,
  type BrushAnnotationLayer,
  type RectAnnotationLayer,
  type RenderAnnotatedImageOptions,
  type RenderAnnotatedImageResult,
  type TextAnnotationLayer,
} from './annotateEngine'

export {
  ID_PHOTO_BACKGROUNDS,
  ID_PHOTO_SPECS,
  findIdPhotoSpec,
  getOrderedIdPhotoSpecs,
  mmToPixels,
} from './idPhotoSpecs'

export {
  adaptiveGuidedFilterAlpha,
  buildLocalBackgroundGrid,
  computePureBackdropAlpha,
  decontaminatePixelRgb,
  detectPortraitFramingFromAlpha,
  estimateOuterBackgroundRgb,
  extractPortraitMatte,
  guidedFilterAlpha,
  resetPortraitMattingCache,
  sampleLocalBackgroundRgb,
  setPortraitMattingOverride,
  type PortraitMattingInferenceFn,
} from './portraitMatting'

export {
  refineCroppedBoundaryMatte,
  type BoundaryRefineOptions,
} from './idPhotoBoundaryRefine'

export {
  composeIdPhotoPrintSheet,
  composeIdPhotoTrioZip,
  computeIdPhotoCropSourceRect,
  computeIdPhotoSheetLayout,
  renderIdPhoto,
} from './idPhotoEngine'
