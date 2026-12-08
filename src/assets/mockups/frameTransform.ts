/**
 * [INPUT]: depends on DeviceFrameFinish from @/types
 * [OUTPUT]: exports FrameFinishPalette, FRAME_FINISH_PALETTES, getFrameFinishPalette, stripCameraCutout, and rotateMockupSvgLandscape
 * [POS]: shared parametric finish palette, camera-cutout stripping, and landscape SVG rotation helper of src/assets/mockups/; consumed by device frame templates and registry.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { DeviceFrameFinish } from '@/types'

export interface FrameFinishPalette {
  bodyStart: string
  bodyMid1: string
  bodyMid2: string
  bodyEnd: string
  edgeTop: string
  edgeMid: string
  edgeBottom: string
  innerShadow: string
  innerRim: string
  buttonBase: string
  buttonHighlight: string
  deckTop: string
  deckMid: string
  deckBottom: string
  deckNotch: string
  standTop: string
  standMid: string
  standBottom: string
  imacChinTop: string
  imacChinBottom: string
  imacBezel: string
  imacOuterRim: string
  glareTop: string
}

export const FRAME_FINISH_PALETTES: Record<DeviceFrameFinish, FrameFinishPalette> = {
  dark: {
    bodyStart: '#5a5c66',
    bodyMid1: '#32343e',
    bodyMid2: '#1d1f28',
    bodyEnd: '#383a44',
    edgeTop: 'rgba(255,255,255,0.34)',
    edgeMid: 'rgba(255,255,255,0.08)',
    edgeBottom: 'rgba(0,0,0,0.44)',
    innerShadow: 'rgba(0,0,0,0.68)',
    innerRim: 'rgba(255,255,255,0.10)',
    buttonBase: '#2c2e38',
    buttonHighlight: '#4b4e5a',
    deckTop: '#4d505c',
    deckMid: '#2e303a',
    deckBottom: '#1e2028',
    deckNotch: '#161820',
    standTop: '#50535e',
    standMid: '#32353f',
    standBottom: '#22242c',
    imacChinTop: '#3c404b',
    imacChinBottom: '#2c303a',
    imacBezel: '#eceff4',
    imacOuterRim: '#5a5e6b',
    glareTop: 'rgba(255,255,255,0.09)',
  },
  silver: {
    bodyStart: '#f1f3f7',
    bodyMid1: '#d5d9e2',
    bodyMid2: '#b6bcc8',
    bodyEnd: '#dfe3eb',
    edgeTop: 'rgba(255,255,255,0.88)',
    edgeMid: 'rgba(255,255,255,0.36)',
    edgeBottom: 'rgba(60,68,82,0.42)',
    innerShadow: 'rgba(15,18,26,0.78)',
    innerRim: 'rgba(255,255,255,0.48)',
    buttonBase: '#a6adba',
    buttonHighlight: '#dde1ea',
    deckTop: '#ebedf2',
    deckMid: '#cfd4de',
    deckBottom: '#aeb4c1',
    deckNotch: '#8d94a3',
    standTop: '#eceff4',
    standMid: '#cfd4de',
    standBottom: '#aeb5c2',
    imacChinTop: '#e4e7ee',
    imacChinBottom: '#d0d5df',
    imacBezel: '#f6f7fa',
    imacOuterRim: '#bfc5d1',
    glareTop: 'rgba(255,255,255,0.11)',
  },
  gold: {
    bodyStart: '#efe2cd',
    bodyMid1: '#d2bc9b',
    bodyMid2: '#b19773',
    bodyEnd: '#dec9aa',
    edgeTop: 'rgba(255,250,240,0.82)',
    edgeMid: 'rgba(255,244,224,0.28)',
    edgeBottom: 'rgba(74,56,34,0.44)',
    innerShadow: 'rgba(18,14,10,0.76)',
    innerRim: 'rgba(255,244,224,0.34)',
    buttonBase: '#9f8665',
    buttonHighlight: '#d8c2a1',
    deckTop: '#eadbc4',
    deckMid: '#cbb492',
    deckBottom: '#aa916d',
    deckNotch: '#877052',
    standTop: '#ebdcc6',
    standMid: '#ccb593',
    standBottom: '#a9906d',
    imacChinTop: '#e5d5bc',
    imacChinBottom: '#cfb896',
    imacBezel: '#f7f5f0',
    imacOuterRim: '#c2ab89',
    glareTop: 'rgba(255,250,242,0.10)',
  },
}

export function getFrameFinishPalette(finish: DeviceFrameFinish = 'dark'): FrameFinishPalette {
  return FRAME_FINISH_PALETTES[finish] ?? FRAME_FINISH_PALETTES.dark
}

/** Remove optional front-camera / Dynamic Island / notch cutout groups cleanly. */
export function stripCameraCutout(svg: string): string {
  return svg.replace(/<g\b[^>]*data-camera-cutout="true"[^>]*>[\s\S]*?<\/g>/g, '')
}

/**
 * Rotate a portrait mockup SVG 90deg counter-clockwise into a landscape viewBox.
 * Outer viewBox swaps (W, H) -> (H, W) while local defs/masks stay aligned inside <g>.
 */
export function rotateMockupSvgLandscape(
  svg: string,
  portraitWidth: number,
  portraitHeight: number,
): string {
  const inner = svg
    .replace(/^<svg\b[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${portraitHeight} ${portraitWidth}" fill="none"><g transform="translate(0 ${portraitWidth}) rotate(-90)">${inner}</g></svg>`
}
