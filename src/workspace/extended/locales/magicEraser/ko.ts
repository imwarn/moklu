/**
 * [INPUT]: depends on MagicEraserStrings from ./index
 * [OUTPUT]: exports MAGIC_ERASER_KO Korean copy for the standalone Magic Eraser workspace (zero em/en-dashes)
 * [POS]: Korean locale chunk for src/workspace/extended/locales/magicEraser
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { MagicEraserStrings } from './index'

export const MAGIC_ERASER_KO: MagicEraserStrings = {
  toolTitle: '로컬 매직 지우개',
  privacyBadge: '100% 로컬 흔적 없는 지우기 · 업로드 제로',
  uploadImage: '이미지 선택',
  restoreSample: '샘플 불러오기',
  sampleActiveBadge: '인터랙티브 샘플',
  dropTitle: '스크린샷이나 사진을 드롭하거나 Cmd/Ctrl+V로 붙여넣기',
  dropHint: 'PNG, JPEG, WebP, AVIF 및 iPhone HEIC 로컬 디코딩 지원',
  dropOverlayTitle: '이미지를 놓아 매직 지우개에서 열기',
  dropOverlayHint: '서버 업로드 없이 브라우저 메모리에서 100% 로컬 처리됩니다',
  heicDecoding: 'HEIC 이미지를 로컬에서 변환 중...',
  invalidFileError: '지원하지 않는 형식입니다. PNG, JPEG, WebP, AVIF 또는 HEIC 파일을 선택하세요.',
  decodeError: '이미지를 로컬에서 읽지 못했습니다. 다른 파일로 시도해 주세요.',

  toolbarLabel: '매직 지우개 도구 모음',
  modeBrush: '지우개 브러시 (B)',
  modeRect: '사각 영역 지우기 (R)',
  brushSizeLabel: '브러시 크기',
  undo: '실행 취소',
  redo: '다시 실행',
  clearAll: '전체 초기화',
  compareHold: '길게 눌러 원본 비교',
  comparingOriginalBadge: '원본 비교 중',

  canvasAriaLabel: '로컬 매직 지우개 인터랙티브 캔버스',
  strokesCount: (count) => `${count}곳 지움 완료`,
  emptyCanvasHint:
    '지우개 브러시(B)로 문지르거나 사각 영역 지우기(R)로 드래그해 UI 텍스트, 계정 정보, 워터마크, 불필요한 요소를 주변 배경과 그라디언트로 자연스럽게 복원하세요.',
  shortcutsHint:
    '단축키: B 브러시 · R 사각 영역 · [ / ] 크기 조절 · Space 길게 눌러 원본 비교 · Cmd/Ctrl+Z 실행 취소',
  roiLosslessTitle: '부분 ROI 무손실 픽셀 보존',
  roiLosslessDesc:
    '지운 마스크와 외곽 4px 코사인 페더링 경계만 복원하며, 건드리지 않은 2K/4K 원본 픽셀과 선명한 글자는 100% 비트 단위로 그대로 유지됩니다.',

  exportFormatLabel: '출력 포맷',
  qualityLabel: '품질',
  downloadBtn: '깔끔한 이미지 다운로드',
  downloadingBtn: '렌더링 중...',
  copyBtn: 'PNG 복사',
  copiedBtn: '복사됨',
  copyError: '현재 브라우저에서 클립보드 복사를 사용할 수 없습니다. 다운로드를 이용해 주세요.',
  exportError: '로컬 내보내기에 실패했습니다. 다시 시도해 주세요.',
  exportTrustNote: '원본 전체 해상도 · EXIF 자동 제거 · 워터마크 없음',
  openInStudio: 'Moklu Studio에서 열기',
}
