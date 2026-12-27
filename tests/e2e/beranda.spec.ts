import { expect, test, type Page } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
const boot = async (page: Page, patch: object = {}): Promise<void> => { await page.goto('/'); await page.waitForFunction(() => !!(window as any).__liga); await page.evaluate((p) => { const a = (window as any).__liga; a.persist({ tutorialDone: true, started: true, active: null, ...p }); a.show('title') }, patch) }
/** Bagian beranda yang keluar layar atau saling menimpa. Isi daftar cadangan boleh digulir. */
const rusak = (page: Page): Promise<string[]> => page.evaluate(() => {
  const all = [...document.querySelectorAll<HTMLElement>('.home .stat, .home .ico, .quest, .gym-btn, .card-me, .lineup, .go, .strip, .rank-box, .goals, .score-box, .bench, .tile')].filter((e) => e.offsetWidth > 0), box = all.map((e) => e.getBoundingClientRect()), out: string[] = [], nama = (e: HTMLElement): string => `${e.className} ${e.textContent!.slice(0, 16)}`
  all.forEach((e, i) => { const r = box[i]!; if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) out.push(`luar: ${nama(e)}`); box.forEach((q, j) => { if (j > i && r.left < q.right - 2 && q.left < r.right - 2 && r.top < q.bottom - 2 && q.top < r.bottom - 2) out.push(`tumpuk: ${nama(e)} / ${nama(all[j]!)}`) }) })
  document.querySelectorAll<HTMLElement>('.tile span, .strip em, .strip small').forEach((e) => { if (e.offsetWidth && e.scrollWidth > e.clientWidth + 1) out.push(`potong: ${e.textContent}`) })
  return out
})

test('beranda rapi di semua ukuran layar', async ({ page }) => {
  await boot(page); expect(await rusak(page)).toEqual([])
  for (const [width, height] of [[1366, 768], [1180, 820], [1024, 768], [844, 390], [667, 375], [430, 932], [390, 844], [360, 640], [320, 568]] as const) { await page.setViewportSize({ width, height }); expect(await rusak(page), `${width}x${height}`).toEqual([]) }
})
test('jadwal beranda menampilkan skor dari sisi klub sendiri', async ({ page }) => {
  await boot(page)
  const want = await page.evaluate(() => { const a = (window as any).__liga, c = structuredClone(a.save.career), me = c.profile.clubId, f = c.fixtures.find((x: any) => x.away === me && x.round < 3) ?? c.fixtures.find((x: any) => x.home === me); for (const x of c.fixtures) if (x.round <= f.round) x.score = [7, 2]; a.persist({ career: c }); a.show('title'); return { text: f.away === me ? '7–2' : '2–7', cls: f.away === me ? 'win' : 'lose', side: f.away === me ? 'di' : 'vs' } })
  const fx = page.locator(`.strip .fx.${want.cls}`).first(); await expect(fx.locator('em')).toHaveText(want.text); await expect(fx.locator('small')).toHaveText(want.side); await expect(fx).toHaveAccessibleName(new RegExp(`${want.cls === 'win' ? 'menang' : 'kalah'} ${want.text}`))
})
test('tombol beranda membuka layarnya', async ({ page }) => {
  await boot(page)
  for (const [name, to] of [['Toko', 'shop'], ['Klasemen', 'season'], ['Skuad', 'squad'], ['Lemari piala', 'shelf'], ['Gym', 'gym'], ['Main', 'play']] as const) { await page.evaluate(() => (window as any).__liga.show('title')); await page.locator('.home').getByRole('button', { name, exact: true }).click(); await expect(page.locator('#screen')).toHaveAttribute('data-name', to) }
})
