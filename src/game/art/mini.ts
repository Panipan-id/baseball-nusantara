import type { HeroId } from '../../data/players'
import { img } from '../assets'
import { clamp01, disc, ease, ik, lerp, limb, lp, path, shadow, shape, tone, type Ctx, type P } from './draw'
import { headBack } from './heads'
import { kitOf } from './kits'
import { cleat, drawHead, mitt, type Look } from './rig'

export type MiniAct = 'siap' | 'lari' | 'tangkap' | 'lempar' | 'luncur' | 'rayakan' | 'keluar'
export interface Mini {
  x: number; y: number; h: number; act: MiniAct; phase: number; dx: number; away: boolean; glove: boolean; helmet: boolean
  /** Arah lari menjauh (+) atau mendekat (-) kamera; menentukan seberapa menyamping langkahnya. */
  dy?: number
  /** Lemparan 0..1, bola lepas di 0,5. */
  k?: number
  /** Titik bola terhadap kaki, dalam piksel layar, untuk arah sarung tangan. */
  aim?: P
  /** Pelindung dada dan tulang kering catcher. */
  gear?: boolean
  /** Lari sambil mengangkat kepalan setelah home run. */
  joy?: boolean
}
/** Sendi satu karakter dalam satuan tinggi 120, kaki di (0,0). `1` = kiri layar, `2` = kanan layar. */
export interface MiniPose { hip: P; chest: P; head: P; h1: P; h2: P; f1: P; f2: P; tilt: number; k1: number; k2: number; e1: number; e2: number }
const JOINTS = ['hip', 'chest', 'head', 'h1', 'h2', 'f1', 'f2'] as const, NUMS = ['tilt', 'k1', 'k2', 'e1', 'e2'] as const
/** Rangkaian nilai [waktu, nilai] yang dihaluskan. */
const track = (k: number, pts: Array<[number, P]>): P => { let i = 1; while (i < pts.length - 1 && pts[i]![0] < k) i++; const a = pts[i - 1]!, b = pts[i]!; return lp(a[1], b[1], ease((k - a[0]) / (b[0] - a[0]))) }

export function miniPose(m: Mini): MiniPose {
  const dir = Math.sign(m.dx) || 1, si = Math.sin(m.phase), br = si * 1.1
  switch (m.act) {
    case 'lari': {
      const side = lerp(0.4, 1, clamp01(Math.abs(m.dx) / (Math.hypot(m.dx, m.dy ?? 0) || 1) * 1.25)), A = 23 * side
      // Telapak menapak saat bergerak ke belakang dan terangkat saat diayun ke depan.
      const foot = (p: number, o: number): P => [dir * A * Math.cos(p) + o * (1 - side) * 14, -Math.max(0, -Math.sin(p)) * 19]
      const bob = Math.abs(Math.cos(m.phase)) * 4.5, c = Math.cos(m.phase), hand = (v: number, o: number): P => [dir * (5 + 19 * v * side) + o * lerp(20, 9, side), -41 - bob - Math.max(0, v) * 11]
      return { hip: [0, -34 - bob], chest: [dir * 5 * side, -60 - bob], head: [dir * 8 * side, -57 - bob], tilt: dir * 0.09 * side, h1: hand(-c, -1), h2: m.joy ? [dir * 6 + 31, -98 - bob] : hand(c, 1), f1: foot(m.phase, -1), f2: foot(m.phase + Math.PI, 1), k1: dir, k2: dir, e1: -dir, e2: m.joy ? -1 : -dir }
    }
    case 'tangkap': {
      const s = m.h / 120, raw: P = m.aim ? [m.aim[0] / s, m.aim[1] / s] : [22, -92], dip = ease((raw[1] + 50) / 40)
      const c: P = [raw[0] * 0.12, lerp(-59, -44, dip)], dx = raw[0] - c[0], dy = raw[1] - c[1], q = Math.min(1, 45 / Math.max(1, Math.hypot(dx, dy))), h2: P = [c[0] + dx * q, c[1] + dy * q]
      return { hip: [0, lerp(-32, -22, dip)], chest: c, head: [c[0] * 1.3, c[1] + 3], tilt: 0, h1: [h2[0] - 13, h2[1] + 9], h2, f1: [-17, 0], f2: [17, 0], k1: -1, k2: 1, e1: dy < 0 ? 1 : -1, e2: dy < 0 ? -1 : 1 }
    }
    case 'lempar': {
      const k = m.k ?? 0.5
      return {
        hip: track(k, [[0, [-3, -32]], [0.35, [-5, -33]], [0.6, [6, -30]], [1, [2, -32]]]), chest: track(k, [[0, [-4, -58]], [0.35, [-8, -60]], [0.55, [7, -57]], [0.8, [11, -51]], [1, [3, -57]]]), head: track(k, [[0, [-3, -55]], [0.35, [-6, -57]], [0.55, [11, -54]], [0.8, [14, -48]], [1, [4, -54]]]), tilt: 0.16 * Math.sin(clamp01((k - 0.3) / 0.6) * Math.PI),
        h1: track(k, [[0, [-12, -46]], [0.2, [-34, -44]], [0.38, [-42, -78]], [0.5, [-24, -104]], [0.64, [16, -70]], [0.82, [24, -34]], [1, [-16, -36]]]), h2: track(k, [[0, [0, -46]], [0.35, [36, -66]], [0.6, [24, -50]], [1, [20, -38]]]),
        f1: track(k, [[0, [-14, 0]], [0.5, [-18, -1]], [0.72, [-20, -11]], [1, [-14, 0]]]), f2: track(k, [[0, [10, 0]], [0.2, [12, -12]], [0.42, [23, 1]], [1, [16, 0]]]), k1: -1, k2: 1, e1: -1, e2: 1,
      }
    }
    case 'luncur': return { hip: [-dir * 3, -11], chest: [-dir * 25, -27], head: [-dir * 27, -27], tilt: -dir * 0.32, h1: dir > 0 ? [-46, -8] : [-14, -44], h2: dir > 0 ? [14, -44] : [46, -8], f1: dir > 0 ? [16, -2] : [-40, -9], f2: dir > 0 ? [40, -9] : [-16, -2], k1: dir > 0 ? 1 : -0.2, k2: dir > 0 ? 0.2 : -1, e1: -1, e2: 1 }
    case 'rayakan': {
      const j = Math.abs(si), up = j * 13
      return { hip: [0, -31 - up], chest: [0, -58 - up], head: [0, -55 - up], tilt: 0.07 * Math.cos(m.phase), h1: [-37, -88 - up - j * 8], h2: [37, -88 - up - j * 8], f1: [-13 - j * 3, -up], f2: [13 + j * 3, -up * 0.8], k1: -0.5, k2: 0.5, e1: 1, e2: -1 }
    }
    case 'keluar': return { hip: [0, -33], chest: [0, -58 + br], head: [0, -50 + br], tilt: 0.1, h1: [-17, -35], h2: [17, -35], f1: [-12, 0], f2: [12, 0], k1: -0.3, k2: 0.3, e1: -1, e2: 1 }
    default: return m.glove
      ? { hip: [0, -28 + br * 0.5], chest: [0, -54 + br], head: [0, -51 + br], tilt: 0, h1: [-19, -29 + br * 0.6], h2: [20, -27 + br * 0.6], f1: [-17, 0], f2: [17, 0], k1: -0.7, k2: 0.7, e1: -1, e2: 1 }
      : { hip: [0, -33 + br * 0.4], chest: [0, -60 + br], head: [0, -57 + br], tilt: 0, h1: [-22, -37 + br], h2: [22, -37 + br], f1: [-12, 0], f2: [12, 0], k1: -0.3, k2: 0.3, e1: -1, e2: 1 }
  }
}
const mix = (a: MiniPose, b: MiniPose, k: number): MiniPose => { const o = { ...b }; for (const j of JOINTS) o[j] = lp(a[j], b[j], k); for (const n of NUMS) o[n] = lerp(a[n], b[n], k); return o }
/** Menyambung pose saat gerakan berganti, supaya karakter tidak melompat dari satu pose ke pose lain. */
export class Motion {
  private readonly now = new Map<string, { act: MiniAct; from: MiniPose | null; at: number; t: number; pose: MiniPose }>()
  constructor(private readonly span = 0.14) {}
  clear(): void { this.now.clear() }
  pose(id: string, m: Mini, t: number): MiniPose {
    const p = miniPose(m), l = this.now.get(id)
    if (!l || t < l.t) { this.now.set(id, { act: m.act, from: null, at: t, t, pose: p }); return p }
    if (l.act !== m.act) { l.act = m.act; l.from = l.pose; l.at = l.t }
    const k = (t - l.at) / this.span; l.t = t
    l.pose = l.from && k < 1 ? mix(l.from, p, ease(k)) : p
    return l.pose
  }
}
/** Wajah asli karakter kostum, dagu di (0,0). */
function heroFace(ctx: Ctx, hero: HeroId, color: string, skin: string, q: number): void {
  const im = img(`heroes/face-${hero}`)
  if (im) ctx.drawImage(im, (-im.width / 2) * q, -(im.height - 4) * q, im.width * q, im.height * q)
  else { ctx.save(); ctx.translate(0, -31); ctx.scale(0.5, 0.5); headBack(ctx, null, color, skin); ctx.restore() }
}
/** Helm keras di atas wajah aslinya. */
function helmet(ctx: Ctx, color: string, dir: number): void {
  ctx.beginPath(); ctx.moveTo(-28, -29); ctx.bezierCurveTo(-32, -66, -14, -74, 0, -74); ctx.bezierCurveTo(14, -74, 32, -66, 28, -29); ctx.quadraticCurveTo(0, -39, -28, -29); ctx.closePath()
  const g = ctx.createRadialGradient(-9, -60, 3, 0, -48, 38); g.addColorStop(0, tone(color, 0.34)); g.addColorStop(0.5, color); g.addColorStop(1, tone(color, -0.28)); shape(ctx, g, 3)
  ctx.beginPath(); ctx.roundRect(dir > 0 ? -31 : 21, -36, 10, 19, 5); shape(ctx, tone(color, -0.14), 2.5)
  ctx.beginPath(); ctx.moveTo(-26, -33); ctx.quadraticCurveTo(dir * 4, -45, 26, -33); ctx.quadraticCurveTo(dir * 9, -26, -26, -33); ctx.closePath(); shape(ctx, tone(color, -0.24), 2.5)
  ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(-11, -62, 8, 3.6, -0.5, 0, Math.PI * 2); ctx.fill()
}
/** Menggelapkan anggota badan di sisi jauh. */
function dim(ctx: Ctx, pts: P[], w: number): void { path(ctx, pts); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(24,12,34,.2)'; ctx.lineWidth = w; ctx.stroke() }
/** Karakter kecil di kamera lapangan, tinggi `h` piksel dengan kaki di (x,y). */
export function drawMini(ctx: Ctx, look: Look, m: Mini, pose: MiniPose = miniPose(m)): void {
  const s = m.h / 120, kit = kitOf(look), dir = Math.sign(m.dx) || 1, F = pose, side = m.act === 'lari' || m.act === 'luncur'
  const air = Math.min(0, Math.max(F.f1[1], F.f2[1]))
  ctx.save(); ctx.translate(m.x, m.y); shadow(ctx, m.act === 'luncur' ? -dir * 6 * s : 0, 0, (m.act === 'luncur' ? 44 : 29 + air * 0.5) * s, 8.5 * s); ctx.scale(s, s)
  // Sisi yang lebih jauh dari kamera digambar dulu dan sedikit lebih gelap.
  const near1 = (dir > 0) !== m.away
  const leg = (f: P, bend: number, o: number, far: boolean): void => {
    const h: P = [F.hip[0] + o * (side ? 3.5 : 7), F.hip[1]], an: P = [f[0], f[1] - 6], kn = lp(ik(h, an, 17, 17, -1), ik(h, an, 17, 17, 1), (1 - bend) / 2), cuff = lp(kn, an, look.hero ? clamp01(kit.crop + 0.15) : 0.5), pants = look.hero ? kit.pants(F.hip) : '#f3f1ee'
    limb(ctx, [kn, an], 7.5, look.hero ? kit.sock : tone(look.primary, -0.12), 2.8); limb(ctx, [h, kn, cuff], 12.5, pants, 3); if (far && side) dim(ctx, [h, kn, cuff], 12.5)
    if (m.gear) { limb(ctx, [lp(kn, an, 0.05), an], 9.5, tone(look.primary, -0.3), 2.5); disc(ctx, kn[0], kn[1], 6, 6, tone(look.primary, -0.1), 2.5) }
    const d = side ? dir : o, rot = side ? d * Math.min(0.8, -f[1] * 0.045) : 0
    if (look.hero) { ctx.save(); ctx.translate(f[0], f[1] - 1); ctx.rotate(rot); disc(ctx, 3.5 * d, -2, 10.5, 6, kit.shoe, 2.8); if (kit.sole) limb(ctx, [[3.5 * d - 7, 2.5], [3.5 * d + 7, 2.5]], 2, kit.sole, 0); ctx.restore() } else cleat(ctx, f[0], f[1] + 2, d, rot * d, 0.5)
  }
  const arm = (h: P, bend: number, o: number, far: boolean): void => {
    const a: P = [F.chest[0] + o * (side ? 9 : 14.5), F.chest[1] + 3], e = lp(ik(a, h, 15.5, 15.5, -1), ik(a, h, 15.5, 15.5, 1), (1 - bend) / 2), n = Math.min(1, kit.sleeve)
    limb(ctx, [a, e, h], 8, kit.arm, 2.8); if (n > 0) limb(ctx, [a, lp(a, e, n)], 11.5, kit.arms(F.chest), 2.8); if (kit.sleeve > 1) limb(ctx, [a, e, lp(e, h, 0.8)], 11, kit.arms(F.chest), 2.8)
    if (!look.hero) { ctx.lineCap = 'butt'; path(ctx, [lp(a, e, 0.68), lp(a, e, 0.94)]); ctx.strokeStyle = look.secondary; ctx.lineWidth = 11.5; ctx.stroke() }
    if (far && side) dim(ctx, [a, e, h], 8)
    if (o > 0 && m.glove) mitt(ctx, h[0], h[1], h[1] < F.chest[1] ? 0 : 0.3, 0.6); else disc(ctx, h[0], h[1], 5.6, 5.4, look.hero ? kit.glove : look.skin, 2.8)
  }
  const L = (n1: boolean): void => (n1 ? leg(F.f1, F.k1, -1, !near1) : leg(F.f2, F.k2, 1, near1)), A = (n1: boolean): void => (n1 ? arm(F.h1, F.e1, -1, !near1) : arm(F.h2, F.e2, 1, near1))
  L(!near1); L(near1)
  // Tangan yang terangkat melewati wajah digambar paling depan.
  const front = (n1: boolean): boolean => (n1 ? F.h1 : F.h2)[1] < F.chest[1] - 6 || (side && n1 === near1) || (m.act === 'lempar' && n1 && (m.k ?? 0) > 0.5)
  for (const n of [!near1, near1]) if (!front(n)) A(n)
  const [cx, cy] = F.chest, [hx, hy] = F.hip, w = side ? 14 : 18
  if (kit.skirt) { path(ctx, [[hx - 13, hy - 2], [hx - 17, hy + 15], [hx + 17, hy + 15], [hx + 13, hy - 2]], true); shape(ctx, kit.skirt(F.hip), 3); limb(ctx, [[hx - 15, hy + 14], [hx + 15, hy + 14]], 3, kit.hem, 0) }
  ctx.beginPath(); ctx.moveTo(hx - 13, hy + 3); ctx.lineTo(cx - w, cy - 1); ctx.quadraticCurveTo(cx, cy - 9, cx + w, cy - 1); ctx.lineTo(hx + 13, hy + 3); ctx.closePath(); shape(ctx, kit.top(F.chest), 3)
  ctx.save(); ctx.clip()
  if (!look.hero && !m.away) { ctx.strokeStyle = look.secondary; ctx.lineWidth = 4; path(ctx, [[cx + (side ? dir * 6 : 0), cy - 8], [hx + (side ? dir * 5 : 0), hy + 4]]); ctx.stroke() }
  if (m.away) { ctx.fillStyle = kit.number ?? look.secondary; ctx.font = '400 17px "Lilita One"'; ctx.textAlign = 'center'; ctx.fillText(look.number, (cx + hx) / 2, (cy + hy) / 2 + 7) }
  ctx.fillStyle = 'rgba(24,12,34,.17)'; path(ctx, [[cx + 7, cy - 12], [cx + 30, cy - 12], [hx + 30, hy + 9], [hx + 5, hy + 9]], true); ctx.fill(); ctx.restore()
  if (m.gear && !m.away) { const c = tone(look.primary, -0.3); ctx.beginPath(); ctx.roundRect(cx - 14, cy - 3, 28, hy - cy + 1, 8); shape(ctx, c, 2.8); ctx.strokeStyle = look.secondary; ctx.lineWidth = 2; for (const y of [6, 12, 18]) { path(ctx, [[cx - 10, cy + y], [cx + 10, cy + y]]); ctx.stroke() } }
  limb(ctx, [[hx - 11.5, hy + 2], [hx + 11.5, hy + 2]], 3.6, look.hero ? kit.belt : '#2b2831', 2.2); if (!m.away) { ctx.fillStyle = look.hero ? kit.trim : '#cfd2d8'; ctx.fillRect(hx - 3, hy, 6, 5) }

  ctx.save(); ctx.translate(F.head[0], F.head[1]); ctx.rotate(F.tilt)
  if (look.hero) { if (m.away) { ctx.translate(0, -30); ctx.scale(0.48, 0.48); headBack(ctx, look.hero, look.primary, look.skin) } else heroFace(ctx, look.hero, look.primary, look.skin, 0.375) }
  else if (m.away) { if (m.helmet) { ctx.translate(0, -31); ctx.scale(0.46, 0.46); headBack(ctx, null, look.primary, look.skin) } else drawHead(ctx, look.back ? { ...look, head: look.back } : look, 0, 0, 0.55) }
  else if (m.helmet) { ctx.save(); ctx.beginPath(); ctx.rect(-27, -46, 54, 60); ctx.clip(); drawHead(ctx, look, 0, 0, 0.55); ctx.restore(); helmet(ctx, look.primary, dir) }
  else drawHead(ctx, look, 0, 0, 0.55)
  ctx.restore()
  for (const n of [!near1, near1]) if (front(n)) A(n)
  ctx.restore()
}
/** Debu di kaki. `k` 0..1 memudar. */
export function dust(ctx: Ctx, x: number, y: number, r: number, k: number, dir = 0): void {
  if (k <= 0 || k >= 1) return
  ctx.save(); ctx.globalAlpha = 0.75 * (1 - k)
  for (let i = 0; i < 5; i++) { const a = i * 1.9, q = r * (0.35 + (i % 3) * 0.13) * (0.6 + k * 0.7); disc(ctx, x - dir * r * (0.5 + i * 0.45) * (0.5 + k) + Math.cos(a) * r * 0.25 * k, y - q * 0.6 - k * r * (0.3 + (i % 2) * 0.35), q, q * 0.8, i % 2 ? '#f0d2a0' : '#e2b87c', 0) }
  ctx.restore()
}
