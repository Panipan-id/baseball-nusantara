import { expect, test } from '@playwright/test'
declare const window: any
const saved = (page: any) => page.evaluate(() => JSON.parse(localStorage.getItem('liga-senja')!))
const boot = async (page: any, coins: number) => { await page.goto('/'); await page.waitForFunction(() => window.__liga); await page.evaluate((n: number) => { const a = window.__liga; a.persist({ tutorialDone: true, career: { ...a.save.career, coins: n } }); a.show('title') }, coins) }
test('toko: beli bungkus, kartu tersimpan, bisa masuk lineup dan dilepas', async ({ page }) => {
  await boot(page, 1000); await page.getByRole('button', { name: 'Toko' }).click(); await page.getByRole('tab', { name: 'Deck' }).click()
  await expect(page.locator('.decks .btn').nth(3)).toBeDisabled(); await page.locator('.decks .btn').first().click()
  await expect(page.locator('.reveal li')).toHaveCount(1); let c = (await saved(page)).career; expect(c.coins).toBe(850); expect(c.squad).toHaveLength(13)
  await page.getByRole('button', { name: 'Tutup', exact: true }).click(); await page.getByRole('button', { name: '×5' }).click(); await page.locator('.decks .btn').first().click(); await expect(page.locator('.reveal li')).toHaveCount(5)
  await page.reload(); await page.waitForFunction(() => window.__liga); c = (await saved(page)).career; expect(c.coins).toBe(100); expect(c.squad).toHaveLength(18)
  await page.getByRole('button', { name: 'Skuad' }).click(); await page.locator('.subs .pcard[data-v]').last().click(); await page.getByRole('button', { name: /^Lepas/ }).click(); c = (await saved(page)).career; expect(c.squad).toHaveLength(17); expect(c.coins).toBeGreaterThan(100)
  const sub = page.locator('.subs .pcard[data-v]').first(), id = await sub.getAttribute('data-v'); await page.locator('.nine .pcard').first().click(); await sub.click(); expect((await saved(page)).career.lineup[0]).toBe(id)
})
test('gear: beli, pakai, lepas lewat inventori, poin latihan bisa direset', async ({ page }) => {
  await boot(page, 500); await page.evaluate(() => { const a = window.__liga; a.persist({ career: { ...a.save.career, points: 2 } }); a.show('shop') })
  await page.getByRole('button', { name: 'Helm', exact: true }).click(); await page.getByRole('button', { name: /Beli Helm Nusantara/ }).click(); let c = (await saved(page)).career; expect(c.coins).toBe(330); expect(c.owned).toContain('helm-timnas')
  const on = c.equipped.helmet === 'helm-timnas'; await page.getByRole('tab', { name: 'Inventori' }).click(); await expect(page.locator('.goods li')).toHaveCount(1); await page.locator('.goods .btn').click(); expect((await saved(page)).career.equipped.helmet === 'helm-timnas').toBe(!on)
  await page.getByRole('button', { name: /Naikkan Power/ }).click(); c = (await saved(page)).career; expect([c.points, c.attrs.power]).toEqual([1, 52])
  await page.getByRole('button', { name: 'Reset' }).click(); c = (await saved(page)).career; expect([c.points, c.attrs.power]).toEqual([2, 50])
})
test('gym: sesi lari dibayar koin, tetap berjalan setelah dimuat ulang, hasil diambil sekali', async ({ page }) => {
  await boot(page, 60); await page.getByRole('button', { name: 'Gym' }).click(); await expect(page.getByRole('button', { name: /^Angkat beban/ })).toBeDisabled()
  await page.getByRole('button', { name: /^Lari/ }).click(); await expect(page.locator('.runs li')).toHaveCount(6); await expect(page.getByRole('button', { name: 'Mulai Lari 100 meter' })).toBeDisabled()
  await page.getByRole('button', { name: 'Mulai Lari 30 meter' }).click(); await expect(page.getByRole('dialog')).toHaveCount(0); let s = await saved(page); expect(s.career.coins).toBe(10); expect(s.energy.v).toBe(20)
  await page.reload(); await page.waitForFunction(() => window.__liga); await page.getByRole('button', { name: 'Gym' }).click(); await page.getByRole('button', { name: /^Lari/ }).click(); await expect(page.getByRole('button', { name: /Batalkan/ })).toBeVisible()
  // Majukan akhir sesi, bukan jam: jendela yang terbuka harus berubah sendiri.
  await page.evaluate(() => { const a = window.__liga, c = a.save.career, l = c.sessions.lari; a.persist({ career: { ...c, sessions: { lari: { ...l, start: l.start - 36e5, end: l.end - 36e5 } } } }) })
  await page.getByRole('dialog').getByRole('button', { name: 'Ambil hasil' }).click(); await expect(page.getByRole('dialog')).toHaveCount(0); s = await saved(page); expect(s.career.mastery.lari).toBe(14); expect(s.career.lifeXp).toBe(15); expect(s.career.sessions).toEqual({})
  await page.reload(); await page.waitForFunction(() => window.__liga); s = await saved(page); expect(s.career.mastery.lari).toBe(14); expect(s.career.coins).toBe(10)
})
test('gym: pilih durasi, mulai, batalkan dengan koin kembali', async ({ page }) => {
  await boot(page, 200); await page.getByRole('button', { name: 'Gym' }).click(); await page.getByRole('button', { name: /^Pukulan/ }).click(); const d = page.getByRole('dialog')
  await d.getByRole('button', { name: '8 jam', exact: true }).click(); await expect(d.locator('.big-score')).toContainText('170'); await expect(d.getByRole('button', { name: '8 jam', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await d.getByRole('button', { name: 'Mulai 8 jam' }).click(); expect((await saved(page)).career.coins).toBe(30); await page.getByRole('button', { name: /^Pukulan/ }).click(); await d.getByRole('button', { name: /Batalkan/ }).click(); const c = (await saved(page)).career; expect(c.coins).toBe(200); expect(c.mastery?.pukul).toBeUndefined()
})
test('target musim dibayar sekali dari beranda', async ({ page }) => {
  await boot(page, 0); await page.evaluate(() => { const a = window.__liga; a.persist({ career: { ...a.save.career, now: { ...a.save.career.total, h: 99 } } }); a.show('title') })
  await page.getByRole('button', { name: /Target Hit/ }).click(); expect((await saved(page)).career.coins).toBe(150); await expect(page.getByRole('button', { name: /Target Hit.*sudah diambil/ })).toBeDisabled(); await expect(page.getByRole('button', { name: /Target HR/ })).toBeDisabled()
})
test('energi: habis menahan laga berhadiah, isi ulang memakai koin, Laga Cepat tetap bebas', async ({ page }) => {
  await boot(page, 150); await page.evaluate(() => { window.__liga.persist({ started: true, energy: { v: 3, at: Date.now() } }); window.__liga.show('play') })
  await page.getByRole('button', { name: /^Karier/ }).click(); await page.getByRole('button', { name: 'Main', exact: true }).click(); await expect(page.getByRole('dialog')).toContainText('Energi belum cukup'); expect((await saved(page)).active).toBeNull()
  await page.getByRole('button', { name: /Isi penuh/ }).click(); let s = await saved(page); expect(s.energy.v).toBe(20); expect(s.career.coins).toBe(50)
  await page.evaluate(() => window.__liga.act('career', {})); await page.getByRole('button', { name: 'Main', exact: true }).click(); await expect(page.locator('#sim, #hud').filter({ visible: true }).first()).toBeVisible(); s = await saved(page); expect(s.energy.v).toBe(16); expect(s.active.kind).toBe('karier')
  await page.reload(); await page.getByRole('button', { name: 'Lanjutkan laga' }).click(); await expect(page.locator('#sim, #hud').filter({ visible: true }).first()).toBeVisible(); expect((await saved(page)).energy.v).toBe(16)
})
test('bonus harian hanya sekali sehari', async ({ page }) => {
  await boot(page, 0); await page.getByRole('button', { name: /Bonus harian/ }).click(); expect((await saved(page)).career.coins).toBe(100)
  await page.reload(); await page.waitForFunction(() => window.__liga); await expect(page.locator('.promo')).toHaveCount(0); await page.getByRole('button', { name: /koin, cara menambah/ }).click(); await expect(page.getByRole('button', { name: 'Bonus hari ini sudah diambil' })).toBeDisabled()
})
test('skuad: kartu cadangan hanya dilihat, avatar tidak bisa dicopot, terkunci selama laga', async ({ page }) => {
  await boot(page, 0); await page.getByRole('button', { name: 'Skuad' }).click(); const subs = page.locator('.subs .pcard[data-v]'), name = page.locator('.spot h3'), before = (await saved(page)).career.lineup
  await subs.nth(0).click(); const a = await name.textContent(); await subs.nth(1).click(); expect(await name.textContent()).not.toBe(a); await expect(page.getByRole('button', { name: /^Lepas/ })).toBeDisabled(); expect((await saved(page)).career.lineup).toEqual(before)
  await page.locator('.pcard.me').click(); await expect(page.locator('#toast')).toContainText('Avatar harus tetap'); expect((await saved(page)).career.lineup).toEqual(before)
  await page.locator('.nine .pcard').nth(0).click(); await page.locator('.nine .pcard').nth(1).click(); const now = (await saved(page)).career.lineup; expect(now.slice(0, 2)).toEqual([before[1], before[0]])
  await page.evaluate(() => { const l = window.__liga; l.persist({ started: true }); l.show('title') }); await page.getByRole('button', { name: 'Klasemen' }).click(); await page.getByRole('button', { name: 'Main', exact: true }).click(); await page.waitForFunction(() => window.__liga.save.active?.kind === 'karier')
  await page.reload(); await page.waitForFunction(() => window.__liga); await page.evaluate(() => window.__liga.show('squad')); await page.locator('.nine .pcard').nth(0).click(); await page.locator('.nine .pcard').nth(1).click(); expect((await saved(page)).career.lineup).toEqual(now); await expect(page.locator('.tip')).toContainText('terkunci')
  await page.evaluate(() => window.__liga.show('season')); await expect(page.getByRole('button', { name: 'Lanjutkan' })).toBeVisible(); await expect(page.locator('.league tbody tr')).toHaveCount(8); await page.getByRole('tab', { name: 'Jadwal' }).click(); await expect(page.locator('.trip .fx')).toHaveCount(14)
})
