import { expect, test, type Page } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
const UKURAN = [[1366, 768], [1180, 820], [1024, 768], [844, 390], [667, 375], [390, 844], [360, 640], [320, 568]] as const
const boot = async (page: Page, isi: boolean): Promise<void> => {
  await page.goto('/'); await page.waitForFunction(() => !!(window as any).__liga)
  await page.evaluate((x) => { const a = (window as any).__liga, c = a.save.career; a.persist({ tutorialDone: true, started: true, active: null, ...(x ? { cupTitles: 12, beaten: ['bdg', 'sby', 'mdn'], derby: { best: 117, far: 141.3, plays: 3 }, career: { ...c, owned: ['bat-garuda', 'bat-megamendung'], total: { ...c.total, h: 900, hr: 240 }, titles: [{ season: 1, level: 'pesisir' }, { season: 2, level: 'antarkota' }, { season: 3, level: 'antarkota' }] } } : {}) }); a.show('shelf') }, isi)
}
for (const isi of [false, true]) test(`lemari ${isi ? 'terisi' : 'kosong'}: papan nama tidak terpotong dan tidak bertumpuk`, async ({ page }) => {
  await boot(page, isi)
  for (const [width, height] of UKURAN) {
    await page.setViewportSize({ width, height })
    expect(await page.evaluate(() => {
      const out: string[] = [], el = [...document.querySelectorAll<HTMLElement>('.plate, .rack span, .rack em, .shelf .tab-title, .shelf .league-tag, .shelf .close, .stickers small')], b = el.map((e) => e.getBoundingClientRect()), lemari = document.querySelector('.cabinet')!.getBoundingClientRect()
      el.forEach((e, i) => { const r = b[i]!, t = e.textContent!.trim(); if (e.scrollWidth > e.clientWidth + 1) out.push(`terpotong ${t}`); if (r.right > innerWidth + 1 || r.left < 0) out.push(`keluar ${t}`); if (!e.closest('.tabs2, .stickers') && r.bottom > lemari.bottom) out.push(`di bawah lemari ${t}`); el.slice(i + 1).forEach((_, k) => { const q = b[i + 1 + k]!; if (r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) out.push(`${t} / ${el[i + 1 + k]!.textContent!.trim()}`) }) })
      const s = document.querySelector('.shelf')!; if (s.scrollWidth > s.clientWidth + 1) out.push('melebar'); return out
    }), `${width}x${height}`).toEqual([])
  }
})
test('benda di rak membuka tempat meraihnya', async ({ page }) => {
  await boot(page, true); const buka = async (name: RegExp, to: string): Promise<void> => { await page.evaluate(() => (window as any).__liga.show('shelf')); await page.getByRole('button', { name }).click(); await expect(page.locator('#screen')).toHaveAttribute('data-name', to) }
  await buka(/^Piala Nusantara, 12/, 'cup'); await buka(/^Juara Nasional, belum diraih/, 'season'); await buka(/^Rekor derbi, 117, Terjauh 141 m/, 'derby'); await buka(/^Kota dikalahkan, 3/, 'quick')
  await buka(/^Bat Batik, belum dimiliki, 180 koin/, 'shop'); await expect(page.locator('.goods li')).toHaveCount(14); await buka(/^Bat Garuda, dimiliki/, 'shop'); await expect(page.locator('.goods li')).toHaveCount(2)
  await page.evaluate(() => (window as any).__liga.show('shelf')); await expect(page.locator('.shelf .league-tag')).toHaveText('15 gelar')
})
