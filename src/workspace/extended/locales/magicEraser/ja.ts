/**
 * [INPUT]: depends on MagicEraserStrings from ./index
 * [OUTPUT]: exports MAGIC_ERASER_JA Japanese copy for the standalone Magic Eraser workspace (zero em/en-dashes)
 * [POS]: Japanese locale chunk for src/workspace/extended/locales/magicEraser
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { MagicEraserStrings } from './index'

export const MAGIC_ERASER_JA: MagicEraserStrings = {
  toolTitle: 'ローカルマジック消しゴム',
  privacyBadge: '100% ブラウザ内消去 · 送信ゼロ',
  uploadImage: '画像を選択',
  restoreSample: 'サンプルを試す',
  sampleActiveBadge: 'デモ画像表示中',
  dropTitle: 'スクショや写真をドロップ、または Cmd/Ctrl+V で貼り付け',
  dropHint: 'PNG・JPEG・WebP・AVIF・iPhone HEIC のローカル読み込みに対応',
  dropOverlayTitle: 'ドロップしてマジック消しゴムで開く',
  dropOverlayHint: 'サーバー送信ゼロで端末ブラウザメモリ内のみで処理します',
  heicDecoding: 'HEIC 画像をローカル変換中...',
  invalidFileError: '未対応のファイル形式です。PNG、JPEG、WebP、AVIF、HEIC 画像を選択してください。',
  decodeError: '画像のローカル読み込みに失敗しました。別のファイルでお試しください。',

  toolbarLabel: '消去ツールバー',
  modeBrush: '消去ブラシ (B)',
  modeRect: '矩形範囲消去 (R)',
  brushSizeLabel: 'ブラシサイズ',
  undo: '元に戻す',
  redo: 'やり直す',
  clearAll: 'すべてクリア',
  compareHold: '長押しで元画像',
  comparingOriginalBadge: '元画像を表示中',

  canvasAriaLabel: 'ローカルマジック消しゴム編集キャンバス',
  strokesCount: (count) => `${count} 箇所を消去済み`,
  emptyCanvasHint:
    '「消去ブラシ (B)」でなぞるか「矩形範囲消去 (R)」でドラッグすると、UI 文字・透かし・個人情報・不要物を周囲の背景やグラデーションで自然に補完します。',
  shortcutsHint:
    'ショートカット: B ブラシ · R 矩形消去 · [ / ] サイズ変更 · Space 長押しで元画像比較 · Cmd/Ctrl+Z 元に戻す',
  roiLosslessTitle: '局所 ROI ピクセル完全保持',
  roiLosslessDesc:
    '消去マスクと外周 4px のコサイン境界のみを再構成し、触れていない 2K/4K 領域のピクセルや UI 文字は 100% ビット単位で無劣化のまま維持します。',

  exportFormatLabel: '出力形式',
  qualityLabel: '画質',
  downloadBtn: '消去済み画像を保存',
  downloadingBtn: '書き出し中...',
  copyBtn: 'PNG をコピー',
  copiedBtn: 'コピー完了',
  copyError: 'このブラウザではクリップボードコピーを利用できません。ダウンロードをご利用ください。',
  exportError: 'ローカル書き出しに失敗しました。もう一度お試しください。',
  exportTrustNote: '元画像フル解像度 · EXIF 自動除去 · 透かしなし',
  openInStudio: 'Moklu Studio で開く',
}
