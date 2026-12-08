/**
 * [INPUT]: depends on DeviceFrameFinish from @/types and getFrameFinishPalette from ./frameTransform
 * [OUTPUT]: exports renderImac24Svg, IMAC_24_SVG, and default export
 * [POS]: iMac 24" desktop all-in-one (light glass border + iconic lower chin bar + aluminum stand) masked vector bezel of src/assets/mockups/; registered in registry.ts and paired with IMAC_24 in specs.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { getFrameFinishPalette } from './frameTransform'

/**
 * iMac 24" mockup SVG (1280×920).
 * Crisp light glass border around 16:9 screen (x=88, y=42, width=1104, height=621, rx=2),
 * iconic lower chin bar, and slim aluminum stand (y=765..900).
 */
export function renderImac24Svg(finish: DeviceFrameFinish = 'dark'): string {
  const p = getFrameFinishPalette(finish)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 920" fill="none">
  <defs>
    <linearGradient id="imac-chin" x1="60" y1="686" x2="1220" y2="765" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.imacChinTop}"/>
      <stop offset="50%" stop-color="${p.imacChinBottom}"/>
      <stop offset="100%" stop-color="${p.imacChinTop}"/>
    </linearGradient>
    <linearGradient id="imac-stand" x1="640" y1="765" x2="640" y2="898" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.standBottom}"/>
      <stop offset="18%" stop-color="${p.standTop}"/>
      <stop offset="80%" stop-color="${p.standMid}"/>
      <stop offset="100%" stop-color="${p.standBottom}"/>
    </linearGradient>
    <linearGradient id="imac-foot" x1="446" y1="886" x2="834" y2="886" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.standBottom}"/>
      <stop offset="16%" stop-color="${p.standTop}"/>
      <stop offset="50%" stop-color="${p.standMid}"/>
      <stop offset="84%" stop-color="${p.standTop}"/>
      <stop offset="100%" stop-color="${p.standBottom}"/>
    </linearGradient>
    <mask id="imac-mask">
      <rect x="60" y="16" width="1160" height="749" rx="16" fill="white"/>
      <rect x="88" y="42" width="1104" height="621" rx="2" fill="black"/>
    </mask>
    <clipPath id="imac-body-clip">
      <rect x="60" y="16" width="1160" height="749" rx="16"/>
    </clipPath>
  </defs>

  <!-- Slim aluminum stand (y=765..900) -->
  <path d="M554 765 H726 L738 888 H542 Z" fill="url(#imac-stand)"/>
  <rect x="554" y="765" width="172" height="10" fill="rgba(0,0,0,0.28)"/>
  <path d="M454 886 H826 Q834 886 834 893 V894 Q834 900 826 900 H454 Q446 900 446 894 V893 Q446 886 454 886 Z" fill="url(#imac-foot)"/>
  <line x1="454" y1="887" x2="826" y2="887" stroke="${p.edgeTop}" stroke-width="1.2" opacity="0.72"/>

  <!-- Light glass upper display border + iconic lower chin bar, masked so screen is transparent -->
  <g mask="url(#imac-mask)" clip-path="url(#imac-body-clip)">
    <rect x="60" y="16" width="1160" height="670" fill="${p.imacBezel}"/>
    <rect x="60" y="686" width="1160" height="79" fill="url(#imac-chin)"/>
    <line x1="60" y1="686" x2="1220" y2="686" stroke="rgba(0,0,0,0.10)" stroke-width="1.2"/>
  </g>

  <!-- Crisp metallic outer rim -->
  <rect x="60" y="16" width="1160" height="749" rx="16" fill="none" stroke="${p.imacOuterRim}" stroke-width="2" mask="url(#imac-mask)"/>

  <!-- Centered top bezel webcam -->
  <circle cx="640" cy="29" r="3.4" fill="#232833"/>
  <circle cx="639.2" cy="28.2" r="0.9" fill="rgba(120,160,255,0.26)"/>

  <!-- Inner screen shadow hairline -->
  <rect x="88" y="42" width="1104" height="621" rx="2" fill="none" stroke="rgba(0,0,0,0.22)" stroke-width="1.8"/>
</svg>`
}

export const IMAC_24_SVG = renderImac24Svg('dark')
export default IMAC_24_SVG
