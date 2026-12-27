import { describe, expect, it } from 'vitest'
import { STADIUM_NAME } from '../src/data/clubs'
import { DETAILS, PLACES, TRACKS, loopSec, pitchOf } from '../src/game/soundtrack'
import { crowdLevel, isTense } from '../src/game/mood'
import type { MatchState } from '../src/core/match'
import { freshSave, parseSave } from '../src/storage/save'

const st = (p: Partial<MatchState>): MatchState => ({ inning: 1, line: [[0], [0]], bases: [null, null, null], balls: 0, strikes: 0, over: false, ...p }) as unknown as MatchState
describe('musik dan suasana', () => {
  it('setiap stadion punya lagu dan bunyi khas sendiri', () => {
    expect([...PLACES].sort()).toEqual(Object.keys(STADIUM_NAME).sort())
    for (const p of PLACES) { expect(TRACKS[p]).toBeTruthy(); expect(DETAILS[p].filter((d) => !d.beat).length).toBeGreaterThan(0) }
    expect(new Set(Object.values(TRACKS).map((t) => t.name)).size).toBe(8); expect(new Set(Object.values(TRACKS).map((t) => JSON.stringify(t.parts))).size).toBe(8)
  })
  it('pola lagu lengkap: 16 birama, 16 ketukan, dan nadanya masih terdengar', () => {
    for (const [id, t] of Object.entries(TRACKS)) {
      expect(loopSec(t), id).toBeGreaterThan(30)
      for (const p of t.parts) {
        expect(p.seq.length, `${id} ${p.inst}`).toBe(16)
        for (const k of p.seq) if (k !== '_') expect(p.pat[k], `${id} ${p.inst} ${k}`).toBeTruthy()
        for (const [k, pat] of Object.entries(p.pat)) { expect(pat.length, `${id} ${p.inst} ${k}`).toBe(16); expect(pat[0]).not.toBe('-'); expect(p.seq, `${id} ${p.inst} ${k} tidak dipakai`).toContain(k); for (const c of pat) if (/\d/.test(c)) { const f = pitchOf(t, Number(c), p.oct); expect(f).toBeGreaterThan(35); expect(f).toBeLessThan(2400) } }
      }
    }
  })
  it('penonton makin ramai saat laga makin menentukan', () => {
    const base = crowdLevel(st({ line: [[5], [0]] })), late = crowdLevel(st({ inning: 9, line: [[5], [0]] })), close = crowdLevel(st({ inning: 9 })), risp = crowdLevel(st({ inning: 9, bases: [null, 'a', null] })), full = crowdLevel(st({ inning: 9, bases: [null, 'a', null], strikes: 2 }))
    expect([base, late, close, risp, full]).toEqual([base, late, close, risp, full].sort((a, b) => a - b)); expect(new Set([base, late, close, risp, full]).size).toBe(5); expect(full).toBeLessThanOrEqual(1)
  })
  it('lagu tegang hanya untuk inning akhir yang ketat', () => { expect(isTense(st({ inning: 9 }))).toBe(true); expect(isTense(st({ inning: 8 }))).toBe(false); expect(isTense(st({ inning: 9, line: [[4], [0]] }))).toBe(false); expect(isTense(st({ inning: 11, over: true }))).toBe(false) })
  it('simpanan lama mendapat volume bawaan dan nilai rusak diperbaiki', () => {
    const old = freshSave() as unknown as { settings: Record<string, unknown> }; delete old.settings.music; old.settings.crowd = 9
    expect(parseSave(JSON.stringify(old))!.settings).toMatchObject({ music: 2, crowd: 2 }); old.settings.music = 0; expect(parseSave(JSON.stringify(old))!.settings.music).toBe(0)
  })
})
