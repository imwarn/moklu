/**
 * [INPUT]: depends on DeviceFrameFinish from @/types and getFrameFinishPalette from ./frameTransform
 * [OUTPUT]: exports renderIpadSvg, IPAD_SVG, and default export
 * [POS]: iPad 13" masked vector bezel with metallic finish support of src/assets/mockups/; registered in registry.ts and paired with IPAD_13 in specs.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { getFrameFinishPalette } from './frameTransform'

/**
 * iPad mockup SVG as a string.
 * Screen area is TRULY transparent via SVG mask.
 * ViewBox: 0 0 420 560
 */
export function renderIpadSvg(finish: DeviceFrameFinish = 'dark'): string {
  const p = getFrameFinishPalette(finish)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 560" fill="none">
  <defs>
    <linearGradient id="ipad-case" x1="22" y1="6" x2="398" y2="554" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.bodyStart}"/>
      <stop offset="22%" stop-color="${p.bodyMid1}"/>
      <stop offset="64%" stop-color="${p.bodyMid2}"/>
      <stop offset="100%" stop-color="${p.bodyEnd}"/>
    </linearGradient>
    <linearGradient id="ipad-edge" x1="210" y1="4" x2="210" y2="556" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="44%" stop-color="${p.edgeMid}"/>
      <stop offset="100%" stop-color="${p.edgeBottom}"/>
    </linearGradient>

    <!-- MASK: white = show case, black = transparent screen hole -->
    <mask id="ipad-mask">
      <rect x="4" y="4" width="412" height="552" rx="24" fill="white"/>
      <rect x="12" y="16" width="396" height="528" rx="10" fill="black"/>
    </mask>
  </defs>

  <!-- Slim aluminum tablet body + recessed dark glass bezel, masked to preserve a transparent display -->
  <rect x="4" y="4" width="412" height="552" rx="24" fill="url(#ipad-case)" mask="url(#ipad-mask)"/>
  <rect x="8" y="8" width="404" height="544" rx="20" fill="#0c0e13" mask="url(#ipad-mask)"/>
  <rect x="4" y="4" width="412" height="552" rx="24" fill="none" stroke="url(#ipad-edge)" stroke-width="2" mask="url(#ipad-mask)"/>

  <!-- Recessed glass rim -->
  <rect x="12" y="16" width="396" height="528" rx="10" fill="none" stroke="${p.innerShadow}" stroke-width="3"/>
  <rect x="12" y="16" width="396" height="528" rx="10" fill="none" stroke="${p.innerRim}" stroke-width="1"/>

  <!-- Centered top camera and understated right-edge controls -->
  <circle cx="210" cy="11" r="2.7" fill="#171b24"/>
  <circle cx="209.3" cy="10.3" r="0.75" fill="rgba(255,255,255,0.26)"/>
  <rect x="414" y="170" width="6" height="54" rx="3" fill="${p.buttonBase}"/>
  <rect x="415" y="174" width="5" height="20" rx="2.5" fill="${p.buttonHighlight}"/>
  <rect x="415" y="200" width="5" height="20" rx="2.5" fill="${p.buttonHighlight}"/>
  <rect x="414" y="254" width="6" height="31" rx="3" fill="${p.buttonBase}"/>
</svg>`
}

export const IPAD_SVG = renderIpadSvg('dark')
export default IPAD_SVG
