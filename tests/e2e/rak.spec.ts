import { expect, test, type Page } from '@playwright/test'

/* eslint-disable @typescript-eslint/no-explicit-any */
const TABS = ['gear', 'deck', 'pilihan', 'kostum', 'energi'] as const
const boot = async (page: Page, coins: number): Promise<void> => { await page.goto('/'); await page.waitForFunction(() => !!(window as any).__liga); await page.evaluate((n) => { const a = (window as any).__liga, c = a.save.career; a.persist({ tutorialDone: true, started: true, active: null, energy: { v: 7, at: Date.now() }, career: { ...c, coins: n, owned: ['helm-timnas', 'sepatu-silat'], equipped: { ...c.equipped, helmet: 'helm-timnas', shoes: 'sepatu-silat' } } }); a.show('shop') }, coins) }
const buka = (page: Page, tab: string, bag = false): Promise<void> => page.evaluate(([t, b]) => { const a = (window as any).__liga; a.shopView = { bag: b, tab: t, slot: 'semua', n: 5 }; a.show('shop') }, [tab, bag] as const)
/** Isi yang keluar dari kartunya, teks terpotong, kartu bertumpuk, atau halaman melebar ke samping. */
const rusak = (page: Page): Promise<string[]> => page.evaluate(() => {
  const out: string[] = [], box = (e: Element): DOMRect => e.getBoundingClientRect(), hit = (a: DOMRect, b: DOMRect): boolean => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2
  const cards = [...document.querySelectorAll('.goods>li, .decks>li, .scouts>li, .robes>li')]
  for (const c of cards) { const r = box(c); for (const e of c.querySelectorAll<HTMLElement>('b, .btn, dl')) { const q = box(e); if (q.width && (q.left < r.left || q.right > r.right || q.bottom > r.bottom + 1)) out.push(`keluar kartu: ${e.textContent}`); if (e.scrollWidth > e.clientWidth + 1 && !e.closest('.scouts')) out.push(`potong: ${e.textContent}`) } }
  cards.forEach((c, i) => cards.slice(i + 1).forEach((d) => { if (hit(box(c), box(d))) out.push(`tumpuk: ${c.textContent} / ${d.textContent}`) }))
  const row = [...document.querySelectorAll('.clerk>*, .slots button, .tabs2>*')]; row.forEach((c, i) => row.slice(i + 1).forEach((d) => { if (hit(box(c), box(d))) out.push(`tumpuk: ${c.textContent} / ${d.textContent}`) }))
  for (const e of document.querySelectorAll('.slot, .tabs2>*, .cats button')) { const r = box(e); if (r.left < -1 || r.right > innerWidth + 1) out.push(`luar: ${e.textContent}`) }
  for (const e of document.querySelectorAll('.clerk .seg button')) if (box(e).width < 32) out.push(`terjepit: ${e.textContent}`)
  const b = document.querySelector('.shop-page .sheet-body')!; if (b.scrollWidth > b.clientWidth + 1) out.push('rak melebar')
  return out
})
test('semua rak toko rapi di tiap ukuran layar', async ({ page }) => {
  await boot(page, 700)
  for (const [width, height] of [[1366, 768], [1024, 768], [844, 390], [667, 375], [390, 844], [360, 640], [320, 568]] as const) { await page.setViewportSize({ width, height }); for (const t of TABS) { await buka(page, t); expect(await rusak(page), `${t} ${width}x${height}`).toEqual([]) } await buka(page, 'gear', true); expect(await rusak(page), `inventori ${width}x${height}`).toEqual([]) }
})
test('bungkus kartu terlihat utuh tanpa menggulir pada layar mendatar', async ({ page }) => {
  await boot(page, 700)
  for (const [width, height] of [[1366, 768], [844, 390]] as const) { await page.setViewportSize({ width, height }); await buka(page, 'deck'); expect(await page.locator('.shop-page .sheet-body').evaluate((e) => e.scrollHeight - e.clientHeight), `${width}`).toBeLessThanOrEqual(1) }
})
test('harga yang belum terjangkau menyebut kekurangan koin', async ({ page }) => {
  await boot(page, 700); const b = page.getByRole('button', { name: 'Beli Bat Bromo, 720 koin, kurang 20' }); await expect(b).toBeDisabled(); await expect(b).toContainText('kurang 20'); await expect(page.getByRole('button', { name: 'Beli Bat Megamendung, 620 koin', exact: true })).toBeEnabled()
})
test('ganti kostum langsung terlihat pada avatar, gear terpasang menampilkan bonusnya', async ({ page }) => {
  await boot(page, 700); await expect(page.getByRole('button', { name: 'Sepatu: Sepatu Pendekar, Speed +7, Start lari +0,06 dtk' })).toContainText('+7')
  const src = (): Promise<string> => page.locator('.stand img').evaluate((e) => (e as HTMLImageElement).src)
  // Gear campuran disusun menjadi satu gambar; tanpa gear memakai berkas kostum utuh.
  await expect.poll(src).toMatch(/^blob:/); const old = await src()
  await page.getByRole('tab', { name: 'Kostum' }).click(); await page.getByRole('button', { name: 'Pakai kostum Garuda' }).click(); await expect.poll(async () => { const u = await src(); return u.startsWith('blob:') && u !== old }).toBe(true)
  await page.evaluate(() => { const a = (window as any).__liga; a.persist({ career: { ...a.save.career, equipped: {} } }); a.refresh('shop') }); await expect.poll(src).toMatch(/heroes\/garuda\.webp$/); expect(await page.evaluate(() => (window as any).__liga.save.career.profile.hero)).toBe('garuda')
})
test('rak energi memakai angka yang sama dengan simpanan', async ({ page }) => {
  await boot(page, 700); await page.getByRole('tab', { name: 'Energi' }).click(); await expect(page.locator('.tank .full')).toHaveCount(7); await page.getByRole('button', { name: /Beli energi penuh/ }).click(); await expect(page.locator('.tank .full')).toHaveCount(20); expect(await page.evaluate(() => (window as any).__liga.save.career.coins)).toBe(600)
})
