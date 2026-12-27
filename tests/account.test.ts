import { describe, expect, it } from 'vitest'
import { ACCOUNT, DECK } from '../src/data/balance'
import { energyNow, energyWait, levelOf, needFor, spendEnergy } from '../src/career/account'
import { openPacks, packById, releasePlayer, releaseValue, rollCard } from '../src/career/deck'
import { changeLineup, completeMatch, lifeXp, matchFor, newCareer, nextFixture, rebase, rewardExtra } from '../src/career/career'
import { validLineup } from '../src/career/roster'
import { allStarMatch } from '../src/career/cup'
import { avatarPlayer, startAttrs } from '../src/career/roster'
import { simMatch } from '../src/core/match'
import { heroOf, overall, starRating } from '../src/data/players'
import { freshSave, parseSave } from '../src/storage/save'

const p = freshSave().profile
describe('level dan energi', () => {
  it('batas level tepat', () => { expect(levelOf(0)).toEqual({ level: 1, into: 0, need: 200 }); expect(levelOf(199).level).toBe(1); expect(levelOf(200)).toEqual({ level: 2, into: 0, need: 250 }); expect(levelOf(200 + needFor(2)).level).toBe(3) })
  it('energi terisi satu per jeda, berhenti di batas, sisa waktu terbawa', () => {
    const m = ACCOUNT.energyMs
    expect(energyNow({ v: 3, at: 0 }, m * 2.5)).toEqual({ v: 5, at: m * 2 }); expect(energyNow({ v: 3, at: 0 }, m * 999).v).toBe(20)
    expect(energyWait({ v: 5, at: m * 2 }, m * 2.5)).toBe(m / 2); expect(energyNow({ v: 3, at: 9e9 }, 5)).toEqual({ v: 3, at: 5 })
    expect(spendEnergy({ v: 3, at: 0 }, 4, 1)).toBeNull(); expect(spendEnergy({ v: 20, at: 0 }, 4, 77)).toEqual({ v: 16, at: 77 })
  })
  it('naik level memberi koin sekali, juga lewat laga tambahan', () => {
    let c = newCareer(p, 5), ups = 0
    for (let i = 0; i < 8; i++) { const m = simMatch(matchFor(c, nextFixture(c)!)), b = c; c = completeMatch(c, m, []); const r = c.lastReward!, up = r.levelUp ? 1 : 0; ups += up; expect(c.coins - b.coins).toBe(r.coins + up * ACCOUNT.levelCoins); expect(lifeXp(c) - lifeXp(b)).toBe(r.xp) }
    expect(ups).toBe(levelOf(lifeXp(c)).level - 1); expect(ups).toBeGreaterThan(0)
    const m = simMatch(allStarMatch(3, 'jkt', avatarPlayer(p, startAttrs()))), d = rewardExtra(c, m)
    expect(d.coins).toBeGreaterThan(c.coins); expect(rewardExtra(d, m)).toBe(d); expect(d.fixtures).toBe(c.fixtures)
  })
})
describe('toko deck', () => {
  it('peluang berjumlah satu dan 5.000 kartu per bungkus sesuai rentang', () => {
    for (const k of DECK.packs) {
      expect(k.rates.reduce((s, r) => s + r[2], 0)).toBeCloseTo(1)
      const seen = k.rates.map(() => 0)
      for (let i = 0; i < 5000; i++) { const c = rollCard(7, i, k.id), s = starRating(overall(c)), b = k.rates.findIndex((r) => s >= r[0] && s <= r[1]); expect(b).toBeGreaterThanOrEqual(0); seen[b]!++; expect(heroOf(c.look) != null).toBe(k.hero) }
      k.rates.forEach((r, i) => expect(Math.abs(seen[i]! / 5000 - r[2])).toBeLessThan(0.03))
    }
  })
  it('membeli lima memotong koin tepat, kartu unik, dan hasilnya sama setelah dimuat ulang', () => {
    const c = { ...newCareer(p, 5), coins: 800 }, a = openPacks(c, 'daerah', 5)!, b = openPacks(structuredClone(c), 'daerah', 5)!
    expect(a.career.coins).toBe(800 - 5 * packById('daerah')!.cost); expect(a.cards).toEqual(b.cards); expect(new Set(a.career.squad.map((x) => x.id)).size).toBe(17)
    expect(openPacks(a.career, 'daerah', 1)).toBeNull(); expect(openPacks({ ...c, coins: 1e6, squad: Array(39).fill(c.squad[0]) }, 'daerah', 5)).toBeNull()
    const l = changeLineup(a.career, a.career.lineup[0]!, a.cards[0]!.id); expect(validLineup(l.squad, l.lineup)).toBe(true); expect(releasePlayer(l, a.cards[0]!.id)).toBe(l)
    const r = releasePlayer(a.career, a.cards[0]!.id); expect(r.coins).toBe(a.career.coins + releaseValue(a.cards[0]!)); expect(r.squad.length).toBe(16)
  })
  it('nilai lepas selalu di bawah harga bungkus', () => { for (const k of DECK.packs) expect(16 * DECK.releasePerStar).toBeLessThan(k.id === 'daerah' ? 4 * 160 : k.cost); expect(4 * DECK.releasePerStar).toBeLessThan(150) })
  it('tidak ada pemain yang dilepas di bawah dua belas', () => { const c = newCareer(p, 5); expect(releasePlayer(c, c.squad.find((x) => !c.lineup.includes(x.id))!.id)).toBe(c) })
  it('ganti klub sebelum musim mempertahankan koin dan kartu', () => {
    const a = openPacks({ ...newCareer(p, 5), coins: 500 }, 'daerah', 2)!.career, b = rebase(a, { ...p, clubId: 'bali' })
    expect(b.coins).toBe(200); expect(b.squad.filter((x) => x.id.startsWith('deck-'))).toHaveLength(2); expect(validLineup(b.squad, b.lineup)).toBe(true); expect(b.profile.clubId).toBe('bali')
  })
  it('simpanan karier lama terbaca dan dianggap sudah mulai', () => {
    const { energy: _e, daily: _d, started: _s, ...old } = { ...freshSave(), career: newCareer(p, 5) }
    expect(parseSave(JSON.stringify(old))).toMatchObject({ started: true, energy: { v: 20 }, daily: '' })
  })
})
