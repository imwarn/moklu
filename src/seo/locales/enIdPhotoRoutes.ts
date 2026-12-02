/**
 * [INPUT]: depends on IdPhotoRouteSlug and RouteCopy types from ../types.ts
 * [OUTPUT]: exports EN_ID_PHOTO_ROUTES containing English SEO copy and semantic specTables for passport-photo-maker (300 DPI global size reference), id-photo-background-changer (backdrop color compliance), and id-photo-print-sheet (4x6 cost & spec comparison)
 * [POS]: modular ID-photo route-copy chunk for en within src/seo/locales, spread into EN_GROWTH_ROUTES by ./enGrowthRoutes.ts to keep every file well under 800 lines
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { IdPhotoRouteSlug, RouteCopy } from '../types.ts'

export const EN_ID_PHOTO_ROUTES: Record<IdPhotoRouteSlug, RouteCopy> = {
  'passport-photo-maker': {
    navLabel: 'Passport & ID Photo Maker',
    title: 'Free Local Passport & ID Photo Maker (2x2 US, 35x45mm Visa, No Upload) | Moklu',
    metaDescription:
      'Create compliant US 2x2 inch passport photos, 35x45mm Schengen/UK/JP/KR visa photos, and 1-inch/2-inch ID photos 100% locally in your browser using MODNet FP16. Zero server uploads.',
    badge: '100% Local AI · 2x2 & 35x45mm',
    h1: 'Free Local Passport & ID Photo Maker',
    subtitle:
      'Turn any well-lit portrait into an exact 2x2 inch US passport photo, 35x45mm Schengen or UK visa photo, or 1-inch/2-inch ID photo right inside your browser tab using local MODNet FP16 matting, Guided Filter hair refinement, and zero server uploads.',
    specTable: {
      heading: 'Official Global Passport & ID Photo Size Reference (300 DPI)',
      subheading:
        'Built-in 300 DPI pixel dimensions and physical measurements verified for government, visa, and resume portals.',
      columns: ['Preset Standard', 'Physical Size', '300 DPI Pixels', 'Common Uses'],
      rows: [
        ['US Passport & Visa', '2x2 in (51x51 mm)', '600x600 px', 'US passport, DS-160, DV Lottery, India OCI'],
        ['Schengen / UK / AU / JP / KR', '35x45 mm', '413x531 px', 'EU Schengen visa, UK/AU/JP/KR passports, My Number'],
        ['JP & KR Resume ID', '30x40 mm', '354x472 px', 'Japanese rirekisho, Korean half-card resume & IDs'],
        ['China 1-Inch', '25x35 mm', '295x413 px', 'Driver license, student ID, exam & HR onboarding'],
        ['China 2-Inch', '35x49 mm', '413x579 px', 'Marriage registration, qualifications, pension cards'],
      ],
    },
    steps: [
      {
        title: 'Drop or paste a front-facing portrait',
        description:
          'Load a clear JPG, PNG, WebP, or HEIC headshot taken against any wall. The photo stays strictly in browser RAM and never uploads to a remote server.',
      },
      {
        title: 'Pick official size, backdrop, and framing',
        description:
          'Choose US 2x2 in (600x600px), Schengen/UK/JP/KR 35x45mm, 30x40mm, 1-inch, 2-inch, or custom mm/px, verify head height with the live guide overlay, and pick White, Blue, Red, or Gray.',
      },
      {
        title: 'Export single JPG/PNG, Trio ZIP, or print sheet',
        description:
          'Download a crisp 300 DPI digital file, lock an exact exam upload size (<=30KB/50KB/100KB/200KB), or switch to a 4x6 inch (4R) / A4 print sheet with zero watermarks.',
      },
    ],
    highlights: [
      {
        title: 'Zero Hair Halo with Guided Filter & Color Decontamination',
        description:
          'Local MODNet FP16 matting pairs with Guided Filter alpha refinement and foreground color decontamination so fine hair strands stay natural without colored fringe.',
      },
      {
        title: 'Exact Official Pixel & Millimeter Presets + Exam KB Caps',
        description:
          'Built-in 300 DPI dimensions for US 2x2 in, 35x45mm visa/passport, 30x40mm resume, and 1-inch/2-inch IDs, plus deterministic binary-search JPG compression for strict portal KB limits.',
      },
      {
        title: '100% Private & Official-Compliance First',
        description:
          'All ONNX WASM inference runs locally on your device. Moklu preserves your real facial geometry and real clothing without AI face reshaping or fake suit overlays that trigger rejections.',
      },
    ],
    faqs: [
      {
        question: 'Are my face and passport photos ever uploaded to a cloud server?',
        answer:
          'Never. Moklu runs the 12.4 MB MODNet FP16 ONNX model directly inside your browser via WebAssembly and caches the model locally. Your portrait pixels stay strictly in device RAM and work offline once cached.',
      },
      {
        question: 'Which passport, visa, and ID photo dimensions are supported?',
        answer:
          'Presets cover US Passport & Visa (2x2 in / 600x600px), Schengen/UK/Australia/Japan/Korea Passport (35x45mm / 413x531px), Resume (30x40mm), China 1-inch (25x35mm / 295x413px) and 2-inch (35x49mm / 413x579px), plus custom mm or px dimensions at 300 DPI.',
      },
      {
        question: 'How does Moklu avoid jagged edges or white halos around hair?',
        answer:
          'After MODNet predicts the portrait alpha matte, Moklu runs an edge-preserving Guided Filter and foreground color decontamination pass that removes old background color spill from semi-transparent hair strands before compositing onto the new backdrop.',
      },
      {
        question: 'Can I compress my digital passport photo below 50KB or 200KB for online portals?',
        answer:
          'Yes. Turn on the Target-KB cap (30KB, 50KB, 100KB, 200KB, or custom) and Moklu runs a deterministic binary search on JPEG quality so the exported file fits strict government or exam portal byte limits while keeping maximum facial clarity.',
      },
      {
        question: 'Why does Moklu not include AI beauty filters or synthetic suit swapping?',
        answer:
          'Government passport agencies, visa centers, and biometric exam systems reject altered facial geometry, smoothed skin texture, and pasted AI clothing. Keeping your real face and real attire ensures your photo passes automated and human compliance checks.',
      },
    ],
  },
  'id-photo-background-changer': {
    navLabel: 'ID Photo Background Changer',
    title: 'ID Photo Background Changer (White, Blue, Red, Zero Hair Halo) | Moklu',
    metaDescription:
      'Change ID and passport photo backgrounds to pure White, Civil Blue, Red, Gray, or resume gradient 100% locally in your browser. Zero hair halo, 1-click White/Blue/Red Trio ZIP.',
    badge: 'White · Blue · Red · Zero Halo',
    h1: 'ID Photo Background Changer with Zero Hair Halo',
    subtitle:
      'Swap any home wall or studio backdrop on your ID photo to compliant White, Civil Blue, Red, Gray, or a subtle resume gradient locally in your browser, or export a 1-click White/Blue/Red Trio ZIP.',
    specTable: {
      heading: 'Official ID Backdrop Colors & Compliance Rules',
      subheading:
        'Pick the exact hex backdrop required by passport offices, visa centers, exam portals, and HR teams.',
      columns: ['Backdrop Preset', 'HEX Color', 'Accepted Applications', 'Compliance Tip'],
      rows: [
        ['Pure White', '#FFFFFF', 'US passport & DS-160, Schengen/UK/JP/KR passports, national IDs', 'Wear dark or mid-tone clothing to avoid blending with white'],
        ['Civil Blue', '#438EDB', 'Graduate/civil exams, corporate badges, resume & social security IDs', 'Avoid navy or bright blue shirts that merge with the backdrop'],
        ['Official Red', '#D92B2B', 'Marriage certificates, insurance records, specific Asian visa forms', 'Keep hair edges clean via color decontamination to prevent red spill'],
        ['Neutral Gray / Resume Gradient', '#E5E7EB', 'UK/EU light-gray passport options, LinkedIn & corporate resumes', 'Use solid light gray for biometric portals; save gradients for resumes'],
      ],
    },
    steps: [
      {
        title: 'Load your portrait or existing ID photo',
        description:
          'Drop a casual phone portrait or an older ID photo that already has a blue or red backdrop. Everything executes in browser memory with zero uploads.',
      },
      {
        title: 'Choose AI cutout or Pure-Backdrop instant swap',
        description:
          'Use local MODNet FP16 AI matting for complex home backgrounds, or switch to Pure-Backdrop mode for instant zero-model swaps on existing studio photos.',
      },
      {
        title: 'Fine-tune hair edges and export single or Trio ZIP',
        description:
          'Adjust edge shift, feathering, and color decontamination in real time, then download one backdrop or bundle White, Blue, and Red copies together in a 1-click Trio ZIP.',
      },
    ],
    highlights: [
      {
        title: 'Foreground Color Decontamination Eliminates Halo Fringe',
        description:
          'When converting a blue or red ID photo to pure white, standard cutout tools leave colored outlines in hair. Moklu decontaminates foreground edge pixels so strands blend cleanly.',
      },
      {
        title: '1-Click White, Blue & Red Trio ZIP Pack',
        description:
          'Generate matching pure White, Civil Blue, and Red versions from one framing and save all three in a single local ZIP archive for passports, HR onboarding, and exams.',
      },
      {
        title: 'Dual Engine: Local AI Matting + Pure-Backdrop Mode',
        description:
          'Run 100% local MODNet FP16 for cluttered rooms, or switch to instant Pure-Backdrop chroma extraction when swapping an already uniform studio background.',
      },
    ],
    faqs: [
      {
        question: 'Can I change a blue or red ID photo background to pure white without a colored halo?',
        answer:
          'Yes. Moklu estimates the original background color and applies foreground color decontamination along semi-transparent hair and shoulder edges before placing your portrait on pure #FFFFFF white.',
      },
      {
        question: 'What is included in the 1-click White/Blue/Red Trio ZIP export?',
        answer:
          'With one click, Moklu renders your exact cropped portrait at your chosen ID size against pure White, Civil Blue, and Red backgrounds and packages all three high-resolution files locally into one ZIP archive.',
      },
      {
        question: 'When should I use Pure-Backdrop mode instead of AI Matting mode?',
        answer:
          'Use AI Matting (MODNet FP16) for everyday rooms, doors, or uneven walls. Use Pure-Backdrop mode when your source photo already has a clean, solid studio background and you want instant processing without waiting for the local AI model.',
      },
      {
        question: 'Does changing the background alter my face, glasses, or clothing?',
        answer:
          'No. Only the background region outside the guided alpha matte is replaced. Your original facial features, skin tones, and real clothing remain untouched for official ID compliance.',
      },
    ],
  },
  'id-photo-print-sheet': {
    navLabel: '4x6 ID Photo Print Sheet',
    title: 'Free 4x6 Passport Photo Print Sheet Maker (Save $16) | Moklu',
    metaDescription:
      'Tile 6 official 2x2 inch passport photos onto a single 4x6 inch 300 DPI sheet (or 35x45mm / A4). Print at CVS, Walgreens, or Walmart for ~$0.40 instead of paying $16.',
    badge: '4x6" @ 300 DPI · 6x (2x2") · JPEG/PNG/PDF',
    h1: 'Free 4x6 Passport Photo Print Sheet',
    subtitle:
      'Stop paying $16 at drugstores. Tile six 2x2 inch passport photos onto one 4x6 inch (300 DPI) sheet locally in your browser with tight-fit or safe-margin guides, export JPEG, PNG, or PDF, and print anywhere for ~$0.40.',
    specTable: {
      heading: 'Print Sheet Specifications & Cost Comparison',
      subheading:
        'See how printing your own local 300 DPI 4x6 sheet compares to drugstore passport packages.',
      columns: ['Detail', 'Retail Drugstore (CVS / Walgreens)', 'Moklu 4x6 Print Sheet'],
      rows: [
        ['Total Cost', '$14.99 - $16.99 (for 2 photos)', '~$0.35 - $0.45 (for 6 photos)'],
        ['Print Size', '2x2 inch (51x51 mm)', '4x6 inch sheet (six 2x2" photos)'],
        ['Resolution & Export', 'Standard kiosk print', '300 DPI (1200x1800 px) JPEG / PNG / PDF'],
        ['Privacy', 'Stored on kiosk or cloud', '100% Local in Browser'],
      ],
    },
    steps: [
      {
        title: 'Prepare or drop your cropped passport photo',
        description:
          'Use the built-in local portrait matting and 2x2 inch or 35x45mm size presets, or load an already cropped ID photo straight into the Print Sheet tab.',
      },
      {
        title: 'Pick 4x6 (6-up tight-fit or safe-margin) or A4 at 300 DPI',
        description:
          'US 2x2 inch photos auto-tile into a 6-up 3x2 edge-to-edge layout on 4x6 inch (1200x1800px / 1800x1200px) with hairline cut dividers, or switch to Safe-Margin mode if your kiosk trims borders.',
      },
      {
        title: 'Export 300 DPI JPEG, PNG, or PDF 1.4 locally',
        description:
          'Download a kiosk-ready 300 DPI JPEG or PNG for CVS, Walgreens, and Walmart standard 4x6 prints, or save an exact-scale A4 PDF 1.4 for home printing.',
      },
    ],
    highlights: [
      {
        title: '6-Up 2x2 Inch Tight-Fit Tiling + Safe-Margin Toggle',
        description:
          'Maximize every 4x6 sheet with six 2x2 inch US passport photos in a 3x2 grid with interior hairline cut lines, or switch to Safe-Margin mode for borderless kiosks.',
      },
      {
        title: '300 DPI JPEG, PNG & Exact-Scale PDF 1.4 Export',
        description:
          'Download 300 DPI JPEG for instant compatibility at CVS, Walgreens, and Walmart photo kiosks, lossless PNG for photo labs, or exact-scale PDF 1.4 for A4 home printers.',
      },
      {
        title: 'True Physical Millimeter Accuracy & Zero Branding',
        description:
          'Every canvas computes exact physical dimensions (4x6 in = 1200x1800px, A4 = 2480x3508px @ 300 DPI) with optional cut guides and zero Moklu watermarks.',
      },
    ],
    faqs: [
      {
        question: 'How do I print this 4x6 sheet at CVS, Walgreens, or Walmart?',
        answer:
          'Download your 4x6 300 DPI JPEG from Moklu, upload it to your local pharmacy standard 4x6 photo print service (not the Passport Photo package), and select No Cropping or Fit to Paper on matte or glossy stock. Then trim along the faint cut guide lines at home.',
      },
      {
        question: 'Will the 2x2 inch dimensions be exact when printed?',
        answer:
          'Yes. The output canvas is generated at exactly 1200x1800px (or 1800x1200px landscape), which is 4x6 inches at 300 DPI, the native standard for commercial photo printers. Turn off Auto-Crop or Borderless zoom at the kiosk, or toggle Safe-Margin mode if a kiosk forces edge bleed.',
      },
      {
        question: 'Can I use this for non-US passport sizes like 35x45mm?',
        answer:
          'Yes. While 2x2 inch (US and India) defaults to 6 copies on a 4x6 sheet, you can switch to 35x45mm (UK, Schengen, Australia, Japan, Korea), 30x40mm resume, 1-inch, or 2-inch in the size selector and Moklu automatically computes the optimal 4x6 or A4 layout.',
      },
      {
        question: 'Should I download JPEG, PNG, or PDF for my passport print sheet?',
        answer:
          'Choose 300 DPI JPEG for CVS, Walgreens, Walmart, and retail photo kiosks that expect standard .jpg photo prints. Choose 300 DPI PNG for lossless photo labs, and choose A4 PDF 1.4 at 100% Actual Size when printing on a home desktop printer.',
      },
    ],
  },
}
