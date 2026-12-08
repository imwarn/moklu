/**
 * [INPUT]: depends on DeviceFrameFinish from @/types and getFrameFinishPalette from ./frameTransform
 * [OUTPUT]: exports renderAppleWatchSvg, APPLE_WATCH_SVG, and default export
 * [POS]: Apple Watch masked vector bezel with metallic finish support of src/assets/mockups/; registered in registry.ts and paired with APPLE_WATCH in specs.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { getFrameFinishPalette } from './frameTransform'

/**
 * Apple Watch mockup SVG as a string.
 * Screen area is TRULY transparent via SVG mask.
 * ViewBox: 0 0 422 514
 */
export function renderAppleWatchSvg(finish: DeviceFrameFinish = 'dark'): string {
  const p = getFrameFinishPalette(finish)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 422 514" fill="none">
  <defs>
    <linearGradient id="aw-case" x1="8" y1="8" x2="414" y2="506" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.bodyStart}"/>
      <stop offset="24%" stop-color="${p.bodyMid1}"/>
      <stop offset="62%" stop-color="${p.bodyMid2}"/>
      <stop offset="100%" stop-color="${p.bodyEnd}"/>
    </linearGradient>
    <linearGradient id="aw-edge" x1="0" y1="0" x2="0" y2="514" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="48%" stop-color="${p.edgeMid}"/>
      <stop offset="100%" stop-color="${p.edgeBottom}"/>
    </linearGradient>

    <!-- MASK: white = show case, black = transparent screen hole -->
    <mask id="aw-mask">
      <rect x="8" y="8" width="398" height="498" rx="108" fill="white"/>
      <rect x="25" y="25" width="364" height="464" rx="91" fill="black"/>
    </mask>
  </defs>

  <!-- Curved aluminum case + dark glass rim — masked to the bezel only -->
  <rect x="8" y="8" width="398" height="498" rx="108"
    fill="url(#aw-case)" mask="url(#aw-mask)"/>
  <rect x="17" y="17" width="380" height="480" rx="99"
    fill="#090a0e" mask="url(#aw-mask)"/>
  <rect x="8" y="8" width="398" height="498" rx="108"
    fill="none" stroke="url(#aw-edge)" stroke-width="2" mask="url(#aw-mask)"/>

  <!-- Screen edge gives the thin bezel depth without filling the display -->
  <rect x="25" y="25" width="364" height="464" rx="91"
    fill="none" stroke="${p.innerShadow}" stroke-width="5"/>
  <rect x="25" y="25" width="364" height="464" rx="91"
    fill="none" stroke="${p.innerRim}" stroke-width="1.25"/>

  <!-- Digital Crown and side button -->
  <rect x="402" y="179" width="15" height="76" rx="7.5" fill="${p.buttonBase}"/>
  <rect x="405" y="184" width="12" height="66" rx="6" fill="${p.buttonHighlight}"/>
  <rect x="406" y="274" width="10" height="53" rx="5" fill="${p.buttonBase}"/>
  <path d="M408 191V244M412 191V244" stroke="rgba(0,0,0,0.30)" stroke-width="1"/>
</svg>`
}

export const APPLE_WATCH_SVG = renderAppleWatchSvg('dark')
export default APPLE_WATCH_SVG
