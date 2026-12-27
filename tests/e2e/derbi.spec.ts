import { expect, test, type Page } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
const SIZES = [[1366, 768], [1180, 820], [1024, 768], [844, 390], [667, 375], [390, 844], [360, 640], [320, 568]] as const
const boot = async (page: Page, derby: object): Promise<void> => { await page.goto('/'); await page.waitForFunction(() => (window as any).__liga?.arena.game.isRunning); await page.evaluate((d) => { const a = (window as any).__liga; a.persist({ tutorialDone: true, started: true, active: null, derby: d }); a.show('derby') }, derby) }
/** Isi yang keluar dari induknya, dari layar, atau saling menimpa. */
const faults = (page: Page, root: string, inside: string, apart: string): Promise<string[]> => page.evaluate(([root, inside, apart]) => {
  const out: string[] = [], r = document.querySelector<HTMLElement>(root!)!, box = r.getBoundingClientRect(), seen = (q: string): HTMLElement[] => [...r.querySelectorAll<HTMLElement>(q)].filter((e) => e.getBoundingClientRect().width > 2)
  if (r.scrollWidth > r.clientWidth + 1) out.push('melebar')
  seen(inside!).forEach((e) => { const p = e.parentElement!.getBoundingClientRect(), q = e.getBoundingClientRect(); if (q.left < Math.max(0, box.left) - 1 || q.right > Math.min(innerWidth, box.right) + 1 || q.left < p.left - 1 || q.right > p.right + 1) out.push(`keluar ${e.className?.toString() || e.tagName} ${e.textContent!.slice(0, 18)}`); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push(`terpotong ${e.textContent}`) })
  const a = seen(apart!), b = a.map((e) => e.getBoundingClientRect()); a.forEach((e, i) => b.slice(i + 1).forEach((q, k) => { const p = b[i]!; if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) out.push(`${e.textContent} menimpa ${a[i + 1 + k]!.textContent}`) }))
  return out
}, [root, inside, apart] as const)

test('derbi: lobi menyebut target bintang berikutnya dan muat di semua ukuran', async ({ page }) => {
  await boot(page, { best: 5, far: 128.4, plays: 12 }); await expect(page.locator('.clerk')).toContainText('2 home run lagi'); await expect(page.getByRole('img', { name: /Pagar tengah 115 meter. Terjauh 128 meter/ })).toBeVisible()
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height }); expect(await faults(page, '.derby', '.goals3 li, .ballrack li, .derby-row .ball-ico, .slugger dd, .slugger .btn, .clerk p', '.ruler span, .ruler .mark .ball-ico'), `${width}x${height}`).toEqual([])
    const go = page.getByRole('button', { name: 'Mulai derbi' }); await expect(go).toBeInViewport({ ratio: 1 }); await expect(page.locator('.derby .close')).toBeInViewport({ ratio: 1 })
  }
  await page.getByRole('button', { name: 'Tutup Home Run Derbi' }).click(); await expect(page.locator('#screen')).toHaveAttribute('data-name', 'play')
})
test('derbi: ajakan mengikuti rekor pemain', async ({ page }) => {
  await boot(page, { best: 0, far: 0, plays: 0 }); await expect(page.locator('.clerk')).toContainText('Sepuluh bola'); await expect(page.getByRole('img', { name: /Belum ada home run/ })).toBeVisible()
  for (const [best, text] of [[8, 'Kejar 9 home run'], [10, 'Sepuluh dari sepuluh']] as const) { await page.evaluate((b) => { const a = (window as any).__liga; a.persist({ derby: { best: b, far: 171, plays: 3 } }); a.refresh('derby') }, best); await expect(page.locator('.clerk')).toContainText(text) }
})
test('derbi: hasil menghitung tiap bola dan muat di semua ukuran', async ({ page }) => {
  await boot(page, { best: 2, far: 110, plays: 1 })
  await page.evaluate(() => { const a = (window as any).__liga; a.startDerby(3); a.derby.marks = ['hr', 'miss', 'hr', 'hit', 'hr', 'hr', 'miss', 'hr', 'hit', 'hr']; a.derby.far = 168.2; a.derbyEnd() })
  const d = page.getByRole('dialog'); for (const t of ['6 home run', '2 di lapangan', '2 gagal', 'Terjauh 168 m', '1 home run lagi untuk 3 bintang', 'Rekor baru!']) await expect(d).toContainText(t)
  for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); expect(await faults(page, '.derby-end', '.legend li, .derby-row .ball-ico, .btn, .ballrack, .ruler', '.ruler span, .ruler .mark .ball-ico'), `${width}x${height}`).toEqual([]) }
})
