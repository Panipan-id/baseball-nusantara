import { expect, test, type Page } from '@playwright/test'

type G = any
declare const window: G
const boot = async (page: Page, save?: object): Promise<string[]> => {
  const errs: string[] = []
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()) })
  if (save) await page.addInitScript((s) => { if (!localStorage.getItem('liga-senja')) localStorage.setItem('liga-senja', JSON.stringify(s)) }, save)
  await page.goto('/'); await page.waitForFunction(() => window.__liga?.arena.game.isRunning)
  return errs
}
const done = { v: 1, profile: { name: 'Uji', hand: 'R', hero: 'timnas', color: '#c8202c', clubId: 'jkt' }, tutorialDone: true }
/** Kirim event DOM asli tepat pada waktu ideal + delta. */
const swing = (page: Page, delta = 0, how: 'spasi' | 'klik' | 'tombol' = 'spasi', pitchNo?: number): Promise<number> => page.evaluate(([d, how, no]: G) => new Promise<number>((res) => {
  const D = window.__liga.director, step = (): void => {
    const r = D.runner
    if (!r || D.phase !== 'FLIGHT' || D.outcome || (no != null && D.turn.state.pitchNo !== no) || D.clock.now() < r.ideal + d) { setTimeout(step, 0); return }
    const at = D.clock.now() - r.ideal
    if (how === 'spasi') { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' })) }
    else (how === 'klik' ? document.querySelector('#arena')! : document.querySelector('#swing')!).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, isPrimary: true, button: 0, pointerType: how === 'klik' ? 'mouse' : 'touch' }))
    res(at)
  }
  step()
}), [delta, how, pitchNo] as G)
const outcome = (page: Page): Promise<G> => page.waitForFunction(() => { const o = window.__liga.director.outcome; return o && { grade: o.verdict.grade, delta: o.verdict.delta, kind: o.kind, play: o.play?.kind } }).then((h) => h.jsonValue())

test('adegan pembuka: tahan slider, double, skor 4–4', async ({ page }) => {
  const errs = await boot(page, done)
  await page.getByRole('button', { name: 'Main', exact: true }).click(); await page.getByRole('button', { name: 'Adegan 3–4' }).click()
  await expect(page.locator('.intro-card')).toContainText('Tertinggal 3–4')
  await page.waitForFunction(() => document.querySelector('#result')?.textContent?.includes('Ball'), null, { timeout: 8000, polling: 'raf' })
  await expect(page.locator('.lamps.b .on')).toHaveCount(2)
  await swing(page, 0, 'spasi', 1)
  expect(await outcome(page)).toMatchObject({ grade: 'PERFECT', play: 'DOUBLE' })
  await expect(page.locator('#result')).toContainText('Double', { timeout: 8000 })
  await expect(page.locator('#board [data-score="1"]')).toHaveText('4')
  await expect(page.getByRole('dialog')).toContainText('4–4')
  await expect(page.getByRole('dialog')).toContainText('Pelari di base kedua')
  expect(errs).toEqual([])
})
test('adegan pembuka: mengejar slider kalah 3–4', async ({ page }) => {
  await boot(page, done); await page.getByRole('button', { name: 'Main', exact: true }).click(); await page.getByRole('button', { name: 'Adegan 3–4' }).click()
  await swing(page, 0, 'spasi', 0)
  await expect(page.getByRole('dialog')).toContainText('kekalahan', { timeout: 8000 })
})
test('spasi, klik, dan tombol Ayun dinilai sama; menahan spasi hanya satu ayunan', async ({ page }, info) => {
  await boot(page, done); await page.getByRole('button', { name: 'Main', exact: true }).click(); await page.getByRole('button', { name: /^Latihan/ }).click()
  await page.evaluate(() => { window.__liga.cfg = { type: 'fastball', loc: '4', speed: 1, seed: 1 }; window.__liga.drillNo = 0; window.__liga.nextDrill(true) })
  for (const how of info.project.name === 'ponsel' ? (['spasi', 'tombol'] as const) : (['spasi', 'klik', 'tombol'] as const)) {
    const at = await swing(page, 0, how), o = await outcome(page)
    expect(Math.abs(o.delta - at)).toBeLessThan(4)
    await page.evaluate(() => window.__liga.nextDrill(true))
  }
  // Tahan Spasi melewati satu pitch: pitch berikutnya tidak boleh terayun.
  await page.waitForFunction(() => window.__liga.director.phase === 'FLIGHT'); await page.keyboard.down('Space')
  await outcome(page); await page.evaluate(() => window.__liga.nextDrill(true)); await page.keyboard.down('Space')
  await page.waitForFunction(() => window.__liga.director.phase === 'FLIGHT'); await page.keyboard.down('Space')
  expect((await outcome(page)).grade).toBe('CALLED_STRIKE'); await page.keyboard.up('Space')
})
test('ulangi bola memakai lemparan yang sama', async ({ page }) => {
  await boot(page, done); await page.getByRole('button', { name: 'Main', exact: true }).click(); await page.getByRole('button', { name: /^Latihan/ }).click()
  const plan = (): Promise<string> => page.evaluate(() => JSON.stringify(window.__liga.director.turn.plan))
  const a = await plan(); await outcome(page)
  await page.getByRole('button', { name: 'Ulangi bola' }).click(); expect(await plan()).toBe(a)
})
test('tutorial: tahan bola luar menaikkan B, lalu lima bola diringkas', async ({ page }) => {
  await boot(page, done); await page.evaluate(() => window.__liga.startTutorial(1))
  await expect(page.locator('.lamps.b .on')).toHaveCount(1, { timeout: 8000 })
  await page.evaluate(() => window.__liga.startTutorial(2))
  await expect(page.getByRole('dialog')).toContainText('Belum ada ayunan di zona', { timeout: 30000 })
})
test('pause membekukan waktu dan reload mengulang pitch yang sama', async ({ page }) => {
  await boot(page, done); await page.evaluate(() => window.__liga.makeQuick(4, 'bdg', 1, 'pesisir')); await page.getByRole('button', { name: 'Ke giliran saya' }).click()
  await page.waitForFunction(() => window.__liga.director.phase === 'WINDUP'); await page.getByRole('button', { name: 'Jeda' }).click()
  const now = (): Promise<number> => page.evaluate(() => window.__liga.director.clock.now()); const t = await now(); await page.waitForTimeout(300); expect(await now()).toBe(t)
  await page.getByRole('switch', { name: /^Suara/ }).click(); await expect(page.getByRole('switch', { name: /^Suara/ })).toHaveAttribute('aria-checked', 'false')
  const plan = await page.evaluate(() => JSON.stringify([window.__liga.director.turn.plan, window.__liga.director.turn.state.pitchNo]))
  await page.reload(); await page.waitForFunction(() => window.__liga); await page.getByRole('button', { name: /Lanjutkan laga/ }).click()
  await page.waitForFunction(() => window.__liga.director.turn)
  expect(await page.evaluate(() => JSON.stringify([window.__liga.director.turn.plan, window.__liga.director.turn.state.pitchNo]))).toBe(plan)
  await page.evaluate(() => window.dispatchEvent(new Event('blur'))); await expect(page.getByRole('dialog')).toContainText('Jeda')
  await page.getByRole('button', { name: 'Lanjutkan' }).click(); await expect(page.locator('.countdown')).toBeVisible(); await expect(page.locator('#modal')).toBeEmpty({ timeout: 4000 })
  expect(await page.evaluate(() => window.__liga.director.clock.paused)).toBe(false)
})
test('tata letak: tombol Ayun cukup besar dan tidak menutupi zona, isi tidak keluar layar', async ({ page }) => {
  await boot(page, done); await page.getByRole('button', { name: 'Main', exact: true }).click(); await page.getByRole('button', { name: /^Latihan/ }).click()
  const b = (await page.locator('#swing').boundingBox())!, c = (await page.locator('#arena canvas').boundingBox())!, v = page.viewportSize()!
  expect(b.width).toBeGreaterThanOrEqual(72); expect(b.x + b.width).toBeLessThanOrEqual(v.width); expect(b.y + b.height).toBeLessThanOrEqual(v.height)
  const u = c.height / 720; expect(b.x).toBeGreaterThan(c.x + c.width / 2 + 160 * u)
  const tools = (await page.locator('#tools').boundingBox())!; expect(tools.y + tools.height).toBeLessThan(b.y); expect(tools.x).toBeGreaterThan(c.x + c.width / 2 + 160 * u)
})
