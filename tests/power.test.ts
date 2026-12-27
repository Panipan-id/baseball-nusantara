import { describe, expect, it } from 'vitest'
import { batter, batterNow, boostNow, commitOutcome, createMatch, currentPlan, resolvePitch, simToAvatar, type MatchState } from '../src/core/match'
import { boosted, canArm, chargeUp, newPower, powerOf, toggleBoost, type BoostId } from '../src/core/power'
import { inZone } from '../src/core/pitch'
import { POWER } from '../src/data/balance'
import { HEROES, makeSquad } from '../src/data/players'
import { ULTIMATES } from '../src/data/ultimates'
import type { Outcome } from '../src/core/match'

const make = (seed = 1): MatchState => createMatch({
  id: `t${seed}`, seed, level: 'pesisir', stadium: 'gelora', userSide: 1, avatarId: 'jkt-2',
  away: { clubId: 'sby', lineup: makeSquad('sby', seed, 'pesisir').slice(0, 9) }, home: { clubId: 'jkt', lineup: makeSquad('jkt', seed, 'pesisir').slice(0, 9).map((p) => (p.id === 'jkt-2' ? { ...p, contact: 50, power: 50, speed: 50 } : p)) },
})
const up = (seed = 1): MatchState => { const s = make(seed); simToAvatar(s); return s }
const zonePlan = (s: MatchState, x = 0): void => { s.script = { [s.pitchNo]: { type: 'fastball', x, y: 0, flightMs: 640, windupMs: 700, bend: 1, seed: 1 } } }
const o = (grade: Outcome['verdict']['grade'], kind: Outcome['kind']): Outcome => ({ verdict: { grade, delta: null }, kind }) as Outcome

describe('meter Tenaga', () => {
  it('terisi oleh keputusan bagus, termasuk menahan bola luar, dan kombo putus saat salah', () => {
    let p = chargeUp(newPower(), o('BALL', 'BALL')); expect(p).toEqual({ charge: 10, combo: 1, armed: null })
    p = chargeUp(p, o('GOOD', 'PLAY')); expect(p).toEqual({ charge: 10 + 16 + 3, combo: 2, armed: null })
    expect(chargeUp(p, o('FOUL', 'FOUL'))).toEqual({ charge: 34, combo: 2, armed: null })
    expect(chargeUp(p, o('MISS', 'STRIKE'))).toEqual({ charge: 29, combo: 0, armed: null })
    expect(chargeUp(p, o('CALLED_STRIKE', 'STRIKE')).combo).toBe(0)
    expect(chargeUp({ ...p, charge: 99 }, o('PERFECT', 'PLAY')).charge).toBe(POWER.max)
  })
  it('bantuan ditukar dan dibatalkan tanpa kehilangan tenaga, dan ditolak bila kurang', () => {
    const s = up(); s.power = { charge: 40, combo: 0, armed: null }
    expect(toggleBoost(s, 'ult-kuat')).toBe(false); expect(s.power.charge).toBe(40)
    expect(toggleBoost(s, 'fokus')).toBe(true); expect(s.power).toMatchObject({ charge: 5, armed: 'fokus' })
    expect(toggleBoost(s, 'lari')).toBe(true); expect(s.power).toMatchObject({ charge: 5, armed: 'lari' })
    expect(toggleBoost(s, 'lari')).toBe(true); expect(s.power).toMatchObject({ charge: 40, armed: null })
  })
  it('jurus bertahan saat bola ditahan atau foul, dan habis saat meleset atau bola masuk permainan', () => {
    const armed = { charge: 0, combo: 0, armed: 'ult-jeli' as BoostId }
    expect(chargeUp(armed, o('BALL', 'BALL')).armed).toBe('ult-jeli'); expect(chargeUp(armed, o('FOUL', 'FOUL')).armed).toBe('ult-jeli')
    expect(chargeUp(armed, o('MISS', 'STRIKE'))).toEqual({ charge: 0, combo: 0, armed: null }); expect(chargeUp(armed, o('PERFECT', 'PLAY'))).toMatchObject({ charge: 0, armed: null })
  })
  it('simpanan lama tanpa meter tetap bisa dimainkan', () => { const s = up(); delete s.power; expect(batterNow(s)).toEqual(batter(s)); zonePlan(s); expect(commitOutcome(s, resolvePitch(s, 560))).toBe(true); expect(powerOf(s).charge).toBeGreaterThan(0) })
})
describe('pengaruh bantuan', () => {
  it('lemparan tidak berubah dan atribut dasar tetap utuh', () => {
    const s = up(), plan = currentPlan(s), base = structuredClone(batter(s)); s.power!.charge = 100; toggleBoost(s, 'ult-kuat')
    expect(currentPlan(s)).toEqual(plan); resolvePitch(s, plan.flightMs - 80); expect(batter(s)).toEqual(base); expect(batterNow(s).power).toBe(base.power + 60)
  })
  it('Fokus melonggarkan jendela, tetapi ayunan ngawur dan bola luar tetap strike', () => {
    const s = up(); zonePlan(s); expect(resolvePitch(s, 560 + 75).verdict.grade).toBe('FOUL')
    s.power!.charge = 100; toggleBoost(s, 'fokus'); expect(resolvePitch(s, 560 + 75).verdict.grade).toBe('GOOD'); expect(resolvePitch(s, 300).verdict.grade).toBe('MISS')
    zonePlan(s, 1.4); expect(resolvePitch(s, 560).verdict.grade).toBe('MISS')
  })
  it('jurus jeli menguatkan kontak Good tanpa mengubah penilaiannya', () => {
    const s = up(); zonePlan(s); const a = resolvePitch(s, 600); s.power!.armed = 'ult-jeli'; const b = resolvePitch(s, 600)
    expect([a.verdict.grade, b.verdict.grade]).toEqual(['GOOD', 'GOOD']); expect(b.play!.launch.speed).toBeGreaterThan(a.play!.launch.speed + 7)
  })
  it('hanya berlaku untuk avatar', () => { const s = make(); s.power = { charge: 0, combo: 0, armed: 'tenaga' }; expect(boostNow(s)).toBeNull(); expect(batterNow(s)).toBe(batter(s)) })
  it('jurus menaikkan peluang tanpa menjamin hasil', () => {
    const run = (id: BoostId | null, swing: number): { hr: number; hit: number; out: number; tb: number } => { const r = { hr: 0, hit: 0, out: 0, tb: 0 }; for (let i = 0; i < 400; i++) { const s = make(3); s.side = 1; s.line[1] = [0]; s.next[1] = 2; s.pitchNo = i; zonePlan(s, 0.2); s.power!.armed = id; const p = resolvePitch(s, swing).play!; if (p.outs) r.out++; else { r.hit++; r.tb += { SINGLE: 1, DOUBLE: 2, TRIPLE: 3, HOME_RUN: 4 }[p.kind as string]!; if (p.kind === 'HOME_RUN') r.hr++ } } return r }
    const base = run(null, 560), good = run(null, 600)
    for (const id of Object.keys(POWER.effects) as BoostId[]) { const p = run(id, 560), g = run(id, 600); expect(p.out + g.out, id).toBeGreaterThan(0); if (id !== 'fokus') expect(p.hit + p.hr + g.hit + g.hr, id).toBeGreaterThan(base.hit + base.hr + good.hit + good.hr) }
    expect(run('ult-kuat', 560).hr).toBeGreaterThan(base.hr * 2)
  })
  it('meter penuh kira-kira sekali per laga untuk pemain yang cukup jeli', () => {
    let full = 0; const N = 40
    for (let n = 0; n < N; n++) {
      const s = make(n + 1); simToAvatar(s)
      for (let i = 0; !s.over && i < 400; i++) {
        if (canArm(powerOf(s), 'ult-kuat') && !s.power!.armed) { toggleBoost(s, 'ult-kuat'); full++ }
        const p = currentPlan(s), wild = (i * 7 + n) % 5 === 0, swing = inZone(p) ? p.flightMs - 80 + (((i * 53 + n * 31) % 180) - 90) : wild ? p.flightMs - 80 : null
        commitOutcome(s, resolvePitch(s, swing)); simToAvatar(s)
      }
    }
    expect(full / N).toBeGreaterThan(0.4); expect(full / N).toBeLessThan(2)
  })
  it('setiap karakter punya jurus dan bantuan tidak melebihi Contact 100', () => {
    expect(Object.keys(ULTIMATES).sort()).toEqual(HEROES.map((h) => h.id).sort()); expect(new Set(Object.values(ULTIMATES).map((u) => u.name)).size).toBe(HEROES.length)
    expect(boosted({ ...batter(make()), contact: 90 }, 'fokus').contact).toBe(100)
  })
})
