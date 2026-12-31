import { describe, expect, it } from 'vitest'
import { cleanCode, cleanPlayer, duelSeed, judgeDuel, makeCode, swingsOf, tally, type DuelPlayer, type Room } from '../src/core/duel'
import { derbyPlan } from '../src/core/derby'
import { DUEL } from '../src/data/online'

const p = (uid: string, hand: 'L' | 'R' = 'R'): DuelPlayer => ({ uid, name: uid, hero: 'timnas', color: '#c8202c', hand, clubId: 'jkt' })
const T = 1_000_000, list = (a: number[]): Record<string, number> => Object.fromEntries(a.map((v, i) => [i, v]))
const room = (h: number[], g: number[], o: Partial<Room> = {}): Room => ({ seed: 5, kind: 'kode', createdAt: T, startAt: T, host: p('a'), guest: p('b'), balls: { host: list(h), guest: list(g) }, ...o })
const seed = duelSeed({ seed: 5, startAt: T }), ideal = (n = 10): number[] => Array.from({ length: n }, (_, i) => derbyPlan(seed, i).flightMs - 80), hold = (n = 10): number[] => Array(n).fill(-1) as number[]

describe('hasil duel', () => {
  it('ayunan yang sama memberi hasil yang sama di kedua perangkat', () => { const a = tally(p('a'), seed, ideal()), b = tally(p('b'), seed, ideal()); expect(a).toEqual(b); expect(a.hr).toBeGreaterThan(3); expect(tally(p('a'), seed, hold())).toMatchObject({ hr: 0, hit: 0, far: 0 }) })
  it('kedua sisi menyimpulkan pemenang yang sama', () => {
    const r = room(ideal(), hold()); expect(judgeDuel(r, 'host', T + 9)).toEqual({ verdict: 'menang', reason: 'skor' }); expect(judgeDuel(r, 'guest', T + 9)).toEqual({ verdict: 'kalah', reason: 'skor' })
    expect(judgeDuel(room(ideal(), ideal()), 'host', T)!.verdict).toBe('seri')
  })
  it('menunggu sampai keduanya selesai, keluar, atau waktu habis', () => {
    const r = room(ideal(), ideal(4)); expect(judgeDuel(r, 'host', T + 5000)).toBeNull(); expect(judgeDuel({ ...r, left: { guest: true } }, 'host', T)).toEqual({ verdict: 'menang', reason: 'keluar' }); expect(judgeDuel(r, 'guest', T + DUEL.limitMs + DUEL.graceMs + 1)).toEqual({ verdict: 'kalah', reason: 'keluar' })
    expect(judgeDuel(room(ideal(3), ideal(8), { left: { guest: true } }), 'host', T + DUEL.limitMs + DUEL.graceMs + 1)!.verdict).toBe('menang')
  })
  it('bola yang hilang di tengah menghentikan hitungan', () => { const r = room([], []); r.balls = { host: { 0: 500, 2: 500 } }; expect(swingsOf(r, 'host')).toEqual([500]) })
})
it('kode ruang mudah dieja dan masukan pemain dirapikan', () => { expect(makeCode()).toMatch(/^[A-HJ-NP-Z2-9]{5}$/); expect(cleanCode(' ab-c 2k9 ')).toBe('ABC2K') })
it('data lawan yang aneh diganti nilai aman', () => { expect(cleanPlayer({ uid: 'x', name: '<b>'.repeat(9), hero: '../x', color: 'red;}', hand: 'Z', clubId: '?' })).toEqual({ uid: 'x', name: '<b><b><b><b><b', hero: 'timnas', color: '#c8202c', hand: 'R', clubId: 'jkt' }); expect(cleanPlayer(null)).toBeNull() })
