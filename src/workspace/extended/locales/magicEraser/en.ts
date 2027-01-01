/**
 * [INPUT]: depends on MagicEraserStrings from ./index
 * [OUTPUT]: exports MAGIC_ERASER_EN English copy for the standalone Magic Eraser workspace (zero em/en-dashes)
 * [POS]: English locale chunk for src/workspace/extended/locales/magicEraser
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { MagicEraserStrings } from './index'

export const MAGIC_ERASER_EN: MagicEraserStrings = {
  toolTitle: 'Local Magic Eraser',
  privacyBadge: '100% Local Inpainting · Zero Uploads',
  uploadImage: 'Select Image',
  restoreSample: 'Load Sample',
  sampleActiveBadge: 'Interactive Sample',
  dropTitle: 'Drop screenshot or photo here, or paste with Cmd/Ctrl+V',
  dropHint: 'Supports PNG, JPEG, WebP, AVIF, and iPhone HEIC locally',
  dropOverlayTitle: 'Drop image to open in Magic Eraser',
  dropOverlayHint: 'Processed 100% in local browser RAM with zero server uploads',
  heicDecoding: 'Decoding HEIC image locally...',
  invalidFileError: 'Unsupported file format. Please choose a PNG, JPEG, WebP, AVIF, or HEIC image.',
  decodeError: 'Could not decode image locally. Try another file.',

  toolbarLabel: 'Magic eraser tools',
  modeBrush: 'Erase Brush (B)',
  modeRect: 'Erase Box (R)',
  brushSizeLabel: 'Brush Size',
  undo: 'Undo',
  redo: 'Redo',
  clearAll: 'Reset All',
  compareHold: 'Hold Original',
  comparingOriginalBadge: 'Viewing Original',

  canvasAriaLabel: 'Interactive local magic eraser canvas',
  strokesCount: (count) => `${count} ${count === 1 ? 'region erased' : 'regions erased'}`,
  emptyCanvasHint:
    'Paint with Erase Brush (B) or drag an Erase Box (R) over UI text, watermarks, emails, or small objects to reconstruct the clean background.',
  shortcutsHint:
    'Shortcuts: B Brush · R Box · [ / ] Brush Size · Hold Space to compare original · Cmd/Ctrl+Z Undo',
  roiLosslessTitle: 'ROI-Scoped Lossless Pixel Guarantee',
  roiLosslessDesc:
    'Only the brushed mask and its 4px cosine feather ring are reconstructed. Every untouched pixel across your 2K/4K image remains 100% bit-exact without cloud compression or text distortion.',

  exportFormatLabel: 'Export Format',
  qualityLabel: 'Quality',
  downloadBtn: 'Download Clean Image',
  downloadingBtn: 'Rendering...',
  copyBtn: 'Copy PNG',
  copiedBtn: 'Copied',
  copyError: 'Clipboard copy unavailable in this browser. Please download instead.',
  exportError: 'Local export failed. Please try again.',
  exportTrustNote: 'Full native resolution · EXIF stripped · Zero watermarks',
  openInStudio: 'Open in Moklu Studio',
}
