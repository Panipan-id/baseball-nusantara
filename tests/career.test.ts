import { describe, expect, it } from 'vitest'
import { buyGear, changeLineup, completeMatch, equipGear, matchFor, newCareer, nextFixture, recruit, squadPlayer, startNextSeason, trainAttr, type Career } from '../src/career/career'
import { AVATAR_ID, market, validLineup } from '../src/career/roster'
import { buildSchedule, recentForm, standings, winnerOf } from '../src/career/season'
import { score, simMatch } from '../src/core/match'
import { freshSave, loadSave, writeSave, type Store } from '../src/storage/save'

const profile = { name: 'Senja', hand: 'R' as const, hero: 'timnas' as const, color: '#c00', clubId: 'jkt' }
const playSeason = (c: Career): Career => { for (let i = 0; c.phase !== 'selesai'; i++) { if (i > 20) throw new Error('musim macet'); c = completeMatch(c, simMatch(matchFor(c, nextFixture(c)!)), []) } return c }
const memory = (): Store & { m: Map<string, string> } => { const m = new Map<string, string>(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) } }

describe('musim', () => {
  it('56 laga unik, 14 per klub, kandang dan tandang dibalik', () => {
    const f = buildSchedule(1); expect(f.length).toBe(56)
    expect(new Set(f.map((x) => `${x.home}-${x.away}`)).size).toBe(56)
    const n: Record<string, number> = {}; for (const x of f) { n[x.home] = (n[x.home] ?? 0) + 1; n[x.away] = (n[x.away] ?? 0) + 1 }
    expect(Object.values(n)).toEqual(Array(8).fill(14))
    for (let r = 0; r < 14; r++) expect(new Set(f.filter((x) => x.round === r).flatMap((x) => [x.home, x.away])).size).toBe(8)
  })
  it('satu musim penuh sampai final, lalu musim kedua', () => {
    const c = playSeason(newCareer(profile, 77))
    expect(c.fixtures.filter((f) => f.stage === 'reguler' && f.score).length).toBe(56)
    expect(c.fixtures.filter((f) => f.stage === 'semifinal' && f.score).length).toBe(2)
    expect(c.fixtures.filter((f) => f.stage === 'final' && f.score).length).toBe(1)
    const t = standings(c.fixtures), sf = c.fixtures.filter((f) => f.stage === 'semifinal')
    expect([sf[0]!.home, sf[0]!.away, sf[1]!.home, sf[1]!.away]).toEqual([t[0]!.club, t[3]!.club, t[1]!.club, t[2]!.club])
    expect(t.reduce((a, r) => a + r.w, 0)).toBe(56); expect(t.reduce((a, r) => a + r.rs - r.ra, 0)).toBe(0)
    const n = startNextSeason({ ...c, finalist: true }); expect([n.season, n.level, n.phase]).toEqual([2, 'antarkota', 'reguler'])
    expect(startNextSeason({ ...c, finalist: true, level: 'nasional' }).level).toBe('nasional')
    expect(startNextSeason({ ...c, finalist: false }).level).toBe('pesisir')
  })
  it('hadiah masuk sekali meski penyelesaian dipanggil ulang', () => {
    const c = newCareer(profile, 5), m = simMatch(matchFor(c, nextFixture(c)!)), a = completeMatch(c, m, []), h = m.stats[AVATAR_ID]!.h
    const won = m.winner === m.userSide
    expect(a.lastReward).toMatchObject({ xp: 40 + 10 * h, coins: 60 + (won ? 30 : 0) + (a.lastReward!.mission ? 15 : 0) })
    expect(completeMatch(a, m, [])).toBe(a); expect(a.fixtures.filter((f) => f.score).length).toBe(4)
    expect(a.fixtures.find((f) => f.score && f.id === nextFixture(c)!.id)!.score).toEqual([score(m, 0), score(m, 1)])
  })
})
describe('lima laga terakhir', () => {
  it('urut dari lama ke baru, hanya laga reguler yang sudah dimainkan', () => {
    const fx = buildSchedule(1).map((f) => (f.round < 7 ? { ...f, score: [f.round % 2 ? 3 : 1, 2] as [number, number] } : f)), id = fx[0]!.home, mine = fx.filter((f) => f.score && (f.home === id || f.away === id)).map((f) => winnerOf(f) === id)
    expect(recentForm(buildSchedule(1), id)).toEqual([]); expect(mine).toHaveLength(7); expect(recentForm([...fx].reverse(), id)).toEqual(mine.slice(-5))
    expect(recentForm([...fx, { id: 'sf', round: 14, stage: 'semifinal', home: id, away: fx[0]!.away, score: [9, 0] }], id)).toEqual(mine.slice(-5))
  })
})
describe('skuad dan gear', () => {
  it('lineup tetap unik dan avatar tak bisa dicopot', () => {
    const c = newCareer(profile, 5), bench = c.squad.find((p) => !c.lineup.includes(p.id))!
    expect(changeLineup(c, AVATAR_ID, bench.id)).toBe(c)
    const d = changeLineup(c, c.lineup[0]!, bench.id); expect(d.lineup[0]).toBe(bench.id); expect(validLineup(d.squad, d.lineup)).toBe(true)
    expect(changeLineup(c, c.lineup[0]!, c.lineup[4]!).lineup[4]).toBe(c.lineup[0])
  })
  it('bonus gear tidak menumpuk setelah muat ulang', () => {
    const st = memory(); let c = buyGear({ ...newCareer(profile, 5), coins: 500 }, 'bat-garuda')
    expect(c.coins).toBe(320); expect(squadPlayer(c, AVATAR_ID).power).toBe(52)
    for (let i = 0; i < 3; i++) { writeSave(st, { ...freshSave(), career: c }); c = loadSave(st).data.career! }
    expect(squadPlayer(c, AVATAR_ID).power).toBe(52); expect(c.attrs.power).toBe(50); expect(buyGear(c, 'bat-garuda')).toBe(c)
    expect(squadPlayer(equipGear(c, 'bat-garuda'), AVATAR_ID).power).toBe(50)
  })
  it('latihan memakai satu poin dan berhenti di 100', () => {
    const c = { ...newCareer(profile, 5), points: 2 }; expect(trainAttr(c, 'speed')).toMatchObject({ points: 1, attrs: { speed: 52 } })
    expect(trainAttr({ ...c, attrs: { contact: 100, power: 50, speed: 50 } }, 'contact').points).toBe(2)
  })
  it('rekrut langsung menambah cadangan sekali', () => {
    const c = { ...newCareer(profile, 5), coins: 1000 }, card = market(c.seed, 1, 'pesisir')[4]!
    const d = recruit(c, card.player.id); expect(d.coins).toBe(1000 - card.cost); expect(d.squad.length).toBe(13); expect(recruit(d, card.player.id)).toBe(d)
  })
})
describe('penyimpanan', () => {
  it('memulihkan salinan valid terakhir jika data utama rusak', () => {
    const st = memory(), a = { ...freshSave(), tutorialDone: true }
    writeSave(st, a); writeSave(st, { ...a, profile: { ...a.profile, name: 'Baru' } })
    st.setItem('liga-senja', '{rusak'); const r = loadSave(st); expect(r.recovered).toBe(true); expect(r.data.tutorialDone).toBe(true)
  })
  it('tidak menimpa cadangan dengan data rusak dan gagal dengan tenang saat penuh', () => {
    const st = memory(); writeSave(st, freshSave()); writeSave(st, freshSave()); st.setItem('liga-senja', 'x'); writeSave(st, freshSave())
    expect(st.getItem('liga-senja.cadangan')).toContain('"v":1')
    expect(writeSave({ getItem: () => null, setItem: () => { throw new Error('penuh') } }, freshSave())).toBe(false)
  })
})
