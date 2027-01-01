/**
 * [INPUT]: depends on FilmDarkroomStrings from ./index
 * [OUTPUT]: exports FILM_DARKROOM_KO Korean UI copy for the standalone Film & Bokeh Darkroom workspace (zero em/en-dashes)
 * [POS]: Korean locale chunk for src/workspace/extended/locales/filmDarkroom
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { FilmDarkroomStrings } from './index'

export const FILM_DARKROOM_KO: FilmDarkroomStrings = {
  toolTitle: '필름 색감 · 광학 보케 · EXIF 프레임 암실',
  privacyBadge: '100% 로컬 리니어 컬러 · 업로드 제로',
  uploadImage: '사진 선택',
  restoreSample: '샘플 불러오기',
  sampleActiveBadge: '야간 스트리트 샘플',
  dropOverlayTitle: '사진을 놓아 로컬 필름 암실에서 열기',
  dropOverlayHint: '100% 브라우저 메모리에서 현상하며 저장 시 GPS 위치 정보를 완전 제거합니다',
  heicDecoding: 'iPhone HEIC 로컬 디코딩 중...',
  invalidFileError: '지원하지 않는 형식입니다. PNG, JPEG, WebP, AVIF 또는 HEIC 사진을 선택하세요.',
  decodeError: '이미지를 로컬에서 디코딩하지 못했습니다. 다른 파일을 시도해 주세요.',

  compareHold: '길게 눌러 원본 보기',
  comparingOriginalBadge: '원본 비교 중',
  resetParams: '보정 초기화',
  showDepthMap: '깊이 맵 보기',
  hideDepthMap: '사진 화면 보기',
  depthOverlayBadge: 'AI 단안 상대 깊이 맵',
  canvasAriaLabel: '인터랙티브 필름 암실 및 클릭 초점 보케 미리보기',
  focusTapHint: '사진의 원하는 위치를 클릭해 초점 평면을 이동하세요 · Space 키를 누르는 동안 원본과 비교합니다',
  exifDetectedBadge: '카메라 EXIF 자동 인식됨',

  tabFilm: '필름 · 할레이션',
  tabBokeh: '광학 보케',
  tabFrame: 'EXIF 프레임',

  filmStockHeading: '선형광 물리 필름 프리셋',
  stocks: {
    'kodak-gold': { name: 'Gold 200', subtitle: '따뜻한 황금빛 주광 네거티브' },
    'portra-soft': { name: 'Portra 400', subtitle: '부드러운 피부톤과 하이라이트 관용도' },
    'fuji-classic': { name: 'Classic 400', subtitle: '청록빛 섀도우 스트리트 다큐 톤' },
    'cine-800t': { name: 'Cine 800T', subtitle: '텅스텐 야경과 네온 레드 할레이션' },
    'tri-x-mono': { name: 'Tri-X 400', subtitle: '선예도 높은 클래식 은염 흑백' },
    none: { name: '디지털 원본', subtitle: '보케 또는 카메라 프레임만 적용' },
  },
  filmStrengthLabel: '필름 강도',
  exposureLabel: '선형 노출 보정 (EV)',
  warmthLabel: '색온도 (따뜻함/차가움)',
  halationLabel: '하이라이트 레드 할레이션',
  grainLabel: '은염 필름 그레인',
  vignetteLabel: '광학 비네팅',

  bokehModeLabel: '피사계 심도 보케 모드',
  bokehOff: '끄기',
  bokehRadial: '0MB 인물 원형',
  bokehTiltShift: '0MB 틸트시프트',
  bokehAiDepth: '로컬 AI 심도',
  bokehAmountLabel: '조리개 흐림 강도',
  focusRangeLabel: '선명 초점 범위',
  tiltAngleLabel: '틸트 평면 각도',
  aiCardTitle: '선택형 로컬 AI 단안 심도 추정 (Depth Anything V2 Small)',
  aiCardBadgeZero: '기본 0 MB 즉시 실행',
  aiCardBadgeCached: '오프라인 캐시됨',
  aiCardDesc:
    '인물 원형 및 틸트시프트 보케는 다운로드 없이 0 MB로 즉시 작동합니다. 실제 전경·배경 3D 거리에 맞춘 재초점이 필요할 때만 직접 클릭해 로컬 심도 모델(약 27 MB)을 활성화하세요.',
  aiDownloadBtn: 'AI 심도 모델 다운로드 및 활성화 (~27 MB)',
  aiEnableCachedBtn: '캐시된 AI 심도 사용',
  aiDownloadingLabel: '로컬 심도 모델 분할 다운로드 및 검증 중...',
  aiCancelBtn: '취소',
  aiClearCacheBtn: 'AI 캐시 비우기',
  aiUnavailableHint:
    '/models/ 경로에 Depth Anything V2 분할 파일이 아직 없어 0 MB 기하 광학 보케를 유지합니다.',

  frameStyleLabel: 'SNS · 갤러리 프레임 스타일',
  frameStyles: {
    none: '프레임 없음',
    'gallery-bottom': '하단 카메라 서명 바',
    polaroid: '폴라로이드 카드',
    'cinema-matte': '4면 갤러리 매트 액자',
  },
  framePaperLabel: '인화지 배경 색상',
  framePapers: {
    'paper-cream': '뮤지엄 웜 크림',
    'pure-white': '갤러리 퓨어 화이트',
    'obsidian-dark': '다크룸 옵시디언',
  },
  cameraTitleLabel: '카메라 모델 · 필름 표기',
  specsLineLabel: '조리개 · 셔터 · ISO 정보',
  dateStampLabel: '촬영 날짜 스탬프',
  showDateToggle: '날짜 표시',
  frameGpsSafeHint:
    '카메라 기종과 노출 정보만 로컬 메모리에서 읽어 프레임에 표시하며, 저장 파일에서는 원본 GPS 위치 좌표를 100% 제거합니다.',

  exportFormatLabel: '내보내기 형식',
  qualityLabel: '화질',
  downloadBtn: '고화질 사진 저장',
  downloadingBtn: '현상 중...',
  copyBtn: 'PNG 복사',
  copiedBtn: '복사됨',
  copyError: '현재 브라우저에서 클립보드 복사를 사용할 수 없습니다. 저장 버튼을 이용해 주세요.',
  exportError: '로컬 내보내기에 실패했습니다. 다시 시도해 주세요.',
  exportTrustNote: '원본 해상도 유지 · GPS 완전 제거 · 워터마크 없음',
  openInStudio: 'Moklu Studio에서 열기',
}
