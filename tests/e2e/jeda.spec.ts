import { expect, test, type Page } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
const boot = async (page: Page): Promise<void> => { await page.goto('/'); await page.waitForFunction(() => (window as any).__liga?.arena.game.isRunning); await page.evaluate(() => (window as any).__liga.persist({ tutorialDone: true, active: null })) }
const luar = (page: Page, sel: string): Promise<unknown[]> => page.evaluate((sel) => [...document.querySelectorAll<HTMLElement>(sel)].filter((e) => { const r = e.getBoundingClientRect(); return !r.width || r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 }).map((e) => e.className || e.textContent), sel)
const tindih = (page: Page, a: string, b: string): Promise<boolean> => page.evaluate(([a, b]) => { const x = document.querySelector(a!)!.getBoundingClientRect(), y = document.querySelector(b!)!.getBoundingClientRect(); return x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom }, [a, b])

test('jeda: skor terlihat, pilihan berlaku tanpa menjalankan waktu, lalu lanjut', async ({ page }) => {
  await boot(page); await page.evaluate(() => { const a = (window as any).__liga; a.makeQuick(5, 'mks', 1, 'pesisir', 'pelabuhan'); a.simSkip() })
  await page.waitForFunction(() => (window as any).__liga.director.phase === 'WINDUP'); await page.keyboard.press('p')
  const dlg = page.getByRole('dialog'); await expect(dlg).toContainText('Laga Cepat'); await expect(dlg.locator('.halt-score')).toContainText('MKS'); await expect(dlg.getByRole('button', { name: 'Simpan dan keluar' })).toBeVisible()
  expect(await luar(page, '.halt, .halt .close, .halt-card, .halt-card .btn')).toEqual([])
  const now = (): Promise<number> => page.evaluate(() => (window as any).__liga.director.clock.now()), t = await now()
  await dlg.getByRole('group', { name: /Penonton/ }).getByRole('button', { name: 'Mati' }).click(); await expect(dlg.getByRole('group', { name: /Penonton/ }).getByRole('button', { name: 'Mati' })).toBeFocused()
  await dlg.getByRole('button', { name: /^Minimal/ }).click(); await expect(dlg.getByRole('button', { name: /^Minimal/ })).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => { const a = (window as any).__liga; return [a.save.settings.crowd, a.save.settings.assist, a.director.turn.assist] })).toEqual([0, 'lanjut', await page.evaluate(() => { const a = (window as any).__liga; return a.assist(a.director.turn.state.level) })])
  expect(await now()).toBe(t)
  await page.getByRole('button', { name: 'Kembali bermain' }).click(); await expect(page.locator('.countdown')).toBeVisible(); await expect(page.locator('#modal')).toBeEmpty({ timeout: 4000 }); await expect.poll(now).toBeGreaterThan(t)
})
test('tutorial: peragaan tiap langkah terlihat dan tidak menutupi tombol', async ({ page }) => {
  await boot(page)
  for (const [i, teks] of [[0, 'Ayun saat dua garis bertemu.'], [1, 'Biarkan lewat.']] as const) {
    await page.evaluate((i) => (window as any).__liga.startTutorial(i), i); await expect(page.locator('#hint')).toContainText(teks); await expect(page.locator('.les-art svg')).toBeVisible()
    expect(await luar(page, '.say, #tools .btn')).toEqual([]); expect(await tindih(page, '#tools', '#swing')).toBe(false); expect(await tindih(page, '.say', '#tools')).toBe(false)
  }
  await expect(page.locator('#hint .benar')).toBeVisible({ timeout: 8000 }); await page.keyboard.press('p')
  await expect(page.getByRole('dialog')).toContainText('Langkah 2 dari 3: Tahan'); await page.getByRole('button', { name: 'Keluar', exact: true }).click(); await expect(page.locator('#screen')).toHaveAttribute('data-name', 'title')
})
test('kurangi gerak menghentikan animasi peragaan dan hitung mundur', async ({ page }) => {
  await boot(page); const anim = (): Promise<string> => page.evaluate(() => getComputedStyle(document.querySelector('.les-ring')!).animationName)
  await page.evaluate(() => (window as any).__liga.startTutorial(0)); expect(await anim()).toBe('les-ring')
  await page.evaluate(() => { const a = (window as any).__liga; a.setting({ reduceMotion: true }) }); expect(await anim()).toBe('none')
})
test('ponsel tegak: ajakan memutar tidak menutupi petunjuk maupun tombol', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await boot(page); await page.evaluate(() => (window as any).__liga.startTutorial(1)); await expect(page.locator('#rotate .paper')).toBeVisible()
  for (const q of ['.say', '#tools', '#swing', '#board']) expect(await tindih(page, '#rotate .paper', q)).toBe(false)
  await expect(page.locator('#hint .benar')).toBeVisible({ timeout: 8000 }); expect(await tindih(page, '#timeline', '#hint')).toBe(false); expect(await tindih(page, '#timeline', '#swing')).toBe(false)
  await page.getByRole('button', { name: 'Tetap tegak' }).click(); await expect(page.locator('#rotate .paper')).toBeHidden()
})
