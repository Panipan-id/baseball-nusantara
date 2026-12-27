import { describe, expect, it } from 'vitest'
import { completeMatch, matchFor, newCareer, nextFixture, seasonEnd, startNextSeason, type Career } from '../src/career/career'
import { sideOf, standings } from '../src/career/season'

const profile = { name: 'Uji', hand: 'R', hero: 'timnas', color: '#c8202c', clubId: 'jkt' } as const
/** Selesaikan musim lewat mesin karier dengan skor laga sendiri yang ditentukan. */
function play(c: Career, win: (n: number) => boolean): Career {
  for (let n = 0; n < 20; n++) {
    const f = nextFixture(c); if (!f) return c
    const m = matchFor(c, f), me = sideOf(f, 'jkt')!, w = win(n) ? me : ((1 - me) as 0 | 1)
    m.over = true; m.winner = w; m.line = w === 0 ? [[9], [1]] : [[1], [9]]; c = completeMatch(c, m, [])
  }
  throw new Error('musim tidak selesai')
}
describe('riwayat musim', () => {
  it('juara tercatat dan naik liga', () => {
    const c = play(newCareer({ ...profile }, 5), () => true); expect(seasonEnd(c)).toBe('juara')
    const n = startNextSeason(c); expect(n.level).toBe('antarkota'); expect(n.history).toEqual([{ season: 1, level: 'pesisir', rank: 1, w: 14, l: 0, end: 'juara' }]); expect(startNextSeason(n)).toBe(n)
  })
  it('kalah di semifinal, di final, dan tidak lolos dibedakan', () => {
    expect(seasonEnd(play(newCareer({ ...profile }, 5), (n) => n < 14))).toBe('semifinal'); expect(seasonEnd(play(newCareer({ ...profile }, 5), (n) => n < 15))).toBe('final')
    const c = play(newCareer({ ...profile }, 5), () => false), n = startNextSeason(c); expect(n.level).toBe('pesisir'); expect(n.history![0]).toMatchObject({ rank: standings(c.fixtures).findIndex((r) => r.club === 'jkt') + 1, w: 0, l: 14, end: 'reguler' })
  })
  it('gelar dari simpanan lama ikut terbawa sekali', () => {
    const c = play({ ...newCareer({ ...profile }, 5), season: 3, titles: [{ season: 2, level: 'pesisir' }] }, () => true)
    expect(startNextSeason(c).history!.map((h) => h.season)).toEqual([2, 3])
  })
})
