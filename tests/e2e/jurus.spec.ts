import { expect, test, type Page } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
const start = async (page: Page, charge: number): Promise<void> => {
  await page.goto('/')
  await page.waitForFunction(() => !!(window as any).__liga)
  await page.evaluate((charge) => { const a = (window as any).__liga; a.persist({ tutorialDone: true }); a.makeQuick(5, 'bali', 1, 'pesisir', ''); a.simSkip(); (window as any).__charge = charge }, charge)
  await page.waitForFunction(() => (window as any).__liga.director.phase === 'INTRO')
  await page.evaluate((c) => { const a = (window as any).__liga; a.state.power.charge = c; a.powerHud() }, charge)
}
const power = (page: Page): Promise<any> => page.evaluate(() => ({ ...(window as any).__liga.state.power }))
const wait = (page: Page, phase: string): Promise<unknown> => page.waitForFunction((p) => (window as any).__liga.director.phase === p, phase)

test('jurus dipasang dengan E, memakai lemparan yang sama, dan tersimpan', async ({ page }) => {
  await start(page, 100)
  const plan = await page.evaluate(() => JSON.stringify((window as any).__liga.director.turn.plan))
  await page.keyboard.press('e')
  expect(await power(page)).toMatchObject({ charge: 0, armed: 'ult-kuat' })
  await expect(page.locator('.ulti-band')).toBeVisible()
  expect(await page.evaluate(() => JSON.stringify((window as any).__liga.director.turn.plan))).toBe(plan)
  expect(await page.evaluate(() => (window as any).__liga.save.active.state.power.armed)).toBe('ult-kuat')
  await page.reload()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('liga-senja')!).active.state.power)).toMatchObject({ charge: 0, armed: 'ult-kuat' })
})
test('bantuan ditolak setelah bola dilepas, dan tombolnya tidak ikut mengayun', async ({ page }) => {
  await start(page, 60)
  await page.locator('[data-v=tenaga]').click()
  expect(await power(page)).toMatchObject({ charge: 25, armed: 'tenaga' })
  await expect(page.locator('[data-v=tenaga]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.ult')).toBeDisabled()
  await wait(page, 'FLIGHT')
  await page.keyboard.press('1')
  expect((await power(page)).armed).toBe('tenaga')
  expect(await page.evaluate(() => (window as any).__liga.director.runner.swingAt)).toBeNull()
})
test('derbi dan tutorial tidak menampilkan jurus, latihan selalu penuh', async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(() => !!(window as any).__liga)
  await page.evaluate(() => (window as any).__liga.startDerby(3)); await expect(page.locator('#power')).toBeHidden()
  await page.evaluate(() => (window as any).__liga.startTutorial()); await expect(page.locator('#power')).toBeHidden()
  await page.evaluate(() => (window as any).__liga.startPractice()); await expect(page.locator('.ult')).toBeEnabled()
  await page.evaluate(() => (window as any).__liga.show('title')); await expect(page.locator('#power')).toBeHidden()
})
test('jurus pitcher lawan diumumkan sebelum bola dilepas dan sama setelah reload', async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(() => !!(window as any).__liga)
  await page.evaluate(() => { const a = (window as any).__liga; a.persist({ tutorialDone: true }); a.makeQuick(5, 'bali', 1, 'pesisir', ''); a.state.rival.pitch = 100; a.simSkip() })
  await expect(page.locator('#art.lawan')).toContainText('Bola Gaib')
  expect(await page.evaluate(() => { const d = (window as any).__liga.director; return d.clock.now() < d.runner.releaseAt })).toBe(true)
  await expect(page.locator('.threat.full')).toHaveCount(1)
  const plan = await page.evaluate(() => JSON.stringify((window as any).__liga.director.turn.plan))
  await page.reload()
  await page.waitForFunction(() => !!(window as any).__liga)
  await page.evaluate(() => (window as any).__liga.playActive()); await wait(page, 'INTRO')
  expect(await page.evaluate(() => JSON.stringify((window as any).__liga.director.turn.plan))).toBe(plan)
  await wait(page, 'FLIGHT'); await expect(page.locator('#art.lawan')).toHaveCount(0)
  await page.waitForFunction(() => (window as any).__liga.state.rival.pitch < 100)
})
test('suara jurus terdengar, tidak pecah saat bertumpuk, dan tidak menenggelamkan bunyi bat', async ({ page }) => {
  await page.goto('/')
  const r = await page.evaluate(async () => {
    const A = await import(/* @vite-ignore */ '/src/game/audio.ts' as string), out: Record<string, { pk: number; db: number }> = {}
    const names = ['good', 'perfect', 'mitt', 'step', 'siap', 'balas', 'bintang', ...['fokus', 'tenaga', 'lari', 'ult-kuat', 'ult-jeli', 'ult-kilat'].map((x) => `pasang-${x}`), ...['kuat', 'jeli', 'kilat'].map((x) => `pukul-${x}`), ...['api', 'gaib', 'liuk'].flatMap((x) => [`lawan-${x}`, `lempar-${x}`]), ['perfect', 'pukul-kuat', 'balas'], ['perfect', 'pukul-jeli', 'balas'], ['perfect', 'pukul-kilat', 'balas']]
    for (const n of names) { const d: Float32Array = await A.renderSound(n); let pk = 0, best = 0; for (const v of d) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i + 4410 < d.length; i += 1470) { let e = 0; for (let j = 0; j < 4410; j++) e += d[i + j]! ** 2; best = Math.max(best, e / 4410) } out[String(n)] = { pk, db: 10 * Math.log10(best) } }
    return out
  })
  for (const [n, v] of Object.entries(r)) { expect(v.db, n).toBeGreaterThan(-40); expect(v.pk, n).toBeLessThan(1); if (!n.includes(',')) expect(v.db, n).toBeLessThan(r.perfect!.db + 5) }
  console.log(Object.entries(r).map(([k, v]) => `${k} ${v.db.toFixed(0)}/${v.pk.toFixed(2)}`).join('  '))
})
