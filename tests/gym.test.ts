import { describe, expect, it } from 'vitest'
import { GOALS, GYM } from '../src/data/balance'
import { claimGoal, completeMatch, matchFor, newCareer, nextFixture, rebase, resetAttrs, seasonStats, squadPlayer, startNextSeason, trainAttr, type Career } from '../src/career/career'
import { cancelDrill, claimDrill, drillsOf, mastery, MAX_POINTS, maxEnergy, PROGRAMS, running, startDrill, STARS, trainedAttrs, unlocked, upgradeGym, type ProgramId } from '../src/career/gym'
import { AVATAR_ID, GEAR } from '../src/career/roster'
import { energyNow } from '../src/career/account'
import { emptyStats, simMatch } from '../src/core/match'
import { freshSave, parseSave } from '../src/storage/save'
const p = freshSave().profile, high = (): Career => ({ ...newCareer(p, 5), lifeXp: 99999 })
const T = 1_000_000_000_000, MIN = 60000, rich = (): Career => ({ ...high(), coins: 1e6 })
const once = (c: Career, id: ProgramId, d = drillsOf(id)[0]!): Career => claimDrill(startDrill(c, id, d.id, T), id, T + d.min * MIN)
describe('gym', () => {
  it('koin dipotong di awal, hasil hanya setelah waktunya dan hanya sekali', () => {
    const c = rich(), d = GYM.runs[0], a = startDrill(c, 'lari', d.id, T), end = T + d.min * MIN
    expect(c.coins - a.coins).toBe(d.cost); expect(startDrill(a, 'lari', 'lari100', T)).toBe(a); expect(claimDrill(a, 'lari', end - 1)).toBe(a)
    const b = claimDrill(a, 'lari', end); expect(b.mastery!.lari).toBe(d.pts); expect(b.lifeXp! - c.lifeXp!).toBe(d.xp); expect(claimDrill(b, 'lari', end)).toBe(b)
    expect(startDrill({ ...c, coins: d.cost - 1 }, 'lari', d.id, T).sessions).toBeUndefined(); expect(startDrill(c, 'pukul', 'lari30', T)).toBe(c)
  })
  it('batal mengembalikan koin tanpa hasil, sesi selesai tidak bisa dibatalkan', () => {
    const c = rich(), a = startDrill(c, 'pukul', 'j1', T), b = cancelDrill(a, 'pukul', T + MIN); expect(b.coins).toBe(c.coins); expect(b.mastery?.pukul).toBeUndefined(); expect(running(b, 'pukul', T)).toBeNull(); expect(cancelDrill(a, 'pukul', T + 60 * MIN)).toBe(a)
  })
  it('jam yang dimundurkan tidak memperpanjang sisa waktu', () => { const a = startDrill(rich(), 'lari', 'lari30', T); expect(running(a, 'lari', T - 1e9)).toMatchObject({ left: 60 * MIN, ratio: 0, ready: false }) })
  it('pelatih berbeda bisa berjalan bersamaan', () => { const a = startDrill(startDrill(rich(), 'lari', 'jauh', T), 'beban', 'm15', T); expect(running(a, 'beban', T + 15 * MIN)!.ready).toBe(true); expect(claimDrill(a, 'beban', T + 15 * MIN).sessions).toHaveProperty('lari') })
  it('bintang menaikkan atribut sampai tingkat terakhir, lalu berhenti', () => {
    let c = rich(), last = 0; for (let n = 0; !mastery(c, 'lari').max; n++) { c = once(c, 'lari', GYM.runs[5]); expect(mastery(c, 'lari').stars).toBeGreaterThan(last); last = mastery(c, 'lari').stars; if (n > 99) throw new Error('macet') }
    expect(squadPlayer(c, AVATAR_ID).speed).toBe(50 + STARS); expect(c.attrs.speed).toBe(50); expect(c.mastery!.lari).toBe(MAX_POINTS); expect(startDrill(c, 'lari', 'lari30', T)).toBe(c)
  })
  it('program terkunci sesuai level', () => { const c = newCareer(p, 5); expect(unlocked(c, 'beban')).toBe(false); expect(startDrill(c, 'beban', 'm15', T)).toBe(c); expect(startDrill(c, 'lari', 'lari30', T)).not.toBe(c) })
  it('peregangan menambah batas energi, taktik menambah koin laga', () => {
    const pt = GYM.tiers[0].perStar, c: Career = { ...high(), mastery: { lentur: pt, taktik: pt } }
    expect(maxEnergy(c)).toBe(21); expect(energyNow({ v: 20, at: 0 }, 9e9, maxEnergy(c)).v).toBe(21)
    const m = simMatch(matchFor(c, nextFixture(c)!)); expect(completeMatch(c, m, []).lastReward!.coins - completeMatch(high(), m, []).lastReward!.coins).toBe(GYM.coinsPerStar)
  })
  it('XP gym memakai aturan level yang sama', () => { const c: Career = { ...newCareer(p, 5), coins: 900, lifeXp: 190, xp: 90 }, n = once(c, 'lari'); expect([n.points - c.points, n.xp, n.coins]).toEqual([1, 5, 900 - GYM.runs[0].cost + 100]) })
  it('kemahiran dan sesi berjalan ikut saat ganti klub', () => { const c = startDrill(once(rich(), 'lari'), 'pukul', 'j8', T), r = rebase(c, { ...p, clubId: 'bali' }); expect(r.mastery).toEqual(c.mastery); expect(r.sessions).toEqual(c.sessions) })
  it('simpanan lama: hasil langkah gym tidak berkurang', () => {
    for (let n = 0; n <= 30; n++) { let k = n, done = 0; while (done < 5 && k >= 3 + done) { k -= 3 + done; done++ } expect(mastery(upgradeGym({ ...high(), gym: { lari: n } }), 'lari').stars).toBe(done) }
    const s = { ...freshSave(), career: { ...high(), gym: { pukul: 3 }, sessions: { lari: { drill: 'hilang', start: 1, end: 2 } } } }, c = parseSave(JSON.stringify(s))!.career!
    expect(trainedAttrs(c).contact).toBe(51); expect(c.sessions).toEqual({}); expect('gym' in c).toBe(false); expect(parseSave(JSON.stringify({ ...s, career: c }))!.career).toEqual(c)
  })
  it('program dan sesi unik; sesi lebih lama selalu memberi hasil lebih besar', () => { expect(new Set(PROGRAMS.map((x) => x.id)).size).toBe(5); for (const l of [GYM.runs, GYM.drills]) for (let i = 1; i < l.length; i++) for (const k of ['min', 'cost', 'xp', 'pts'] as const) expect(l[i]![k]).toBeGreaterThan(l[i - 1]![k]) })
})
describe('poin dan target musim', () => {
  it('reset mengembalikan semua poin', () => { let c = { ...high(), points: 5 }; for (const a of ['power', 'power', 'speed'] as const) c = trainAttr(c, a); expect(c.points).toBe(2); const r = resetAttrs(c); expect(r.points).toBe(5); expect(r.attrs).toEqual({ contact: 50, power: 50, speed: 50 }); expect(resetAttrs(r)).toBe(r) })
  it('target dibayar sekali dan statistik musim direset', () => {
    const c = { ...high(), now: { ...emptyStats(), h: GOALS.hit, hr: GOALS.hr - 1 } }, d = claimGoal(c, 'hit')
    expect(d.coins).toBe(c.coins + GOALS.coins); expect(claimGoal(d, 'hit')).toBe(d); expect(claimGoal(d, 'hr')).toBe(d)
    const n = startNextSeason({ ...d, phase: 'selesai' }); expect(seasonStats(n).h).toBe(0); expect(n.goals).toEqual([])
  })
  it('statistik musim sama dengan total pada musim pertama', () => { let c = newCareer(p, 5); for (let i = 0; i < 3; i++) c = completeMatch(c, simMatch(matchFor(c, nextFixture(c)!)), []); expect(seasonStats(c)).toEqual(c.total) })
  it('tiap slot gear punya barang dan id unik', () => { expect(new Set(GEAR.map((g) => g.id)).size).toBe(GEAR.length); expect(new Set(GEAR.map((g) => g.slot)).size).toBe(6) })
})
