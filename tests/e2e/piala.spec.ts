import { expect, test, type Page } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
const boot = async (page: Page): Promise<void> => { await page.goto('/'); await page.waitForFunction(() => !!(window as any).__liga); await page.evaluate(() => { const a = (window as any).__liga; a.persist({ tutorialDone: true, started: true, active: null }); a.show('play') }) }
/** Mainkan piala lewat mesin asli sampai kondisi yang diminta tercapai. */
const cupUntil = (page: Page, want: 'semifinal' | 'juara' | 'gugur'): Promise<void> => page.evaluate(async (w) => {
  const cp = '/src/career/cup.ts', mp = '/src/core/match.ts', C = await import(/* @vite-ignore */ cp), M = await import(/* @vite-ignore */ mp), a = (window as any).__liga
  for (let s = 1; s < 2000; s++) {
    let c = C.newCup('jkt', s)
    while (C.nextTie(c) && !(w === 'semifinal' && C.nextTie(c).round === 2)) c = C.completeCup(c, M.simMatch(C.cupMatch(c, C.nextTie(c), null)))
    if (w === 'semifinal' ? C.nextTie(c) : w === 'juara' ? c.champion === 'jkt' : c.out) { a.persist({ cup: c, cupTitles: w === 'juara' ? 1 : 0 }); a.act('cup', {}); return }
  }
  throw new Error('kondisi tidak ditemukan')
}, want)

test('piala: perjalanan, energi, dan nilai kedua regu terlihat sebelum laga', async ({ page }) => {
  await boot(page); await cupUntil(page, 'semifinal')
  await expect(page.locator('.trek li')).toHaveCount(4); await expect(page.locator('.trek .win')).toHaveCount(2); await expect(page.locator('.trek .now')).toContainText('Semifinal'); await expect(page.locator('.trek .wait')).toContainText('Menunggu')
  await expect(page.locator('.heart .next-card')).toContainText('4 energi'); await expect(page.locator('.tree .tie .own')).toHaveCount(3)
  const seen = await page.locator('.heart .pair').textContent(), e = await page.evaluate(() => (window as any).__liga.save.cup.seed)
  await page.reload(); await page.waitForFunction(() => !!(window as any).__liga); await page.evaluate(() => (window as any).__liga.act('cup', {})); expect(await page.locator('.heart .pair').textContent()).toBe(seen); expect(await page.evaluate(() => (window as any).__liga.save.cup.seed)).toBe(e)
})
test('piala: juara dirayakan, gugur menandai baris klub sendiri', async ({ page }) => {
  await boot(page); await cupUntil(page, 'juara'); await expect(page.locator('.glory .confetti')).toBeAttached(); await expect(page.locator('.trek .win')).toHaveCount(4)
  await cupUntil(page, 'gugur'); await expect(page.locator('.glory')).toHaveCount(0); await expect(page.locator('.trek .lose')).toHaveCount(1); await expect(page.locator('.tree .own.gone')).toHaveCount(1)
  await page.getByRole('button', { name: 'Undian baru' }).click(); await expect(page.locator('.trek .now')).toContainText('16 besar')
})
test('all star: susunan yang terlihat sama dengan yang bermain', async ({ page }) => {
  await boot(page); await page.getByRole('button', { name: /All Star/ }).click(); await expect(page.getByRole('tab', { name: 'Barat' })).toHaveAttribute('aria-selected', 'true'); await expect(page.locator('.star-page .pcard')).toHaveCount(9)
  const names = (): Promise<string[]> => page.locator('.star-page .pcard b').allTextContents(), west = await names()
  await page.getByRole('tab', { name: 'Timur' }).click(); await expect(page.getByRole('tab', { name: 'Timur' })).toBeFocused(); const east = await names(); expect(east).not.toEqual(west)
  const bad = await page.evaluate(() => [...document.querySelectorAll('.star-page .btn, .star-page .close, .star-page .pcard, .star-page .logo')].filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth || r.bottom > innerHeight + 1 }).length); expect(bad).toBe(0)
  await page.getByRole('button', { name: 'Mulai All Star' }).click(); await page.waitForFunction(() => (window as any).__liga.save.active?.kind === 'allstar')
  const real = await page.evaluate(() => (window as any).__liga.save.active.state.teams.map((t: any) => t.lineup.map((p: any) => p.name.split(' ')[0]))); expect(real).toEqual([east, west])
  await page.evaluate(() => (window as any).__liga.show('allstar')); expect(await names()).toEqual(east); await expect(page.getByRole('button', { name: 'Lanjutkan laga' })).toBeVisible()
})
test('ponsel tegak: tombol mulai langsung terlihat dan tidak ada yang melebar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await boot(page)
  for (const [act, name] of [['cup', 'Main'], ['allstar', 'Mulai All Star']] as const) { await page.evaluate((a) => (window as any).__liga.act(a, {}), act); await expect(page.getByRole('button', { name, exact: true })).toBeInViewport({ ratio: 1 }); await expect(page.locator('.close')).toBeInViewport({ ratio: 1 }); expect(await page.evaluate(() => { const e = document.querySelector('#screen > section')!; return e.scrollWidth - e.clientWidth })).toBeLessThanOrEqual(1) }
})
test('piala: nama kota tidak terpotong dan bagan muat di semua ukuran', async ({ page }) => {
  await boot(page); await cupUntil(page, 'juara')
  // Semua kota undian dicoba di tiap kotak dengan skor dua angka, termasuk nama terpanjang.
  await page.evaluate(() => { const a = (window as any).__liga, c = a.save.cup, long = ['bjm', 'lbj', 'plb', 'yog', 'smd']; a.persist({ cup: { ...c, ties: c.ties.map((t: any, i: number) => ({ ...t, home: t.home === 'jkt' ? 'jkt' : long[i % 5], away: t.away === 'jkt' ? 'jkt' : long[(i + 1) % 5], score: t.score[0] > t.score[1] ? [12, 10] : [10, 12] })) } }); a.show('cup') })
  for (const [width, height] of [[1366, 768], [1280, 720], [1180, 820], [1024, 768], [844, 390], [667, 375], [390, 844], [360, 640], [320, 568]] as const) {
    await page.setViewportSize({ width, height })
    expect(await page.evaluate(() => {
      const out: string[] = [], page = document.querySelector<HTMLElement>('.cup-page')!, tree = page.querySelector('.tree')!.getBoundingClientRect(), tall = innerHeight > innerWidth && innerWidth <= 700
      if (page.scrollWidth > page.clientWidth + 1) out.push('melebar')
      page.querySelectorAll<HTMLElement>('.tie i, .round h3, .trek b, .trek small, .cup-page .btn').forEach((e) => { const r = e.getBoundingClientRect(); if (e.offsetWidth > 4 && getComputedStyle(e).clipPath === 'none' && (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline')) out.push(`terpotong ${e.textContent}`); if (e.offsetWidth > 4 && (r.left < 0 || r.right > innerWidth)) out.push(`keluar ${e.textContent}`) })
      const box = [...page.querySelectorAll<HTMLElement>('.tie, .next-card, .round h3')].filter((e) => e.offsetWidth), b = box.map((e) => e.getBoundingClientRect())
      box.forEach((e, i) => { const r = b[i]!; if (!tall && (r.bottom > tree.bottom || r.top < tree.top)) out.push(`di luar papan ${e.textContent!.slice(0, 20)}`); b.slice(i + 1).forEach((q, k) => { if (r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) out.push(`${e.className} menimpa ${box[i + 1 + k]!.className}`) }) })
      return out
    }), `${width}x${height}`).toEqual([])
  }
})
test('piala: podium menampilkan avatar saat juara dan lambang juara saat gugur', async ({ page }) => {
  await boot(page); await cupUntil(page, 'juara'); await expect(page.locator('.cup-top .hero')).toHaveCount(1); await cupUntil(page, 'gugur'); await expect(page.locator('.cup-top .hero')).toHaveCount(0)
  const [king, foot] = await page.evaluate(() => [...document.querySelectorAll('.cup-top .king, .champ footer .logo')].map((e) => e.getAttribute('src'))); expect(king).toBe(foot)
})
test('piala: kartu laga memuat lambang dan nama kedua kota', async ({ page }) => {
  await boot(page); await cupUntil(page, 'semifinal')
  // Lawan diganti kota dengan nama dan lambang terlebar.
  await page.evaluate(() => { const a = (window as any).__liga, c = a.save.cup; a.persist({ cup: { ...c, ties: c.ties.map((t: any) => (t.round !== 2 ? t : t.home === 'jkt' ? { ...t, away: 'bjm' } : t.away === 'jkt' ? { ...t, home: 'bjm' } : t)) } }); a.show('cup') })
  for (const [width, height] of [[1366, 768], [1180, 820], [1024, 768], [844, 390], [667, 375], [390, 844], [320, 568]] as const) {
    await page.setViewportSize({ width, height })
    expect(await page.evaluate(() => { const c = document.querySelector('.heart .next-card')!, r = c.getBoundingClientRect(); return [...c.querySelectorAll('.pair *, .btn, footer *')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && (q.left < r.left || q.right > r.right || q.bottom > r.bottom) }).map((e) => `${e.tagName} ${e.textContent}`) }), `${width}x${height}`).toEqual([])
  }
})
