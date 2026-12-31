import { POWER, RIVAL } from '../data/balance'
import type { MatchState, Outcome } from './match'
import type { Player } from './types'

export type UltKind = 'kuat' | 'jeli' | 'kilat'
export type BoostId = 'fokus' | 'tenaga' | 'lari' | `ult-${UltKind}`
/** Meter Tenaga avatar. `armed` berlaku sampai bola dipukul fair atau ayunannya meleset. */
export interface PowerState { charge: number; combo: number; armed: BoostId | null }
export const newPower = (): PowerState => ({ charge: 0, combo: 0, armed: null })
/** Simpanan lama belum memiliki meter. */
export const powerOf = (s: MatchState): PowerState => (s.power ??= newPower())
export const isUlt = (id: BoostId | null | undefined): boolean => !!id && id.startsWith('ult-')
export const costOf = (id: BoostId): number => (isUlt(id) ? POWER.ultCost : POWER.boostCost)
/** Isi meter bila bantuan yang sedang aktif ditukar. */
const refunded = (p: PowerState): number => Math.min(POWER.max, p.charge + (p.armed ? costOf(p.armed) : 0))
export const canArm = (p: PowerState, id: BoostId): boolean => p.armed === id || refunded(p) >= costOf(id)

/** Pasang, tukar, atau batalkan bantuan. Pemanggil memastikan bola belum dilepas. */
export function toggleBoost(s: MatchState, id: BoostId): boolean {
  const p = powerOf(s)
  if (!canArm(p, id)) return false
  const back = refunded(p), off = p.armed === id
  s.power = { ...p, charge: off ? back : back - costOf(id), armed: off ? null : id }
  return true
}
/** Pemukul dengan bantuan. Atribut dasarnya tidak pernah diubah. */
export function boosted(b: Player, id: BoostId | null): Player {
  if (!id) return b
  const e = POWER.effects[id]
  return { ...b, contact: Math.min(100, b.contact + e.contact), power: b.power + e.power, speed: b.speed + e.speed }
}
export const spendsBoost = (o: Pick<Outcome, 'kind' | 'verdict'>): boolean => o.kind === 'PLAY' || o.verdict.grade === 'MISS'

/** Isi meter dari keputusan avatar. Bola yang memakai bantuan tidak mengisi meter. */
export function chargeUp(p: PowerState, o: Outcome, extra = 0): PowerState {
  const g = o.verdict.grade, used = p.armed != null && spendsBoost(o)
  const combo = g === 'MISS' || g === 'CALLED_STRIKE' ? 0 : g === 'FOUL' ? p.combo : p.combo + 1
  const gain = used ? 0 : POWER.gain[g] + (combo > p.combo ? POWER.comboBonus * Math.min(p.combo, POWER.comboMax) : 0) + (o.plan?.jurus && (g === 'GOOD' || g === 'PERFECT') ? RIVAL.counter : 0)
  return { charge: Math.min(POWER.max, p.charge + (extra ? Math.round(gain * (1 + extra)) : gain)), combo, armed: used ? null : p.armed }
}
