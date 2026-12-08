/**
 * [INPUT]: depends on Layer, PhoneLayer, ProjectSettings, SlideGroup, Template, and TextLayer from @/types; depends on getPhoneSpec, supportsCameraCutout, supportsDeviceOrientation, and supportsFrameFinish from @/assets/mockups/specs; depends on isBrowserModel from @/assets/mockups/browser; depends on forEachLayerTree and mapLayerTree from @/utils/layerTree, applyTemplate from @/utils/templates, and findScreenshotTarget / findSecondaryScreenshotTarget from @/utils/templateSlots
 * [OUTPUT]: exports TemplateApplyMode, TemplateAppearanceParts, DEFAULT_APPEARANCE_PARTS, and applyTemplateAppearance
 * [POS]: selective style-only template applier in src/utils; transfers background, typography, and capability-aware parametric phone frame appearance parts while preserving existing slide content and layout
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import type { Layer, PhoneLayer, ProjectSettings, SlideGroup, Template, TextLayer } from '@/types'
import {
  getPhoneSpec,
  supportsCameraCutout,
  supportsDeviceOrientation,
  supportsFrameFinish,
} from '@/assets/mockups/specs'
import { isBrowserModel } from '@/assets/mockups/browser'
import { forEachLayerTree, mapLayerTree } from '@/utils/layerTree'
import { applyTemplate } from '@/utils/templates'
import { findScreenshotTarget, findSecondaryScreenshotTarget } from '@/utils/templateSlots'

export type TemplateApplyMode = 'layout' | 'appearance'

/** Each style family can be opted into independently without touching content. */
export interface TemplateAppearanceParts {
  background: boolean
  frame: boolean
  typography: boolean
}

export const DEFAULT_APPEARANCE_PARTS: Readonly<TemplateAppearanceParts> = {
  background: true,
  frame: true,
  typography: true,
}

/**
 * Transfer frame appearance properties from a template donor onto a target PhoneLayer
 * while preserving the target's device model, geometry, screenshot, and valid orientation.
 */
function applyPhoneFrameAppearance(target: PhoneLayer, donor: PhoneLayer): PhoneLayer {
  const next: PhoneLayer = {
    ...target,
    shadow: donor.shadow ? structuredClone(donor.shadow) : target.shadow,
    border: donor.border ? structuredClone(donor.border) : target.border,
  }

  if (supportsFrameFinish(target.model)) {
    if (donor.frameFinish !== undefined) {
      next.frameFinish = donor.frameFinish
    }
  } else {
    delete next.frameFinish
  }

  if (supportsCameraCutout(target.model)) {
    if (donor.showCameraCutout !== undefined) {
      next.showCameraCutout = donor.showCameraCutout
    }
  } else {
    delete next.showCameraCutout
  }

  // Style-only mode preserves the user's geometry/orientation on phones & tablets,
  // while cleaning up stale orientation fields on models that do not support rotation.
  if (!supportsDeviceOrientation(target.model)) {
    delete next.deviceOrientation
  }

  // Browser targets adopt visual chrome styling (theme/address bar visibility)
  // while keeping user-authored tab title and URL address intact.
  if (isBrowserModel(target.model) && donor.browserChrome) {
    next.browserChrome = {
      ...target.browserChrome,
      ...(donor.browserChrome.theme !== undefined ? { theme: donor.browserChrome.theme } : {}),
      ...(donor.browserChrome.showAddressBar !== undefined
        ? { showAddressBar: donor.browserChrome.showAddressBar }
        : {}),
    }
  }

  const targetSpec = getPhoneSpec(target.model, {
    orientation: next.deviceOrientation,
    showCameraCutout: next.showCameraCutout,
  })
  if (targetSpec.statusBar.height === 0) {
    delete next.showStatusBar
    delete next.statusBarTheme
    delete next.statusBarBg
    delete next.statusBarColor
  } else {
    const donorSpec = getPhoneSpec(donor.model, {
      orientation: donor.deviceOrientation,
      showCameraCutout: donor.showCameraCutout,
    })
    if (donorSpec.statusBar.height > 0) {
      if (donor.showStatusBar !== undefined) next.showStatusBar = donor.showStatusBar
      if (donor.statusBarTheme !== undefined) next.statusBarTheme = donor.statusBarTheme
      if (donor.statusBarBg !== undefined) next.statusBarBg = donor.statusBarBg
      if (donor.statusBarColor !== undefined) next.statusBarColor = donor.statusBarColor
    }
  }

  return next
}

/**
 * Apply only a template's appearance, not its layout.
 *
 * We keep the destination artboard, all layer IDs, transforms, screenshots,
 * localized content, overlay text and inserted images exactly as authored.
 * Template styling affects backdrop, parametric frame appearance and text typography.
 */
export function applyTemplateAppearance(
  template: Template,
  destination: SlideGroup,
  parts: TemplateAppearanceParts = DEFAULT_APPEARANCE_PARTS,
): {
  layers: Layer[]
  settings?: Partial<ProjectSettings>
  selectedLayerId: string | null
} {
  if (destination.numSlides !== 1) throw new Error('Style only supports single-slide artboards.')
  if (!parts.background && !parts.frame && !parts.typography) {
    throw new Error('Select at least one appearance option.')
  }

  const { slideGroups, settings } = applyTemplate(template)
  const source = slideGroups.find((g) => g.layers.some((l) => l.type === 'background')) ?? slideGroups[0]
  if (!source) throw new Error('This template does not contain a slide.')
  if (source.numSlides !== 1) throw new Error('Panoramic templates cannot be applied as a single-canvas style.')

  const templateBackgrounds: Extract<Layer, { type: 'background' }>[] = []
  const templatePhones: PhoneLayer[] = []
  const templateTexts: TextLayer[] = []
  forEachLayerTree(source.layers, (layer) => {
    if (layer.type === 'background') templateBackgrounds.push(layer)
    if (layer.type === 'phone') templatePhones.push(layer)
    if (layer.type === 'text') templateTexts.push(layer)
  })
  const templateBackground = templateBackgrounds[0]
  const templatePrimaryPhone = findScreenshotTarget(source.layers) ?? templatePhones[0]
  const templateSecondaryPhone = findSecondaryScreenshotTarget(source.layers, templatePrimaryPhone?.id)
  let textIndex = 0
  const sx = destination.slideWidth / source.slideWidth
  const sy = destination.slideHeight / source.slideHeight

  const layers = mapLayerTree(destination.layers, (layer): Layer => {
    if (parts.background && layer.type === 'background' && templateBackground) {
      return {
        ...layer,
        fill: structuredClone(templateBackground.fill),
        accents: templateBackground.accents.map((accent) => ({
          ...accent, rx: accent.rx * sx, ry: accent.ry * sy,
        })),
        noise: templateBackground.noise,
        // Preserve any existing user-uploaded background image.
        // Such an image may obscure the new fill until removed by the user.
      }
    }
    if (parts.frame && layer.type === 'phone') {
      const donor = (layer.templateSlot === 'secondary-screenshot'
        ? templateSecondaryPhone
        : undefined) ?? templatePrimaryPhone
      if (donor) return applyPhoneFrameAppearance(layer, donor)
    }
    if (parts.typography && layer.type === 'text' && templateTexts.length) {
      // Adopt typography without replacing content, rich-text ranges or geometry.
      const sample = templateTexts[Math.min(textIndex++, templateTexts.length - 1)]
      return {
        ...layer,
        fill: structuredClone(sample.fill),
        fontFamily: sample.fontFamily,
        fontWeight: sample.fontWeight,
        italic: sample.italic,
      }
    }
    return layer
  })

  return { layers, settings, selectedLayerId: null }
}
