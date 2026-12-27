import { describe, expect, it } from 'vitest'
import { CUP, DERBY } from '../src/data/balance'
import { ALL_STARS, CITIES, albumCities } from '../src/data/clubs'
import { allStarMatch, completeCup, cupMatch, newCup, nextTie, tieWinner } from '../src/career/cup'
import { avatarPlayer, startAttrs } from '../src/career/roster'
import { carry, derbyPlan, derbyStars } from '../src/core/derby'
import { inZone } from '../src/core/pitch'
import { createMatch, resolvePitch, simMatch } from '../src/core/match'
import { freshSave, parseSave } from '../src/storage/save'

const prof = freshSave().profile, me = avatarPlayer(prof, startAttrs())
const auto = (s: ReturnType<typeof cupMatch>) => simMatch(s)

describe('kota', () => {
  it('30 kota dengan id, singkatan, dan logo unik', () => { for (const k of ['id', 'short', 'logo', 'name'] as const) expect(new Set(CITIES.map((c) => c[k])).size).toBe(30) })
})
describe('Piala Nusantara', () => {
  it('undian 16 kota unik termasuk klub pengguna dan bisa diulang', () => {
    const c = newCup('jkt', 9), ids = c.ties.flatMap((t) => [t.home, t.away])
    expect(new Set(ids).size).toBe(CUP.size); expect(ids).toContain('jkt'); expect(newCup('jkt', 9)).toEqual(c)
  })
  it('40 piala selalu berujung satu juara; 15 laga bila selesai', () => {
    let titles = 0, outs = 0
    for (let seed = 1; seed <= 40; seed++) {
      let c = newCup('jkt', seed), n = 0
      while (nextTie(c)) { if (++n > 4) throw new Error('piala macet'); c = completeCup(c, auto(cupMatch(c, nextTie(c)!, me))) }
      expect(c.ties).toHaveLength(15); expect(c.ties.every((t) => t.score && t.score[0] !== t.score[1])).toBe(true)
      expect(c.champion).toBe(tieWinner(c.ties[14]!)); expect(c.out).toBe(c.champion !== 'jkt')
      if (c.out) outs++; else titles++
    }
    expect(outs).toBeGreaterThan(0); expect(titles + outs).toBe(40)
  })
  it('laga yang sama hanya tercatat sekali', () => {
    const c = newCup('jkt', 3), m = auto(cupMatch(c, nextTie(c)!, me)), a = completeCup(c, m)
    expect(a).not.toBe(c); expect(completeCup(a, m)).toBe(a)
  })
  it('bagan rusak tidak menghapus sisa simpanan', () => {
    const d = parseSave(JSON.stringify({ ...freshSave(), tutorialDone: true, cup: { seed: 1 } }))!
    expect(d.cup).toBeNull(); expect(d.tutorialDone).toBe(true)
  })
  it('simpanan lama tanpa bidang mode baru tetap terbaca', () => {
    const { cup: _a, cupTitles: _b, derby: _c, beaten: _d, ...old } = freshSave()
    expect(parseSave(JSON.stringify({ ...old, tutorialDone: true }))).toMatchObject({ tutorialDone: true, cup: null, cupTitles: 0, beaten: [], derby: { best: 0 } })
  })
})
describe('All Star', () => {
  it('avatar masuk regu wilayahnya dan kedua regu dari empat klub', () => {
    for (const club of ['jkt', 'pap']) {
      const s = allStarMatch(5, club, me), g = club === 'jkt' ? 'barat' : 'timur'
      expect(s.teams[1].clubId).toBe(g); expect(s.teams[1].lineup[2]!.id).toBe('avatar')
      expect(new Set(s.teams[1].lineup.filter((p) => p.look >= 0).map((p) => p.id.split('-')[0]))).toEqual(new Set(ALL_STARS[g].from))
      expect(simMatch(s).over).toBe(true)
    }
  })
  it('tidak ada nama depan atau wajah kembar, dan seed sama memberi regu sama', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = allStarMatch(seed, 'jkt', me), all = s.teams.flatMap((t) => t.lineup), mates = all.filter((p) => p.id !== 'avatar')
      expect(all).toHaveLength(18); expect(new Set(all.map((p) => p.name.split(' ')[0])).size).toBe(18); expect(new Set(mates.map((p) => p.look)).size).toBe(17)
      expect(allStarMatch(seed, 'jkt', me)).toEqual(s)
    }
  })
})
describe('Home Run Derbi', () => {
  const s0 = allStarMatch(1, 'jkt', { ...me, power: DERBY.power })
  const run = (derby: boolean, off: number) => {
    let hr = 0, n = 0
    for (let i = 0; i < 1000; i++) {
      const s = createMatch({ id: 'd', seed: i, level: 'pesisir', stadium: 'gelora', away: s0.teams[0], home: s0.teams[1], userSide: 1, avatarId: 'avatar' })
      s.side = 1; s.next[1] = 2; s.derby = derby; const p = derbyPlan(i, 0); s.script = { 0: p }
      expect(inZone(p)).toBe(true)
      const o = resolvePitch(s, p.flightMs - 80 + off); n++
      if (o.play?.kind === 'HOME_RUN') { hr++; expect(carry(o.play)).toBeGreaterThan(95) }
    }
    return hr / n
  }
  it('ayunan tepat sering menjadi home run, ayunan melenceng jauh lebih jarang', () => {
    const perfect = run(true, 0), good = run(true, 45)
    console.log('HR derbi: tepat', perfect, 'meleset 45 ms', good, 'laga biasa', run(false, 0))
    expect(perfect).toBeGreaterThan(0.55); expect(perfect).toBeLessThan(0.95); expect(good).toBeLessThan(perfect / 2); expect(run(false, 0)).toBeLessThan(perfect)
  })
  it('bintang naik di 3, 5, dan 7', () => expect([2, 3, 5, 7, 10].map(derbyStars)).toEqual([0, 1, 2, 3, 3]))
})
describe('album kota', () => {
  it('klub sendiri terhitung sehingga album bisa penuh, tanpa hitungan ganda', () => {
    const own = CITIES[0]!.id, others = CITIES.slice(1).map((c) => c.id)
    expect(albumCities([], own).map((c) => c.id)).toEqual([own]); expect(albumCities([own, others[0]!], own)).toHaveLength(2); expect(albumCities(others, own)).toHaveLength(CITIES.length)
  })
})
