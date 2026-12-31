import { fenceAt, polar } from '../../core/field'
import { INK, type Ctx, type P } from './draw'

/** Warna lapangan diambil dari ilustrasi stadionnya. `out` rumput luar, `inn` rumput dalam, `alt` motifnya. */
export interface Theme { out: string; out2: string; inn: string; alt: string; dirt: string; dirt2: string; mound: string; motif: 'garuda' | 'kotak' | 'sinar' | 'awan'; tiles?: boolean; night: boolean; packed?: boolean; /** Cakrawala dicerminkan pada ulangan supaya pohon dan tebing menyambung. */ mirror?: boolean; lights: P[]; glow: string }
export const THEMES: Record<string, Theme> = {
  candi: { out: '#3b7441', out2: '#44824a', inn: '#6aa04f', alt: '#7bae58', dirt: '#b97f5a', dirt2: '#a86d4a', mound: '#cf9170', motif: 'garuda', mirror: true, night: true, glow: '255,170,60', lights: [[33, 255], [228, 338], [508, 352], [1130, 352], [1332, 338], [1557, 255]] },
  festival: { out: '#5a8138', out2: '#678f3e', inn: '#799b42', alt: '#88a94c', dirt: '#b98452', dirt2: '#a6723f', mound: '#cf9a68', motif: 'garuda', mirror: true, night: true, glow: '255,190,90', lights: [[144, 320], [385, 330], [1195, 300], [1400, 180], [1540, 210]] },
  gelora: { out: '#4a8201', out2: '#569201', inn: '#66a501', alt: '#4f8a00', dirt: '#c69b63', dirt2: '#ad8150', mound: '#d6b180', motif: 'kotak', night: true, packed: true, glow: '255,244,205', lights: [[55, 208], [186, 262], [563, 250], [1012, 250], [1360, 250], [1554, 208]] },
  'nasional-malam': { out: '#015f29', out2: '#036e34', inn: '#048a45', alt: '#0a9a4e', dirt: '#c69b63', dirt2: '#ad8150', mound: '#d6b180', motif: 'garuda', night: true, glow: '235,245,200', lights: [[55, 208], [383, 240], [727, 222], [874, 222], [1207, 240], [1545, 208]] },
  'nasional-siang': { out: '#2f7c33', out2: '#398a36', inn: '#4a9c46', alt: '#5cad2c', dirt: '#c5b09d', dirt2: '#a8937f', mound: '#d0a672', motif: 'sinar', tiles: true, night: false, glow: '255,255,235', lights: [[70, 222], [300, 290], [486, 278], [888, 236], [1132, 278], [1290, 290], [1535, 208]] },
  pelabuhan: { out: '#2d7634', out2: '#36853b', inn: '#439640', alt: '#347e35', dirt: '#c79a60', dirt2: '#a97c4b', mound: '#d6ab78', motif: 'awan', mirror: true, night: false, glow: '255,205,120', lights: [[89, 208], [388, 236], [1185, 236], [1518, 208]] },
}
export const themeOf = (id: string): Theme => THEMES[id] ?? THEMES.pelabuhan!

/** Ukuran ilustrasi stadion; semua gambar memakai tata letak yang sama. */
export const ART = { w: 1600, foot: 546, rail: 510 } as const
export interface Fan { x: number; y: number; s: number; shirt: string; skin: string; hat: string; seed: number }
/** Blok bangku pada ilustrasi: x kiri dan kanan di baris atas lalu baris bawah, dan rentang y. */
const BLOCKS: ReadonlyArray<readonly [number, number, number, number, number, number]> = [[8, 146, 26, 184, 382, 502], [250, 388, 278, 420, 424, 502], [414, 562, 446, 590, 424, 502], [1040, 1184, 1012, 1156, 424, 502], [1212, 1352, 1182, 1322, 424, 502], [1452, 1592, 1418, 1576, 382, 502]]
/** Penonton di bangku ilustrasi, selalu sama untuk setiap stadion. */
export const crowdOf = (id: string): Fan[] => {
  const skins = ['#e5b28c', '#8a5a3c', '#c98f66', '#5e3b28'], shirts = ['#d42f38', '#f6f1ea', '#f4d35e', '#f6f1ea', '#c8202c', '#2f6fb0'], hats = ['#cf2630', '#231c26', '#6e4526', '#231c26', '#f1ece4']
  let n = 11 + id.length * 97; const rnd = (): number => { n = (n * 16807) % 2147483647; return n / 2147483647 }, any = <T,>(a: T[]): T => a[Math.floor(rnd() * a.length)]!
  const out: Fan[] = []
  for (let y = 382; y <= 502; y += 20) for (const [a0, b0, a1, b1, y0, y1] of BLOCKS) {
    if (y < y0) continue
    const k = (y - y0) / (y1 - y0), l = a0 + (a1 - a0) * k, r = b0 + (b1 - b0) * k
    for (let x = l + 8; x < r - 4; x += 17) { if (rnd() < 0.34) continue; out.push({ x: x + rnd() * 5, y: y + rnd() * 2, s: 5.6, shirt: any(shirts), skin: any(skins), hat: any(hats), seed: rnd() }) }
  }
  return out
}
/** Satu penonton. `up` 0..1 mengangkat tangan dan melompat; sebagian memegang bendera. */
export function drawFan(ctx: Ctx, f: Fan, up: number, flag: boolean): void {
  const { x, s } = f, y = f.y - up * s * 0.9
  if (up > 0.05) { ctx.lineCap = 'round'; for (const [w, c] of [[s * 0.95, INK], [s * 0.5, f.skin]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (const o of [-1, 1]) { ctx.moveTo(x + o * s * 0.8, y); ctx.lineTo(x + o * s * 1.35, y - s * (0.6 + 1.7 * up)) } ctx.stroke() } }
  if (flag) { const fx = x + s * 1.35, fy = y - s * 2.3; ctx.fillStyle = INK; ctx.fillRect(fx - s * 0.15, fy - s * 2.4, s * 0.3, s * 2.6); ctx.fillStyle = '#d8232f'; ctx.fillRect(fx, fy - s * 2.4, s * 2.3, s * 0.8); ctx.fillStyle = '#fff'; ctx.fillRect(fx, fy - s * 1.6, s * 2.3, s * 0.8) }
  ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(x - s * 1.2, y - s * 0.75, s * 2.4, s * 2.3, s * 0.8); ctx.fill(); ctx.beginPath(); ctx.arc(x, y - s * 1.4, s * 1.2, 0, 7); ctx.fill()
  ctx.fillStyle = f.shirt; ctx.beginPath(); ctx.roundRect(x - s * 0.95, y - s * 0.5, s * 1.9, s * 2, s * 0.6); ctx.fill()
  ctx.fillStyle = f.skin; ctx.beginPath(); ctx.arc(x, y - s * 1.3, s * 0.95, 0, 7); ctx.fill(); ctx.fillStyle = f.hat; ctx.beginPath(); ctx.arc(x, y - s * 1.5, s * 0.98, Math.PI, 0); ctx.fill()
}
/** Penonton duduk digambar sekali di atas ilustrasi. Malam sedikit lebih gelap supaya menyatu. */
export function seatCrowd(ctx: Ctx, id: string): void {
  const m = ctx.canvas.width / ART.w
  // Tulisan spanduk yang terpotong di tepi gambar disambung agar terbaca saat ilustrasi diulang.
  for (const [from, w, to] of ({ 'nasional-malam': [[85, 78, 0], [172, 78, 1522]], 'nasional-siang': [[244, 54, 1546], [298, 54, 0]] } as Record<string, number[][]>)[id] ?? []) ctx.drawImage(ctx.canvas, from! * m, 508 * m, w! * m, 38 * m, to!, 508, w!, 38)
  // Papan pada gambar menyebut dua klub tertentu; diganti nama stadion agar benar untuk semua laga.
  if (id === 'gelora') { ctx.fillStyle = '#1b2f45'; ctx.fillRect(667, 485, 268, 25); ctx.fillStyle = '#f4f1ea'; ctx.font = '400 19px "Lilita One"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('GELORA NUSANTARA', 801, 498) }
  const t = themeOf(id); if (t.packed) return
  for (const f of crowdOf(id)) drawFan(ctx, f, f.seed < 0.08 ? 1 : 0, false)
}

type Proj = (x: number, y: number, z?: number) => { x: number; y: number; s: number }
/** Pemetaan ilustrasi ke lengkung pagar: kolom ilustrasi `u` ke layar x, tepi bawah pagar y, dan skala. */
export interface Bend { x0: number; x1: number; foot: (x: number) => number; k: (x: number) => number; u: (x: number) => number; at: (u: number, v: number) => { x: number; y: number; k: number } | null }
export function bend(project: Proj, x0: number, x1: number): Bend {
  const pts: Array<[number, number, number]> = []
  for (let d = -45; d <= 45; d += 1) { const p = polar(d, fenceAt(d)), a = project(p.x, p.y), b = project(p.x, p.y, 3); pts.push([a.x, a.y, (a.y - b.y) / (ART.foot - ART.rail)]) }
  const first = pts[0]!, second = pts[4]!, slope = (second[1] - first[1]) / (second[0] - first[0])
  // Di luar garis foul pagar diteruskan dengan kemiringan yang sama.
  const look = (x: number, c: 1 | 2): number => { const X = Math.abs(x - 640) + 640, e = 1280 - first[0]; if (X >= e) return c === 1 ? first[1] - (X - e) * slope : first[2]; let i = pts.length - 1; while (i > 1 && pts[i - 1]![0] > X) i--; const a = pts[i - 1]!, b = pts[i]!, k = (X - a[0]) / (b[0] - a[0]); return a[c] + (b[c] - a[c]) * k }
  const foot = (x: number): number => look(x, 1), k = (x: number): number => look(x, 2)
  const N = Math.ceil(x1 - x0), U = new Float64Array(N + 1); for (let i = 1; i <= N; i++) U[i] = U[i - 1]! + 1 / (k(x0 + i - 0.5) * 1.08)
  const mid = U[Math.round(640 - x0)]!; for (let i = 0; i <= N; i++) U[i] = U[i]! - mid + ART.w / 2
  const u = (x: number): number => { const f = Math.max(0, Math.min(N - 1e-6, x - x0)), i = Math.floor(f); return U[i]! + (U[i + 1]! - U[i]!) * (f - i) }
  const at = (c: number, v: number): { x: number; y: number; k: number } | null => { if (c < U[0]! || c > U[N]!) return null; let l = 0, r = N; while (r - l > 1) { const m = (l + r) >> 1; if (U[m]! <= c) l = m; else r = m } const x = x0 + l + (c - U[l]!) / (U[r]! - U[l]!), s = k(x); return { x, y: foot(x) - (ART.foot - v) * s, k: s } }
  return { x0, x1, foot, k, u, at }
}
/** Tribun, spanduk, dan cakrawala ilustrasi dilukis kolom demi kolom mengikuti lengkung pagar. */
export function paintStands(ctx: Ctx, art: CanvasImageSource & { width: number }, b: Bend, step: number, top: number, mirror = false): void {
  // Koordinat memakai tata letak 1600; `m` mengubahnya ke piksel gambar yang sebenarnya.
  const SKY = 322, m = art.width / ART.w, put = (sx: number, sy: number, sw: number, sh: number, x: number, y: number, w: number, h: number): void => ctx.drawImage(art, sx * m, sy * m, sw * m, sh * m, x, y, w, h)
  for (let x = b.x0; x < b.x1; x += step) {
    const raw = b.u(x), u = ((raw % ART.w) + ART.w) % ART.w, s = b.k(x), y = b.foot(x), w = Math.max(1, step / (s * 1.08)), h = Math.min(ART.foot, (y - top) / s)
    put(Math.min(u, ART.w - w), ART.foot - h, w, h, x, y - h * s, step + 0.35, h * s + 0.6)
    if (mirror && (raw < 0 || raw >= ART.w) && h > ART.foot - SKY) { const v = ART.foot - h; put(Math.max(0, ART.w - u - w), v, w, SKY - v, x, y - h * s, step + 0.35, (SKY - v) * s + 0.4) }
    // Langit di atas tepi gambar diteruskan dengan warna baris teratasnya.
    if (y - h * s > top) put(Math.min(u, ART.w - w), 1, w, 1, x, top, step + 0.35, y - h * s - top + 0.8)
  }
}
