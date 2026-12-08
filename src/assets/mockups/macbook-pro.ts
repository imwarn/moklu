/**
 * [INPUT]: depends on DeviceFrameFinish from @/types and getFrameFinishPalette from ./frameTransform
 * [OUTPUT]: exports renderMacbookProSvg, MACBOOK_PRO_SVG, and default export
 * [POS]: MacBook Pro 16:10 laptop (notched display + unibody aluminum base deck + thumb notch) masked vector bezel of src/assets/mockups/; registered in registry.ts and paired with MACBOOK_PRO in specs.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { getFrameFinishPalette } from './frameTransform'

/**
 * MacBook Pro mockup SVG (1280×836).
 * Lid: x=84, y=18, w=1112, h=734, rx=24.
 * 16:10 Screen cutout: x=100, y=42, width=1080, height=675, rx=8.
 * Optional centered camera notch (136×22) + lower aluminum unibody base deck.
 */
export function renderMacbookProSvg(finish: DeviceFrameFinish = 'dark'): string {
  const p = getFrameFinishPalette(finish)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 836" fill="none">
  <defs>
    <linearGradient id="mbp-lid" x1="84" y1="18" x2="1196" y2="752" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.bodyStart}"/>
      <stop offset="30%" stop-color="${p.bodyMid1}"/>
      <stop offset="72%" stop-color="${p.bodyMid2}"/>
      <stop offset="100%" stop-color="${p.bodyEnd}"/>
    </linearGradient>
    <linearGradient id="mbp-edge" x1="640" y1="18" x2="640" y2="752" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="50%" stop-color="${p.edgeMid}"/>
      <stop offset="100%" stop-color="${p.edgeBottom}"/>
    </linearGradient>
    <linearGradient id="mbp-deck" x1="16" y1="752" x2="1264" y2="752" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.deckBottom}"/>
      <stop offset="8%" stop-color="${p.deckTop}"/>
      <stop offset="50%" stop-color="${p.deckMid}"/>
      <stop offset="92%" stop-color="${p.deckTop}"/>
      <stop offset="100%" stop-color="${p.deckBottom}"/>
    </linearGradient>
    <linearGradient id="mbp-deck-v" x1="640" y1="752" x2="640" y2="788" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="45%" stop-color="rgba(255,255,255,0)"/>
      <stop offset="100%" stop-color="rgba(0,0,0,0.34)"/>
    </linearGradient>
    <mask id="mbp-mask">
      <rect x="84" y="18" width="1112" height="734" rx="24" fill="white"/>
      <rect x="100" y="42" width="1080" height="675" rx="8" fill="black"/>
    </mask>
  </defs>

  <!-- Outer aluminum lid + black glass display bezel, masked so 16:10 screen is transparent -->
  <rect x="84" y="18" width="1112" height="734" rx="24" fill="url(#mbp-lid)" mask="url(#mbp-mask)"/>
  <rect x="90" y="24" width="1100" height="722" rx="19" fill="#090b0f" mask="url(#mbp-mask)"/>
  <rect x="84" y="18" width="1112" height="734" rx="24" fill="none" stroke="url(#mbp-edge)" stroke-width="2" mask="url(#mbp-mask)"/>

  <!-- Inner screen shadow & hairline -->
  <rect x="100" y="42" width="1080" height="675" rx="8" fill="none" stroke="${p.innerShadow}" stroke-width="3"/>
  <rect x="100" y="42" width="1080" height="675" rx="8" fill="none" stroke="${p.innerRim}" stroke-width="1"/>

  <!-- Centered top camera notch (136×22) -->
  <g data-camera-cutout="true">
    <path d="M572 41 H708 V55 Q708 64 699 64 H581 Q572 64 572 55 Z" fill="#090b0f"/>
    <circle cx="640" cy="52" r="4.2" fill="#171b24"/>
    <circle cx="639" cy="51" r="1.1" fill="rgba(120,160,255,0.30)"/>
  </g>

  <!-- Hinge clutch bar -->
  <rect x="210" y="742" width="860" height="10" rx="3" fill="#0d0f14"/>

  <!-- Lower aluminum unibody base deck (x=16, y=752, w=1248, h=34) -->
  <path d="M24 752 H1256 Q1264 752 1264 760 V772 Q1264 786 1236 786 H44 Q16 786 16 772 V760 Q16 752 24 752 Z" fill="url(#mbp-deck)"/>
  <path d="M24 752 H1256 Q1264 752 1264 760 V772 Q1264 786 1236 786 H44 Q16 786 16 772 V760 Q16 752 24 752 Z" fill="url(#mbp-deck-v)"/>
  <line x1="20" y1="753" x2="1260" y2="753" stroke="${p.edgeTop}" stroke-width="1.2" opacity="0.7"/>

  <!-- Centered front thumb opening notch -->
  <path d="M558 752 H722 V757 Q722 764 712 764 H568 Q558 764 558 757 Z" fill="${p.deckNotch}"/>
  <line x1="566" y1="763.5" x2="714" y2="763.5" stroke="${p.edgeMid}" stroke-width="1"/>

  <!-- Rubber feet -->
  <rect x="116" y="786" width="76" height="8" rx="4" fill="#15171d"/>
  <rect x="1088" y="786" width="76" height="8" rx="4" fill="#15171d"/>
</svg>`
}

export const MACBOOK_PRO_SVG = renderMacbookProSvg('dark')
export default MACBOOK_PRO_SVG
