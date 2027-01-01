/**
 * [INPUT]: depends on FilmDarkroomStrings from ./index
 * [OUTPUT]: exports FILM_DARKROOM_JA Japanese UI copy for the standalone Film & Bokeh Darkroom workspace (zero em/en-dashes)
 * [POS]: Japanese locale chunk for src/workspace/extended/locales/filmDarkroom
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { FilmDarkroomStrings } from './index'

export const FILM_DARKROOM_JA: FilmDarkroomStrings = {
  toolTitle: 'フィルム色彩＆光学ボケ・EXIFフレーム暗室',
  privacyBadge: '完全ローカル線形色処理 · 送信ゼロ',
  uploadImage: '写真を選択',
  restoreSample: 'サンプルに戻す',
  sampleActiveBadge: '夜景ストリートサンプル',
  dropOverlayTitle: 'ドロップしてローカル暗室で開く',
  dropOverlayHint: '100% ブラウザメモリ内で現像し、書き出し時に GPS 位置情報を完全除去',
  heicDecoding: 'iPhone HEIC をローカル変換中...',
  invalidFileError: '未対応のファイル形式です。PNG・JPEG・WebP・AVIF・HEIC を選択してください。',
  decodeError: '画像のローカル読み込みに失敗しました。別のファイルをお試しください。',

  compareHold: '長押しで元画像',
  comparingOriginalBadge: '元画像を表示中',
  resetParams: '設定をリセット',
  showDepthMap: '深度マップ表示',
  hideDepthMap: '写真表示へ戻す',
  depthOverlayBadge: 'AI 単眼相対深度マップ',
  canvasAriaLabel: 'インタラクティブフィルム現像およびクリックピント調整キャンバス',
  focusTapHint: '写真上の任意の場所をクリックしてピント位置を移動 · Space 長押しで元画像と比較',
  exifDetectedBadge: 'カメラ EXIF 自動読取済',

  tabFilm: 'フィルム＆ハレーション',
  tabBokeh: '光学ボケ',
  tabFrame: 'EXIF フレーム',

  filmStockHeading: 'シーンリニア物理フィルム銘柄',
  stocks: {
    'kodak-gold': { name: 'Gold 200', subtitle: '暖かな琥珀色のデイライト' },
    'portra-soft': { name: 'Portra 400', subtitle: '柔らかな肌色と豊かな階調' },
    'fuji-classic': { name: 'Classic 400', subtitle: '青緑の陰影が映える街角トーン' },
    'cine-800t': { name: 'Cine 800T', subtitle: '夜景タングステンと赤色ハレーション' },
    'tri-x-mono': { name: 'Tri-X 400', subtitle: '高鮮鋭な銀塩モノクローム' },
    none: { name: 'ニュートラル', subtitle: '元のデジタル色（ボケ・枠のみ適用）' },
  },
  filmStrengthLabel: 'フィルム適用量',
  exposureLabel: 'リニア露出補正 (EV)',
  warmthLabel: '色温度（暖色・寒色）',
  halationLabel: '赤層ハレーション発光',
  grainLabel: '銀塩フィルム粒子',
  vignetteLabel: '周辺減光（ビネット）',

  bokehModeLabel: '被写界深度ボケモード',
  bokehOff: 'オフ',
  bokehRadial: '0MB ポートレート',
  bokehTiltShift: '0MB チルトシフト',
  bokehAiDepth: 'ローカル AI 深度',
  bokehAmountLabel: '絞りボケ強度',
  focusRangeLabel: '合焦レンジ',
  tiltAngleLabel: 'チルト角度',
  aiCardTitle: '任意ローカル AI 単眼深度推定（Depth Anything V2 Small）',
  aiCardBadgeZero: '標準 0 MB 通信ゼロ',
  aiCardBadgeCached: 'オフライン保存済',
  aiCardDesc:
    'ポートレート円形ボケとチルトシフトは 0 MB で即時動作します。前後の立体距離に応じた再フォーカスを行う場合のみ、手動クリックでローカル深度モデル（約 27 MB）を有効化できます。',
  aiDownloadBtn: 'AI 深度モデルを取得して有効化 (~27 MB)',
  aiEnableCachedBtn: 'キャッシュ済 AI 深度を使う',
  aiDownloadingLabel: 'ローカル深度モデルを分割取得・検証中...',
  aiCancelBtn: 'キャンセル',
  aiClearCacheBtn: 'キャッシュ削除',
  aiUnavailableHint:
    '/models/ に Depth Anything V2 分割ファイルが未配置のため、0 MB 幾何光学ボケを維持しています。',

  frameStyleLabel: 'ギャラリー＆SNS フレーム様式',
  frameStyles: {
    none: 'フレームなし',
    'gallery-bottom': '下部カメラ署名バー',
    polaroid: 'インスタントフォト枠',
    'cinema-matte': '四辺ギャラリーマット枠',
  },
  framePaperLabel: '台紙ペーパー質感',
  framePapers: {
    'paper-cream': 'ミュージアムクリーム紙',
    'pure-white': 'ギャラリーピュアホワイト',
    'obsidian-dark': 'ダークルームブラック',
  },
  cameraTitleLabel: 'カメラ機種名・フィルム表記',
  specsLineLabel: '絞り・シャッター・ISO 表記',
  dateStampLabel: '撮影日スタンプ',
  showDateToggle: '日付を表示',
  frameGpsSafeHint:
    'カメラ名と露出値のみをローカルメモリで読み取り、書き出し画像からは GPS 座標メタデータを 100% 除去します。',

  exportFormatLabel: '書き出し形式',
  qualityLabel: '画質',
  downloadBtn: '高解像度で保存',
  downloadingBtn: '現像中...',
  copyBtn: 'PNG コピー',
  copiedBtn: 'コピー完了',
  copyError: 'このブラウザではクリップボードコピーが利用できません。保存ボタンをご利用ください。',
  exportError: 'ローカル書き出しに失敗しました。もう一度お試しください。',
  exportTrustNote: '元解像度出力 · GPS 完全除去 · 透かしなし',
  openInStudio: 'Moklu Studio で開く',
}
