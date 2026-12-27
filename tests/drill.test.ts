import { describe, expect, it } from 'vitest'
import type { Outcome } from '../src/core/match'
import { coachTip, countDrill, newDrillStats } from '../src/ui/drill'

const o = (grade: string, delta: number | null, x = 0): Outcome => ({ verdict: { grade, delta }, plan: { x, y: 0 } }) as unknown as Outcome
describe('latihan', () => {
  it('keputusan zona dihitung dari ayunan dan lokasi bola', () => {
    let s = newDrillStats()
    for (const x of [o('PERFECT', 3), o('GOOD', -50), o('FOUL', 90), o('CALLED_STRIKE', null), o('BALL', null, 1.4), o('MISS', 0, 1.4)]) s = countDrill(s, x)
    expect(s).toEqual({ balls: 6, right: 4, contact: 2, perfect: 1 })
  })
  it('saran pelatih searah dengan kesalahan', () => {
    expect(coachTip(o('GOOD', -50))).toContain('Tunggu'); expect(coachTip(o('GOOD', 50))).toContain('lebih awal')
    expect(coachTip(o('MISS', -140))).toContain('Terlalu cepat'); expect(coachTip(o('FOUL', 95))).toContain('Terlambat')
    expect(coachTip(o('BALL', null, 1.4))).toContain('Bagus'); expect(coachTip(o('MISS', 0, 1.4))).toContain('Tahan'); expect(coachTip(o('CALLED_STRIKE', null))).toContain('ayun')
  })
})
