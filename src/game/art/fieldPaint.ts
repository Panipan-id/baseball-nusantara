import { BASE_POS } from '../../core/runners'
import { fenceAt, polar } from '../../core/field'
import { INK, path, tone, type Ctx, type P } from './draw'
import { ART, bend, crowdOf, paintStands, seatCrowd, themeOf, type Fan } from './stadium'

/** Kamera tinggi di belakang home. Dunia: x kanan, y ke tengah lapangan, z tinggi (meter). */
const CY = -34, CZ = 30, FY = 0.944, FZ = -0.329, F = 860, SY = 300
export function project(x: number, y: number, z = 0): { x: number; y: number; s: number } {
  const ry = y - CY, rz = z - CZ, d = Math.max(4, ry * FY + rz * FZ), u = -ry * FZ + rz * FY
  return { x: 640 + (F * x) / d, y: SY - (F * u) / d, s: F / d }
}
export const PAINT = { x: -240, y: -92, w: 1760, h: 852 } as const
const pp = (x: number, y: number, z = 0): P => { const p = project(x, y, z); return [p.x, p.y] }

/** Penonton pada koordinat layar lapangan, diisi saat lapangan dilukis dan dipakai lagi untuk sorakan. */
export const FANS: Fan[] = []
const GRASS: P[] = [[PAINT.x, PAINT.y + PAINT.h], [PAINT.x + PAINT.w, PAINT.y + PAINT.h]]
/** Lukis lapangan sekali ke kanvas besar; kamera hanya menggeser dan memperbesar. `motif` = lambang rumput dari ilustrasi. */
export function paintField(ctx: Ctx, id: string, backdrop: HTMLImageElement | null, motif: HTMLImageElement | null, res: number): void {
  const T = themeOf(id), B = bend(project, PAINT.x, PAINT.x + PAINT.w), edge = 45
  ctx.fillStyle = T.night ? '#152a45' : '#1f72e4'; ctx.fillRect(PAINT.x, PAINT.y, PAINT.w, PAINT.h)
  FANS.length = 0
  if (backdrop) {
    const c = document.createElement('canvas'), m = backdrop.width / ART.w; c.width = backdrop.width; c.height = Math.round(ART.foot * m); const q = c.getContext('2d')!; q.drawImage(backdrop, 0, 0); q.scale(m, m)
    seatCrowd(q, id)
    paintStands(ctx, c, B, 1 / res, PAINT.y, T.mirror)
    for (const f of crowdOf(id)) for (const o of [-ART.w, 0, ART.w]) { const p = B.at(f.x + o, f.y); if (p) FANS.push({ ...f, x: p.x, y: p.y, s: f.s * p.k }) }
  }
  // Rumput luar
  const foot: P[] = []; for (let x = PAINT.x; x <= PAINT.x + PAINT.w; x += 8) foot.push([x, B.foot(x)])
  path(ctx, [...foot, GRASS[1]!, GRASS[0]!], true); ctx.fillStyle = T.out; ctx.fill()
  ctx.save(); ctx.clip()
  for (let i = 0; i < 10; i++) { const a = 38 + i * 9, pts: P[] = []; for (let d = -80; d <= 80; d += 4) { const q = polar(d, a); pts.push(pp(q.x, q.y)) } for (let d = 80; d >= -80; d -= 4) { const q = polar(d, a + 4.5); pts.push(pp(q.x, q.y)) } path(ctx, pts, true); ctx.fillStyle = T.out2; ctx.fill() }
  for (let i = -9; i < 9; i += 2) { path(ctx, [pp(i * 7, -8), pp(i * 7 + 7, -8), pp(i * 15 + 15, 125), pp(i * 15, 125)], true); ctx.fillStyle = 'rgba(200,240,120,.07)'; ctx.fill() }
  // Bayangan tribun di kaki pagar, seperti pada ilustrasi.
  for (const [w, a] of [[74, 0.1], [44, 0.13], [18, 0.2]] as const) { path(ctx, foot); ctx.strokeStyle = `rgba(4,24,14,${a})`; ctx.lineWidth = w; ctx.stroke() }
  ctx.restore()
  let n = 7; const rnd = (): number => { n = (n * 16807) % 2147483647; return n / 2147483647 }
  const ring = (cx: number, cy: number, r: number): P[] => { const pts: P[] = []; for (let a = 0; a < 360; a += 5) { const t = (a * Math.PI) / 180; pts.push(pp(cx + r * Math.cos(t), Math.max(-20, cy + r * Math.sin(t)))) } return pts }
  const circle = (cx: number, cy: number, r: number, col: string | CanvasGradient): void => { path(ctx, ring(cx, cy, r), true); ctx.fillStyle = col; ctx.fill() }
  const inset = (k: number): P[] => BASE_POS.slice(0, 4).map((b) => { const cy = 19.4; return pp(b.x * k, cy + (b.y - cy) * k) })
  const dirtTone = (): CanvasGradient => { const g = ctx.createLinearGradient(0, 260, 0, 720); g.addColorStop(0, T.dirt2); g.addColorStop(0.45, T.dirt); g.addColorStop(1, T.dirt); return g }
  // Tanah infield dengan tepi rumput gelap.
  circle(0, -0.1, 4.95, 'rgba(8,40,18,.5)')
  ctx.save(); path(ctx, [pp(0, -3), pp(64, 61), pp(0, 125), pp(-64, 61)], true); ctx.clip()
  circle(0, 18.1, 29.7, 'rgba(8,40,18,.5)'); circle(0, 18.4, 29, dirtTone()); ctx.restore()
  circle(0, 0, 4.6, T.dirt)
  for (const b of [1, 2, 3]) circle(BASE_POS[b]!.x, BASE_POS[b]!.y, 3.4, T.dirt)
  ctx.save(); path(ctx, ring(0, 18.4, 29), true); ctx.clip(); path(ctx, [pp(0, -3), pp(64, 61), pp(0, 125), pp(-64, 61)], true); ctx.clip()
  if (T.tiles) { ctx.strokeStyle = 'rgba(92,72,56,.3)'; ctx.lineWidth = 1.2; for (let v = -30; v <= 50; v += 3.4) { path(ctx, [pp(-34, Math.max(-6, v)), pp(34, Math.max(-6, v))]); ctx.stroke(); path(ctx, [pp(v - 10, -6), pp(v - 10, 48)]); ctx.stroke() } }
  else for (let i = 0; i < 460; i++) { const a = rnd() * Math.PI * 2, q = 4 + rnd() * 25, x = Math.cos(a) * q, y = 18.4 + Math.sin(a) * q; if (y < Math.abs(x) + 1) continue; const o = pp(x, y); ctx.fillStyle = i % 2 ? 'rgba(90,48,20,.3)' : 'rgba(255,228,180,.35)'; ctx.fillRect(o[0], o[1], 2.6, 1.3) }
  ctx.restore()
  // Rumput dalam dengan motif masing-masing stadion.
  path(ctx, inset(0.8), true); ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(8,40,18,.55)'; ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = T.inn; ctx.fill()
  ctx.save(); ctx.clip()
  if (T.motif === 'sinar') for (let i = -5; i <= 5; i += 2) { const a = (i * 9 - 4.5) * (Math.PI / 180), b = (i * 9 + 4.5) * (Math.PI / 180); path(ctx, [pp(0, 0), pp(Math.sin(a) * 60, Math.cos(a) * 60), pp(Math.sin(b) * 60, Math.cos(b) * 60)], true); ctx.fillStyle = T.alt; ctx.fill() }
  else if (T.motif === 'kotak') for (const [k, c] of [[0.6, T.alt], [0.43, T.inn]] as const) { path(ctx, inset(k), true); ctx.fillStyle = c; ctx.fill() }
  else if (T.motif === 'awan') { ctx.fillStyle = T.alt; for (const [x, y, w] of [[-7, 26, 5], [-4, 26.6, 4], [-1.5, 26, 3.4], [8, 15, 4.4], [5, 14.4, 3.2]] as const) { path(ctx, ring(x, y, w * 0.62), true); ctx.fill() } }
  else {
    path(ctx, inset(0.5), true); ctx.fillStyle = T.alt; ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1
    // Lambang dibentangkan di atas tanah: tiap baris gambar menempati satu jarak dari home.
    if (motif) { const H = motif.height, wide = 12.4; for (let r = 0; r < H; r += 2) { const y0 = 29.4 - (r / H) * 19.6, a = project(-wide, y0), b = project(wide, y0), c = project(0, 29.4 - ((r + 2) / H) * 19.6); ctx.drawImage(motif, 0, r, motif.width, Math.min(2, H - r), a.x, a.y, b.x - a.x, c.y - a.y + 0.6) } }
  }
  ctx.restore()
  // Mound
  circle(0, 18.2, 3.1, 'rgba(8,40,18,.45)'); circle(0, 18.4, 2.9, T.dirt2); circle(0, 18.6, 2.55, T.mound); circle(0, 19.1, 1.4, tone(T.mound, 0.35)); path(ctx, [pp(-0.5, 18.5), pp(0.5, 18.5)]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6; ctx.lineCap = 'butt'; ctx.stroke()
  // Garis foul dan kotak pemukul
  ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'
  for (const s of [-1, 1]) { const f = polar(edge * s, fenceAt(edge)); path(ctx, [pp(s * 0.9, 0.9), pp(f.x, f.y)]); ctx.lineWidth = 3.4; ctx.stroke(); path(ctx, [pp(s * 0.8, -1.4), pp(s * 2.3, -1.4), pp(s * 2.3, 1.6), pp(s * 0.8, 1.6)], true); ctx.lineWidth = 2.6; ctx.stroke() }
  for (const b of [1, 2, 3]) { const p = BASE_POS[b]!, k = 1.05; path(ctx, [pp(p.x - k, p.y), pp(p.x, p.y - k), pp(p.x + k, p.y), pp(p.x + k, p.y - 0.35), pp(p.x, p.y - k - 0.35), pp(p.x - k, p.y - 0.35)], true); ctx.fillStyle = '#b9b0a4'; ctx.fill(); path(ctx, [pp(p.x, p.y - k), pp(p.x + k, p.y), pp(p.x, p.y + k), pp(p.x - k, p.y)], true); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fill() }
  path(ctx, [pp(-0.55, 0.55), pp(0.55, 0.55), pp(0.55, 0), pp(0, -0.55), pp(-0.55, 0)], true); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fill()
  // Tiang foul
  for (const s of [-1, 1]) { const f = polar(edge * s, fenceAt(edge)); path(ctx, [pp(f.x, f.y), pp(f.x, f.y, 13)]); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 4; ctx.stroke() }
  if (T.night) { const g = ctx.createRadialGradient(640, 420, 180, 640, 420, 860); g.addColorStop(0, 'rgba(10,14,50,0)'); g.addColorStop(1, 'rgba(10,14,50,.34)'); ctx.fillStyle = g; ctx.fillRect(PAINT.x, PAINT.y, PAINT.w, PAINT.h) }
}
/** Lampu dermaga di atas pagar: titik dasar untuk perayaan home run. */
export const LAMPS = [-32, -11, 11, 32].map((d) => { const p = polar(d, fenceAt(d) + 2); return { base: project(p.x, p.y, 3), top: project(p.x, p.y, 17) } })
