import { describe, expect, it } from 'vitest'
import { idealSwing, openingScene } from '../src/core/fixture'
import { commitOutcome, currentPlan, resolvePitch, score } from '../src/core/match'
import { inZone } from '../src/core/pitch'
import { makePlayer } from '../src/data/players'
const av = makePlayer('avatar', 1, 50, -1, 'Senja')

describe('adegan pembuka', () => {
  it('menahan slider lalu double: 4–4, dua out, avatar di base kedua', () => {
    const s = openingScene(av)
    expect([s.inning, s.side, s.balls, s.strikes, s.outs, score(s, 1), score(s, 0)]).toEqual([9, 1, 1, 2, 2, 3, 4])
    expect(currentPlan(s).type).toBe('slider'); expect(inZone(currentPlan(s))).toBe(false)
    commitOutcome(s, resolvePitch(s, null)); expect([s.balls, s.strikes]).toEqual([2, 2])
    expect(currentPlan(s)).toMatchObject({ type: 'changeup', x: 0.95, y: 0 })
    const o = resolvePitch(s, idealSwing(currentPlan(s))); expect(o.play?.kind).toBe('DOUBLE')
    commitOutcome(s, o)
    expect([score(s, 1), score(s, 0), s.outs, s.bases[1], s.over]).toEqual([4, 4, 2, 'avatar', false])
  })
  it('double yang sama di seluruh jendela Perfect, bukan hanya tepat 0 ms', () => {
    for (let d = -25; d <= 25; d++) {
      const s = openingScene(av); commitOutcome(s, resolvePitch(s, null))
      const o = resolvePitch(s, idealSwing(currentPlan(s)) + d); expect(o.verdict.grade).toBe('PERFECT'); expect([d, o.play?.kind, o.play?.runs.length]).toEqual([d, 'DOUBLE', 1])
    }
  })
  it('mengejar slider: kalah 3–4', () => {
    const s = openingScene(av); commitOutcome(s, resolvePitch(s, idealSwing(currentPlan(s))))
    expect([s.over, s.winner, score(s, 1), score(s, 0)]).toEqual([true, 0, 3, 4])
  })
  it('mengayun terlalu dini pada changeup: kalah', () => {
    const s = openingScene(av); commitOutcome(s, resolvePitch(s, null))
    commitOutcome(s, resolvePitch(s, idealSwing(currentPlan(s)) - 150)); expect([s.over, s.winner]).toEqual([true, 0])
  })
})
