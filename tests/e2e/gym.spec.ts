import { expect, test, type Page } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
const UKURAN = [[1366, 768], [1180, 820], [1024, 768], [844, 390], [667, 375], [390, 844], [360, 640], [320, 568]] as const
const boot = async (page: Page, open: boolean): Promise<void> => {
  await page.goto('/'); await page.waitForFunction(() => !!(window as any).__liga)
  await page.evaluate((all) => { const a = (window as any).__liga, c = a.save.career, now = Date.now(); a.persist({ tutorialDone: true, started: true, active: null, career: { ...c, coins: 900, ...(all ? { lifeXp: 9000, mastery: { lari: 60, taktik: 900 }, sessions: { lari: { drill: 'lari100', start: now - 36e5, end: now + 108e5 }, pukul: { drill: 'j1', start: now - 37e5, end: now - 1e5 } } } : {}) } }); a.show('gym') }, open)
}
const tumpuk = (page: Page, sel: string): Promise<string[]> => page.evaluate((q) => {
  const el = [...document.querySelectorAll<HTMLElement>(q)].filter((e) => e.offsetWidth), b = el.map((e) => e.getBoundingClientRect()), out: string[] = []
  el.forEach((e, i) => el.slice(i + 1).forEach((_, k) => { const a = b[i]!, d = b[i + 1 + k]!; if (a.left < d.right - 2 && d.left < a.right - 2 && a.top < d.bottom - 2 && d.top < a.bottom - 2) out.push(`${e.textContent!.trim().slice(0, 30)} / ${el[i + 1 + k]!.textContent!.trim().slice(0, 30)}`) }))
  return out
}, sel)
const potong = (page: Page, sel: string): Promise<string[]> => page.evaluate((q) => [...document.querySelectorAll<HTMLElement>(q)].filter((e) => e.offsetWidth && (e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth + 1)).map((e) => e.textContent!.trim()), sel)

for (const semua of [false, true]) test(`papan dan tombol gym tidak bertumpuk, pelatih ${semua ? 'terbuka semua' : 'sebagian terkunci'}`, async ({ page }) => {
  await boot(page, semua); await expect(page.locator('.lock')).toHaveCount(semua ? 0 : 3)
  for (const [width, height] of UKURAN) { await page.setViewportSize({ width, height }); expect(await tumpuk(page, '.gym>header .stat, .gym>header .btn, .gym>header .close, .step, .coach-col>.btn'), `${width}x${height}`).toEqual([]); expect(await page.evaluate(() => [...document.querySelectorAll('.coach-col')].flatMap((c) => { const k = c.getBoundingClientRect(), tegak = innerWidth <= 700 && innerHeight > innerWidth; return [...c.querySelectorAll('.step, .step>*, .btn')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1 || (tegak ? r.right > k.right : r.bottom > innerHeight + 1)) }).map((e) => e.textContent) })), `luar ${width}x${height}`).toEqual([]); expect(await tumpuk(page, '.gym .step b, .gym .step .five, .gym .prog, .gym .step small'), `papan ${width}x${height}`).toEqual([]) }
})
test('jendela sesi muat dan tidak terpotong', async ({ page }) => {
  await boot(page, false)
  for (const [width, height] of UKURAN) for (const v of ['lari', 'pukul']) {
    await page.setViewportSize({ width, height }); await page.evaluate((x) => (window as any).__liga.act('gym-open', { v: x }), v)
    expect(await tumpuk(page, '.runs h3, .runs dl, .runs .btn, .runs canvas, .lengths button, .gym-pay>*, .gym-win .close, .now-tag'), `${v} ${width}x${height}`).toEqual([]); expect(await potong(page, '.runs h3, .runs dl, .runs .btn, .lengths button, .gym-pay .btn'), `${v} ${width}x${height}`).toEqual([])
    expect(await page.locator('#modal .dialog').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1)
  }
})
test('keenam sesi lari terlihat sekaligus di laptop dan ponsel mendatar', async ({ page }) => {
  await boot(page, false)
  for (const [width, height] of [[1366, 768], [844, 390]] as const) { await page.setViewportSize({ width, height }); await page.evaluate(() => (window as any).__liga.act('gym-open', { v: 'lari' })); expect(await page.locator('#modal .dialog').evaluate((e) => e.scrollHeight - e.clientHeight), `${width}`).toBeLessThanOrEqual(1) }
})
test('papan menulis nilai atribut yang benar dan sesi selesai bisa diambil', async ({ page }) => {
  await boot(page, true); const speed = await page.evaluate(() => (window as any).__liga.save.career.attrs.speed)
  await expect(page.locator('.coach-col').first().locator('.step small')).toHaveText(`Speed ${speed + 1}`); await expect(page.getByRole('button', { name: /^Lari/ })).toContainText('Sisa'); await page.getByRole('button', { name: /^Pukulan/ }).click({ force: true }) // tombolnya berdenyut
  expect(await page.evaluate(() => (window as any).__liga.save.career.mastery.pukul)).toBe(14); await expect(page.locator('.coach-col').nth(1).locator('.prog')).toHaveText('14/40')
})
