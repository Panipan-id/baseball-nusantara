import { describe, expect, it } from 'vitest'
import { batter, batterNow, commitOutcome, createMatch, currentPlan, isAvatarUp, resolvePitch, score, simMatch, simPlateAppearance, simToAvatar, type MatchState, type NewMatch } from '../src/core/match'
import { applyJurus, chargeRival, jurusOf, starOf } from '../src/core/rival'
import { chargeUp, newPower } from '../src/core/power'
import { ballAt, inZone, planPitch, zoneToScreen } from '../src/core/pitch'
import { RIVAL } from '../src/data/balance'
import { ALL_STARS, CITIES } from '../src/data/clubs'
import { makeSquad } from '../src/data/players'
import { PITCH_JURUS } from '../src/data/ultimates'
import { gauss, stream } from '../src/core/rng'
import type { PitchJurus } from '../src/core/types'

const make = (seed = 1, o: Partial<NewMatch> = {}): MatchState => createMatch({
  id: `t${seed}`, seed, level: 'pesisir', stadium: 'gelora', userSide: 1, avatarId: 'jkt-2',
  away: { clubId: 'sby', lineup: makeSquad('sby', seed, 'pesisir').slice(0, 9) }, home: { clubId: 'jkt', lineup: makeSquad('jkt', seed, 'pesisir').slice(0, 9).map((p) => (p.id === 'jkt-2' ? { ...p, contact: 50, power: 50, speed: 50 } : p)) }, ...o,
})
const KINDS: PitchJurus[] = ['api', 'gaib', 'liuk']
const base = (n: number) => planPitch({ seed: 9, pitchNo: n, balls: 0, level: 'nasional', recent: [] })

describe('jurus pitcher lawan', () => {
  it('hanya muncul saat avatar memukul dan meter penuh, lalu meter kosong lagi', () => {
    const s = make(); s.rival!.pitch = RIVAL.max; expect(isAvatarUp(s)).toBe(false); expect(currentPlan(s).jurus).toBeUndefined()
    simToAvatar(s); const p = currentPlan(s); expect(p.jurus).toBe(jurusOf('sby')); expect(currentPlan(structuredClone(s))).toEqual(p)
    commitOutcome(s, resolvePitch(s, null)); expect(s.rival!.pitch).toBe(0)
  })
  it('meter terisi dari kesalahan avatar, bukan dari pemain lain', () => {
    const s = make(); simPlateAppearance(s); expect(s.rival!.pitch).toBe(0); simToAvatar(s)
    s.script = { [s.pitchNo]: { type: 'fastball', x: 0, y: 0, flightMs: 640, windupMs: 700, bend: 1, seed: 1 } }
    chargeRival(s, resolvePitch(s, 100)); expect(s.rival!.pitch).toBe(RIVAL.gain.MISS)
  })
  it('lintasan tetap berawal di tangan dan berakhir di titik tujuan', () => {
    for (let n = 0; n < 200; n++) for (const k of KINDS) {
      const o = base(n), p = applyJurus(o, k), end = zoneToScreen(p), a = ballAt(p, 0), b = ballAt(p, p.flightMs)
      expect(a.x).toBeCloseTo(610); expect(b.x).toBeCloseTo(end.x); expect(b.y).toBeCloseTo(end.y)
      if (k === 'gaib') expect({ ...p, jurus: undefined }).toEqual({ ...o, jurus: undefined }); else expect(inZone(p)).toBe(true)
      expect(p.windupMs).toBe(o.windupMs)
    }
  })
  it('bisa dipukul dengan jendela waktu yang sama dan memberi tambahan Tenaga', () => {
    const s = make(); simToAvatar(s); s.rival!.pitch = RIVAL.max; const p = currentPlan(s), o = resolvePitch(s, p.flightMs - 80 + 68); expect(o.verdict.grade).toBe('GOOD')
    expect(chargeUp(newPower(), o).charge).toBe(16 + RIVAL.counter)
  })
  it('semua klub punya jurus dan ketiga jenis terpakai', () => { const k = [...CITIES, ALL_STARS.barat.club, ALL_STARS.timur.club].map((c) => jurusOf(c.id)); for (const j of KINDS) { expect(k.filter((x) => x === j).length).toBeGreaterThan(4); expect(PITCH_JURUS[j].name).toBeTruthy() } })
})
describe('bintang lawan', () => {
  it('memakai jurus lalu habis, dan atribut dasarnya tidak berubah', () => {
    const s = make(); s.next[0] = RIVAL.starSlot; s.rival!.star.armed = 'ult-kuat'; const b = structuredClone(batter(s)); expect(b.id).toBe(starOf(s)!.id)
    expect(batterNow(s).power).toBe(b.power + 60); s.balls = 0
    let used = false; for (let i = 0; i < 30 && !used; i++) { s.next[0] = RIVAL.starSlot; used = !!simPlateAppearance(s).jurus; if (s.side) break }
    expect(used).toBe(true); expect(s.rival!.star.armed).toBeNull(); expect(s.teams[0].lineup[RIVAL.starSlot]).toEqual(b)
  })
  it('laga antar-CPU tidak memakai jurus sama sekali', () => { const s = simMatch(make(3, { userSide: null, avatarId: null })); expect(s.rival).toBeUndefined() })
  it('simpanan lama tanpa meter lawan tetap berjalan', () => { const s = make(); delete s.rival; simToAvatar(s); commitOutcome(s, resolvePitch(s, 1)); expect(s.rival).toBeDefined() })
})
describe('keseimbangan', () => {
  const play = (n: number, sigma: number, chase: number, foe: boolean): { win: number; fire: number; star: number } => {
    const r = { win: 0, fire: 0, star: 0 }
    for (let i = 0; i < n; i++) {
      const s = make(i + 1), q = stream(i, 'u')
      for (let k = 0; !s.over; k++) {
        if (k > 3000) throw new Error('macet')
        if (!foe) { s.rival!.pitch = 0; s.rival!.star = newPower() }
        if (!isAvatarUp(s)) { if (simPlateAppearance(s).jurus) r.star++; continue }
        const p = currentPlan(s); if (p.jurus) r.fire++
        commitOutcome(s, resolvePitch(s, q() < (inZone(p) ? 0.9 : chase) ? Math.max(1, p.flightMs - 80 + gauss(q) * sigma) : null))
      }
      if (score(s, 1) > score(s, 0)) r.win++
    }
    return { win: r.win / n, fire: r.fire / n, star: r.star / n }
  }
  it('jurus lawan terasa di sebagian besar laga tanpa merampas peluang menang', () => {
    for (const [sigma, chase] of [[110, 0.4], [75, 0.25], [40, 0.1]] as const) {
      const a = play(150, sigma, chase, false), b = play(150, sigma, chase, true)
      if (process.env.LIHAT) process.stderr.write(`${sigma} ${JSON.stringify(a)} ${JSON.stringify(b)}\n`)
      expect(b.fire).toBeGreaterThan(0.3); expect(b.fire).toBeLessThan(2.5); expect(b.star).toBeLessThan(1.2); expect(a.win - b.win).toBeLessThan(0.12)
    }
  })
})
