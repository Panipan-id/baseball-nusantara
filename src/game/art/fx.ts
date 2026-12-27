import type { BoostId } from '../../core/power'
import { stream } from '../../core/rng'
import type { PitchJurus } from '../../core/types'
import { INK, clamp01, ease, path, type Ctx, type P } from './draw'

/** Lima keluarga efek: api, mata (motif kawung), petir, asap, dan pita. */
export type Fx = 'api' | 'mata' | 'petir' | 'asap' | 'pita'
export const FX: Record<BoostId | PitchJurus, Fx> = { tenaga: 'api', 'ult-kuat': 'api', fokus: 'mata', 'ult-jeli': 'mata', lari: 'petir', 'ult-kilat': 'petir', api: 'api', gaib: 'asap', liuk: 'pita' }
export interface Aura { color: string; ult: boolean; fx: Fx; id: BoostId }

const HOT = '#fff3b0'
/** Lidah api dari pangkal (0,0) ke arah `a` dengan ujung yang meliuk. */
function flame(ctx: Ctx, x: number, y: number, w: number, h: number, a: number, sway: number, fill: string): void {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-w, 0)
  ctx.bezierCurveTo(-w * 1.15, -h * 0.35, -w * 0.25 + sway * 0.4, -h * 0.5, sway, -h); ctx.bezierCurveTo(w * 0.35 + sway * 0.4, -h * 0.62, w * 1.2, -h * 0.35, w, 0)
  ctx.quadraticCurveTo(0, w * 0.75, -w, 0); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.restore()
}
/** Kilat patah-patah di antara dua titik. Bentuknya tetap untuk `seed` yang sama. */
function bolt(ctx: Ctx, a: P, b: P, seed: number, w: number, color: string): void {
  const r = stream(seed, 'visual'), n = 6, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, pts: P[] = [a]
  for (let i = 1; i < n; i++) { const o = (r() - 0.5) * len * 0.26; pts.push([a[0] + (dx * i) / n - (dy / len) * o, a[1] + (dy * i) / n + (dx / len) * o]) }
  pts.push(b); path(ctx, pts); ctx.lineJoin = 'miter'; ctx.lineCap = 'round'
  for (const [c, q] of [[INK, w * 2.3], [color, w * 1.5], ['#ffffff', w * 0.6]] as const) { ctx.strokeStyle = c; ctx.lineWidth = q; ctx.stroke() }
}
function spark(ctx: Ctx, x: number, y: number, r: number, fill: string): void { path(ctx, [[x, y - r * 1.8], [x + r * 0.45, y - r * 0.45], [x + r * 1.8, y], [x + r * 0.45, y + r * 0.45], [x, y + r * 1.8], [x - r * 0.45, y + r * 0.45], [x - r * 1.8, y], [x - r * 0.45, y - r * 0.45]], true); ctx.fillStyle = fill; ctx.fill() }
/** Empat kelopak kawung mengelilingi satu titik. */
function kawung(ctx: Ctx, r: number, rot: number, color: string, lw: number): void {
  for (let i = 0; i < 4; i++) { const a = rot + (i * Math.PI) / 2 + Math.PI / 4; ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.5, r * 0.25, a, 0, 7); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.stroke() }
}
const glow = (ctx: Ctx, x: number, y: number, r: number, color: string, a: number): void => { const g = ctx.createRadialGradient(x, y, r * 0.05, x, y, r); g.addColorStop(0, color); g.addColorStop(1, `${color}00`); ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore() }

/** Aura di belakang tokoh. (x, y) adalah telapak kaki, `h` tinggi auranya. */
export function drawAura(ctx: Ctx, fx: Fx, color: string, x: number, y: number, h: number, big: boolean, now: number): void {
  const t = now / 1000, w = h * 0.34, n = big ? 9 : 5
  ctx.save(); ctx.translate(x, y)
  ctx.save(); ctx.scale(0.66, 1); glow(ctx, 0, -h * 0.42, h * 0.64, color, big ? 0.6 : 0.38); ctx.restore()
  const ground = (k: number, a: number): void => { ctx.globalAlpha = a; ctx.beginPath(); ctx.ellipse(0, -3, w * k, w * k * 0.2, 0, 0, 7); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke(); ctx.strokeStyle = color; ctx.lineWidth = 4.5; ctx.stroke(); ctx.globalAlpha = 1 }
  ground(0.86 + 0.05 * Math.sin(t * 5), 0.9)
  if (fx === 'api') {
    for (const [k, c, a] of [[1, color, 0.85], [0.58, '#ffb52e', 0.9], [0.3, HOT, 0.9]] as const) for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1, f = 0.72 + 0.28 * Math.sin(t * (7 + (i % 3) * 1.7) + i * 2.1), tall = h * (big ? 0.62 : 0.36) * (1 - u * u * 0.45) * f * k
      ctx.globalAlpha = a; flame(ctx, u * w * 0.92, -2, w * 0.21 * (0.6 + k * 0.4), tall, u * 0.16, Math.sin(t * 6 + i) * w * 0.12, c)
    }
  } else if (fx === 'mata') {
    ctx.save(); ctx.translate(0, -h * 0.5); const R = h * (big ? 0.42 : 0.31); ctx.globalAlpha = 0.85
    for (const [q, lw, c] of [[R, 8, INK], [R, 4, color]] as const) { ctx.beginPath(); ctx.arc(0, 0, q, 0, 7); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.stroke() }
    for (let i = 0; i < 24; i++) { const a = t * 0.5 + (i / 24) * Math.PI * 2, q = R * (i % 6 ? 0.93 : 0.84); path(ctx, [[Math.cos(a) * R, Math.sin(a) * R], [Math.cos(a) * q, Math.sin(a) * q]]); ctx.strokeStyle = color; ctx.lineWidth = i % 6 ? 2.5 : 5; ctx.stroke() }
    kawung(ctx, R * 0.8, -t * 0.7, color, 4); if (big) kawung(ctx, R * 0.8, -t * 0.7 + Math.PI / 4, HOT, 2.5)
    ctx.restore()
  } else if (fx === 'petir') {
    for (let i = 0; i < (big ? 6 : 3); i++) { const span = 0.42, c = t / span + i * 0.37, k = c % 1, seed = Math.floor(c) * 13 + i, r = stream(seed, 'visual'), sx = (i % 2 ? 1 : -1) * w * (0.55 + r() * 0.6), top = -h * (0.45 + r() * 0.5); ctx.globalAlpha = 1 - ease(k); bolt(ctx, [sx * 0.8, top], [sx, -4], seed, big ? 4.5 : 3, color) }
    ground(0.6 + 0.5 * ((t * 1.4) % 1), 1 - ((t * 1.4) % 1))
  } else if (fx === 'asap') {
    for (let i = 0; i < n + 5; i++) { const k = (t * 0.32 + i * 0.377) % 1, r = w * (0.2 + k * 0.42); ctx.globalAlpha = 0.5 * Math.sin(Math.PI * k); ctx.beginPath(); ctx.arc(Math.sin(i * 2.3 + t * 0.8) * w * 0.85, -k * h * 0.85, r, 0, 7); ctx.fillStyle = i % 3 ? color : '#4c3a78'; ctx.fill() }
  } else for (const s of [0, Math.PI]) for (let i = 0; i < 26; i++) {
    const k = i / 26, a = k * 9 - t * 4.5 + s, q = Math.cos(a), px = Math.sin(a) * w * 0.95, k2 = (i + 1) / 26, a2 = k2 * 9 - t * 4.5 + s
    ctx.globalAlpha = (0.35 + 0.6 * (q * 0.5 + 0.5)) * (1 - k * 0.7); path(ctx, [[px, -k * h * 0.9], [Math.sin(a2) * w * 0.95, -k2 * h * 0.9]]); ctx.strokeStyle = s ? '#eafff9' : color; ctx.lineWidth = 5 + 3 * q; ctx.lineCap = 'round'; ctx.stroke()
  }
  for (let i = 0; i < (big ? 14 : 6); i++) { const k = (t / (0.9 + (i % 4) * 0.17) + i * 0.37) % 1; ctx.globalAlpha = 1 - k; spark(ctx, Math.sin(i * 2.4) * w * 1.05, -k * h * 0.92, (big ? 6 : 4) * (1 - k) + 1, i % 3 ? color : HOT) }
  ctx.restore()
}

/** Jejak dari titik terlama ke terbaru. `r` jari-jari bola. */
export function drawTrail(ctx: Ctx, fx: Fx, color: string, pts: P[], r: number, now: number, big = true): void {
  const n = pts.length; if (n < 2) return
  const t = now / 1000, q = big ? 1 : 0.7
  ctx.save()
  if (fx === 'api' || fx === 'asap') {
    const cols = fx === 'api' ? [[1.7, color, 0.55], [1.15, '#ffb52e', 0.75], [0.65, HOT, 0.9]] as const : [[1.9, color, 0.3], [1.2, '#efe6ff', 0.32]] as const
    for (const [k, c, a] of cols) for (let i = 0; i < n; i++) { const u = (i + 1) / n, j = fx === 'api' ? Math.sin(t * 23 + i * 1.9) * r * 0.35 * (1 - u) : Math.sin(t * 3 + i) * r * 0.7 * (1 - u); ctx.globalAlpha = a * u; ctx.beginPath(); ctx.arc(pts[i]![0] + j, pts[i]![1] - (1 - u) * r * 0.4, Math.max(0.6, r * k * q * (fx === 'api' ? u : 1.25 - u * 0.4)), 0, 7); ctx.fillStyle = c; ctx.fill() }
  } else if (fx === 'petir') {
    const seed = Math.floor(now / 110)
    for (const o of big ? [0, 1] : [0]) { ctx.globalAlpha = o ? 0.55 : 0.95; bolt(ctx, pts[0]!, pts[n - 1]!, seed + o * 31, Math.max(1.4, r * 0.28 * q), color) }
  } else {
    const a = pts[0]!, b = pts[n - 1]!, len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len
    for (const s of [1, -1]) for (let i = 1; i < n; i++) {
      const at = (j: number): P => { const u = j / (n - 1), o = fx === 'pita' ? Math.sin(u * 7 - t * 14) * r * 1.5 * s * (1.1 - u) : s * r * 0.75 * u; return [pts[j]![0] + nx * o, pts[j]![1] + ny * o] }
      ctx.globalAlpha = 0.9 * (i / n); path(ctx, [at(i - 1), at(i)]); ctx.strokeStyle = s > 0 ? color : '#ffffff'; ctx.lineWidth = Math.max(1.2, r * (fx === 'pita' ? 0.5 : 0.32) * q); ctx.lineCap = 'round'; ctx.stroke()
    }
    if (fx === 'mata') for (let i = 1; i < n; i += 2) { ctx.globalAlpha = i / n; spark(ctx, pts[i]![0], pts[i]![1], r * 0.42 * (0.7 + 0.3 * Math.sin(t * 9 + i)), i % 4 === 1 ? HOT : color) }
  }
  ctx.restore()
}

/** Ledakan kontak, k 0..1. */
export function drawImpact(ctx: Ctx, fx: Fx, color: string, x: number, y: number, k: number, size: number): void {
  if (k < 0 || k >= 1) return
  const e = 1 - (1 - k) ** 3, a = 1 - ease((k - 0.35) / 0.65)
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a; glow(ctx, 0, 0, size * 1.25, color, 0.8)
  if (fx !== 'asap') for (const [q, c] of [[11, INK], [6, color]] as const) { ctx.beginPath(); ctx.arc(0, 0, size * (0.3 + e * 0.85), 0, 7); ctx.strokeStyle = c; ctx.lineWidth = q * (1 - k * 0.6); ctx.stroke() }
  if (fx === 'api') for (const [q, c] of [[1, color], [0.66, '#ffb52e'], [0.36, HOT]] as const) for (let i = 0; i < 11; i++) flame(ctx, Math.sin((i / 11) * 6.283) * size * 0.2, -Math.cos((i / 11) * 6.283) * size * 0.2, size * 0.14 * q, size * (0.5 + (i % 3) * 0.16) * q * (0.45 + e * 0.75), (i / 11) * 6.283, Math.sin(i * 3) * size * 0.08, c)
  else if (fx === 'petir') for (let i = 0; i < 8; i++) { const an = (i / 8) * 6.283 + 0.3, l = size * (0.75 + (i % 3) * 0.25) * (0.4 + e * 0.7); bolt(ctx, [Math.cos(an) * size * 0.12, Math.sin(an) * size * 0.12], [Math.cos(an) * l, Math.sin(an) * l], i * 7 + 3, 5, color) }
  else if (fx === 'mata') { kawung(ctx, size * (0.45 + e * 0.5), k * 1.2, color, 7); kawung(ctx, size * (0.45 + e * 0.5), k * 1.2 + Math.PI / 4, HOT, 4); for (let i = 0; i < 4; i++) { const an = (i * Math.PI) / 2; path(ctx, [[Math.cos(an) * size * 0.2, Math.sin(an) * size * 0.2], [Math.cos(an) * size * (0.5 + e), Math.sin(an) * size * (0.5 + e)]]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5 * (1 - k); ctx.stroke() } }
  else for (let i = 0; i < 12; i++) { const an = i * 0.524 + (fx === 'pita' ? e * 1.4 : 0), l = size * (0.25 + e * (0.55 + (i % 3) * 0.14)); ctx.globalAlpha = a * (fx === 'asap' ? 0.55 : 0.95); if (fx === 'asap') { ctx.beginPath(); ctx.arc(Math.cos(an) * l, Math.sin(an) * l, size * (0.14 + e * 0.12), 0, 7); ctx.fillStyle = i % 2 ? color : '#efe6ff'; ctx.fill() } else spark(ctx, Math.cos(an) * l, Math.sin(an) * l, size * 0.07, i % 2 ? color : '#ffffff') }
  ctx.restore()
}
/** Pecahan jurus lawan yang berhasil dipukul. */
export function drawShatter(ctx: Ctx, color: string, x: number, y: number, k: number, size: number): void {
  if (k < 0 || k >= 1) return
  const r = stream(77, 'visual'); ctx.save(); ctx.globalAlpha = 1 - ease((k - 0.4) / 0.6)
  for (let i = 0; i < 14; i++) { const an = r() * 6.283, d = size * (0.3 + r() * 0.9) * clamp01(k * 1.6), q = size * (0.06 + r() * 0.08); ctx.save(); ctx.translate(x + Math.cos(an) * d, y + Math.sin(an) * d + k * k * size * 0.5); ctx.rotate(an + k * 7); path(ctx, [[-q, q * 0.7], [q * 0.2, -q], [q, q * 0.5]], true); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fillStyle = i % 3 ? color : '#fff'; ctx.fill(); ctx.restore() }
  ctx.restore()
}
