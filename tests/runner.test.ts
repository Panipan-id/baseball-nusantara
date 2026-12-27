import { describe, expect, it } from 'vitest'
import { GameClock } from '../src/game/clock'
import { PitchRunner } from '../src/game/pitchRunner'
import type { PitchPlan } from '../src/core/types'
import { TIMING_TABLE } from './timing.test'

const plan = (x: number): PitchPlan => ({ type: 'fastball', x, y: 0, flightMs: 640, windupMs: 700, bend: 1, seed: 1 })
/** Jalankan satu pitch dengan frame rate tertentu. Input baru terlihat pada frame sesudahnya. */
function run(fps: number, presses: number[], x = 0, offset = 0): PitchRunner {
  const r = new PitchRunner(plan(x), 0, 550, 50), q = presses.map((p) => p + r.releaseAt).sort((a, b) => a - b)
  for (let t = offset; t < 2600; t += 1000 / fps) { while (q.length && q[0]! <= t) r.press(q.shift()!); r.poll(t) }
  return r
}
describe('pengendali pitch', () => {
  it.each([30, 60, 120])('hasil sama pada %i fps', (fps) => {
    for (const off of [0, 3.7, 9.1]) for (const [at, zone, grade, delta] of TIMING_TABLE) {
      const r = run(fps, at == null ? [] : [at], zone ? 0 : 1.4, off)
      expect(r.verdict).toEqual({ grade, delta })
      if (at === 667) expect(r.lateAt).not.toBeNull()
    }
  })
  it('input sebelum release diabaikan dan tidak mengunci pitch', () => { const r = run(60, [-300, -1, 560]); expect(r.verdict?.grade).toBe('PERFECT'); expect(r.swingRel).toBe(560) })
  it('hanya ayunan pertama yang dihitung', () => expect(run(60, [454, 560]).verdict?.grade).toBe('FOUL'))
  it('jam berhenti saat pause dan timestamp input mengikuti jam yang sama', () => {
    let t = 100; const c = new GameClock(() => t); t = 350; expect(c.now()).toBe(250); expect(c.at(300)).toBe(200)
    c.pause(); t = 9000; expect(c.now()).toBe(250); expect(c.at(8000)).toBe(250); c.resume(); t = 9010; expect(c.now()).toBe(260)
  })
})
