/**
 * [INPUT]: depends on ExtendedLocaleBundle type from ../../types.ts
 * [OUTPUT]: exports EN_EXTENDED_LOCALE containing English /tools/ directory UI labels and full SEO RouteCopy for tools and perler-bead-pattern-generator
 * [POS]: lazy-loaded English extended locale chunk within src/seo/locales/extended, dynamically imported only on /tools/ and extended tool routes (eagerly loaded in SSR/Node/Vitest)
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { ExtendedLocaleBundle } from '../../types.ts'

export const EN_EXTENDED_LOCALE: ExtendedLocaleBundle = {
  code: 'en',
  directoryUi: {
    searchPlaceholder: 'Search tools by task, format, or brand (e.g. Perler, HEIC, PDF, DS-160)...',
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
      'Specialized browser apps built for craft, pixel design, and creative workflows without cluttering the quick workbench.',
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
        'Browse every Moklu 100% browser-local tool in one directory: Perler Bead Pattern Generator, device mockups, image merger, carousel splitter, HEIC/Target-KB compressor, ID photo maker, and Moklu Studio.',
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
            'Keep the 8 daily image utilities instant while discovering specialized apps like the Fuse-Bead Pattern Generator in one place.',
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
            'Core Tools are the 8 everyday image utilities pinned in the quick tab bar (Mockups, Merge, Split, Compress, Resize, Annotate, ID Photo, ID Card). Extended Tools are specialized creative apps like the Perler Bead Pattern Generator with their own dedicated workspace so the main bar stays fast and uncluttered.',
        },
        {
          question: 'Do extended tools in the Moklu directory upload images to a server?',
          answer:
            'No. Extended tools follow the same 100% browser-local privacy architecture as core tools, running pixel math, PDF generation, and optional cached WASM models locally on your device.',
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
