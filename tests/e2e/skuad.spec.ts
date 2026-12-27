import { expect, test, type Page } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
const UKURAN = [[1366, 768], [1180, 820], [1024, 768], [844, 390], [667, 375], [390, 844], [360, 640], [320, 568]] as const
const boot = async (page: Page): Promise<void> => {
  await page.goto('/'); await page.waitForFunction(() => !!(window as any).__liga)
  // Enam putaran dengan skor tetap: tuan rumah selalu menang 5–2, kecuali Jakarta selalu kalah.
  await page.evaluate(() => { const a = (window as any).__liga, c = a.save.career, me = c.profile.clubId; a.persist({ tutorialDone: true, started: true, active: null, career: { ...c, fixtures: c.fixtures.map((f: any) => (f.round < 6 ? { ...f, score: f.home === me ? [5, 2] : [2, 5] } : f)) } }) })
}
const cacat = (page: Page, box: string, teks: string): Promise<string[]> => page.evaluate(([b, t]) => {
  const out: string[] = [], lebar = document.documentElement.clientWidth
  document.querySelectorAll<HTMLElement>(b!).forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > lebar + 1)) out.push(`keluar: ${e.className} ${e.textContent!.trim().slice(0, 30)}`) })
  document.querySelectorAll<HTMLElement>(t!).forEach((e) => { if (e.offsetWidth && e.scrollWidth > e.clientWidth + 1) out.push(`terpotong: ${e.textContent!.trim().slice(0, 30)}`) })
  return out
}, [box, teks])

test('skuad: kartu, papan klub, dan tombol muat di semua ukuran', async ({ page }) => {
  await boot(page); await page.evaluate(() => (window as any).__liga.act('squad', {}))
  for (const [width, height] of UKURAN) {
    await page.setViewportSize({ width, height }); expect(await cacat(page, '.squad-page .stall, .squad-page .fitting, .nine:not(.subs) .pcard, .club-avg', '.nine .pcard b, .spot h3, .spot .btn, .club-avg p, .club-avg b'), `${width}x${height}`).toEqual([])
    if (width > height && height > 500) expect(await page.locator('.squad-page .sheet-body').evaluate((e) => e.scrollHeight - e.clientHeight), `gulir ${width}x${height}`).toBeLessThanOrEqual(1)
  }
})
test('skuad: huruf di kartu menunjuk atribut tertinggi pemain', async ({ page }) => {
  await boot(page); await page.evaluate(() => (window as any).__liga.act('squad', {}))
  const cards = page.locator('.nine:not(.subs) .pcard')
  for (const i of [0, 4, 8]) {
    const letter = await cards.nth(i).locator('.best').textContent(); await cards.nth(i).click()
    const rows = await page.locator('.spot .meters li').evaluateAll((l) => l.map((e) => ({ k: e.querySelector('i')!.textContent, v: Number(e.querySelector('b')!.textContent) })))
    expect(rows.find((r) => r.k === letter)!.v).toBe(Math.max(...rows.map((r) => r.v))); await cards.nth(i).click()
  }
})
test('klasemen: delapan klub terlihat tanpa menggulir di layar mendatar', async ({ page }) => {
  await boot(page); await page.evaluate(() => (window as any).__liga.act('season', {})); await expect(page.locator('.league tbody tr')).toHaveCount(8)
  for (const [width, height] of UKURAN) {
    await page.setViewportSize({ width, height }); expect(await cacat(page, '.season-page .stall, .season-page .fitting, .league tr', '.league th[scope=row], .standings .clerk p'), `${width}x${height}`).toEqual([])
    if (width > height) expect(await page.locator('.standings').evaluate((e) => { const b = e.getBoundingClientRect(), s = e.querySelector('.scroll')!.getBoundingClientRect(); return [...e.querySelectorAll('tbody tr')].filter((r) => r.getBoundingClientRect().bottom > Math.min(b.bottom, s.bottom) + 1).map((r) => r.textContent) }), `gulir ${width}x${height}`).toEqual([])
  }
})
test('klasemen: pencatat dan bagan playoff mengikuti peringkat sementara', async ({ page }) => {
  await boot(page); await page.evaluate(() => (window as any).__liga.act('season', {}))
  const rows = page.locator('.league tbody tr'), at = await rows.evaluateAll((l) => l.findIndex((e) => e.classList.contains('me'))), win = async (i: number): Promise<number> => Number(await rows.nth(i).locator('td b').textContent())
  expect(at).toBe(7); await expect(page.locator('.standings .clerk p')).toHaveText(`Anda peringkat 8, kurang ${(await win(3)) - (await win(7))} kemenangan dari zona semifinal.`)
  const top = await rows.locator('.logo').evaluateAll((l) => l.slice(0, 4).map((e) => e.getAttribute('src'))), tie = await page.locator('.road .wait .logo').evaluateAll((l) => l.map((e) => e.getAttribute('src')))
  expect(tie).toEqual([top[0], top[3], top[1], top[2]])
})
