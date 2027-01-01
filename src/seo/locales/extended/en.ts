/**
 * [INPUT]: depends on ExtendedLocaleBundle type from ../../types.ts
 * [OUTPUT]: exports EN_EXTENDED_LOCALE containing English /tools/ directory UI labels and full SEO RouteCopy for tools, magic-eraser, and perler-bead-pattern-generator
 * [POS]: lazy-loaded English extended locale chunk within src/seo/locales/extended, dynamically imported only on /tools/ and extended tool routes (eagerly loaded in SSR/Node/Vitest)
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { ExtendedLocaleBundle } from '../../types.ts'

export const EN_EXTENDED_LOCALE: ExtendedLocaleBundle = {
  code: 'en',
  directoryUi: {
    searchPlaceholder: 'Search tools by task, format, or brand (e.g. Magic Eraser, Perler, HEIC, PDF, DS-160)...',
    searchAriaLabel: 'Search Moklu tools',
    clearSearch: 'Clear search',
    clearFilters: 'Clear filters',
    emptyTitle: 'No matching local tools found',
    emptyDescription: 'Try another keyword or reset the category filter to browse all browser tools.',
    resultsCountLabel: 'tools',
    categoryAll: 'All',
    categoryExtended: 'Extended & Creative',
    categoryMockups: 'Mockups',
    categoryMergeSplit: 'Merge & Split',
    categoryOptimizeResize: 'Optimize & Resize',
    categoryAnnotateId: 'Annotate & ID',
    extendedSectionHeading: 'Extended & Creative Tools',
    extendedSectionSubheading:
      'Dedicated browser apps for local screenshot object removal, fuse-bead blueprints, and specialized workflows.',
    coreSectionHeading: 'Core Image & Mockup Tools',
    coreSectionSubheading:
      'Everyday screenshot frames, stitching, splitting, compression, resizing, annotation, ID photos, and watermarks.',
    openToolCta: 'Launch tool',
    localBadge: '100% Local',
    extendedBadge: 'Extended Tool',
    backToAllTools: 'All Tools',
    studioCardTitle: 'Moklu Studio Multi-Layer Canvas',
    studioCardDescription:
      'Compose multi-device launch galleries, headlines, mesh gradients, and multi-locale App Store sets in a full Konva editor.',
    popularPresetsHeading: 'Popular presets',
  },
  routes: {
    tools: {
      navLabel: 'All Tools',
      title: 'All Local Image & Creative Browser Tools Directory | Moklu',
      metaDescription:
        'Browse every Moklu 100% browser-local tool in one directory: Local Magic Eraser, Perler Bead Pattern Generator, device mockups, image merger, carousel splitter, HEIC/Target-KB compressor, ID photo maker, and Moklu Studio.',
      badge: 'Full Directory · 100% Local',
      h1: 'All Moklu Local Image & Creative Tools',
      subtitle:
        'Explore core image tools and extended creative apps, all running 100% locally in your browser with zero uploads.',
      steps: [
        {
          title: 'Search or filter by category',
          description:
            'Filter across Extended & Creative apps, Mockups, Merge & Split, Optimize & Resize, and Annotate & ID tools.',
        },
        {
          title: 'Launch any tool directly in your browser',
          description:
            'Every directory card opens a dedicated, pre-configured local workspace with zero account signup or upload queue.',
        },
        {
          title: 'Chain outputs or continue in Studio',
          description:
            'Export crisp PNG, JPEG, WebP, PDF, CSV, or ZIP files locally, or move compositions into Moklu Studio for multi-layer layouts.',
        },
      ],
      highlights: [
        {
          title: 'Core & Extended Tools Separated Cleanly',
          description:
            'Keep the 8 daily image utilities instant while discovering specialized apps like Local Magic Eraser and the Fuse-Bead Pattern Generator.',
        },
        {
          title: 'Instant Client-Side Search & Filtering',
          description:
            'Find presets by file format, platform requirement, or craft brand without leaving the page or sending search queries.',
        },
        {
          title: 'Uniform Zero-Upload Privacy Architecture',
          description:
            'Every core and extended tool runs strictly in HTML5 Canvas and lazy local WASM inside browser memory.',
        },
      ],
      faqs: [
        {
          question: 'What is the difference between Core Tools and Extended Tools on Moklu?',
          answer:
            'Core Tools are the 8 everyday image utilities pinned in the quick tab bar (Mockups, Merge, Split, Compress, Resize, Annotate, ID Photo, ID Card). Extended Tools are specialized apps like Local Magic Eraser and the Perler Bead Pattern Generator with their own dedicated workspace so the main bar stays fast and uncluttered.',
        },
        {
          question: 'Do extended tools in the Moklu directory upload images to a server?',
          answer:
            'No. Extended tools follow the same 100% browser-local privacy architecture as core tools, running pixel math, PDF generation, and optional user-consented WASM/WebGPU models locally on your device.',
        },
        {
          question: 'Are all tools listed in the Moklu directory free to use?',
          answer:
            'Yes. Every core tool and extended creative app in the directory provides free local processing and watermark-free standard exports directly in your browser.',
        },
        {
          question: 'How do I return to the full tool catalog from an extended tool?',
          answer:
            'Every extended tool workspace includes an All Tools navigation link at the top bar, and the desktop header More menu always links directly back to the full directory.',
        },
      ],
    },
    'magic-eraser': {
      navLabel: 'Magic Eraser',
      title: 'Free Local Magic Eraser Online | Remove Screenshot Text & Objects Locally | Moklu',
      metaDescription:
        'Erase UI text, sensitive emails, watermarks, and small objects 100% locally in your browser. Instant 0MB Pull-Push edge-directed background fill with optional opt-in LaMa 512x512 ROI ONNX AI and 100% bit-exact untouched pixels.',
      badge: 'Local Inpainting · Zero Uploads',
      h1: 'Free Browser-Local Magic Eraser for Screenshots & Photos',
      subtitle:
        'Erase screenshot text, watermarks, or clutter locally using instant 0MB math or opt-in LaMa AI inpainting.',
      specTable: {
        heading: 'Dual-Tier Local Magic Eraser vs Traditional Redaction & Cloud AI',
        subheading:
          'Zero background downloads on page load, ROI-cropped pixel preservation for razor-sharp 2K/4K UI typography, and zero server uploads.',
        columns: ['Method', 'Model Download', 'Visual Result on Screenshots', 'Privacy & Untouched Pixels'],
        rows: [
          [
            '0 MB Instant Pull-Push + Edge Diffusion (Default)',
            '0 MB (runs instantly)',
            'Reconstructs solid cards, CSS gradients, and UI dividers cleanly without mosaic blocks',
            '100% browser-local; untouched pixels stay 100% bit-exact',
          ],
          [
            'Opt-In Local LaMa 512x512 ROI ONNX',
            '~101 MB (manual click only, cached offline)',
            'Reconstructs complex photographic textures, wallpapers, and multi-angle backgrounds',
            '100% browser-local WebGPU/WASM; strictly 512x512 ROI patched',
          ],
          [
            'Local Mosaic & Gaussian Blur',
            '0 MB',
            'Leaves visible pixelation or blur patches that draw attention on clean UI cards',
            '100% browser-local',
          ],
          [
            'Cloud Generative AI Erasers',
            'Remote server API',
            'Often re-encodes full images, softening crisp UI fonts or hallucinating fake text',
            'Uploads private screenshots to third-party servers',
          ],
        ],
      },
      steps: [
        {
          title: 'Drop or paste a screenshot or photo',
          description:
            'Import PNG, JPEG, WebP, AVIF, or iPhone HEIC locally via drag-and-drop or Cmd/Ctrl+V, or test immediately on the built-in interactive specimen.',
        },
        {
          title: 'Paint with Erase Brush (B) or drag an Erase Box (R)',
          description:
            'Swipe over sensitive text, API keys, watermarks, or small distractions. Hold Space or Compare to inspect before and after with 50-step Undo/Redo.',
        },
        {
          title: 'Upgrade to local LaMa AI if needed and export full-res',
          description:
            'Keep the instant 0MB fill for UI cards and gradients, or click to cache local LaMa AI for photo textures, then download lossless PNG, WebP, or JPEG.',
        },
      ],
      highlights: [
        {
          title: 'Instant 0 MB Multi-Scale Pull-Push & Directional Fill',
          description:
            'Opens in zero seconds without downloading heavy weights, combining Euclidean hole dilation, harmonic pyramid fill, and structure-tensor edge propagation for clean UI cards and gradients.',
        },
        {
          title: 'Consent-Gated Local LaMa 512x512 ROI AI Upgrade',
          description:
            'Never auto-downloads large models in the background. Only when you click Enable Local AI does Moklu stream and verify chunked Apache-2.0 LaMa FP16 weights into browser Cache API for offline WebGPU/WASM reuse.',
        },
        {
          title: '100% Bit-Exact Preservation Outside Your Mask',
          description:
            'Both engines operate strictly inside your dilated mask and a 4px cosine feather ring, guaranteeing surrounding 2K/4K UI fonts and pixels suffer zero re-encoding blur.',
        },
      ],
      faqs: [
        {
          question: 'Does Moklu Magic Eraser automatically download a large AI model when I open the page?',
          answer:
            'Never. By default Moklu runs a 0 MB mathematical Pull-Push pyramid and structure-tensor directional inpainting engine that loads instantly and erases text on UI cards and smooth gradients cleanly. The ~101 MB Apache-2.0 LaMa FP16 ONNX model downloads only if you explicitly click the Enable Local AI button, and can be cleared from browser cache anytime.',
        },
        {
          question: 'Why does ROI-cropped inpainting keep screenshot text sharper than cloud AI erasers?',
          answer:
            'Many cloud AI tools resize or re-decode the entire image through a generative decoder, turning crisp neighbouring UI text blurry. Moklu crops only a 512x512 context window around each brushed hole and composites solely within the dilated mask plus a 4px cosine feather border, leaving 100% of untouched pixels bit-for-bit identical.',
        },
        {
          question: 'When should I use Erase Brush (B) versus Erase Box (R)?',
          answer:
            'Use Erase Box (R) to wipe straight horizontal lines of UI text, email addresses, API tokens, or corner watermark badges in a single drag. Use Erase Brush (B) with [ and ] size shortcuts for curved objects, wires, or irregular photo clutter.',
        },
        {
          question: 'Are my confidential screenshots or photos uploaded to any server during erasing?',
          answer:
            'No. Both the 0 MB Pull-Push engine and the optional cached LaMa WebGPU/WASM ONNX session execute 100% inside local browser memory on your device, and exported files strip camera EXIF metadata automatically.',
        },
      ],
    },
    'film-photo-editor': {
      navLabel: 'Film & Bokeh Editor',
      title: 'Free Local Film Photo Editor, Bokeh & EXIF Camera Frame Maker | Moklu',
      metaDescription:
        'Grade photos 100% locally in your browser with scene-linear 35mm film stocks, red-layer halation, organic silver grain, 0MB or opt-in Depth Anything V2 Small AI bokeh, and GPS-safe EXIF camera gallery frames.',
      badge: 'Linear Film & Bokeh · 100% Local',
      h1: 'Free Browser-Local Film Photo Editor, Optical Bokeh & EXIF Frame Studio',
      subtitle:
        'Grade photos with linear film stocks, red halation, optical bokeh, and EXIF gallery frames 100% locally.',
      specTable: {
        heading: 'Scene-Linear Film & Dual-Tier Optical Bokeh Specifications',
        subheading:
          'Photometric linear-light grading paired with instant 0MB geometric optics, consent-gated local AI monocular depth, and GPS-safe EXIF gallery mats.',
        columns: ['Darkroom Module', 'Model Download', 'Photographic Mechanism', 'Privacy & Output Fidelity'],
        rows: [
          [
            'Scene-Linear 35mm Film & Halation',
            '0 MB (instant)',
            'Linear spectral dye matrices, soft highlight shoulder roll-off, red-layer specular scatter, and midtone silver grain',
            '100% browser-local RAM; up to 8192px / 64MP native export',
          ],
          [
            '0 MB Portrait & Tilt-Shift Bokeh',
            '0 MB (instant)',
            'Click-to-focus elliptical and planar Circle-of-Confusion fields with linear specular highlight boost',
            'Zero network traffic; instant 60fps focal point dragging',
          ],
          [
            'Opt-In Local AI Monocular Depth',
            '~27 MB (manual click only, cached offline)',
            'Apache-2.0 Depth Anything V2 Small ONNX 3D depth map with instant click-to-refocus across foreground and background',
            '100% local WebGPU/WASM; never auto-downloads on page load',
          ],
          [
            'EXIF Camera Gallery Frame',
            '0 MB (binary parser)',
            'Auto-reads Make, Model, Aperture, Shutter, ISO, and Date onto Gallery Bar, Instant Card, or 4-Side Exhibition Mat',
            'Strips 100% of raw GPS coordinates from exported JPEG/PNG/WebP',
          ],
        ],
      },
      steps: [
        {
          title: 'Drop a JPEG, PNG, WebP, or iPhone HEIC photo',
          description:
            'Load any photo locally or start with the built-in dusk street sample. Camera brand, lens aperture, shutter speed, and ISO are read in memory automatically.',
        },
        {
          title: 'Develop film color, halation, and click-to-focus bokeh',
          description:
            'Switch across Gold 200, Portra 400, Classic 400, Cine 800T, or Tri-X 400 B&W, tune red halation and grain, and click the photo to focus 0MB or local AI bokeh.',
        },
        {
          title: 'Add an EXIF gallery frame and export GPS-free',
          description:
            'Wrap your shot in a Museum Cream, Pure White, or Obsidian Dark signature mat and export full-resolution JPEG, PNG, or WebP with raw GPS stripped.',
        },
      ],
      highlights: [
        {
          title: 'Scene-Linear Film Emulsion, Red Halation & Midtone Grain',
          description:
            'Converts sRGB into physical linear light before applying dye crosstalk, soft negative shoulder compression, two-scale red-layer highlight halation, and midtone-peaked silver grain.',
        },
        {
          title: '0 MB Geometric Bokeh + Consent-Gated AI 3D Depth Refocus',
          description:
            'Use 0 MB radial or tilt-shift optics immediately, or manually enable cached Depth Anything V2 Small (~27 MB) to click-refocus foreground and background planes offline.',
        },
        {
          title: 'GPS-Safe Camera EXIF Exhibition & Social Frames',
          description:
            'Automatically formats camera body and exposure tags onto clean gallery signature bars or instant cards while stripping 100% of sensitive GPS location metadata on export.',
        },
      ],
      faqs: [
        {
          question: 'Why does scene-linear film grading look more natural than standard CSS or gamma LUT filters?',
          answer:
            'Real camera sensors and analog film emulsions respond to photons in linear light. Moklu un-gammas sRGB pixels into linear light before computing EV exposure, red-layer highlight halation, and soft negative shoulder compression, preventing harsh clipped white halos around streetlamps and skin highlights.',
        },
        {
          question: 'Does the ~27 MB AI depth model download automatically when I open Film & Bokeh Editor?',
          answer:
            'No. Page load triggers zero model network requests. Portrait Radial and Tilt-Shift optical bokeh run immediately at 0 MB, and the Apache-2.0 Depth Anything V2 Small ONNX model downloads only if you explicitly click Download & Enable AI Depth.',
        },
        {
          question: 'Does adding an EXIF camera frame expose my home or travel GPS coordinates?',
          answer:
            'Never. Moklu reads only benign camera make, model, aperture, shutter, ISO, and date strings in local memory to typeset your visible frame caption, while re-encoding clean pixels on HTML5 Canvas so raw binary GPS tags are 100% stripped.',
        },
        {
          question: 'Can I use the EXIF camera frame or optical bokeh without changing my original photo colors?',
          answer:
            'Yes. Select the Neutral stock preset and set Halation, Grain, and Vignette to 0% whenever you want original digital colors paired solely with optical bokeh or an exhibition EXIF frame.',
        },
      ],
    },
    'perler-bead-pattern-generator': {
      navLabel: 'Perler Bead Pattern Generator',
      title: 'Free Perler, Hama, Artkal & MARD 221 Bead Pattern Generator (Local PDF) | Moklu',
      metaDescription:
        'Convert photos into printable Perler, Hama, Artkal, and MARD 221 fuse-bead patterns with OKLab color matching, local background removal, pixel editing, A/B/C/D pegboard splitting, multi-page A4 PDF blueprints, and BOM CSV. 100% browser-local.',
      badge: 'Fuse-Bead Craft · 100% Local',
      h1: 'Free Perler, Hama, Artkal & MARD Bead Pattern Generator',
      subtitle:
        'Convert photos into Perler, Hama, Artkal, or MARD 221 bead patterns with printable pegboard PDF blueprints, 100% locally.',
      specTable: {
        heading: 'Supported Fuse-Bead Brand Palettes & Pegboard Specifications',
        subheading:
          'Built-in public RGB reference palettes with OKLab perceptual matching, out-of-stock color exclusion, and automatic multi-board splitting.',
        columns: ['Bead Brand', 'Default Pegboard', 'Typical Bead Size & Use'],
        rows: [
          ['Perler', '29 x 29 pegs', '5mm midi fuse beads, classic North American craft trays'],
          ['MARD 221', '52 x 52 pegs', '2.6mm mini fuse beads (transparent H1 excluded), high-detail pixel portraits'],
          ['Hama', '29 x 29 pegs', '5mm midi & 2.5mm mini European bead palettes'],
          ['Artkal', '52 x 52 pegs', '2.6mm mini / 5mm midi broad color spectrum for shaded artwork'],
        ],
      },
      steps: [
        {
          title: 'Drop a photo or start with the built-in mascot',
          description:
            'Upload any PNG, JPEG, WebP, or HEIC image, optionally strip solid backgrounds with 1-click border flood-fill or local AI portrait cutout.',
        },
        {
          title: 'Choose brand palette, board size, and refine pixels',
          description:
            'Pick Perler, Hama, Artkal, or MARD 221, cap total colors, exclude out-of-stock codes, and touch up individual pegs with the brush or eyedropper.',
        },
        {
          title: 'Export printable Blueprint PNG, A4 PDF, and BOM CSV',
          description:
            'Download a 3D shaded bead preview, high-res numbered pegboard blueprint, multi-page A4 split-board PDF, and bill-of-materials CSV locally.',
        },
      ],
      highlights: [
        {
          title: 'Perceptual OKLab Matching & Out-of-Stock Remapping',
          description:
            'Maps source pixels to real Perler, Hama, Artkal, and MARD 221 bead codes in OKLab space, preserving highlights and remapping excluded colors automatically.',
        },
        {
          title: 'Automatic A/B/C/D Multi-Board Splitting & A4 PDF',
          description:
            'Splits large patterns across 29x29 or 52x52 pegboards with orange seam lines, 4-sided 5-cell coordinate ticks, minimap callouts, and 1 A4 PDF page per board.',
        },
        {
          title: 'Interactive Pixel Editing & Local Background Cutout',
          description:
            'Paint, erase, pick, or swap bead colors with 50-step Undo/Redo, plus instant border flood-fill or local MODNet FP16 portrait matting with zero uploads.',
        },
      ],
      faqs: [
        {
          question: 'Which fuse-bead color palettes are supported in Moklu?',
          answer:
            'Moklu includes built-in public color tables for Perler, MARD 221 (skipping transparent H1), Hama, and Artkal. You can switch brands anytime and click any BOM swatch to exclude out-of-stock bead codes and remap them automatically.',
        },
        {
          question: 'How does multi-board A/B/C/D splitting work for large bead patterns?',
          answer:
            'Set your pegboard size (29x29 for standard 5mm trays, 52x52 for mini boards, or a custom size from 10 to 64). Moklu divides larger patterns into labeled A, B, C, D board slices with per-board bead counts and exports a multi-page A4 PDF containing the full overview plus one page per board.',
        },
        {
          question: 'Can I remove the photo background before generating a Perler bead pattern?',
          answer:
            'Yes. Use 1-click border flood-fill to clear solid white or colored backdrops instantly, or run the optional browser-local MODNet FP16 AI portrait cutout to isolate people and pets without uploading photos to any server.',
        },
        {
          question: 'What is the difference between Illustration, Photo, and Pixel Art sampling modes?',
          answer:
            'Illustration mode preserves crisp line-art edges without muddy anti-aliased fringes, Photo mode uses center-weighted averaging for smooth tonal portraits, and Pixel Art mode samples nearest cell centers for crisp sprite sheets.',
        },
      ],
    },
  },
}
