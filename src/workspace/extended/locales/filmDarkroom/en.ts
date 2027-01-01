/**
 * [INPUT]: depends on FilmDarkroomStrings from ./index
 * [OUTPUT]: exports FILM_DARKROOM_EN English UI copy for the standalone Film & Bokeh Darkroom workspace (zero em/en-dashes)
 * [POS]: English locale chunk for src/workspace/extended/locales/filmDarkroom
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { FilmDarkroomStrings } from './index'

export const FILM_DARKROOM_EN: FilmDarkroomStrings = {
  toolTitle: 'Film & Bokeh Darkroom',
  privacyBadge: '100% Local Linear Color · Zero Uploads',
  uploadImage: 'Select Photo',
  restoreSample: 'Load Sample',
  sampleActiveBadge: 'Street Night Sample',
  dropOverlayTitle: 'Drop photo to open in Film Darkroom',
  dropOverlayHint: 'Processed 100% locally in browser RAM with GPS stripped on export',
  heicDecoding: 'Decoding iPhone HEIC locally...',
  invalidFileError: 'Unsupported file format. Please choose a PNG, JPEG, WebP, AVIF, or HEIC photo.',
  decodeError: 'Could not decode image locally. Try another file.',

  compareHold: 'Hold Original',
  comparingOriginalBadge: 'Viewing Original',
  resetParams: 'Reset Look',
  showDepthMap: 'View Depth Map',
  hideDepthMap: 'View Photo',
  depthOverlayBadge: 'AI Relative Depth Map',
  canvasAriaLabel: 'Interactive film darkroom and click-to-focus bokeh preview',
  focusTapHint: 'Click anywhere on the photo to move the focal plane · Hold Space to compare original',
  exifDetectedBadge: 'Camera EXIF Auto-Read',

  tabFilm: 'Film & Halation',
  tabBokeh: 'Optical Bokeh',
  tabFrame: 'EXIF Frame',

  filmStockHeading: 'Scene-Linear Film Stock',
  stocks: {
    'kodak-gold': { name: 'Gold 200', subtitle: 'Warm amber daylight' },
    'portra-soft': { name: 'Portra 400', subtitle: 'Soft skin & pastel roll-off' },
    'fuji-classic': { name: 'Classic 400', subtitle: 'Cool emerald street tone' },
    'cine-800t': { name: 'Cine 800T', subtitle: 'Tungsten neon & red halation' },
    'tri-x-mono': { name: 'Tri-X 400', subtitle: 'High-acutance silver B&W' },
    none: { name: 'Neutral', subtitle: 'Original digital color' },
  },
  filmStrengthLabel: 'Stock Intensity',
  exposureLabel: 'Linear Exposure (EV)',
  warmthLabel: 'Color Warmth',
  halationLabel: 'Red-Layer Halation',
  grainLabel: 'Silver Halide Grain',
  vignetteLabel: 'Lens Vignette',

  bokehModeLabel: 'Depth-of-Field Mode',
  bokehOff: 'Off',
  bokehRadial: '0MB Portrait',
  bokehTiltShift: '0MB Tilt-Shift',
  bokehAiDepth: 'Local AI Depth',
  bokehAmountLabel: 'Aperture Blur',
  focusRangeLabel: 'In-Focus Zone',
  tiltAngleLabel: 'Tilt Plane Angle',
  aiCardTitle: 'Opt-In Local AI Monocular Depth (Depth Anything V2 Small)',
  aiCardBadgeZero: '0 MB Default',
  aiCardBadgeCached: 'Cached Offline',
  aiCardDesc:
    '0MB Portrait and Tilt-Shift run instantly with zero downloads. Enable local 3D depth estimation (~27 MB, manual click only) to click-refocus foreground or background subjects offline.',
  aiDownloadBtn: 'Download & Enable AI Depth (~27 MB)',
  aiEnableCachedBtn: 'Use Cached AI Depth',
  aiDownloadingLabel: 'Streaming & verifying local depth chunks...',
  aiCancelBtn: 'Cancel',
  aiClearCacheBtn: 'Clear AI Cache',
  aiUnavailableHint:
    'Local Depth Anything V2 chunks were not found under /models/. Keeping 0MB geometric optics active.',

  frameStyleLabel: 'Exhibition Frame Style',
  frameStyles: {
    none: 'Full Bleed',
    'gallery-bottom': 'Gallery Signature Bar',
    polaroid: 'Instant Card',
    'cinema-matte': '4-Side Exhibition Mat',
  },
  framePaperLabel: 'Archival Paper Stock',
  framePapers: {
    'paper-cream': 'Museum Rag Cream',
    'pure-white': 'Gallery Pure White',
    'obsidian-dark': 'Darkroom Obsidian',
  },
  cameraTitleLabel: 'Camera / Film Caption',
  specsLineLabel: 'Lens & Exposure Specs',
  dateStampLabel: 'Date Stamp',
  showDateToggle: 'Show Date',
  frameGpsSafeHint:
    'Camera model and exposure tags are read locally in memory while raw GPS coordinates are 100% stripped from exported files.',

  exportFormatLabel: 'Export Format',
  qualityLabel: 'Quality',
  downloadBtn: 'Download Framed Photo',
  downloadingBtn: 'Developing...',
  copyBtn: 'Copy PNG',
  copiedBtn: 'Copied',
  copyError: 'Clipboard copy unavailable in this browser. Please download instead.',
  exportError: 'Local darkroom export failed. Please try again.',
  exportTrustNote: 'Full native resolution · GPS stripped · Zero watermarks',
  openInStudio: 'Open in Moklu Studio',
}
