/**
 * [INPUT]: depends on DeviceFrameFinish from @/types and getFrameFinishPalette from ./frameTransform
 * [OUTPUT]: exports renderAndroidTabletSvg, ANDROID_TABLET_SVG, and default export
 * [POS]: Android tablet masked vector bezel with metallic finish support of src/assets/mockups/; registered in registry.ts and paired with ANDROID_TABLET in specs.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { getFrameFinishPalette } from './frameTransform'

/**
 * Android tablet mockup SVG as a string.
 * Screen area is TRULY transparent via SVG mask.
 * ViewBox: 0 0 400 640
 */
export function renderAndroidTabletSvg(finish: DeviceFrameFinish = 'dark'): string {
  const p = getFrameFinishPalette(finish)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 640" fill="none">
  <defs>
    <radialGradient id="android-tablet-case" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse"
      gradientTransform="translate(124 104) rotate(57) scale(620)">
      <stop offset="0%" stop-color="${p.bodyStart}"/>
      <stop offset="34%" stop-color="${p.bodyMid1}"/>
      <stop offset="76%" stop-color="${p.bodyMid2}"/>
      <stop offset="100%" stop-color="${p.bodyEnd}"/>
    </radialGradient>
    <linearGradient id="android-tablet-edge" x1="200" y1="4" x2="200" y2="636" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="48%" stop-color="${p.edgeMid}"/>
      <stop offset="100%" stop-color="${p.edgeBottom}"/>
    </linearGradient>

    <!-- MASK: white = show case, black = transparent screen hole -->
    <mask id="android-tablet-mask">
      <rect x="4" y="4" width="392" height="632" rx="24" fill="white"/>
      <rect x="12" y="20" width="376" height="600" rx="9" fill="black"/>
    </mask>
  </defs>

  <!-- Matte Android tablet shell + dark display glass rim, masked to preserve a transparent display -->
  <rect x="4" y="4" width="392" height="632" rx="24" fill="url(#android-tablet-case)" mask="url(#android-tablet-mask)"/>
  <rect x="8" y="8" width="384" height="624" rx="20" fill="#0b0d12" mask="url(#android-tablet-mask)"/>
  <rect x="4" y="4" width="392" height="632" rx="24" fill="none" stroke="url(#android-tablet-edge)" stroke-width="2" mask="url(#android-tablet-mask)"/>

  <!-- Fine inner glass edge -->
  <rect x="12" y="20" width="376" height="600" rx="9" fill="none" stroke="${p.innerShadow}" stroke-width="3"/>
  <rect x="12" y="20" width="376" height="600" rx="9" fill="none" stroke="${p.innerRim}" stroke-width="1"/>

  <!-- Front camera, volume rocker, and a separate power key -->
  <circle cx="200" cy="13" r="2.8" fill="#171b24"/>
  <circle cx="199.3" cy="12.3" r="0.75" fill="rgba(255,255,255,0.24)"/>
  <rect x="394" y="182" width="6" height="62" rx="3" fill="${p.buttonBase}"/>
  <rect x="395" y="186" width="5" height="25" rx="2.5" fill="${p.buttonHighlight}"/>
  <rect x="395" y="215" width="5" height="25" rx="2.5" fill="${p.buttonHighlight}"/>
  <rect x="394" y="276" width="6" height="32" rx="3" fill="${p.buttonBase}"/>
</svg>`
}

export const ANDROID_TABLET_SVG = renderAndroidTabletSvg('dark')
export default ANDROID_TABLET_SVG
