/**
 * [INPUT]: depends on DeviceFrameFinish from @/types and getFrameFinishPalette from ./frameTransform
 * [OUTPUT]: exports renderIphone16ProSvg, IPHONE_16_PRO_SVG, and default export
 * [POS]: iPhone 16 Pro (with Dynamic Island and metallic titanium finish support) masked vector bezel of src/assets/mockups/; registered in registry.ts and paired with IPHONE_16_PRO in specs.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { getFrameFinishPalette } from './frameTransform'

/**
 * iPhone 16 Pro mockup SVG as a string.
 * The screen area is TRULY transparent via an SVG mask —
 * the mask paints the entire phone white except the screen (black = transparent).
 * ViewBox: 0 0 390 844
 */
export function renderIphone16ProSvg(finish: DeviceFrameFinish = 'dark'): string {
  const p = getFrameFinishPalette(finish)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" fill="none">
  <defs>
    <linearGradient id="ip-frame" x1="0" y1="0" x2="390" y2="844" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.bodyStart}"/>
      <stop offset="28%" stop-color="${p.bodyMid1}"/>
      <stop offset="64%" stop-color="${p.bodyMid2}"/>
      <stop offset="100%" stop-color="${p.bodyEnd}"/>
    </linearGradient>
    <linearGradient id="ip-edge" x1="195" y1="0" x2="195" y2="844" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="48%" stop-color="${p.edgeMid}"/>
      <stop offset="100%" stop-color="${p.edgeBottom}"/>
    </linearGradient>
    <linearGradient id="ip-glare" x1="0" y1="0" x2="190" y2="300" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.glareTop}"/>
      <stop offset="50%" stop-color="rgba(255,255,255,0)"/>
    </linearGradient>

    <!-- MASK: white = show frame, black = transparent (screen hole) -->
    <mask id="ip-mask">
      <rect x="0" y="0" width="390" height="844" rx="58" fill="white"/>
      <rect x="14" y="14" width="362" height="816" rx="44" fill="black"/>
    </mask>
    <clipPath id="ip-screen-clip">
      <rect x="14" y="14" width="362" height="816" rx="44"/>
    </clipPath>
  </defs>

  <!-- Titanium frame body + recessed black display glass bezel, masked to bezel only -->
  <rect x="0" y="0" width="390" height="844" rx="58"
    fill="url(#ip-frame)" mask="url(#ip-mask)"/>
  <rect x="4.5" y="4.5" width="381" height="835" rx="53.5"
    fill="#0a0b10" mask="url(#ip-mask)"/>

  <!-- Metallic edge highlight — also masked to bezel only -->
  <rect x="0.75" y="0.75" width="388.5" height="842.5" rx="57.25"
    fill="none" stroke="url(#ip-edge)" stroke-width="1.6" mask="url(#ip-mask)"/>

  <!-- Inner bezel shadow ring (dark inner edge of the bezel) -->
  <rect x="14" y="14" width="362" height="816" rx="44"
    fill="none" stroke="${p.innerShadow}" stroke-width="4.5"/>

  <!-- Inner highlight ring (subtle light edge) -->
  <rect x="14" y="14" width="362" height="816" rx="44"
    fill="none" stroke="${p.innerRim}" stroke-width="1.2"/>

  <!-- Dynamic Island (floating pill above screen content) -->
  <g data-camera-cutout="true">
    <rect x="145" y="26" width="100" height="34" rx="17" fill="#06060c"/>
    <rect x="145" y="26" width="100" height="34" rx="17"
      fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
    <circle cx="222" cy="43" r="5.2" fill="#111520"/>
    <circle cx="220.6" cy="41.6" r="1.4" fill="rgba(120,160,255,0.28)"/>
  </g>

  <!-- Side buttons — action, volume up, volume down, power -->
  <rect x="-3" y="130" width="5" height="38" rx="2.5" fill="${p.buttonHighlight}"/>
  <rect x="-3" y="180" width="5" height="60" rx="2.5" fill="${p.buttonHighlight}"/>
  <rect x="-3" y="258" width="5" height="60" rx="2.5" fill="${p.buttonHighlight}"/>
  <rect x="388" y="210" width="5" height="90" rx="2.5" fill="${p.buttonHighlight}"/>

  <!-- Screen glare (very subtle, clipped over screen) -->
  <rect x="14" y="14" width="362" height="816"
    fill="url(#ip-glare)" clip-path="url(#ip-screen-clip)"/>
</svg>`
}

export const IPHONE_16_PRO_SVG = renderIphone16ProSvg('dark')
export default IPHONE_16_PRO_SVG
