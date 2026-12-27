export type Ctx = CanvasRenderingContext2D
export type Paint = string | CanvasGradient | CanvasPattern
export type P = [number, number]
export const INK = '#1d1526'
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k
export const lp = (a: P, b: P, k: number): P => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]
export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v))
export const ease = (k: number): number => { const t = clamp01(k); return t * t * (3 - 2 * t) }
export const easeOut = (k: number): number => 1 - (1 - clamp01(k)) ** 3

/** Sendi tengah dari rantai dua tulang. `bend` menentukan arah tekuk. */
export function ik(a: P, b: P, l1: number, l2: number, bend: 1 | -1): P {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(1, Math.hypot(dx, dy))
  // Jangkauan kartun: rantai memanjang bila target lebih jauh dari panjang lengan.
  const s = Math.max(1, d / (l1 + l2)), A = l1 * s, B = l2 * s
  const m = (A * A - B * B + d * d) / (2 * d), h = Math.sqrt(Math.max(0, A * A - m * m)) * bend
  return [a[0] + (dx * m - dy * h) / d, a[1] + (dy * m + dx * h) / d]
}
export function path(ctx: Ctx, pts: P[], close = false): void { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); if (close) ctx.closePath() }
export function limb(ctx: Ctx, pts: P[], w: number, color: Paint, ol = 4, shade?: string): void {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  path(ctx, pts); ctx.strokeStyle = INK; ctx.lineWidth = w + ol * 2; ctx.stroke()
  path(ctx, pts); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke()
  if (shade) { ctx.save(); ctx.translate(-w * 0.22, 0); path(ctx, pts); ctx.strokeStyle = shade; ctx.lineWidth = w * 0.32; ctx.stroke(); ctx.restore() }
}
export function shape(ctx: Ctx, fill: Paint, ol = 4): void { ctx.lineJoin = 'round'; if (ol) { ctx.strokeStyle = INK; ctx.lineWidth = ol * 2; ctx.stroke() } ctx.fillStyle = fill; ctx.fill() }
export function disc(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: Paint, ol = 4, rot = 0): void { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); shape(ctx, fill, ol) }
export function shadow(ctx: Ctx, x: number, y: number, rx: number, ry: number, a = 0.28): void { ctx.fillStyle = `rgba(20,10,30,${a})`; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill() }
export function tone(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16), f = (v: number): number => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`
}
export function ball(ctx: Ctx, x: number, y: number, r: number, spin = 0): void {
  disc(ctx, x, y, r, r, '#fffdf6', Math.max(1.4, r * 0.16))
  if (r < 6) return
  ctx.save(); ctx.translate(x, y); ctx.rotate(spin); ctx.strokeStyle = '#d2322d'; ctx.lineWidth = Math.max(1, r * 0.12)
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * 1.25, 0, r * 0.85, s > 0 ? Math.PI * 0.72 : -Math.PI * 0.28, s > 0 ? Math.PI * 1.28 : Math.PI * 0.28); ctx.stroke() }
  ctx.restore()
}
