/**
 * [INPUT]: depends on DeviceFrameFinish from @/types and getFrameFinishPalette from ./frameTransform
 * [OUTPUT]: exports renderCnAndroidFlagshipSvg, CN_ANDROID_FLAGSHIP_SVG, and default export
 * [POS]: CN Android Flagship (brand-neutral 20:9 equal 9px bezel for Xiaomi/OPPO/vivo/Tencent stores) masked vector bezel of src/assets/mockups/; registered in registry.ts and paired with CN_ANDROID_FLAGSHIP in specs.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { getFrameFinishPalette } from './frameTransform'

/**
 * CN Android Flagship mockup SVG (376×836).
 * 20:9 equal 9px ultra-narrow bezel (rx=42), zero brand logos for Mi/OPPO/vivo compliance.
 * Screen cutout: x=9, y=9, width=358, height=818, rx=33.
 */
export function renderCnAndroidFlagshipSvg(finish: DeviceFrameFinish = 'dark'): string {
  const p = getFrameFinishPalette(finish)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 376 836" fill="none">
  <defs>
    <linearGradient id="cnaf-frame" x1="0" y1="0" x2="376" y2="836" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.bodyStart}"/>
      <stop offset="30%" stop-color="${p.bodyMid1}"/>
      <stop offset="70%" stop-color="${p.bodyMid2}"/>
      <stop offset="100%" stop-color="${p.bodyEnd}"/>
    </linearGradient>
    <linearGradient id="cnaf-edge" x1="188" y1="1" x2="188" y2="835" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="46%" stop-color="${p.edgeMid}"/>
      <stop offset="100%" stop-color="${p.edgeBottom}"/>
    </linearGradient>
    <linearGradient id="cnaf-glare" x1="9" y1="9" x2="195" y2="285" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.glareTop}"/>
      <stop offset="52%" stop-color="rgba(255,255,255,0)"/>
    </linearGradient>
    <mask id="cnaf-mask">
      <rect x="1" y="1" width="374" height="834" rx="42" fill="white"/>
      <rect x="9" y="9" width="358" height="818" rx="33" fill="black"/>
    </mask>
    <clipPath id="cnaf-screen-clip">
      <rect x="9" y="9" width="358" height="818" rx="33"/>
    </clipPath>
  </defs>

  <!-- Right-side volume rocker & power button -->
  <rect x="372" y="178" width="4" height="94" rx="2" fill="${p.buttonBase}"/>
  <rect x="373" y="181" width="2.5" height="88" rx="1.25" fill="${p.buttonHighlight}"/>
  <rect x="372" y="302" width="4" height="52" rx="2" fill="${p.buttonBase}"/>
  <rect x="373" y="305" width="2.5" height="46" rx="1.25" fill="${p.buttonHighlight}"/>

  <!-- Ultra-narrow 4-equal-bezel chassis + dark glass gasket, masked to bezel only -->
  <rect x="1" y="1" width="374" height="834" rx="42" fill="url(#cnaf-frame)" mask="url(#cnaf-mask)"/>
  <rect x="4" y="4" width="368" height="828" rx="38" fill="#0b0c10" mask="url(#cnaf-mask)"/>
  <rect x="1" y="1" width="374" height="834" rx="42" fill="none" stroke="url(#cnaf-edge)" stroke-width="1.5" mask="url(#cnaf-mask)"/>

  <!-- Inner screen gasket shadow & hairline -->
  <rect x="9" y="9" width="358" height="818" rx="33" fill="none" stroke="${p.innerShadow}" stroke-width="3"/>
  <rect x="9" y="9" width="358" height="818" rx="33" fill="none" stroke="${p.innerRim}" stroke-width="1"/>

  <!-- Micro center punch-hole camera -->
  <g data-camera-cutout="true">
    <circle cx="188" cy="32" r="7" fill="#05060a"/>
    <circle cx="188" cy="32" r="8" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="0.9"/>
    <circle cx="186.2" cy="30.2" r="1.6" fill="rgba(120,160,255,0.22)"/>
  </g>

  <!-- Subtle glass glare -->
  <rect x="9" y="9" width="358" height="818" fill="url(#cnaf-glare)" clip-path="url(#cnaf-screen-clip)"/>
</svg>`
}

export const CN_ANDROID_FLAGSHIP_SVG = renderCnAndroidFlagshipSvg('dark')
export default CN_ANDROID_FLAGSHIP_SVG
