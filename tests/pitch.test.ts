import { describe, expect, it } from 'vitest'
import { cpuSwing } from '../src/core/cpu'
import { launchFor, resolvePlay, sampleKeys, fenceAt } from '../src/core/field'
import { HAND, PITCH_TYPES, ballAt, inZone, planPitch, zoneToScreen } from '../src/core/pitch'
import { mix, stream } from '../src/core/rng'
import { judge } from '../src/core/timing'
import type { PitchPlan, PitchType, Player } from '../src/core/types'
import { FIELD } from '../src/data/balance'

const player = (o: Partial<Player> = {}): Player => ({ id: 'a', name: 'A', hand: 'R', contact: 50, power: 50, speed: 50, look: 0, ...o })
const ctx = (b = player()) => ({ batter: b, bases: [null, null, null] as [null, null, null], speedOf: () => 50, outs: 0, walkOff: null })
const plans = Array.from({ length: 6000 }, (_, i) => planPitch({ seed: 42, pitchNo: i, balls: 0, level: 'nasional', recent: [] }))
const byType = (t: PitchType): PitchPlan[] => plans.filter((p) => p.type === t).slice(0, 1000)

describe('rencana pitch', () => {
  it('sama untuk seed yang sama', () => expect(planPitch({ seed: 7, pitchNo: 3, balls: 1, level: 'pesisir', recent: [] })).toEqual(planPitch({ seed: 7, pitchNo: 3, balls: 1, level: 'pesisir', recent: [] })))
  it('68% di zona, naik ke 80% saat tiga ball', () => {
    const rate = (balls: number) => { let n = 0; for (let i = 0; i < 4000; i++) if (inZone(planPitch({ seed: 1, pitchNo: i, balls, level: 'pesisir', recent: [] }))) n++; return n / 4000 }
    expect(rate(0)).toBeCloseTo(0.68, 1); expect(rate(3)).toBeCloseTo(0.8, 1)
  })
  it('tidak lebih dari tiga jenis sama berturut-turut dan tanpa slider di liga pertama', () => {
    let recent: PitchType[] = [], run = 0, prev = ''
    for (let i = 0; i < 3000; i++) {
      const p = planPitch({ seed: 5, pitchNo: i, balls: 0, level: 'pesisir', recent })
      expect(p.type).not.toBe('slider')
      run = p.type === prev ? run + 1 : 1; prev = p.type; recent = [...recent, p.type].slice(-3)
      expect(run).toBeLessThanOrEqual(3)
    }
  })
  it('garis zona termasuk strike', () => { expect(inZone({ x: 1, y: -1 })).toBe(true); expect(inZone({ x: 1.001, y: 0 })).toBe(false) })
  it.each(PITCH_TYPES)('lintasan %s berangkat dari tangan dan tiba di titik akhir', (t) => {
    const p = byType(t)[0]!
    const a = ballAt(p, 0), b = ballAt(p, p.flightMs), e = zoneToScreen(p)
    expect(a.x).toBeCloseTo(HAND.x); expect(a.y).toBeCloseTo(HAND.y); expect(a.r).toBe(5)
    expect(b.x).toBeCloseTo(e.x); expect(b.y).toBeCloseTo(e.y); expect(b.r).toBeCloseTo(18)
  })
})

describe('1.000 pitch per jenis', () => {
  it.each(PITCH_TYPES)('%s: input tepat selalu Perfect, terlalu dini selalu miss, hasil lapangan beragam', (t) => {
    const set = byType(t)
    expect(set.length).toBe(1000)
    const kinds: Record<string, number> = {}, grades: Record<string, number> = {}
    for (const p of set) {
      const z = inZone(p), at = (d: number) => judge({ releaseAt: 0, flightMs: p.flightMs, swingAt: p.flightMs - 80 + d, inZone: z })
      expect(at(0).grade).toBe(z ? 'PERFECT' : 'MISS')
      expect(at(-150).grade).toBe('MISS')
      expect(at(150).grade).toBe(z ? 'CALLED_STRIKE' : 'BALL')
      const cpu = judge({ releaseAt: 0, flightMs: p.flightMs, swingAt: cpuSwing(p, player(), p.seed, 0), inZone: z })
      grades[cpu.grade] = (grades[cpu.grade] ?? 0) + 1
      if (z) { const k = resolvePlay(ctx(), { grade: 'PERFECT', delta: 0, pitchX: p.x }, p.seed).kind; kinds[k] = (kinds[k] ?? 0) + 1 }
    }
    for (const g of ['PERFECT', 'GOOD', 'FOUL', 'MISS', 'BALL', 'CALLED_STRIKE']) expect(grades[g] ?? 0).toBeGreaterThan(20)
    // Perfect bisa ditangkap dan bisa menjadi hit.
    expect((kinds.FLY_OUT ?? 0) + (kinds.LINE_OUT ?? 0)).toBeGreaterThan(0)
    expect((kinds.SINGLE ?? 0) + (kinds.DOUBLE ?? 0)).toBeGreaterThan(0)
  })
})

describe('kontak dan lapangan', () => {
  const samples = Array.from({ length: 800 }, (_, i) => i)
  it('Power lebih tinggi menambah kecepatan pada sampel identik', () => {
    for (const s of samples.slice(0, 200)) for (const grade of ['GOOD', 'PERFECT'] as const) {
      const f = (power: number) => launchFor(player({ power }), { grade, delta: 5, pitchX: 0 }, stream(s, 'f')).speed
      expect(f(80)).toBeGreaterThan(f(50))
    }
  })
  it('ayunan dini menarik bola ke kiri untuk tangan kanan, ke kanan untuk kidal', () => {
    const mean = (hand: 'R' | 'L', delta: number) => samples.reduce((a, s) => a + launchFor(player({ hand }), { grade: 'GOOD', delta, pitchX: 0 }, stream(s, 'f')).angle, 0) / samples.length
    expect(mean('R', -60)).toBeLessThan(-15); expect(mean('R', 60)).toBeGreaterThan(15); expect(mean('L', -60)).toBeGreaterThan(15)
  })
  it('ada Good yang mencapai base', () => expect(samples.some((s) => resolvePlay(ctx(), { grade: 'GOOD', delta: 40, pitchX: 0 }, s).outs === 0)).toBe(true))
  it('foul selalu di luar garis', () => { for (const s of samples) for (const delta of [-90, 90]) expect(Math.abs(launchFor(player(), { grade: 'FOUL', delta, pitchX: 0.5 }, stream(s, 'f')).angle)).toBeGreaterThan(45) })
  it('penjaga tidak berpindah seketika atau menembus pagar, pelari berakhir di base yang ditunjukkan', () => {
    for (const s of samples) {
      const bases: [string | null, string | null, string | null] = [s % 2 ? 'r1' : null, s % 3 ? 'r2' : null, s % 5 === 0 ? 'r3' : null]
      const p = resolvePlay({ ...ctx(), bases }, { grade: s % 2 ? 'GOOD' : 'PERFECT', delta: (s % 40) - 20, pitchX: ((s % 19) - 9) / 10 }, mix(s, 'x'))
      for (const keys of p.fielders) for (let i = 1; i < keys.length; i++) {
        const a = keys[i - 1]!, b = keys[i]!, d = Math.hypot(b.x - a.x, b.y - a.y)
        expect(b.t).toBeGreaterThanOrEqual(a.t)
        expect(d).toBeLessThanOrEqual(FIELD.fielderSpeed * (b.t - a.t) + FIELD.gloveReach + 0.01)
        expect(Math.hypot(b.x, b.y)).toBeLessThanOrEqual(fenceAt((Math.atan2(b.x, b.y) * 180) / Math.PI) + 0.1)
      }
      const onBase = p.bases.filter(Boolean)
      expect(new Set(onBase).size).toBe(onBase.length)
      const total = bases.filter(Boolean).length + 1
      expect(onBase.length + p.runs.length + p.outs).toBe(total)
      for (const r of p.runners) if (!r.out && r.to > 0 && r.to < 4) {
        expect(p.bases[r.to - 1]).toBe(r.id)
        const e = sampleKeys(r.keys, 99), h = 27.4 / Math.SQRT2, B = [[h, h], [0, 2 * h], [-h, h]][r.to - 1]!
        expect(Math.hypot(e.x - B[0]!, e.y - B[1]!)).toBeLessThan(0.01)
      }
    }
  })
})
