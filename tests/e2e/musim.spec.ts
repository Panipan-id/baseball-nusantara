import { expect, test, type Page } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
const boot = async (page: Page): Promise<void> => {
  await page.goto('/'); await page.waitForFunction(() => !!(window as any).__liga)
  await page.evaluate(() => {
    const a = (window as any).__liga, c = structuredClone(a.save.career); let k = 0
    for (const f of c.fixtures) if (f.round < 7) { k++; f.score = k % 3 ? [5, 1] : [2, 6] }
    c.now = { ...c.total, pa: 30, ab: 26, h: 21, hr: 2 }; a.persist({ tutorialDone: true, started: true, active: null, career: c }); a.show('title')
  })
}
const luber = (page: Page): Promise<unknown[]> => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.season-page button, .season-page .stop b, .round-box b, .brief b')].filter((e) => e.scrollWidth > e.clientWidth + 2).map((e) => e.textContent))

test('karier: ringkasan dulu, target dibayar sekali, lalu Main memulai laga', async ({ page }) => {
  await boot(page); await page.evaluate(() => (window as any).__liga.show('play')); await page.getByRole('button', { name: /^Karier/ }).click()
  await expect(page.locator('.ladder .here')).toContainText('Liga Pesisir'); await expect(page.locator('.brief')).toContainText('Misi laga'); expect(await luber(page)).toEqual([])
  const box = await page.getByRole('button', { name: 'Main', exact: true }).boundingBox(), v = page.viewportSize()!; expect(box!.y + box!.height).toBeLessThanOrEqual(v.height)
  const coins = (): Promise<number> => page.evaluate(() => (window as any).__liga.save.career.coins), c = await coins()
  await page.getByRole('button', { name: 'Ambil 150 koin, target Hit' }).click(); expect(await coins()).toBe(c + 150); await expect(page.locator('.aims')).toContainText('Sudah diambil'); await expect(page.locator('.ladder')).toBeVisible()
  await page.getByRole('button', { name: 'Main', exact: true }).click(); await page.waitForFunction(() => (window as any).__liga.save.active?.kind === 'karier')
})
test('jadwal: putaran terpilih menampilkan empat laga, dari tab maupun beranda', async ({ page }) => {
  await boot(page); await page.getByRole('button', { name: 'Klasemen' }).click(); await expect(page.locator('.league tbody tr')).toHaveCount(8)
  await page.getByRole('tab', { name: 'Jadwal' }).click(); await expect(page.locator('.round-box')).toContainText('Laga putaran 8'); await expect(page.locator('.ride')).toHaveCount(1)
  await page.getByRole('button', { name: /^Putaran 3,/ }).click(); await expect(page.locator('.round-box')).toContainText('Laga putaran 3'); await expect(page.locator('.round-box li')).toHaveCount(4); await expect(page.locator('.round-box .mine')).toHaveCount(1); await expect(page.locator('.round-box .win')).toHaveCount(4)
  await expect(page.getByRole('button', { name: /^Putaran 3,/ })).toBeFocused(); expect(await luber(page)).toEqual([])
  await page.getByRole('button', { name: 'Tutup musim' }).click(); await page.locator('.strip .fx').first().click(); await expect(page.getByRole('tab', { name: 'Jadwal' })).toHaveAttribute('aria-selected', 'true'); await expect(page.locator('.round-box')).toContainText('Laga putaran 6')
})
test('akhir musim: hasil terlihat dan musim baru membawa riwayat', async ({ page }) => {
  await boot(page); await page.evaluate(async () => {
    const path = '/src/career/career.ts', K = await import(/* @vite-ignore */ path), a = (window as any).__liga; let c = a.save.career
    for (let i = 0; i < 20 && K.nextFixture(c); i++) { const f = K.nextFixture(c), m = K.matchFor(c, f), h = f.home === c.profile.clubId; m.over = true; m.winner = h ? 1 : 0; m.line = h ? [[1], [9]] : [[9], [1]]; c = K.completeMatch(c, m, []) }
    a.setCareer(c); a.act('career', {})
  })
  await expect(page.locator('.season-over')).toContainText('Juara musim 1'); await expect(page.locator('.champ')).toContainText('Anda naik ke Liga Antarkota')
  await page.locator('.champ').getByRole('button', { name: 'Mulai musim 2' }).click(); await expect(page.locator('.ladder .here')).toContainText('Liga Antarkota'); await expect(page.locator('.past li')).toHaveCount(1); await expect(page.locator('.past')).toContainText('Musim 1, juara')
})
test('ponsel tegak: tombol main tetap terjangkau', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await boot(page); await page.evaluate(() => (window as any).__liga.act('career', {})); await expect(page.getByRole('button', { name: 'Main, putaran 8 dari 14' })).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => { const m = document.querySelector('.market')!; return m.scrollWidth - m.clientWidth })).toBeLessThanOrEqual(1); expect(await luber(page)).toEqual([])
})
