import { expect, test } from '@playwright/test'
declare const window: any
const mulai = async (page: any) => { await page.goto('/'); await page.waitForFunction(() => window.__liga); await page.evaluate(() => { const a = window.__liga; a.persist({ tutorialDone: true, active: null }); a.makeQuick(77, 'bdg', 1, 'pesisir', 'nasional-siang') }) }
const kotak = (page: any, q: string) => page.locator(q).first().boundingBox()
test('pembuka VS tampil lalu hilang, simulasi memuat dua lineup dan muat di layar', async ({ page }) => {
  await mulai(page); await expect(page.locator('#vs')).toContainText('Bandung Maung'); await expect(page.locator('#vs')).toBeEmpty({ timeout: 4000 })
  await expect(page.locator('.order li')).toHaveCount(18); await expect(page.locator('.order .now')).toHaveCount(1)
  const v = page.viewportSize()!, b = (await kotak(page, '.sim-card'))!; expect(b.y).toBeGreaterThanOrEqual(0); expect(b.y + b.height).toBeLessThanOrEqual(v.height)
  const l = await page.evaluate(() => [...document.querySelectorAll('.order ol')].every((o) => o.scrollHeight - o.clientHeight <= 1 && o.getBoundingClientRect().bottom <= o.parentElement!.getBoundingClientRect().bottom + 1)); expect(l).toBe(true)
})
test('melewati simulasi menutup VS; papan skor dan bilah pemukul tidak menutupi zona', async ({ page }) => {
  await mulai(page); await page.getByRole('button', { name: 'Ke giliran saya' }).click(); await expect(page.locator('#vs')).toBeEmpty(); await expect(page.locator('#who')).toContainText('Senja')
  // Zona strike pada kanvas logis: x 538–742, y 365–595.
  const z = await page.evaluate(() => { const r = document.querySelector('#overlay')!.getBoundingClientRect(), u = r.height / 720, x = r.left + r.width / 2; return { l: x - 102 * u, r: x + 102 * u, t: r.top + 365 * u, b: r.top + 595 * u } })
  for (const q of ['#board', '#who', '#swing', '#pause']) { const b = (await kotak(page, q))!; expect(b.x + b.width <= z.l || b.x >= z.r || b.y + b.height <= z.t || b.y >= z.b, q).toBe(true) }
})
test('tombol Ayun di kiri: bilah pemukul tidak bertumpuk dengan tombol', async ({ page }) => {
  await mulai(page); await page.evaluate(() => { const a = window.__liga; a.persist({ settings: { ...a.save.settings, leftButton: true } }); a.show('title'); a.persist({ active: null }); a.makeQuick(9, 'bali', 0, 'pesisir', 'candi') })
  await page.getByRole('button', { name: 'Ke giliran saya' }).click(); await expect(page.locator('#swing')).toHaveClass(/left/); await expect(page.locator('#who')).toContainText('Senja')
  const w = (await kotak(page, '#who'))!
  for (const q of ['#pause', '#swing', '#board']) { const b = (await kotak(page, q))!; expect(b.x + b.width <= w.x || b.x >= w.x + w.width || b.y + b.height <= w.y || b.y >= w.y + w.height, q).toBe(true) }
})
for (const lewati of [false, true]) test(`double: kata kontak lebih dulu, layar penuh sesudah tayangan${lewati ? ' yang dilewati' : ''}`, async ({ page }) => {
  await page.goto('/'); await page.waitForFunction(() => window.__liga?.arena.game.isRunning); await page.evaluate(() => window.__liga.persist({ tutorialDone: true }))
  await page.getByRole('button', { name: 'Main', exact: true }).click(); await page.getByRole('button', { name: 'Adegan 3–4' }).click()
  // Fixture seri 3–4: lemparan kedua yang dipukul tepat selalu menjadi double lewat mesin biasa.
  const urutan = await page.evaluate((skip) => new Promise<string[]>((res) => {
    const D = window.__liga.director, seen: string[] = [], t0 = Date.now(), add = (x: string) => { if (!seen.includes(x)) seen.push(x) }
    let ayun = false
    const step = () => {
      if (!ayun && D.runner && D.phase === 'FLIGHT' && !D.outcome && D.turn.state.pitchNo === 1 && D.clock.now() >= D.runner.ideal) { ayun = true; for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { code: 'Space', bubbles: true, cancelable: true })) }
      if (document.querySelector('#word')!.textContent) add('kata'); if (D.phase === 'FIELD') { add('lapangan'); if (skip) document.querySelector<HTMLElement>('#skip')!.click() }
      if (document.querySelector('#art.cut')) add('layar')
      if (seen.includes('layar') || Date.now() - t0 > 20000) res(seen); else setTimeout(step, 0)
    }
    step()
  }), lewati)
  expect(urutan).toEqual(['kata', 'lapangan', 'layar']); await expect(page.locator('#result')).toContainText('Double')
  await expect(page.getByRole('dialog')).toContainText('4–4'); await expect(page.locator('#art')).not.toHaveClass(/cut/)
})
for (const menang of [true, false]) test(`hasil akhir ${menang ? 'menang' : 'kalah'}: skor cocok, semua bagian terbaca tanpa bertumpuk`, async ({ page }) => {
  const errs: string[] = []; page.on('pageerror', (e) => errs.push(e.message))
  await page.goto('/'); await page.waitForFunction(() => window.__liga)
  const skor = await page.evaluate(async (want) => {
    const A = window.__liga, M = await import('/src/core/match.ts' as string)
    for (let i = 1; i < 80; i++) {
      A.persist({ tutorialDone: true, active: null }); A.makeQuick(i, 'bdg', i % 2, 'pesisir', 'gelora')
      const s = structuredClone(A.state); M.simMatch(s); while (!s.over) M.simPlateAppearance(s)
      if ((s.winner === s.userSide) !== want) continue
      const c = A.save.career
      A.persist({ active: null, recap: { kind: 'karier', state: s }, replay: { state: s, result: 'Fly Out', decisions: [] }, career: { ...c, lastReward: { matchId: s.id, won: want, xp: 60, coins: 90, points: 1, mission: 'Tahan tiga bola luar', score: [0, 0] } } })
      A.show('result'); return `${M.score(s, s.userSide)}–${M.score(s, s.userSide ? 0 : 1)}`
    }
    return ''
  }, menang)
  await expect(page.locator('.final h2')).toHaveText(`${menang ? 'Menang' : 'Kalah'} ${skor}`); await expect(page.locator('.mvp')).toContainText('Pemain terbaik'); await expect(page.locator('.reward')).toContainText('+60 XP')
  const v = (await kotak(page, '.verdict p'))!, k = (await kotak(page, '.final-card'))!; expect(v.y + v.height).toBeLessThanOrEqual(k.y)
  const lebar = await page.evaluate(() => { const e = document.querySelector('#screen')!; return e.scrollWidth - e.clientWidth }); expect(lebar).toBeLessThanOrEqual(0)
  // Posisi tegak: isi lebih panjang dari layar dan harus bisa digulir sampai tombol terakhir.
  const asal = page.viewportSize()!; await page.setViewportSize({ width: 390, height: 844 })
  const bawah = await page.evaluate(() => { const e = document.querySelector('#screen')!; e.scrollTop = 1e5; const r = document.querySelector('.final-end footer')!.getBoundingClientRect(); return { b: r.bottom, h: innerHeight, isi: document.querySelector('.final-card')!.getBoundingClientRect().bottom } })
  expect(bawah.b).toBeLessThanOrEqual(bawah.h); expect(bawah.isi).toBeLessThanOrEqual(bawah.h); await page.setViewportSize(asal)
  const b = page.getByRole('button', { name: 'Ke beranda' }); await b.scrollIntoViewIfNeeded(); await b.click(); await expect(page.locator('.final')).toHaveCount(0); expect(errs).toEqual([])
})
