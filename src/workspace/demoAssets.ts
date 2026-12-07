/**
 * [INPUT]: depends on nanoid, BRAND_DARK and BRAND_LIGHT from @/theme/brand, makeSvgImageDataUrl from @/utils/quickPreview, and WorkspaceImageInput from ./types
 * [OUTPUT]: exports DemoVariant, createDemoScreenshotDataUrl, createDemoImageInput, createDemoPortraitDataUrl, and createDemoPortraitInput for instant zero-network demo previews
 * [POS]: deterministic SVG specimen generator for src/workspace; enables 0-second previews across Mockup, Merge, Split, Compress, Resize, ID Photo, and ID Card tools
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { nanoid } from 'nanoid'
import { BRAND_DARK, BRAND_LIGHT } from '@/theme/brand'
import { makeSvgImageDataUrl } from '@/utils/quickPreview'
import type { WorkspaceImageInput } from './types'

export type DemoVariant =
  | 'saas'
  | 'mobile'
  | 'photo-1'
  | 'photo-2'
  | 'photo-3'
  | 'panorama'
  | 'id-front'
  | 'id-back'

export function createDemoScreenshotDataUrl(variant: DemoVariant = 'saas'): string {
  if (variant === 'mobile') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="780" height="1688" viewBox="0 0 780 1688">
      <defs>
        <linearGradient id="mbg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${BRAND_DARK.surface}"/><stop offset="100%" stop-color="#18181b"/>
        </linearGradient>
        <linearGradient id="mcard" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${BRAND_LIGHT.accentStrong}"/><stop offset="100%" stop-color="${BRAND_LIGHT.accent}"/>
        </linearGradient>
      </defs>
      <rect width="780" height="1688" fill="url(#mbg)"/>
      <rect x="48" y="140" width="684" height="320" rx="36" fill="url(#mcard)"/>
      <text x="92" y="232" fill="#ffffff" font-family="system-ui,sans-serif" font-size="30" font-weight="600">Moklu Local Frame</text>
      <text x="92" y="324" fill="#ffffff" font-family="system-ui,sans-serif" font-size="68" font-weight="800">Portrait 9:16</text>
      <text x="92" y="392" fill="${BRAND_LIGHT.accentSoft}" font-family="system-ui,sans-serif" font-size="28">Browser-native screenshot export</text>
      <rect x="48" y="504" width="684" height="220" rx="28" fill="${BRAND_DARK.panel}" stroke="${BRAND_DARK.border}" stroke-width="2"/>
      <rect x="88" y="556" width="220" height="22" rx="11" fill="#a1a1aa"/>
      <rect x="88" y="606" width="460" height="16" rx="8" fill="#52525b"/>
      <rect x="88" y="648" width="360" height="16" rx="8" fill="#3f3f46"/>
      <rect x="48" y="764" width="324" height="260" rx="28" fill="${BRAND_DARK.panel}" stroke="${BRAND_DARK.border}" stroke-width="2"/>
      <rect x="408" y="764" width="324" height="260" rx="28" fill="${BRAND_DARK.panel}" stroke="${BRAND_DARK.border}" stroke-width="2"/>
      <rect x="88" y="812" width="128" height="24" rx="12" fill="${BRAND_DARK.accent}" opacity="0.9"/>
      <rect x="88" y="868" width="220" height="16" rx="8" fill="#71717a"/>
      <rect x="88" y="906" width="180" height="16" rx="8" fill="#3f3f46"/>
      <rect x="448" y="812" width="128" height="24" rx="12" fill="#3f3f46"/>
      <rect x="448" y="868" width="220" height="16" rx="8" fill="#71717a"/>
      <rect x="448" y="906" width="164" height="16" rx="8" fill="#3f3f46"/>
      <rect x="48" y="1064" width="684" height="460" rx="28" fill="${BRAND_DARK.panel}" stroke="${BRAND_DARK.border}" stroke-width="2"/>
      <rect x="92" y="1116" width="596" height="356" rx="20" fill="${BRAND_DARK.surface}" stroke="${BRAND_DARK.border}" stroke-width="2"/>
      <rect x="132" y="1164" width="516" height="260" rx="14" fill="#18181b" stroke="${BRAND_DARK.accent}" stroke-width="2" stroke-opacity="0.5"/>
    </svg>`
    return makeSvgImageDataUrl(svg)
  }

  if (variant === 'photo-1' || variant === 'photo-2' || variant === 'photo-3') {
    const palettes = {
      'photo-1': { a: '#18181b', b: '#3f3f46', label: 'Hero Capture', stat: '16:10 · Crisp UI' },
      'photo-2': { a: BRAND_LIGHT.accentStrong, b: '#ea580c', label: 'Feature Highlight', stat: 'Zero-Upload Engine' },
      'photo-3': { a: '#0f766e', b: '#115e59', label: 'Export Ready', stat: 'PNG · WebP · ZIP' },
    }[variant]
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640">
      <defs>
        <linearGradient id="pg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${palettes.a}"/><stop offset="100%" stop-color="${palettes.b}"/>
        </linearGradient>
      </defs>
      <rect width="960" height="640" fill="url(#pg)"/>
      <circle cx="780" cy="140" r="180" fill="#ffffff" opacity="0.12"/>
      <rect x="64" y="64" width="832" height="512" rx="28" fill="${BRAND_DARK.surface}" opacity="0.28"/>
      <text x="112" y="250" fill="#ffffff" font-family="system-ui,sans-serif" font-size="52" font-weight="800">${palettes.label}</text>
      <text x="112" y="324" fill="#fafafa" font-family="system-ui,sans-serif" font-size="30" opacity="0.9">${palettes.stat}</text>
      <rect x="112" y="390" width="280" height="52" rx="26" fill="#ffffff" opacity="0.2"/>
      <text x="152" y="425" fill="#ffffff" font-family="system-ui,sans-serif" font-size="22" font-weight="600">Moklu Local Studio</text>
    </svg>`
    return makeSvgImageDataUrl(svg)
  }

  if (variant === 'panorama') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1000" viewBox="0 0 2400 1000">
      <defs>
        <linearGradient id="pan" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stop-color="${BRAND_DARK.surface}"/>
          <stop offset="55%" stop-color="#27272a"/>
          <stop offset="100%" stop-color="${BRAND_LIGHT.accentStrong}"/>
        </linearGradient>
      </defs>
      <rect width="2400" height="1000" fill="url(#pan)"/>
      <circle cx="420" cy="300" r="240" fill="#fafafa" opacity="0.08"/>
      <circle cx="1220" cy="640" r="320" fill="${BRAND_DARK.accent}" opacity="0.2"/>
      <circle cx="1980" cy="340" r="260" fill="${BRAND_DARK.warning}" opacity="0.18"/>
      <path d="M0 780 Q 480 540 960 720 T 1920 660 T 2400 760 L 2400 1000 L 0 1000 Z" fill="${BRAND_DARK.surface}" opacity="0.5"/>
      <text x="140" y="470" fill="#ffffff" font-family="system-ui,sans-serif" font-size="84" font-weight="800">WIDE PANORAMA</text>
      <text x="140" y="560" fill="#e4e4e7" font-family="system-ui,sans-serif" font-size="42">Slide 1 → Slide 2 → Slide 3 · Built for Social Carousels</text>
    </svg>`
    return makeSvgImageDataUrl(svg)
  }

  if (variant === 'id-front' || variant === 'id-back') {
    const isFront = variant === 'id-front'
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1011" height="638" viewBox="0 0 1011 638">
      <defs>
        <linearGradient id="idg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fafafa"/><stop offset="100%" stop-color="#f4f4f5"/>
        </linearGradient>
      </defs>
      <rect width="1011" height="638" rx="34" fill="url(#idg)" stroke="#a1a1aa" stroke-width="4"/>
      <rect x="0" y="0" width="1011" height="112" rx="34" fill="#18181b"/>
      <text x="52" y="72" fill="#ffffff" font-family="system-ui,sans-serif" font-size="34" font-weight="700">${isFront ? 'SAMPLE IDENTITY CARD · FRONT' : 'SAMPLE IDENTITY CARD · BACK'}</text>
      ${isFront
        ? `<rect x="56" y="158" width="230" height="300" rx="18" fill="#d4d4d8"/>
           <circle cx="171" cy="264" r="54" fill="#71717a"/>
           <path d="M96 426 Q171 344 246 426" fill="#71717a"/>
           <text x="332" y="218" fill="#18181b" font-family="system-ui,sans-serif" font-size="36" font-weight="700">ALEX SAMPLE</text>
           <text x="332" y="276" fill="#3f3f46" font-family="system-ui,sans-serif" font-size="24">DEMO SPECIMEN · NOT REAL ID</text>
           <rect x="332" y="324" width="540" height="22" rx="11" fill="#a1a1aa" opacity="0.5"/>
           <rect x="332" y="372" width="420" height="22" rx="11" fill="#a1a1aa" opacity="0.4"/>
           <text x="56" y="574" fill="#27272a" font-family="monospace" font-size="30">ID 0000-0000-0000-SAMPLE</text>`
        : `<rect x="56" y="156" width="899" height="86" rx="10" fill="#27272a"/>
           <text x="56" y="314" fill="#18181b" font-family="system-ui,sans-serif" font-size="28" font-weight="600">ISSUING AUTHORITY: DEMO LAB</text>
           <text x="56" y="368" fill="#3f3f46" font-family="system-ui,sans-serif" font-size="24">VALIDITY: 2026.01.01 - 2036.01.01</text>
           <text x="56" y="540" fill="#52525b" font-family="monospace" font-size="26">ID&lt;&lt;SAMPLE&lt;&lt;MOKLU&lt;&lt;LOCAL&lt;&lt;ONLY&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;</text>`}
    </svg>`
    return makeSvgImageDataUrl(svg)
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="900" viewBox="0 0 1440 900">
    <defs>
      <pattern id="moklu-dots" width="24" height="24" patternUnits="userSpaceOnUse">
        <circle cx="12" cy="12" r="1.4" fill="#d4d4d8"/>
      </pattern>
    </defs>
    <rect width="1440" height="900" fill="${BRAND_LIGHT.surface}"/>
    <rect x="260" y="96" width="1180" height="804" fill="url(#moklu-dots)"/>

    <!-- Left Studio Sidebar -->
    <rect x="0" y="0" width="260" height="900" fill="${BRAND_DARK.surface}"/>
    <rect x="28" y="32" width="36" height="36" rx="9" fill="#18181b" stroke="#27272a" stroke-width="2"/>
    <rect x="37" y="41" width="18" height="18" rx="4" fill="${BRAND_LIGHT.accent}"/>
    <text x="78" y="57" fill="#ffffff" font-family="system-ui,sans-serif" font-size="21" font-weight="700">Moklu Studio</text>

    <text x="28" y="114" fill="#71717a" font-family="system-ui,sans-serif" font-size="12" font-weight="700" letter-spacing="1.5">LAYERS</text>
    <rect x="20" y="132" width="220" height="44" rx="10" fill="#18181b" stroke="${BRAND_DARK.accent}" stroke-width="1.5"/>
    <rect x="36" y="147" width="14" height="14" rx="3" fill="${BRAND_LIGHT.accent}"/>
    <text x="62" y="160" fill="#f4f4f5" font-family="system-ui,sans-serif" font-size="15" font-weight="600">Browser Frame</text>

    <rect x="20" y="188" width="220" height="40" rx="10" fill="#141417"/>
    <rect x="36" y="201" width="14" height="14" rx="3" fill="#52525b"/>
    <text x="62" y="214" fill="#a1a1aa" font-family="system-ui,sans-serif" font-size="15">Headline Callout</text>

    <rect x="20" y="238" width="220" height="40" rx="10" fill="#141417"/>
    <rect x="36" y="251" width="14" height="14" rx="3" fill="#3f3f46"/>
    <text x="62" y="264" fill="#a1a1aa" font-family="system-ui,sans-serif" font-size="15">Spotlight Blur</text>

    <rect x="20" y="288" width="220" height="40" rx="10" fill="#141417"/>
    <rect x="36" y="301" width="14" height="14" rx="3" fill="#27272a"/>
    <text x="62" y="314" fill="#a1a1aa" font-family="system-ui,sans-serif" font-size="15">Backdrop Canvas</text>

    <text x="28" y="384" fill="#71717a" font-family="system-ui,sans-serif" font-size="12" font-weight="700" letter-spacing="1.5">PALETTE</text>
    <rect x="28" y="402" width="44" height="44" rx="10" fill="#f4f4f5" stroke="${BRAND_LIGHT.accent}" stroke-width="2.5"/>
    <rect x="84" y="402" width="44" height="44" rx="10" fill="#18181b" stroke="#3f3f46" stroke-width="1.5"/>
    <rect x="140" y="402" width="44" height="44" rx="10" fill="#f4efe9" stroke="#3f3f46" stroke-width="1.5"/>
    <rect x="196" y="402" width="44" height="44" rx="10" fill="${BRAND_LIGHT.accent}"/>

    <rect x="20" y="796" width="220" height="72" rx="12" fill="#141417" stroke="#27272a" stroke-width="1.5"/>
    <text x="38" y="826" fill="#f4f4f5" font-family="system-ui,sans-serif" font-size="14" font-weight="600">On-Device Canvas</text>
    <text x="38" y="850" fill="#a1a1aa" font-family="system-ui,sans-serif" font-size="13">Zero server uploads</text>

    <!-- Top Workspace Bar -->
    <rect x="260" y="0" width="1180" height="96" fill="${BRAND_LIGHT.panel}"/>
    <line x1="260" y1="96" x2="1440" y2="96" stroke="${BRAND_LIGHT.border}" stroke-width="2"/>
    <text x="308" y="56" fill="${BRAND_LIGHT.ink}" font-family="system-ui,sans-serif" font-size="26" font-weight="800">Release Frame Workspace</text>
    <rect x="654" y="32" width="136" height="32" rx="16" fill="${BRAND_LIGHT.accentSoft}" stroke="${BRAND_LIGHT.accent}" stroke-opacity="0.3"/>
    <text x="680" y="53" fill="${BRAND_LIGHT.accentText}" font-family="system-ui,sans-serif" font-size="14" font-weight="700">16:9 Canvas</text>

    <rect x="1080" y="26" width="134" height="44" rx="10" fill="${BRAND_LIGHT.panel}" stroke="${BRAND_LIGHT.border}" stroke-width="2"/>
    <text x="1108" y="54" fill="${BRAND_LIGHT.ink}" font-family="system-ui,sans-serif" font-size="15" font-weight="600">Copy PNG</text>
    <rect x="1230" y="26" width="166" height="44" rx="10" fill="${BRAND_LIGHT.accentStrong}"/>
    <text x="1268" y="54" fill="#ffffff" font-family="system-ui,sans-serif" font-size="15" font-weight="700">Export PNG</text>

    <!-- Center Frame Composition Stage -->
    <rect x="308" y="140" width="760" height="712" rx="22" fill="${BRAND_LIGHT.panel}" stroke="${BRAND_LIGHT.border}" stroke-width="2"/>
    <rect x="348" y="180" width="680" height="500" rx="18" fill="#f4f4f5" stroke="#e4e4e7" stroke-width="2"/>
    <rect x="392" y="224" width="592" height="412" rx="14" fill="#ffffff" stroke="#d4d4d8" stroke-width="2"/>
    <rect x="392" y="224" width="592" height="44" rx="14" fill="#18181b"/>
    <rect x="392" y="254" width="592" height="14" fill="#18181b"/>
    <circle cx="418" cy="246" r="5" fill="#52525b"/>
    <circle cx="436" cy="246" r="5" fill="#52525b"/>
    <circle cx="454" cy="246" r="5" fill="#52525b"/>
    <rect x="492" y="236" width="392" height="20" rx="6" fill="#27272a"/>

    <!-- Inner Mockup Editorial Composition -->
    <rect x="432" y="308" width="96" height="26" rx="13" fill="${BRAND_LIGHT.accentSoft}"/>
    <text x="450" y="326" fill="${BRAND_LIGHT.accentText}" font-family="system-ui,sans-serif" font-size="13" font-weight="700">MOKLU</text>
    <text x="432" y="388" fill="${BRAND_LIGHT.ink}" font-family="system-ui,sans-serif" font-size="40" font-weight="800">Frame, Redact, Export.</text>
    <text x="432" y="428" fill="${BRAND_LIGHT.muted}" font-family="system-ui,sans-serif" font-size="20">Clean browser and device screenshots built locally.</text>
    <rect x="432" y="468" width="248" height="128" rx="14" fill="#fafafa" stroke="#e4e4e7" stroke-width="2"/>
    <rect x="454" y="492" width="76" height="14" rx="7" fill="${BRAND_LIGHT.accent}"/>
    <rect x="454" y="522" width="196" height="12" rx="6" fill="#d4d4d8"/>
    <rect x="454" y="548" width="154" height="12" rx="6" fill="#e4e4e7"/>
    <rect x="700" y="468" width="244" height="128" rx="14" fill="#18181b"/>
    <rect x="724" y="492" width="94" height="14" rx="7" fill="#f4f4f5"/>
    <rect x="724" y="522" width="184" height="12" rx="6" fill="#52525b"/>
    <rect x="724" y="548" width="138" height="12" rx="6" fill="#3f3f46"/>

    <!-- Stage Footer Spec Row -->
    <text x="348" y="726" fill="${BRAND_LIGHT.ink}" font-family="system-ui,sans-serif" font-size="18" font-weight="700">Browser Chrome · Studio Mist</text>
    <text x="348" y="758" fill="${BRAND_LIGHT.muted}" font-family="system-ui,sans-serif" font-size="15">1600 x 900 px · Lossless PNG · EXIF stripped on export</text>
    <rect x="348" y="786" width="680" height="32" rx="8" fill="#fafafa" stroke="#e4e4e7" stroke-width="1.5"/>
    <rect x="356" y="794" width="280" height="16" rx="6" fill="${BRAND_LIGHT.accent}" opacity="0.22"/>
    <rect x="648" y="794" width="180" height="16" rx="6" fill="#e4e4e7"/>

    <!-- Right Inspector Panel -->
    <rect x="1096" y="140" width="300" height="712" rx="22" fill="${BRAND_LIGHT.panel}" stroke="${BRAND_LIGHT.border}" stroke-width="2"/>
    <text x="1126" y="186" fill="${BRAND_LIGHT.ink}" font-family="system-ui,sans-serif" font-size="18" font-weight="700">Export Settings</text>
    <line x1="1126" y1="208" x2="1366" y2="208" stroke="${BRAND_LIGHT.border}" stroke-width="1.5"/>

    <text x="1126" y="246" fill="${BRAND_LIGHT.muted}" font-family="system-ui,sans-serif" font-size="13" font-weight="700">FORMAT</text>
    <rect x="1126" y="262" width="74" height="38" rx="8" fill="${BRAND_LIGHT.accentStrong}"/>
    <text x="1147" y="286" fill="#ffffff" font-family="system-ui,sans-serif" font-size="14" font-weight="700">PNG</text>
    <rect x="1210" y="262" width="74" height="38" rx="8" fill="#fafafa" stroke="${BRAND_LIGHT.border}" stroke-width="1.5"/>
    <text x="1227" y="286" fill="${BRAND_LIGHT.ink}" font-family="system-ui,sans-serif" font-size="14" font-weight="600">WebP</text>
    <rect x="1294" y="262" width="72" height="38" rx="8" fill="#fafafa" stroke="${BRAND_LIGHT.border}" stroke-width="1.5"/>
    <text x="1312" y="286" fill="${BRAND_LIGHT.ink}" font-family="system-ui,sans-serif" font-size="14" font-weight="600">JPEG</text>

    <text x="1126" y="346" fill="${BRAND_LIGHT.muted}" font-family="system-ui,sans-serif" font-size="13" font-weight="700">FRAME RATIO</text>
    <rect x="1126" y="362" width="240" height="42" rx="10" fill="#fafafa" stroke="${BRAND_LIGHT.border}" stroke-width="1.5"/>
    <text x="1144" y="388" fill="${BRAND_LIGHT.ink}" font-family="system-ui,sans-serif" font-size="15" font-weight="600">16:9 Widescreen</text>

    <text x="1126" y="450" fill="${BRAND_LIGHT.muted}" font-family="system-ui,sans-serif" font-size="13" font-weight="700">PADDING &amp; SHADOW</text>
    <rect x="1126" y="470" width="240" height="8" rx="4" fill="#e4e4e7"/>
    <rect x="1126" y="470" width="156" height="8" rx="4" fill="${BRAND_LIGHT.accent}"/>
    <circle cx="1282" cy="474" r="9" fill="#ffffff" stroke="${BRAND_LIGHT.accent}" stroke-width="3"/>

    <rect x="1126" y="514" width="240" height="8" rx="4" fill="#e4e4e7"/>
    <rect x="1126" y="514" width="112" height="8" rx="4" fill="${BRAND_LIGHT.accent}"/>
    <circle cx="1238" cy="518" r="9" fill="#ffffff" stroke="${BRAND_LIGHT.accent}" stroke-width="3"/>

    <rect x="1126" y="576" width="240" height="120" rx="14" fill="#fafafa" stroke="${BRAND_LIGHT.border}" stroke-width="1.5"/>
    <text x="1146" y="610" fill="${BRAND_LIGHT.ink}" font-family="system-ui,sans-serif" font-size="15" font-weight="700">Privacy Check</text>
    <text x="1146" y="638" fill="${BRAND_LIGHT.muted}" font-family="system-ui,sans-serif" font-size="14">Processed locally in RAM</text>
    <text x="1146" y="666" fill="${BRAND_LIGHT.success}" font-family="system-ui,sans-serif" font-size="14" font-weight="600">Ready for instant download</text>

    <rect x="1126" y="768" width="240" height="48" rx="10" fill="${BRAND_LIGHT.ink}"/>
    <text x="1182" y="798" fill="#ffffff" font-family="system-ui,sans-serif" font-size="15" font-weight="700">Open in Studio</text>
  </svg>`
  return makeSvgImageDataUrl(svg)
}

export function createDemoImageInput(variant: DemoVariant, name: string): WorkspaceImageInput {
  const dims: Record<DemoVariant, { w: number; h: number }> = {
    saas: { w: 1440, h: 900 },
    mobile: { w: 780, h: 1688 },
    'photo-1': { w: 960, h: 640 },
    'photo-2': { w: 960, h: 640 },
    'photo-3': { w: 960, h: 640 },
    panorama: { w: 2400, h: 1000 },
    'id-front': { w: 1011, h: 638 },
    'id-back': { w: 1011, h: 638 },
  }
  const dataUrl = createDemoScreenshotDataUrl(variant)
  return {
    id: nanoid(10),
    name,
    width: dims[variant].w,
    height: dims[variant].h,
    dataUrl,
    sizeBytes: dataUrl.length,
    mimeType: 'image/svg+xml',
    isDemo: true,
  }
}

/**
 * Generates a deterministic 720x960 studio portrait SVG over a soft off-white backdrop
 * (#F4F6FA) so users can test background swaps, 3-color grids, and print sheets offline.
 */
export function createDemoPortraitDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="960" viewBox="0 0 720 960">
    <rect width="720" height="960" fill="#F4F6FA"/>
    <g id="shoulders">
      <path d="M96 960 C112 752 204 662 360 662 C516 662 608 752 624 960 Z" fill="#1E293B"/>
      <path d="M262 674 L360 854 L458 674 L424 654 L360 722 L296 654 Z" fill="#FFFFFF"/>
      <path d="M294 656 L354 780 L310 796 L252 686 Z" fill="#F1F5F9"/>
      <path d="M426 656 L366 780 L410 796 L468 686 Z" fill="#F1F5F9"/>
      <path d="M342 742 L378 742 L386 960 L334 960 Z" fill="#334155"/>
      <path d="M336 720 L384 720 L374 756 L346 756 Z" fill="#475569"/>
      <path d="M226 694 L306 960 L248 960 L182 724 Z" fill="#0F172A" opacity="0.35"/>
      <path d="M494 694 L414 960 L472 960 L538 724 Z" fill="#0F172A" opacity="0.35"/>
    </g>
    <g id="neck">
      <path d="M306 544 L414 544 L422 692 Q360 732 298 692 Z" fill="#E8B99B"/>
      <path d="M312 560 Q360 612 408 560 L408 614 Q360 644 312 614 Z" fill="#D49E7E" opacity="0.55"/>
    </g>
    <g id="ears">
      <ellipse cx="216" cy="402" rx="22" ry="44" fill="#EBBF9F"/>
      <ellipse cx="218" cy="404" rx="10" ry="24" fill="#D5A082" opacity="0.65"/>
      <ellipse cx="504" cy="402" rx="22" ry="44" fill="#EBBF9F"/>
      <ellipse cx="502" cy="404" rx="10" ry="24" fill="#D5A082" opacity="0.65"/>
    </g>
    <g id="hair-back">
      <path d="M194 378 C184 236 248 134 360 134 C472 134 536 236 526 378 C518 320 494 274 470 250 L250 250 C226 274 202 320 194 378 Z" fill="#1E2430"/>
    </g>
    <g id="head">
      <path d="M222 366 C222 252 276 190 360 190 C444 190 498 252 498 366 C498 486 436 584 360 584 C284 584 222 486 222 366 Z" fill="#F3CBB0"/>
      <path d="M222 386 C228 492 288 576 360 576 C432 576 492 492 498 386 C496 502 434 590 360 590 C286 590 224 502 222 386 Z" fill="#DFAA8B" opacity="0.35"/>
    </g>
    <g id="hair-front">
      <path d="M214 358 C210 242 264 148 364 146 C462 144 514 236 506 358 C496 314 484 268 456 246 C428 224 388 214 342 224 C300 232 274 258 258 286 C236 296 224 328 214 358 Z" fill="#1E2430"/>
      <path d="M286 168 C338 152 414 162 464 202 C416 184 346 182 286 206 Z" fill="#334155" opacity="0.45"/>
    </g>
    <g id="face-features">
      <path d="M266 346 Q298 334 328 344" fill="none" stroke="#27272A" stroke-width="8" stroke-linecap="round"/>
      <path d="M392 344 Q422 334 454 346" fill="none" stroke="#27272A" stroke-width="8" stroke-linecap="round"/>
      <ellipse cx="300" cy="382" rx="16" ry="11" fill="#FFFFFF"/>
      <circle cx="301" cy="382" r="8" fill="#1E293B"/>
      <circle cx="304" cy="379" r="2.5" fill="#FFFFFF"/>
      <ellipse cx="420" cy="382" rx="16" ry="11" fill="#FFFFFF"/>
      <circle cx="419" cy="382" r="8" fill="#1E293B"/>
      <circle cx="422" cy="379" r="2.5" fill="#FFFFFF"/>
      <path d="M360 388 L354 446 Q360 456 372 448" fill="none" stroke="#C89375" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M324 494 Q360 512 396 494" fill="none" stroke="#B67662" stroke-width="6" stroke-linecap="round"/>
    </g>
  </svg>`
  return makeSvgImageDataUrl(svg)
}

export function createDemoPortraitInput(name = 'demo-portrait.svg'): WorkspaceImageInput {
  const dataUrl = createDemoPortraitDataUrl()
  return {
    id: nanoid(10),
    name,
    width: 720,
    height: 960,
    dataUrl,
    sizeBytes: dataUrl.length,
    mimeType: 'image/svg+xml',
    isDemo: true,
  }
}
