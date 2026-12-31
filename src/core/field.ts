import { DEFENSE, DERBY, FIELD } from '../data/balance'
import { range, stream, type Rng } from './rng'
import { windowsFor } from './timing'
import { BASE_POS, arrival, decideAdvances, dist, runnerKeys, runSpeed, throwTime, type Candidate } from './runners'
import type { BallSample, Grade, Key, Play, PlayEvent, PlayKind, Player, RunnerTrack } from './types'

const RAD = Math.PI / 180
export interface PlayContext {
  /** Mode derbi memakai campuran sudut yang lebih sering melambung. */
  derby?: boolean
  batter: Player
  bases: [string | null, string | null, string | null]
  speedOf: (id: string) => number
  outs: number
  /** Run yang dibutuhkan untuk walk-off, atau null bila play tak bisa mengakhiri laga. */
  walkOff: number | null
  defense?: ReadonlyArray<readonly [number, number]>
}
export interface Contact { grade: Extract<Grade, 'PERFECT' | 'GOOD' | 'FOUL'>; delta: number; pitchX: number }

export const fenceAt = (deg: number): number => FIELD.fenceBase + FIELD.fenceExtra * Math.cos(2 * deg * RAD)
export const polar = (deg: number, d: number): { x: number; y: number } => ({ x: d * Math.sin(deg * RAD), y: d * Math.cos(deg * RAD) })

export function launchFor(batter: Player, c: Contact, r: Rng, derby = false): Play['launch'] {
  const w = windowsFor(batter.contact, batter.perk)
  const side = batter.hand === 'R' ? 1 : -1
  const spread = range(r, -FIELD.spreadDeg, FIELD.spreadDeg)
  let angle = (c.delta / w.good) * FIELD.timingDeg * side + FIELD.locationDeg * c.pitchX + spread
  const jit = range(r, -FIELD.speedJitter, FIELD.speedJitter)
  const perfect = c.grade === 'PERFECT'
  const speed = (perfect ? FIELD.perfectSpeed + FIELD.perfectPower * batter.power : FIELD.goodSpeed + FIELD.goodPower * batter.power) + (batter.perk?.exit ?? 0) + jit
  const roll = r(), mixes = derby ? DERBY : FIELD, m = perfect ? mixes.mixPerfect : mixes.mixGood
  const lie: 0 | 1 | 2 = roll < m[0]! ? 0 : roll < m[0]! + m[1]! ? 1 : 2
  const loft = range(r, FIELD.angles[lie]![0]!, FIELD.angles[lie]![1]!)
  if (c.grade === 'FOUL') {
    const dir = Math.sign(c.delta * side) || 1
    angle = dir * range(r, 52, 78)
    return { angle, speed: speed * 0.8, loft: Math.max(loft, 20), lie }
  }
  // Bola fair selalu berada di antara dua garis.
  return { angle: Math.max(-44, Math.min(44, angle)), speed, loft, lie }
}

interface Flight { samples: BallSample[]; events: PlayEvent[]; firstBounce: number; homer: number | null }
export function flyBall(launch: Play['launch']): Flight {
  const a = launch.loft * RAD, dir = polar(launch.angle, 1), fence = fenceAt(launch.angle)
  const samples: BallSample[] = [], events: PlayEvent[] = [{ t: 0, type: 'contact' }]
  const dt = FIELD.stepS, g = FIELD.gravity
  let d = 0, z: number = FIELD.contactHeight, vd = launch.speed * Math.cos(a), vz = launch.speed * Math.sin(a)
  let firstBounce = Infinity, homer: number | null = null, rolling = false
  for (let i = 0; i * dt <= FIELD.maxS; i++) {
    const t = i * dt
    samples.push({ t, x: dir.x * d, y: dir.y * d, z })
    if (rolling && Math.abs(vd) < FIELD.stopSpeed) break
    if (homer != null && (z < 0.2 || t > homer + 1.6)) break
    const pd = d
    d += vd * dt
    if (rolling) vd -= Math.sign(vd) * Math.min(Math.abs(vd), FIELD.rollDecel * dt)
    else {
      z += vz * dt - 0.5 * g * dt * dt
      vz -= g * dt
      if (z <= 0) {
        z = 0
        if (homer == null) {
          if (firstBounce === Infinity) firstBounce = t + dt
          events.push({ t: t + dt, type: 'bounce' })
        }
        vz = -vz * FIELD.bounceVertical; vd *= FIELD.bounceHorizontal
        if (vz < 1) { vz = 0; rolling = true }
      }
    }
    if (homer == null && pd < fence && d >= fence) {
      if (firstBounce === Infinity && z > FIELD.fenceHeight) { homer = t + dt; events.push({ t: homer, type: 'overFence' }) }
      else { d = fence - 0.05; vd = -Math.abs(vd) * FIELD.wallBounce; z = Math.min(z, FIELD.fenceHeight); events.push({ t: t + dt, type: 'wall' }) }
    }
  }
  return { samples, events, firstBounce, homer }
}

interface Grab { fielder: number; t: number; at: BallSample }
/** Titik potong paling awal yang benar-benar terjangkau dengan reaksi dan kecepatan lari penjaga. */
function firstGrab(samples: BallSample[], spots: Array<{ x: number; y: number }>): Grab {
  for (const s of samples) {
    if (s.z > FIELD.gloveHeight || s.t < FIELD.reactS) continue
    if (Math.hypot(s.x, s.y) > fenceAt(Math.atan2(s.x, s.y) / RAD)) continue
    let best = -1, bd = Infinity
    for (let f = 0; f < spots.length; f++) {
      const need = Math.max(0, dist(spots[f]!, s) - FIELD.gloveReach)
      if (need <= FIELD.fielderSpeed * (s.t - FIELD.reactS) && need < bd) { bd = need; best = f }
    }
    if (best >= 0) return { fielder: best, t: s.t, at: s }
  }
  // Bola sudah berhenti: penjaga terdekat berjalan mengambilnya.
  const end = samples[samples.length - 1]!
  let best = 0, bd = Infinity
  spots.forEach((p, i) => { const dd = Math.max(0, dist(p, end) - FIELD.gloveReach); if (dd < bd) { bd = dd; best = i } })
  return { fielder: best, t: Math.max(end.t, FIELD.reactS + bd / FIELD.fielderSpeed), at: end }
}

const POS_NAME = ['pitcher', 'catcher', 'first base', 'second base', 'third base', 'shortstop', 'left field', 'center field', 'right field']
const HIT: Record<number, PlayKind> = { 1: 'SINGLE', 2: 'DOUBLE', 3: 'TRIPLE', 4: 'HOME_RUN' }

export function resolvePlay(ctx: PlayContext, contact: Contact, seed: number): Play {
  const launch = launchFor(ctx.batter, contact, stream(seed, 'field'), ctx.derby)
  return playLaunch(ctx, launch)
}

export function playLaunch(ctx: PlayContext, launch: Play['launch']): Play {
  const fl = flyBall(launch)
  const events = [...fl.events]
  const spots = (ctx.defense ?? DEFENSE).map(([a, d]) => polar(a, d))
  const cands: Candidate[] = [{ id: ctx.batter.id, from: 0, speed: ctx.batter.speed, ...(ctx.batter.perk?.jump ? { jump: ctx.batter.perk.jump } : {}) }]
  ctx.bases.forEach((id, i) => { if (id) cands.push({ id, from: i + 1, speed: ctx.speedOf(id) }) })
  const fielders: Key[][] = spots.map((p) => [{ t: 0, ...p }, { t: FIELD.reactS, ...p }])
  const base = { launch, flight: Math.min(fl.firstBounce, fl.homer ?? Infinity) }

  if (fl.homer != null) {
    const runners = cands.sort((a, b) => b.from - a.from).map((c): RunnerTrack => ({ id: c.id, from: c.from as 0, to: 4, out: false, keys: runnerKeys(c, 4, false) }))
    for (const r of runners) for (const k of r.keys.slice(1)) {
      const b = r.from + r.keys.indexOf(k)
      events.push(b === 4 ? { t: k.t, type: 'run', runner: r.id } : { t: k.t, type: 'base', runner: r.id, base: b })
    }
    // Penjaga luar mengejar sampai pagar lalu berhenti.
    const target = polar(launch.angle, fenceAt(launch.angle) - 1.5)
    const chaser = nearest(spots, target, [])
    moveTo(fielders[chaser]!, target, FIELD.reactS)
    events.sort((a, b) => a.t - b.t)
    const runs = runners.map((r) => r.id)
    return { ...base, kind: 'HOME_RUN', ball: fl.samples, fielders, runners, events, bases: [null, null, null], runs, outs: 0, reason: `Melewati pagar ${Math.round(fenceAt(launch.angle))} m`, endT: Math.max(...events.map((e) => e.t)) }
  }

  const grab = firstGrab(fl.samples, spots)
  const g = { x: grab.at.x, y: grab.at.y }
  const gf = grab.fielder
  moveArrive(fielders[gf]!, g, grab.t)
  const samples = fl.samples.filter((s) => s.t <= grab.t)
  samples.push({ ...grab.at, t: grab.t, z: Math.max(grab.at.z, 0.3) })
  while (events.length && events[events.length - 1]!.t > grab.t) events.pop()

  if (grab.t < fl.firstBounce) {
    events.push({ t: grab.t, type: 'catch', fielder: gf }, { t: grab.t, type: 'out', runner: ctx.batter.id })
    const runners = cands.map((c): RunnerTrack => {
      const keys = c.from === 0 ? partial(c, grab.t) : runnerKeys(c, c.from, true)
      return { id: c.id, from: c.from as 0, to: c.from as 0, out: c.from === 0, keys }
    })
    const kind: PlayKind = launch.lie === 2 ? 'FLY_OUT' : 'LINE_OUT'
    return { ...base, kind, ball: samples, fielders, runners, events, bases: [...ctx.bases], runs: [], outs: 1, reason: `Ditangkap ${POS_NAME[gf]} sebelum memantul`, endT: Math.max(grab.t + 0.35, ...runners.map((r) => r.keys[r.keys.length - 1]!.t).filter(() => ctx.bases.some(Boolean))) }
  }
  events.push({ t: grab.t, type: 'pickup', fielder: gf })

  // Waktu bola sampai di tiap base, termasuk menunggu penerima menutup base.
  const cover = (b: number): { receiver: number; arrive: number; self: boolean } => {
    const p = BASE_POS[b]!
    const rc = nearest(spots, p, [gf])
    const rcAt = FIELD.reactS + dist(spots[rc]!, p) / FIELD.fielderSpeed
    const thrown = Math.max(grab.t + throwTime(dist(g, p)), rcAt)
    const self = grab.t + dist(g, p) / FIELD.fielderSpeed
    return self <= thrown ? { receiver: gf, arrive: self, self: true } : { receiver: rc, arrive: thrown, self: false }
  }
  const covers = [cover(4), cover(1), cover(2), cover(3), cover(4)]
  const batter = cands[0]!
  const first = covers[1]!
  // Seri dimenangkan pelari.
  const safe = arrival(batter, 1) <= first.arrive
  const adv = decideAdvances(cands, (b) => covers[b]!.arrive, safe)

  if (!safe) {
    const third = ctx.outs >= 2
    const runners = adv.map((c): RunnerTrack => ({ id: c.id, from: c.from as 0, to: (c.from === 0 ? 0 : c.to) as 0, out: c.from === 0, keys: c.from === 0 ? runnerKeys(c, 1, false) : runnerKeys(c, c.to, c.to === c.from) }))
    const bases: Play['bases'] = [null, null, null]
    const runs: string[] = []
    for (const r of runners) {
      if (r.out) continue
      if (r.to === 4) { if (!third) runs.push(r.id) } else bases[r.to - 1] = r.id
      if (r.to > r.from && !(third && r.to === 4)) events.push(r.to === 4 ? { t: last(r.keys).t, type: 'run', runner: r.id } : { t: last(r.keys).t, type: 'base', runner: r.id, base: r.to })
    }
    deliver(1)
    events.push({ t: first.arrive, type: 'out', runner: batter.id })
    return finish('GROUND_OUT', runners, bases, runs, 1, first.self ? `${cap(POS_NAME[gf]!)} menginjak base lebih dulu` : `Lemparan ${POS_NAME[gf]} tiba ${(arrival(batter, 1) - first.arrive).toFixed(2)} dtk lebih cepat`)
  }

  let batterTo = adv.find((c) => c.from === 0)!.to
  const runs: string[] = []
  const tracks = adv.map((c) => ({ c, to: c.to }))
  if (ctx.walkOff != null) {
    // Hit biasa berhenti ketika run penentu sah.
    const scorers = tracks.filter((t) => t.to === 4)
    if (scorers.length >= ctx.walkOff) {
      const win = scorers[ctx.walkOff - 1]!
      for (const t of scorers.slice(ctx.walkOff)) t.to = 3
      batterTo = Math.max(1, Math.min(batterTo, 4 - win.c.from, 3))
      let lim = 4
      for (const t of tracks) if (t.to < 4) { t.to = Math.max(t.c.from, Math.min(t.to, lim - 1)); lim = t.to }
      tracks.find((t) => t.c.from === 0)!.to = Math.min(batterTo, lim)
      batterTo = tracks.find((t) => t.c.from === 0)!.to
    }
  }
  const bases: Play['bases'] = [null, null, null]
  const runners = tracks.map(({ c, to }): RunnerTrack => {
    const keys = runnerKeys(c, to, to === c.from)
    if (to === 4) runs.push(c.id)
    else if (to > 0) bases[to - 1] = c.id
    if (to > c.from) keys.slice(1).forEach((k, i) => { const b = c.from + i + 1; events.push(b === 4 ? { t: k.t, type: 'run', runner: c.id } : { t: k.t, type: 'base', runner: c.id, base: b }) })
    return { id: c.id, from: c.from as 0, to: to as 1, out: false, keys }
  })
  // Lempar ke base dengan selisih paling tipis agar adu cepatnya terlihat.
  let target = Math.min(4, batterTo + 1), gap = Infinity
  for (const { c, to } of tracks) if (to > c.from) { const m = covers[to]!.arrive - arrival(c, to); if (m >= 0 && m < gap) { gap = m; target = to } }
  deliver(target)
  const why = launch.lie === 0 ? 'Bola tanah lolos dari penjaga' : grab.t > 3.4 ? 'Bola jatuh di celah penjaga' : 'Bola jatuh di depan penjaga'
  return finish(HIT[batterTo]!, runners, bases, runs, 0, why)

  function deliver(b: number): void {
    const cv = covers[b]!, p = BASE_POS[b]!
    if (cv.self) { fielders[gf]!.push({ t: cv.arrive, ...p }); samples.push({ t: cv.arrive, ...p, z: 1 }) }
    else {
      moveTo(fielders[cv.receiver]!, p, FIELD.reactS)
      const go = cv.arrive - dist(g, p) / FIELD.throwSpeed
      samples.push({ t: go, ...g, z: 1.6 })
      const n = 10
      for (let i = 1; i <= n; i++) { const k = i / n; samples.push({ t: go + (cv.arrive - go) * k, x: g.x + (p.x - g.x) * k, y: g.y + (p.y - g.y) * k, z: 1.5 + Math.sin(Math.PI * k) * dist(g, p) * 0.06 }) }
      events.push({ t: go, type: 'throw', fielder: gf, base: b, receiver: cv.receiver, arrive: cv.arrive })
    }
    // Penjaga lain menutup base terdekat.
    for (const o of [1, 2, 3]) if (o !== b) {
      const rc = nearest(spots.slice(0, 6), BASE_POS[o]!, [gf, cv.receiver])
      if (fielders[rc]!.length === 2) moveTo(fielders[rc]!, BASE_POS[o]!, FIELD.reactS)
    }
  }
  function finish(kind: PlayKind, runners: RunnerTrack[], bases: Play['bases'], runs: string[], outs: 0 | 1, reason: string): Play {
    events.sort((a, b) => a.t - b.t)
    const endT = Math.max(...events.map((e) => (e.type === 'throw' ? e.arrive : e.t)), ...runners.map((r) => last(r.keys).t))
    return { ...base, kind, ball: samples, fielders, runners, events, bases, runs, outs, reason, endT }
  }
}

const last = <T,>(a: T[]): T => a[a.length - 1]!
const cap = (s: string): string => s[0]!.toUpperCase() + s.slice(1)
function nearest(spots: Array<{ x: number; y: number }>, p: { x: number; y: number }, skip: number[]): number {
  let best = -1, bd = Infinity
  spots.forEach((s, i) => { if (skip.includes(i)) return; const d = dist(s, p); if (d < bd) { bd = d; best = i } })
  return best
}
function moveTo(keys: Key[], p: { x: number; y: number }, from: number): void { keys.push({ t: from + dist(last(keys), p) / FIELD.fielderSpeed, x: p.x, y: p.y }) }
/** Sampai di titik tangkap tepat waktu; sisa jarak dalam jangkauan sarung tangan ditutup dengan menjulur. */
function moveArrive(keys: Key[], p: { x: number; y: number }, t: number): void {
  const s = last(keys), d = dist(s, p), need = Math.max(0, d - FIELD.gloveReach)
  const k = d > 0 ? need / d : 0, q = { x: s.x + (p.x - s.x) * k, y: s.y + (p.y - s.y) * k }
  const at = FIELD.reactS + need / FIELD.fielderSpeed
  if (at < t) keys.push({ t: at, ...q })
  keys.push({ t: Math.max(t, at), ...q })
}
function partial(c: Candidate, t: number): Key[] {
  const total = arrival(c, 1), k = Math.min(1, t / total), b = BASE_POS[1]!
  return [{ t: 0, x: 0, y: 0 }, { t, x: b.x * k, y: b.y * k }]
}
export function sampleKeys(keys: Key[], t: number): { x: number; y: number; moving: boolean; dx: number; dy: number } {
  if (t <= keys[0]!.t) return { x: keys[0]!.x, y: keys[0]!.y, moving: false, dx: 0, dy: -1 }
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1]!, b = keys[i]!
    if (t <= b.t) { const k = (t - a.t) / Math.max(1e-6, b.t - a.t), m = dist(a, b) > 0.05; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, moving: m, dx: b.x - a.x, dy: b.y - a.y } }
  }
  const e = last(keys)
  return { x: e.x, y: e.y, moving: false, dx: 0, dy: -1 }
}
export function sampleBall(s: BallSample[], t: number): BallSample {
  let lo = 0, hi = s.length - 1
  if (t >= s[hi]!.t) return s[hi]!
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s[m]!.t <= t) lo = m; else hi = m }
  const a = s[lo]!, b = s[hi]!, k = Math.max(0, Math.min(1, (t - a.t) / Math.max(1e-6, b.t - a.t)))
  return { t, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }
}
export { runSpeed }
