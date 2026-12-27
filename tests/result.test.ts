import { describe, expect, it } from 'vitest'
import { createMatch, simMatch, simPlateAppearance, type MatchState } from '../src/core/match'
import { makeSquad } from '../src/data/players'
import { bestPlayer, comment } from '../src/ui/result'

const main = (seed: number): MatchState => {
  const away = { clubId: 'bdg', lineup: makeSquad('bdg', seed, 'pesisir').slice(0, 9) }, home = { clubId: 'jkt', lineup: makeSquad('jkt', seed, 'pesisir').slice(0, 9) }
  const m = createMatch({ id: `h${seed}`, seed, level: 'pesisir', stadium: 'gelora', away, home, userSide: 1, avatarId: home.lineup[2]!.id })
  simMatch(m); for (let i = 0; !m.over && i < 400; i++) simPlateAppearance(m)
  expect(m.over).toBe(true); return m
}
describe('hasil akhir', () => {
  it('pemain terbaik selalu dari tim pemenang dan punya andil', () => {
    for (let i = 1; i <= 30; i++) { const m = main(i), b = bestPlayer(m); expect(m.teams[m.winner!].lineup.map((p) => p.id)).toContain(b.p.id); expect(b.st.h + b.st.bb + b.st.rbi + b.st.r).toBeGreaterThan(0) }
  })
  it('komentar mengikuti statistik avatar', () => {
    const m = main(3), st = m.stats[m.avatarId!]!
    Object.assign(st, { h: 2, hr: 2, rbi: 3, bb: 0 }); expect(comment(m, true, false)).toContain('2 home run')
    Object.assign(st, { h: 0, hr: 0, rbi: 0 }); expect(comment(m, true, false)).not.toMatch(/\d/)
    expect(comment(m, false, true)).toContain('Baca Ulang'); expect(comment(m, false, false)).not.toContain('Baca Ulang')
  })
})
