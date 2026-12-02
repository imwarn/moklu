/**
 * [INPUT]: depends on LongTailRouteSlug and RouteCopy types from ../types.ts
 * [OUTPUT]: exports EN_LONG_TAIL_ROUTES containing English SEO copy and spec tables for ds-160-photo-tool, dv-lottery-photo-tool, compress-image-to-50kb, compress-image-to-100kb, and discord-emoji-resizer
 * [POS]: modular long-tail route-copy chunk for en within src/seo/locales, spread into EN_GROWTH_ROUTES by ./enGrowthRoutes.ts to keep every file well under 800 lines
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { LongTailRouteSlug, RouteCopy } from '../types.ts'

export const EN_LONG_TAIL_ROUTES: Record<LongTailRouteSlug, RouteCopy> = {
  'ds-160-photo-tool': {
    navLabel: 'DS-160 Photo Tool',
    title: 'Free DS-160 Photo Tool (600x600px, <240KB) - 100% Local | Moklu',
    metaDescription:
      'Resize, remove background to pure white, and compress your US Visa DS-160 photo to 600x600px under 240KB. Runs 100% in your browser with zero server uploads.',
    badge: '600x600px · <=240KB · Pure White JPEG',
    h1: 'Free US Visa DS-160 Photo Tool',
    subtitle:
      'Automatically crop to 600x600px, replace background with pure white, and compress under 240KB. 100% local in your browser: your face never leaves your device.',
    specTable: {
      heading: 'Official US Visa (DS-160) Photo Requirements',
      subheading:
        'US Department of State CEAC digital photo standards matched automatically by Moklu presets.',
      columns: ['Requirement', 'Official Specification', 'Moklu Auto-Preset'],
      rows: [
        ['Dimensions', 'Square, 600x600px to 1200x1200px', 'Locked to 600x600px'],
        ['File Size', 'Equal to or less than 240 KB', 'Auto-compressed <= 240 KB'],
        ['File Format', 'JPEG (.jpg) in sRGB color space', 'Exported as standard JPEG'],
        ['Background', 'Plain white or off-white, no shadows', 'Local AI background removal (#FFFFFF)'],
        ['Head Size', '50% to 69% of total image height', 'Built-in alignment guide'],
      ],
    },
    steps: [
      {
        title: 'Drop or paste your front-facing visa portrait',
        description:
          'Load a clear JPG, PNG, WebP, or iPhone HEIC portrait taken in even lighting. Processing runs strictly inside browser memory with zero server uploads.',
      },
      {
        title: 'Verify 600x600px framing and pure white background',
        description:
          'Check head height (50% to 69% of frame) with the live alignment overlay while local MODNet FP16 matting replaces uneven walls with pure #FFFFFF white.',
      },
      {
        title: 'Download compliant <=240KB sRGB JPEG',
        description:
          'Confirm every live compliance badge is green and export a crisp 600x600px JPEG ready for the CEAC DS-160 upload portal, or tile 6 copies on a 4x6 print sheet.',
      },
    ],
    highlights: [
      {
        title: 'Built-In 240KB CEAC Compression Guard',
        description:
          'Deterministic binary-search JPEG tuning keeps file size strictly at or below 240KB while avoiding aggressive over-compression beyond the 20:1 portal rejection threshold.',
      },
      {
        title: 'Clean Pure White (#FFFFFF) Without Hair Halos',
        description:
          'Local MODNet FP16 matting pairs with Guided Filter refinement and foreground color decontamination so fine hair strands look natural against pure white.',
      },
      {
        title: '100% Offline Browser Privacy for Biometric Photos',
        description:
          'Turn off your Wi-Fi after loading this page and every crop, white backdrop swap, and JPEG export still works locally with zero cloud retention.',
      },
    ],
    faqs: [
      {
        question: 'Why does the DS-160 portal keep rejecting my photo for "compression ratio" or "file size"?',
        answer:
          'The US Department of State portal rejects images larger than 240KB or images over-compressed beyond a 20:1 ratio. Moklu automatically balances JPEG quality so your photo stays crisp while strictly staying under 240KB.',
      },
      {
        question: 'Is it safe to upload my visa photo here?',
        answer:
          'Yes, because you are not actually uploading it anywhere. All AI background removal, cropping, and compression happen locally inside your browser using WebAssembly and Canvas. You can disconnect from Wi-Fi after loading this page and it will still work.',
      },
      {
        question: 'Can I wear glasses in my DS-160 photo?',
        answer:
          'No. Eyeglasses are not allowed in US visa photos (except in rare medical circumstances with a signed doctor statement). Make sure your face is evenly lit with a neutral expression.',
      },
      {
        question: 'Can I also print this photo for my embassy interview?',
        answer:
          'Yes. After generating your digital DS-160 photo, open our 4x6 Passport Photo Print Sheet tool (/id-photo-print-sheet/) to tile 6 copies onto a single 4x6 inch 300 DPI sheet for affordable printing.',
      },
    ],
  },
  'dv-lottery-photo-tool': {
    navLabel: 'DV Lottery Photo Tool',
    title: 'Free DV Lottery Photo Tool (600x600px, <240KB) - No Upload | Moklu',
    metaDescription:
      'Create a compliant US Diversity Visa (DV Lottery) Green Card photo in seconds. 600x600px, white background, under 240KB. 100% free and processed locally.',
    badge: '600x600px · <=240KB · 24-Bit JPEG',
    h1: 'Free DV Lottery Photo Tool',
    subtitle:
      'Format your Green Card Diversity Visa photo to exact 600x600px and <=240KB specs. Private, instant, and 100% browser-local.',
    specTable: {
      heading: 'Official DV Lottery Photo Requirements',
      subheading:
        'US Department of State Diversity Visa (Green Card Lottery) digital entry rules.',
      columns: ['Requirement', 'Official Specification', 'Moklu Auto-Preset'],
      rows: [
        ['Dimensions', '600x600 pixels (1:1 aspect ratio)', 'Locked to 600x600px'],
        ['File Size', 'Maximum 240 KB', 'Auto-compressed <= 240 KB'],
        ['Format & Color', 'JPEG (.jpg), 24-bit sRGB color', 'Standard 24-bit JPEG'],
        ['Background', 'Plain white or off-white', 'Local AI pure white (#FFFFFF)'],
        ['Recency', 'Taken within the last 6 months', 'No EXIF metadata tampering'],
      ],
    },
    steps: [
      {
        title: 'Load a fresh front-facing photo from the last 6 months',
        description:
          'Drop a JPG, PNG, WebP, or iPhone HEIC shot taken against a plain light wall in even lighting. Nothing is sent to any remote server.',
      },
      {
        title: 'Align head proportions inside the 600x600px square',
        description:
          'Center eyes and chin using the built-in proportion guide, clean up uneven wall shadows to pure #FFFFFF white if needed, and keep facial features completely untouched.',
      },
      {
        title: 'Export a compliant 24-bit JPEG under 240KB',
        description:
          'Verify all live DV Lottery badges show green and save your 600x600px sRGB JPEG locally with zero watermarks and zero cloud copies.',
      },
    ],
    highlights: [
      {
        title: 'Automatic HEIC & PNG to 24-Bit JPEG Conversion',
        description:
          'Decode iPhone HEIC and desktop PNG captures straight in your browser and export clean 24-bit sRGB JPEG files accepted by the official DV portal.',
      },
      {
        title: 'Zero Facial Retouching for Strict DV Compliance',
        description:
          'Moklu never reshapes facial landmarks, smooths skin, or pastes synthetic clothing, protecting your Green Card lottery entry from automated disqualification.',
      },
      {
        title: 'Instant Offline Processing With Live Spec Checks',
        description:
          'Real-time badges verify 600x600px resolution, <=240KB byte size, pure white background, and JPEG output locally in your tab.',
      },
    ],
    faqs: [
      {
        question: 'Are DV Lottery photo requirements the same as DS-160?',
        answer:
          'Yes, both follow the US Department of State digital photo standard: a 600x600px square JPEG in color, 240KB or smaller, with a plain white background and your head centered.',
      },
      {
        question: 'Will using a background remover get my DV Lottery entry disqualified?',
        answer:
          'Official rules prohibit digital retouching that alters your facial features. For the best chance of acceptance, take your photo against a plain light-colored wall in good lighting, and only use background cleanup to remove minor uneven shadows.',
      },
      {
        question: 'Why is my iPhone HEIC photo rejected by the DV Lottery website?',
        answer:
          'The official portal only accepts .jpg or .jpeg files. Moklu automatically converts your iPhone HEIC or PNG photo into a compliant 24-bit JPEG right in your browser.',
      },
      {
        question: 'Can I reuse a photo from last year or an old passport for the DV Lottery?',
        answer:
          'No. Diversity Visa rules strictly require a recent photo taken within the last 6 months, and submitting the same photo from a previous DV entry results in automatic disqualification.',
      },
    ],
  },
  'compress-image-to-50kb': {
    navLabel: 'Compress to 50KB',
    title: 'Compress Image to 50KB Online (Free & Local, No Upload) | Moklu',
    metaDescription:
      'Shrink JPG, PNG, or WebP images to an exact 50KB limit directly in your browser. Zero server uploads, no watermarks, instant batch download.',
    badge: 'Under 50KB · Batch Ready · Local',
    h1: 'Compress Image to 50KB',
    subtitle:
      'Hit strict 50KB upload limits for exam portals, government forms, and job applications without losing readability. 100% local in your browser.',
    specTable: {
      heading: 'Common 50KB Image Limit Use Cases',
      subheading:
        'Strict upload ceilings where deterministic binary-search compression saves repeated guesswork.',
      columns: ['Portal / Use Case', 'Typical Limit', 'Recommended Format'],
      rows: [
        ['Government & Exam Portals (SSC, UPSC, etc.)', '20KB - 50KB', 'JPEG (.jpg)'],
        ['Digital Signature Scans', '10KB - 50KB', 'JPEG (.jpg)'],
        ['Job Application Headshots', '<= 50KB', 'JPEG (.jpg)'],
        ['Forum Avatars & Legacy Systems', '<= 50KB', 'JPEG or WebP'],
      ],
    },
    steps: [
      {
        title: 'Drop one or multiple oversized photos or scans',
        description:
          'Add JPG, PNG, WebP, or HEIC files directly from your computer or phone. Everything stays in browser RAM with zero server uploads.',
      },
      {
        title: 'Run automatic binary-search targeting <=50KB',
        description:
          'Moklu locks the 50KB ceiling out of the box and searches for the sharpest JPEG or WebP quality that lands strictly under 50KB.',
      },
      {
        title: 'Verify live green KB badges and download',
        description:
          'Check the exact before/after byte readout and save individual files or a bundled local ZIP with zero watermarks.',
      },
    ],
    highlights: [
      {
        title: 'Binary-Search Precision Without Slider Guesswork',
        description:
          'Instead of manually lowering quality five times, Moklu converges directly on the highest crisp quality under 50KB in milliseconds.',
      },
      {
        title: 'Readable Text, Signatures & Headshots Under 50KB',
        description:
          'Smart JPEG encoding with optional gentle proportional downscaling keeps exam portraits and handwritten signature scans clean and legible.',
      },
      {
        title: 'Unlimited Local Batch Compression & ZIP Export',
        description:
          'Compress entire application folders offline with no daily quotas, no account login, and zero remote storage.',
      },
    ],
    faqs: [
      {
        question: 'How does Moklu compress an image to exactly under 50KB?',
        answer:
          'Instead of making you guess a quality slider, Moklu runs an automated binary-search compression loop locally in your browser, testing quality levels (and gentle downscaling if needed) until your image lands cleanly under 50KB with the highest possible sharpness.',
      },
      {
        question: 'Can I compress multiple images to 50KB at once?',
        answer:
          'Yes. Drop multiple JPG, PNG, or WebP files at once and download them individually or as a ZIP, all processed locally with no daily limits.',
      },
      {
        question: 'Why do my PNG files stay larger than 50KB?',
        answer:
          'PNG is a lossless format and rarely compresses down to 50KB for photos. If you need a strict 50KB limit for a photo or scanned document, switch the output format to JPEG.',
      },
      {
        question: 'Can I keep exact pixel dimensions while compressing under 50KB?',
        answer:
          'Yes. Toggle the preserve-dimensions option if an exam portal mandates exact pixel width and height. For large multi-megapixel phone shots, keeping smart downscaling enabled produces sharper results under 50KB.',
      },
    ],
  },
  'compress-image-to-100kb': {
    navLabel: 'Compress to 100KB',
    title: 'Compress Image to 100KB Online (Free, Private & Fast) | Moklu',
    metaDescription:
      'Reduce JPG, PNG, or WebP file size to under 100KB locally in your browser. No server uploads, no login, no watermarks.',
    badge: 'Under 100KB · Zero Uploads · Instant',
    h1: 'Compress Image to 100KB',
    subtitle:
      'Shrink photos, resumes, and web assets to under 100KB in one click. Runs 100% locally on your device for instant speed and total privacy.',
    specTable: {
      heading: 'Why 100KB Matters (Common Use Cases)',
      subheading:
        'Balanced file-size sweet spot for application portals, KYC scans, email templates, and SEO images.',
      columns: ['Use Case', 'Why 100KB?', 'Best Setting'],
      rows: [
        ['Resume & Portal Uploads', 'Strict HR & university form caps', 'JPEG, <= 100KB'],
        ['Blog & SEO Web Images', 'Faster Core Web Vitals (LCP)', 'WebP, <= 100KB'],
        ['Email Signatures & Newsletters', 'Prevents Gmail clipping & slow loads', 'JPEG/PNG, <= 100KB'],
        ['KYC & ID Document Scans', 'Common banking/verification cap', 'JPEG, <= 100KB'],
      ],
    },
    steps: [
      {
        title: 'Add photos, resume headshots, or document scans',
        description:
          'Drop or paste JPG, PNG, WebP, or HEIC images right into the workspace. No file ever leaves your browser memory.',
      },
      {
        title: 'Choose JPEG for portals or WebP for web performance',
        description:
          'The 100KB target is pre-selected automatically so Moklu finds the highest visual sharpness below 100KB in one pass.',
      },
      {
        title: 'Download crisp <100KB files individually or as ZIP',
        description:
          'Confirm every live green compliance badge and export clean, watermark-free images instantly.',
      },
    ],
    highlights: [
      {
        title: 'Crisp Typography & ID Detail Under 100KB',
        description:
          '100KB gives binary-search JPEG and WebP encoders ample room to preserve sharp text, clean skin tones, and clear document edges.',
      },
      {
        title: 'Faster Core Web Vitals (LCP) With Local WebP',
        description:
          'Switch output to WebP to turn heavy hero banners and blog illustrations into sub-100KB web assets without waiting on cloud queues.',
      },
      {
        title: 'Private Memory-Only Execution for KYC & HR Files',
        description:
          'Bank verification scans, passports, and tax documents never touch external servers; close the tab and memory is immediately cleared.',
      },
    ],
    faqs: [
      {
        question: 'Will compressing to 100KB make my text or ID unreadable?',
        answer:
          'No. 100KB is plenty of room for crisp text and portraits when using smart JPEG or WebP compression. Moklu preserves maximum legibility while ensuring the file stays strictly below 100KB.',
      },
      {
        question: 'Are my private documents uploaded to a cloud server?',
        answer:
          'Never. Moklu processes everything in your browser memory. Close the tab and your files are completely gone.',
      },
      {
        question: 'Need an even smaller or larger target than 100KB?',
        answer:
          'You can jump directly to Compress Image to 50KB (/compress-image-to-50kb/), Compress Image to 200KB (/compress-image-to-200kb/), or the Custom Image Compressor (/compress-image/) to set any exact KB target.',
      },
      {
        question: 'Should I choose JPEG or WebP when compressing images to 100KB?',
        answer:
          'Choose JPEG for HR job portals, university applications, email newsletters, and KYC verification systems that require .jpg files. Choose WebP for blogs, product docs, and web pages where smaller payloads boost Core Web Vitals (LCP).',
      },
    ],
  },
  'discord-emoji-resizer': {
    navLabel: 'Discord Emoji Resizer',
    title: 'Discord Emoji Resizer (128x128px, <256KB) - Free & Local | Moklu',
    metaDescription:
      'Resize any image to Discord exact 128x128px emoji size and compress under 256KB while keeping transparent backgrounds. 100% free, no upload.',
    badge: '128x128px · Transparent PNG · <256KB',
    h1: 'Discord Emoji Resizer (Under 256KB)',
    subtitle:
      'Automatically resize any image to 128x128px and compress under Discord 256KB limit while preserving transparent PNG backgrounds.',
    specTable: {
      heading: 'Official Discord Emoji & Sticker Limits',
      subheading:
        'Discord server upload guidelines for custom static emojis, icons, and stickers.',
      columns: ['Asset Type', 'Recommended Size', 'Hard File Limit', 'Supported Formats'],
      rows: [
        ['Custom Emoji (Static)', '128x128 px', '< 256 KB', 'PNG, JPG'],
        ['Server Icon', '512x512 px', '< 10 MB', 'PNG, JPG, GIF'],
        ['Discord Sticker', '320x320 px', '< 512 KB', 'PNG, APNG'],
      ],
    },
    steps: [
      {
        title: 'Drop your emote artwork, meme, or avatar',
        description:
          'Load any PNG, JPG, WebP, or HEIC graphic. The 128x128px Discord emoji canvas is pre-locked without overwriting your target size on upload.',
      },
      {
        title: 'Keep alpha transparency or remove a solid backdrop in 1 click',
        description:
          'Existing transparent PNGs stay crisp automatically, or toggle Remove Solid Background locally to strip plain white or solid-color backdrops into clean transparency.',
      },
      {
        title: 'Check the <256KB green badge and export PNG',
        description:
          'Confirm 128x128px, Transparent PNG, and <256KB status badges, then download your ready-to-upload Discord emote locally.',
      },
    ],
    highlights: [
      {
        title: 'Locked 128x128px Retina-Sharp Discord Scaling',
        description:
          'Even though Discord renders emotes at 32x32px in chat, exporting at 128x128px keeps line art sharp on high-DPI displays and emoji hover previews.',
      },
      {
        title: 'Full Alpha Transparency + 1-Click Local Solid-Backdrop Removal',
        description:
          'Preserves existing PNG alpha channels untouched, and includes an optional 1-click local solid-backdrop removal toggle for stickers sitting on flat backgrounds.',
      },
      {
        title: 'Instant <256KB Metadata-Stripped Export',
        description:
          'Strips bloated EXIF and color profiles during browser Canvas export so static 128x128px PNG emotes glide cleanly under Discord 256KB ceiling.',
      },
    ],
    faqs: [
      {
        question: 'Why does Discord say "File cannot be larger than 256.0 kb"?',
        answer:
          'Discord enforces a strict 256KB cap on all custom server emojis. Even small 128x128px PNGs can exceed 256KB if they contain heavy color palettes or metadata. Moklu strips metadata and optimizes PNG output so it fits comfortably under 256KB.',
      },
      {
        question: 'Will this keep my emoji transparent background?',
        answer:
          'Yes. Moklu preserves full alpha transparency for PNG files by default. If your source image has a flat solid background, toggle the 1-click local solid-backdrop removal checkbox to make it transparent right in your browser.',
      },
      {
        question: 'What is the best resolution for Discord emojis?',
        answer:
          'Discord displays emojis at 32x32px in chat, but recommends uploading at 128x128px so they stay sharp on high-DPI Retina screens and when zoomed in.',
      },
      {
        question: 'Can I also resize Discord server icons (512x512px) or stickers (320x320px)?',
        answer:
          'Yes. While this page pre-locks 128x128px for custom static emojis, you can enter 512x512px for Discord server icons or 320x320px for static PNG stickers directly in the width and height fields, or switch to Resize Image (/resize-image/).',
      },
    ],
  },
}
