import { expect, test } from '@playwright/test'
declare const window: any
/** Memainkan laga lewat tombol dan Spasi asli tanpa mengubah skor atau state. */
async function playMatch(page: any): Promise<void> {
  await page.evaluate(() => {
    const A = window.__liga, D = A.director; let pitch = -1
    window.__bot = setInterval(() => {
      const skip = document.querySelector<HTMLElement>('[data-act="sim-skip"]'); if (skip && A.simulating) skip.click()
      const field = document.querySelector<HTMLElement>('#skip:not([hidden])'); if (field && !D.skipped) field.click()
      const r = D.runner; if (!r || D.phase !== 'FLIGHT' || D.outcome) return
      const p = D.turn.plan, no = D.turn.state.pitchNo
      if (pitch !== no && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && D.clock.now() >= r.ideal) { pitch = no; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' })) }
    }, 4)
  })
  await expect(page.locator('.final-card')).toBeVisible({ timeout: 100000 })
  await page.evaluate(() => clearInterval(window.__bot))
}
test('laga cepat sembilan inning selesai, tanding ulang jalan', async ({ page }, info) => {
  test.skip(info.project.name === 'ponsel', 'alur sama, cukup sekali'); test.setTimeout(120000)
  const errs: string[] = []; page.on('pageerror', (e: Error) => errs.push(e.message))
  await page.goto('/'); await page.getByRole('button', { name: 'Main', exact: true }).click(); await page.getByRole('button', { name: /Laga Cepat/ }).click(); await page.getByRole('button', { name: 'Mulai laga' }).click()
  await playMatch(page)
  await expect(page.locator('.stats')).toContainText('AVG'); await expect(page.locator('.final h2')).toHaveText(/(Menang|Kalah) \d+–\d+/)
  await page.getByRole('button', { name: 'Coba lagi giliran ini' }).click(); await expect(page.locator('#hud')).toBeVisible(); await page.keyboard.press('Escape'); await page.getByRole('button', { name: 'Keluar', exact: true }).click()
  await page.evaluate(() => window.__liga.show('result')); await page.getByRole('button', { name: 'Tanding ulang' }).click(); await expect(page.locator('#sim, #hud').filter({ visible: true }).first()).toBeVisible()
  expect(errs).toEqual([])
})
test('karier: laga pertama memberi hadiah sekali walau rekap dimuat ulang', async ({ page }, info) => {
  test.skip(info.project.name === 'desktop', 'dijalankan di ukuran ponsel'); test.setTimeout(120000)
  await page.goto('/'); await page.getByRole('button', { name: 'Main', exact: true }).click(); await page.getByRole('button', { name: /^Karier/ }).click(); await page.getByLabel('Nama panggilan').fill('Rara'); await page.getByRole('button', { name: 'Garuda', exact: true }).click(); await page.getByRole('button', { name: 'Mulai karier' }).click()
  await expect(page.getByRole('tab', { name: 'Karier' })).toHaveAttribute('aria-selected', 'true'); await page.getByRole('button', { name: 'Main', exact: true }).click(); await playMatch(page)
  const get = () => page.evaluate(() => { const c = JSON.parse(localStorage.getItem('liga-senja')!).career; return [c.coins, c.xp, c.points, c.fixtures.filter((f: any) => f.score).length] })
  const a = await get(); expect(a[3]).toBe(4); expect(a[0]).toBeGreaterThanOrEqual(120)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('liga-senja')!).energy.v)).toBe(16)
  await page.reload(); await page.getByRole('button', { name: 'Main', exact: true }).click(); await page.getByRole('button', { name: 'Rekap terakhir' }).click(); await expect(page.locator('.reward')).toContainText('XP')
  expect(await get()).toEqual(a); await page.getByRole('button', { name: 'Ke beranda' }).click(); await expect(page.locator('.next-bar')).toContainText('Putaran 2')
})
