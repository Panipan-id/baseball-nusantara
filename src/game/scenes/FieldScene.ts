import Phaser from 'phaser'
import { drawImpact, drawTrail } from '../art/fx'
import { sampleBall, sampleKeys } from '../../core/field'
import { BASE_POS } from '../../core/runners'
import { INK, ball, ease, limb, lp, path, shadow, shape, type Ctx, type P } from '../art/draw'
import { FANS, LAMPS, PAINT, paintField, project } from '../art/fieldPaint'
import { drawFan, themeOf } from '../art/stadium'
import { Motion, drawMini, dust, type Mini, type MiniAct } from '../art/mini'
import type { Look } from '../art/rig'
import { img } from '../assets'
import { looksFor } from '../looks'
import type { View } from '../view'
import { Painter } from './painter'

export class FieldScene extends Phaser.Scene {
  private ground: HTMLCanvasElement | null = null
  private groundKey = ''
  private looks: { key: string; batter: Map<string, Look>; defense: Look[] } | null = null
  private cam = { x: 640, y: 420, z: 1.2 }
  private last = 0
  private readonly motion = new Motion()
  constructor(private readonly view: View) { super('field') }
  create(): void { new Painter(this, 0, (c) => this.paint(c)) }

  /** Siapkan lukisan lapangan sebelum dibutuhkan supaya perpindahan kamera tidak tersendat. */
  prepare(): void {
    const t = this.view.director.turn
    if (!t) return
    const bg = img(`stadiums/${this.view.stadium}`), motif = themeOf(this.view.stadium).motif === 'garuda' ? img(`stadiums/rumput-${this.view.stadium}`) : null, key = `${this.view.stadium}:${bg ? 1 : 0}${motif ? 1 : 0}`
    if (this.groundKey === key) return
    this.groundKey = key
    const k = Math.min(2, Math.max(1.2, this.view.layout.res * 1.25)), c = this.ground ?? document.createElement('canvas')
    c.width = PAINT.w * k; c.height = PAINT.h * k
    const x = c.getContext('2d')!; x.scale(k, k); x.translate(-PAINT.x, -PAINT.y)
    paintField(x, this.view.stadium, bg, motif, k); this.ground = c
  }
  update(_time: number, dt: number): void {
    const d = this.view.director, L = this.view.layout, cam = this.cameras.main, f = d.field
    if (d.phase === 'SET' || d.phase === 'INTRO') this.prepare()
    const on = d.phase === 'FIELD' && !!f
    cam.setVisible(on)
    if (!on) { this.last = 0; return }
    const p = f.play, b = sampleBall(p.ball, f.real), hr = p.kind === 'HOME_RUN'
    let tx: number, ty: number, tz: number
    const q = project(b.x, b.y, Math.min(b.z, 14))
    const thr = p.events.find((e) => e.type === 'throw')
    if (hr && f.real > f.grabT) { tx = 640; ty = 340; tz = 1 }
    else if (thr && thr.type === 'throw' && f.real >= thr.t - 0.15) { const bp = project(BASE_POS[thr.base]!.x, BASE_POS[thr.base]!.y); tx = bp.x; ty = bp.y - 14; tz = 1.75 }
    else { tx = q.x * 0.75 + 160; ty = q.y * 0.7 + 120; tz = 1.3 }
    if (this.view.reduceMotion) { tx = 640; ty = 380; tz = 1 }
    const k = this.last === 0 ? 1 : 1 - Math.exp(-dt / (this.view.reduceMotion ? 1 : 130))
    if (this.last === 0) { tz = this.view.reduceMotion ? 1 : 1.12; tx = 640; ty = 430 }
    this.last = 1
    this.cam.x += (tx - this.cam.x) * k; this.cam.y += (ty - this.cam.y) * k; this.cam.z += (tz - this.cam.z) * k
    const zMin = Math.max(L.vw / PAINT.w, this.cam.z), hw = L.vw / (2 * zMin), hh = L.vh / (2 * zMin)
    const cx = Math.max(PAINT.x + hw, Math.min(PAINT.x + PAINT.w - hw, this.cam.x)), cy = Math.max(PAINT.y + hh, Math.min(PAINT.y + PAINT.h - hh, this.cam.y))
    this.hudY = cy - hh + 134 / zMin
    cam.setOrigin(0, 0).setZoom(L.res * zMin).setScroll(cx - hw, cy - hh)
  }

  /** Batas bawah papan skor dalam koordinat lapangan. */
  private hudY = -1e4
  private paint(ctx: Ctx): void {
    const v = this.view, d = v.director, f = d.field, t = d.turn
    if (!f || !t || d.phase !== 'FIELD') return
    this.prepare()
    if (this.ground) ctx.drawImage(this.ground, PAINT.x, PAINT.y, PAINT.w, PAINT.h)
    const s = t.state, key = `${s.id}:${s.pitchNo}:${s.side}`
    if (this.looks?.key !== key) { this.motion.clear(); const l = looksFor(s, v.avatar); this.looks = { key, defense: l.defense, batter: new Map(f.play.runners.map((r) => [r.id, l.batter(r.id)])) } }
    const L = this.looks, now = d.clock.now(), time = f.real, p = f.play, hr = p.kind === 'HOME_RUN'
    this.crowd(ctx, hr ? ease((time - f.grabT + 0.5) / 0.5) : p.outs ? 0 : ease((time - 0.5) / 0.4) * 0.55, now, hr)
    if (hr) this.lamps(ctx, f.runs, p.runs.length, now)

    const b = sampleBall(p.ball, time)
    const actors: Array<{ y: number; draw: () => void }> = [], still = v.reduceMotion, idle = still ? 0 : now / 430, bs = project(b.x, b.y, b.z)
    const put = (id: string, look: Look, m: Mini): void => { const pose = this.motion.pose(id, m, time); actors.push({ y: m.y, draw: () => drawMini(ctx, look, m, pose) }) }
    const size = (sc: number): number => 26 + sc * 2.3
    p.fielders.forEach((keys, i) => {
      const w = sampleKeys(keys, time), q = project(w.x, w.y), near = Math.hypot(w.x - b.x, w.y - b.y) < 2.6 && b.z < 4
      // Penerima berdiri di tepi base agar kaki pelari dan sarung tangannya sama-sama terlihat.
      const onBag = BASE_POS.some((o) => Math.hypot(o.x - w.x, o.y - w.y) < 0.5)
      if (onBag && i !== 1) { q.x += w.x > 1 ? 26 : -30; q.y -= 5 }
      // Catcher bergeser ke kiri home supaya pelari yang mencetak run tidak tertutup.
      if (i === 1 && Math.hypot(w.x, w.y) < 3) q.x -= 28
      const thr = p.events.find((e) => e.type === 'throw' && e.fielder === i && time > e.t - 0.3 && time < e.t + 0.34)
      const catcher = p.events.some((e) => (e.type === 'throw' && e.receiver === i && time > e.arrive - 0.45 && time < e.arrive + 0.5) || (e.type === 'catch' && e.fielder === i && time >= e.t - 0.3))
      const act: MiniAct = thr ? 'lempar' : catcher || (near && !w.moving) ? 'tangkap' : w.moving ? 'lari' : 'siap', h = size(q.s)
      put(`f${i}`, L.defense[i]!, { x: q.x, y: q.y, h, act, phase: act === 'lari' ? time * 12 + i : idle + i * 1.7, dx: w.dx, dy: w.dy, away: act === 'lari' && w.dy > Math.abs(w.dx) * 0.6, glove: true, helmet: false, gear: i === 1, k: thr ? (time - thr.t + 0.3) / 0.6 : 0, aim: [bs.x - q.x, bs.y - q.y] })
      if (act === 'lari' && !still) this.puff(ctx, q.x, q.y, h, time * 12 + i, Math.sign(w.dx))
    })
    p.runners.forEach((r) => {
      const w = sampleKeys(r.keys, time), q = project(w.x, w.y), end = r.keys[r.keys.length - 1]!, left = end.t - time
      if (r.to === 4 && left < -0.6) return
      const out = r.out && time >= (p.events.find((e) => e.type === 'out')?.t ?? Infinity)
      // Meluncur bila adu cepatnya ketat.
      const slide = !hr && r.to >= 2 && r.to > r.from && left > 0 && left < 0.45
      const act: MiniAct = out ? 'keluar' : slide ? 'luncur' : w.moving ? 'lari' : hr || (time > 1 && r.to > r.from) ? 'rayakan' : 'siap'
      if (t.aura?.fx === 'petir' && r.from === 0 && act === 'lari') {
        const back = Array.from({ length: 6 }, (_, i): P => { const o = sampleKeys(r.keys, Math.max(0, time - (5 - i) * 0.07)), u = project(o.x, o.y); return [u.x, u.y - size(u.s) * 0.4] })
        actors.push({ y: q.y - 0.5, draw: () => { for (const dy of [-9, 7]) drawTrail(ctx, 'petir', t.aura!.color, back.map(([a, b]): P => [a, b + dy]), 9, now + dy * 40, false) } })
      }
      const h = size(q.s), x = q.x + (r.to === r.from ? 10 : 0), dir = Math.sign(w.dx) || 1, party = act === 'rayakan'
      put(r.id, L.batter.get(r.id)!, { x, y: q.y + 0.5, h, act, phase: act === 'lari' ? time * 13 : party && !still ? now / 150 : idle, dx: w.dx, dy: w.dy, away: act === 'lari' && w.dy > 0, glove: false, helmet: true, joy: hr && time > f.grabT })
      if (act === 'lari' && !still) this.puff(ctx, x, q.y, h, time * 13, dir)
      if (slide) actors.push({ y: q.y + 1, draw: () => { for (const o of [0, 0.33, 0.66]) dust(ctx, x - dir * h * 0.15, q.y + 3, h * 0.24, (time * 2.6 + o) % 1, dir) } })
      else if (!hr && r.to >= 2 && r.to > r.from && left <= 0 && left > -0.35) dust(ctx, x, q.y + 3, h * 0.3, -left / 0.35, 0)
    })
    // Bat dilepas di dekat home saat pemukul mulai berlari.
    const hitter = p.runners.find((r) => r.from === 0)
    if (hitter) {
      const h = project(2.6, -2.2), len = size(h.s) * 0.62, k = Math.min(1, time / 0.55), look = L.batter.get(hitter.id)!, im = s.teams[s.side].lineup.some((q) => q.id === hitter.id && q.look < 0) ? img(`heroes/${v.avatar.bat}`) : null
      actors.push({ y: h.y - 4, draw: () => {
        shadow(ctx, h.x, h.y + 2, len * 0.45, 4, 0.25); ctx.save(); ctx.translate(h.x + (1 - k) * 16, h.y - 3 - Math.sin(k * Math.PI) * 26 - (1 - k) * 22); ctx.rotate(1.35 + (1 - ease(k)) * -5)
        if (im) { const w = (len * im.width) / im.height; ctx.drawImage(im, -w / 2, -len / 2, w, len) } else { const a: P = [0, len / 2], b: P = [0, -len / 2]; limb(ctx, [a, b], 3.4, '#b9783c', 2); limb(ctx, [lp(a, b, 0.5), b], 6.5, '#d09350', 2); limb(ctx, [a, lp(a, b, 0.22)], 3.6, look.primary, 0) }
        ctx.restore()
      } })
    }
    actors.sort((a, c) => a.y - c.y).forEach((a) => a.draw())

    // Bola beserta bayangan dan jejaknya
    if (time <= p.ball[p.ball.length - 1]!.t + 0.02 || !hr) {
      const g = project(b.x, b.y), q = project(b.x, b.y, b.z), rad = 3.2 + q.s * 0.34
      if (!hr || time < f.grabT) shadow(ctx, g.x, g.y, rad * 1.5, rad * 0.6, 0.4)
      const pts: P[] = []; const span = 0.16 + (p.launch.speed - 24) * 0.012
      for (let i = 0; i <= 8; i++) { const o = sampleBall(p.ball, Math.max(0, time - span * (1 - i / 8))), u = project(o.x, o.y, o.z); pts.push([u.x, u.y]) }
      if (t.aura) drawTrail(ctx, t.aura.fx, t.aura.color, pts, rad * (t.aura.ult ? 1.5 : 1.1), now, t.aura.ult)
      else for (let i = 1; i < pts.length; i++) { path(ctx, [pts[i - 1]!, pts[i]!]); ctx.strokeStyle = `rgba(255,248,214,${0.08 * i})`; ctx.lineWidth = rad * 1.6 * (i / 8); ctx.lineCap = 'round'; ctx.stroke() }
      if (q.y < this.hudY && b.z > 6) {
        // Bola yang melambung ke balik papan skor ditandai tepat di bawahnya.
        const y = this.hudY
        path(ctx, [[q.x - 9, y - 11], [q.x, y - 20], [q.x + 9, y - 11]]); ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke(); ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 4; ctx.stroke()
        ball(ctx, q.x, y, rad, time * 20)
      } else ball(ctx, q.x, q.y, rad, time * 20)
    }
    // Home run dengan jurus meledak di atas pagar.
    const over = t.aura?.ult ? p.events.find((e) => e.type === 'overFence') : undefined
    if (over) { const o = sampleBall(p.ball, over.t), u = project(o.x, o.y, o.z); drawImpact(ctx, t.aura!.fx, t.aura!.color, u.x, u.y, (time - over.t) / 0.75, 74) }
    for (const e of p.events) if ((e.type === 'bounce' || e.type === 'catch' || e.type === 'wall') && time >= e.t && time < e.t + 0.4) {
      const o = sampleBall(p.ball, e.t), u = project(o.x, o.y, e.type === 'catch' ? o.z : 0), k = (time - e.t) / 0.4
      ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = e.type === 'catch' ? '#fff' : '#e7c08a'; ctx.lineWidth = 3
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, r0 = 8 + k * 14; path(ctx, [[u.x + Math.cos(a) * r0, u.y + Math.sin(a) * r0 * 0.6], [u.x + Math.cos(a) * (r0 + 7), u.y + Math.sin(a) * (r0 + 7) * 0.6]]); ctx.stroke() }
      ctx.restore()
    }
  }
  /** Debu kecil setiap telapak menapak. */
  private puff(ctx: Ctx, x: number, y: number, h: number, phase: number, dir: number): void { const k = (phase / Math.PI) % 1; dust(ctx, x - dir * h * 0.1, y + 1, h * 0.09, k, dir) }
  /** Penonton melompat dan mengibarkan bendera ketika bola jatuh aman atau melewati pagar. */
  private crowd(ctx: Ctx, level: number, now: number, flags: boolean): void {
    if (level < 0.05) return
    FANS.forEach((n, i) => { if (i % 3 || n.seed > level + 0.1) return; const a = this.view.reduceMotion ? 1 : Math.abs(Math.sin(now / 170 + n.seed * 40)); drawFan(ctx, n, level * (0.35 + 0.65 * a), flags && i % 15 === 0) })
  }
  /** Perayaan home run: satu lampu dermaga menyala per run; grand slam menembakkan sorotan empat warna. */
  private lamps(ctx: Ctx, lit: number, total: number, now: number): void {
    const cols = ['#ffd34d', '#ff5d5d', '#5cc4ff', '#7fe08a']
    LAMPS.forEach((l, i) => {
      if (i >= Math.max(total, 1)) return
      const on = i < lit, c = total === 4 ? cols[i]! : '#ffd34d'
      ctx.lineCap = 'round'; path(ctx, [[l.base.x, l.base.y], [l.top.x, l.top.y]]); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = '#70421f'; ctx.lineWidth = 5; ctx.stroke()
      if (on) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'
        const g = ctx.createRadialGradient(l.top.x, l.top.y, 2, l.top.x, l.top.y, 90); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.globalAlpha = 0.8; ctx.fillRect(l.top.x - 90, l.top.y - 90, 180, 180)
        if (total === 4) { const a = this.view.reduceMotion ? 0 : Math.sin(now / 420 + i) * 0.25, ex = l.top.x + Math.sin(a) * 620, ey = l.top.y + 560; path(ctx, [[l.top.x, l.top.y], [ex - 95, ey], [ex + 95, ey]], true); const h = ctx.createLinearGradient(l.top.x, l.top.y, ex, ey); h.addColorStop(0, c); h.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = h; ctx.globalAlpha = 0.4; ctx.fill() }
        ctx.restore()
      }
      // Lentera kaca berbingkai emas seperti di dermaga stadion.
      const { x, y } = l.top; limb(ctx, [[x - 13, y + 13], [x + 13, y + 13]], 4, '#8a5427', 2.5)
      path(ctx, [[x - 9, y - 10], [x + 9, y - 10], [x + 12, y + 9], [x - 12, y + 9]], true); shape(ctx, on ? '#fff3bd' : '#564c5f', 2.5); ctx.fillStyle = '#d9a236'; ctx.fillRect(x - 1.2, y - 10, 2.4, 19)
      path(ctx, [[x - 14, y - 10], [x, y - 22], [x + 14, y - 10]], true); shape(ctx, '#d9a236', 2.5)
    })
  }
}
