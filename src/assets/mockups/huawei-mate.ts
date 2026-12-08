/**
 * [INPUT]: depends on DeviceFrameFinish from @/types and getFrameFinishPalette from ./frameTransform
 * [OUTPUT]: exports renderHuaweiMateSvg, HUAWEI_MATE_SVG, and default export
 * [POS]: Huawei Mate (HarmonyOS quad-curve rim + signature 3-hole front sensor array) masked vector bezel of src/assets/mockups/; registered in registry.ts and paired with HUAWEI_MATE in specs.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { getFrameFinishPalette } from './frameTransform'

/**
 * Huawei Mate (HarmonyOS) mockup SVG (380×836).
 * Quad-curve metallic rim (rx=44) + signature centered 3-hole front sensor array.
 * Screen cutout: x=10, y=10, width=360, height=816, rx=35.
 */
export function renderHuaweiMateSvg(finish: DeviceFrameFinish = 'dark'): string {
  const p = getFrameFinishPalette(finish)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 836" fill="none">
  <defs>
    <linearGradient id="hm-frame" x1="0" y1="0" x2="380" y2="836" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.bodyStart}"/>
      <stop offset="26%" stop-color="${p.bodyMid1}"/>
      <stop offset="68%" stop-color="${p.bodyMid2}"/>
      <stop offset="100%" stop-color="${p.bodyEnd}"/>
    </linearGradient>
    <linearGradient id="hm-edge" x1="190" y1="1" x2="190" y2="835" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="48%" stop-color="${p.edgeMid}"/>
      <stop offset="100%" stop-color="${p.edgeBottom}"/>
    </linearGradient>
    <linearGradient id="hm-glare" x1="10" y1="10" x2="200" y2="285" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.glareTop}"/>
      <stop offset="52%" stop-color="rgba(255,255,255,0)"/>
    </linearGradient>
    <mask id="hm-mask">
      <rect x="1" y="1" width="378" height="834" rx="44" fill="white"/>
      <rect x="10" y="10" width="360" height="816" rx="35" fill="black"/>
    </mask>
    <clipPath id="hm-screen-clip">
      <rect x="10" y="10" width="360" height="816" rx="35"/>
    </clipPath>
  </defs>

  <!-- Right-side volume rocker & power button -->
  <rect x="376" y="176" width="4" height="92" rx="2" fill="${p.buttonBase}"/>
  <rect x="377" y="179" width="2.5" height="86" rx="1.25" fill="${p.buttonHighlight}"/>
  <rect x="376" y="300" width="4" height="52" rx="2" fill="${p.buttonBase}"/>
  <rect x="377" y="303" width="2.5" height="46" rx="1.25" fill="${p.buttonHighlight}"/>

  <!-- Quad-curve metallic body + recessed glass bezel -->
  <rect x="1" y="1" width="378" height="834" rx="44" fill="url(#hm-frame)" mask="url(#hm-mask)"/>
  <rect x="4.5" y="4.5" width="371" height="827" rx="40" fill="#0b0c10" mask="url(#hm-mask)"/>
  <rect x="1" y="1" width="378" height="834" rx="44" fill="none" stroke="url(#hm-edge)" stroke-width="1.6" mask="url(#hm-mask)"/>

  <!-- Inner screen shadow & curved glass edge highlight -->
  <rect x="10" y="10" width="360" height="816" rx="35" fill="none" stroke="${p.innerShadow}" stroke-width="3.5"/>
  <rect x="10" y="10" width="360" height="816" rx="35" fill="none" stroke="${p.innerRim}" stroke-width="1.2"/>

  <!-- Signature centered 3-hole front sensor array -->
  <g data-camera-cutout="true">
    <circle cx="166" cy="34" r="6.5" fill="#05060a"/>
    <circle cx="166" cy="34" r="7.4" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="0.8"/>
    <circle cx="164.4" cy="32.4" r="1.5" fill="rgba(120,160,255,0.22)"/>
    <circle cx="190" cy="34" r="6.5" fill="#05060a"/>
    <circle cx="190" cy="34" r="7.4" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="0.8"/>
    <circle cx="214" cy="34" r="6.5" fill="#05060a"/>
    <circle cx="214" cy="34" r="7.4" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="0.8"/>
    <circle cx="212.4" cy="32.4" r="1.5" fill="rgba(120,160,255,0.22)"/>
  </g>

  <!-- Subtle glass glare -->
  <rect x="10" y="10" width="360" height="816" fill="url(#hm-glare)" clip-path="url(#hm-screen-clip)"/>
</svg>`
}

export const HUAWEI_MATE_SVG = renderHuaweiMateSvg('dark')
export default HUAWEI_MATE_SVG
