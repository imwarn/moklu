/**
 * [INPUT]: depends on StoreMockupRouteSlug and RouteCopy types from ../types.ts
 * [OUTPUT]: exports KO_STORE_MOCKUP_ROUTES containing Korean SEO copy and semantic spec tables for macbook-mockup and android-store-screenshots
 * [POS]: modular desktop-mockup and Android/CN store-screenshot route-copy chunk for ko within src/seo/locales, spread into KO_GROWTH_ROUTES by ./koGrowthRoutes.ts to keep every file well under 800 lines
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { RouteCopy, StoreMockupRouteSlug } from '../types.ts'

export const KO_STORE_MOCKUP_ROUTES: Record<StoreMockupRouteSlug, RouteCopy> = {
  'macbook-mockup': {
    navLabel: 'MacBook 목업',
    title: '무료 MacBook Pro · Air & 데스크톱 목업 생성기 (로컬 벡터 SVG) | Moklu',
    metaDescription:
      'SaaS 대시보드와 macOS App Store 2880x1800 화면을 MacBook Pro 16:10 노치, MacBook Air, Studio Display, iMac 24", Chromebook, Surface 벡터 프레임에 담으세요. Dark/Silver/Gold 마감 지원, 100% 브라우저 로컬 렌더링.',
    badge: 'MacBook Pro & 데스크톱 벡터 · 16:10',
    h1: 'MacBook Pro · Air & Studio Display 목업 생성기',
    subtitle:
      'macOS 앱, 대시보드, SaaS 페이지를 MacBook Pro·Air·Studio Display 벡터 프레임에 100% 로컬로 배치하세요.',
    specTable: {
      heading: '데스크톱 & 노트북 벡터 목업 규격표',
      subheading:
        '브라우저 로컬 벡터 SVG로 선명하게 렌더링되는 16:10 및 16:9 데스크톱 하드웨어 프리셋입니다.',
      columns: ['기기 / 대상', '화면 비율 및 규격', '벡터 마감 및 프리셋 옵션'],
      rows: [
        [
          'MacBook Pro / Air 16:10',
          '16:10 (2880x1800 / 2560x1600)',
          'MacBook Pro 16:10 노치 베젤 및 깔끔한 MacBook Air 16:10 프레임',
        ],
        [
          'macOS App Store 2880x1800',
          '2880x1800px (16:10 스토어 규격)',
          '24비트 불투명 PNG/JPEG 출력과 균형 잡힌 스튜디오 여백 지원',
        ],
        [
          'Studio Display / iMac 16:9',
          '16:9 (1920x1080 / 2560x1440)',
          'Studio Display 27" 스탠드 및 iMac 24" 일체형 데스크톱 프레임',
        ],
        [
          'Chromebook / Surface 16:9',
          '16:9 와이드 노트북 & 2-in-1',
          'Google Play Chromebook 및 Windows SaaS 데모용 중립 16:9 프레임',
        ],
        [
          'Dark / Silver / Gold 메탈 마감',
          '해상도 독립형 벡터 SVG 렌더링',
          '다크·실버·골드 알루미늄 마감과 노치/카메라 컷아웃 즉시 전환',
        ],
      ],
    },
    steps: [
      {
        title: '데스크톱 또는 SaaS 스크린샷 붙여넣기',
        description:
          'Cmd/Ctrl+V로 붙여넣거나 macOS 앱 창, 웹 대시보드, 2880x1800 캡처를 MacBook Pro 16:10 캔버스에 드롭하세요.',
      },
      {
        title: '노트북·모니터 프레임과 메탈 마감 선택',
        description:
          'MacBook Pro(16:10 노치), MacBook Air(클린 16:10), Studio Display, iMac 24", Chromebook, Surface 16:9와 Dark/Silver/Gold 마감을 고릅니다.',
      },
      {
        title: '무워터마크 PNG 저장 또는 Studio 히어로 제작',
        description:
          '선명한 2K PNG를 즉시 다운로드하거나 Moklu Studio에서 2880x1800 macOS 스토어 이미지와 멀티 기기 배너를 완성하세요.',
      },
    ],
    highlights: [
      {
        title: '선명한 벡터 SVG 바디와 3종 메탈 마감',
        description:
          '노치, 힌지, 알루미늄 하판과 스탠드를 모두 로컬 SVG로 그려 Dark·Silver·Gold 마감에서도 픽셀 번짐이 전혀 없습니다.',
      },
      {
        title: 'macOS App Store 2880x1800 & SaaS 랜딩 최적화',
        description:
          '16:10 노트북과 16:9 데스크톱 비율이 Mac 앱스토어 심사 슬롯, 프로덕트 헌트, 와이드 SaaS 히어로 영역에 정확히 맞습니다.',
      },
      {
        title: '미공개 데스크톱 빌드 100% 로컬 보안',
        description:
          '사내 어드민 대시보드나 출시 전 macOS 베타 화면이 서버로 전송되지 않고 기기 브라우저 메모리에서만 렌더링됩니다.',
      },
    ],
    faqs: [
      {
        question: 'MacBook 목업 도구에서 어떤 노트북과 데스크톱 프레임을 지원하나요?',
        answer:
          'MacBook Pro(16:10 노치), MacBook Air(16:10), Studio Display, iMac 24", Chromebook 16:9, Surface 16:9를 포함해 같은 작업 공간에서 총 23종 기기 및 브라우저 프레임을 즉시 전환할 수 있습니다.',
      },
      {
        question: 'Dark, Silver, Gold 메탈 바디 색상을 바꿀 수 있나요?',
        answer:
          '네. 스크린샷을 다시 불러오지 않고도 다크·실버·골드 메탈 마감과 상단 노치/카메라 표시 옵션을 클릭 한 번으로 비교할 수 있습니다.',
      },
      {
        question: 'macOS App Store 공식 2880x1800 스크린샷도 만들 수 있나요?',
        answer:
          '네. Moklu Studio에서 macOS App Store 2880x1800 캔버스 규격을 선택하면 심사 기준에 맞는 24비트 불투명 PNG 또는 JPEG로 내보낼 수 있습니다.',
      },
      {
        question: 'MacBook Pro와 iPhone·iPad를 한 장의 히어로 배너에 같이 배치할 수 있나요?',
        answer:
          '네. Studio에서 열기를 누르면 멀티 레이어 캔버스에 MacBook Pro, Studio Display, iPhone 16 Pro, iPad와 헤드라인을 함께 구성할 수 있습니다.',
      },
    ],
  },
  'android-store-screenshots': {
    navLabel: '안드로이드 스토어 스크린샷',
    title: '안드로이드 & 중화권 앱스토어 스크린샷 생성기 (Google Play · HarmonyOS · Xiaomi · OPPO · vivo) | Moklu',
    metaDescription:
      'Google Play Console, 화웨이 AppGallery(HarmonyOS NEXT), 샤오미, OPPO, vivo 심사 기준에 맞는 스토어 스크린샷을 제작하세요. 중립 베젤리스 CN 플래그십 프레임, 24비트 불투명 PNG/JPEG, <1MB/<2MB 자동 압축을 100% 로컬 지원.',
    badge: 'Google Play & 안드로이드 스토어 · 9:16',
    h1: 'Google Play · HarmonyOS · 안드로이드 스토어 스크린샷 생성기',
    subtitle:
      'Google Play, HarmonyOS NEXT, 샤오미, OPPO, vivo 심사 규격에 맞는 스토어 스크린샷을 업로드 없이 로컬 완성하세요.',
    specTable: {
      heading: 'Google Play · HarmonyOS NEXT · 중국 안드로이드 스토어 규격표',
      subheading:
        '주요 안드로이드 스토어의 해상도, 비율, 용량 제한 및 하드웨어 프레임 심사 규정을 한눈에 확인하세요.',
      columns: ['스토어 및 슬롯', '권장 해상도 및 파일 형식', '심사 규정 및 Moklu 준수 기능'],
      rows: [
        [
          'Google Play 스마트폰',
          '1080x1920 (비율 1:1~2:1), 24비트 불투명 PNG/JPEG',
          '투명 알파 금지. Pixel 9 및 중립 CN 플래그십 프레임 지원',
        ],
        [
          'Google Play 게임 & 태블릿',
          '1920x1080 (16:9 가로), 1200x1920 (7"), 2560x1600 (10"), 1024x500 그래픽 이미지',
          'Studio에 가로 게임·7"/10" 태블릿·1024x500 Feature Graphic 내장',
        ],
        [
          'Google Play Wear OS',
          '480x480 (1:1 정사각형), 24비트 PNG/JPEG',
          '프레임리스 UI 필수 - 워치 하드웨어 프레임 삽입은 심사 금지',
        ],
        [
          'HarmonyOS NEXT / 화웨이 AppGallery',
          '1080x1920 스마트폰, 2000x2200 폴더블 내부 화면, <2MB',
          '폴더블 내부 화면 캔버스 프리셋 + <=2MB 자동 압축 지원',
        ],
        [
          'Xiaomi / OPPO / vivo 중국 본토 스토어',
          '1080x1920 불투명 JPEG (OPPO <1MB / vivo <2MB)',
          '경쟁사·iOS 요소 없는 중립 베젤리스 CN 플래그십 프레임 + 자동 KB 제한',
        ],
      ],
    },
    steps: [
      {
        title: '안드로이드 또는 HarmonyOS 앱 화면 캡처 불러오기',
        description:
          '폰, 폴더블, 태블릿, Wear OS 캡처를 9:16 캔버스에 드롭하세요. 심사 충돌이 없는 중립 CN 안드로이드 플래그십 프레임이 기본 적용됩니다.',
      },
      {
        title: '스토어별 프레임 및 심사 규칙 맞추기',
        description:
          '샤오미·OPPO·vivo·화웨이는 중립 CN 플래그십 프레임을, Google Play는 Pixel 9을, Wear OS 480x480은 프레임리스 모드를 선택하세요.',
      },
      {
        title: '24비트 불투명 PNG 또는 <=1MB/2MB JPEG 저장',
        description:
          '1080x1920 이미지를 즉시 저장하거나 Studio에서 멀티 슬라이드 문구, 2000x2200 폴더블, 1024x500 그래픽과 자동 용량 제한을 적용하세요.',
      },
    ],
    highlights: [
      {
        title: '타사 기기 · iOS 프레임으로 인한 심사 반려 방지',
        description:
          '화웨이·샤오미·OPPO·vivo 스토어는 아이폰 다이나믹 아일랜드나 경쟁사 외형이 들어가면 반려됩니다. 중립 베젤리스 CN 프레임으로 안전하게 통과하세요.',
      },
      {
        title: '24비트 불투명 출력 & OPPO <1MB / 화웨이·vivo <2MB 자동 압축',
        description:
          'Studio 내보내기 시 투명 채널을 제거하고 이진 탐색 JPEG 압축으로 1MB·2MB 용량 상한 안에 선명하게 맞춥니다.',
      },
      {
        title: '폰 · 폴더블 · 태블릿 · Wear OS · Feature Graphic 올인원',
        description:
          '1080x1920 세로형은 물론 1920x1080 가로 게임, 2000x2200 폴더블 내부, 7"/10" 태블릿, 480x480 프레임리스 워치, 1024x500 그래픽까지 지원합니다.',
      },
    ],
    faqs: [
      {
        question: '샤오미, OPPO, vivo, 화웨이 AppGallery에서 아이폰 프레임을 쓰면 왜 반려되나요?',
        answer:
          '중국 본토 안드로이드 스토어 심사 기준은 iOS 노치, 다이나믹 아일랜드 및 경쟁 브랜드 기기 외형 노출을 엄격히 금지합니다. 이 페이지는 브랜드 중립 베젤리스 CN 플래그십 프레임을 기본 적용해 반려를 방지합니다.',
      },
      {
        question: 'Google Play Wear OS 스크린샷에 시계 하드웨어 프레임을 씌워도 되나요?',
        answer:
          '아니요. Google Play 정책상 Wear OS 스크린샷에는 워치 하드웨어 프레임, 투명 모서리, 홍보 문구 오버레이가 금지되어 있습니다. Moklu 프레임리스 모드와 480x480(1:1) 규격으로 순수 앱 UI만 제출하세요.',
      },
      {
        question: 'OPPO 1MB 미만, 화웨이·vivo 2MB 미만 용량 제한은 어떻게 맞추나요?',
        answer:
          'Moklu Studio 내보내기에서 OPPO(<1MB) 또는 화웨이/vivo(<2MB) 스토어 옵션을 선택하면 로컬 이진 탐색 JPEG 압축이 선명도를 유지하면서 제한 용량 이하로 자동 저장합니다.',
      },
      {
        question: 'Google Play 1024x500 Feature Graphic과 2000x2200 폴더블 화면도 지원하나요?',
        answer:
          '네. Moklu Studio에 내장된 18종 스토어 캔버스 프리셋에서 Google Play 폰·가로 게임·7"/10" 태블릿·1024x500 그래픽과 HarmonyOS 2000x2200 폴더블 내부 규격을 바로 선택할 수 있습니다.',
      },
    ],
  },
}
