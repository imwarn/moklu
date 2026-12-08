/**
 * [INPUT]: depends on DeviceFrameFinish from @/types and getFrameFinishPalette from ./frameTransform
 * [OUTPUT]: exports renderAppleWatchUltraSvg, APPLE_WATCH_ULTRA_SVG, and default export
 * [POS]: Apple Watch Ultra (flat titanium lip, right crown guard, Signal Orange #FF5A1F Action button) masked vector bezel of src/assets/mockups/; registered in registry.ts and paired with APPLE_WATCH_ULTRA in specs.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { getFrameFinishPalette } from './frameTransform'

/**
 * Apple Watch Ultra mockup SVG (440×536).
 * Flat aerospace titanium case lip, right crown guard + grooved Digital Crown,
 * and iconic Signal Orange (#FF5A1F) left Action button.
 * Screen cutout: x=34, y=34, width=372, height=468, rx=92.
 */
export function renderAppleWatchUltraSvg(finish: DeviceFrameFinish = 'dark'): string {
  const p = getFrameFinishPalette(finish)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 536" fill="none">
  <defs>
    <linearGradient id="awu-case" x1="12" y1="10" x2="428" y2="526" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.bodyStart}"/>
      <stop offset="26%" stop-color="${p.bodyMid1}"/>
      <stop offset="66%" stop-color="${p.bodyMid2}"/>
      <stop offset="100%" stop-color="${p.bodyEnd}"/>
    </linearGradient>
    <linearGradient id="awu-edge" x1="220" y1="10" x2="220" y2="526" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="48%" stop-color="${p.edgeMid}"/>
      <stop offset="100%" stop-color="${p.edgeBottom}"/>
    </linearGradient>
    <mask id="awu-mask">
      <rect x="12" y="10" width="416" height="516" rx="112" fill="white"/>
      <rect x="34" y="34" width="372" height="468" rx="92" fill="black"/>
    </mask>
  </defs>

  <!-- Left Signal Orange (#FF5A1F) Action button -->
  <rect x="2" y="210" width="14" height="108" rx="7" fill="#FF5A1F"/>
  <rect x="4" y="215" width="4" height="98" rx="2" fill="rgba(255,255,255,0.28)"/>

  <!-- Right crown guard housing + grooved Digital Crown + side button -->
  <path d="M416 142 H426 Q434 142 434 152 V370 Q434 380 426 380 H416 Z" fill="${p.buttonBase}"/>
  <rect x="424" y="168" width="14" height="86" rx="7" fill="${p.buttonHighlight}" stroke="rgba(0,0,0,0.34)" stroke-width="1"/>
  <path d="M427 177H435M427 185H435M427 193H435M427 201H435M427 209H435M427 217H435M427 225H435M427 233H435M427 241H435" stroke="rgba(0,0,0,0.36)" stroke-width="1.3"/>
  <rect x="425" y="280" width="11" height="72" rx="5.5" fill="${p.buttonHighlight}"/>
  <circle cx="429" cy="264" r="2.2" fill="#0d0f14"/>

  <!-- Flat titanium case + chamfered protective lip + dark sapphire glass border -->
  <rect x="12" y="10" width="416" height="516" rx="112" fill="url(#awu-case)" mask="url(#awu-mask)"/>
  <rect x="12" y="10" width="416" height="516" rx="112" fill="none" stroke="url(#awu-edge)" stroke-width="2.2" mask="url(#awu-mask)"/>
  <rect x="21" y="19" width="398" height="498" rx="103" fill="none" stroke="${p.edgeTop}" stroke-width="1.4" opacity="0.65" mask="url(#awu-mask)"/>
  <rect x="25" y="24" width="390" height="488" rx="99" fill="#090a0e" mask="url(#awu-mask)"/>

  <!-- Inner display gasket -->
  <rect x="34" y="34" width="372" height="468" rx="92" fill="none" stroke="${p.innerShadow}" stroke-width="4.5"/>
  <rect x="34" y="34" width="372" height="468" rx="92" fill="none" stroke="${p.innerRim}" stroke-width="1.2"/>
</svg>`
}

export const APPLE_WATCH_ULTRA_SVG = renderAppleWatchUltraSvg('dark')
export default APPLE_WATCH_ULTRA_SVG
