/**
 * [INPUT]: depends on DeviceFrameFinish from @/types and getFrameFinishPalette from ./frameTransform
 * [OUTPUT]: exports renderPcLaptopSvg, PC_LAPTOP_SVG, and default export
 * [POS]: Chromebook / Surface 16:9 modern PC laptop masked vector bezel of src/assets/mockups/; registered in registry.ts and paired with PC_LAPTOP in specs.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { getFrameFinishPalette } from './frameTransform'

/**
 * Chromebook / Surface PC Laptop mockup SVG (1280×768).
 * Slim angular lid + 16:9 screen cutout (x=100, y=36, width=1080, height=608, rx=6) + modern thin base deck.
 */
export function renderPcLaptopSvg(finish: DeviceFrameFinish = 'dark'): string {
  const p = getFrameFinishPalette(finish)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 768" fill="none">
  <defs>
    <linearGradient id="pcl-lid" x1="86" y1="16" x2="1194" y2="672" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.bodyStart}"/>
      <stop offset="30%" stop-color="${p.bodyMid1}"/>
      <stop offset="72%" stop-color="${p.bodyMid2}"/>
      <stop offset="100%" stop-color="${p.bodyEnd}"/>
    </linearGradient>
    <linearGradient id="pcl-edge" x1="640" y1="16" x2="640" y2="672" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="48%" stop-color="${p.edgeMid}"/>
      <stop offset="100%" stop-color="${p.edgeBottom}"/>
    </linearGradient>
    <linearGradient id="pcl-deck" x1="24" y1="672" x2="1256" y2="672" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.deckBottom}"/>
      <stop offset="10%" stop-color="${p.deckTop}"/>
      <stop offset="50%" stop-color="${p.deckMid}"/>
      <stop offset="90%" stop-color="${p.deckTop}"/>
      <stop offset="100%" stop-color="${p.deckBottom}"/>
    </linearGradient>
    <linearGradient id="pcl-deck-v" x1="640" y1="672" x2="640" y2="704" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="48%" stop-color="rgba(255,255,255,0)"/>
      <stop offset="100%" stop-color="rgba(0,0,0,0.34)"/>
    </linearGradient>
    <mask id="pcl-mask">
      <rect x="86" y="16" width="1108" height="656" rx="14" fill="white"/>
      <rect x="100" y="36" width="1080" height="608" rx="6" fill="black"/>
    </mask>
  </defs>

  <!-- Angular magnesium/aluminum lid + black glass bezel, masked to keep 16:9 screen transparent -->
  <rect x="86" y="16" width="1108" height="656" rx="14" fill="url(#pcl-lid)" mask="url(#pcl-mask)"/>
  <rect x="91" y="21" width="1098" height="646" rx="10" fill="#0c0e13" mask="url(#pcl-mask)"/>
  <rect x="86" y="16" width="1108" height="656" rx="14" fill="none" stroke="url(#pcl-edge)" stroke-width="1.8" mask="url(#pcl-mask)"/>

  <!-- Centered top webcam & mic dots -->
  <circle cx="640" cy="28" r="3.2" fill="#1c212c"/>
  <circle cx="639.2" cy="27.2" r="0.85" fill="rgba(120,160,255,0.28)"/>
  <circle cx="624" cy="28" r="1.4" fill="#252a36"/>
  <circle cx="656" cy="28" r="1.4" fill="#252a36"/>

  <!-- Inner screen shadow & hairline -->
  <rect x="100" y="36" width="1080" height="608" rx="6" fill="none" stroke="${p.innerShadow}" stroke-width="2.6"/>
  <rect x="100" y="36" width="1080" height="608" rx="6" fill="none" stroke="${p.innerRim}" stroke-width="1"/>

  <!-- Dual hinge barrels -->
  <rect x="190" y="665" width="116" height="7" rx="2.5" fill="#13161e"/>
  <rect x="974" y="665" width="116" height="7" rx="2.5" fill="#13161e"/>

  <!-- Slim PC laptop base deck -->
  <path d="M30 672 H1250 Q1256 672 1256 678 V688 Q1256 702 1232 702 H48 Q24 702 24 688 V678 Q24 672 30 672 Z" fill="url(#pcl-deck)"/>
  <path d="M30 672 H1250 Q1256 672 1256 678 V688 Q1256 702 1232 702 H48 Q24 702 24 688 V678 Q24 672 30 672 Z" fill="url(#pcl-deck-v)"/>
  <line x1="28" y1="673" x2="1252" y2="673" stroke="${p.edgeTop}" stroke-width="1.2" opacity="0.7"/>

  <!-- Centered thumb notch -->
  <path d="M578 672 H702 V676 Q702 681 694 681 H586 Q578 681 578 676 Z" fill="${p.deckNotch}"/>

  <!-- Base rubber strips -->
  <rect x="136" y="702" width="74" height="6" rx="3" fill="#15171e"/>
  <rect x="1070" y="702" width="74" height="6" rx="3" fill="#15171e"/>
</svg>`
}

export const PC_LAPTOP_SVG = renderPcLaptopSvg('dark')
export default PC_LAPTOP_SVG
