import type { HeroId } from '../../data/players'
import { img } from '../assets'
import { INK, disc, path, shape, tone, type Ctx } from './draw'
import { kitOf } from './kits'
import type { Look } from './rig'

/** Penutup wajah, dalam piksel sprite dengan x=0 di sumbu kepala. y: tepi atas di samping dan di tengah. */
interface Shell { by: number; side: number; mid: number; w: number; wb: number; fill: string; hair?: boolean; draw: (c: Ctx, s: Shell) => void }
/** Rambut: helai melengkung dari ubun-ubun dengan kilau tipis. Ujungnya berumbai lewat `hair` pada penutup. */
const strands = (c: Ctx, s: Shell, col: string, shine: string): void => {
  const h = s.by - s.side; c.lineCap = 'round'
  for (const [x, a, w, k] of [[-0.7, -0.2, 3, col], [-0.42, -0.16, 3.5, col], [-0.24, -0.05, 2.5, shine], [-0.08, 0.02, 3.5, col], [0.2, 0.09, 3.5, col], [0.36, 0.12, 2.5, shine], [0.54, 0.18, 3, col], [0.78, 0.16, 3, col]] as const) { c.beginPath(); c.moveTo(x * s.w * 0.6, s.side + h * 0.12); c.quadraticCurveTo((x + a) * s.w * 0.95, s.side + h * 0.45, x * s.w * 0.9, s.side + h * (k === shine ? 0.6 : 0.95)); c.strokeStyle = k; c.lineWidth = w; c.stroke() }
}
/** Isi penutup dengan ubin kain dari sprite. */
const fabric = (c: Ctx, id: string): void => { const im = img(`heroes/kain-${id}`), p = im && c.createPattern(im, 'repeat'); if (p) { c.fillStyle = p; c.fillRect(-100, 0, 200, 260) } }
const arc = (c: Ctx, y: number, dip: number, w: number, col: string, lw: number): void => { c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(0, y + dip, w, y); c.strokeStyle = col; c.lineWidth = lw; c.stroke() }
const ridge = (c: Ctx, y0: number, y1: number, n: number, w: number, col: string): void => { for (let i = n - 1; i >= 0; i--) { const y = y0 + ((y1 - y0) * i) / n, h = ((y1 - y0) / n) * 1.5; path(c, [[-w, y], [0, y - h * 0.42], [w, y], [w * 0.7, y + h * 0.5], [0, y + h * 0.72], [-w * 0.7, y + h * 0.5]], true); shape(c, i % 2 ? tone(col, -0.12) : col, 2) } }
const SHELL: Record<HeroId, Shell> = {
  timnas: { by: 200, side: 104, mid: 97, w: 80, wb: 58, fill: '#f3f1ee', draw: (c, s) => { path(c, [[-33, 90], [33, 90], [40, 210], [-40, 210]], true); c.fillStyle = '#cf2a2c'; c.fill(); for (const e of [-1, 1]) { c.beginPath(); c.moveTo(e * 84, 122); c.quadraticCurveTo(e * 60, 150, e * 62, 212); c.lineTo(e * 90, 212); c.closePath(); c.fillStyle = '#b8242a'; c.fill() } arc(c, s.by - 16, 16, 80, '#2a262c', 9) } },
  garuda: { by: 198, side: 58, mid: 40, w: 64, wb: 54, fill: '#bf2229', draw: (c, s) => { for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const y = 78 + i * 28; c.beginPath(); c.moveTo(e * 70, y - 16); c.quadraticCurveTo(e * 34, y - 6, e * 20, y + 20); c.quadraticCurveTo(e * 50, y + 14, e * 70, y + 8); c.closePath(); shape(c, i % 2 ? '#c8922c' : '#deaa3c', 2) } ridge(c, 48, 186, 6, 17, '#e6b445'); arc(c, s.by - 6, 12, 70, '#c8922c', 13) } },
  maung: { by: 192, side: 58, mid: 50, w: 66, wb: 52, fill: '#e8862a', draw: (c) => { c.fillStyle = '#2a1a18'; for (const e of [-1, 1]) for (let i = 0; i < 5; i++) { const y = 74 + i * 20; c.beginPath(); c.moveTo(e * 70, y - 6); c.quadraticCurveTo(e * 40, y + 2, e * 16, y + 9); c.quadraticCurveTo(e * 44, y + 9, e * 70, y + 5); c.fill() } path(c, [[-5, 48], [0, 158], [5, 48]], true); c.fill(); c.fillStyle = '#f4efe8'; c.beginPath(); c.moveTo(-90, 220); c.lineTo(-90, 150); c.quadraticCurveTo(-58, 158, -46, 176); c.quadraticCurveTo(-24, 170, 0, 184); c.quadraticCurveTo(24, 170, 46, 176); c.quadraticCurveTo(58, 158, 90, 150); c.lineTo(90, 220); c.fill(); c.strokeStyle = '#b9aea6'; c.lineWidth = 2.5; for (const x of [-52, -34, -14, 14, 34, 52]) { c.beginPath(); c.moveTo(x, 178); c.quadraticCurveTo(x * 1.02, 188, x * 0.9, 198); c.stroke() } } },
  batik: { by: 176, side: 90, mid: 72, w: 80, wb: 58, fill: '#7a4c26', draw: (c, s) => { fabric(c, 'batik'); arc(c, s.by - 7, 13, 74, '#4e2f1a', 12); for (const [a, b, d] of [[96, 150, 30], [150, 100, 34]] as const) { c.beginPath(); c.moveTo(-86, a); c.quadraticCurveTo(0, (a + b) / 2 + d, 86, b); c.strokeStyle = INK; c.lineWidth = 3; c.stroke() } } },
  barong: { by: 206, side: 92, mid: 84, w: 66, wb: 56, fill: '#2b2529', hair: true, draw: (c, s) => { strands(c, s, '#171318', '#4d4349'); arc(c, 92, -14, 72, INK, 15); arc(c, 92, -14, 72, '#d9a236', 9) } },
  komodo: { by: 196, side: 66, mid: 22, w: 73, wb: 60, fill: '#77794a', draw: (c) => { fabric(c, 'komodo'); ridge(c, 44, 190, 6, 13, '#8f9058') } },
  betawi: { by: 214, side: 146, mid: 134, w: 66, wb: 54, fill: '#33509a', hair: true, draw: (c, s) => strands(c, s, '#22376f', '#5a7cc8') },
  gatotkaca: { by: 222, side: 156, mid: 158, w: 56, wb: 48, fill: '#2a2527', hair: true, draw: (c, s) => { strands(c, s, '#141113', '#4a4143') } },
  pocong: { by: 238, side: 146, mid: 150, w: 80, wb: 50, fill: '#eee8db', draw: (c) => { c.strokeStyle = '#b9ae98'; c.lineWidth = 3; for (const y of [168, 188, 208, 226]) { c.beginPath(); c.moveTo(-84, y - 10); c.quadraticCurveTo(y % 40 ? 26 : -26, y + 12, 84, y - 6); c.stroke() } } },
  dayak: { by: 238, side: 116, mid: 82, w: 77, wb: 62, fill: '#2b2420', draw: (c, s) => { fabric(c, 'dayak'); path(c, [[-9, 84], [9, 84], [6, 226], [-6, 226]], true); c.fillStyle = '#b5262a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke(); arc(c, s.by - 14, 14, 86, INK, 17); arc(c, s.by - 14, 14, 86, '#b5262a', 11) } },
  papua: { by: 218, side: 112, mid: 88, w: 78, wb: 60, fill: '#4e3020', hair: true, draw: (c, s) => { strands(c, s, '#36211a', '#6b4530'); for (const [y, h, col] of [[118, 34, '#7d4a28'], [104, 5, '#efe2c4'], [134, 5, '#efe2c4']] as const) arc(c, y, 12, 88, col, h); c.strokeStyle = '#3c2417'; c.lineWidth = 3; for (let x = -75; x <= 75; x += 10) { const y = 124 - (x * x) / 900; path(c, [[x, y - 13], [x, y + 10]]); c.stroke() } } },
  silat: { by: 176, side: 92, mid: 88, w: 64, wb: 50, fill: '#26232a', hair: true, draw: (c, s) => strands(c, s, '#141216', '#45404b') },
}
/** Kepala tampak belakang dari sprite aslinya. Mengembalikan false bila gambarnya belum siap. */
export function backHead(ctx: Ctx, hero: HeroId, color: string, skin: string): boolean {
  const im = img(`heroes/back-${hero}`), s = SHELL[hero]
  if (!im) return false
  const q = 0.78
  ctx.save(); ctx.translate(0, 62); ctx.scale(q, q); ctx.translate(0, -s.by)
  disc(ctx, 0, s.by + 4, 20, 18, hero === 'barong' || hero === 'komodo' ? kitOf({ hero, primary: color, skin } as Look).arm : skin)
  ctx.drawImage(im, -im.width / 2, 0)
  const top = (): void => { ctx.moveTo(-s.w, s.side); ctx.quadraticCurveTo(0, s.mid * 2 - s.side, s.w, s.side) }, rest = (): void => {
    if (s.hair) { ctx.quadraticCurveTo(s.w + 7, s.side + (s.by - s.side) * 0.6, s.wb + 7, s.by - 2); for (let i = 1; i <= 10; i++) { const x = s.wb + 7 - (i * (s.wb + 7)) / 5; ctx.lineTo(x, i % 2 ? s.by - 13 : s.by + 7 - Math.abs(x) * 0.12) } ctx.quadraticCurveTo(-s.w - 7, s.side + (s.by - s.side) * 0.6, -s.w, s.side); return }
    ctx.bezierCurveTo(s.w + 4, s.side + (s.by - s.side) * 0.55, s.wb + 10, s.by - 6, s.wb * 0.7, s.by); ctx.quadraticCurveTo(0, s.by + 9, -s.wb * 0.7, s.by); ctx.bezierCurveTo(-s.wb - 10, s.by - 6, -s.w - 4, s.side + (s.by - s.side) * 0.55, -s.w, s.side) }
  ctx.save(); ctx.beginPath(); top(); rest(); ctx.closePath(); ctx.fillStyle = s.fill; ctx.fill(); ctx.clip(); s.draw(ctx, s)
  // Bayangan sisi dan kilau yang sama dengan gaya sprite.
  const g = ctx.createLinearGradient(-s.w, 0, s.w, 0); g.addColorStop(0, 'rgba(20,10,20,.22)'); g.addColorStop(0.2, 'rgba(255,255,255,.1)'); g.addColorStop(0.62, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(20,10,20,.34)'); ctx.fillStyle = g; ctx.fillRect(-s.w - 12, 0, s.w * 2 + 24, s.by + 20)
  ctx.restore()
  ctx.beginPath(); ctx.moveTo(s.w, s.side + 4); rest(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke()
  if (hero === 'silat') { for (const e of [-1, 1]) { path(ctx, [[0, 104], [e * 26, 134], [e * 16, 150], [e * 5, 136]], true); shape(ctx, '#2f2b34', 3) } disc(ctx, 0, 103, 14, 11, '#3a3540', 3) }
  ctx.restore(); return true
}
