/**
 * [INPUT]: depends on DeviceFrameFinish from @/types and getFrameFinishPalette from ./frameTransform
 * [OUTPUT]: exports renderWearOsSvg, WEAR_OS_SVG, and default export
 * [POS]: circular Wear OS watch masked vector bezel with metallic finish support of src/assets/mockups/; registered in registry.ts and paired with WEAR_OS in specs.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { getFrameFinishPalette } from './frameTransform'

/**
 * Wear OS watch mockup SVG as a string.
 * Screen area is TRULY transparent via SVG mask.
 * ViewBox: 0 0 480 480
 */
export function renderWearOsSvg(finish: DeviceFrameFinish = 'dark'): string {
  const p = getFrameFinishPalette(finish)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480" fill="none">
  <defs>
    <radialGradient id="wo-case" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse"
      gradientTransform="translate(178 128) rotate(55) scale(445)">
      <stop offset="0%" stop-color="${p.bodyStart}"/>
      <stop offset="36%" stop-color="${p.bodyMid1}"/>
      <stop offset="76%" stop-color="${p.bodyMid2}"/>
      <stop offset="100%" stop-color="${p.bodyEnd}"/>
    </radialGradient>
    <linearGradient id="wo-edge" x1="240" y1="14" x2="240" y2="466" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="52%" stop-color="${p.edgeMid}"/>
      <stop offset="100%" stop-color="${p.edgeBottom}"/>
    </linearGradient>

    <!-- MASK: white = show case, black = transparent circular screen hole -->
    <mask id="wo-mask">
      <circle cx="240" cy="240" r="226" fill="white"/>
      <rect x="31" y="31" width="418" height="418" rx="209" fill="black"/>
    </mask>
  </defs>

  <!-- Side controls — drawn BEFORE the case so the masked case body covers each
       buried root and only the protruding head reads outside the bezel. -->
  <rect x="458" y="204" width="20" height="72" rx="10" fill="${p.buttonBase}"
    stroke="rgba(255,255,255,0.09)" stroke-width="1"/>
  <rect x="461" y="212" width="12" height="56" rx="6" fill="${p.buttonHighlight}"/>

  <rect x="458" y="218" width="18" height="44" rx="9" fill="${p.buttonBase}"
    stroke="rgba(255,255,255,0.09)" stroke-width="1" transform="rotate(-32 240 240)"/>
  <rect x="461" y="225" width="10" height="30" rx="5" fill="${p.buttonHighlight}"
    transform="rotate(-32 240 240)"/>

  <!-- Round case + dark inner bezel — masked to the bezel only -->
  <circle cx="240" cy="240" r="226" fill="url(#wo-case)" mask="url(#wo-mask)"/>
  <circle cx="240" cy="240" r="216" fill="#090a0e" mask="url(#wo-mask)"/>
  <circle cx="240" cy="240" r="226" fill="none" stroke="url(#wo-edge)" stroke-width="2" mask="url(#wo-mask)"/>

  <!-- Raised inner glass rim -->
  <circle cx="240" cy="240" r="209" fill="none" stroke="${p.innerShadow}" stroke-width="5"/>
  <circle cx="240" cy="240" r="209" fill="none" stroke="${p.innerRim}" stroke-width="1.25"/>
</svg>`
}

export const WEAR_OS_SVG = renderWearOsSvg('dark')
export default WEAR_OS_SVG
