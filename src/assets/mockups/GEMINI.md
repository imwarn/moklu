# mockups/
> L2 | Parent: ../GEMINI.md

Device and browser mockup SVG frames, parametric metallic finish/cutout/landscape transforms, screen/status-bar geometry specs, and central frame-art registry consumed by `PhoneNode`, QuickDesign, and export pipelines.

## Member list
- `registry.ts`: Central 25-model `PhoneModel` frame-art, category, and parametric rendering registry (`MockupCategory`, `PHONE_MODELS`, `PRIMARY_PHONE_MODELS`, `getMockupCategory`, `supportsDeviceOrientation`, `supportsCameraCutout`, `supportsFrameFinish`, `normalizeLegacyPlainModel`, `getMockupSvg`).
- `specs.ts`: Canonical 25-model geometry, category, capability, and status-bar metadata table (`PHONE_MODELS`, `PRIMARY_PHONE_MODELS`, `getPhoneSpec`, `computePhoneFitScale`, `getModelForPlatform`, capability predicates, and all 25 `PhoneModelSpec` constants including `SCREEN_1_1`).
- `frameTransform.ts`: Shared metallic finish palettes (`FRAME_FINISH_PALETTES`, `getFrameFinishPalette`), camera-cutout stripper (`stripCameraCutout`), and landscape SVG rotator (`rotateMockupSvgLandscape`).
- `browser.ts`: Hollow browser-window SVG generator (`renderBrowserFrame`, `escapeBrowserLabel`, `isBrowserModel`, `DEFAULT_BROWSER_CHROME`, `BrowserModel`, `BROWSER_CHROME_SVG`, `BROWSER_SAFARI_SVG`, `BROWSER_MINIMAL_SVG`) with XML-escaped title/address labels.
- `browser.test.ts`: Vitest suite verifying browser model predicates, XML label escaping, and Chrome/Safari/Minimal SVG rendering.
- `mockups.test.ts`: Vitest suite verifying all 25 specs, masked SVG invariants, metallic finishes, cutout stripping, landscape transforms, legacy `-plain` aliases, and platform model mapping.
- `iphone-16-pro.ts`: iPhone 16 Pro (with Dynamic Island and finish support) masked vector bezel SVG (`renderIphone16ProSvg`, `IPHONE_16_PRO_SVG`, `390x844`).
- `iphone-16-pro-plain.ts`: Legacy iPhone 16 Pro (no Dynamic Island) masked vector bezel SVG (`renderIphone16ProPlainSvg`, `IPHONE_16_PRO_PLAIN_SVG`, `390x844`).
- `pixel-9.ts`: Google Pixel 9 (with punch-hole camera and finish support) masked vector bezel SVG (`renderPixel9Svg`, `PIXEL_9_SVG`, `380x820`).
- `pixel-9-plain.ts`: Legacy Google Pixel 9 (no punch-hole camera) masked vector bezel SVG (`renderPixel9PlainSvg`, `PIXEL_9_PLAIN_SVG`, `380x820`).
- `galaxy-s-ultra.ts`: Samsung Galaxy S Ultra (squared titanium corners `rx=14` + micro punch-hole) masked vector bezel SVG (`renderGalaxySUltraSvg`, `GALAXY_S_ULTRA_SVG`, `384x832`).
- `cn-android-flagship.ts`: CN Flagship (Mi / OV brand-neutral 20:9 equal 9px bezel) masked vector bezel SVG (`renderCnAndroidFlagshipSvg`, `CN_ANDROID_FLAGSHIP_SVG`, `376x836`).
- `huawei-mate.ts`: Huawei Mate (HarmonyOS quad-curve rim + centered 3-hole sensor array) masked vector bezel SVG (`renderHuaweiMateSvg`, `HUAWEI_MATE_SVG`, `380x836`).
- `ipad.ts`: iPad 13" masked vector bezel SVG with finish support (`renderIpadSvg`, `IPAD_SVG`, `420x560`).
- `ipad-mini.ts`: iPad mini 8.3" equal-bezel tablet masked vector bezel SVG (`renderIpadMiniSvg`, `IPAD_MINI_SVG`, `388x576`).
- `android-tablet.ts`: Android tablet masked vector bezel SVG with finish support (`renderAndroidTabletSvg`, `ANDROID_TABLET_SVG`, `400x640`).
- `foldable-inner.ts`: Foldable Unfolded (10:11 inner screen + hinge caps + top-right punch-hole) masked vector bezel SVG (`renderFoldableInnerSvg`, `FOLDABLE_INNER_SVG`, `540x594`).
- `macbook-pro.ts`: MacBook Pro 16:10 laptop (notched display + aluminum unibody deck) masked vector bezel SVG (`renderMacbookProSvg`, `MACBOOK_PRO_SVG`, `1280x836`).
- `macbook-air.ts`: MacBook Air 16:10 laptop (notch-free display + thin aluminum deck) masked vector bezel SVG (`renderMacbookAirSvg`, `MACBOOK_AIR_SVG`, `1280x836`).
- `pc-laptop.ts`: Chromebook / Surface 16:9 modern PC laptop masked vector bezel SVG (`renderPcLaptopSvg`, `PC_LAPTOP_SVG`, `1280x768`).
- `studio-display.ts`: Studio Display 16:9 monitor (dark glass bezel + tapered L-stand) masked vector bezel SVG (`renderStudioDisplaySvg`, `STUDIO_DISPLAY_SVG`, `1280x880`).
- `imac-24.ts`: iMac 24" all-in-one (light glass border + lower chin bar + aluminum stand) masked vector bezel SVG (`renderImac24Svg`, `IMAC_24_SVG`, `1280x920`).
- `apple-watch.ts`: Apple Watch masked vector bezel SVG with finish support (`renderAppleWatchSvg`, `APPLE_WATCH_SVG`, `422x514`).
- `apple-watch-ultra.ts`: Apple Watch Ultra (flat titanium lip, crown guard, Signal Orange `#FF5A1F` Action button) masked vector bezel SVG (`renderAppleWatchUltraSvg`, `APPLE_WATCH_ULTRA_SVG`, `440x536`).
- `wear-os.ts`: Circular Wear OS watch masked vector bezel SVG with finish support (`renderWearOsSvg`, `WEAR_OS_SVG`, `480x480`).

[PROTOCOL]: Update this header on change, then check GEMINI.md
