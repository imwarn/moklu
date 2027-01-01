/**
 * [INPUT]: depends on FilmDarkroomStrings from ./index
 * [OUTPUT]: exports FILM_DARKROOM_ZH Simplified Chinese UI copy for the standalone Film & Bokeh Darkroom workspace (zero em/en-dashes)
 * [POS]: Simplified Chinese locale chunk for src/workspace/extended/locales/filmDarkroom
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { FilmDarkroomStrings } from './index'

export const FILM_DARKROOM_ZH: FilmDarkroomStrings = {
  toolTitle: '胶片色彩与景深相框暗房',
  privacyBadge: '100% 本地线性光色彩 · 零上传',
  uploadImage: '选择照片',
  restoreSample: '恢复样张',
  sampleActiveBadge: '街景夜景样张',
  dropOverlayTitle: '松开鼠标在本地胶片暗房中打开照片',
  dropOverlayHint: '100% 本机浏览器内存冲印，导出自动彻底剥离 GPS 定位隐私',
  heicDecoding: '正在本地解码 iPhone HEIC 原图...',
  invalidFileError: '不支持的文件格式，请选择 PNG、JPEG、WebP、AVIF 或 HEIC 照片。',
  decodeError: '本地解码照片失败，请尝试其他文件。',

  compareHold: '按住对比原片',
  comparingOriginalBadge: '原片直出对比中',
  resetParams: '重置冲印参数',
  showDepthMap: '预览深度热力图',
  hideDepthMap: '返回照片画面',
  depthOverlayBadge: 'AI 单目相对深度图',
  canvasAriaLabel: '交互式本地胶片暗房与点击对焦景深画布',
  focusTapHint: '在画面任意位置点击即可移动对焦平面 · 按住空格键（Space）随时对比原片',
  exifDetectedBadge: '已自动读取相机 EXIF',

  tabFilm: '胶片与光晕',
  tabBokeh: '光学虚化',
  tabFrame: '相机画框',

  filmStockHeading: '线性光物理胶片型号',
  stocks: {
    'kodak-gold': { name: 'Gold 200', subtitle: '暖金日光生活负片' },
    'portra-soft': { name: 'Portra 400', subtitle: '柔和肤色与高光宽容度' },
    'fuji-classic': { name: 'Classic 400', subtitle: '青翠冷调纪实街拍' },
    'cine-800t': { name: 'Cine 800T', subtitle: '钨丝灯夜景与霓虹红晕' },
    'tri-x-mono': { name: 'Tri-X 400', subtitle: '高锐度经典银盐黑白' },
    none: { name: '数码原色', subtitle: '仅启用景深虚化或相机画框' },
  },
  filmStrengthLabel: '胶片浓度',
  exposureLabel: '线性曝光补偿 (EV)',
  warmthLabel: '色温冷暖',
  halationLabel: '高光红层光晕 (Halation)',
  grainLabel: '暗房银盐颗粒',
  vignetteLabel: '光学暗角',

  bokehModeLabel: '光学景深虚化模式',
  bokehOff: '关闭虚化',
  bokehRadial: '0MB 人像光斑',
  bokehTiltShift: '0MB 移轴微缩',
  bokehAiDepth: '本地 AI 景深',
  bokehAmountLabel: '光圈虚化强度',
  focusRangeLabel: '清晰景深范围',
  tiltAngleLabel: '移轴焦平面倾角',
  aiCardTitle: '按需本地 AI 单目景深引擎（Depth Anything V2 Small）',
  aiCardBadgeZero: '默认 0 MB 免下载',
  aiCardBadgeCached: '已离线缓存',
  aiCardDesc:
    '人像径向与移轴虚化采用 0 MB 几何光学秒开免下载；如需按真实前后景三维距离重对焦，可手动点击授权加载本地单目深度模型（约 27 MB，绝不后台静默下载）。',
  aiDownloadBtn: '手动下载并启用 AI 景深 (~27 MB)',
  aiEnableCachedBtn: '启用已缓存 AI 景深',
  aiDownloadingLabel: '正在流式下载并校验本地深度模型分片...',
  aiCancelBtn: '取消下载',
  aiClearCacheBtn: '清除离线缓存',
  aiUnavailableHint:
    '本地 /models/ 目录暂未部署 Depth Anything V2 模型分片，已自动保持 0 MB 几何光学虚化。',

  frameStyleLabel: '社媒与画廊装裱边框',
  frameStyles: {
    none: '无边框直出',
    'gallery-bottom': '经典底部相机参数栏',
    polaroid: '拍立得留白画卡',
    'cinema-matte': '四边画廊装裱框',
  },
  framePaperLabel: '相纸与暗房底色',
  framePapers: {
    'paper-cream': '暖白博物馆棉纸',
    'pure-white': '画廊纯白卡纸',
    'obsidian-dark': '曜石黑暗房卡纸',
  },
  cameraTitleLabel: '机身型号 / 胶片署名',
  specsLineLabel: '光圈 · 快门 · ISO 参数',
  dateStampLabel: '拍摄日期印记',
  showDateToggle: '显示日期',
  frameGpsSafeHint:
    '仅在本地内存提取机身型号与光圈快门用于画框排版，导出的照片文件 100% 自动清除原始 GPS 经纬度元数据。',

  exportFormatLabel: '导出格式',
  qualityLabel: '编码画质',
  downloadBtn: '下载高清成片',
  downloadingBtn: '正在冲印...',
  copyBtn: '复制 PNG',
  copiedBtn: '已复制',
  copyError: '当前浏览器不支持直接写入剪贴板，请点击下载按钮保存。',
  exportError: '本地冲印导出失败，请重试。',
  exportTrustNote: '完整原始分辨率 · 自动剥离 GPS · 零平台水印',
  openInStudio: '转入 Moklu Studio 排版',
}
