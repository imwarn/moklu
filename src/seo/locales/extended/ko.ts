/**
 * [INPUT]: depends on ExtendedLocaleBundle type from ../../types.ts
 * [OUTPUT]: exports KO_EXTENDED_LOCALE containing Korean /ko/tools/ directory UI labels and full SEO RouteCopy for tools and perler-bead-pattern-generator
 * [POS]: lazy-loaded Korean extended locale chunk within src/seo/locales/extended, dynamically imported only on /ko/tools/ and extended tool routes (eagerly loaded in SSR/Node/Vitest)
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { ExtendedLocaleBundle } from '../../types.ts'

export const KO_EXTENDED_LOCALE: ExtendedLocaleBundle = {
  code: 'ko',
  directoryUi: {
    searchPlaceholder: '작업, 포맷, 브랜드 검색 (예: 펄러비즈, MARD, HEIC, PDF, 증명사진)...',
    searchAriaLabel: 'Moklu 전체 도구 검색',
    clearSearch: '검색어 지우기',
    clearFilters: '필터 초기화',
    emptyTitle: '일치하는 로컬 도구가 없습니다',
    emptyDescription: '다른 키워드로 검색하거나 카테고리 필터를 초기화해 전체 브라우저 도구를 확인하세요.',
    resultsCountLabel: '개 도구',
    categoryAll: '전체',
    categoryExtended: '확장 · 크리에이티브',
    categoryMockups: '목업',
    categoryMergeSplit: '합치기 · 분할',
    categoryOptimizeResize: '압축 · 리사이즈',
    categoryAnnotateId: '주석 · 증명사진',
    extendedSectionHeading: '확장 · 크리에이티브 도구',
    extendedSectionSubheading:
      '펄러비즈 도안 등 취미와 창작 워크플로를 위한 전용 로컬 앱입니다. 기본 작업대 탭을 복잡하게 만들지 않고 독립 화면으로 제공합니다.',
    coreSectionHeading: '핵심 이미지 · 목업 도구',
    coreSectionSubheading:
      '스크린샷 목업, 이미지 합치기, 분할, 용량 압축, 리사이즈, 주석 그리기, 증명사진, 신분증 워터마크를 로컬에서 바로 처리하세요.',
    openToolCta: '도구 열기',
    localBadge: '100% 로컬',
    extendedBadge: '확장 도구',
    backToAllTools: '전체 도구',
    studioCardTitle: 'Moklu Studio 멀티 레이어 캔버스',
    studioCardDescription:
      '다중 기기 앱스토어 스크린샷, 헤드라인 타이포그래피, 메시 배경, 다국어 슬라이드를 Konva 편집기에서 완성하세요.',
    popularPresetsHeading: '인기 프리셋 바로가기',
  },
  routes: {
    tools: {
      navLabel: '전체 도구 디렉터리',
      title: 'Moklu 전체 로컬 이미지 · 크리에이티브 브라우저 도구 디렉터리',
      metaDescription:
        'Moklu의 모든 100% 브라우저 로컬 도구를 한곳에서 검색하세요: 펄러비즈 도안 생성기(Perler / Hama / Artkal / MARD 221), 기기 목업, 이미지 합치기, 캐러셀 분할, HEIC 압축, 증명사진, Moklu Studio.',
      badge: '전체 디렉터리 · 100% 로컬',
      h1: 'Moklu 전체 로컬 이미지 · 크리에이티브 도구',
      subtitle:
        '핵심 이미지 유틸리티부터 확장 크리에이티브 앱까지, 서버 업로드 없는 100% 브라우저 로컬 도구를 검색하고 바로 실행하세요.',
      steps: [
        {
          title: '검색어 또는 카테고리로 필터링',
          description:
            '확장·크리에이티브, 목업, 합치기·분할, 압축·리사이즈, 주석·증명사진 필터로 원하는 도구를 즉시 찾으세요.',
        },
        {
          title: '로그인 없이 브라우저에서 바로 시작',
          description:
            '각 카드를 클릭하면 용도에 맞게 미리 설정된 로컬 작업대가 열려 즉시 이미지를 처리할 수 있습니다.',
        },
        {
          title: '로컬 저장 또는 Moklu Studio 연계',
          description:
            'PNG, JPEG, WebP, 다중 페이지 A4 PDF, CSV, ZIP 파일을 로컬에 저장하거나 Moklu Studio에서 멀티 레이어로 완성하세요.',
        },
      ],
      highlights: [
        {
          title: '핵심 도구와 확장 앱의 깔끔한 분리',
          description:
            '자주 쓰는 8개 핵심 이미지 도구는 상단 탭에서 빠르게 유지하고, 펄러비즈 도안 같은 전문 앱은 전용 작업대로 제공합니다.',
        },
        {
          title: '실시간 클라이언트 검색 및 분류',
          description:
            '파일 형식, 플랫폼 규격, 비즈 브랜드 이름으로 즉시 필터링되며 검색어는 외부 서버로 전송되지 않습니다.',
        },
        {
          title: '일관된 제로 업로드 프라이버시 구조',
          description:
            '모든 핵심 및 확장 도구가 브라우저 메모리 내 HTML5 Canvas와 지연 로드 로컬 WASM으로만 실행됩니다.',
        },
      ],
      faqs: [
        {
          question: 'Moklu의 핵심 도구와 확장 도구는 어떻게 다른가요?',
          answer:
            '핵심 도구는 빠른 작업대 8개 탭에 고정된 일상 이미지 도구(목업, 합치기, 분할, 압축, 리사이즈, 주석, 증명사진, 신분증 워터마크)이며, 확장 도구는 펄러비즈 도안 생성기처럼 전용 캔버스와 도구가 필요한 크리에이티브 앱입니다.',
        },
        {
          question: '디렉터리의 확장 도구도 서버에 이미지를 업로드하지 않나요?',
          answer:
            '네. 모든 확장 도구 역시 100% 브라우저 로컬 아키텍처를 따르며 색상 매칭, A4 PDF 생성, 로컬 배경 제거 모델 모두 사용자 기기 메모리에서만 동작합니다.',
        },
        {
          question: '전체 도구 디렉터리에 있는 모든 도구가 무료인가요?',
          answer:
            '네. 핵심 이미지 도구와 확장 크리에이티브 앱 모두 회원가입 없이 무료로 로컬 처리할 수 있으며 기본 내보내기에 강제 워터마크가 없습니다.',
        },
        {
          question: '확장 도구 화면에서 전체 도구 디렉터리로 돌아가려면 어떻게 하나요?',
          answer:
            '확장 도구 상단의 "전체 도구" 링크나 헤더의 "더보기" 드롭다운 메뉴를 통해 언제든 전체 도구 디렉터리로 이동할 수 있습니다.',
        },
      ],
    },
    'perler-bead-pattern-generator': {
      navLabel: '펄러비즈 도안 생성기',
      title: '무료 펄러비즈 도안 생성기 (Perler / Hama / Artkal / MARD 221 PDF) | Moklu',
      metaDescription:
        '사진을 Perler, Hama, Artkal, MARD 221 펄러비즈 도안으로 로컬 변환하세요. OKLab 인지 색상 매칭, 로컬 배경 제거, 픽셀 브러시 편집, A/B/C/D 페그보드 분할 A4 PDF 도안 및 비즈 수량 CSV를 브라우저에서 무료 생성.',
      badge: '펄러비즈 도안 · 100% 로컬',
      h1: '무료 펄러비즈 도안 생성기 (Perler / Hama / Artkal / MARD 221)',
      subtitle:
        '사진과 일러스트를 Perler, Hama, Artkal, MARD 221 비즈 도안과 인쇄용 분할 A4 PDF로 브라우저에서 로컬 변환합니다.',
      specTable: {
        heading: '지원 비즈 브랜드 색상표 및 페그보드 규격',
        subheading:
          '4대 비즈 브랜드 공개 색상표와 OKLab 인지 색차 매칭, 품절 색상 제외 자동 치환, 멀티 보드 자동 분할을 지원합니다.',
        columns: ['비즈 브랜드', '기본 페그보드 크기', '대표 비즈 규격 및 활용'],
        rows: [
          ['Perler', '29 × 29 칸', '5mm 미디 비즈, 북미·국내 표준 정사각 펄러비즈 판'],
          ['MARD 221', '52 × 52 칸', '2.6mm 미니 비즈 (투명 H1 제외), 정밀 인물·캐릭터 픽셀 도안'],
          ['Hama', '29 × 29 칸', '5mm 미디 및 2.5mm 미니, 유럽 표준 하마비즈 컬러 팔레트'],
          ['Artkal', '52 × 52 칸', '2.6mm 미니 / 5mm 미디, 풍부한 명암 표현용 확장 색상표'],
        ],
      },
      steps: [
        {
          title: '사진 업로드 또는 내장 마스코트로 바로 시작',
          description:
            'PNG, JPEG, WebP, HEIC 이미지를 드롭하고 필요하면 원클릭 테두리 플러드필 단색 배경 제거 또는 로컬 AI 인물 누끼를 적용하세요.',
        },
        {
          title: '브랜드 팔레트·보드 크기 설정 및 픽셀 편집',
          description:
            'Perler, Hama, Artkal, MARD 221 중 선택하고 최대 색상 수 조절, 품절 색상 제외, 브러시·스포이드로 세밀하게 수정합니다.',
        },
        {
          title: '도안 PNG, 분할 A4 PDF, 수량표 CSV 내보내기',
          description:
            '입체 비즈 미리보기, 5칸 좌표 눈금과 색상 코드가 담긴 고해상도 도안 PNG, 판별 A4 PDF, BOM 비즈 수량 CSV를 로컬 저장합니다.',
        },
      ],
      highlights: [
        {
          title: 'OKLab 인지 색상 매칭 및 품절 색상 자동 대체',
          description:
            '선형 sRGB를 OKLab 공간으로 변환해 실제 비즈 색상에 정확히 매칭하며, 보유하지 않은 색상 코드를 제외하면 가장 가까운 색상으로 자동 치환합니다.',
        },
        {
          title: 'A/B/C/D 페그보드 자동 분할 및 다중 페이지 A4 PDF',
          description:
            '29×29 또는 52×52 보드 경계선과 4면 5칸 좌표 눈금, 미니맵을 표시하고 1페이지 전체 도안과 보드별 개별 A4 PDF를 한 번에 생성합니다.',
        },
        {
          title: '로컬 배경 제거와 50단계 실행 취소 픽셀 편집',
          description:
            '단색 배경 테두리 플러드필 제거와 로컬 MODNet FP16 인물 분리를 지원하며, 브러시·지우개·색상 일괄 교체와 50단계 Undo/Redo를 제공합니다.',
        },
      ],
      faqs: [
        {
          question: '어떤 비즈 브랜드 색상표를 지원하나요?',
          answer:
            'Perler, Hama, Artkal, MARD 221(투명 H1 제외) 4개 브랜드 색상표를 기본 내장했습니다. 언제든 브랜드를 전환하거나 수량표에서 품절 색상을 클릭해 제외하고 자동 대체할 수 있습니다.',
        },
        {
          question: '큰 도안을 여러 개의 페그보드로 나누어 인쇄할 수 있나요?',
          answer:
            '네. 페그보드 크기(29×29, 52×52 또는 10~64 사용자 지정)를 설정하면 자동으로 A, B, C, D 구역으로 분할됩니다. 다중 페이지 A4 PDF를 내보내면 1페이지 전체 도안과 함께 각 보드별 A4 인쇄 시트가 생성됩니다.',
        },
        {
          question: '비즈 도안으로 바꾸기 전에 사진 배경을 제거할 수 있나요?',
          answer:
            '가능합니다. 단색 배경은 원클릭 테두리 플러드필로 즉시 투명 처리할 수 있고, 복잡한 배경의 인물이나 반려동물은 서버 업로드 없는 브라우저 로컬 MODNet FP16 AI 누끼로 깔끔하게 분리할 수 있습니다.',
        },
        {
          question: '일러스트, 사진, 픽셀 아트 샘플링 모드의 차이는 무엇인가요?',
          answer:
            '일러스트 모드는 윤곽선 번짐을 줄여 선명한 라인을 유지하고, 사진 모드는 중심 가중 평균으로 자연스러운 명암을 표현하며, 픽셀 아트 모드는 각 칸의 중심 픽셀을 그대로 추출해 도트 원형을 보존합니다.',
        },
      ],
    },
  },
}
