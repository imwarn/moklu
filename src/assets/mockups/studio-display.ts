/**
 * [INPUT]: depends on DeviceFrameFinish from @/types and getFrameFinishPalette from ./frameTransform
 * [OUTPUT]: exports renderStudioDisplaySvg, STUDIO_DISPLAY_SVG, and default export
 * [POS]: Studio Display 16:9 desktop monitor (dark glass bezel + tapered aluminum L-stand) masked vector bezel of src/assets/mockups/; registered in registry.ts and paired with STUDIO_DISPLAY in specs.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { getFrameFinishPalette } from './frameTransform'

/**
 * Studio Display mockup SVG (1280×880).
 * Dark glass bezel inside precision aluminum outer rim + 16:9 screen (x=88, y=44, width=1104, height=621, rx=2)
 * + tapered aluminum L-stand (y=704..860).
 */
export function renderStudioDisplaySvg(finish: DeviceFrameFinish = 'dark'): string {
  const p = getFrameFinishPalette(finish)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 880" fill="none">
  <defs>
    <linearGradient id="sd-rim" x1="56" y1="14" x2="1224" y2="704" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.bodyStart}"/>
      <stop offset="30%" stop-color="${p.bodyMid1}"/>
      <stop offset="70%" stop-color="${p.bodyMid2}"/>
      <stop offset="100%" stop-color="${p.bodyEnd}"/>
    </linearGradient>
    <linearGradient id="sd-edge" x1="640" y1="14" x2="640" y2="704" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="50%" stop-color="${p.edgeMid}"/>
      <stop offset="100%" stop-color="${p.edgeBottom}"/>
    </linearGradient>
    <linearGradient id="sd-stand" x1="640" y1="704" x2="640" y2="858" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.standBottom}"/>
      <stop offset="16%" stop-color="${p.standTop}"/>
      <stop offset="78%" stop-color="${p.standMid}"/>
      <stop offset="100%" stop-color="${p.standBottom}"/>
    </linearGradient>
    <linearGradient id="sd-foot" x1="434" y1="844" x2="846" y2="844" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.standBottom}"/>
      <stop offset="15%" stop-color="${p.standTop}"/>
      <stop offset="50%" stop-color="${p.standMid}"/>
      <stop offset="85%" stop-color="${p.standTop}"/>
      <stop offset="100%" stop-color="${p.standBottom}"/>
    </linearGradient>
    <mask id="sd-mask">
      <rect x="56" y="14" width="1168" height="690" rx="14" fill="white"/>
      <rect x="88" y="44" width="1104" height="621" rx="2" fill="black"/>
    </mask>
  </defs>

  <!-- Tapered precision aluminum L-stand (y=704..860) -->
  <path d="M542 704 H738 L754 846 H526 Z" fill="url(#sd-stand)"/>
  <rect x="542" y="704" width="196" height="10" fill="rgba(0,0,0,0.34)"/>
  <path d="M442 844 H838 Q846 844 846 852 V854 Q846 860 838 860 H442 Q434 860 434 854 V852 Q434 844 442 844 Z" fill="url(#sd-foot)"/>
  <line x1="442" y1="845" x2="838" y2="845" stroke="${p.edgeTop}" stroke-width="1.2" opacity="0.72"/>

  <!-- Outer aluminum enclosure + dark glass front bezel, masked so 16:9 display is transparent -->
  <rect x="56" y="14" width="1168" height="690" rx="14" fill="url(#sd-rim)" mask="url(#sd-mask)"/>
  <rect x="61" y="19" width="1158" height="680" rx="10" fill="#090b0f" mask="url(#sd-mask)"/>
  <rect x="56" y="14" width="1168" height="690" rx="14" fill="none" stroke="url(#sd-edge)" stroke-width="1.8" mask="url(#sd-mask)"/>

  <!-- Centered top glass camera dot -->
  <circle cx="640" cy="31" r="3.4" fill="#181c26"/>
  <circle cx="639.1" cy="30.1" r="0.9" fill="rgba(120,160,255,0.28)"/>

  <!-- Screen inner shadow & hairline -->
  <rect x="88" y="44" width="1104" height="621" rx="2" fill="none" stroke="${p.innerShadow}" stroke-width="2.5"/>
  <rect x="88" y="44" width="1104" height="621" rx="2" fill="none" stroke="${p.innerRim}" stroke-width="1"/>
</svg>`
}

export const STUDIO_DISPLAY_SVG = renderStudioDisplaySvg('dark')
export default STUDIO_DISPLAY_SVG
