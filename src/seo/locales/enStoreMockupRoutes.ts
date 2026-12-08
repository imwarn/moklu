/**
 * [INPUT]: depends on StoreMockupRouteSlug and RouteCopy types from ../types.ts
 * [OUTPUT]: exports EN_STORE_MOCKUP_ROUTES containing English SEO copy and semantic spec tables for macbook-mockup and android-store-screenshots
 * [POS]: modular desktop-mockup and Android/CN store-screenshot route-copy chunk for en within src/seo/locales, spread into EN_GROWTH_ROUTES by ./enGrowthRoutes.ts to keep every file well under 800 lines
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { RouteCopy, StoreMockupRouteSlug } from '../types.ts'

export const EN_STORE_MOCKUP_ROUTES: Record<StoreMockupRouteSlug, RouteCopy> = {
  'macbook-mockup': {
    navLabel: 'MacBook Mockup',
    title: 'Free MacBook Pro, Air & Desktop Mockup Generator (Local SVG) | Moklu',
    metaDescription:
      'Place web apps, SaaS dashboards, and macOS App Store 2880x1800 screens inside MacBook Pro 16:10, MacBook Air, Studio Display, iMac 24", Chromebook, and Surface vector frames with Dark, Silver, and Gold finishes. 100% browser-local.',
    badge: 'MacBook Pro & Desktop Vectors · 16:10',
    h1: 'Free MacBook Pro, Air & Studio Display Mockup Generator',
    subtitle:
      'Frame macOS apps, dashboards, and SaaS pages inside MacBook Pro, Air, or Studio Display vectors, 100% locally.',
    specTable: {
      heading: 'Desktop & Laptop Vector Mockup Specifications',
      subheading:
        'Built-in 16:10 and 16:9 desktop hardware frames rendered with crisp browser-local vector SVG geometry.',
      columns: ['Hardware / Target', 'Screen Ratio & Dimensions', 'Vector Finish & Preset Options'],
      rows: [
        [
          'MacBook Pro / Air 16:10',
          '16:10 (2880x1800 / 2560x1600)',
          'MacBook Pro notch cutout or clean MacBook Air 16:10 bezel',
        ],
        [
          'macOS App Store 2880x1800',
          '2880x1800px (16:10 store slot)',
          '24-bit opaque PNG/JPEG export with balanced studio margins',
        ],
        [
          'Studio Display / iMac 16:9',
          '16:9 (1920x1080 / 2560x1440)',
          'Apple Studio Display 27" stand & slim-chin iMac 24" desktop frames',
        ],
        [
          'Chromebook / Surface 16:9',
          '16:9 widescreen laptop & 2-in-1',
          'Neutral Chromebook and Windows Surface frames for cross-platform SaaS',
        ],
        [
          'Dark / Silver / Gold Finishes',
          'Resolution-independent vector SVG',
          'Switch metallic Space Black, Silver, and Gold chassis finishes instantly',
        ],
      ],
    },
    steps: [
      {
        title: 'Drop or paste your desktop or SaaS screenshot',
        description:
          'Press Cmd/Ctrl+V or drop a macOS window capture, web dashboard, or 2880x1800 App Store screen straight onto the 16:10 MacBook Pro frame.',
      },
      {
        title: 'Pick laptop or desktop frame and metallic finish',
        description:
          'Switch between MacBook Pro (16:10 notch), MacBook Air (clean 16:10), Studio Display, iMac 24", Chromebook, and Surface 16:9 with Dark, Silver, or Gold finishes.',
      },
      {
        title: 'Export crisp PNG or compose hero scenes in Studio',
        description:
          'Download a watermark-free 2K PNG or 2880x1800 macOS App Store visual, or click Open in Studio to combine laptop, iPhone, and headlines on one canvas.',
      },
    ],
    highlights: [
      {
        title: 'Pure Vector SVG Chassis with Metallic Finishes',
        description:
          'Every MacBook Pro notch, hinge lip, aluminum deck, and display stand renders as crisp client-side SVG in Dark, Silver, or Gold without blurry raster templates.',
      },
      {
        title: 'macOS App Store 2880x1800 & SaaS Hero Ready',
        description:
          'Native 16:10 laptop and 16:9 desktop aspect ratios match macOS App Store submission slots, Product Hunt galleries, and wide SaaS landing page heroes.',
      },
      {
        title: 'Zero Uploads for Unreleased Desktop Builds',
        description:
          'Confidential admin dashboards, beta macOS apps, and pre-launch pricing pages stay strictly in browser RAM with zero cloud upload queues.',
      },
    ],
    faqs: [
      {
        question: 'Which laptop and desktop frames are included in the MacBook Mockup generator?',
        answer:
          'Moklu includes MacBook Pro (16:10 with notch), MacBook Air (clean 16:10), Apple Studio Display, iMac 24", Chromebook 16:9, and Surface 16:9, plus 17 phone, tablet, watch, browser, and frameless frames in the same workspace.',
      },
      {
        question: 'Can I switch between Space Black, Silver, and Gold MacBook finishes?',
        answer:
          'Yes. Every metallic laptop and desktop vector frame supports Dark, Silver, and Gold chassis finishes along with optional camera notch visibility without re-uploading your screenshot.',
      },
      {
        question: 'Does Moklu support exact 2880x1800 macOS App Store screenshots?',
        answer:
          'Yes. Open your MacBook mockup in Moklu Studio to select the macOS App Store 2880x1800 canvas format and export store-compliant 24-bit opaque PNG or JPEG slides.',
      },
      {
        question: 'Can I pair a MacBook Pro with an iPhone or iPad in the same hero banner?',
        answer:
          'Yes. Click Open in Studio to place MacBook Pro, Studio Display, iPhone 16 Pro, and iPad layers together with independent drop shadows and marketing headlines.',
      },
    ],
  },
  'android-store-screenshots': {
    navLabel: 'Android Store Screenshots',
    title: 'Android & CN App Store Screenshot Generator (Google Play, HarmonyOS, Xiaomi, OPPO, vivo) | Moklu',
    metaDescription:
      'Generate review-compliant screenshots for Google Play Console, Huawei AppGallery (HarmonyOS NEXT), Xiaomi, OPPO, and vivo with neutral CN Flagship frames, 24-bit opaque PNG/JPEG, and <1MB/<2MB auto-compression. 100% browser-local.',
    badge: 'Google Play & CN Android Stores · 9:16',
    h1: 'Android, Google Play & HarmonyOS App Store Screenshot Generator',
    subtitle:
      'Create compliant Google Play, HarmonyOS NEXT, Xiaomi, OPPO, and vivo store screenshots locally with zero uploads.',
    specTable: {
      heading: 'Google Play, HarmonyOS NEXT & China Android Store Screenshot Specs',
      subheading:
        'Official store dimensions, aspect ratios, file-size caps, and hardware-frame review rules supported in Moklu Quick Workspace and Studio.',
      columns: ['Store & Slot', 'Required Dimensions & Format', 'Review Rules & Moklu Compliance'],
      rows: [
        [
          'Google Play Phone',
          '1080x1920 (1:1 to 2:1), 24-bit opaque PNG/JPEG',
          'No alpha channel; Pixel 9 or neutral CN Flagship frame',
        ],
        [
          'Google Play Games & Tablet',
          '1920x1080 (16:9), 1200x1920 (7"), 2560x1600 (10"), 1024x500 Feature Graphic',
          'Landscape phone/tablet & Play Feature Graphic presets built into Studio',
        ],
        [
          'Google Play Wear OS',
          '480x480 (1:1) square, 24-bit PNG/JPEG',
          'Frameless UI only - hardware watch frames are prohibited by Play review',
        ],
        [
          'HarmonyOS NEXT / Huawei AppGallery',
          '1080x1920 Phone, 2000x2200 Foldable Inner, <2MB',
          'Foldable Inner canvas preset + binary-search <=2MB export ceiling',
        ],
        [
          'Xiaomi / OPPO / vivo Mainland China Stores',
          '1080x1920 opaque JPEG (OPPO <1MB / vivo <2MB)',
          'Neutral bezel-less CN Flagship frame (zero competitor/iOS chrome) + auto KB cap',
        ],
      ],
    },
    steps: [
      {
        title: 'Drop your Android or HarmonyOS screen capture',
        description:
          'Load your phone, foldable, tablet, or Wear OS capture onto the 9:16 canvas with the neutral bezel-less CN Android Flagship frame pre-selected.',
      },
      {
        title: 'Match target store frame and review rules',
        description:
          'Use the neutral CN Flagship frame for Xiaomi, OPPO, vivo, and Huawei review, Pixel 9 for Google Play, or Frameless mode for Wear OS 480x480 slots.',
      },
      {
        title: 'Export store-ready opaque PNG or <=1MB/2MB JPEG',
        description:
          'Download crisp 9:16 assets immediately, or click Open in Studio for multi-slide headlines, Foldable Inner 2000x2200, Feature Graphic 1024x500, and auto <1MB/<2MB caps.',
      },
    ],
    highlights: [
      {
        title: 'Zero Competitor or iOS Chrome Rejections',
        description:
          'Mainland China app stores (Huawei, Xiaomi, OPPO, vivo) reject screenshots containing iPhone Dynamic Islands or rival logos. Our neutral CN Flagship bezel passes cleanly.',
      },
      {
        title: '24-Bit Opaque & <1MB / <2MB Auto-Compression',
        description:
          'Studio exports strip alpha transparency for Google Play 24-bit validation and run deterministic binary-search JPEG sizing to fit OPPO (<1MB) and Huawei/vivo (<2MB) caps.',
      },
      {
        title: 'Covers Phone, Foldable, Tablet, Wear OS & Feature Graphic',
        description:
          'Switch across 1080x1920 portrait, 1920x1080 landscape games, 2000x2200 Foldable Inner, 7"/10" Android tablets, 480x480 frameless Wear OS, and 1024x500 Feature Graphics.',
      },
    ],
    faqs: [
      {
        question: 'Why do Xiaomi, OPPO, vivo, and Huawei AppGallery reject screenshots with iPhone frames?',
        answer:
          'Mainland China Android review teams enforce strict platform guidelines that reject iOS notches, Dynamic Islands, or competitor hardware branding. Moklu defaults this route to a neutral bezel-less CN Android Flagship frame to avoid review rejections.',
      },
      {
        question: 'Can I put a watch frame around Google Play Wear OS screenshots?',
        answer:
          'No. Google Play prohibits hardware watch frames, transparent corners, and marketing text overlays on Wear OS screenshots. Use Moklu Frameless mode with the 480x480 (1:1) preset to submit pure app UI.',
      },
      {
        question: 'How does Moklu meet OPPO <1MB and Huawei/vivo <2MB file size limits?',
        answer:
          'When exporting in Moklu Studio, choose the OPPO (<1MB) or Huawei/vivo (<2MB) store export preset. Moklu runs local binary-search JPEG compression to stay strictly under the byte limit while preserving sharp UI text.',
      },
      {
        question: 'Does Moklu support Google Play 24-bit opaque PNG and 1024x500 Feature Graphics?',
        answer:
          'Yes. Studio includes dedicated presets for Google Play Phone (1080x1920), Landscape Games (1920x1080), Android Tablets (7" and 10"), HarmonyOS Foldable Inner (2000x2200), and the 1024x500 Play Feature Graphic, exported as opaque 24-bit PNG or JPEG.',
      },
    ],
  },
}
