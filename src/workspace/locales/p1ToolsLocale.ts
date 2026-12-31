/**
 * [INPUT]: depends on WorkspaceLocale from ../types
 * [OUTPUT]: exports P1ToolsLocaleStrings, getP1ToolsStrings, and localized formatting helpers for MergeQuickTool, OverlapTunerModal, CompressQuickTool, and BeforeAfterSlider across en, zh, ja, and ko (zero em-dashes)
 * [POS]: dedicated 4-language UI copy module inside src/workspace/locales for Stage 2 merge seam tuning, multipage PDF, target-KB compression, split-slider comparison, and EXIF inspection
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { WorkspaceLocale } from '../types'

export interface P1ToolsLocaleStrings {
  merge: {
    seamAutoFolded: (px: number) => string
    seamCustomFolded: (px: number) => string
    seamBadgePrefix: string
    fineTune: string
    copiedToChat: string
    copyShortcutHint: string
    trustSubtext: string
    heicDecoding: string
    pdfModeLabel: string
    pdfMultipageTitle: string
    pdfMultipageDesc: string
    pdfSingleTitle: string
    pdfSingleDesc: string
    pdfPageSizeLabel: string
    pdfPageSizeA4: string
    pdfPageSizeFit: string
    pdfOrientationLabel: string
    pdfPortrait: string
    pdfLandscape: string
    pdfMarginLabel: string
    pdfMarginNone: string
    pdfMarginNormal: string
    pdfPagesCount: (count: number) => string
    multipageCopyHint: string
  }
  overlapModal: {
    title: string
    seamLabel: (seamNumber: number, firstIndex: number, secondIndex: number) => string
    hint: string
    overlapHeightLabel: string
    autoDetectedLabel: string
    resetToAuto: (px: number) => string
    confirm: string
    cancel: string
    topEdgeBadge: string
    bottomGhostBadge: string
    viewportAriaLabel: string
  }
  compress: {
    modeLabel: string
    modeQuality: string
    modeTargetKb: string
    targetKbLabel: string
    customKbLabel: string
    pngAutoSwitchedNote: string
    webpFallbackNote: string
    autoDownscaleNotice: (width: number, targetKb: number) => string
    preserveUnmetNotice: (targetKb: number) => string
    keepOriginalRetry: string
    allowAutoScale: string
    appliedQualityLabel: string
    targetMetBadge: string
    compareAction: string
    heicDecoding: string
    exifBannerWithGps: (count: number) => string
    exifBannerNoGps: (count: number) => string
    exifInspect: string
    exifHide: string
    exifGpsLabel: string
    exifCameraLabel: string
    exifDateLabel: string
    exifExposureLabel: string
    exifSoftwareLabel: string
    exifOrientationLabel: string
    exifStripGuarantee: string
    exifCleanNotice: string
    exifRouteIntro: string
    maxEdgeCustomLabel: string
    maxEdgeInputAria: string
    dimensionSummary: (origW: number, origH: number, outW: number, outH: number, retainedPct: number) => string
    pngLosslessTag: string
    pngQuantizedTag: (colors: number) => string
    keptOriginalBadge: string
    metadataStrippedBadge: string
    largerHintGeneric: string
    largerHintWithEstimate: (webpSize: string, savePct: number) => string
    switchToWebpAction: string
    trimMarginsLabel: string
    trimMarginsHint: string
    trimMarginsDetectedNotice: (marginPct: number) => string
    trimMarginsEnableAction: string
    trimmedBadge: string
    pngTargetFallbackNote: string
  }
  slider: {
    original: string
    compressed: string
    saved: string
    larger: string
    dividerAriaLabel: string
    zoomLabel: string
    zoomFit: string
    zoomActual: string
    keyboardHint: string
    touchHint: string
    panHint: string
    heavyDownscaleNote: (origW: number, origH: number, outW: number, outH: number, retainedPct: number) => string
    viewModeAligned: string
    viewModeSideBySide: string
    trimmedCompareNote: string
    keptOriginalLabel: string
    copyImage: string
    copied: string
    download: string
  }
}

const EN_P1_STRINGS: P1ToolsLocaleStrings = {
  merge: {
    seamAutoFolded: (px) => `Auto-folded ${px}px overlap`,
    seamCustomFolded: (px) => `Tuned ${px}px overlap`,
    seamBadgePrefix: 'Seam',
    fineTune: 'Fine-tune',
    copiedToChat: 'Copied! Ready to paste in chat',
    copyShortcutHint: 'Cmd/Ctrl+Shift+C',
    trustSubtext: 'Lossless original resolution · Free, no watermark',
    heicDecoding: 'Decoding HEIC locally...',
    pdfModeLabel: 'PDF Layout Mode',
    pdfMultipageTitle: 'Standard Multi-Page PDF',
    pdfMultipageDesc: 'One image per page, ideal for printing and formal submissions',
    pdfSingleTitle: 'Single-Page Long PDF',
    pdfSingleDesc: 'Stitched continuous page for design scrolls and chat archives',
    pdfPageSizeLabel: 'Page Size',
    pdfPageSizeA4: 'A4',
    pdfPageSizeFit: 'Fit Image Ratio',
    pdfOrientationLabel: 'Orientation',
    pdfPortrait: 'Portrait',
    pdfLandscape: 'Landscape',
    pdfMarginLabel: 'Margins',
    pdfMarginNone: 'No Margin',
    pdfMarginNormal: 'Balanced',
    pdfPagesCount: (count) => `${count} pages`,
    multipageCopyHint: 'Download multi-page PDF to save all pages',
  },
  overlapModal: {
    title: 'Fine-Tune Overlap Seam',
    seamLabel: (n, a, b) => `Seam #${n} · Image ${a} + Image ${b}`,
    hint: 'Drag the 50% ghost overlay vertically to align text or lines. Use ArrowUp / ArrowDown (Shift for 10px).',
    overlapHeightLabel: 'Overlap Trim (px)',
    autoDetectedLabel: 'Auto',
    resetToAuto: (px) => `Reset to Auto (${px}px)`,
    confirm: 'Confirm',
    cancel: 'Cancel',
    topEdgeBadge: 'Top Image Bottom',
    bottomGhostBadge: 'Bottom Ghost (50%)',
    viewportAriaLabel: 'Overlap ghost alignment viewport',
  },
  compress: {
    modeLabel: 'Compression Mode',
    modeQuality: 'Quality Slider',
    modeTargetKb: 'Target File Size',
    targetKbLabel: 'Max File Size (KB)',
    customKbLabel: 'Custom KB (10 to 10240)',
    pngAutoSwitchedNote: 'PNG is lossless. Switched to WebP automatically to meet the file size cap.',
    webpFallbackNote: 'WebP encoding is unavailable in this browser environment. Fell back to JPEG for reliable compression.',
    autoDownscaleNotice: (width, targetKb) =>
      `Source dimensions were too large. Auto-scaled width to ${width}px so the image stays crisp under ${targetKb}KB.`,
    preserveUnmetNotice: (targetKb) =>
      `Original dimensions kept. Even at minimum quality the output exceeds ${targetKb}KB.`,
    keepOriginalRetry: 'Keep Original Size & Retry',
    allowAutoScale: 'Allow Auto-Scale to Fit',
    appliedQualityLabel: 'Quality',
    targetMetBadge: 'Under cap',
    compareAction: 'Compare',
    heicDecoding: 'Decoding HEIC locally...',
    exifBannerWithGps: (count) =>
      `Detected GPS location, camera model, and ${count} EXIF metadata tags -> stripped automatically on export`,
    exifBannerNoGps: (count) =>
      `Detected ${count} EXIF metadata tags -> stripped automatically on export`,
    exifInspect: 'Inspect EXIF',
    exifHide: 'Hide details',
    exifGpsLabel: 'GPS Location',
    exifCameraLabel: 'Device / Camera',
    exifDateLabel: 'Capture Time',
    exifExposureLabel: 'Exposure',
    exifSoftwareLabel: 'Software',
    exifOrientationLabel: 'Orientation',
    exifStripGuarantee: 'Exported images are re-encoded locally via Canvas with zero EXIF or GPS metadata.',
    exifCleanNotice: 'No EXIF or GPS metadata detected in uploaded images.',
    exifRouteIntro: 'Upload photos to inspect embedded GPS and camera EXIF tags. All exports strip EXIF locally.',
    maxEdgeCustomLabel: 'Custom',
    maxEdgeInputAria: 'Custom max edge (px)',
    dimensionSummary: (origW, origH, outW, outH, retainedPct) =>
      `${origW}×${origH} -> ${outW}×${outH} · ${retainedPct}% pixels kept`,
    pngLosslessTag: 'Lossless optimized PNG',
    pngQuantizedTag: (colors) => `Smart ${colors}-color PNG`,
    keptOriginalBadge: 'Kept Original',
    metadataStrippedBadge: 'Metadata Stripped',
    largerHintGeneric: 'Already optimal or larger in this format. Switching to WebP usually reduces file size significantly.',
    largerHintWithEstimate: (webpSize, savePct) =>
      `Switching to WebP can shrink this image to ~${webpSize} (-${savePct}%).`,
    switchToWebpAction: 'Switch to WebP',
    trimMarginsLabel: 'Auto-trim solid/transparent margins',
    trimMarginsHint: 'Trims uniform outer borders (keeping ~2% breathing margin) before resizing so the subject stays sharper.',
    trimMarginsDetectedNotice: (marginPct) =>
      `Detected ~${marginPct}% uniform margins. Enable auto-trim before resizing to keep the subject sharper.`,
    trimMarginsEnableAction: 'Enable Auto-Trim',
    trimmedBadge: 'Trimmed',
    pngTargetFallbackNote: 'Lossy PNG reached its minimum color palette and still exceeds the size cap. Try WebP for smaller files.',
  },
  slider: {
    original: 'Original',
    compressed: 'Compressed',
    saved: 'Saved',
    larger: 'Larger',
    dividerAriaLabel: 'Before and after comparison divider',
    zoomLabel: 'Zoom',
    zoomFit: 'Fit',
    zoomActual: '1:1',
    keyboardHint: 'ArrowLeft/ArrowRight to move divider · Wheel to zoom',
    touchHint: 'Drag divider to compare · Tap zoom buttons above',
    panHint: 'Drag handle to compare · Drag image to pan when zoomed',
    heavyDownscaleNote: (origW, origH, outW, outH, retainedPct) =>
      `Resized from ${origW}×${origH} to ${outW}×${outH} (${retainedPct}% pixels kept). Zoomed view stretches fewer pixels.`,
    viewModeAligned: 'Aligned Detail',
    viewModeSideBySide: 'Side-by-Side Full',
    trimmedCompareNote: 'Left original is matched to the trimmed subject for pixel-aligned comparison.',
    keptOriginalLabel: 'Kept Original',
    copyImage: 'Copy Image',
    copied: 'Copied!',
    download: 'Download',
  },
}

const ZH_P1_STRINGS: P1ToolsLocaleStrings = {
  merge: {
    seamAutoFolded: (px) => `已自动折叠 ${px}px 重叠区`,
    seamCustomFolded: (px) => `已微调折叠 ${px}px 重叠区`,
    seamBadgePrefix: '接缝',
    fineTune: '微调',
    copiedToChat: '已复制，可直接粘贴至聊天框',
    copyShortcutHint: '⌘/Ctrl+Shift+C',
    trustSubtext: '原图分辨率无损导出 · 免费无水印',
    heicDecoding: '正在本地解析 HEIC 图片...',
    pdfModeLabel: 'PDF 排版模式',
    pdfMultipageTitle: '标准多页文档',
    pdfMultipageDesc: '一图一页，适合打印/提交材料',
    pdfSingleTitle: '无缝单页长图 PDF',
    pdfSingleDesc: '适合设计长稿/聊天记录存档',
    pdfPageSizeLabel: '纸张尺寸',
    pdfPageSizeA4: 'A4',
    pdfPageSizeFit: '适应原图比例',
    pdfOrientationLabel: '方向',
    pdfPortrait: '纵向',
    pdfLandscape: '横向',
    pdfMarginLabel: '页边距',
    pdfMarginNone: '无边距',
    pdfMarginNormal: '适中留白',
    pdfPagesCount: (count) => `共 ${count} 页`,
    multipageCopyHint: '多页文档请直接下载 PDF 保存全部页面',
  },
  overlapModal: {
    title: '微调拼接重叠区',
    seamLabel: (n, a, b) => `接缝 #${n} · 图 ${a} 与 图 ${b}`,
    hint: '上下拖拽 50% 半透明叠影对齐文字与边线，支持 ↑ / ↓ 微调（按住 Shift 为 10px）。',
    overlapHeightLabel: '重叠折叠高度 (px)',
    autoDetectedLabel: '自动检测',
    resetToAuto: (px) => `恢复自动 (${px}px)`,
    confirm: '确认应用',
    cancel: '取消',
    topEdgeBadge: '上图底部',
    bottomGhostBadge: '下图叠影 (50%)',
    viewportAriaLabel: '重叠区半透明对齐画布',
  },
  compress: {
    modeLabel: '压缩模式',
    modeQuality: '按画质滑块压缩',
    modeTargetKb: '限制最大文件体积',
    targetKbLabel: '最大体积上限 (KB)',
    customKbLabel: '自定义 KB (10 - 10240)',
    pngAutoSwitchedNote: 'PNG 为无损格式，已自动切换为 WebP 以满足体积限制。',
    webpFallbackNote: '当前浏览器环境无法导出 WebP，已自动回退为 JPEG 以确保可靠压缩。',
    autoDownscaleNotice: (width, targetKb) =>
      `原图尺寸过大，已自动等比缩小宽度至 ${width}px 以确保在 ${targetKb}KB 内依然清晰可读`,
    preserveUnmetNotice: (targetKb) =>
      `已保留原尺寸，当前最低画质仍超出 ${targetKb}KB 目标上限`,
    keepOriginalRetry: '保留原尺寸重试',
    allowAutoScale: '恢复自动缩放以达标',
    appliedQualityLabel: '实测画质',
    targetMetBadge: '已达标',
    compareAction: '前后对比',
    heicDecoding: '正在本地解析 HEIC 图片...',
    exifBannerWithGps: (count) =>
      `检测到拍摄定位 (GPS) 与设备型号等 ${count} 项元数据 -> 导出时将默认抹除`,
    exifBannerNoGps: (count) =>
      `检测到设备型号与拍摄参数等 ${count} 项元数据 -> 导出时将默认抹除`,
    exifInspect: '查看详情',
    exifHide: '收起详情',
    exifGpsLabel: '拍摄定位 (GPS)',
    exifCameraLabel: '设备与型号',
    exifDateLabel: '拍摄时间',
    exifExposureLabel: '曝光参数',
    exifSoftwareLabel: '软件信息',
    exifOrientationLabel: '方向标记',
    exifStripGuarantee: '导出图片均在本地 Canvas 重新编码，彻底清除所有 EXIF 与 GPS 定位信息。',
    exifCleanNotice: '未检测到 EXIF 或 GPS 隐私元数据。',
    exifRouteIntro: '上传照片即可检测隐藏的 GPS 定位与相机参数，导出时自动在本地彻底抹除。',
    maxEdgeCustomLabel: '自定义',
    maxEdgeInputAria: '自定义最大长边（像素）',
    dimensionSummary: (origW, origH, outW, outH, retainedPct) =>
      `${origW}×${origH} → ${outW}×${outH} · 保留 ${retainedPct}% 像素`,
    pngLosslessTag: '无损优化 PNG',
    pngQuantizedTag: (colors) => `智能 ${colors} 色有损 PNG`,
    keptOriginalBadge: '已保留原图',
    metadataStrippedBadge: '已无损去元数据',
    largerHintGeneric: '当前格式已接近最优或体积反而增大，切换为 WebP 通常可大幅减小文件体积。',
    largerHintWithEstimate: (webpSize, savePct) =>
      `改用 WebP 预计可降至 ${webpSize}（节省 ${savePct}%）。`,
    switchToWebpAction: '一键切换 WebP',
    trimMarginsLabel: '自动裁切纯色/透明留白',
    trimMarginsHint: '缩放前先裁除四周纯色或透明留白（保留约 2% 呼吸边距），让主体分配到更多像素更清晰。',
    trimMarginsDetectedNotice: (marginPct) =>
      `检测到约 ${marginPct}% 纯色/透明留白，开启自动裁边后再缩放可让主体更清晰。`,
    trimMarginsEnableAction: '一键开启自动裁边',
    trimmedBadge: '已裁边',
    pngTargetFallbackNote: '有损 PNG 已压缩至最低调色板仍超出体积上限，建议切换为 WebP 以获得更小体积。',
  },
  slider: {
    original: '原图',
    compressed: '压缩后',
    saved: '节省',
    larger: '增加',
    dividerAriaLabel: '拖动对比压缩前后画质',
    zoomLabel: '缩放',
    zoomFit: '适应',
    zoomActual: '1:1',
    keyboardHint: '支持 ←/→ 键微调对比线 · 滚轮缩放',
    touchHint: '左右拖动对比线查看细节 · 点击上方按钮缩放',
    panHint: '拖动手柄调对比线 · 放大后拖动画面可平移查看细节',
    heavyDownscaleNote: (origW, origH, outW, outH, retainedPct) =>
      `已从 ${origW}×${origH} 缩放至 ${outW}×${outH}（保留 ${retainedPct}% 像素），放大对比时画面会拉伸较少像素。`,
    viewModeAligned: '对齐主体细节',
    viewModeSideBySide: '并排看完整构图',
    trimmedCompareNote: '左侧原图已按同一裁切区域对齐，便于像素级对比细节。',
    keptOriginalLabel: '已保留原图',
    copyImage: '复制图片',
    copied: '已复制',
    download: '下载图片',
  },
}

const JA_P1_STRINGS: P1ToolsLocaleStrings = {
  merge: {
    seamAutoFolded: (px) => `${px}px の重複を自動折畳み`,
    seamCustomFolded: (px) => `${px}px の重複を手動調整`,
    seamBadgePrefix: '継ぎ目',
    fineTune: '微調整',
    copiedToChat: 'コピーしました。チャットにそのまま貼付可能',
    copyShortcutHint: 'Cmd/Ctrl+Shift+C',
    trustSubtext: '元の解像度でロスレス出力 · 無料・透かしなし',
    heicDecoding: 'HEIC をローカルで変換中...',
    pdfModeLabel: 'PDF レイアウト形式',
    pdfMultipageTitle: '標準マルチページ PDF',
    pdfMultipageDesc: '1画像1ページ、印刷や書類提出に最適',
    pdfSingleTitle: 'シームレス1ページ長尺 PDF',
    pdfSingleDesc: '長尺デザインやチャット履歴の保存に最適',
    pdfPageSizeLabel: '用紙サイズ',
    pdfPageSizeA4: 'A4',
    pdfPageSizeFit: '元画像に合わせる',
    pdfOrientationLabel: '向き',
    pdfPortrait: '縦向き',
    pdfLandscape: '横向き',
    pdfMarginLabel: '余白',
    pdfMarginNone: '余白なし',
    pdfMarginNormal: '標準余白',
    pdfPagesCount: (count) => `全 ${count} ページ`,
    multipageCopyHint: '複数ページは PDF ダウンロードで保存してください',
  },
  overlapModal: {
    title: '継ぎ目の重複を微調整',
    seamLabel: (n, a, b) => `継ぎ目 #${n} · 画像 ${a} と 画像 ${b}`,
    hint: '50% 半透明オーバーレイを上下ドラッグして文字や線を合わせます（↑ / ↓ で 1px、Shift で 10px）。',
    overlapHeightLabel: '重複カット高さ (px)',
    autoDetectedLabel: '自動検出',
    resetToAuto: (px) => `自動値に戻す (${px}px)`,
    confirm: '適用する',
    cancel: 'キャンセル',
    topEdgeBadge: '上画像の下端',
    bottomGhostBadge: '下画像オーバーレイ (50%)',
    viewportAriaLabel: '重複エリア半透明アライメント領域',
  },
  compress: {
    modeLabel: '圧縮モード',
    modeQuality: '画質スライダー',
    modeTargetKb: '目標ファイルサイズ',
    targetKbLabel: '最大サイズ上限 (KB)',
    customKbLabel: 'カスタム KB (10 - 10240)',
    pngAutoSwitchedNote: 'PNG は可逆形式のため、容量上限に合わせて WebP に自動切替しました。',
    webpFallbackNote: 'このブラウザ環境では WebP エンコードを利用できないため、確実に圧縮できるよう JPEG にフォールバックしました。',
    autoDownscaleNotice: (width, targetKb) =>
      `元画像が大きいため、${targetKb}KB 以内で鮮明さを保つよう幅を ${width}px に自動縮小しました。`,
    preserveUnmetNotice: (targetKb) =>
      `元の解像度を維持しているため、最低画質でも ${targetKb}KB 上限を超えています。`,
    keepOriginalRetry: '元の解像度で再試行',
    allowAutoScale: '自動縮小を許可',
    appliedQualityLabel: '適用画質',
    targetMetBadge: '達成',
    compareAction: '前後比較',
    heicDecoding: 'HEIC をローカルで変換中...',
    exifBannerWithGps: (count) =>
      `撮影位置 (GPS) や端末モデルなど ${count} 件のメタデータを検出 -> 書き出し時に自動削除`,
    exifBannerNoGps: (count) =>
      `${count} 件の EXIF メタデータを検出 -> 書き出し時に自動削除`,
    exifInspect: '詳細を見る',
    exifHide: '閉じる',
    exifGpsLabel: '撮影位置 (GPS)',
    exifCameraLabel: '撮影デバイス',
    exifDateLabel: '撮影日時',
    exifExposureLabel: '露出設定',
    exifSoftwareLabel: 'ソフトウェア',
    exifOrientationLabel: '回転情報',
    exifStripGuarantee: '書き出し画像はローカル Canvas で再エンコードされ、EXIF / GPS 情報は完全に消去されます。',
    exifCleanNotice: 'EXIF または GPS メタデータは検出されませんでした。',
    exifRouteIntro: '写真を読み込むと GPS やカメラの EXIF 情報を確認でき、書き出し時に自動で完全削除します。',
    maxEdgeCustomLabel: 'カスタム',
    maxEdgeInputAria: 'カスタム最大長辺 (px)',
    dimensionSummary: (origW, origH, outW, outH, retainedPct) =>
      `${origW}×${origH} → ${outW}×${outH} · 画素保持 ${retainedPct}%`,
    pngLosslessTag: '可逆最適化 PNG',
    pngQuantizedTag: (colors) => `スマート ${colors}色 PNG`,
    keptOriginalBadge: '元画像保持',
    metadataStrippedBadge: 'メタデータ除去',
    largerHintGeneric: 'この形式ではすでに最適化済みか容量が増加しています。WebP に切り替えると大幅に軽量化できます。',
    largerHintWithEstimate: (webpSize, savePct) =>
      `WebP に切り替えると約 ${webpSize}（-${savePct}%）まで軽量化できます。`,
    switchToWebpAction: 'WebP に切替',
    trimMarginsLabel: '単色・透明余白を自動トリミング',
    trimMarginsHint: 'リサイズ前に周囲の単色・透明余白を約 2% 残して自動カットし、被写体をより鮮明に保ちます。',
    trimMarginsDetectedNotice: (marginPct) =>
      `約 ${marginPct}% の均一な余白を検出しました。リサイズ前に自動トリミングをオンにすると被写体がより鮮明になります。`,
    trimMarginsEnableAction: '自動トリミングをオン',
    trimmedBadge: '余白カット',
    pngTargetFallbackNote: '非可逆 PNG は最小パレット数に達しても上限を超えています。より軽量な WebP をお試しください。',
  },
  slider: {
    original: '元画像',
    compressed: '圧縮後',
    saved: '削減',
    larger: '増加',
    dividerAriaLabel: '圧縮前後の比較スライダー',
    zoomLabel: 'ズーム',
    zoomFit: '全体',
    zoomActual: '1:1',
    keyboardHint: '←/→ キーで比較線を移動 · ホイールで拡大縮小',
    touchHint: '比較線をドラッグして確認 · 上のボタンで拡大',
    panHint: 'ハンドルで比較位置を調整 · 拡大時はドラッグで移動',
    heavyDownscaleNote: (origW, origH, outW, outH, retainedPct) =>
      `${origW}×${origH} から ${outW}×${outH} へ縮小（画素保持 ${retainedPct}%）。拡大表示では少ない画素が引き伸ばされます。`,
    viewModeAligned: '被写体比較',
    viewModeSideBySide: '並べて全体比較',
    trimmedCompareNote: '左側の元画像も同一トリミング範囲に合わせて細部を比較できます。',
    keptOriginalLabel: '元画像保持',
    copyImage: '画像をコピー',
    copied: 'コピー済み',
    download: 'ダウンロード',
  },
}

const KO_P1_STRINGS: P1ToolsLocaleStrings = {
  merge: {
    seamAutoFolded: (px) => `${px}px 겹침 자동 접힘`,
    seamCustomFolded: (px) => `${px}px 겹침 수동 조정`,
    seamBadgePrefix: '이음새',
    fineTune: '미세 조정',
    copiedToChat: '복사 완료! 채팅창에 바로 붙여넣기 가능',
    copyShortcutHint: 'Cmd/Ctrl+Shift+C',
    trustSubtext: '원본 해상도 무손실 내보내기 · 무료, 워터마크 없음',
    heicDecoding: 'HEIC 이미지를 로컬에서 변환 중...',
    pdfModeLabel: 'PDF 레이아웃 모드',
    pdfMultipageTitle: '표준 다중 페이지 PDF',
    pdfMultipageDesc: '이미지 1장당 1페이지, 인쇄 및 서류 제출에 적합',
    pdfSingleTitle: '심리스 단일 페이지 롱 PDF',
    pdfSingleDesc: '긴 디자인 시안 및 채팅 기록 보관에 적합',
    pdfPageSizeLabel: '용지 크기',
    pdfPageSizeA4: 'A4',
    pdfPageSizeFit: '원본 비율 맞춤',
    pdfOrientationLabel: '방향',
    pdfPortrait: '세로',
    pdfLandscape: '가로',
    pdfMarginLabel: '여백',
    pdfMarginNone: '여백 없음',
    pdfMarginNormal: '표준 여백',
    pdfPagesCount: (count) => `총 ${count}페이지`,
    multipageCopyHint: '다중 페이지 문서는 PDF 다운로드로 저장하세요',
  },
  overlapModal: {
    title: '이음새 겹침 미세 조정',
    seamLabel: (n, a, b) => `이음새 #${n} · 이미지 ${a} + 이미지 ${b}`,
    hint: '50% 반투명 오버레이를 위아래로 드래그해 글자와 선을 맞추세요 (↑ / ↓ 1px, Shift 10px).',
    overlapHeightLabel: '겹침 제거 높이 (px)',
    autoDetectedLabel: '자동 감지',
    resetToAuto: (px) => `자동값으로 복원 (${px}px)`,
    confirm: '적용 확인',
    cancel: '취소',
    topEdgeBadge: '상단 이미지 하단',
    bottomGhostBadge: '하단 오버레이 (50%)',
    viewportAriaLabel: '겹침 반투명 정렬 뷰포트',
  },
  compress: {
    modeLabel: '압축 모드',
    modeQuality: '화질 슬라이더',
    modeTargetKb: '목표 파일 용량',
    targetKbLabel: '최대 파일 크기 (KB)',
    customKbLabel: '사용자 지정 KB (10 - 10240)',
    pngAutoSwitchedNote: 'PNG는 무손실 형식이므로 용량 제한을 맞추기 위해 WebP로 자동 전환했습니다.',
    webpFallbackNote: '현재 브라우저 환경에서 WebP 인코딩을 사용할 수 없어 안정적인 압축을 위해 JPEG로 자동 전환했습니다.',
    autoDownscaleNotice: (width, targetKb) =>
      `원본 크기가 커서 ${targetKb}KB 이하에서 선명도를 유지하도록 너비를 ${width}px로 자동 축소했습니다.`,
    preserveUnmetNotice: (targetKb) =>
      `원본 크기를 유지한 상태에서는 최저 화질로도 ${targetKb}KB 제한을 초과합니다.`,
    keepOriginalRetry: '원본 크기 유지 재시도',
    allowAutoScale: '자동 축소 허용',
    appliedQualityLabel: '적용 화질',
    targetMetBadge: '목표 달성',
    compareAction: '전후 비교',
    heicDecoding: 'HEIC 이미지를 로컬에서 변환 중...',
    exifBannerWithGps: (count) =>
      `촬영 위치(GPS) 및 기기 모델 등 ${count}개 메타데이터 감지 -> 내보내기 시 기본 삭제`,
    exifBannerNoGps: (count) =>
      `${count}개 EXIF 메타데이터 감지 -> 내보내기 시 기본 삭제`,
    exifInspect: '상세 보기',
    exifHide: '접기',
    exifGpsLabel: '촬영 위치 (GPS)',
    exifCameraLabel: '기기 / 카메라',
    exifDateLabel: '촬영 시각',
    exifExposureLabel: '노출 정보',
    exifSoftwareLabel: '소프트웨어',
    exifOrientationLabel: '방향 정보',
    exifStripGuarantee: '내보낸 이미지는 로컬 Canvas에서 재인코딩되어 모든 EXIF 및 GPS 정보가 완전히 제거됩니다.',
    exifCleanNotice: '업로드된 이미지에서 EXIF 또는 GPS 메타데이터가 감지되지 않았습니다.',
    exifRouteIntro: '사진을 업로드하면 숨겨진 GPS 위치와 카메라 EXIF 정보를 확인하고 내보내기 시 로컬에서 삭제합니다.',
    maxEdgeCustomLabel: '직접 입력',
    maxEdgeInputAria: '사용자 지정 최대 긴 변 (px)',
    dimensionSummary: (origW, origH, outW, outH, retainedPct) =>
      `${origW}×${origH} → ${outW}×${outH} · 픽셀 ${retainedPct}% 유지`,
    pngLosslessTag: '무손실 최적화 PNG',
    pngQuantizedTag: (colors) => `스마트 ${colors}색 PNG`,
    keptOriginalBadge: '원본 유지',
    metadataStrippedBadge: '메타데이터 제거',
    largerHintGeneric: '현재 형식에서는 이미 최적 상태이거나 용량이 커집니다. WebP로 전환하면 파일 크기를 크게 줄일 수 있습니다.',
    largerHintWithEstimate: (webpSize, savePct) =>
      `WebP로 전환하면 약 ${webpSize}(-${savePct}%)까지 용량을 줄일 수 있습니다.`,
    switchToWebpAction: 'WebP로 전환',
    trimMarginsLabel: '단색/투명 여백 자동 자르기',
    trimMarginsHint: '크기 조정 전 외곽 단색/투명 여백을 약 2% 남기고 자동 정리해 주제가 더 선명하게 유지됩니다.',
    trimMarginsDetectedNotice: (marginPct) =>
      `약 ${marginPct}%의 단색/투명 여백이 감지되었습니다. 크기 조정 전 자동 자르기를 켜면 주제가 더 선명해집니다.`,
    trimMarginsEnableAction: '자동 자르기 켜기',
    trimmedBadge: '여백 자름',
    pngTargetFallbackNote: '손실 PNG가 최소 색상 팔레트에 도달했지만 여전히 용량 제한을 초과합니다. 더 작은 용량을 위해 WebP를 사용해 보세요.',
  },
  slider: {
    original: '원본',
    compressed: '압축 후',
    saved: '절감',
    larger: '증가',
    dividerAriaLabel: '압축 전후 비교 슬라이더',
    zoomLabel: '확대',
    zoomFit: '맞춤',
    zoomActual: '1:1',
    keyboardHint: '←/→ 키로 비교선 이동 · 마우스 휠로 확대/축소',
    touchHint: '비교선을 좌우로 드래그 · 상단 버튼으로 확대',
    panHint: '핸들로 비교선 이동 · 확대 시 화면 드래그로 이동',
    heavyDownscaleNote: (origW, origH, outW, outH, retainedPct) =>
      `${origW}×${origH}에서 ${outW}×${outH}로 축소됨(픽셀 ${retainedPct}% 유지). 확대 비교 시 적은 픽셀이 늘어나 보입니다.`,
    viewModeAligned: '주제 정렬 비교',
    viewModeSideBySide: '나란히 전체 비교',
    trimmedCompareNote: '왼쪽 원본도 동일한 자르기 영역에 맞춰 픽셀 단위로 비교합니다.',
    keptOriginalLabel: '원본 유지',
    copyImage: '이미지 복사',
    copied: '복사됨',
    download: '다운로드',
  },
}

const P1_LOCALE_MAP: Record<WorkspaceLocale, P1ToolsLocaleStrings> = {
  en: EN_P1_STRINGS,
  zh: ZH_P1_STRINGS,
  ja: JA_P1_STRINGS,
  ko: KO_P1_STRINGS,
}

export function getP1ToolsStrings(locale: WorkspaceLocale): P1ToolsLocaleStrings {
  return P1_LOCALE_MAP[locale] ?? EN_P1_STRINGS
}
