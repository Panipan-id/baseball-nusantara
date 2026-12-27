import { expect, test, type Page } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
const now = (page: Page): Promise<any> => page.evaluate(() => (window as any).__liga.heard())
const boot = async (page: Page): Promise<void> => { await page.goto('/'); await page.waitForFunction(() => !!(window as any).__liga); await page.evaluate(() => (window as any).__liga.persist({ tutorialDone: true })) }

test('musik mulai setelah sentuhan pertama dan mengikuti stadion', async ({ page }) => {
  await boot(page); expect((await now(page)).state).toBe('belum')
  await page.mouse.click(4, 4); await expect.poll(async () => (await now(page)).state).toBe('running')
  expect((await now(page)).music).toBe('menu')
  await page.evaluate(() => (window as any).__liga.makeQuick(5, 'yog', 0, 'pesisir', 'candi'))
  expect(await now(page)).toMatchObject({ music: 'candi', bed: 'suasana-candi', home: false })
  await page.evaluate(() => (window as any).__liga.makeQuick(5, 'yog', 1, 'pesisir', 'gelora'))
  expect(await now(page)).toMatchObject({ music: 'gelora', bed: 'suasana-gelora', home: true })
  await page.evaluate(() => (window as any).__liga.simSkip())
  await page.waitForFunction(() => (window as any).__liga.director.phase === 'WINDUP'); expect((await now(page)).focus).toBe(true)
})
test('inning ke-9 yang ketat memakai lagu tegang, dan kembali ke menu setelah keluar', async ({ page }) => {
  await boot(page); await page.mouse.click(4, 4); const calm = (await now(page)).crowd
  await page.evaluate(() => (window as any).__liga.show('play')); await page.getByRole('button', { name: 'Adegan 3–4' }).click()
  const t = await now(page); expect(t.music).toBe('tegang'); expect(t.crowd).toBeGreaterThan(0.8); expect(t.crowd).toBeGreaterThan(calm)
  await page.keyboard.press('Escape'); await expect.poll(async () => (await now(page)).state).toBe('suspended')
  // Klik di jendela jeda tidak boleh membunyikan musik lagi.
  await page.getByRole('group', { name: 'Musik' }).getByRole('button', { name: 'Keras' }).click(); await page.waitForTimeout(150); expect((await now(page)).state).toBe('suspended')
  await page.getByRole('button', { name: 'Keluar', exact: true }).click(); await expect.poll(async () => (await now(page)).state).toBe('running'); expect((await now(page)).music).toBe('menu')
})
test('volume musik dan penonton terpisah, tersimpan, dan mati total saat suara dimatikan', async ({ page }) => {
  await boot(page); await page.evaluate(() => (window as any).__liga.show('settings'))
  const music = page.getByRole('group', { name: 'Musik' }), crowd = page.getByRole('group', { name: /Penonton/ })
  await music.getByRole('button', { name: 'Mati' }).click(); let n = await now(page); expect(n.music).toBeNull(); expect(n.bed).not.toBeNull()
  await crowd.getByRole('button', { name: 'Mati' }).click(); expect((await now(page)).bed).toBeNull()
  await expect(crowd.getByRole('button', { name: 'Mati' })).toBeFocused()
  await page.reload(); await page.waitForFunction(() => !!(window as any).__liga); expect(await page.evaluate(() => { const s = (window as any).__liga.save.settings; return [s.music, s.crowd] })).toEqual([0, 0])
  await page.evaluate(() => (window as any).__liga.show('settings')); await music.getByRole('button', { name: 'Keras' }).click(); expect((await now(page)).music).toBe('menu')
  await page.getByRole('switch', { name: /^Suara/ }).click(); n = await now(page); expect(n.music).toBeNull(); expect(n.bed).toBeNull()
})
test('rekaman lagu dan suasana menyambung mulus dan tidak pecah', async ({ page }, info) => {
  test.skip(info.project.name === 'ponsel', 'hasil rekaman tidak bergantung ukuran layar'); test.setTimeout(60000)
  await boot(page)
  const r = await page.evaluate(async () => {
    const M = await import(/* @vite-ignore */ '/src/game/soundtrack.ts' as string), out: Record<string, number[]> = {}
    for (const [ids, f] of [[Object.keys(M.TRACKS), M.renderTrack], [M.PLACES, M.renderBed]] as const) for (const id of ids as string[]) {
      const d: Float32Array = (await f(id)).getChannelData(0); let e = 0, pk = 0, step = 0
      for (let i = 0; i < d.length; i++) { e += d[i]! ** 2; pk = Math.max(pk, Math.abs(d[i]!)); if (i) step = Math.max(step, Math.abs(d[i]! - d[i - 1]!)) }
      out[`${f === M.renderBed ? 'suasana ' : ''}${id}`] = [10 * Math.log10(e / d.length), pk, Math.abs(d[0]! - d[d.length - 1]!) / step]
    }
    return out
  })
  expect(Object.keys(r)).toHaveLength(14)
  for (const [n, [db, pk, seam]] of Object.entries(r)) { expect(db, n).toBeGreaterThan(-34); expect(db, n).toBeLessThan(-26); expect(pk, n).toBeLessThan(0.8); expect(seam, n).toBeLessThan(1) }
})
