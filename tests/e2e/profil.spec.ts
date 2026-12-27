import { expect, test, type Page } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
const boot = async (page: Page, patch: object = {}): Promise<void> => { await page.goto('/'); await page.waitForFunction(() => !!(window as any).__liga); await page.evaluate((x) => { const a = (window as any).__liga; a.persist({ tutorialDone: true, ...x }); a.show('title') }, patch) }
/** Semua tombol utama terlihat penuh dan tidak ada tulisan yang keluar dari tombolnya. */
const rapi = async (page: Page, sel: string): Promise<void> => {
  expect(await page.evaluate((sel) => [...document.querySelectorAll<HTMLElement>(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 }).map((e) => e.className || e.textContent), sel)).toEqual([])
  expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.market button, .market .pcard b')].filter((e) => e.scrollWidth > e.clientWidth + 2).map((e) => e.textContent))).toEqual([])
}
test('profil: kartu mengikuti pilihan, lalu tersimpan setelah dimuat ulang', async ({ page }) => {
  await boot(page); await page.evaluate(() => (window as any).__liga.act('profile', {}))
  await rapi(page, '.close, .fitting, .me-go .btn, .stall')
  await page.getByLabel('Nama panggilan').fill('Rara'); await expect(page.locator('#me-name')).toHaveText('Rara')
  await page.getByRole('button', { name: 'Komodo', exact: true }).click(); await expect(page.locator('.me-ult')).toContainText('Sergapan Komodo'); await expect(page.locator('.me-art .front')).toHaveAttribute('src', /komodo/)
  await page.getByRole('button', { name: 'Kidal' }).click(); await page.getByRole('button', { name: /Papua Cenderawasih/ }).click()
  await expect(page.getByLabel('Nama panggilan')).toHaveValue('Rara'); await expect(page.locator('.me-art')).toHaveAttribute('style', /nasional-siang/); await rapi(page, '.me-go .btn')
  await page.getByRole('button', { name: 'Biru' }).click(); await page.getByRole('button', { name: 'Simpan profil' }).click()
  await page.reload(); await page.waitForFunction(() => !!(window as any).__liga)
  expect(await page.evaluate(() => (window as any).__liga.save.career.profile)).toMatchObject({ name: 'Rara', hand: 'L', hero: 'komodo', clubId: 'pap', color: '#1f6fa8' })
})
test('profil: klub terkunci setelah musim dimulai, dan menutup tidak menyimpan', async ({ page }) => {
  await boot(page, { started: true }); await page.evaluate(() => (window as any).__liga.act('profile', {}))
  await expect(page.locator('.shut legend')).toContainText('Tetap selama karier berjalan'); await page.locator('[data-act=p-club][data-v=bali]').click({ force: true })
  await expect(page.locator('[data-act=p-club][data-v=bali]')).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: 'Maung', exact: true }).click(); await page.getByRole('button', { name: 'Tutup profil' }).click()
  expect(await page.evaluate(() => (window as any).__liga.save.career.profile.hero)).toBe('timnas')
})
test('pengaturan: tiap pilihan langsung berlaku dan muat di layar', async ({ page }) => {
  await boot(page); await page.getByRole('button', { name: 'Atur', exact: true }).click(); await rapi(page, '.close, .fitting, .stall, .assist button, .set-row')
  await page.getByRole('button', { name: /^Minimal/ }).click(); await page.getByRole('switch', { name: /Kurangi gerak/ }).click(); await page.getByRole('switch', { name: /Ayun di kiri/ }).click()
  await expect(page.getByRole('switch', { name: /Ayun di kiri/ })).toHaveAttribute('aria-checked', 'true'); await expect(page.getByRole('switch', { name: /Ayun di kiri/ })).toBeFocused()
  expect(await page.evaluate(() => (window as any).__liga.save.settings)).toMatchObject({ assist: 'lanjut', reduceMotion: true, leftButton: true })
  await page.getByRole('button', { name: 'Ubah profil' }).click(); await expect(page.getByRole('heading', { name: 'Profil' })).toBeVisible()
})
