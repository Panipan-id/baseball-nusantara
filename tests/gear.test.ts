import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { AVATAR_ID, artOf, avatarPlayer, perksOf, renewGear, startAttrs, type Equipped } from '../src/career/roster'
import { duelState } from '../src/core/duel'
import { launchFor, resolvePlay } from '../src/core/field'
import { chargeUp } from '../src/core/power'
import { stream } from '../src/core/rng'
import { arrival } from '../src/core/runners'
import { judge, windowsFor } from '../src/core/timing'
import type { Player } from '../src/core/types'
import { GEAR, OLD_GEAR, PERK_CAP, perkText } from '../src/data/gear'
import { HEROES } from '../src/data/players'
import { PitchRunner } from '../src/game/pitchRunner'

const profile = { name: 'Uji', hand: 'R', hero: 'timnas', color: '#c8202c', clubId: 'jkt' } as const
const with_ = (e: Equipped): Player => avatarPlayer(profile as never, startAttrs(), e)
const best: Equipped = { helmet: 'helm-garuda', gloves: 'sarung-garuda', bat: 'bat-gatotkaca', shoes: 'sepatu-gatotkaca' }

describe('gear per bagian', () => {
  it('tiap kostum punya helm, bat, sarung, dan sepatu sendiri lengkap dengan gambarnya', () => {
    for (const h of HEROES) for (const [slot, id] of [['helmet', 'helm'], ['bat', 'bat'], ['gloves', 'sarung'], ['shoes', 'sepatu']] as const) {
      expect(GEAR.find((g) => g.id === `${id}-${h.id}`)?.slot).toBe(slot)
      for (const f of id === 'bat' ? [`heroes/bat-${h.id}`, `lapis/bat-${h.id}`] : id === 'sarung' ? [`gear/sarung-${h.id}`, `lapis/kiri-${h.id}`, `lapis/kanan-${h.id}`] : [`gear/${id}-${h.id}`, `lapis/${id}-${h.id}`]) expect(existsSync(`public/assets/${f}.webp`), f).toBe(true)
      for (const f of [`lapis/badan-${h.id}`, `heroes/${h.id}`, `heroes/back-${h.id}`, `heroes/face-${h.id}`, `heroes/topi-${h.id}`]) expect(existsSync(`public/assets/${f}.webp`), f).toBe(true)
    }
  })
  it('dalam satu jenis tidak ada dua barang dengan atribut dan kemampuan yang sama persis', () => {
    for (const s of ['bat', 'helmet', 'gloves', 'shoes']) { const k = GEAR.filter((g) => g.slot === s).map((g) => `${g.attr}${g.bonus}${perkText(g.perk).join()}`); expect(new Set(k).size).toBe(k.length) }
  })
  it('mengganti satu bagian tidak mengubah bagian lain', () => {
    expect(artOf(undefined, 'maung')).toEqual({ helm: 'maung', gloves: 'maung', shoes: 'maung', bat: 'maung' })
    expect(artOf({ helmet: 'helm-garuda' }, 'maung')).toEqual({ helm: 'garuda', gloves: 'maung', shoes: 'maung', bat: 'maung' })
  })
  it('kemampuan dijumlahkan dari barang yang dipakai dan dibatasi', () => {
    expect(perksOf({ helmet: 'helm-garuda', gloves: 'sarung-garuda', shoes: 'sepatu-garuda' })).toEqual({ perfect: 4, jump: 0.05 })
    expect(perksOf({})).toBeUndefined()
    for (const [k, v] of Object.entries(perksOf(best)!)) expect(v).toBeLessThanOrEqual(PERK_CAP[k as keyof typeof PERK_CAP])
  })
  it('kemampuan waktu hanya melebarkan jendela, juga di penilaian input arena', () => {
    const plain = windowsFor(50)
    for (const g of GEAR) { const w = windowsFor(50, g.perk); for (const k of ['perfect', 'good', 'edge'] as const) expect(w[k]).toBeGreaterThanOrEqual(plain[k]); expect(w.perfect).toBeLessThan(w.good); expect(w.good).toBeLessThan(w.edge) }
    const at = { releaseAt: 0, flightMs: 640, swingAt: 560 + 27, inZone: true, contact: 50 }
    expect(judge(at).grade).toBe('GOOD'); expect(judge({ ...at, perk: { perfect: 2 } }).grade).toBe('PERFECT')
    const plan = { type: 'fastball', x: 0, y: 0, flightMs: 640, windupMs: 700, seed: 1 } as never
    const run = (perk?: object): string => { const r = new PitchRunner(plan, 0, 0, 50, perk); r.press(r.ideal + 108); return r.poll(r.ideal + 300)!.grade }
    expect(run()).toBe('CALLED_STRIKE'); expect(run({ edge: 4 })).toBe('FOUL')
  })
  it('laju bola, start lari, dan isi meter naik sesuai keterangannya', () => {
    const p = with_({}), c = { grade: 'PERFECT' as const, delta: 0, pitchX: 0 }
    for (let i = 0; i < 50; i++) expect(launchFor({ ...p, perk: { exit: 1.2 } }, c, stream(i, 'field')).speed - launchFor(p, c, stream(i, 'field')).speed).toBeCloseTo(1.2)
    expect(arrival({ id: 'a', from: 0, speed: 50 }, 1) - arrival({ id: 'a', from: 0, speed: 50, jump: 0.05 }, 1)).toBeCloseTo(0.05)
    const o = { kind: 'BALL', verdict: { grade: 'BALL', delta: null } } as never, z = { charge: 0 } as never
    expect(chargeUp(z, o, 0.4).charge).toBeGreaterThanOrEqual(chargeUp(z, o).charge)
  })
  it('start lari tidak pernah merugikan pemukul pada bola yang sama', () => {
    const p = with_({}), ctx = { bases: [null, null, null] as [null, null, null], speedOf: () => 50, outs: 0, walkOff: null }
    let better = 0
    for (let i = 0; i < 1500; i++) {
      const c = { grade: 'GOOD' as const, delta: (i % 120) - 60, pitchX: 0 }, base = (q: Player): number => resolvePlay({ ...ctx, batter: q }, c, i).runners.find((r) => r.id === AVATAR_ID)!
        .to, a = base(p), b = base({ ...p, perk: { jump: 0.15 } })
      expect(b).toBeGreaterThanOrEqual(a); if (b > a) better++
    }
    expect(better).toBeGreaterThan(0)
  })
  it('duel tidak memakai gear', () => expect(duelState({ name: 'A', hand: 'R', clubId: 'jkt', hero: 'timnas', color: '#c8202c' } as never, 3).teams[1].lineup[0]!.perk).toBeUndefined())
  it('gear lama menjadi barang baru yang sama atau lebih baik, tanpa kembar', () => {
    const old = { 'helmet-1': ['power', 2], 'helmet-2': ['power', 5], 'gloves-1': ['contact', 2], 'gloves-2': ['contact', 5], 'shoes-1': ['speed', 3], 'shoes-2': ['speed', 7] } as const
    for (const [id, [attr, bonus]] of Object.entries(old)) { const g = GEAR.find((x) => x.id === OLD_GEAR[id])!; expect(g.attr).toBe(attr); expect(g.bonus).toBeGreaterThanOrEqual(bonus) }
    const c = renewGear({ owned: ['helmet-1', 'helm-timnas', 'bat-garuda', 'hilang'], equipped: { helmet: 'helmet-1', bat: 'bat-garuda', belt: 'hilang' } as Equipped })
    expect(c).toEqual({ owned: ['helm-timnas', 'bat-garuda'], equipped: { helmet: 'helm-timnas', bat: 'bat-garuda' } }); expect(renewGear(c)).toEqual(c)
  })
})
