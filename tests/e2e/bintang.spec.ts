import { expect, test, type Page } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
const open = async (page: Page): Promise<void> => { await page.goto('/'); await page.waitForFunction(() => !!(window as any).__liga); await page.evaluate(() => { const a = (window as any).__liga; a.persist({ tutorialDone: true, started: true, active: null }); a.starSeed = 77; a.act('allstar', {}) }) }

test('all star: bintang regu adalah pemain bernilai tertinggi di kedua wilayah', async ({ page }) => {
  await open(page)
  const aces = await page.locator('.aces strong').allTextContents(); expect(aces).toHaveLength(2)
  for (const [i, tab] of ['Barat', 'Timur'].entries()) {
    await page.getByRole('tab', { name: tab }).click(); await expect(page.locator('.pcard.top')).toHaveCount(1); await expect(page.locator('.pcard.top b')).toHaveText(aces[i]!)
    const [top, all] = await page.evaluate(() => { const v = (e: Element): number => Number(/\d+/.exec(e.querySelector('small')!.textContent!)![0]); return [v(document.querySelector('.pcard.top')!), [...document.querySelectorAll('.star-page .pcard')].map(v)] as const }); expect(top).toBe(Math.max(...all))
  }
})
test('all star: isi muat dan tidak saling menimpa di semua ukuran', async ({ page }) => {
  await open(page)
  for (const [width, height] of [[1366, 768], [1280, 720], [1180, 820], [1024, 768], [844, 390], [667, 375], [390, 844], [360, 640], [320, 568]] as const) {
    await page.setViewportSize({ width, height })
    for (const tab of ['Barat', 'Timur']) {
      await page.getByRole('tab', { name: tab }).click()
      expect(await page.evaluate(() => {
        const out: string[] = [], root = document.querySelector<HTMLElement>('.star-page')!, tall = innerHeight > innerWidth && innerWidth <= 700, seen = (q: string): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(q)].filter((e) => e.offsetWidth > 2 && e.offsetHeight > 2)
        if (root.scrollWidth > root.clientWidth + 1) out.push('melebar')
        seen('.pcard, .btn, .close, .tabs2 [role=tab], .tip span, .duel, .next-card, .aces li').forEach((e) => { const r = e.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth + 1 || (!tall && (r.top < 0 || r.bottom > innerHeight + 1))) out.push(`keluar ${e.className} ${e.textContent!.slice(0, 20)}`) })
        seen('.pcard b, .btn, .duel li span, .sheet-body h3').forEach((e) => { if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push(`terpotong ${e.textContent}`) })
        const hit = (a: HTMLElement, b: HTMLElement): boolean => { const r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1 }
        seen('.pcard').forEach((c) => { const p = [...c.querySelectorAll<HTMLElement>(':scope > .rank, :scope > .ace, :scope > .nth, :scope > b, :scope > small')]; p.forEach((a, i) => p.slice(i + 1).forEach((b) => { if (hit(a, b)) out.push(`${a.className || a.tagName} menimpa ${b.className || b.tagName}`) })) })
        const top = seen('.tabs2 [role=tab], .league-tag, .tabs2 .close, .next-card .btn, .next-card footer > span'); top.forEach((a, i) => top.slice(i + 1).forEach((b) => { if (hit(a, b)) out.push(`${a.textContent} menimpa ${b.textContent}`) }))
        const h = seen('.next-card h3')[0]!, x = seen('.close')[0]!, g = document.createRange(); g.selectNodeContents(h); const r = g.getBoundingClientRect(), q = x.getBoundingClientRect(); if (r.right > q.left && r.left < q.right && r.bottom > q.top && r.top < q.bottom) out.push('judul menimpa tombol tutup')
        const card = seen('.next-card')[0]!.getBoundingClientRect(), go = seen('.next-card .btn')[0]!.getBoundingClientRect(); if (go.right > card.right - 6 || go.bottom > card.bottom - 4) out.push('tombol keluar dari kartu')
        return out
      }), `${width}x${height} ${tab}`).toEqual([])
    }
  }
})
