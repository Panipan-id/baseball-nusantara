import { expect, test, type Page } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
const boot = async (page: Page): Promise<void> => { await page.goto('/'); await page.waitForFunction(() => !!(window as any).__liga); await page.evaluate(() => { const a = (window as any).__liga; a.persist({ tutorialDone: true, active: null, beaten: ['slo', 'mdn'] }); a.act('quick', {}) }) }
const luar = (page: Page, sel: string): Promise<number> => page.evaluate((q) => [...document.querySelectorAll(q)].filter((e) => { const r = e.getBoundingClientRect(); return r.width < 40 || r.height < 28 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight + 1 }).length, sel)

test('semua pilihan muat tanpa menggulir', async ({ page }) => {
  await boot(page); await expect(page.locator('.cities button')).toHaveCount(30); await expect(page.locator('.cities .tick')).toHaveCount(2); await expect(page.locator('.pick-city')).toContainText('2 dari 29 sudah dikalahkan')
  expect(await luar(page, '.quick-page button')).toBe(0)
  await page.getByRole('tab', { name: 'Stadion' }).click(); await expect(page.getByRole('tab', { name: 'Stadion' })).toBeFocused(); await expect(page.locator('.stadiums button')).toHaveCount(7); expect(await luar(page, '.quick-page button')).toBe(0)
})
test('kartu laga mengikuti pilihan dan laga memakai semuanya', async ({ page }) => {
  await boot(page); const card = page.locator('.next-card'); await expect(card).toContainText('Acak'); await expect(card).toContainText('Gelora Nusantara')
  await page.getByRole('button', { name: 'Bandung Maung' }).click(); await expect(page.getByRole('button', { name: 'Bandung Maung' })).toBeFocused(); await expect(card.getByAltText('Laga rival')).toBeVisible()
  await page.getByRole('button', { name: 'Tamu, memukul di atas' }).click(); await expect(card).toContainText('Lapangan Festival Senja'); await expect(card.locator('figcaption').first()).toContainText('Jakarta')
  await page.getByRole('button', { name: 'Liga Nasional' }).click(); await expect(page.locator('.setup')).toContainText('tanpa warna bantuan')
  await page.getByRole('button', { name: 'Solo Ksatria, sudah dikalahkan' }).click(); await expect(card.getByAltText('Laga rival')).toHaveCount(0)
  await page.getByRole('tab', { name: 'Stadion' }).click(); await page.getByRole('button', { name: 'Stadion Pelabuhan' }).click()
  await page.getByRole('button', { name: 'Mulai laga' }).click(); await page.waitForFunction(() => !!(window as any).__liga.save.active)
  const s = await page.evaluate(() => { const m = (window as any).__liga.save.active.state; return [m.teams[1].clubId, m.userSide, m.level, m.stadium] }); expect(s).toEqual(['slo', 0, 'nasional', 'pelabuhan'])
})
test('lawan acak saat tandang tidak menebak stadion, dan lawannya bukan klub sendiri', async ({ page }) => {
  await boot(page); await page.getByRole('button', { name: 'Tamu, memukul di atas' }).click(); await expect(page.locator('.next-card footer')).toContainText('Kandang lawan')
  await page.getByRole('button', { name: 'Mulai laga' }).click(); await page.waitForFunction(() => !!(window as any).__liga.save.active); expect(await page.evaluate(() => (window as any).__liga.save.active.state.teams[1].clubId)).not.toBe('jkt')
})
test('ponsel tegak: Mulai laga langsung terlihat dan tidak ada yang melebar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await boot(page); await expect(page.getByRole('button', { name: 'Mulai laga' })).toBeInViewport({ ratio: 1 }); await expect(page.getByRole('button', { name: 'Tutup Laga Cepat' })).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => { const e = document.querySelector('.quick-page')!; return e.scrollWidth - e.clientWidth })).toBeLessThanOrEqual(1)
  await page.getByRole('button', { name: 'Denpasar Elang' }).click(); await expect(page.locator('.next-card')).toContainText('Denpasar')
})
