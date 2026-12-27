import { describe, expect, it } from 'vitest'
import { judge, windowsFor } from '../src/core/timing'

export const TIMING_TABLE: Array<[number | null, boolean, string, number | null]> = [
  [null, true, 'CALLED_STRIKE', null], [null, false, 'BALL', null], [560, false, 'MISS', 0], [453, true, 'MISS', -107], [454, true, 'FOUL', -106],
  [492, true, 'GOOD', -68], [535, true, 'PERFECT', -25], [560, true, 'PERFECT', 0], [585, true, 'PERFECT', 25], [628, true, 'GOOD', 68],
  [666, true, 'FOUL', 106], [667, true, 'CALLED_STRIKE', null], [509, true, 'GOOD', -51], [610, true, 'GOOD', 50],
]
describe('kontrak timing', () => {
  it.each(TIMING_TABLE)('input %s, dalam zona %s → %s', (swingAt, inZone, grade, delta) => {
    expect(judge({ releaseAt: 0, flightMs: 640, swingAt, inZone, contact: 50 })).toEqual({ grade, delta })
  })
  it('Contact 50 memakai jendela 25/68/106', () => expect(windowsFor(50)).toEqual({ perfect: 25, good: 68, edge: 106 }))
  it('Contact lebih tinggi tidak pernah mempersempit jendela', () => {
    for (let c = 1; c <= 100; c++) for (const k of ['perfect', 'good', 'edge'] as const) expect(windowsFor(c)[k]).toBeGreaterThanOrEqual(windowsFor(c - 1)[k])
  })
  it('input sebelum release tidak dihitung', () => expect(judge({ releaseAt: 100, flightMs: 640, swingAt: 99, inZone: true }).grade).toBe('CALLED_STRIKE'))
})
