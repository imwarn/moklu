/**
 * [INPUT]: depends on DeviceFrameFinish from @/types and getFrameFinishPalette from ./frameTransform
 * [OUTPUT]: exports renderIpadMiniSvg, IPAD_MINI_SVG, and default export
 * [POS]: iPad mini 8.3" compact equal-bezel tablet masked vector bezel of src/assets/mockups/; registered in registry.ts and paired with IPAD_MINI in specs.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { getFrameFinishPalette } from './frameTransform'

/**
 * iPad mini 8.3" mockup SVG (388×576).
 * Compact aluminum chassis (rx=28) with classic equal-width grip bezel.
 * Screen cutout: x=18, y=18, width=352, height=540, rx=14.
 */
export function renderIpadMiniSvg(finish: DeviceFrameFinish = 'dark'): string {
  const p = getFrameFinishPalette(finish)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 388 576" fill="none">
  <defs>
    <linearGradient id="ipm-case" x1="16" y1="4" x2="372" y2="572" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.bodyStart}"/>
      <stop offset="22%" stop-color="${p.bodyMid1}"/>
      <stop offset="65%" stop-color="${p.bodyMid2}"/>
      <stop offset="100%" stop-color="${p.bodyEnd}"/>
    </linearGradient>
    <linearGradient id="ipm-edge" x1="194" y1="3" x2="194" y2="573" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="46%" stop-color="${p.edgeMid}"/>
      <stop offset="100%" stop-color="${p.edgeBottom}"/>
    </linearGradient>
    <mask id="ipm-mask">
      <rect x="3" y="3" width="382" height="570" rx="28" fill="white"/>
      <rect x="18" y="18" width="352" height="540" rx="14" fill="black"/>
    </mask>
  </defs>

  <!-- Top-edge Touch ID & volume keys -->
  <rect x="312" y="0" width="34" height="4" rx="2" fill="${p.buttonBase}"/>
  <rect x="315" y="0.8" width="28" height="2.4" rx="1.2" fill="${p.buttonHighlight}"/>
  <rect x="52" y="0" width="24" height="4" rx="2" fill="${p.buttonBase}"/>
  <rect x="84" y="0" width="24" height="4" rx="2" fill="${p.buttonBase}"/>

  <!-- Compact aluminum chassis + black glass grip bezel -->
  <rect x="3" y="3" width="382" height="570" rx="28" fill="url(#ipm-case)" mask="url(#ipm-mask)"/>
  <rect x="7.5" y="7.5" width="373" height="561" rx="23.5" fill="#0d0f14" mask="url(#ipm-mask)"/>
  <rect x="3" y="3" width="382" height="570" rx="28" fill="none" stroke="url(#ipm-edge)" stroke-width="1.8" mask="url(#ipm-mask)"/>

  <!-- Inner screen rim -->
  <rect x="18" y="18" width="352" height="540" rx="14" fill="none" stroke="${p.innerShadow}" stroke-width="3"/>
  <rect x="18" y="18" width="352" height="540" rx="14" fill="none" stroke="${p.innerRim}" stroke-width="1"/>

  <!-- Centered top bezel camera -->
  <circle cx="194" cy="12" r="2.8" fill="#171b24"/>
  <circle cx="193.2" cy="11.2" r="0.8" fill="rgba(255,255,255,0.28)"/>
</svg>`
}

export const IPAD_MINI_SVG = renderIpadMiniSvg('dark')
export default IPAD_MINI_SVG
