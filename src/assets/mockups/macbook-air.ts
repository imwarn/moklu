/**
 * [INPUT]: depends on DeviceFrameFinish from @/types and getFrameFinishPalette from ./frameTransform
 * [OUTPUT]: exports renderMacbookAirSvg, MACBOOK_AIR_SVG, and default export
 * [POS]: MacBook Air 16:10 laptop (notch-free display + sleek thin aluminum deck) masked vector bezel of src/assets/mockups/; registered in registry.ts and paired with MACBOOK_AIR in specs.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { getFrameFinishPalette } from './frameTransform'

/**
 * MacBook Air mockup SVG (1280×836).
 * Same 16:10 screen (x=100, y=42, width=1080, height=675, rx=8) WITHOUT display notch,
 * paired with a sleek thin aluminum base deck.
 */
export function renderMacbookAirSvg(finish: DeviceFrameFinish = 'dark'): string {
  const p = getFrameFinishPalette(finish)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 836" fill="none">
  <defs>
    <linearGradient id="mba-lid" x1="86" y1="20" x2="1194" y2="752" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.bodyStart}"/>
      <stop offset="28%" stop-color="${p.bodyMid1}"/>
      <stop offset="70%" stop-color="${p.bodyMid2}"/>
      <stop offset="100%" stop-color="${p.bodyEnd}"/>
    </linearGradient>
    <linearGradient id="mba-edge" x1="640" y1="20" x2="640" y2="752" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="48%" stop-color="${p.edgeMid}"/>
      <stop offset="100%" stop-color="${p.edgeBottom}"/>
    </linearGradient>
    <linearGradient id="mba-deck" x1="22" y1="752" x2="1258" y2="752" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.deckBottom}"/>
      <stop offset="10%" stop-color="${p.deckTop}"/>
      <stop offset="50%" stop-color="${p.deckMid}"/>
      <stop offset="90%" stop-color="${p.deckTop}"/>
      <stop offset="100%" stop-color="${p.deckBottom}"/>
    </linearGradient>
    <linearGradient id="mba-deck-v" x1="640" y1="752" x2="640" y2="778" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="50%" stop-color="rgba(255,255,255,0)"/>
      <stop offset="100%" stop-color="rgba(0,0,0,0.32)"/>
    </linearGradient>
    <mask id="mba-mask">
      <rect x="86" y="20" width="1108" height="732" rx="22" fill="white"/>
      <rect x="100" y="42" width="1080" height="675" rx="8" fill="black"/>
    </mask>
  </defs>

  <!-- Slim aluminum lid + black glass bezel, masked to preserve transparent 16:10 display -->
  <rect x="86" y="20" width="1108" height="732" rx="22" fill="url(#mba-lid)" mask="url(#mba-mask)"/>
  <rect x="91" y="25" width="1098" height="722" rx="18" fill="#0b0d12" mask="url(#mba-mask)"/>
  <rect x="86" y="20" width="1108" height="732" rx="22" fill="none" stroke="url(#mba-edge)" stroke-width="1.8" mask="url(#mba-mask)"/>

  <!-- Top bezel pinhole webcam (no screen notch) -->
  <circle cx="640" cy="33" r="3.4" fill="#1b202b"/>
  <circle cx="639.1" cy="32.1" r="0.9" fill="rgba(120,160,255,0.28)"/>

  <!-- Inner screen shadow & hairline -->
  <rect x="100" y="42" width="1080" height="675" rx="8" fill="none" stroke="${p.innerShadow}" stroke-width="2.8"/>
  <rect x="100" y="42" width="1080" height="675" rx="8" fill="none" stroke="${p.innerRim}" stroke-width="1"/>

  <!-- Subtle hinge bar -->
  <rect x="230" y="744" width="820" height="8" rx="3" fill="#0f1117"/>

  <!-- Ultra-slim tapered aluminum base deck -->
  <path d="M28 752 H1252 Q1258 752 1258 758 V764 Q1258 776 1230 776 H50 Q22 776 22 764 V758 Q22 752 28 752 Z" fill="url(#mba-deck)"/>
  <path d="M28 752 H1252 Q1258 752 1258 758 V764 Q1258 776 1230 776 H50 Q22 776 22 764 V758 Q22 752 28 752 Z" fill="url(#mba-deck-v)"/>
  <line x1="26" y1="753" x2="1254" y2="753" stroke="${p.edgeTop}" stroke-width="1.2" opacity="0.72"/>

  <!-- Sleek thumb indentation -->
  <path d="M568 752 H712 V756 Q712 761 704 761 H576 Q568 761 568 756 Z" fill="${p.deckNotch}"/>

  <!-- Low-profile feet -->
  <rect x="132" y="776" width="66" height="6" rx="3" fill="#171920"/>
  <rect x="1082" y="776" width="66" height="6" rx="3" fill="#171920"/>
</svg>`
}

export const MACBOOK_AIR_SVG = renderMacbookAirSvg('dark')
export default MACBOOK_AIR_SVG
