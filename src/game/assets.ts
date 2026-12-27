import manifest from '../data/asset-manifest.json'
import { HEROES } from '../data/players'

export const url = (p: string): string => `${import.meta.env.BASE_URL}assets/${p}.webp`
/** Karakter yang kostumnya memakai ubin kain dari sprite. */
export const CLOTHS = ['maung', 'batik', 'barong', 'komodo', 'betawi', 'dayak', 'papua', 'silat'] as const
const cache = new Map<string, HTMLImageElement>()
/** Muat gambar sekali; aman dipakai sebelum selesai karena pemanggil memeriksa `img()`. */
export function load(p: string): Promise<HTMLImageElement> {
  const c = cache.get(p)
  if (c) return c.decode().then(() => c, () => c)
  const im = new Image(); im.src = url(p); cache.set(p, im)
  return im.decode().then(() => im, () => im)
}
export function img(p: string): HTMLImageElement | null { const c = cache.get(p); if (!c) { void load(p); return null } return c.complete && c.naturalWidth > 0 ? c : null }
const heads = manifest.heads as unknown as Record<string, [number, number, number]>
export const lookKey = (i: number): string => `p${String(i).padStart(2, '0')}`
export const headInfo = (i: number): [number, number, number] => heads[lookKey(i)]!
export async function preload(onProgress: (k: number) => void): Promise<void> {
  const list = [...Array.from({ length: 32 }, (_, i) => `heads/${lookKey(i)}`), ...Array.from({ length: 32 }, (_, i) => `heads/b${lookKey(i).slice(1)}`), ...['garuda', 'batik', 'maung', 'komodo', 'megamendung', 'bromo', 'nusantara'].map((b) => `heroes/bat-${b}`), ...HEROES.flatMap((h) => [`heroes/${h.id}`, `heroes/back-${h.id}`, `heroes/face-${h.id}`]), ...CLOTHS.map((c) => `heroes/kain-${c}`), 'stadiums/festival', 'stadiums/pelabuhan', 'people/sari-tunjuk']
  let n = 0
  await Promise.all(list.map((p) => load(p).then(() => onProgress(++n / list.length))))
}
