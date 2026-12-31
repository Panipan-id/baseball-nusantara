import type { HeroId } from '../../data/players'
import { INK, clamp01, disc, ease, ik, lerp, limb, lp, path, shadow, shape, tone, type Ctx, type P } from './draw'
import { headBack } from './heads'
import { kitOf } from './kits'

export interface Look { primary: string; secondary: string; skin: string; hero: HeroId | null; helm?: HeroId; gloves?: HeroId; shoes?: HeroId; head: CanvasImageSource | null; /** Kepala tampak belakang dengan ukuran yang sama. */ back?: CanvasImageSource | null; headW: number; headH: number; headCx: number; number: string }

export interface BatterPose {
  /** Waktu ms sejak ayunan ditekan; null bila belum mengayun. */
  swing: number | null
  /** 0..1 berat badan ke kaki belakang selama ancang-ancang pitcher. */
  load: number
  /** 0..1 langkah kaki depan saat bola datang. */
  stride: number
  /** Titik kontak dalam koordinat lokal pemukul tangan kanan. */
  target: P
  idle: number
  /** Ayunan kosong: badan terbawa putaran dan kepala tertunduk. */
  miss?: boolean
}
const BAT_L = 178, SWEET = 0.74, LEAD = 80, FOLLOW = 330, REST = 190, RETURN = 400
/** Lama satu ayunan penuh sampai kembali ke posisi siap. */
export const SWING_MS = LEAD + FOLLOW + REST + RETURN
const TAU = Math.PI * 2, READY = -2.35
const bez = (a: P, b: P, c: P, k: number): P => lp(lp(a, b, k), lp(b, c, k), k)

/** Tubuh, tangan, dan bat pada satu saat. Murni, sehingga jejak ayunan memakai lintasan yang sama dengan bat. */
export function batterFrame(pose: BatterPose, s: number | null): { hips: P; chest: P; hand: P; dir: P; yaw: number; turn: number; hipTurn: number; act: number; f: number; back: number; cock: number; load: number; plant: number; shift: number } {
  const k = s == null ? 0 : ease(s / LEAD), hipK = s == null ? 0 : ease(s / (LEAD * 0.78)), f0 = s == null ? 0 : clamp01((s - LEAD) / FOLLOW), f = 1 - (1 - f0) ** 2.2
  const back = s == null ? 0 : ease((s - LEAD - FOLLOW - REST) / RETURN), act = k * (1 - back), load = pose.load * (1 - k), plant = Math.max(pose.stride, k) * (1 - back), cock = Math.max(load, pose.stride * (1 - k))
  const breathe = s == null ? Math.sin(pose.idle / 420) * 2.2 * (1 - cock) : 0, [tx, ty] = pose.target
  // Bat mengikuti tinggi datang bola: menukik untuk bola rendah, mendatar atau naik untuk bola tinggi.
  const phi = Math.max(-0.42, Math.min(0.5, (ty + 178) / 210)), reach = BAT_L * SWEET, handC: P = [tx - Math.cos(phi) * reach, ty - Math.sin(phi) * reach]
  const shift = Math.max(-22, Math.min(96, handC[0] - 80)) * act, crouch = Math.max(0, Math.min(36, (handC[1] + 176) * 0.42)) * act * (1 - f * 0.6)
  const miss = pose.miss ? ease((f0 - 0.35) / 0.5) * (1 - back) : 0, wobble = pose.miss && s != null ? Math.sin((s - LEAD) / 70) * 5 * miss * (1 - f0 * 0.5) : 0
  // Berat pindah ke kaki belakang, lalu didorong ke depan. Pinggul mendahului bahu.
  const sway = -17 * load - 5 * pose.stride * (1 - k) + shift + 10 * hipK * (1 - back)
  const hips: P = [sway * 0.66, -114 + 5 * cock + crouch * 0.72 + breathe * 0.4 + 6 * miss], chest: P = [2 + sway - 6 * f * (1 - back) + wobble, -190 + 6 * cock + crouch + breathe + 9 * miss]
  const coil = -0.32 - 0.38 * cock, turn = lerp(lerp(coil, 1.2, k), 2.15, f), hipTurn = lerp(lerp(-0.2 - 0.25 * load, 1.35, hipK), 1.6, f)
  const ready: P = [-60 - 11 * cock + breathe * 0.4, -200 - 9 * cock + breathe], wag = s == null ? Math.sin(pose.idle / 300) * 0.06 * (1 - cock) : 0
  let hand: P = ready, yaw = READY, el = 1.2 + wag - 0.16 * cock
  const el0 = el
  if (s != null && s <= LEAD) {
    // Tangan turun lewat dekat badan, kepala bat tertinggal lalu menyusul.
    const q = clamp01(s / LEAD), whip = q ** 1.7
    hand = bez(ready, [chest[0] - 2, chest[1] + 26 + crouch * 0.4], handC, ease(q)); yaw = lerp(READY, 0, whip); el = lerp(el0, -phi, ease(q * 1.12) * 0.5 + whip * 0.5)
  } else if (s != null) {
    const end: P = [chest[0] - 54, chest[1] - 4]
    hand = bez(handC, [chest[0] + 40, chest[1] - 50], end, 1 - (1 - f) ** 1.9); yaw = lerp(0, 5.15, f); el = f < 0.6 ? lerp(-phi, 0.42, f / 0.6) : lerp(0.42, -0.62, ease((f - 0.6) / 0.4))
    if (back > 0) { hand = lp(hand, ready, back); yaw = lerp(5.15, TAU + READY, back); el = lerp(-0.62, el0, back) }
  }
  return { hips, chest, hand, dir: [Math.cos(el) * Math.cos(yaw), -(Math.sin(el) + Math.cos(el) * Math.sin(yaw) * 0.4)], yaw, turn: lerp(turn, coil, back), hipTurn: lerp(hipTurn, -0.2, back), act, f: f * (1 - back), back, cock, load, plant, shift }
}
/** Titik tengah barrel. Pada saat kontak selalu tepat di `target`. */
export const barrelAt = (pose: BatterPose, s: number): P => { const { hand, dir } = batterFrame(pose, s); return [hand[0] + dir[0] * BAT_L * SWEET, hand[1] + dir[1] * BAT_L * SWEET] }

/** Pemukul dilihat dari belakang. Kaki di (0,0), tangan kanan; kidal dicerminkan pemanggil lewat `mirror`. */
export function drawBatter(ctx: Ctx, look: Look, pose: BatterPose, bat: CanvasImageSource | null, mirror: boolean): void {
  const s = pose.swing, F = batterFrame(pose, s), { hips, chest, hand, dir, yaw, act, f, back, load, plant, shift } = F
  const kick = load * (1 - plant), away = Math.abs(Math.sin(F.turn)), hipAway = clamp01(Math.sin(F.hipTurn))

  // Kaki: depan terangkat, melangkah, lalu menapak sebelum kontak. Belakang berputar pada ujung sepatu.
  const step = 14 * plant + Math.max(-8, shift * 0.42) - 12 * kick, front: P = [42 + step, -24 - 4 * plant], lift = 40 * kick + 12 * Math.sin(Math.PI * clamp01(plant)) * (s == null ? 1 : 0)
  const rear: P = [-32 + 10 * act + Math.max(0, shift - 40) * 0.25, 0], heel = 17 * hipAway * act
  shadow(ctx, (front[0] + rear[0]) / 2 + 2, -10, 74 + step * 0.4, 21, 0.2); shadow(ctx, front[0] + 6, front[1] + 1, 30 - lift * 0.25, 8, 0.3); shadow(ctx, rear[0] + 5, 1, 32, 9, 0.3)
  const kit = kitOf(look), SHADE = 'rgba(24,12,34,.17)', cloth = kit.top(chest), leggings = kit.pants(hips)
  const leg = (hip: P, foot: P, up: number, tip: number, z: number, open: number): void => {
    const toe = lerp(8, 2, open), ankle: P = [foot[0] - tip * 0.3, foot[1] - 15 * z - up - tip], knee = ik(hip, ankle, 54 * z * z, 56 * z * z, -1), w = 25 * z
    limb(ctx, [lp(knee, ankle, 0.2), ankle], w * 0.62, kit.sock, 4, SHADE)
    limb(ctx, [hip, knee, lp(knee, ankle, kit.crop)], w, leggings, 4, SHADE)
    if (kit.stripe) limb(ctx, [hip, lp(knee, ankle, kit.crop)], 3, kit.stripe, 0)
    ctx.save(); ctx.translate(foot[0] + toe, foot[1] - up); ctx.rotate(tip * 0.028 + up * 0.004); const fw = lerp(26, 21, open) * z, y0 = -tip * 0.32
    if (kit.sole) disc(ctx, 0, -3 + y0, fw + 1, 7 * z, kit.sole)
    ctx.beginPath(); ctx.moveTo(-fw + 1, -4 + y0); ctx.bezierCurveTo(-fw - 1, -30 * z + y0, -4, -31 * z + y0, 3, -24 * z + y0); ctx.bezierCurveTo(10, -19 * z + y0, fw + 1, -17 * z + y0, fw, -4 + y0); ctx.closePath(); shape(ctx, kit.shoe, 3.5)
    ctx.save(); ctx.clip(); ctx.fillStyle = SHADE; ctx.fillRect(-fw - 2, -34 + y0, fw * 0.62, 40); ctx.restore()
    if (kit.lace) for (const o of [0, 6]) limb(ctx, [[-2 + o, -21 * z + o * 0.5 + y0], [6 + o, -17 * z + o * 0.4 + y0]], 2.6, kit.lace, 0)
    ctx.restore()
  }
  leg([hips[0] + 13, hips[1] + 4], front, lift, 0, 0.88, hipAway * 0.5)
  leg([hips[0] - 12, hips[1] + 5], rear, 0, heel, 1, hipAway)

  // Bahu berputar bersama badan: bahu depan menjauh dari kamera saat siap, mendekat saat ayunan selesai.
  const sn = Math.sin(F.turn), cs = Math.cos(F.turn), shL: P = [chest[0] - 35 * sn, chest[1] + 5 - 7 * cs], shR: P = [chest[0] + 35 * sn, chest[1] + 5 + 7 * cs]
  const far = s != null && s > LEAD && back === 0 && yaw > 0.3 && yaw < 3.55, wrap = f > 0 && !far && yaw >= 3.55 && back < 0.5
  const sleeve = (sh: P, bend: 1 | -1): void => {
    const elbow = ik(sh, hand, 46, 46, bend)
    limb(ctx, [sh, elbow, hand], 14, kit.arm, 4, SHADE)
    if (kit.sleeve > 0) { const q = kit.sleeve > 1 ? [sh, elbow, lp(elbow, hand, 0.6)] as P[] : [sh, lp(sh, elbow, kit.sleeve)] as P[], e = q[q.length - 1]!, b = lp(q[q.length - 2]!, e, 0.86); limb(ctx, q, 21, kit.arms(chest), 4, SHADE); limb(ctx, [b, e], 21, kit.trim, 0) }
    if (kit.pad) { disc(ctx, sh[0], sh[1] - 3, 17, 14, kit.pad); disc(ctx, sh[0], sh[1] - 1, 9, 7, tone(kit.pad, 0.25), 0) }
    limb(ctx, [lp(elbow, hand, 0.72), lp(elbow, hand, 0.8)], 15, kit.cuff, 3.5)
  }
  // Kedua tangan tetap di gagang.
  const grip = (): void => { const n = Math.hypot(dir[0], dir[1]) || 1; drawBat(ctx, bat, hand, dir, mirror); for (const o of [-6, 8]) { const x = hand[0] + (dir[0] / n) * o, y = hand[1] + (dir[1] / n) * o; disc(ctx, x, y, 11.5, 11, kit.glove, 3.5); limb(ctx, [[x - 5, y - 4], [x + 5, y - 5]], 4, kit.knuckle, 0); limb(ctx, [[x - 5, y + 2], [x + 5, y + 1]], 4, kit.knuckle, 0) } }
  const front3 = act > 0.45 && !wrap
  if (s != null && !wrap) smear(ctx, pose, s)
  if (far) { sleeve(shL, 1); sleeve(shR, 1); grip() } else sleeve(wrap ? shR : shL, front3 || wrap ? 1 : -1)

  // Badan
  const w1 = lerp(27, 36, away), w0 = lerp(24, 29, hipAway)
  ctx.beginPath(); ctx.moveTo(hips[0] - w0, hips[1] + 6)
  ctx.quadraticCurveTo(hips[0] - w0 - 4, lerp(hips[1], chest[1], 0.5), chest[0] - w1, chest[1]); ctx.quadraticCurveTo(chest[0], chest[1] - 22, chest[0] + w1, chest[1])
  ctx.quadraticCurveTo(hips[0] + w0 + 5, lerp(hips[1], chest[1], 0.5), hips[0] + w0, hips[1] + 6); ctx.closePath()
  shape(ctx, cloth)
  // Kain, panel, dan nomor ikut berputar dengan badan.
  const num = Math.max(-0.5, Math.min(0.5, (1.35 - F.turn) * 0.32)) * (F.turn < 1.35 ? 1 : 0.9), tug = 10 * act * (1 - f), midY = lerp(chest[1], hips[1], 0.56)
  ctx.save(); ctx.clip()
  if (kit.low) { ctx.beginPath(); ctx.moveTo(chest[0] - 60, midY + tug * 0.4); ctx.quadraticCurveTo(lerp(hips[0], chest[0], 0.5), midY + 5, chest[0] + 60, midY - tug * 0.4); ctx.lineTo(hips[0] + 60, hips[1] + 12); ctx.lineTo(hips[0] - 60, hips[1] + 12); ctx.closePath(); ctx.fillStyle = kit.low; ctx.fill(); ctx.strokeStyle = 'rgba(24,12,34,.35)'; ctx.lineWidth = 2; ctx.stroke() }
  if (kit.panel) { ctx.strokeStyle = kit.panel; ctx.lineWidth = 5; for (const e of [-1, 1]) { const o = -num * 0.35; ctx.beginPath(); ctx.moveTo(chest[0] + (e * 0.82 + o) * w1, chest[1] - 14); ctx.quadraticCurveTo(hips[0] + (e * 0.9 + o) * (w0 + 1), lerp(hips[1], chest[1], 0.5), hips[0] + (e * 0.9 + o) * w0, hips[1] + 8); ctx.stroke() } }
  const g = ctx.createLinearGradient(chest[0] - w1, 0, chest[0] + w1, 0); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(0.72, 'rgba(24,12,34,.06)'); g.addColorStop(0.74, 'rgba(24,12,34,.24)'); g.addColorStop(1, 'rgba(24,12,34,.3)'); ctx.fillStyle = g; ctx.fillRect(chest[0] - 90, chest[1] - 40, 180, 180)
  ctx.globalAlpha = 0.24; ctx.strokeStyle = INK; ctx.lineWidth = 2.5
  for (const e of [0, 9]) { ctx.beginPath(); ctx.moveTo(hips[0] - w0, hips[1] - 10 - e + tug); ctx.quadraticCurveTo(hips[0], hips[1] - 2 - e, hips[0] + w0 * 0.3, hips[1] - 5 - e); ctx.stroke() }
  ctx.restore()
  if (kit.skirt) {
    const b = hips[1] + 40 - 6 * act, sw = 5 * act
    ctx.beginPath(); ctx.moveTo(hips[0] - w0, hips[1] + 4); ctx.lineTo(hips[0] - w0 - 9 - sw, b); ctx.quadraticCurveTo(hips[0], b + 9, hips[0] + w0 + 9, b - 3); ctx.lineTo(hips[0] + w0, hips[1] + 4); ctx.closePath(); shape(ctx, kit.skirt(hips))
    ctx.save(); ctx.clip(); ctx.strokeStyle = kit.hem; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(hips[0] - w0 - 12 - sw, b); ctx.quadraticCurveTo(hips[0], b + 9, hips[0] + w0 + 12, b - 3); ctx.stroke(); ctx.fillStyle = SHADE; ctx.fillRect(hips[0] + w0 * 0.4, hips[1], 60, 60); ctx.restore()
  }
  limb(ctx, [[hips[0] - w0 + 4, hips[1] + 5], [hips[0] + w0 - 4, hips[1] + 5]], 8, kit.belt, 3.5)
  if (kit.loops) for (const o of [-0.6, 0, 0.6]) limb(ctx, [[hips[0] + o * w0, hips[1] + 2], [hips[0] + o * w0, hips[1] + 8]], 4, kit.loops, 0)
  if (kit.number) {
    const nx = lerp(hips[0], chest[0], 0.5) - num * w1, ny = lerp(hips[1], chest[1], 0.44)
    ctx.save(); ctx.translate(nx, ny); ctx.scale((mirror ? -1 : 1) * lerp(0.7, 1, away), 1); ctx.font = '29px "Lilita One", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.strokeText(look.number, 0, 0); ctx.fillStyle = kit.number; ctx.fillText(look.number, 0, 0); ctx.restore()
  }

  // Kepala tetap ke arah bola: menunduk saat kontak, baru terangkat setelah ayunan lewat.
  const watch = act * (1 - f), low = watch * clamp01((pose.target[1] + 230) / 150)
  ctx.save(); ctx.translate(chest[0] + 9 - 5 * act + 5 * watch, chest[1] - 74 + 5 * low + (pose.miss ? 5 * f : 0)); ctx.rotate(-0.04 + 0.1 * low + 0.04 * watch - (pose.miss ? -0.12 : 0.07) * f); ctx.scale(1.12, 1.12); headBack(ctx, look.helm ?? look.hero, look.primary, look.skin); ctx.restore()
  if (s != null && wrap) smear(ctx, pose, s)
  if (!far) { sleeve(wrap ? shL : shR, wrap ? 1 : front3 ? 1 : -1); grip() }
}
/** Jejak bat: sapuan tipis di sepanjang lintasan yang baru dilewati, menebal ke arah bat. */
function smear(ctx: Ctx, pose: BatterPose, s: number): void {
  const a = ease((s - 18) / 30) * (1 - ease((s - LEAD - FOLLOW * 0.42) / 120))
  if (a <= 0.01) return
  const N = 20, span = Math.min(s, 62), pt = (i: number): [P, P] => { const { hand, dir } = batterFrame(pose, s - span * (1 - i / N)); return [[hand[0] + dir[0] * BAT_L, hand[1] + dir[1] * BAT_L], [hand[0] + dir[0] * BAT_L * 0.52, hand[1] + dir[1] * BAT_L * 0.52]] }
  ctx.save(); ctx.fillStyle = '#fff6da'; let prev = pt(0)
  for (let i = 1; i <= N; i++) { const cur = pt(i); ctx.globalAlpha = a * 0.62 * (i / N) ** 1.5; path(ctx, [prev[0], cur[0], cur[1], prev[1]], true); ctx.fill(); prev = cur }
  ctx.restore()
}
function drawBat(ctx: Ctx, bat: CanvasImageSource | null, hand: P, dir: P, mirror: boolean): void {
  const len = Math.max(0.34, Math.hypot(dir[0], dir[1]))
  ctx.save(); ctx.translate(hand[0], hand[1]); ctx.rotate(Math.atan2(dir[1], dir[0]) + Math.PI / 2)
  const L = BAT_L * len, W = 54
  if (mirror) ctx.scale(-1, 1) // tulisan pada bat tetap terbaca untuk pemukul kidal
  if (bat) ctx.drawImage(bat, -W / 2, -L, W, L + 16)
  else { path(ctx, [[-4, 12], [-W / 2, -L * 0.45], [-W / 2, -L], [W / 2, -L], [W / 2, -L * 0.45], [4, 12]], true); shape(ctx, '#b67a41') }
  ctx.restore()
}

type PitcherKey = { at: number; hip: P; chest: P; head: P; rh: P; lh: P; rf: P; lf: P; /** 1 = badan menyamping ke base ketiga, 0 = menghadap pemukul, negatif = bahu lempar di depan. */ turn: number; tilt: number }
const PK: PitcherKey[] = [
  { at: -0.62, hip: [3, -86], chest: [3, -136], head: [3, -138], rh: [-36, -92], lh: [36, -96], rf: [-24, 0], lf: [26, 2], turn: 0, tilt: 0 },
  { at: -0.2, hip: [0, -90], chest: [0, -141], head: [0, -143], rh: [-2, -112], lh: [5, -110], rf: [-15, 0], lf: [17, 0], turn: 0.35, tilt: 0 },
  { at: 0, hip: [0, -90], chest: [0, -141], head: [0, -143], rh: [-3, -113], lh: [4, -111], rf: [-15, 0], lf: [17, 0], turn: 0.38, tilt: 0 },
  { at: 0.2, hip: [-5, -91], chest: [-6, -143], head: [-3, -146], rh: [-8, -124], lh: [-1, -122], rf: [-13, 0], lf: [12, -17], turn: 0.62, tilt: -0.03 },
  { at: 0.42, hip: [-9, -92], chest: [-14, -144], head: [-9, -147], rh: [-18, -122], lh: [-10, -120], rf: [-13, 0], lf: [-9, -45], turn: 1, tilt: -0.07 },
  { at: 0.64, hip: [-3, -82], chest: [-13, -132], head: [-7, -136], rh: [-58, -76], lh: [40, -122], rf: [-20, -1], lf: [24, -8], turn: 0.82, tilt: -0.08 },
  { at: 0.82, hip: [7, -75], chest: [-3, -127], head: [2, -132], rh: [-84, -162], lh: [50, -124], rf: [-28, -3], lf: [34, 15], turn: 0.4, tilt: -0.02 },
  { at: 1, hip: [13, -74], chest: [10, -124], head: [20, -127], rh: [-66.7, -231], lh: [38, -100], rf: [-34, -8], lf: [35, 16], turn: -0.2, tilt: 0.17 },
  { at: 1.14, hip: [16, -75], chest: [19, -112], head: [27, -111], rh: [-8, -118], lh: [44, -98], rf: [-34, -20], lf: [35, 16], turn: -0.6, tilt: 0.2 },
  { at: 1.32, hip: [15, -77], chest: [22, -106], head: [28, -102], rh: [46, -50], lh: [46, -98], rf: [-38, -30], lf: [35, 15], turn: -0.75, tilt: 0.12 },
  { at: 1.62, hip: [8, -80], chest: [12, -120], head: [14, -119], rh: [2, -72], lh: [42, -96], rf: [-36, -4], lf: [34, 9], turn: -0.3, tilt: 0.05 },
  { at: 2.1, hip: [3, -86], chest: [3, -136], head: [3, -138], rh: [-36, -92], lh: [36, -96], rf: [-24, 0], lf: [26, 2], turn: 0, tilt: 0 },
]
export const PITCH_FROM = PK[0]!.at, PITCH_TO = PK[PK.length - 1]!.at
/** Pose pitcher pada `t`: 0..1 ancang-ancang, 1 release, sesudahnya gerak lanjutan. Lengkung menerus sehingga tidak tersendat di tiap pose kunci. */
export function pitcherFrame(t: number): Omit<PitcherKey, 'at'> {
  const x = Math.max(PITCH_FROM, Math.min(PITCH_TO, t)); let i = 1; while (i < PK.length - 1 && PK[i]!.at < x) i++
  const a = PK[i - 1]!, b = PK[i]!, z = PK[i - 2], c = PK[i + 1], h = b.at - a.at, k = (x - a.at) / h, k2 = k * k, k3 = k2 * k
  const f = (g: (p: PitcherKey) => number): number => {
    const ga = g(a), gb = g(b), ma = z ? (gb - g(z)) / (b.at - z.at) : 0, mb = c ? (g(c) - ga) / (c.at - a.at) : 0
    return (2 * k3 - 3 * k2 + 1) * ga + (k3 - 2 * k2 + k) * h * ma + (3 * k2 - 2 * k3) * gb + (k3 - k2) * h * mb
  }
  const q = (n: 'hip' | 'chest' | 'head' | 'rh' | 'lh' | 'rf' | 'lf'): P => [f((p) => p[n][0]), f((p) => p[n][1])]
  return { hip: q('hip'), chest: q('chest'), head: q('head'), rh: q('rh'), lh: q('lh'), rf: q('rf'), lf: q('lf'), turn: f((p) => p.turn), tilt: f((p) => p.tilt) }
}
const SOFT = 'rgba(24,12,34,.17)'
/** Sepatu hitam dengan punggung putih, seperti sprite pemain. */
export function cleat(ctx: Ctx, x: number, y: number, dir: number, rot = 0, s = 1): void {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(dir * s, s)
  ctx.beginPath(); ctx.moveTo(-14, 0); ctx.bezierCurveTo(-17, -22, -6, -25, 2, -20); ctx.bezierCurveTo(10, -14, 25, -16, 24, 0); ctx.closePath(); shape(ctx, '#2b2831', 3.5)
  ctx.save(); ctx.clip(); path(ctx, [[-8, -26], [6, -22], [13, -12], [-3, -9]], true); ctx.fillStyle = '#f1eff0'; ctx.fill(); ctx.fillStyle = '#5a5662'; ctx.fillRect(-20, -4, 50, 5); ctx.restore(); ctx.restore()
}
/** Sarung tangan kulit; `closed` 1 = menutup menyembunyikan bola. */
export function mitt(ctx: Ctx, x: number, y: number, rot: number, s = 1): void {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s)
  ctx.beginPath(); ctx.moveTo(-12, 14); ctx.bezierCurveTo(-24, 6, -23, -10, -17, -13); ctx.bezierCurveTo(-13, -15, -11, -11, -10, -8)
  for (const [a, h] of [[-9, -22], [-1, -25], [7, -23], [15, -17]] as const) { ctx.bezierCurveTo(a - 1, h - 3, a + 7, h - 3, a + 8, h + 9) }
  ctx.bezierCurveTo(25, 2, 18, 16, 8, 18); ctx.closePath(); shape(ctx, '#9a5a2c', 3.5)
  ctx.save(); ctx.clip(); disc(ctx, 1, 4, 11, 10, '#7a431f', 0); ctx.strokeStyle = '#5b3016'; ctx.lineWidth = 2.4; for (const v of [-2, 6, 14]) { ctx.beginPath(); ctx.moveTo(v, -20); ctx.lineTo(v * 0.8, -5); ctx.stroke() } ctx.restore(); ctx.restore()
}
/** Pitcher menghadap pemukul. `t` 0..1 = ancang-ancang, 1 = release, >1 = gerak lanjutan. */
export function drawPitcher(ctx: Ctx, look: Look, t: number, idle: number): void {
  const F = pitcherFrame(t), { hip, chest, head, rh, lh, rf, lf, turn, tilt } = F, kit = kitOf(look)
  if (t <= 0) { const br = Math.sin(idle / 480) * 1.6; chest[1] += br; head[1] += br * 1.2; rh[1] += br; lh[1] += br }
  const side = Math.min(1, Math.abs(turn)), late = t > 1.03, lifted = t > 0.06 && t < 0.7
  shadow(ctx, (rf[0] + lf[0]) / 2, 3, 48 + Math.abs(lf[0] - rf[0]) * 0.35, 12); if (lf[1] > -12) shadow(ctx, lf[0] + 2, lf[1] + 2, 24, 7, 0.22)
  const leg = (h: P, f: P, bend: number, dir: number, rot: number, z: number): void => {
    const an: P = [f[0] - rot * 14, f[1] - 17 * z], kn = lp(ik(h, an, 40 * z, 40 * z, -1), ik(h, an, 40 * z, 40 * z, 1), bend), cuff = lp(kn, an, 0.42)
    limb(ctx, [cuff, an], 13 * z, tone(look.primary, -0.15), 4, SOFT); limb(ctx, [h, kn, cuff], 22 * z, '#f1efec', 4, SOFT)
    cleat(ctx, f[0], f[1], dir, rot, z)
  }
  const rearUp = Math.max(0, -rf[1] - 3)
  const frontLeg = (): void => leg([hip[0] + 11 - 6 * side, hip[1] + 3], lf, ease((-lf[1] - 4) / 22) * ease((0.66 - t) / 0.1), turn > 0.5 ? -1 : 1, lifted ? Math.min(0.45, -lf[1] * 0.008) * -1 : 0, 1 + Math.max(0, lf[1]) * 0.005)
  leg([hip[0] - 11 + 4 * side, hip[1] + 3], rf, 1, -1, -Math.min(0.75, rearUp * 0.03), 1 - rearUp * 0.003)
  if (!lifted) frontLeg()

  // Bahu berputar: saat menyamping bahu lempar menjauh, saat lanjutan bahu lempar mendekat.
  const w1 = lerp(33, 25, side), w0 = lerp(25, 21, side), reachUp = Math.max(0, Math.min(1, (chest[1] - rh[1] - 30) / 80)), sr: P = [chest[0] - (w1 - 6) * (1 - side * 0.35), chest[1] + 7 - 12 * reachUp], sl: P = [chest[0] + (w1 - 6) * (1 - side * 0.35), chest[1] + 7]
  const arm = (s: P, h: P, bend: number): void => {
    const e = lp(ik(s, h, 38, 40, -1), ik(s, h, 38, 40, 1), bend), c = lp(s, e, 0.84)
    limb(ctx, [s, e, h], 13, look.skin, 4, SOFT); limb(ctx, [s, c], 20, kit.arms(chest), 4, SOFT); ctx.lineCap = 'butt'; path(ctx, [lp(s, e, 0.76), lp(s, e, 0.92)]); ctx.strokeStyle = look.secondary; ctx.lineWidth = 20; ctx.stroke()
  }
  const throwing = (): void => {
    if (late || t > 0.86) whoosh(ctx, t)
    arm(sr, rh, 1); const hold = t > 0.5 && t < 1
    if (hold) { disc(ctx, rh[0] - 1, rh[1] - 8, 9.5, 9.5, '#fffdf6', 3); ctx.strokeStyle = '#d2322d'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(rh[0] - 8, rh[1] - 9, 7, -0.8, 0.8); ctx.stroke() }
    disc(ctx, rh[0], rh[1], 9.5, 9, look.skin, 3.5); if (hold) for (const o of [-4, 2]) limb(ctx, [[rh[0] + o, rh[1] - 3], [rh[0] + o, rh[1] - 9]], 4, look.skin, 1.6)
  }
  if (!late) throwing()
  const tuck = ease((t - 0.46) / 0.14) * (1 - ease((t - 1.36) / 0.3)), behind = t > 0.46 && t < 1.36
  if (behind) arm(sl, lh, tuck)

  // Jersey berpelisir. Garis kancing bergeser mengikuti putaran badan.
  const px = -turn * w1 * 0.62, neck: P = [chest[0] + px * 0.5, chest[1] - 6]
  ctx.beginPath(); ctx.moveTo(hip[0] - w0, hip[1] + 5); ctx.quadraticCurveTo(lerp(hip[0], chest[0], 0.5) - w1 + 3, lerp(hip[1], chest[1], 0.5), chest[0] - w1, chest[1] + 2); ctx.quadraticCurveTo(chest[0], chest[1] - 16, chest[0] + w1, chest[1] + 2); ctx.quadraticCurveTo(lerp(hip[0], chest[0], 0.5) + w1 - 3, lerp(hip[1], chest[1], 0.5), hip[0] + w0, hip[1] + 5); ctx.closePath(); shape(ctx, kit.top(chest))
  ctx.save(); ctx.clip()
  ctx.lineCap = 'round'; for (const [o, c, w] of [[0, look.secondary, 7], [0, tone(look.primary, -0.25), 2]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(neck[0] + o, neck[1]); ctx.quadraticCurveTo(lerp(hip[0], chest[0], 0.5) + px * 1.1, lerp(hip[1], chest[1], 0.5), hip[0] + px * 0.8, hip[1] + 8); ctx.stroke() }
  path(ctx, [[neck[0] - 13, chest[1] - 16], [neck[0], chest[1] + 9], [neck[0] + 13, chest[1] - 16]], true); ctx.fillStyle = look.skin; ctx.fill(); ctx.strokeStyle = look.secondary; ctx.lineWidth = 4.5; ctx.stroke()
  const g = ctx.createLinearGradient(chest[0] - w1, 0, chest[0] + w1, 0); g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(24,12,34,.05)'); g.addColorStop(0.72, 'rgba(24,12,34,.22)'); g.addColorStop(1, 'rgba(24,12,34,.28)'); ctx.fillStyle = g; ctx.fillRect(chest[0] - 80, chest[1] - 40, 160, 140)
  ctx.restore()
  limb(ctx, [[hip[0] - w0 + 3, hip[1] + 4], [hip[0] + w0 - 3, hip[1] + 4]], 7, '#2b2831', 3); ctx.beginPath(); ctx.rect(hip[0] + px * 0.7 - 6, hip[1] - 0.5, 12, 9); shape(ctx, '#cfd2d8', 2.5)
  if (lifted) frontLeg()

  const drawFace = (): void => { ctx.save(); ctx.translate(head[0], head[1] + 8); ctx.rotate(tilt); ctx.scale(1 - 0.07 * Math.max(0, turn), 1); drawHead(ctx, look, 0, 0, 1.12); ctx.restore() }
  drawFace()
  if (!behind) arm(sl, lh, tuck)
  if (late) throwing()
  mitt(ctx, lh[0], lh[1], t < 0.55 ? -0.25 : lerp(0.35, 0.1, clamp01((t - 0.55) / 0.5)), 1.02)
}
/** Sapuan tangan lempar di sekitar release. */
function whoosh(ctx: Ctx, t: number): void {
  const a = ease((t - 0.86) / 0.1) * (1 - ease((t - 1.16) / 0.12)); if (a <= 0.01) return
  const N = 24; let p = pitcherFrame(t - 0.13).rh
  ctx.save(); ctx.lineCap = 'butt'; ctx.strokeStyle = '#fff6da'
  for (let i = 1; i <= N; i++) { const c = pitcherFrame(t - 0.13 * (1 - i / N)).rh; ctx.globalAlpha = a * 0.5 * (i / N) ** 1.4; ctx.lineWidth = 4 + 13 * (i / N); path(ctx, [p, c]); ctx.stroke(); p = c }
  ctx.restore()
}
/** Kepala dari sprite roster. (x,y) = dagu, `q` = skala terhadap piksel sprite supaya semua wajah sama besar. */
export function drawHead(ctx: Ctx, look: Look, x: number, y: number, q: number): void {
  if (look.head) ctx.drawImage(look.head, x - look.headCx * q, y - (look.headH - 4) * q, look.headW * q, look.headH * q)
  else { const h = 105 * q; disc(ctx, x, y - h * 0.42, h * 0.38, h * 0.42, look.skin); ctx.beginPath(); ctx.ellipse(x, y - h * 0.52, h * 0.42, h * 0.42, 0, Math.PI, 0); ctx.closePath(); shape(ctx, look.primary) }
}
