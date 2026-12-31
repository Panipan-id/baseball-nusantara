import manifest from '../data/asset-manifest.json'
import type { HeroId } from '../data/players'
import { artOf, type Equipped } from '../career/roster'
import { asset } from './dom'

const boxes = manifest.lapis as unknown as Record<string, [number, number, number, number]>
type Part = 'bat' | 'badan' | 'sepatu' | 'kiri' | 'kanan' | 'helm'
/** Titik pasang badan Maung terhadap badan acuan: skala, geser x, geser y. Sama dengan scripts/layers.mjs. */
const SHIFT: Record<Exclude<Part, 'badan'>, [number, number, number]> = { helm: [0.945, 17.3, 7.8], kiri: [1, -14, -34], kanan: [1, 4, -6], bat: [1, -14, -34], sepatu: [1, 0, 0] }
const SCALE = 0.72
let worn: Equipped = {}
const done = new Map<string, string>(), busy = new Set<string>()
/** Gear yang sedang dipakai avatar; dipanggil tiap simpanan berubah. */
export const wearing = (e: Equipped | undefined): void => { worn = e ?? {} }

/** Gambar avatar lengkap dengan gear. Kostum utuh memakai berkas jadi, campuran disusun sekali lalu diingat. */
export function figure(hero: string): string {
  const base = asset(`heroes/${hero}`), a = artOf(worn, hero as HeroId), key = [hero, a.helm, a.bat, a.gloves, a.shoes].join('_')
  if ([a.helm, a.bat, a.gloves, a.shoes].every((x) => x === hero)) return base
  const ready = done.get(key)
  if (ready) return ready
  if (!busy.has(key)) { busy.add(key); void compose(hero, a).then((u) => { done.set(key, u); swap(key, u) }).catch(() => undefined).finally(() => busy.delete(key)) }
  return `${base}#${key}`
}
const swap = (key: string, u: string): void => { for (const e of document.querySelectorAll<HTMLImageElement>(`img[src$="#${key}"]`)) e.src = u }
const pic = async (p: string): Promise<HTMLImageElement> => { const im = new Image(); im.src = asset(p); await im.decode(); return im }
async function compose(hero: string, a: ReturnType<typeof artOf>): Promise<string> {
  const list: Array<[Part, string]> = [['bat', a.bat], ['badan', hero], ['sepatu', a.shoes], ['kiri', a.gloves], ['kanan', a.gloves], ['helm', a.helm]]
  const ims = await Promise.all(list.map(([p, id]) => pic(`lapis/${p}-${id}`)))
  const at = list.map(([p, id]) => { const [x, y, w, h] = boxes[`${p}-${id}`]!, [k, dx, dy] = hero === 'maung' && p !== 'badan' ? SHIFT[p] : [1, 0, 0]; return [x * k + dx, y * k + dy, w * k, h * k] as const })
  const x0 = Math.min(...at.map((b) => b[0])), y0 = Math.min(...at.map((b) => b[1])), x1 = Math.max(...at.map((b) => b[0] + b[2])), y1 = Math.max(...at.map((b) => b[1] + b[3]))
  const c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0) * SCALE); c.height = Math.ceil((y1 - y0) * SCALE)
  const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.scale(SCALE, SCALE)
  ims.forEach((im, i) => { const b = at[i]!; g.drawImage(im, b[0] - x0, b[1] - y0, b[2], b[3]) })
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(URL.createObjectURL(b)) : no(new Error('gambar gagal disusun')))))
}
