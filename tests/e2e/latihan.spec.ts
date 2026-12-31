import { expect, test } from '@playwright/test'
declare const window: any
const siap = async (page: any) => { await page.goto('/'); await page.waitForFunction(() => window.__liga?.arena.game.isRunning); await page.evaluate(() => window.__liga.persist({ tutorialDone: true, active: null })) }
const kotak = async (page: any, q: string) => (await page.locator(q).first().boundingBox())!
const pisah = (a: any, b: any) => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y

test('latihan: pilihan lemparan berlaku pada bola berikutnya dan Spasi tetap mengayun', async ({ page }) => {
  await siap(page); await page.evaluate(() => window.__liga.startPractice())
  if (!(await page.locator('.drill').evaluate((e: any) => e.open))) await page.locator('.drill summary').click()
  await page.getByRole('button', { name: 'Curveball' }).click(); await page.getByRole('button', { name: 'Kanan bawah' }).click(); await page.getByRole('button', { name: 'Lambat' }).click()
  await expect(page.getByRole('button', { name: 'Curveball' })).toHaveAttribute('aria-pressed', 'true')
  expect(pisah(await kotak(page, '#tools'), await kotak(page, '#swing'))).toBe(true)
  if (page.viewportSize()!.width > 900) { const v = page.viewportSize()!; for (const w of [{ width: 1100, height: 700 }, { width: 1024, height: 768 }, { width: 1280, height: 720 }]) { await page.setViewportSize(w); await page.waitForTimeout(150); expect(pisah(await kotak(page, '#tools'), await kotak(page, '#swing')), `${w.width}`).toBe(true) } await page.setViewportSize(v) }
  await page.evaluate(() => window.__liga.nextDrill()); await page.waitForFunction(() => window.__liga.director.phase === 'FLIGHT')
  const p = await page.evaluate(() => window.__liga.director.turn.plan); expect(p).toMatchObject({ type: 'curveball', x: 0.7, y: 0.65 }); expect(p.flightMs).toBeGreaterThan(1200)
  await page.keyboard.press('Space'); await page.waitForFunction(() => window.__liga.director.outcome); expect(await page.evaluate(() => window.__liga.director.outcome.verdict.delta)).not.toBeNull()
  await expect(page.locator('#hint')).toContainText('Terlalu cepat', { timeout: 6000 }); await expect(page.locator('#board')).toContainText(/Zona benar1\/\d/)
  for (const q of ['#board', '#who', '#tools']) expect(pisah(await kotak(page, '#hint .sari p'), await kotak(page, q)), q).toBe(true)
  await expect(page.getByRole('button', { name: 'Curveball' })).toHaveAttribute('aria-pressed', 'true')
})
test('derbi: lobi muat di layar tegak dan mendatar, papan tidak bertumpuk', async ({ page }) => {
  await siap(page); await page.evaluate(() => { const a = window.__liga; a.persist({ derby: { best: 5, far: 128, plays: 2 } }); a.show('derby') })
  await expect(page.locator('.goals3 .got')).toHaveCount(2); await expect(page.locator('.derby')).toContainText('128 m')
  const asal = page.viewportSize()!
  for (const v of [asal, { width: 390, height: 844 }]) {
    await page.setViewportSize(v); expect(await page.evaluate(() => { const e = document.querySelector('#screen')!; return e.scrollWidth - e.clientWidth })).toBeLessThanOrEqual(0)
    const b = page.getByRole('button', { name: 'Mulai derbi' }); await b.scrollIntoViewIfNeeded(); const k = (await b.boundingBox())!; expect(k.x + k.width).toBeLessThanOrEqual(v.width); expect(k.y + k.height).toBeLessThanOrEqual(v.height)
  }
  await page.setViewportSize(asal); await page.getByRole('button', { name: 'Mulai derbi' }).click(); await expect(page.locator('#board .ball-ico')).toHaveCount(10); await expect(page.locator('#who')).toContainText('Home Run Derbi')
  for (const q of ['#who', '#pause']) expect(pisah(await kotak(page, '#board .t0 img'), await kotak(page, q)), q).toBe(true)
})
