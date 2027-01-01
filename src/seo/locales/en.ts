/**
 * [INPUT]: depends on LocaleBundle type from ../types.ts; depends on EN_TOOL_ROUTES from ./enTools.ts, EN_GROWTH_ROUTES from ./enGrowthRoutes.ts, and INFO_PAGE_ROUTES from ./infoRoutes.ts
 * [OUTPUT]: exports EN_LOCALE complete English UI labels and 42 intent/info route copy entries
 * [POS]: default (root `/`) English language pack within src/seo/locales, loaded by src/seo/i18n.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { LocaleBundle } from '../types.ts'
import { EN_TOOL_ROUTES } from './enTools.ts'
import { EN_GROWTH_ROUTES } from './enGrowthRoutes.ts'
import { INFO_PAGE_ROUTES } from './infoRoutes.ts'

export const EN_LOCALE: LocaleBundle = {
  code: 'en',
  nativeName: 'English',
  shortLabel: 'EN',
  ogLocale: 'en_US',
  ui: {
    brandName: 'Moklu',
    brandTagline: 'Local-first mockup & image workbench',
    skipToContent: 'Skip to main content',
    openStudio: 'Open Studio',
    openStudioShort: 'Studio',
    openInStudioCta: 'Open in Studio for multi-layer editing',
    proBadge: 'PRO',
    proUpgrade: 'Moklu Pro',
    proActive: 'Pro Active',
    themeLight: 'Light',
    themeDark: 'Dark',
    toggleThemeAria: 'Toggle light and dark theme',
    languageLabel: 'Language',
    menuToggleAria: 'Toggle navigation menu',
    primaryNavAria: 'Primary tools',
    mobileNavAria: 'Mobile tools',
    navMore: 'More',
    navMoreAria: 'More tools and full directory',
    navAllTools: 'All Tools',
    navExtendedTools: 'Extended Tools',
    navCoreOverflowLabel: 'Core Tools',
    backToAllTools: 'All Tools',
    extendedToolBadge: 'Extended Tool',
    extendedNavSummaries: {
      tools: {
        navLabel: 'All Tools',
        badge: 'Full Directory · 100% Local',
        shortDescription: 'Browse every Moklu core image tool and extended creative app in one searchable directory.',
      },
      'perler-bead-pattern-generator': {
        navLabel: 'Bead Pattern',
        badge: 'Fuse-Bead Craft · 100% Local',
        shortDescription: 'Turn any image into Perler, Hama, Artkal, or MARD 221 pegboard patterns with printable PDF blueprints.',
      },
      'magic-eraser': {
        navLabel: 'Magic Eraser',
        badge: 'Local Inpainting · Zero Uploads',
        shortDescription: 'Erase screenshot text, watermarks, emails, or small objects locally with instant 0MB math or opt-in LaMa AI.',
      },
      'film-photo-editor': {
        navLabel: 'Film & Bokeh',
        badge: 'Linear Film & Bokeh · 100% Local',
        shortDescription: 'Grade photos with linear film stocks, red halation, 0MB or AI depth bokeh, and EXIF camera gallery frames.',
      },
    },
    navCategories: {
      mockup: 'Mockups',
      merge: 'Merge',
      split: 'Split',
      compress: 'Compress',
      resize: 'Resize',
      annotate: 'Annotate',
      'id-photo': 'ID Photo',
      'id-card': 'ID Card',
    },
    dropzoneTitle: 'Drop images here or paste from clipboard',
    dropzoneSubtitle: '100% local in your browser. Nothing is uploaded to any server.',
    privacyBadge: '100% Browser-Local · Zero Server Uploads',
    privacyBannerTitle: 'Private by architecture: your pixels never leave this device',
    privacyBannerDescription:
      'Every frame render, stitch, crop, compression pass, and ID watermark runs directly on HTML5 Canvas inside your browser tab. Disconnect Wi-Fi and every tool still works.',
    privacyProofPoints: [
      'Zero file uploads or remote queues',
      'Instant PNG, WebP, JPEG, and ZIP export',
      '1-click handoff to Moklu Studio layers',
    ],
    howToHeading: 'How it works in 3 steps',
    howToSubheading: 'Built for instant browser execution with zero account signup or cloud wait times.',
    highlightsHeading: 'Built for real workflows',
    highlightsSubheading: 'Purpose-built defaults tailored to the exact output format you need.',
    relatedToolsHeading: 'Continue with related tools',
    relatedToolsSubheading: 'Chain local workflows or jump straight into Moklu Studio for full multi-layer control.',
    quickLinksLabel: 'Popular presets',
    directoryHeading: 'All Moklu local image tools',
    directorySubheading: 'Every tool below runs 100% client-side with zero watermarks on standard exports.',
    faqHeading: 'Frequently asked questions',
    faqSubheading: 'Answers about local privacy, output quality, supported formats, and Studio editing.',
    studioBannerTitle: 'Need custom typography, callouts, or multi-slide campaigns?',
    studioBannerDescription:
      'Send your current composition straight into Moklu Studio, our full Konva multi-layer canvas editor with shadows, gradients, annotations, and batch localization.',
    studioBannerAction: 'Open Studio',
    studioBannerProAction: 'Moklu Pro',
    footerDescription:
      'Open-source, local-first screenshot mockup studio and browser image toolkit. Zero tracking, zero server uploads.',
    footerGroups: {
      mockups: 'Mockups & Launch',
      mergeSplit: 'Merge & Split',
      optimizeResize: 'Compress & Resize',
      documentsStudio: 'Documents & Studio',
    },
    footerLanguages: 'Languages',
    footerOpenSource: 'GitHub Repository',
    footerLocalFirstNote: 'Processed 100% locally via HTML5 Canvas',
    footerCopyright: 'Moklu · Open-source visual toolkit',
  },
  routes: {
    '': {
      navLabel: 'Home Hub',
      title: 'Moklu | Free Local Screenshot Mockup & Image Toolkit',
      metaDescription:
        'Beautify browser & iPhone screenshots, merge photos, split carousels, compress WebP, and watermark ID cards 100% locally in your browser. Zero uploads.',
      badge: '100% Local · Zero Server Uploads',
      h1: 'Screenshot Mockups & Local Image Tools in One Tab',
      subtitle:
        'Frame screenshots in Chrome or iPhone 16 Pro, stitch photos, split carousels, compress, or watermark IDs 100% locally.',
      steps: [
        {
          title: 'Pick a tool or paste an image',
          description: 'Use Ctrl/Cmd+V or drag local PNG, JPEG, or WebP files directly into the workspace above.',
        },
        {
          title: 'Adjust preset styling locally',
          description: 'Switch device frames, stitch layouts, compression quality, or security watermarks with live preview.',
        },
        {
          title: 'Download or refine in Studio',
          description: 'Export crisp files immediately, or click Open in Studio to add headlines, shapes, and multi-slide layouts.',
        },
      ],
      highlights: [
        {
          title: 'Instant Launch Visuals',
          description: 'Turn raw product captures into launch-ready Chrome, Safari, iPhone, and Pixel mockups in seconds.',
        },
        {
          title: 'Everyday Image Utilities',
          description: 'Merge long screenshots, slice 9-grids, convert PNG to WebP, and pad social photos without installing apps.',
        },
        {
          title: 'Direct Studio Layer Handoff',
          description: 'Start fast in Quick Workspace, then carry your exact composition into Moklu Studio for multi-layer typography.',
        },
      ],
      faqs: [
        {
          question: 'Does Moklu upload my screenshots or photos to a server?',
          answer: 'No. Every tool in Moklu executes purely in your browser using HTML5 Canvas and Blob APIs. Your files never leave your computer.',
        },
        {
          question: 'Are standard exports free and watermark-free?',
          answer: 'Yes. All core mockup, merge, split, compress, resize, and ID card tools are free to use with no forced Moklu branding.',
        },
        {
          question: 'What is the difference between Quick Tools and Moklu Studio?',
          answer: 'Quick Tools give you immediate single-purpose workflows above the fold, while Moklu Studio unlocks an infinite multi-layer Konva canvas with custom text, badges, shadows, and multi-slide localization.',
        },
        {
          question: 'Which image formats and browsers are supported?',
          answer: 'Moklu reads and exports PNG, JPEG, and WebP across modern Chromium, Firefox, and Safari browsers on desktop and mobile.',
        },
      ],
    },
    studio: {
      navLabel: 'Moklu Studio',
      title: 'Moklu Studio | Multi-Layer Screenshot & Mockup Canvas Editor',
      metaDescription:
        'Full browser-based multi-layer mockup canvas for product launches, App Store sets, browser frames, callouts, gradients, and multi-language localization.',
      badge: 'Full Multi-Layer Canvas Editor',
      h1: 'Multi-Layer Mockup & Product Visual Studio',
      subtitle:
        'Compose layered device frames, headlines, badges, mesh gradients, and localized multi-slide decks directly in your browser with local autosave.',
      steps: [
        {
          title: 'Choose a canvas or import from Quick Tools',
          description: 'Start from curated App Store, social, or widescreen slide templates or transfer an active Quick Workspace image.',
        },
        {
          title: 'Layer frames, text, and shadows',
          description: 'Position Chrome, Safari, iPhone, or Pixel frames alongside typography, shapes, and precision drop shadows.',
        },
        {
          title: 'Export high-resolution sets',
          description: 'Download single slides or full multi-language slide packs as PNG, WebP, or ZIP directly from your browser.',
        },
      ],
      highlights: [
        {
          title: 'Non-Destructive Layer Tree',
          description: 'Reorder, lock, hide, undo, and fine-tune every background, mockup frame, image, and headline independently.',
        },
        {
          title: 'Multi-Slide Localization',
          description: 'Translate and preview App Store or marketing slide decks across languages while keeping layouts synchronized.',
        },
        {
          title: 'Local-First Persistence',
          description: 'Projects and assets stay in local browser storage with JSON backup export and zero mandatory cloud accounts.',
        },
      ],
      faqs: [
        {
          question: 'Can I send images from Quick Tools directly into Moklu Studio?',
          answer: 'Yes. Every Quick Workspace tool includes an Open in Studio action that stages your images onto an editable Studio slide automatically.',
        },
        {
          question: 'Where are my Moklu Studio projects stored?',
          answer: 'Projects are saved locally inside your browser IndexedDB and localStorage so your confidential product designs remain private.',
        },
        {
          question: 'Does Studio support custom canvas dimensions?',
          answer: 'Yes. Pick standard 16:9, 4:5, 9:16, or App Store presets, or enter exact custom pixel dimensions for any slide.',
        },
        {
          question: 'Can I undo edits and back up my Studio project?',
          answer: 'Studio tracks full undo/redo history and lets you export and re-import portable project archives at any time.',
        },
      ],
    },
    'browser-mockup': {
      navLabel: 'Browser Mockup',
      title: 'Free Browser Mockup Generator (Chrome & Safari) | Moklu',
      metaDescription:
        'Wrap web app screenshots in crisp Chrome, Safari, or minimal window frames with custom gradients and shadows. 100% browser-local, zero uploads.',
      badge: 'Chrome & Safari Window Frames',
      h1: 'Browser Mockup Generator for Web Apps & SaaS',
      subtitle:
        'Frame web and dashboard screenshots inside Chrome, Safari, or minimal macOS windows with balanced padding, 100% locally.',
      steps: [
        {
          title: 'Paste or drop a web screenshot',
          description: 'Capture any SaaS dashboard, landing page, or changelog view and drop or paste it straight onto the canvas.',
        },
        {
          title: 'Select Chrome, Safari, or Minimal chrome',
          description: 'Match your brand aesthetic with widescreen 16:9 or 16:10 proportions, gradient backdrops, and fit controls.',
        },
        {
          title: 'Export PNG or customize in Studio',
          description: 'Save a crisp high-res PNG instantly, or open in Moklu Studio to add headline callouts and cursor highlights.',
        },
      ],
      highlights: [
        {
          title: 'Product Hunt & Changelog Ready',
          description: 'Consistent 16:9 widescreen framing eliminates messy desktop edges and makes UI updates look editorial.',
        },
        {
          title: 'Pixel-Sharp Vector Chrome',
          description: 'Window traffic lights, address bars, and borders scale cleanly without blurry raster artifacts.',
        },
        {
          title: 'Confidential Dashboard Safe',
          description: 'Because rendering happens on your device, internal analytics and unreleased SaaS UI never touch remote servers.',
        },
      ],
      faqs: [
        {
          question: 'Which browser frame styles are included?',
          answer: 'You can switch instantly between Chrome Browser, Safari Browser, and a distraction-free Minimal Window frame.',
        },
        {
          question: 'What aspect ratio works best for Product Hunt and blog posts?',
          answer: 'The default 16:9 (1600×900) and 16:10 (1600×1000) presets fit Product Hunt galleries, X/Twitter cards, and documentation pages cleanly.',
        },
        {
          question: 'Can I customize the URL bar text or add floating annotations?',
          answer: 'Click Open in Studio to edit the browser chrome details, add arrows, badges, and headlines on separate layers.',
        },
        {
          question: 'Will my unreleased web app screenshot be stored anywhere?',
          answer: 'Never. All canvas compositing runs locally in browser memory and disappears as soon as you close the tab.',
        },
      ],
    },
    'iphone-mockup': {
      navLabel: 'iPhone Mockup',
      title: 'Free iPhone 16 Pro Mockup Generator Online | Moklu',
      metaDescription:
        'Place mobile app screenshots inside a crisp iPhone 16 Pro bezel with studio gradients and drop shadows. 100% browser-local with 1-click Studio editing.',
      badge: 'iPhone 16 Pro Titanium Bezel',
      h1: 'iPhone 16 Pro Mockup Generator',
      subtitle:
        'Showcase iOS app screens in an accurate iPhone 16 Pro frame with soft lighting, balanced margins, and zero cloud uploads.',
      steps: [
        {
          title: 'Upload or paste an iOS screen capture',
          description: 'Drop a simulator capture or device screenshot into the iPhone frame slot, or load the demo screen to preview immediately.',
        },
        {
          title: 'Tune backdrop, ratio, and screen fit',
          description: 'Pick 4:5 portrait, 9:16 story, or square framing and choose cover or contain fit for exact screen edges.',
        },
        {
          title: 'Download PNG or expand in Studio',
          description: 'Export your finished iPhone mockup immediately, or send it to Studio to pair it with feature headlines.',
        },
      ],
      highlights: [
        {
          title: 'True-to-Device Proportions',
          description: 'Screen corners and Dynamic Island spacing align with modern iPhone 16 Pro aspect ratios.',
        },
        {
          title: 'Social & Portfolio Ready',
          description: 'Switch between 4:5 Instagram portraits, 9:16 vertical reels, and 16:9 presentation slides in one click.',
        },
        {
          title: 'Private Beta Build Friendly',
          description: 'Create marketing mockups from NDA or TestFlight builds locally without uploading pre-release UI.',
        },
      ],
      faqs: [
        {
          question: 'What screenshot resolution fits the iPhone 16 Pro mockup best?',
          answer: 'Standard iPhone Pro portrait captures (such as 1206×2622 or 1290×2796) fit cleanly, and Cover mode automatically aligns other mobile sizes.',
        },
        {
          question: 'Can I place two iPhones side by side or tilt the device?',
          answer: 'Yes. Click Open in Studio to duplicate the iPhone layer, rotate frames, and compose multi-device hero shots.',
        },
        {
          question: 'Does the iPhone mockup add a watermark?',
          answer: 'No. Standard high-resolution PNG exports are completely clean and free of watermarks.',
        },
        {
          question: 'Can I use these iPhone mockups commercially?',
          answer: 'Yes. Every mockup you export from your own screenshots can be used freely in landing pages, pitch decks, and App Store listings.',
        },
      ],
    },
    'device-mockup': {
      navLabel: 'Device Mockup',
      title: 'Free Multi-Device Mockup Generator (23 Device & Browser Frames) | Moklu',
      metaDescription:
        'Generate clean Phone, Tablet & Foldable, Desktop & MacBook, Watch Ultra, Browser, and Frameless mockups across 23 device & browser frames in 6 categories, 100% locally.',
      badge: '23 Device & Browser Frames · 6 Categories',
      h1: 'Multi-Device Mockup Generator for Cross-Platform Apps',
      subtitle:
        'Frame phones, tablets, foldables, MacBooks, watches, and browsers across 23 frames in 6 categories, 100% locally.',
      steps: [
        {
          title: 'Drop your mobile, tablet, desktop, watch, or web screenshot',
          description: 'Start with Pixel 9 or switch across 23 device & browser frames across 6 categories anytime without re-uploading.',
        },
        {
          title: 'Match canvas proportions and lighting',
          description: 'Choose landscape, widescreen, square, or portrait ratios with Aurora, Midnight, or Warm Paper themes and optional local redaction.',
        },
        {
          title: 'Export or combine devices in Studio',
          description: 'Save a single device mockup immediately, or open in Studio to arrange desktop, tablet, watch, and mobile frames together.',
        },
      ],
      highlights: [
        {
          title: '23 Device & Browser Frames Across 6 Categories',
          description: 'Switch directly across Phone, Tablet & Foldable, Desktop & MacBook, Watch Ultra, Browser, and Frameless presets with Dark, Silver, and Gold vector finishes.',
        },
        {
          title: 'Unified Brand Aesthetics',
          description: 'Keep identical shadows and background palettes across web, iOS, Android, tablet, desktop, and wearable marketing visuals.',
        },
        {
          title: 'Fast Client-Side Canvas',
          description: 'No server rendering wait queues. Swap frames and preview updates at 60fps right in your browser.',
        },
      ],
      faqs: [
        {
          question: 'Which device models can I switch between?',
          answer: 'Moklu includes 23 device & browser frames across 6 categories: Phone (iPhone 16 Pro, Pixel 9, neutral CN Flagship), Tablet & Foldable (iPad, Android Tablet, Foldable), Desktop & MacBook (MacBook Pro/Air, Studio Display, iMac, Chromebook, Surface), Watch Ultra & Wear OS, Browser (Chrome, Safari, Minimal), and Frameless.',
        },
        {
          question: 'Can I showcase an Android phone and a desktop browser in one image?',
          answer: 'Yes. Click Open in Studio to place multiple device layers onto a single shared canvas.',
        },
        {
          question: 'Does switching device frames delete my uploaded screenshot?',
          answer: 'No. Your screenshot stays attached while you test different hardware frames, aspect ratios, and color themes.',
        },
        {
          question: 'Are uploaded client mockups ever transmitted over the network?',
          answer: 'No. Everything stays strictly inside your local browser session with zero remote storage.',
        },
      ],
    },
    'app-store-screenshots': {
      navLabel: 'App Store Screenshots',
      title: 'App Store & Google Play Screenshot Generator (9:16) | Moklu',
      metaDescription:
        'Design high-converting 9:16 App Store and Google Play screenshots with iPhone 16 Pro frames, studio backgrounds, and 1-click multi-slide Studio handoff.',
      badge: '9:16 Store Listing Preset',
      h1: 'App Store & Play Store Screenshot Maker',
      subtitle:
        'Start with store-ready 9:16 iPhone 16 Pro framing, then open Moklu Studio for multi-slide headlines and localized sets.',
      steps: [
        {
          title: 'Import your mobile app screen',
          description: 'Drop your iOS or Android app capture into the 9:16 portrait canvas pre-configured for vertical store listings.',
        },
        {
          title: 'Choose frame style and backdrop mood',
          description: 'Pick bright Aurora, sleek Midnight, or Warm Paper gradients that make your app UI stand out in search results.',
        },
        {
          title: 'Add store captions in Studio or export',
          description: 'Export a clean framed screenshot immediately, or click Open in Studio to build a full 5-slide localized App Store gallery.',
        },
      ],
      highlights: [
        {
          title: 'Built-In Vertical 9:16 Ratio',
          description: 'Matches modern App Store and Play Store portrait preview cards without manual resizing.',
        },
        {
          title: 'Multi-Language Store Ready',
          description: 'Upgrade your slide straight into Moklu Studio to manage localized captions across English, Chinese, Japanese, and Korean.',
        },
        {
          title: 'Zero Asset Leakage',
          description: 'Keep unreleased feature screens confidential on your own workstation from first draft to submission.',
        },
      ],
      faqs: [
        {
          question: 'How do I add bold marketing headlines above the iPhone frame?',
          answer: 'Click Open in Studio right from the workspace. Your framed screenshot loads into our multi-layer editor where you can add headlines, badges, and multiple slides.',
        },
        {
          question: 'Does this work for both Apple App Store and Google Play?',
          answer: 'Yes. You can switch between iPhone 16 Pro and Google Pixel 9 frames while keeping the vertical 9:16 layout consistent.',
        },
        {
          question: 'Can I batch-export localized screenshot sets?',
          answer: 'Moklu Studio includes a dedicated localization workspace for managing translated copy across multiple slides locally.',
        },
        {
          question: 'Are my App Store screenshots compressed or watermarked?',
          answer: 'No. Exports render at crisp native canvas resolution in lossless PNG without any forced watermarks.',
        },
      ],
    },
    'merge-images': {
      navLabel: 'Merge Images',
      title: 'Merge Images Online Free | Side-by-Side, Vertical, Grid & PDF | Moklu',
      metaDescription:
        'Combine multiple photos or screenshots horizontally, vertically, or in a 2 to 6 column grid collage and export PNG, WebP, JPEG, clipboard image, or single-page PDF 100% locally.',
      badge: 'Horizontal, Vertical & 2-6 Grid · PDF',
      h1: 'Merge Images Online Free',
      subtitle:
        'Combine photos horizontally, vertically, or in a 2-6 column grid with drag reorder, custom borders, and PDF export locally.',
      steps: [
        {
          title: 'Add, drag-reorder, or rotate your images',
          description: 'Drop files or paste with Cmd/Ctrl+V, drag thumbnails to reorder (or use arrow buttons and Reverse), and rotate any image 90 degrees clockwise.',
        },
        {
          title: 'Pick layout, alignment, borders, and background',
          description: 'Switch between horizontal, vertical, or 2 to 6 column grid (cover/contain), set gap (0 to 64px), padding (0 to 80px), radius (0 to 48px), per-image borders (0 to 24px), and custom background colors.',
        },
        {
          title: 'Copy to clipboard or export PNG, WebP, JPEG, or PDF',
          description: 'Copy the merged PNG in one click, download PNG, WebP, JPEG, or single-page PDF 1.4 with quality control (50% to 100%), or open in Moklu Studio.',
        },
      ],
      highlights: [
        {
          title: 'Horizontal, Vertical & 2-6 Column Grid',
          description: 'Align mixed resolutions via match-min, match-max, or original mode with start/center/end alignment, plus cover or contain grid cell fitting.',
        },
        {
          title: 'Drag-and-Drop Reorder, Rotation & Borders',
          description: 'Reorder thumbnails visually, reverse sequence in one click, rotate individual photos 90 degrees, and tune borders and custom background colors.',
        },
        {
          title: 'Clipboard Copy & Single-Page PDF Export',
          description: 'Paste merged results directly into chat apps or save crisp PNG, WebP, JPEG, and single-page PDF 1.4 files 100% locally with zero uploads.',
        },
      ],
      faqs: [
        {
          question: 'Which merge layouts and grid options does Moklu support?',
          answer: 'Moklu supports horizontal side-by-side, vertical long stitching, and 2 to 6 column grid collages. Grid mode includes 1:1, 4:3, 3:4, and auto cell aspect ratios plus both cover (crop-to-fill) and contain (full uncropped) fitting.',
        },
        {
          question: 'How does Moklu align photos with different resolutions?',
          answer: 'In horizontal and vertical modes, choose match-min (default), match-max, or original size. In original mode, align images to start (top/left), center (default), or end (bottom/right).',
        },
        {
          question: 'Can I drag-and-drop reorder, reverse order, or rotate a single image?',
          answer: 'Yes. Drag thumbnails directly to reorder (accessible left/right arrow buttons are also kept), click Reverse to flip the whole batch order, or rotate any individual photo 90 degrees clockwise.',
        },
        {
          question: 'What spacing, border, corner radius, and background controls are available?',
          answer: 'Adjust gap (0 to 64px), outer padding (0 to 80px), corner radius (0 to 48px), and per-image stroke borders (0 to 24px with preset swatches or a custom color picker). Canvas background supports presets, gradients, transparency, and a custom color picker.',
        },
        {
          question: 'Which export formats and quality settings are supported?',
          answer: 'Export as PNG, WebP, JPEG, or single-page PDF 1.4. JPEG, WebP, and PDF include a quality slider from 50% to 100% (default 92%), and transparent backgrounds automatically fill with white on JPEG and PDF.',
        },
        {
          question: 'Can I copy the merged image directly to my clipboard?',
          answer: 'Yes. Click Copy to Clipboard to place a lossless PNG of the merged result straight onto your system clipboard for instant pasting into Slack, WeChat, Feishu, Notion, or email.',
        },
        {
          question: 'How many images can I merge and what is the resolution ceiling?',
          answer: 'There is no fixed image count limit. To protect browser stability, the output canvas enforces an 8192px / 64MP safety ceiling; if exceeded, Moklu scales down proportionally and shows a scaled notice beside the preview dimensions.',
        },
        {
          question: 'Does vertical stitching automatically remove overlapping scroll regions or repeated status bars?',
          answer: 'Yes, optionally. By default Moklu stitches images edge-to-edge so every source pixel stays predictable, and in vertical mode you can enable smart long-screenshot overlap removal and fixed top/bottom bar trimming powered by 100% local pixel matching.',
        },
        {
          question: 'Can I merge photos on mobile, edit layers in Studio, or keep drafts across refreshes?',
          answer: 'Yes. Everything runs locally in desktop and mobile browsers with zero server uploads, and Quick Workspace automatically saves user drafts in local browser IndexedDB. Click Open in Studio for lossless multi-layer handoff so you can adjust each photo independently or add headlines, callout arrows, and shadows.',
        },
      ],
    },
    'combine-photos-side-by-side': {
      navLabel: 'Side-by-Side Photos',
      title: 'Combine Photos Side by Side Free (Before & After) | Moklu',
      metaDescription:
        'Join 2 or more photos horizontally side-by-side with matched heights, custom gaps, and rounded corners. 100% local in your browser with zero uploads.',
      badge: 'Horizontal Comparison Preset',
      h1: 'Combine Photos Side by Side',
      subtitle:
        'Place two or more photos side-by-side in a horizontal strip with automatic height matching and clean dividers, locally.',
      steps: [
        {
          title: 'Drop your before and after images',
          description: 'Import two or more photos and drag or nudge them into left-to-right order.',
        },
        {
          title: 'Fine-tune gap, padding, and backdrop',
          description: 'Set pixel spacing between frames, add soft rounded corners, and choose a light, dark, or colored border.',
        },
        {
          title: 'Download or label in Studio',
          description: 'Export the finished side-by-side PNG/WebP locally, or open in Studio to add Before/After badges.',
        },
      ],
      highlights: [
        {
          title: 'Effortless Before & After Comparisons',
          description: 'Ideal for UI redesigns, photo grading comparisons, fitness progress, and product feature spotlights.',
        },
        {
          title: 'Matched-Height Alignment',
          description: 'Photos shot on different devices scale cleanly to share an identical horizontal baseline.',
        },
        {
          title: 'Zero Compression Loss Option',
          description: 'Export lossless PNG for crisp UI text or lightweight WebP for instant sharing on X and Slack.',
        },
      ],
      faqs: [
        {
          question: 'Can I put more than two photos side by side?',
          answer: 'Yes. Horizontal mode supports 2, 3, 4, or more images arranged cleanly in a single row.',
        },
        {
          question: 'Will my photos be cropped when combined side by side?',
          answer: 'No. Side-by-side mode scales images proportionally to match heights without slicing off edges.',
        },
        {
          question: 'How do I add a clean white border between two photos?',
          answer: 'Set the background color to white and adjust the Gap and Outer Padding sliders to your preferred margin.',
        },
        {
          question: 'Is this safe for private personal before-and-after photos?',
          answer: 'Yes. Processing runs 100% offline in your browser tab, and nothing is ever sent to a server.',
        },
      ],
    },
    'stitch-images-vertically': {
      navLabel: 'Stitch Vertically',
      title: 'Stitch Screenshots Vertically into One Long Image | Moklu',
      metaDescription:
        'Combine multiple mobile screenshots, chat logs, or web captures into one continuous vertical long image locally in your browser. Zero uploads.',
      badge: 'Vertical Long-Screenshot Mode',
      h1: 'Stitch Images Vertically into a Long Screenshot',
      subtitle:
        'Stack chat logs, receipts, or tutorial captures top-to-bottom with matched widths and zero-gap vertical stitching, 100% locally.',
      steps: [
        {
          title: 'Load screenshots in reading order',
          description: 'Drop or paste your sequential mobile or desktop captures and verify their top-to-bottom sequence.',
        },
        {
          title: 'Set zero-gap or spaced cards',
          description: 'Use 0px gap with optional smart overlap removal and fixed top/bottom bar trimming for continuous scrolling chats, or add padding and rounded corners for step-by-step guides.',
        },
        {
          title: 'Export one crisp vertical image',
          description: 'Download your stitched long PNG or WebP directly from your browser with zero server upload.',
        },
      ],
      highlights: [
        {
          title: 'Chat & Document Privacy',
          description: 'Stitch sensitive messaging threads, invoices, or bug reports without exposing them to cloud converters.',
        },
        {
          title: 'Consistent Column Width',
          description: 'Automatically normalizes screenshot widths so mixed desktop and mobile captures align cleanly.',
        },
        {
          title: 'Safe High-Resolution Guard',
          description: 'Preserves readable text clarity while preventing browser canvas memory overflows on very tall stacks.',
        },
      ],
      faqs: [
        {
          question: 'How do I remove lines between stitched screenshots?',
          answer: 'Set Gap, Outer Padding, and corner radius to 0px for a flush continuous long image, and optionally enable smart overlap removal and fixed top/bottom bar trimming to strip repeated scroll areas locally.',
        },
        {
          question: 'Can I stitch desktop and mobile screenshots together?',
          answer: 'Yes. Vertical stitching scales each image proportionally to match a uniform width automatically.',
        },
        {
          question: 'What format is best for long text screenshots?',
          answer: 'PNG keeps UI fonts razor-sharp, while WebP dramatically reduces file size for sharing in chat apps.',
        },
        {
          question: 'Can I blur sensitive info or add highlights afterward?',
          answer: 'Click Open in Studio to place masking shapes, callout boxes, or numbered annotations over your stitched image.',
        },
      ],
    },
    'photo-collage-grid': {
      navLabel: 'Photo Collage Grid',
      title: 'Free Photo Collage Grid Maker (2×2, 3×3 & Custom) | Moklu',
      metaDescription:
        'Arrange photos into clean 2×2, 3×3, or custom column collage grids with adjustable gaps, aspect ratios, and rounded corners. 100% browser-local.',
      badge: 'Custom Column Grid Layout',
      h1: 'Photo Collage Grid Maker',
      subtitle:
        'Arrange product shots, photos, or UI screens into an even grid collage with custom columns, 100% locally.',
      steps: [
        {
          title: 'Select your photo set',
          description: 'Drop 4, 6, 9, or more images into the workspace and reorder tiles until the visual rhythm feels right.',
        },
        {
          title: 'Configure columns, cell ratio, and gaps',
          description: 'Choose 2 to 6 columns, square 1:1 or 4:3 cells, cover/contain framing, and rounded corners.',
        },
        {
          title: 'Download collage or add titles in Studio',
          description: 'Export your finished grid locally, or open in Studio to add header typography and brand marks.',
        },
      ],
      highlights: [
        {
          title: 'Exact Symmetrical Geometry',
          description: 'Every tile shares mathematically equal margins and corner radii without manual alignment fiddling.',
        },
        {
          title: 'Cover or Contain Fit Modes',
          description: 'Fill tiles edge-to-edge for editorial lookbooks, or keep full uncropped frames for UI showcases.',
        },
        {
          title: 'Zero Signups or Watermarks',
          description: 'Export clean collages directly from your browser without subscription paywalls or forced logos.',
        },
      ],
      faqs: [
        {
          question: 'Can I make both 2×2 and 3×3 photo collages?',
          answer: 'Yes. Adjust the column count from 2 up to 6 and drop any number of photos to build balanced rows automatically.',
        },
        {
          question: 'How do I prevent important subjects from being cropped in grid cells?',
          answer: 'Switch the cell fit mode from Cover to Contain, or choose an aspect ratio like 4:3 or 3:4 that matches your photos.',
        },
        {
          question: 'Can I customize the background color behind the collage tiles?',
          answer: 'Yes. Pick solid white, deep dark, or soft studio color backgrounds to complement your photo palette.',
        },
        {
          question: 'Does Moklu save a copy of my photo collage?',
          answer: 'No. Everything renders strictly on your own machine inside the browser.',
        },
      ],
    },
    ...EN_TOOL_ROUTES,
    ...EN_GROWTH_ROUTES,
    ...INFO_PAGE_ROUTES.en,
  },
}
