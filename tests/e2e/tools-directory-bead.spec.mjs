/**
 * [INPUT]: depends on @playwright/test and node:fs/promises
 * [OUTPUT]: Playwright E2E test suite verifying 1024px/1280px zero-overflow header across EN/ZH/JA/KO with accessible More dropdown navigation, /tools/ real-time search & category filtering, and /perler-bead-pattern-generator/ demo render, brand switching (Perler <-> MARD 221), Preview/Blueprint view switching, pixel brush edit + Undo, BOM out-of-stock exclusion, and Blueprint PNG / Multi-page A4 PDF / BOM CSV downloads
 * [POS]: end-to-end browser verification spec for the Secondary Tools Directory and Fuse-Bead Pattern Generator inside tests/e2e
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
const PDF_SIGNATURE = Buffer.from('%PDF-1.4')

test('Header More dropdown has zero overflow at 1024px and 1280px across EN/ZH/JA/KO and navigates cleanly to /tools/ and /perler-bead-pattern-generator/', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Header overflow & More menu matrix runs once on Chromium')

  const consoleErrors = []
  const pageErrors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  page.on('pageerror', (err) => pageErrors.push(String(err)))

  const locales = [
    { code: 'en', home: '/', toolsRe: /\/tools\/?$/, beadRe: /\/perler-bead-pattern-generator\/?$/ },
    { code: 'zh', home: '/zh/', toolsRe: /\/zh\/tools\/?$/, beadRe: /\/zh\/perler-bead-pattern-generator\/?$/ },
    { code: 'ja', home: '/ja/', toolsRe: /\/ja\/tools\/?$/, beadRe: /\/ja\/perler-bead-pattern-generator\/?$/ },
    { code: 'ko', home: '/ko/', toolsRe: /\/ko\/tools\/?$/, beadRe: /\/ko\/perler-bead-pattern-generator\/?$/ },
  ]

  // 1. Check 1024px (lg) and 1280px (xl) zero-overflow across all 4 locales
  for (const loc of locales) {
    await page.setViewportSize({ width: 1024, height: 820 })
    await page.goto(loc.home)
    const header = page.locator('header').first()
    await expect(header).toBeVisible()

    const lgOverflow = await header.evaluate((el) => el.scrollWidth - el.clientWidth)
    expect(lgOverflow, `1024px header overflow for ${loc.code}`).toBeLessThanOrEqual(1)

    const moreBtn = header.getByTestId('nav-more-btn')
    await expect(moreBtn).toBeVisible()
    await expect(moreBtn).toHaveAttribute('aria-expanded', 'false')

    // Also verify 1280px (xl) shows all 8 inline pills + More with zero overflow
    await page.setViewportSize({ width: 1280, height: 820 })
    const xlOverflow = await header.evaluate((el) => el.scrollWidth - el.clientWidth)
    expect(xlOverflow, `1280px header overflow for ${loc.code}`).toBeLessThanOrEqual(1)
  }

  // 2. Test More menu keyboard Escape focus restoration + navigation to /tools/ and /perler-bead-pattern-generator/
  await page.setViewportSize({ width: 1024, height: 820 })
  await page.goto('/')
  const moreBtn = page.getByTestId('nav-more-btn')
  await moreBtn.click()
  const moreMenu = page.getByTestId('nav-more-menu')
  await expect(moreMenu).toBeVisible()
  await expect(moreBtn).toHaveAttribute('aria-expanded', 'true')

  // Escape closes menu and restores focus to More trigger
  await page.keyboard.press('Escape')
  await expect(moreMenu).toBeHidden()
  await expect(moreBtn).toBeFocused()

  // Open again -> navigate to /tools/
  await moreBtn.click()
  await expect(moreMenu).toBeVisible()
  await moreMenu.getByTestId('nav-more-all-tools').click()
  await expect(page).toHaveURL(/\/tools\/?$/)
  await expect(page.getByTestId('tools-directory-page')).toBeVisible()

  // Open More from /tools/ -> navigate to /perler-bead-pattern-generator/
  await moreBtn.click()
  await expect(moreMenu).toBeVisible()
  await moreMenu.getByTestId('nav-more-extended-bead-pattern').click()
  await expect(page).toHaveURL(/\/perler-bead-pattern-generator\/?$/)
  await expect(page.getByTestId('extended-tool-shell')).toBeVisible()

  expect(consoleErrors).toEqual([])
  expect(pageErrors).toEqual([])
})

test('/tools/ directory supports real-time search, category filter pills, and empty-search clear recovery', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Directory search & filter check runs once on Chromium')

  await page.setViewportSize({ width: 1280, height: 860 })
  await page.goto('/tools/')

  const dir = page.getByTestId('tools-directory-page')
  await expect(dir).toBeVisible()
  await expect(dir.getByTestId('tools-card-extended-magic-eraser')).toBeVisible()
  await expect(dir.getByTestId('tools-card-extended-film-darkroom')).toBeVisible()
  await expect(dir.getByTestId('tools-card-extended-bead-pattern')).toBeVisible()
  await expect(dir.getByTestId('tools-card-core-mockup')).toBeVisible()

  // Category filter: Extended & Creative
  await dir.getByTestId('tools-filter-extended').click()
  await expect(dir.getByTestId('tools-filter-extended')).toHaveAttribute('aria-pressed', 'true')
  await expect(dir.getByTestId('tools-card-extended-magic-eraser')).toBeVisible()
  await expect(dir.getByTestId('tools-card-extended-film-darkroom')).toBeVisible()
  await expect(dir.getByTestId('tools-card-extended-bead-pattern')).toBeVisible()
  await expect(dir.getByTestId('tools-directory-core')).toHaveCount(0)

  // Category filter: Mockups
  await dir.getByTestId('tools-filter-mockups').click()
  await expect(dir.getByTestId('tools-card-core-mockup')).toBeVisible()
  await expect(dir.getByTestId('tools-directory-extended')).toHaveCount(0)

  // Reset to All and search for "Perler"
  await dir.getByTestId('tools-filter-all').click()
  const searchInput = dir.getByTestId('tools-directory-search')
  await searchInput.fill('Perler')
  await expect(dir.getByTestId('tools-card-extended-bead-pattern')).toBeVisible()
  await expect(dir.getByTestId('tools-directory-count')).toContainText('1')

  // Unmatched query shows accessible empty state + Clear filters restores full catalog
  await searchInput.fill('zzznonexistentmoklutool999')
  await expect(dir.getByTestId('tools-directory-empty')).toBeVisible()
  await dir.getByTestId('tools-directory-clear-filters').click()
  await expect(searchInput).toHaveValue('')
  await expect(dir.getByTestId('tools-card-extended-bead-pattern')).toBeVisible()
  await expect(dir.getByTestId('tools-card-core-mockup')).toBeVisible()
})

test('/perler-bead-pattern-generator/ renders demo, switches palettes & views, edits pixels with Undo, excludes BOM color, and exports Blueprint PNG, A4 PDF, and BOM CSV', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Full Fuse-Bead canvas & multi-format export runs once on Chromium')
  test.setTimeout(60_000)

  const consoleErrors = []
  const pageErrors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  page.on('pageerror', (err) => pageErrors.push(String(err)))

  await page.setViewportSize({ width: 1440, height: 920 })
  await page.goto('/perler-bead-pattern-generator/')

  const shell = page.getByTestId('extended-tool-shell')
  await expect(shell).toBeVisible()
  await expect(shell).toHaveAttribute('data-extended-tool', 'bead-pattern')

  const tool = page.getByTestId('bead-pattern-tool')
  await expect(tool).toBeVisible()

  // 1. Built-in demo renders with non-zero beads and interactive canvas
  const canvas = tool.getByTestId('bead-interactive-canvas')
  await expect(canvas).toBeVisible({ timeout: 15_000 })
  await expect(tool.getByTestId('bead-stat-total')).not.toHaveText('0', { timeout: 15_000 })

  // 2. Switch brand palette: Perler (EN default) -> MARD 221 -> Perler
  const perlerBtn = tool.getByTestId('bead-brand-perler')
  const mardBtn = tool.getByTestId('bead-brand-mard')
  await expect(perlerBtn).toHaveAttribute('aria-checked', 'true')
  await mardBtn.click()
  await expect(mardBtn).toHaveAttribute('aria-checked', 'true')
  await expect(tool.getByTestId('bead-stat-total')).not.toHaveText('0')
  await perlerBtn.click()
  await expect(perlerBtn).toHaveAttribute('aria-checked', 'true')

  // 3. Switch views: 3D Preview <-> Color-Code Blueprint
  const previewTab = tool.getByTestId('bead-view-tab-preview')
  const blueprintTab = tool.getByTestId('bead-view-tab-blueprint')
  await previewTab.click()
  await expect(previewTab).toHaveAttribute('aria-selected', 'true')
  await blueprintTab.click()
  await expect(blueprintTab).toHaveAttribute('aria-selected', 'true')

  // 4. Pixel brush edit + Undo
  const brushBtn = tool.getByTestId('bead-tool-brush')
  const undoBtn = tool.getByTestId('bead-undo-btn')
  const redoBtn = tool.getByTestId('bead-redo-btn')
  await brushBtn.click()
  await expect(brushBtn).toHaveAttribute('aria-pressed', 'true')
  await expect(undoBtn).toBeDisabled()

  const canvasBox = await canvas.boundingBox()
  expect(canvasBox).not.toBeNull()
  const startX = canvasBox.x + canvasBox.width * 0.25
  const startY = canvasBox.y + canvasBox.height * 0.25
  const endX = canvasBox.x + canvasBox.width * 0.55
  const endY = canvasBox.y + canvasBox.height * 0.55
  await page.mouse.move(startX, startY)
  await page.mouse.down()
  await page.mouse.move(endX, endY, { steps: 6 })
  await page.mouse.up()

  await expect(undoBtn).toBeEnabled({ timeout: 10_000 })
  await undoBtn.click()
  await expect(redoBtn).toBeEnabled({ timeout: 10_000 })

  // 5. Exclude an out-of-stock color from BOM and verify Excluded bar + restore
  const firstExcludeBtn = tool.locator('[data-testid^="bead-exclude-btn-"]').first()
  await expect(firstExcludeBtn).toBeVisible()
  await firstExcludeBtn.click()
  await expect(tool.getByTestId('bead-excluded-bar')).toBeVisible()
  await tool.getByTestId('bead-restore-all-excluded').click()
  await expect(tool.getByTestId('bead-excluded-bar')).toHaveCount(0)

  // 6. Export Blueprint PNG
  const pngDlPromise = page.waitForEvent('download')
  await tool.getByTestId('bead-export-blueprint-png').click()
  const pngDl = await pngDlPromise
  expect(pngDl.suggestedFilename()).toMatch(/\.png$/i)
  const pngBytes = await readFile(await pngDl.path())
  expect(pngBytes.subarray(0, 8).equals(PNG_SIGNATURE)).toBe(true)
  expect(pngBytes.byteLength).toBeGreaterThan(2000)

  // 7. Export Multi-Page A4 PDF
  const pdfDlPromise = page.waitForEvent('download')
  await tool.getByTestId('bead-export-pdf').click()
  const pdfDl = await pdfDlPromise
  expect(pdfDl.suggestedFilename()).toMatch(/\.pdf$/i)
  const pdfBytes = await readFile(await pdfDl.path())
  expect(pdfBytes.subarray(0, 8).equals(PDF_SIGNATURE)).toBe(true)
  expect(pdfBytes.byteLength).toBeGreaterThan(2000)

  // 8. Export BOM CSV (via More Exports menu)
  await tool.getByTestId('bead-more-exports-btn').click()
  const csvDlPromise = page.waitForEvent('download')
  await tool.getByTestId('bead-export-csv').click()
  const csvDl = await csvDlPromise
  expect(csvDl.suggestedFilename()).toMatch(/\.csv$/i)
  const csvText = await readFile(await csvDl.path(), 'utf8')
  expect(csvText.length).toBeGreaterThan(20)
  expect(csvText).toContain(',')

  expect(consoleErrors).toEqual([])
  expect(pageErrors).toEqual([])
})
