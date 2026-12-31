import { PHASE, TIMING } from '../data/balance'
import type { MatchState, Outcome } from '../core/match'
import { sampleKeys } from '../core/field'
import type { PitchPlan, Play, PlayEvent, Player } from '../core/types'
import { GameClock } from './clock'
import { PitchRunner } from './pitchRunner'
import type { UltKind } from '../core/power'
import type { Aura } from './art/fx'
import { play as sound, react } from './audio'

export type Phase = 'IDLE' | 'SIMULATE' | 'INTRO' | 'SET' | 'WINDUP' | 'FLIGHT' | 'RESOLVE' | 'FIELD' | 'COMMIT' | 'FINAL'
export interface Turn {
  state: MatchState
  plan: PitchPlan
  batter: Player
  /** Pitch pertama dalam giliran mendapat jeda siap lebih panjang. */
  first: boolean
  assist: boolean
  /** Warna bantuan yang aktif untuk aura dan jejak bola. */
  aura?: Aura | null
  resolve: (swing: number | null) => Outcome
}
export interface Hooks {
  /** Ayunan sudah dinilai, dampak belum diterapkan. */
  onVerdict: (o: Outcome, r: PitchRunner) => void
  onLate: (r: PitchRunner) => void
  onRun: (count: number, runner: string) => void
  onResult: (o: Outcome) => void
  /** Terapkan hasil. Dipanggil tepat sekali per pitch. */
  onCommit: (o: Outcome, r: PitchRunner) => void
  /** Tayangan selesai; pemanggil memutuskan pitch berikutnya. */
  onDone: (o: Outcome) => void
  onPhase: (p: Phase) => void
}
export interface FieldView { play: Play; at: number; dur: number; real: number; grabT: number; runs: number; label: boolean }

/** Mesin status satu pitch sampai hasilnya. Seluruh fase dihitung dari jam permainan, tanpa setTimeout. */
export class Director {
  readonly clock = new GameClock()
  phase: Phase = 'IDLE'
  turn: Turn | null = null
  runner: PitchRunner | null = null
  outcome: Outcome | null = null
  contactAt: number | null = null
  field: FieldView | null = null
  skipped = false
  private until = 0
  private committed = false
  private resultShown = false
  private flags = new Set<string>()
  private eventIx = 0
  private events: PlayEvent[] = []
  constructor(private hooks: Hooks) {}

  private set(p: Phase): void { if (this.phase !== p) { this.phase = p; this.hooks.onPhase(p) } }
  private once(k: string, fn: () => void): void { if (!this.flags.has(k)) { this.flags.add(k); fn() } }

  start(turn: Turn): void {
    this.turn = turn; this.outcome = null; this.contactAt = null; this.field = null; this.committed = false; this.resultShown = false; this.skipped = false
    this.flags.clear(); this.eventIx = 0
    this.runner = new PitchRunner(turn.plan, this.clock.now(), turn.first ? PHASE.setFirstMs : PHASE.setMs, turn.batter.contact, turn.batter.perk)
    this.set(turn.first ? 'INTRO' : 'SET')
  }
  stop(p: Phase = 'IDLE'): void { this.turn = null; this.runner = null; this.outcome = null; this.field = null; this.contactAt = null; this.set(p) }
  press(stamp: number): void {
    if (this.clock.paused || !this.runner) return
    const at = this.clock.at(stamp)
    if (this.outcome) { if (this.runner.swingAt == null && at > this.runner.deadline) this.once('late', () => { this.runner!.lateAt = at; this.hooks.onLate(this.runner!) }); return }
    this.runner.press(at)
  }
  /** Majukan tayangan ke hasil akhir yang sama. */
  skip(): void { if (this.phase === 'FIELD' && this.field) this.skipped = true }
  get acceptsSwing(): boolean { return this.runner != null && !this.clock.paused && (this.phase === 'INTRO' || this.phase === 'SET' || this.phase === 'WINDUP' || this.phase === 'FLIGHT' || this.phase === 'RESOLVE') }

  update(now = this.clock.now()): void {
    const r = this.runner, t = this.turn
    if (!r || !t || this.clock.paused) return
    if (!this.outcome) {
      const p = r.phase(now)
      if (p === 'WINDUP') this.set('WINDUP')
      if (p === 'FLIGHT') { this.set('FLIGHT'); this.once('release', () => sound(t.plan.jurus ? `lempar-${t.plan.jurus}` : 'pitch')) }
      const v = r.poll(now)
      if (!v) return
      const o = (this.outcome = t.resolve(r.swingRel))
      if (o.verdict.grade !== v.grade) throw new Error(`Penilaian tidak konsisten: ${v.grade} dan ${o.verdict.grade}`)
      if (r.swingAt != null) this.contactAt = r.swingAt + TIMING.batLeadMs
      const plate = r.releaseAt + t.plan.flightMs
      this.until = o.kind === 'PLAY' ? this.contactAt! + this.hold + PHASE.followMs : o.verdict.grade === 'FOUL' ? this.contactAt! + PHASE.foulMs : Math.max(plate + 90, this.contactAt ?? 0) + (r.swingAt != null ? PHASE.missMs : PHASE.deadBallMs)
      this.set('RESOLVE')
      this.hooks.onVerdict(o, r)
      if (r.lateAt != null) this.once('late', () => this.hooks.onLate(r))
    }
    if (this.phase === 'RESOLVE') this.resolveStep(now, r, t)
    else if (this.phase === 'FIELD') this.fieldStep(now)
  }
  /** Jeda efek kontak, berlangsung setelah penilaian input. */
  get hold(): number { const g = this.outcome?.verdict.grade; return g === 'PERFECT' ? PHASE.hitStopPerfect : g === 'GOOD' ? PHASE.hitStopGood : 0 }

  private resolveStep(now: number, r: PitchRunner, t: Turn): void {
    const o = this.outcome!, plate = r.releaseAt + t.plan.flightMs
    if (o.verdict.grade === 'FOUL') { if (now >= this.contactAt!) this.once('hit', () => { sound('tick'); this.dead(o, r) }) }
    else if (o.kind === 'PLAY') {
      if (now >= this.contactAt!) this.once('hit', () => {
        sound(o.verdict.grade === 'PERFECT' ? 'perfect' : 'good', Math.max(0, Math.min(1, (o.play!.launch.speed - 24) / 18)))
        if (t.aura?.ult) sound(`pukul-${t.aura.id.slice(4) as UltKind}`)
        if (t.plan.jurus) sound('balas')
      })
      if (now >= this.until) this.enterField(now, o.play!)
      return
    } else {
      if (r.swingAt != null && now >= r.swingAt + 40) this.once('whiff', () => sound('whiff'))
      if (now >= plate + 90) this.once('mitt', () => { sound('mitt'); this.dead(o, r); if (o.kind === 'STRIKEOUT') react('gagal'); if (o.kind === 'WALK') react('jalan') })
    }
    if (now >= this.until) this.done(o)
  }
  private dead(o: Outcome, r: PitchRunner): void { this.commit(o, r); this.hooks.onResult(o) }
  private commit(o: Outcome, r: PitchRunner): void { if (this.committed) return; this.committed = true; this.hooks.onCommit(o, r) }
  private done(o: Outcome): void { this.set('COMMIT'); this.hooks.onDone(o) }

  private enterField(now: number, p: Play): void {
    const hr = p.kind === 'HOME_RUN'
    const grabT = hr ? p.events.find((e) => e.type === 'overFence')!.t + 0.5 : p.events.find((e) => e.type === 'catch' || e.type === 'pickup')!.t
    const dur = hr ? Math.min(PHASE.hrMaxMs, Math.max(PHASE.hrMinMs, 3000 + p.runs.length * 250)) : Math.min(PHASE.fieldMaxMs, Math.max(PHASE.fieldMinMs, p.endT * 330))
    this.field = { play: p, at: now, dur, real: 0, grabT, runs: 0, label: false }
    this.events = p.events; this.eventIx = 0
    this.set('FIELD')
  }
  /** Waktu tayang → waktu simulasi. Bagian sebelum bola diambil diputar lebih lambat agar mudah diikuti. */
  private warp(f: FieldView, ms: number): number {
    const k = Math.max(0, Math.min(1, ms / f.dur)), end = Math.max(f.play.endT, f.grabT + 0.01), split = f.grabT / end > 0.9 ? 1 : 0.58
    if (split === 1) return k * end
    return k < split ? (k / split) * f.grabT : f.grabT + ((k - split) / (1 - split)) * (end - f.grabT)
  }
  private fieldStep(now: number): void {
    const f = this.field!, o = this.outcome!
    const ms = this.skipped ? f.dur + (this.flags.has('skipTail') ? now - f.at : 0) : now - f.at
    if (this.skipped) this.once('skipTail', () => { f.at = now })
    f.real = this.warp(f, ms)
    while (this.eventIx < this.events.length && this.events[this.eventIx]!.t <= f.real + 1e-6) this.fire(this.events[this.eventIx++]!, f)
    if (ms >= f.dur) {
      this.once('result', () => { this.resultShown = true; f.label = true; this.hooks.onResult(o); if (o.play!.outs) react('gagal') })
      const tail = this.skipped ? now - f.at : ms - f.dur
      const k = f.play.kind
      if (tail >= (k === 'HOME_RUN' ? PHASE.hrTailMs : k === 'DOUBLE' || k === 'TRIPLE' ? PHASE.bigHitTailMs : PHASE.fieldTailMs)) { this.commit(o, this.runner!); this.done(o) }
    }
  }
  private fire(e: PlayEvent, f: FieldView): void {
    if (e.type === 'run') { f.runs++; this.hooks.onRun(f.runs, e.runner); sound('lamp') }
    if (e.type === 'catch') sound('mitt')
    if (e.type === 'overFence') react('hr')
    if (e.type === 'wall') sound('step')
    if (e.type === 'base' && !this.skipped) sound('step')
    if (e.type === 'base' && e.runner === this.turn?.batter.id && e.base === f.play.runners.find((r) => r.id === e.runner)?.to && f.play.kind !== 'HOME_RUN') react('hit')
  }
  get showingResult(): boolean { return this.resultShown }
  runnerAt(i: number, t: number): ReturnType<typeof sampleKeys> { return sampleKeys(this.field!.play.runners[i]!.keys, t) }
}
