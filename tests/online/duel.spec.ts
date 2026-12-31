import { mkdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
const SIZES = [[1366, 768], [1180, 820], [1024, 768], [844, 390], [667, 375], [390, 844], [360, 640], [320, 568]] as const
let n = 0
/** Satu pemain dengan akun dan penyimpanan sendiri. */
const enter = async (browser: Browser, name: string, o: { url?: string; login?: boolean; ctx?: BrowserContext } = {}): Promise<Page> => {
  const ctx = o.ctx ?? await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['clipboard-read', 'clipboard-write'] }), page = await ctx.newPage(), errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message)); (page as any).errors = errors
  await page.goto(o.url ?? '/'); await page.waitForFunction(() => (window as any).__liga?.authReady && (window as any).__liga.arena.game.isRunning)
  await page.evaluate((x) => { const a = (window as any).__liga; if (!a.save.tutorialDone) a.persist({ tutorialDone: true, profile: { ...a.save.profile, name: x }, career: { ...a.save.career, profile: { ...a.save.career.profile, name: x } } }) }, name)
  if (o.login !== false) { await page.evaluate((id) => (window as any).__liga.net.signInTest(id), `${name}-${process.pid}-${Date.now()}-${n++}`); await page.waitForFunction(() => (window as any).__liga.user && (window as any).__liga.cloud.status === 'tersimpan') }
  return page
}
/** Percepat jam lalu mainkan sendiri: `hit` mengayun tepat waktu, selain itu bola dibiarkan. */
const play = (page: Page, hit: boolean, stop = 10): Promise<void> => page.evaluate(([hit, stop]) => { const a = (window as any).__liga, c = a.director.clock; c.base = c.now(); c.source = () => performance.now() * 5; c.since = c.source(); setInterval(() => { const r = a.director.runner; if (hit && r && !a.director.outcome && r.swingAt == null && a.derby.marks.length < (stop as number) && c.now() > r.releaseAt) r.press(r.releaseAt + r.plan.flightMs - 80); if (a.director.phase === 'FIELD') a.director.skip() }, 8) }, [hit, stop] as const)
const lobby = async (page: Page): Promise<void> => { await page.evaluate(() => (window as any).__liga.act('duel', {})); await expect(page.locator('#screen')).toHaveAttribute('data-name', 'duel') }
const faults = (page: Page, root: string, q: string): Promise<string[]> => page.evaluate(([root, q]) => {
  const out: string[] = [], r = document.querySelector<HTMLElement>(root!)!, seen = [...r.querySelectorAll<HTMLElement>(q!)].filter((e) => e.getBoundingClientRect().width > 2)
  if (r.scrollWidth > r.clientWidth + 1) out.push('melebar')
  for (const e of seen) { const b = e.getBoundingClientRect(), p = e.parentElement!.getBoundingClientRect(); if (b.left < -1 || b.right > innerWidth + 1 || b.left < p.left - 1 || b.right > p.right + 1) out.push(`keluar ${e.className || e.tagName} ${e.textContent!.slice(0, 20)}`); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push(`terpotong ${e.textContent!.slice(0, 24)}`) }
  return out
}, [root, q] as const)
const fits = async (page: Page, root: string, q: string, see: string): Promise<void> => { for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); expect(await faults(page, root, q), `${width}x${height}`).toEqual([]); for (const e of await page.locator(see).all()) await expect(e, `${width}x${height}`).toBeInViewport({ ratio: 0.98 }) } await page.setViewportSize({ width: 1366, height: 768 }) }

test('duel dengan kode: bola sama, skor lawan langsung, hasil sepakat, tanding ulang', async ({ browser }) => {
  const a = await enter(browser, 'Rara'), b = await enter(browser, 'Bima')
  await lobby(a); await fits(a, '.pvp', '.btn, .pvp-rules li, input, .clerk p, .slugger dd', '.pvp .close'); await a.getByRole('button', { name: 'Buat ruang' }).click(); await expect(a.locator('.code')).toBeVisible(); await fits(a, '.pvp', '.btn, .code, .code i, h3', '.pvp .close, .code')
  const code = (await a.locator('.code').innerText()).replace(/\s/g, ''); expect(code).toMatch(/^[A-Z2-9]{5}$/)
  await a.getByRole('button', { name: 'Bagikan tautan' }).click(); expect(await a.evaluate(() => navigator.clipboard.readText())).toContain(`?duel=${code}`)
  await lobby(b); await b.getByLabel('Punya kode?').fill(code.toLowerCase()); await b.getByRole('button', { name: 'Gabung' }).click()
  await expect(a.locator('.duel-vs')).toContainText('Bima'); await expect(b.locator('.duel-vs')).toContainText('Rara')
  for (const p of [a, b]) await expect(p.locator('.pvp-board')).toBeVisible({ timeout: 15000 })
  expect(await a.evaluate(() => (window as any).__liga.director.turn.plan)).toEqual(await b.evaluate(() => (window as any).__liga.director.turn.plan))
  expect(await a.evaluate(() => { const p = (window as any).__liga.director.turn.batter; return [p.contact, p.power, p.speed] })).toEqual([50, 85, 50])
  await fits(a, '#board .pvp-mid', '.marks, em', '#board .team strong, #board .marks')
  // Memutar layar menjeda duel, jadi dilanjutkan dulu.
  await a.getByRole('button', { name: 'Lanjutkan' }).click(); await expect(a.locator('#modal')).toBeEmpty({ timeout: 6000 }); await play(a, true)
  await expect(b.locator('#board .marks.foe')).toHaveAttribute('aria-label', /Rara sudah [3-9]|Rara sudah 10/, { timeout: 30000 })
  await expect(a.locator('.duel-end')).toContainText('Menunggu Bima', { timeout: 60000 }); await play(b, false)
  await expect(a.locator('.duel-end h2')).toHaveText('Anda menang!', { timeout: 60000 }); await expect(b.locator('.duel-end h2')).toHaveText('Rara menang')
  const score = async (p: Page): Promise<string[]> => (await p.locator('.end-side strong').allInnerTexts()).map((t) => t.replace(/\D/g, '')); const sa = await score(a); expect(await score(b)).toEqual([...sa].reverse()); expect(Number(sa[0])).toBeGreaterThan(0)
  await fits(a, '.duel-end', '.btn, .fighter b, .derby-row, .end-side strong, .end-side p', '.duel-end h2')
  expect(await a.evaluate(() => (window as any).__liga.save.duel)).toMatchObject({ w: 1, l: 0 }); expect(await b.evaluate(() => (window as any).__liga.save.duel)).toMatchObject({ w: 0, l: 1 })
  await a.getByRole('button', { name: 'Ajak tanding ulang' }).click(); await expect(a.locator('.duel-wait h3')).toHaveText('Menunggu Bima menerima'); await b.getByRole('button', { name: 'Terima tanding ulang' }).click(); await expect(a.locator('.duel-vs')).toContainText('Bima'); await expect(b.locator('.duel-vs')).toBeVisible()
  expect([...(a as any).errors, ...(b as any).errors]).toEqual([])
})
/** Antrean dipakai bersama semua tes, jadi pencarian acak bergiliran antar-worker. Kunci yang tertinggal kedaluwarsa. */
const TURN = join(tmpdir(), 'liga-senja-antrean')
let mine = false
const turn = async (): Promise<void> => { for (;;) { try { mkdirSync(TURN); mine = true; return } catch { try { if (Date.now() - statSync(TURN).mtimeMs > 150000) rmSync(TURN, { recursive: true, force: true }) } catch { /* baru saja dilepas */ } await new Promise((r) => setTimeout(r, 300)) } } }
test.afterEach(() => { if (mine) { mine = false; rmSync(TURN, { recursive: true, force: true }) } })
test('lawan acak: dipasangkan, lalu lawan keluar di tengah duel', async ({ browser }) => {
  test.slow(); await turn()
  const a = await enter(browser, 'Sari'), b = await enter(browser, 'Tono'); await lobby(a); await lobby(b); await Promise.all([a, b].map((p) => p.getByRole('button', { name: 'Cari lawan', exact: true }).click()))
  await expect(a.locator('.duel-vs')).toContainText('Tono', { timeout: 20000 }); await expect(b.locator('.duel-vs')).toContainText('Sari'); await fits(a, '.pvp', '.fighter, .fighter b, .vs-mid, .duel-vs p', '.pvp .close')
  await expect(b.locator('.pvp-board')).toBeVisible({ timeout: 15000 }); await b.keyboard.press('Escape'); await expect(b.getByRole('dialog')).toContainText('Keluar sekarang dihitung kalah'); await b.getByRole('button', { name: 'Keluar', exact: true }).click()
  await play(a, true); await expect(a.locator('.duel-end')).toContainText('Lawan tidak menyelesaikan', { timeout: 60000 }); expect(await b.evaluate(() => (window as any).__liga.save.duel.l)).toBe(1)
  // Kemenangan tercatat di papan peringkat dan terlihat oleh pemain lain.
  await expect(a.locator('#toast')).toContainText('masuk papan peringkat', { timeout: 15000 }); await a.getByRole('button', { name: 'Ke lobi' }).click(); await a.getByRole('tab', { name: 'Peringkat' }).click()
  await expect(a.locator('.ranks .me').first()).toContainText('Sari'); await expect(a.locator('.ranks .me strong').first()).toContainText('1')
  await lobby(b); await b.getByRole('tab', { name: 'Peringkat' }).click(); await expect(b.locator('.ranks')).toContainText('Sari'); await expect(b.locator('.ranks .me')).toHaveCount(0); await expect(b.locator('.clerk')).toContainText('setelah menang')
  expect([...(a as any).errors, ...(b as any).errors]).toEqual([])
})
test('papan peringkat penuh muat di semua layar, dan gangguan bisa dicoba lagi', async ({ browser }) => {
  const p = await enter(browser, 'Nusantara Jaya'); await lobby(p)
  await p.evaluate(() => { const l = (window as any).__liga, id = l.user.uid, H = ['timnas', 'garuda']; l.net.ranks = async () => { throw new Error('putus') }; (window as any).fill = (own: number) => { l.net.ranks = async () => { const rows = Array.from({ length: 50 }, (_, i) => ({ uid: i === own ? id : `u${i}`, name: i % 3 ? `Pemain ${i}` : 'WWWWWWWWWWWWWW', hero: H[i % 2], clubId: ['jkt', 'bali', 'pap'][i % 3], w: 1200 - i * 7, at: i })); return { rows, mine: { uid: id, name: 'Nusantara Jaya', hero: 'timnas', clubId: 'jkt', w: 3, at: 1 } } }; l.ranks.at = 0 } })
  await p.getByRole('tab', { name: 'Peringkat' }).click(); await expect(p.getByRole('alert')).toContainText('belum bisa dimuat'); await p.evaluate(() => (window as any).fill(-1)); await p.getByRole('button', { name: 'Coba lagi' }).click()
  await expect(p.locator('.ranks li')).toHaveCount(51); await expect(p.locator('.clerk')).toContainText('belum masuk 50 besar'); await fits(p, '.pvp', '.ranks li>*, .tab-set button, .clerk p', '.pvp .close, .ranks.own, .ranks li:nth-child(3)')
  for (const [width, height] of SIZES) { await p.setViewportSize({ width, height }); expect(await p.evaluate(() => { const c = document.querySelector('.pvp .close')!.getBoundingClientRect(); return [...document.querySelectorAll('.pvp [role=tab]')].some((t) => t.getBoundingClientRect().right > c.left + 1) }), `${width}x${height} tombol tutup`).toBe(false) }
  await p.evaluate(() => { (window as any).fill(4); (window as any).__liga.act('duel-tab', { v: 'peringkat' }) }); await expect(p.locator('.ranks li')).toHaveCount(50); await expect(p.locator('.clerk')).toContainText('Anda peringkat 5. 8 kemenangan lagi'); expect((p as any).errors).toEqual([])
})
test('tautan undangan mengisi kode, dan pemain yang belum masuk diminta masuk', async ({ browser }) => {
  const p = await enter(browser, 'Umar', { url: '/?duel=ABCDE', login: false }); await expect(p.locator('.duel-login')).toBeVisible(); await fits(p, '.pvp', '.btn, .duel-login p', '.pvp .close'); expect(p.url()).not.toContain('duel=')
  await p.evaluate(() => (window as any).__liga.net.signInTest(`umar-${Date.now()}`)); await expect(p.getByLabel('Punya kode?')).toHaveValue('ABCDE'); await p.getByRole('button', { name: 'Gabung' }).click(); await expect(p.getByRole('alert')).toContainText('tidak ditemukan')
})
test('masuk lewat jendela Google, progres pindah ke perangkat lain, dan bentrok ditanyakan', async ({ browser }) => {
  const a = await enter(browser, 'Wati', { login: false }); await a.evaluate(() => (window as any).__liga.show('title')); await a.getByRole('button', { name: 'Masuk', exact: true }).click(); await fits(a, '.set-page', '.acct .btn, .acct p, .acct-card', '.set-page .close')
  const [pop] = await Promise.all([a.waitForEvent('popup'), a.getByRole('button', { name: 'Masuk dengan Google' }).click()]); await expect(async () => { await pop.getByText('Add new account').click({ timeout: 2000 }); await pop.getByText('Auto-generate user information').click({ timeout: 2000 }) }).toPass(); const mail = await pop.locator('#email-input').inputValue(); await pop.getByRole('button', { name: /Sign in with Google/ }).click()
  await expect(a.locator('.acct')).toContainText(mail); await expect(a.locator('[data-sync]')).toContainText('Tersimpan di akun'); await fits(a, '.set-page', '.acct .btn, .acct p, .acct-card', '.set-page .close')
  await a.evaluate(() => { const l = (window as any).__liga; l.persist({ derby: { best: 9, far: 140, plays: 3 } }); l.cloud.flush() }); await expect(a.locator('[data-sync]')).toContainText('Tersimpan')
  // Perangkat kedua memakai akun yang sama: sub akun emulator diambil dari pemain pertama.
  const ctx = await browser.newContext(), b = await ctx.newPage(); await b.goto('/'); await b.waitForFunction(() => (window as any).__liga?.authReady)
  const raw = await a.evaluate(async () => { const u = (window as any).__liga.net.auth.currentUser; return u.providerData[0].uid as string }); await b.evaluate((id) => (window as any).__liga.net.signInTest(id), raw)
  await expect.poll(() => b.evaluate(() => (window as any).__liga.save.derby.best)).toBe(9); expect(await b.evaluate(() => (window as any).__liga.save.career.profile.name)).toBe('Wati')
  await b.evaluate(() => { const l = (window as any).__liga; l.persist({ derby: { best: 10, far: 150, plays: 4 } }); l.cloud.flush() }); await b.waitForFunction(() => (window as any).__liga.cloud.status === 'tersimpan')
  await a.evaluate(() => { const l = (window as any).__liga; l.persist({ derby: { best: 1, far: 90, plays: 9 } }); l.cloud.flush() }); await expect(a.getByRole('dialog')).toContainText('Pilih progres yang dipakai'); await fits(a, '#modal .dialog', '.save-card, .btn', '#modal h2')
  await a.getByRole('button', { name: /Akun Google/ }).click(); await expect.poll(() => a.evaluate(() => (window as any).__liga.save.derby.best)).toBe(10); await expect(a.getByRole('dialog')).toHaveCount(0)
  await a.reload(); await a.waitForFunction(() => (window as any).__liga?.user && (window as any).__liga.cloud.status === 'tersimpan'); expect(await a.evaluate(() => (window as any).__liga.save.derby.best)).toBe(10)
  await a.evaluate(() => (window as any).__liga.show('settings')); await a.getByRole('button', { name: 'Keluar', exact: true }).click(); await expect(a.getByRole('button', { name: 'Masuk dengan Google' })).toBeVisible(); expect(await a.evaluate(() => (window as any).__liga.save.derby.best)).toBe(10)
})
test('beranda dan pilihan mode muat dengan tombol online', async ({ browser }) => {
  const p = await enter(browser, 'Yuda'); await p.evaluate(() => (window as any).__liga.show('play')); await expect(p.locator('.poster')).toHaveCount(7)
  for (const [width, height] of SIZES) { await p.setViewportSize({ width, height }); for (const k of ['play', 'title']) { await p.evaluate((k) => (window as any).__liga.show(k), k); const bad = await p.evaluate((k) => { const all = [...document.querySelectorAll<HTMLElement>(k === 'play' ? '.play-page button' : '.home>header button, .home>header .league-badge')], b = all.map((e) => e.getBoundingClientRect()), out: string[] = []; b.forEach((r, i) => { if (r.left < 0 || r.right > innerWidth + 1 || (k === 'play' && r.bottom > innerHeight + 1)) out.push(`luar ${all[i]!.textContent}`); b.forEach((q, j) => { if (j > i && r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) out.push(`tumpuk ${all[i]!.textContent}/${all[j]!.textContent}`) }) }); return out }, k); expect(bad, `${k} ${width}x${height}`).toEqual([]) } }
})
