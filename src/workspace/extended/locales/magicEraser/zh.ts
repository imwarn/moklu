/**
 * [INPUT]: depends on MagicEraserStrings from ./index
 * [OUTPUT]: exports MAGIC_ERASER_ZH Simplified Chinese copy for the standalone Magic Eraser workspace (zero em/en-dashes)
 * [POS]: Simplified Chinese locale chunk for src/workspace/extended/locales/magicEraser
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { MagicEraserStrings } from './index'

export const MAGIC_ERASER_ZH: MagicEraserStrings = {
  toolTitle: '无痕消除笔',
  privacyBadge: '100% 本地无痕修补 · 零上传',
  uploadImage: '选择图片',
  restoreSample: '体验示例图',
  sampleActiveBadge: '内置交互示例',
  dropTitle: '拖入截图或照片，或直接按 Cmd/Ctrl+V 粘贴',
  dropHint: '支持 PNG、JPEG、WebP、AVIF 与 iPhone HEIC 本地解码',
  dropOverlayTitle: '松开鼠标在无痕消除工作台中打开',
  dropOverlayHint: '100% 在本机浏览器内存中运算，图片绝不上传服务器',
  heicDecoding: '正在本地解码 HEIC 图片...',
  invalidFileError: '不支持该文件格式，请选择 PNG、JPEG、WebP、AVIF 或 HEIC 图片。',
  decodeError: '本地解码图片失败，请更换文件重试。',

  toolbarLabel: '无痕消除工具栏',
  modeBrush: '涂抹消除笔 (B)',
  modeRect: '矩形框选擦除 (R)',
  brushSizeLabel: '画笔粗细',
  undo: '撤销',
  redo: '重做',
  clearAll: '清空擦除',
  compareHold: '按住看原图',
  comparingOriginalBadge: '原图对比中',

  canvasAriaLabel: '本地无痕消除交互画布',
  strokesCount: (count) => `已擦除 ${count} 处`,
  emptyCanvasHint:
    '使用「涂抹消除笔 (B)」或「矩形框选擦除 (R)」划过截图文字、账号隐私、角标水印或多余杂物，本地自动还原干净背景与渐变底色。',
  shortcutsHint:
    '快捷键：B 涂抹画笔 · R 矩形框选 · [ / ] 调节粗细 · 按住空格键对比原图 · Cmd/Ctrl+Z 撤销',
  roiLosslessTitle: '局部 ROI 无损像素保护',
  roiLosslessDesc:
    '仅重绘涂抹掩码及外围 4px 余弦羽化过渡带；未涂抹区域的 2K/4K 原始像素与清晰 UI 字体 100% 逐比特原样保留，绝无云端重绘糊字现象。',

  exportFormatLabel: '导出格式',
  qualityLabel: '压缩质量',
  downloadBtn: '下载无痕高清图',
  downloadingBtn: '正在合成...',
  copyBtn: '复制 PNG',
  copiedBtn: '已复制',
  copyError: '当前浏览器不支持直接写入剪贴板，请点击下载按钮。',
  exportError: '本地导出失败，请重试。',
  exportTrustNote: '原图完整分辨率 · 自动剥离 EXIF · 零平台水印',
  openInStudio: '转入 Moklu Studio 精修',
}
