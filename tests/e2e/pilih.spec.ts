import { expect, test, type Page } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
const boot = async (page: Page, patch: object = {}): Promise<void> => { await page.goto('/'); await page.waitForFunction(() => !!(window as any).__liga); await page.evaluate((p) => { const a = (window as any).__liga; a.persist({ tutorialDone: true, started: true, active: null, ...p }); a.show('play') }, patch) }
/** Tombol yang keluar layar, terpotong teksnya, atau saling menimpa. */
const rusak = (page: Page): Promise<string[]> => page.evaluate(() => {
  const all = [...document.querySelectorAll<HTMLElement>('.play-page button')], box = all.map((e) => e.getBoundingClientRect()), out: string[] = []
  all.forEach((e, i) => { const r = box[i]!; if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight + 1) out.push(`luar: ${e.textContent}`); box.forEach((q, j) => { if (j > i && r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) out.push(`tumpuk: ${e.textContent} / ${all[j]!.textContent}`) }) })
  document.querySelectorAll<HTMLElement>('.poster small, .poster b').forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) out.push(`potong: ${e.textContent}`) })
  return out
})
const main = async (page: Page): Promise<void> => { await page.evaluate(() => (window as any).__liga.makeQuick(5, 'bali', 1, 'pesisir')); await page.waitForFunction(() => !!(window as any).__liga.save.active); await page.evaluate(() => (window as any).__liga.show('play')) }

test('enam mode muat di layar, juga saat ada laga tersimpan', async ({ page }) => {
  await boot(page); await expect(page.locator('.poster')).toHaveCount(6); await expect(page.locator('.run-bar')).toHaveCount(0); expect(await rusak(page)).toEqual([])
  await main(page); await expect(page.locator('.run-bar')).toContainText('Laga Cepat'); expect(await rusak(page)).toEqual([])
  // Tombol rekap muncul setelah laga pertama dan tidak boleh menimpa penanda energi.
  await page.evaluate(() => { const a = (window as any).__liga; a.save.recap = { state: a.save.active.state, kind: 'cepat' }; a.show('play') }); await expect(page.getByRole('button', { name: 'Rekap terakhir' })).toBeVisible(); expect(await rusak(page)).toEqual([])
  await page.setViewportSize({ width: 390, height: 844 }); expect(await rusak(page)).toEqual([])
})
test('laga tersimpan dilanjutkan dari menu, bukan dimulai ulang', async ({ page }) => {
  await boot(page); await main(page); const id = await page.evaluate(() => (window as any).__liga.save.active.state.id)
  await page.getByRole('button', { name: /Lanjutkan laga/ }).click(); await expect(page.locator('#sim, #hud').filter({ visible: true }).first()).toBeVisible(); expect(await page.evaluate(() => (window as any).__liga.save.active.state.id)).toBe(id)
})
test('energi kurang ditandai hanya pada mode berbayar', async ({ page }) => {
  await boot(page); await expect(page.locator('.fee.low')).toHaveCount(0)
  await page.evaluate(() => { const a = (window as any).__liga; a.persist({ energy: { v: 2, at: Date.now() } }); a.show('play') }); await expect(page.locator('.fee.low')).toHaveCount(3); await expect(page.locator('.fee.free')).toHaveCount(3); await expect(page.locator('.energy-tag')).toContainText('2/')
})
test('tiap poster membuka modenya', async ({ page }) => {
  await boot(page)
  for (const [name, name2] of [[/^Karier/, 'season'], [/^Piala Nusantara/, 'cup'], [/^All Star/, 'allstar'], [/^Laga Cepat/, 'quick'], [/^Home Run Derbi/, 'derby']] as const) { await page.evaluate(() => (window as any).__liga.show('play')); await page.getByRole('button', { name }).click(); await expect(page.locator('#screen')).toHaveAttribute('data-name', name2) }
  await page.evaluate(() => (window as any).__liga.show('play')); await page.getByRole('button', { name: /^Latihan/ }).click(); await expect(page.locator('.play-page')).toHaveCount(0)
})
