import { describe, expect, it } from 'vitest'
import { batter, commitOutcome, createMatch, currentPlan, findPlayer, isAvatarUp, resolvePitch, score, simMatch, simPlateAppearance, simToAvatar, type MatchState, type Outcome, type OutcomeKind } from '../src/core/match'
import { playLaunch } from '../src/core/field'
import type { Play } from '../src/core/types'
import { makeSquad } from '../src/data/players'

const make = (seed = 1, avatar = false): MatchState => createMatch({
  id: `t${seed}`, seed, level: 'pesisir', stadium: 'gelora',
  away: { clubId: 'sby', lineup: makeSquad('sby', seed, 'pesisir').slice(0, 9) }, home: { clubId: 'jkt', lineup: makeSquad('jkt', seed, 'pesisir').slice(0, 9) },
  userSide: avatar ? 1 : null, avatarId: avatar ? 'jkt-2' : null,
})
const force = (s: MatchState, kind: OutcomeKind, play?: Play): Outcome => ({ id: `${s.id}:${s.pitchNo}`, pitchNo: s.pitchNo, kind, verdict: { grade: 'BALL', delta: null }, plan: currentPlan(s), batterId: batter(s).id, play })
const ctxOf = (s: MatchState, walkOff: number | null = null) => ({ batter: batter(s), bases: s.bases, speedOf: (id: string) => findPlayer(s, id).speed, outs: s.outs, walkOff })
const homer = (s: MatchState, walkOff: number | null = null): Play => playLaunch(ctxOf(s, walkOff), { angle: 0, speed: 45, loft: 32, lie: 2 })
const grounder = (s: MatchState): Play => { const p = playLaunch(ctxOf(s), { angle: -14, speed: 26, loft: -3, lie: 0 }); expect(p.kind).toBe('GROUND_OUT'); return p }
const load = (s: MatchState, n: number[]): string[] => { const ids = n.map((b) => { const id = s.teams[s.side].lineup[(s.next[s.side] + 9 - b) % 9]!.id; s.bases[b - 1] = id; return id }); return ids }

describe('aturan laga', () => {
  it('dua strike, foul, lalu miss: tepat satu out', () => {
    const s = make(); s.strikes = 2; const b = batter(s).id
    commitOutcome(s, force(s, 'FOUL')); expect([s.strikes, s.outs]).toEqual([2, 0])
    commitOutcome(s, force(s, 'STRIKEOUT')); expect([s.strikes, s.outs]).toEqual([0, 1])
    expect(batter(s).id).not.toBe(b); expect(s.stats[b]).toMatchObject({ pa: 1, ab: 1, k: 1 })
  })
  it('walk dengan base kedua saja terisi tidak menggeser pelari', () => {
    const s = make(); const [r] = load(s, [2]); s.balls = 3; const b = batter(s).id
    commitOutcome(s, force(s, 'WALK')); expect(s.bases).toEqual([b, r, null])
  })
  it('walk pertama+ketiga: hanya pelari terpaksa yang maju', () => {
    const s = make(); const [r1, r3] = load(s, [1, 3]); const b = batter(s).id
    commitOutcome(s, force(s, 'WALK')); expect(s.bases).toEqual([b, r1, r3]); expect(score(s, 0)).toBe(0)
  })
  it('walk dengan base penuh: satu run, base tetap penuh, nol AB', () => {
    const s = make(); load(s, [1, 2, 3]); const b = batter(s).id
    commitOutcome(s, force(s, 'WALK'))
    expect(score(s, 0)).toBe(1); expect(s.bases.every(Boolean)).toBe(true); expect(s.stats[b]).toMatchObject({ pa: 1, ab: 0, bb: 1, rbi: 1 })
  })
  it('dua out, base penuh, ground out: nol run dan ganti sisi', () => {
    const s = make(); load(s, [1, 2, 3]); s.outs = 2
    commitOutcome(s, force(s, 'PLAY', grounder(s)))
    expect(score(s, 0)).toBe(0); expect(s.bases).toEqual([null, null, null]); expect([s.side, s.outs]).toEqual([1, 0])
  })
  it('grand slam: empat run, empat RBI, satu HR', () => {
    const s = make(); load(s, [1, 2, 3]); const b = batter(s).id
    commitOutcome(s, force(s, 'PLAY', homer(s)))
    expect(score(s, 0)).toBe(4); expect(s.stats[b]).toMatchObject({ h: 1, hr: 1, rbi: 4 }); expect(s.bases).toEqual([null, null, null])
  })
  it('tuan rumah unggul setelah atas ke-9: tidak ada bawah ke-9', () => {
    const s = make(); s.inning = 9; s.outs = 2; s.line = [[0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0, 0]]
    commitOutcome(s, force(s, 'STRIKEOUT')); expect(s.over).toBe(true); expect(s.winner).toBe(1); expect(s.line[1].length).toBe(8)
  })
  it('walk-off HR bawah ke-10 menghitung ketiga run', () => {
    const s = make(); s.inning = 10; s.side = 1; s.line = [Array(10).fill(0), Array(10).fill(0)]; load(s, [1, 2])
    commitOutcome(s, force(s, 'PLAY', homer(s, 1))); expect(score(s, 1)).toBe(3); expect(s.over).toBe(true)
    expect(commitOutcome(s, force(s, 'BALL'))).toBe(false)
  })
  it('walk-off hit biasa hanya menghitung run penentu', () => {
    const s = make(); s.inning = 9; s.side = 1; s.line = [Array(9).fill(0), Array(9).fill(0)]; load(s, [2, 3])
    const p = playLaunch(ctxOf(s, 1), { angle: 13, speed: 36, loft: 17, lie: 1 }); expect(p.outs).toBe(0)
    commitOutcome(s, force(s, 'PLAY', p)); expect(score(s, 1)).toBe(1); expect(s.over).toBe(true); expect(p.kind).toBe('SINGLE')
  })
  it('seri setelah sembilan inning berlanjut ke extra inning', () => {
    const s = make(); s.inning = 9; s.side = 1; s.outs = 2; s.line = [Array(9).fill(0), Array(9).fill(0)]
    commitOutcome(s, force(s, 'STRIKEOUT')); expect([s.over, s.inning, s.side]).toEqual([false, 10, 0])
  })
  it('outcome yang sama hanya diterapkan sekali', () => {
    const s = make(); const o = force(s, 'BALL'); expect(commitOutcome(s, o)).toBe(true); expect(commitOutcome(s, o)).toBe(false); expect(s.balls).toBe(1)
  })
  it('lineup ganda ditolak', () => { const l = makeSquad('jkt', 1, 'pesisir').slice(0, 9); l[1] = l[0]!; expect(() => createMatch({ id: 'x', seed: 1, level: 'pesisir', stadium: '', away: { clubId: 'a', lineup: l }, home: { clubId: 'b', lineup: makeSquad('sby', 1, 'pesisir').slice(0, 9) } })).toThrow() })
})

describe('simulasi', () => {
  it('berhenti sebelum avatar dan tidak mengubah hasil jika ditayangkan bertahap', () => {
    const a = make(11, true), b = make(11, true)
    for (let i = 0; i < 6 && !a.over; i++) {
      simToAvatar(a)
      while (!b.over && !isAvatarUp(b)) { simPlateAppearance(b); JSON.parse(JSON.stringify(b)) }
      expect(b).toEqual(a)
      if (a.over) break
      expect(isAvatarUp(a)).toBe(true)
      for (const s of [a, b]) { const pa = s.paNo; while (s.paNo === pa && !s.over) commitOutcome(s, resolvePitch(s, currentPlan(s).flightMs - 80)) }
    }
    expect(b).toEqual(a)
  })
  it('100 laga CPU konsisten', () => {
    let runs = 0, h = 0, ab = 0
    for (let i = 0; i < 100; i++) {
      const s = simMatch(make(i * 31 + 7))
      expect(score(s, 0)).not.toBe(score(s, 1)); expect(s.inning).toBeGreaterThanOrEqual(9)
      for (const side of [0, 1] as const) {
        const st = s.teams[side].lineup.map((p) => s.stats[p.id]!)
        expect(st.reduce((a, b) => a + b.r, 0)).toBe(score(s, side))
        expect(st.reduce((a, b) => a + b.rbi, 0)).toBe(score(s, side))
        expect(st.reduce((a, b) => a + b.h, 0)).toBe(s.hits[side])
        const pa = st.map((x) => x.pa); expect(Math.max(...pa) - Math.min(...pa)).toBeLessThanOrEqual(1)
        expect(pa.reduce((a, b) => a + b, 0) % 9).toBe(s.next[side])
        runs += score(s, side); h += s.hits[side]; ab += st.reduce((a, b) => a + b.ab, 0)
      }
    }
    expect(runs / 200).toBeGreaterThan(1.8); expect(runs / 200).toBeLessThan(6)
    expect(h / ab).toBeGreaterThan(0.2); expect(h / ab).toBeLessThan(0.32)
  })
})
