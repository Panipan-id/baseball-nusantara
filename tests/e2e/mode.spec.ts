import { expect, test } from '@playwright/test'
declare const window: any
const boot = async (page: any, patch = '{}') => { await page.goto('/'); await page.waitForFunction(() => window.__liga); await page.evaluate((p: string) => { window.__liga.persist({ tutorialDone: true, ...JSON.parse(p) }); window.__liga.show('play') }, patch) }
/** Ayun lewat Spasi asli pada waktu ideal dan lewati tayangan lapangan. */
const bot = (page: any) => page.evaluate(() => {
  const A = window.__liga, D = A.director; let done = ''
  window.__bot = setInterval(() => {
    const f = document.querySelector<HTMLElement>('#skip:not([hidden])'); if (f && !D.skipped) f.click()
    const s = document.querySelector<HTMLElement>('[data-act="sim-skip"]'); if (s && A.simulating) s.click()
    const r = D.runner; if (!r || D.phase !== 'FLIGHT' || D.outcome) return
    const p = D.turn.plan, id = `${D.turn.state.id}:${D.turn.state.pitchNo}`
    if (done !== id && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && D.clock.now() >= r.ideal) { done = id; for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { code: 'Space', bubbles: true, cancelable: true })) }
  }, 4)
})
const saved = (page: any) => page.evaluate(() => JSON.parse(localStorage.getItem('liga-senja')!))

test('derbi: sepuluh bola, rekor tersimpan, bisa diulang', async ({ page }) => {
  test.setTimeout(90000); await boot(page); await page.getByRole('button', { name: /Home Run Derbi/ }).click(); await page.getByRole('button', { name: 'Mulai derbi' }).click(); await bot(page)
  await expect(page.getByRole('dialog')).toContainText('home run', { timeout: 75000 })
  const d = (await saved(page)).derby; expect(d.plays).toBe(1); expect(d.best).toBeGreaterThan(2); expect(d.far).toBeGreaterThan(95)
  await expect(page.getByRole('dialog').getByRole('heading')).toHaveText(`${d.best} home run`)
  await page.getByRole('button', { name: 'Coba lagi' }).click(); await expect(page.locator('#modal')).toBeEmpty(); await expect(page.locator('#board')).toContainText('HR')
})
test('piala: laga 16 besar tercatat di bagan dan bertahan setelah reload', async ({ page }) => {
  test.setTimeout(100000); await boot(page); await page.getByRole('button', { name: /Piala Nusantara/ }).click(); await expect(page.locator('.tree .tie:not(.empty)')).toHaveCount(8)
  await page.getByRole('button', { name: 'Main', exact: true }).click(); await bot(page); await expect(page.locator('.final-card')).toBeVisible({ timeout: 85000 })
  const a = await saved(page); expect(a.active).toBeNull(); expect(a.cup.ties.filter((t: any) => t.score).length).toBeGreaterThanOrEqual(8)
  const win = a.recap.state.winner === a.recap.state.userSide; expect(a.beaten.length).toBe(win ? 1 : 0); expect(a.cup.out).toBe(!win)
  await page.reload(); await page.waitForFunction(() => window.__liga); await page.evaluate(() => window.__liga.show('play')); expect((await saved(page)).cup).toEqual(a.cup)
  await page.getByRole('button', { name: /Piala Nusantara/ }).click(); await expect(page.getByRole('button', { name: win ? 'Main' : 'Undian baru', exact: true })).toBeVisible()
})
test('laga cepat memakai kota dan stadion pilihan; laga lama tidak hilang tanpa izin', async ({ page }) => {
  await boot(page); await page.getByRole('button', { name: /Laga Cepat/ }).click()
  await page.getByRole('button', { name: 'Solo Ksatria' }).click(); await page.getByRole('tab', { name: 'Stadion' }).click(); await page.getByRole('button', { name: 'Stadion Candi' }).click(); await page.getByRole('button', { name: 'Mulai laga' }).click()
  await expect(page.locator('#sim')).toContainText('SLO'); const a = (await saved(page)).active.state; expect(a.stadium).toBe('candi')
  await page.evaluate(() => window.__liga.show('play')); await page.getByRole('button', { name: /All Star/ }).click(); await page.getByRole('button', { name: 'Mulai All Star' }).click()
  await expect(page.getByRole('dialog')).toContainText('Laga belum selesai'); await page.getByRole('button', { name: 'Batal' }).click(); expect((await saved(page)).active.state.id).toBe(a.id)
  await page.getByRole('button', { name: 'Mulai All Star' }).click(); await page.getByRole('button', { name: 'Mulai yang baru' }).click(); await expect(page.locator('#sim')).toContainText('TMR'); await expect(page.locator('#modal')).toBeEmpty()
})
test('menu baru muat di layar dan semua gambarnya termuat', async ({ page }) => {
  const bad: string[] = []; page.on('response', (r) => { if (r.status() >= 400) bad.push(r.url()) }); page.on('pageerror', (e) => bad.push(e.message))
  await boot(page, JSON.stringify({ cupTitles: 1 }))
  for (const n of ['title', 'play', 'shop', 'gym', 'squad', 'season', 'quick', 'allstar', 'derby', 'shelf', 'cup']) {
    if (n === 'cup') { await page.evaluate(() => window.__liga.show('play')); await page.getByRole('button', { name: /Piala Nusantara/ }).click() } else await page.evaluate((x: string) => window.__liga.show(x), n)
    expect(await page.evaluate(() => { const s = document.querySelector('#screen')!; return [s.scrollWidth - s.clientWidth, s.scrollHeight - s.clientHeight].every((d) => d <= 1) }), n).toBe(true)
  }
  expect(bad).toEqual([])
})
test('lemari piala: isi mengikuti simpanan dan album membuka Laga Cepat', async ({ page }) => {
  await boot(page, JSON.stringify({ cupTitles: 2, beaten: ['slo', 'mdn'], derby: { best: 7, far: 120, plays: 1 } })); await page.evaluate(() => window.__liga.show('shelf'))
  await expect(page.locator('.stickers li')).toHaveCount(30); await expect(page.locator('.stickers li:not(.off)')).toHaveCount(3); await expect(page.locator('.stickers .own')).toHaveCount(1); await expect(page.locator('.album-book header')).toContainText('3/30')
  await expect(page.locator('.prize').first()).toContainText('2'); await expect(page.locator('.prize.off')).toHaveCount(4)
  await page.getByRole('button', { name: 'Cari lawan' }).click(); await expect(page.locator('.cities')).toBeVisible()
})
test('piala: bagan muat, jalur pemain ditandai, lemari terbuka dari jumlah gelar', async ({ page }) => {
  await boot(page); await page.getByRole('button', { name: /Piala Nusantara/ }).click(); await expect(page.locator('.tree .mine')).toHaveCount(1); await expect(page.locator('.tree .empty')).toHaveCount(7)
  const out = await page.evaluate(() => { const b = document.querySelector('.tree')!.getBoundingClientRect(); return [...document.querySelectorAll('.tree .tie, .heart .next-card')].filter((e) => { const r = e.getBoundingClientRect(); return r.left < b.left - 8 || r.right > b.right + 8 || r.top < b.top || r.bottom > b.bottom + 1 }).length }); expect(out).toBe(0)
  await page.getByRole('button', { name: /gelar, buka lemari/ }).click(); await expect(page.getByRole('heading', { name: 'Lemari Piala' })).toBeVisible()
})
