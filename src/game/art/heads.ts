import { backHead } from './backs'
import type { HeroId } from '../../data/players'
import { INK, disc, limb, path, shape, tone, type Ctx, type P } from './draw'

/** Kepala dari belakang, digambar vektor mengikuti kostum pada art-source/2.webp. Pusat (0,0), radius ~60. */
export function headBack(ctx: Ctx, hero: HeroId | null, color: string, skin: string): void {
  if (hero && backHead(ctx, hero, color, skin)) return
  disc(ctx, 0, 46, 24, 18, skin) // leher
  switch (hero) {
    case 'garuda':
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = -0.25 - i * 0.3; feather(ctx, s * 42, 14 - i * 10, s > 0 ? a : Math.PI - a, 56 - i * 3, 11, i % 2 ? '#f0bb35' : '#d99a1f') }
      dome(ctx, '#c4202b'); feather(ctx, 0, -30, -Math.PI / 2, 52, 14, '#f0bb35'); band(ctx, '#e8ad2b', 22, 13); gloss(ctx); break
    case 'maung':
      for (const s of [-1, 1]) { disc(ctx, s * 40, -44, 17, 17, '#ef8a1d'); disc(ctx, s * 40, -44, 8, 8, '#2a1a18', 0) }
      dome(ctx, '#ef8a1d'); stripes(ctx, '#2a1a18')
      ctx.beginPath(); for (let i = 0; i <= 10; i++) { const x = -58 + i * 11.6; ctx.lineTo(x, i % 2 ? 62 : 34) } ctx.closePath(); shape(ctx, '#fff4e2'); break
    case 'batik': cloth(ctx, '#7a4a22', '#e2b878'); knot(ctx, '#7a4a22', 0, 34); break
    case 'silat': cloth(ctx, '#26232e', '#c99a3f'); knot(ctx, '#26232e', 6, 30); limb(ctx, [[8, 36], [26, 62]], 10, '#26232e', 3); limb(ctx, [[4, 38], [-12, 66]], 10, '#26232e', 3); break
    case 'barong':
      for (let i = -3; i <= 3; i++) feather(ctx, i * 15, -34 + Math.abs(i) * 7, -Math.PI / 2 + i * 0.24, 40, 13, i % 2 ? '#d43b2f' : '#edb233')
      for (const s of [-1, 1]) disc(ctx, s * 58, 6, 15, 19, '#edb233')
      dome(ctx, '#3a1f1c'); band(ctx, '#edb233', -8, 14); band(ctx, '#2fa39b', 8, 7); break
    case 'komodo':
      for (let i = 0; i < 4; i++) feather(ctx, 0, -52 + i * 22, -Math.PI / 2, 22, 11, '#4c5a2a')
      dome(ctx, '#74833f'); ctx.strokeStyle = '#4c5a2a'; ctx.lineWidth = 3
      for (let y = -36; y < 40; y += 16) for (let x = -40; x <= 40; x += 16) { ctx.beginPath(); ctx.arc(x + ((y / 16) & 1 ? 8 : 0), y, 7, 0.2, Math.PI - 0.2); ctx.stroke() } break
    case 'betawi':
      for (let i = 0; i < 9; i++) { const a = -Math.PI + 0.25 + i * 0.33; limb(ctx, [[Math.cos(a) * 44, Math.sin(a) * 40 - 8], [Math.cos(a) * 96, Math.sin(a) * 92 - 8]], 8, ['#e64f8a', '#f2c53d', '#3aa6dd', '#69b84a'][i % 4]!, 3) }
      dome(ctx, '#3b3f7a'); band(ctx, '#cc2f35', -14, 16); band(ctx, '#f2c53d', -2, 5); break
    case 'gatotkaca':
      for (const s of [-1, 1]) { path(ctx, [[s * 34, 20], [s * 78, -22], [s * 60, -26], [s * 70, -52], [s * 36, -30]], true); shape(ctx, '#e8ad2b') }
      dome(ctx, '#23202b'); feather(ctx, 0, -46, -Math.PI / 2, 54, 18, '#23202b'); disc(ctx, 0, -58, 15, 8, '#e8ad2b'); band(ctx, '#e8ad2b', 6, 14); break
    case 'pocong':
      path(ctx, [[-20, -58], [-28, -92], [-8, -80], [2, -98], [12, -80], [30, -90], [20, -58]], true); shape(ctx, '#f2ead8')
      dome(ctx, '#f6f0e2'); limb(ctx, [[-14, -58], [14, -58]], 9, '#d9cdb2', 3); band(ctx, '#cf2630', -6, 9); band(ctx, '#ffffff', 3, 9); break
    case 'dayak':
      for (let i = -2; i <= 2; i++) feather(ctx, i * 12, -44, -Math.PI / 2 + i * 0.3, 58, 13, i % 2 ? '#2a2530' : '#f7f2e6')
      dome(ctx, '#38301f'); swirl(ctx, '#e9b936', '#c7352c'); break
    case 'papua':
      for (let i = -5; i <= 5; i++) feather(ctx, i * 7, -34, -Math.PI / 2 + i * 0.25, 68 - Math.abs(i) * 3, 12, i % 2 ? '#fff6d8' : '#f3d25a')
      dome(ctx, '#4b2a18'); band(ctx, '#8a5427', -6, 18); band(ctx, '#e9c46a', -6, 4); break
    case 'timnas': earFlap(ctx, '#cc2430'); dome(ctx, '#f4f2ee'); band(ctx, '#cc2430', 20, 26); ctx.beginPath(); ctx.moveTo(-50, -18); ctx.quadraticCurveTo(-50, -62, -30, -72); ctx.quadraticCurveTo(0, -80, 30, -72); ctx.quadraticCurveTo(50, -62, 50, -18); ctx.quadraticCurveTo(0, -4, -50, -18); shape(ctx, '#25222c'); gloss(ctx); break
    default:
      earFlap(ctx, tone(color, -0.12)); dome(ctx, color); ctx.beginPath(); ctx.ellipse(0, 26, 40, 14, 0, 0, Math.PI); ctx.strokeStyle = tone(color, -0.35); ctx.lineWidth = 4; ctx.stroke()
      gloss(ctx)
  }
}
/** Pantulan lampu pada helm keras. */
function gloss(ctx: Ctx): void {
  clipDome(ctx, () => {
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-17, -42, 19, 8, -0.42, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-42, -20, 5, 10, 0.35, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(2, -4, 50, 0.1, 1.1); ctx.stroke()
  })
}
/** Pelindung telinga dan ujung lidah helm di sisi yang menghadap pitcher. */
function earFlap(ctx: Ctx, c: string): void {
  path(ctx, [[44, -20], [76, -12], [72, 0], [50, 4]], true); shape(ctx, c)
  ctx.beginPath(); ctx.moveTo(30, 18); ctx.quadraticCurveTo(62, 14, 57, 40); ctx.quadraticCurveTo(48, 62, 28, 52); ctx.closePath(); shape(ctx, c)
}
function dome(ctx: Ctx, c: string): void {
  ctx.beginPath(); ctx.moveTo(-54, 34); ctx.bezierCurveTo(-68, -34, -40, -64, 0, -64); ctx.bezierCurveTo(40, -64, 68, -34, 54, 34); ctx.quadraticCurveTo(0, 60, -54, 34); ctx.closePath()
  const g = ctx.createRadialGradient(-18, -28, 8, 0, 0, 78); g.addColorStop(0, tone(c, 0.24)); g.addColorStop(0.55, c); g.addColorStop(1, tone(c, -0.3)); shape(ctx, g)
}
function clipDome(ctx: Ctx, fn: () => void): void { ctx.save(); ctx.beginPath(); ctx.moveTo(-54, 34); ctx.bezierCurveTo(-68, -34, -40, -64, 0, -64); ctx.bezierCurveTo(40, -64, 68, -34, 54, 34); ctx.quadraticCurveTo(0, 60, -54, 34); ctx.clip(); fn(); ctx.restore() }
function band(ctx: Ctx, c: string, y: number, h: number): void { clipDome(ctx, () => { ctx.beginPath(); ctx.moveTo(-70, y - 6); ctx.quadraticCurveTo(0, y + 14, 70, y - 6); ctx.strokeStyle = c; ctx.lineWidth = h; ctx.stroke() }) }
function stripes(ctx: Ctx, c: string): void { clipDome(ctx, () => { ctx.fillStyle = c; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = -38 + i * 20; path(ctx, [[s * 62, y - 6], [s * 14, y + 5], [s * 62, y + 7]], true); ctx.fill() } path(ctx, [[-7, -64], [0, -22], [7, -64]], true); ctx.fill() }) }
function cloth(ctx: Ctx, c: string, line: string): void {
  dome(ctx, c)
  clipDome(ctx, () => { ctx.strokeStyle = line; ctx.lineWidth = 2.6; for (let i = -7; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * 17 - 60, 50); ctx.quadraticCurveTo(i * 17, -10, i * 17 + 40, -70); ctx.stroke() } ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-62, 8); ctx.quadraticCurveTo(-8, 30, 62, -20); ctx.stroke() })
}
function knot(ctx: Ctx, c: string, x: number, y: number): void { disc(ctx, x, y, 17, 13, tone(c, 0.12)); disc(ctx, x, y, 5, 5, tone(c, -0.3), 0) }
function swirl(ctx: Ctx, a: string, b: string): void { clipDome(ctx, () => { ctx.lineWidth = 5; for (const s of [-1, 1]) { ctx.strokeStyle = a; ctx.beginPath(); ctx.arc(s * 26, -10, 15, 0, Math.PI * 1.6); ctx.stroke(); ctx.strokeStyle = b; ctx.beginPath(); ctx.arc(s * 26, -10, 6, 0, Math.PI * 1.8); ctx.stroke(); ctx.beginPath(); ctx.arc(s * 14, 24, 9, 1, 5); ctx.stroke() } }) }
export function feather(ctx: Ctx, x: number, y: number, a: number, len: number, w: number, c: string): void {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, -w / 2); ctx.quadraticCurveTo(len * 0.6, -w, len, 0); ctx.quadraticCurveTo(len * 0.6, w, 0, w / 2); ctx.closePath(); shape(ctx, c, 3); ctx.restore()
}
export const HERO_SKIN: Record<HeroId, string> = { timnas: '#efc2a0', garuda: '#efc2a0', maung: '#e2a777', batik: '#eebd96', barong: '#3a2a2c', komodo: '#8b8a4c', betawi: '#f0c7a6', gatotkaca: '#e3ab7d', pocong: '#eee5d2', dayak: '#c98a5c', papua: '#8f5b3a', silat: '#e0a878' }
export type { P }
