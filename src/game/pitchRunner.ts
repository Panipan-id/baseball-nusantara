import { TIMING } from '../data/balance'
import { inZone } from '../core/pitch'
import { deadlineFor, idealPress, judge } from '../core/timing'
import type { Perk, PitchPlan, Verdict } from '../core/types'

/** Satu pitch: menerima input bertimestamp dan menyimpulkan tepat sekali. Tidak bergantung pada frame. */
export class PitchRunner {
  readonly windupAt: number
  readonly releaseAt: number
  readonly ideal: number
  readonly deadline: number
  swingAt: number | null = null
  lateAt: number | null = null
  verdict: Verdict | null = null
  private queue: number[] = []
  constructor(readonly plan: PitchPlan, readonly startAt: number, setMs: number, readonly contact: number, readonly perk?: Perk) {
    this.windupAt = startAt + setMs
    this.releaseAt = this.windupAt + plan.windupMs
    this.ideal = idealPress(this.releaseAt, plan.flightMs)
    this.deadline = deadlineFor(this.releaseAt, plan.flightMs, contact, perk)
  }
  press(at: number): void { this.queue.push(at) }
  phase(now: number): 'SET' | 'WINDUP' | 'FLIGHT' { return now < this.windupAt ? 'SET' : now < this.releaseAt ? 'WINDUP' : 'FLIGHT' }
  poll(now: number): Verdict | null {
    this.queue.sort((a, b) => a - b)
    for (const at of this.queue) {
      if (at < this.releaseAt || this.swingAt != null) continue
      if (at > this.deadline) { this.lateAt ??= at; continue }
      if (!this.verdict) this.swingAt = at
    }
    this.queue = []
    if (this.verdict) return this.verdict
    if (this.swingAt != null || now > this.deadline + TIMING.queueGraceMs) {
      this.verdict = judge({ releaseAt: this.releaseAt, flightMs: this.plan.flightMs, swingAt: this.swingAt, inZone: inZone(this.plan), contact: this.contact, perk: this.perk })
    }
    return this.verdict
  }
  /** Waktu tekan relatif terhadap release, bentuk yang dipakai mesin laga. */
  get swingRel(): number | null { return this.swingAt == null ? null : this.swingAt - this.releaseAt }
}
