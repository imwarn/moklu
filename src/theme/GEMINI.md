# theme/
> L2 | Parent: ../GEMINI.md

Adaptive light/dark preference state shared across Moklu Quick Workspace, SEO pages, and dual-theme Studio.

## Member list
- `brand.ts`: Signal Orange + Neutral Zinc hex token registry (`BRAND`, `BRAND_LIGHT`, `BRAND_DARK`, `getBrandPalette`) mirrored to `src/index.css` for Konva canvas and inline JS consumers.
- `themeStore.ts`: Zustand theme preference store (`light | dark | system`), `moklu:ui-theme` localStorage persistence (`loadStoredThemePreference`), resolved theme helper, and document color-scheme applier synchronized with pre-paint `public/theme-init.js` across both workspace and studio surfaces.
- `themeStore.test.ts`: Vitest unit suite covering preference resolution, storage persistence, system sync, and dual-surface light/dark theme application.

[PROTOCOL]: Update this header on change, then check GEMINI.md
