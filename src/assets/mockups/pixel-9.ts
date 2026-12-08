/**
 * [INPUT]: depends on DeviceFrameFinish from @/types and getFrameFinishPalette from ./frameTransform
 * [OUTPUT]: exports renderPixel9Svg, PIXEL_9_SVG, and default export
 * [POS]: Google Pixel 9 (with punch-hole camera and metallic finish support) masked vector bezel of src/assets/mockups/; registered in registry.ts and paired with PIXEL_9 in specs.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { getFrameFinishPalette } from './frameTransform'

/**
 * Google Pixel 9 mockup SVG as a string.
 * Screen area is TRULY transparent via SVG mask.
 * ViewBox: 0 0 380 820
 */
export function renderPixel9Svg(finish: DeviceFrameFinish = 'dark'): string {
  const p = getFrameFinishPalette(finish)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 820" fill="none">
  <defs>
    <linearGradient id="p9-frame" x1="0" y1="0" x2="380" y2="820" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.bodyStart}"/>
      <stop offset="32%" stop-color="${p.bodyMid1}"/>
      <stop offset="70%" stop-color="${p.bodyMid2}"/>
      <stop offset="100%" stop-color="${p.bodyEnd}"/>
    </linearGradient>
    <linearGradient id="p9-edge" x1="190" y1="0" x2="190" y2="820" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="48%" stop-color="${p.edgeMid}"/>
      <stop offset="100%" stop-color="${p.edgeBottom}"/>
    </linearGradient>

    <!-- MASK: white = show frame, black = transparent (screen hole) -->
    <mask id="p9-mask">
      <rect x="0" y="0" width="380" height="820" rx="46" fill="white"/>
      <rect x="14" y="16" width="352" height="788" rx="36" fill="black"/>
    </mask>

    <clipPath id="p9-screen-clip">
      <rect x="14" y="16" width="352" height="788" rx="36"/>
    </clipPath>
    <linearGradient id="p9-glare" x1="0" y1="16" x2="190" y2="300" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.glareTop}"/>
      <stop offset="50%" stop-color="rgba(255,255,255,0)"/>
    </linearGradient>
  </defs>

  <!-- Frame body + dark glass inner bezel — masked to bezel only -->
  <rect x="0" y="0" width="380" height="820" rx="46"
    fill="url(#p9-frame)" mask="url(#p9-mask)"/>
  <rect x="4.5" y="4.5" width="371" height="811" rx="41.5"
    fill="#0a0b10" mask="url(#p9-mask)"/>

  <!-- Edge highlight -->
  <rect x="0.75" y="0.75" width="378.5" height="818.5" rx="45.25"
    fill="none" stroke="url(#p9-edge)" stroke-width="1.5" mask="url(#p9-mask)"/>

  <!-- Inner bezel shadow -->
  <rect x="14" y="16" width="352" height="788" rx="36"
    fill="none" stroke="${p.innerShadow}" stroke-width="4.5"/>

  <!-- Inner highlight ring -->
  <rect x="14" y="16" width="352" height="788" rx="36"
    fill="none" stroke="${p.innerRim}" stroke-width="1.2"/>

  <!-- Punch-hole camera (Pixel: single centered circle) -->
  <g data-camera-cutout="true">
    <circle cx="190" cy="42" r="12" fill="#06060c"/>
    <circle cx="190" cy="42" r="13.5" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
    <circle cx="187.5" cy="39.5" r="2.2" fill="rgba(120,160,255,0.22)"/>
  </g>

  <!-- Side buttons — volume rocker & power button -->
  <rect x="-3" y="280" width="5" height="120" rx="2.5" fill="${p.buttonHighlight}"/>
  <rect x="383" y="240" width="5" height="70" rx="2.5" fill="${p.buttonHighlight}"/>

  <!-- Screen glare -->
  <rect x="14" y="16" width="352" height="788"
    fill="url(#p9-glare)" clip-path="url(#p9-screen-clip)"/>
</svg>`
}

export const PIXEL_9_SVG = renderPixel9Svg('dark')
export default PIXEL_9_SVG
