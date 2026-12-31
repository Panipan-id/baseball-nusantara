import Phaser from 'phaser'
import { ballAt, inZone, zoneToScreen, ZONE } from '../../core/pitch'
import { windowsFor } from '../../core/timing'
import { stream } from '../../core/rng'
import type { Hand } from '../../core/types'
import { url } from '../assets'
import { INK, ball, clamp01, disc, ease, path, type Ctx, type P } from '../art/draw'
import { FX, drawAura, drawImpact, drawShatter, drawTrail } from '../art/fx'
import { drawMini } from '../art/mini'
import { ART, seatCrowd, themeOf } from '../art/stadium'
import { SWING_MS, drawBatter, drawPitcher, mitt, type Look } from '../art/rig'
import { avatarLook, looksFor } from '../looks'
import { img } from '../assets'
import type { View } from '../view'
import { PITCH_JURUS } from '../../data/ultimates'
import { Painter } from './painter'

const FEET = { R: { x: 370, y: 665 }, L: { x: 910, y: 665 } } as const
const MOUND = { x: 640, y: 372, s: 0.45 } as const
/** Garis bawah pagar pada ilustrasi stadion, sebagai batas lapisan jauh dan dekat. */
const SPLIT = 547 / 1110
/** Penjaga yang terlihat dari kamera pemukul: [urutan tim, x, y kaki, tinggi]. */
const POSTS: ReadonlyArray<readonly [number, number, number, number]> = [[6, 322, 304, 40], [7, 738, 301, 38], [8, 958, 304, 40], [3, 812, 330, 50], [5, 476, 330, 50], [2, 1046, 372, 62], [4, 218, 372, 62]]

export class BatterScene extends Phaser.Scene {
  private far: Phaser.GameObjects.Image | null = null
  private near: Phaser.GameObjects.Image | null = null
  private baseX = 0
  /** Ayunan terakhir, supaya gerak kembali ke posisi siap selesai walau lemparan berikutnya sudah dimulai. */
  private last: { id: string; at: number; target: [number, number]; miss: boolean } | null = null
  private current = ''
  private looks: { key: string; batter: Look; pitcher: Look; field: Look[] } | null = null
  constructor(private readonly view: View) { super('batter') }

  create(): void { new Painter(this, 10, (c) => this.paint(c)); this.ensureStadium() }
  private ensureStadium(): void {
    const key = this.view.stadium
    if (this.current === key) return
    if (!this.textures.exists(key)) {
      if (!this.load.isLoading()) { this.load.image(key, url(`stadiums/${key}`)); this.load.start() }
      return
    }
    this.current = key
    this.far?.destroy(); this.near?.destroy()
    const src = this.textures.get(key).getSourceImage() as HTMLImageElement, k = 1280 / src.width, m = src.width / ART.w, top = 720 - src.height * k, cut = Math.round(src.height * SPLIT), side = Math.round(180 / k)
    // Dipisah menjadi lapisan jauh dan dekat. Tepinya dicerminkan untuk layar yang lebih lebar dari 16:9.
    const layer = (name: string, y: number, h: number, depth: number): Phaser.GameObjects.Image => {
      const id = `${key}:${name}`
      if (!this.textures.exists(id)) {
        const c = this.textures.createCanvas(id, src.width + side * 2, h)!, x = c.context
        if (name === 'jauh') {
          // Penonton duduk di bangku ilustrasi. Tepi diulang, bukan dicerminkan, supaya tulisan spanduk tetap terbaca.
          const seats = document.createElement('canvas'); seats.width = src.width; seats.height = h; const q = seats.getContext('2d')!; q.drawImage(src, 0, 0); q.scale(m, m); seatCrowd(q, key)
          for (const at of [side - src.width, side + src.width, side]) x.drawImage(seats, at, 0)
          c.refresh(); return this.add.image(-side * k, top + y * k, id).setOrigin(0, 0).setScale(k).setDepth(depth)
        }
        x.drawImage(src, 0, y, src.width, h, side, 0, src.width, h)
        // Tanah diteruskan ke samping mengikuti arah garis foul: [baris sumber, geser per piksel].
        const rows = [[0, 0], [620 * m - y, 0], [752 * m - y, -0.22], [806 * m - y, -0.24], [868 * m - y, 0.17], [h, 0.17]] as const
        for (let d = 0; d < side; d += 2) for (let i = 1; i < rows.length; i++) {
          const [v0, m0] = rows[i - 1]!, [v1, m1] = rows[i]!, y0 = v0 + m0 * d, y1 = v1 + m1 * d
          for (const [sx, X] of [[1, side - d - 2], [src.width - 3, side + src.width + d]] as const) x.drawImage(src, sx, y + v0, 2, v1 - v0, X, y0, 2.4, y1 - y0 + 0.8)
        }
        c.refresh()
      }
      return this.add.image(-side * k, top + y * k, id).setOrigin(0, 0).setScale(k).setDepth(depth)
    }
    this.baseX = -side * k
    this.far = layer('jauh', 0, cut + 1, 0); this.near = layer('dekat', cut, src.height - cut, 1)
  }
  update(): void {
    this.ensureStadium()
    const { layout: L, director: d } = this.view, cam = this.cameras.main
    const now = d.clock.now(), still = this.view.reduceMotion, r = d.runner
    let z = 1
    if (r && !still) z = 1 + 0.022 * ease((now - r.windupAt) / Math.max(1, r.ideal - r.windupAt)) * (d.phase === 'FIELD' ? 0 : 1)
    const drift = still ? 0 : Math.sin(now / 3800) * 3
    cam.setOrigin(0, 0).setZoom(L.res * z)
    // Kontak dengan jurus mengguncang kamera sebentar. Mode kurangi gerak tidak mengguncang.
    const c = d.contactAt, sh = c != null && now >= c && !still && d.turn?.aura?.ult && d.outcome?.kind === 'PLAY' ? 9 * Math.max(0, 1 - (now - c) / 260) : 0
    cam.setScroll(640 - L.vw / (2 * z) + Math.sin(now / 13) * sh, 480 - (480 + (L.vh - 720) / 2) / z + Math.cos(now / 17) * sh)
    this.far?.setX(this.baseX + drift)
    cam.setVisible(d.phase !== 'FIELD')
  }

  private paint(ctx: Ctx): void {
    const v = this.view, d = v.director, now = d.clock.now(), t = d.turn, r = d.runner
    if (!t || !r) { if (v.attract) this.idleBatter(ctx, now); return }
    const s = t.state
    const key = `${s.id}:${s.side}:${t.batter.id}:${v.avatar.hero}${v.avatar.color}${v.avatar.bat}${v.avatar.helm}${v.avatar.gloves}${v.avatar.shoes}`
    if (this.looks?.key !== key || !this.looks.pitcher.head) { const l = looksFor(s, v.avatar); this.looks = { key, batter: l.batter(t.batter.id), pitcher: l.defense[0]!, field: l.defense } }
    const { batter: bl, pitcher: pl } = this.looks
    const o = d.outcome, hand: Hand = t.batter.hand, grade = o?.verdict.grade
    this.glow(ctx, now, s.inning >= 7)

    // Penjaga di belakang pitcher, dari yang terjauh. Posisi menghindari jalur lemparan.
    for (const [i, x, y, h] of POSTS) drawMini(ctx, this.looks.field[i]!, { x, y, h, act: 'siap', phase: v.reduceMotion ? 0 : now / 430 + i * 1.7, dx: 0, away: false, glove: true, helmet: false })

    // Pitcher
    const wind = now < r.releaseAt ? (now - r.windupAt) / t.plan.windupMs : 1 + (now - r.releaseAt) / 620
    const foe = t.plan.jurus ? PITCH_JURUS[t.plan.jurus].color : null, foeFx = t.plan.jurus ? FX[t.plan.jurus] : null, along = (f: (k: number) => { x: number; y: number }): P[] => Array.from({ length: 11 }, (_, i) => { const p = f(i / 10); return [p.x, p.y] })
    if (foe && now - r.releaseAt < 500) { ctx.save(); ctx.translate(MOUND.x, MOUND.y); ctx.scale(0.5, 0.5); drawAura(ctx, foeFx!, foe, 0, 0, 400, true, v.reduceMotion ? 400 : now); ctx.restore() }
    ctx.save(); ctx.translate(MOUND.x, MOUND.y); ctx.scale(MOUND.s, MOUND.s); drawPitcher(ctx, pl, wind, now); ctx.restore()

    const contact = d.contactAt, solid = grade === 'PERFECT' || grade === 'GOOD' || grade === 'FOUL', hold = d.hold
    // Jeda kontak: gerakan tertahan, lalu melanjutkan dari pose yang sama.
    const vis = solid && contact != null && now > contact ? (now < contact + hold ? contact : now - hold) : now
    const ms = now - r.releaseAt, flight = t.plan.flightMs
    this.zone(ctx)
    if (ms >= 0 && !(solid && contact != null && now >= contact)) this.ring(ctx, now)

    // Bola
    const hitPoint = contact != null && solid ? ballAt(t.plan, contact - r.releaseAt) : null
    const ballLate = ms > flight + 90
    const drawBall = (): void => {
      if (ms < 0) return
      if (hitPoint && now >= contact!) {
        const q = Math.max(0, vis - contact!) / 1000
        const side = o!.play ? Math.sin((o!.play.launch.angle * Math.PI) / 180) : foulSide(o!.verdict.delta!, hand)
        const k = grade === 'FOUL' ? { x: side * 1150, y: -640 } : { x: side * 1500, y: -900 }
        const b = { x: hitPoint.x + k.x * q, y: hitPoint.y + k.y * q + (grade === 'FOUL' ? 520 * q * q : 0), r: Math.max(5, hitPoint.r * (1 - q * 1.6)) }
        if (q > 0) { if (t.aura) drawTrail(ctx, t.aura.fx, t.aura.color, along((i) => ({ x: hitPoint.x + (b.x - hitPoint.x) * i, y: hitPoint.y + (b.y - hitPoint.y) * i })), b.r * (t.aura.ult ? 1.25 : 1), now, t.aura.ult); else this.trail(ctx, hitPoint.x, hitPoint.y, b.x, b.y, b.r) }
        ball(ctx, b.x, b.y, b.r, now / 60)
        return
      }
      if (ballLate) return
      const b = ballAt(t.plan, ms), prev = ballAt(t.plan, Math.max(0, ms - 45))
      // Bola Gaib memudar di tengah jalan lalu muncul lagi menjelang plate. Cincin dan sasaran tidak ikut hilang.
      if (foe && foeFx === 'asap') for (const at of [0.16, 0.84]) { const p = ballAt(t.plan, flight * at); drawImpact(ctx, 'asap', foe, p.x, p.y, (b.u - at) / 0.26, 26 + p.r * 2.6) }
      const seen = t.plan.jurus === 'gaib' ? Math.max(1 - ease((b.u - 0.16) / 0.14), ease((b.u - 0.84) / 0.1)) : 1
      ctx.save(); ctx.globalAlpha = seen
      if (foe) drawTrail(ctx, foeFx!, foe, along((i) => ballAt(t.plan, Math.max(0, ms - (1 - i) * (foeFx === 'pita' ? 210 : 150)))), b.r, now); else this.trail(ctx, prev.x, prev.y, b.x, b.y, b.r * 0.8)
      ball(ctx, b.x, b.y, b.r, now / 90); ctx.restore()
    }
    if (ballLate && !solid) this.mitt(ctx, ms - flight - 90)

    // Pemukul
    const target = hitPoint ?? { ...zoneToScreen({ x: Math.max(-1.25, Math.min(1.25, t.plan.x)), y: Math.max(-1.15, Math.min(1.15, t.plan.y)) }) }
    const f = FEET[hand], m = hand === 'L' ? -1 : 1
    const load = ease((now - (r.releaseAt - 420)) / 380) * (1 - ease((ms - flight * 0.3) / (flight * 0.35)))
    const stride = ease((ms - flight * 0.25) / (flight * 0.4)) * (1 - ease((ms - flight - 420) / 300))
    // Kilau digambar di belakang bat supaya ujung bat dan bola tetap terlihat bertemu.
    if (hitPoint && now >= contact! && now < contact! + hold + 90) burst(ctx, hitPoint.x, hitPoint.y, (now - contact!) / (hold + 90), grade!)
    const local: [number, number] = [(target.x - f.x) * m, target.y - f.y], who = `${s.id}:${t.batter.id}`
    if (r.swingAt != null) this.last = { id: who, at: r.swingAt + now - vis, target: local, miss: grade === 'MISS' }
    const l = this.last, tail = r.swingAt == null && l?.id === who && now >= l.at && now - l.at < SWING_MS ? l : null
    if (t.aura) drawAura(ctx, t.aura.fx, t.aura.color, f.x, f.y, t.aura.ult ? 470 : 380, t.aura.ult, v.reduceMotion ? 400 : now)
    if (hitPoint && now >= contact! && o?.kind === 'PLAY') {
      const k = (now - contact!) / (hold + 220)
      if (t.aura?.ult) drawImpact(ctx, t.aura.fx, t.aura.color, hitPoint.x, hitPoint.y, k, 215); else if (t.aura) drawImpact(ctx, t.aura.fx, t.aura.color, hitPoint.x, hitPoint.y, k, 120)
      if (foe) drawShatter(ctx, foe, hitPoint.x, hitPoint.y, k, 170)
    }
    ctx.save(); ctx.translate(f.x, f.y); ctx.scale(m, 1)
    drawBatter(ctx, bl, { swing: tail ? now - tail.at : r.swingAt == null ? null : vis - r.swingAt, load, stride, target: tail?.target ?? local, idle: v.reduceMotion ? 0 : now, miss: tail?.miss ?? grade === 'MISS' }, t.batter.look < 0 ? img(`heroes/${v.avatar.bat}`) : null, m < 0)
    ctx.restore()
    drawBall()
  }

  private idleBatter(ctx: Ctx, now: number): void {
    const f = FEET.R
    ctx.save(); ctx.translate(f.x, f.y)
    drawBatter(ctx, avatarLook(this.view.avatar), { swing: null, load: 0, stride: 0, target: [270, -180], idle: now }, img(`heroes/${this.view.avatar.bat}`), false)
    ctx.restore()
  }
  private zone(ctx: Ctx): void {
    const { cx, cy, halfW: w, halfH: h } = ZONE, c = 24
    for (const [col, lw] of [[INK, 7], ['#ffffff', 3.4]] as const) {
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.globalAlpha = col === INK ? 0.55 : 1
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { path(ctx, [[cx + sx * (w - c), cy + sy * h], [cx + sx * w, cy + sy * h], [cx + sx * w, cy + sy * (h - c)]]); ctx.stroke() }
    }
    ctx.globalAlpha = 1
  }
  private ring(ctx: Ctx, now: number): void {
    const d = this.view.director, r = d.runner!, t = d.turn!, p = zoneToScreen(t.plan), w = windowsFor(t.batter.contact, t.batter.perk)
    const k = (now - r.releaseAt) / (r.ideal - r.releaseAt), off = now - r.ideal, inside = inZone(t.plan), assist = t.assist
    const rad = Math.max(8, 112 + (26 - 112) * k), fade = off > 0 ? 1 - clamp01(off / (w.edge * 1.1)) : 1
    if (fade <= 0) return
    const abs = Math.abs(off)
    let col = '#ffffff'
    if (assist && inside) { if (abs <= w.perfect) col = '#ffcf33'; else if (abs <= w.good) col = '#6fe36a' }
    if (assist && !inside) col = '#5cc4ff'
    ctx.save(); ctx.globalAlpha = 0.9 * fade
    if (assist && !inside) ctx.setLineDash([11, 9])
    // Sasaran tetap di titik tujuan
    for (const [c, lw] of [[INK, 6], [assist && !inside ? '#5cc4ff' : '#ffffff', 2.6]] as const) { ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, 7); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.globalAlpha = (c === INK ? 0.4 : 0.85) * fade; ctx.stroke() }
    ctx.globalAlpha = fade
    for (const [c, lw] of [[INK, 9], [col, abs <= w.perfect && assist && inside ? 7 : 4.6]] as const) { ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 7); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.globalAlpha = (c === INK ? 0.45 : 1) * fade; ctx.stroke() }
    ctx.setLineDash([])
    // Dua takik di kiri dan kanan bertemu tepat di sasaran pada waktu ideal
    for (const s of [-1, 1]) {
      const x0 = p.x + s * rad, x1 = p.x + s * 26
      path(ctx, [[x0 - s * 9, p.y], [x0 + s * 7, p.y - 9], [x0 + s * 7, p.y + 9]], true); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = col; ctx.fill()
      path(ctx, [[x1 + s * 2, p.y], [x1 - s * 11, p.y]]); ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4; ctx.stroke()
    }
    if (assist && !inside) {
      // Simbol tahan: dua batang jeda
      const y = p.y + (t.plan.y > 1 ? -52 : 52)
      disc(ctx, p.x, y, 17, 17, '#1f6fa8', 3); for (const s of [-1, 1]) { path(ctx, [[p.x + s * 5, y - 7], [p.x + s * 5, y + 7]]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4.5; ctx.stroke() }
    }
    ctx.restore()
  }
  private trail(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, r: number): void {
    if (Math.hypot(x1 - x0, y1 - y0) < 2) return
    const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,250,225,.75)')
    ctx.strokeStyle = g; ctx.lineWidth = r * 1.7; ctx.lineCap = 'round'; path(ctx, [[x0, y0], [x1, y1]]); ctx.stroke()
  }
  private mitt(ctx: Ctx, ms: number): void {
    const t = this.view.director.turn!, b = ballAt(t.plan, t.plan.flightMs + 90), k = clamp01(ms / 90), s = 1 + 0.18 * Math.sin(Math.PI * k), a = 1 - ease((ms - 380) / 200)
    if (a <= 0) return
    ctx.save(); ctx.globalAlpha = a; ctx.translate(b.x, b.y + 6); ctx.scale(s, s)
    mitt(ctx, 0, 4, 0.12, 1.9); ball(ctx, 0, 0, 16, 0.6)
    ctx.restore()
    if (ms < 180) { ctx.save(); ctx.globalAlpha = 1 - ms / 180; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; for (let i = 0; i < 8; i++) { const an = (i / 8) * Math.PI * 2, q = 46 + ms * 0.16; path(ctx, [[b.x + Math.cos(an) * q, b.y + Math.sin(an) * q], [b.x + Math.cos(an) * (q + 13), b.y + Math.sin(an) * (q + 13)]]); ctx.stroke() } ctx.restore() }
  }
  /** Lampu stadion pada ilustrasi. Malam selalu menyala, dan semua stadion menyala terang pada inning akhir. */
  private glow(ctx: Ctx, now: number, late: boolean): void {
    const T = themeOf(this.view.stadium), base = late ? 0.42 : T.night ? 0.2 : 0
    if (!base) return
    ctx.save(); ctx.globalCompositeOperation = 'lighter'
    for (const [u, w] of T.lights) { const x = u * 0.8, y = 720 - (1110 - w) * 0.8, a = base * (this.view.reduceMotion ? 1 : 0.9 + 0.1 * Math.sin(now / 170 + u) * Math.sin(now / 610 + u * 2)), R = late ? 150 : 110, g = ctx.createRadialGradient(x, y, 3, x, y, R); g.addColorStop(0, `rgba(${T.glow},${a})`); g.addColorStop(1, `rgba(${T.glow},0)`); ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2) }
    ctx.restore()
  }
}
/** Foul dini mengarah ke sisi tarik pemukul. */
const foulSide = (delta: number, hand: Hand): number => (delta < 0 ? -1 : 1) * (hand === 'R' ? 1 : -1)
function burst(ctx: Ctx, x: number, y: number, k: number, grade: string): void {
  const r = stream(Math.round(x * 31 + y), 'visual'), a = 1 - clamp01(k), big = grade === 'PERFECT' ? 1.5 : grade === 'GOOD' ? 1 : 0.6
  ctx.save(); ctx.globalAlpha = a
  // Kilau di belakang bintang kontak
  const R = 150 * big, g = ctx.createRadialGradient(x, y, 6, x, y, R); g.addColorStop(0, 'rgba(255,250,200,.95)'); g.addColorStop(0.35, 'rgba(255,205,60,.6)'); g.addColorStop(1, 'rgba(255,170,30,0)'); ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2)
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineCap = 'round'; for (let i = 0; i < 9; i++) { const an = i * 0.7 + 0.2, q0 = (70 + 40 * k) * big, q1 = q0 + (22 + (i % 3) * 14) * big; ctx.lineWidth = 5 - (i % 3); path(ctx, [[x + Math.cos(an) * q0, y + Math.sin(an) * q0], [x + Math.cos(an) * q1, y + Math.sin(an) * q1]]); ctx.stroke() }
  ctx.translate(x, y); ctx.rotate(r() * 2)
  ctx.beginPath(); for (let i = 0; i < 20; i++) { const q = (i % 2 ? 24 : 50 + r() * 22) * big * (0.75 + 0.5 * k), an = (i / 20) * Math.PI * 2; ctx.lineTo(Math.cos(an) * q, Math.sin(an) * q) } ctx.closePath()
  ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fillStyle = grade === 'PERFECT' ? '#ffc928' : grade === 'GOOD' ? '#fff0a8' : '#e8e4ea'; ctx.fill()
  ctx.restore()
}
