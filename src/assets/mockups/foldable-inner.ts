/**
 * [INPUT]: depends on DeviceFrameFinish from @/types and getFrameFinishPalette from ./frameTransform
 * [OUTPUT]: exports renderFoldableInnerSvg, FOLDABLE_INNER_SVG, and default export
 * [POS]: Foldable Unfolded (10:11 inner screen + subtle hinge caps + top-right punch-hole) masked vector bezel of src/assets/mockups/; registered in registry.ts and paired with FOLDABLE_INNER in specs.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'
import { getFrameFinishPalette } from './frameTransform'

/**
 * Foldable Unfolded mockup SVG (540×594).
 * 10:11 near-square inner display with slim protective bezel, center hinge caps, and top-right inner punch-hole.
 * Screen cutout: x=12, y=12, width=516, height=570, rx=18.
 */
export function renderFoldableInnerSvg(finish: DeviceFrameFinish = 'dark'): string {
  const p = getFrameFinishPalette(finish)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 594" fill="none">
  <defs>
    <linearGradient id="fi-frame" x1="2" y1="2" x2="538" y2="592" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.bodyStart}"/>
      <stop offset="28%" stop-color="${p.bodyMid1}"/>
      <stop offset="68%" stop-color="${p.bodyMid2}"/>
      <stop offset="100%" stop-color="${p.bodyEnd}"/>
    </linearGradient>
    <linearGradient id="fi-edge" x1="270" y1="2" x2="270" y2="592" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.edgeTop}"/>
      <stop offset="50%" stop-color="${p.edgeMid}"/>
      <stop offset="100%" stop-color="${p.edgeBottom}"/>
    </linearGradient>
    <linearGradient id="fi-crease" x1="262" y1="12" x2="278" y2="12" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="rgba(255,255,255,0)"/>
      <stop offset="50%" stop-color="rgba(255,255,255,0.045)"/>
      <stop offset="100%" stop-color="rgba(255,255,255,0)"/>
    </linearGradient>
    <mask id="fi-mask">
      <rect x="2" y="2" width="536" height="590" rx="26" fill="white"/>
      <rect x="12" y="12" width="516" height="570" rx="18" fill="black"/>
    </mask>
    <clipPath id="fi-screen-clip">
      <rect x="12" y="12" width="516" height="570" rx="18"/>
    </clipPath>
  </defs>

  <!-- Right-side volume rocker & fingerprint power key -->
  <rect x="536" y="152" width="4" height="74" rx="2" fill="${p.buttonBase}"/>
  <rect x="537" y="155" width="2.5" height="68" rx="1.25" fill="${p.buttonHighlight}"/>
  <rect x="536" y="246" width="4" height="44" rx="2" fill="${p.buttonBase}"/>
  <rect x="537" y="249" width="2.5" height="38" rx="1.25" fill="${p.buttonHighlight}"/>

  <!-- Unfolded titanium rim + dark protective inner screen lip -->
  <rect x="2" y="2" width="536" height="590" rx="26" fill="url(#fi-frame)" mask="url(#fi-mask)"/>
  <rect x="5.5" y="5.5" width="529" height="583" rx="22.5" fill="#0b0d12" mask="url(#fi-mask)"/>
  <rect x="2" y="2" width="536" height="590" rx="26" fill="none" stroke="url(#fi-edge)" stroke-width="1.6" mask="url(#fi-mask)"/>

  <!-- Subtle top & bottom hinge bumper caps -->
  <rect x="252" y="1" width="36" height="5" rx="2.5" fill="${p.buttonHighlight}" opacity="0.82"/>
  <rect x="252" y="588" width="36" height="5" rx="2.5" fill="${p.buttonBase}" opacity="0.85"/>

  <!-- Inner screen shadow & hairline -->
  <rect x="12" y="12" width="516" height="570" rx="18" fill="none" stroke="${p.innerShadow}" stroke-width="3.2"/>
  <rect x="12" y="12" width="516" height="570" rx="18" fill="none" stroke="${p.innerRim}" stroke-width="1"/>

  <!-- Subtle center fold specular cue -->
  <rect x="262" y="12" width="16" height="570" fill="url(#fi-crease)" clip-path="url(#fi-screen-clip)"/>

  <!-- Top-right inner panel punch-hole camera -->
  <g data-camera-cutout="true">
    <circle cx="438" cy="34" r="6.8" fill="#05060a"/>
    <circle cx="438" cy="34" r="7.8" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="0.9"/>
    <circle cx="436.2" cy="32.2" r="1.5" fill="rgba(120,160,255,0.22)"/>
  </g>
</svg>`
}

export const FOLDABLE_INNER_SVG = renderFoldableInnerSvg('dark')
export default FOLDABLE_INNER_SVG
