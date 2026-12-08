/**
 * [INPUT]: depends on DeviceFrameFinish from @/types and getFrameFinishPalette from ./frameTransform
 * [OUTPUT]: exports renderGalaxySUltraSvg, GALAXY_S_ULTRA_SVG, and default export
 * [POS]: Samsung Galaxy S Ultra (squared titanium corners + micro punch-hole) masked vector bezel of src/assets/mockups/; registered in registry.ts and paired with GALAXY_S_ULTRA in specs.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { getFrameFinishPalette } from './frameTransform'

/**
 * Galaxy S Ultra mockup SVG (384×832).
 * Squared architectural corners (rx=14), flat titanium sides, micro center punch-hole.
 * Screen cutout: x=11, y=12, width=362, height=808, rx=8.
 */
export function renderGalaxySUltraSvg(finish: DeviceFrameFinish = 'dark'): string {
  const p = getFrameFinishPalette(finish)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 832" fill="none">
  <defs>
    <linearGradient id="gsu-frame" x1="0" y1="0" x2="384" y2="832" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.bodyStart}"/>
      <stop offset="28%" stop-color="${p.bodyMid1}"/>
      <stop offset="68%" stop-color="${p.bodyMid2}"/>
      <stop offset="100%" stop-color="${p.bodyEnd}"/>
    </linearGradient>
    <linearGradient id="gsu-edge" x1="192" y1="2" x2="192" y2="830" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="48%" stop-color="${p.edgeMid}"/>
      <stop offset="100%" stop-color="${p.edgeBottom}"/>
    </linearGradient>
    <linearGradient id="gsu-glare" x1="11" y1="12" x2="200" y2="290" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.glareTop}"/>
      <stop offset="55%" stop-color="rgba(255,255,255,0)"/>
    </linearGradient>
    <mask id="gsu-mask">
      <rect x="2" y="2" width="380" height="828" rx="14" fill="white"/>
      <rect x="11" y="12" width="362" height="808" rx="8" fill="black"/>
    </mask>
    <clipPath id="gsu-screen-clip">
      <rect x="11" y="12" width="362" height="808" rx="8"/>
    </clipPath>
  </defs>

  <!-- Right-side titanium volume rocker and power key -->
  <rect x="380" y="176" width="4" height="96" rx="2" fill="${p.buttonBase}"/>
  <rect x="381" y="179" width="2.5" height="90" rx="1.25" fill="${p.buttonHighlight}"/>
  <rect x="380" y="302" width="4" height="54" rx="2" fill="${p.buttonBase}"/>
  <rect x="381" y="305" width="2.5" height="48" rx="1.25" fill="${p.buttonHighlight}"/>

  <!-- Squared titanium chassis + black glass inner bezel, masked to keep screen transparent -->
  <rect x="2" y="2" width="380" height="828" rx="14" fill="url(#gsu-frame)" mask="url(#gsu-mask)"/>
  <rect x="5" y="5" width="374" height="822" rx="11" fill="#0b0c10" mask="url(#gsu-mask)"/>
  <rect x="2" y="2" width="380" height="828" rx="14" fill="none" stroke="url(#gsu-edge)" stroke-width="1.6" mask="url(#gsu-mask)"/>

  <!-- Inner screen gasket shadow & hairline -->
  <rect x="11" y="12" width="362" height="808" rx="8" fill="none" stroke="${p.innerShadow}" stroke-width="3.5"/>
  <rect x="11" y="12" width="362" height="808" rx="8" fill="none" stroke="${p.innerRim}" stroke-width="1"/>

  <!-- Micro center punch-hole camera -->
  <g data-camera-cutout="true">
    <circle cx="192" cy="35" r="7.5" fill="#05060a"/>
    <circle cx="192" cy="35" r="8.5" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="0.9"/>
    <circle cx="190" cy="33" r="1.8" fill="rgba(120,160,255,0.22)"/>
  </g>

  <!-- Subtle glass glare -->
  <rect x="11" y="12" width="362" height="808" fill="url(#gsu-glare)" clip-path="url(#gsu-screen-clip)"/>
</svg>`
}

export const GALAXY_S_ULTRA_SVG = renderGalaxySUltraSvg('dark')
export default GALAXY_S_ULTRA_SVG
