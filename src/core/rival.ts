import { POWER, RIVAL } from '../data/balance'
import type { MatchState, Outcome } from './match'
import { newPower, type BoostId, type PowerState } from './power'
import type { PitchJurus, PitchPlan, Player } from './types'

/** Jurus tim lawan: meter pitcher terisi dari kesalahan avatar, bintang pemukulnya memakai aturan meter yang sama dengan avatar. */
export interface RivalState { pitch: number; star: PowerState }
export const newRival = (): RivalState => ({ pitch: 0, star: newPower() })

const KINDS: PitchJurus[] = ['api', 'gaib', 'liuk']
const ULT: Record<PitchJurus, BoostId> = { api: 'ult-kuat', gaib: 'ult-jeli', liuk: 'ult-kilat' }
/** Sifat tiap klub. Klub yang tidak tercantum mendapat jurus tetap dari ID-nya. */
const STYLE: Record<string, PitchJurus> = {
  jkt: 'api', bdg: 'liuk', sby: 'liuk', bali: 'gaib', pap: 'gaib', mks: 'api', plb: 'liuk', ach: 'api', mdn: 'api', yog: 'gaib', smg: 'api', smd: 'liuk', lbk: 'api', mnd: 'gaib', lbj: 'liuk', pdg: 'api', slo: 'gaib', mdr: 'api', crb: 'gaib', bks: 'liuk', plu: 'liuk', pku: 'gaib', barat: 'api', timur: 'liuk',
}
export const jurusOf = (clubId: string): PitchJurus => STYLE[clubId] ?? KINDS[[...clubId].reduce((a, c) => a + c.charCodeAt(0), 0) % KINDS.length]!

const foe = (s: MatchState) => s.teams[s.userSide === 0 ? 1 : 0]
/** Hanya laga yang dimainkan pengguna memiliki jurus lawan. Liga antar-CPU tetap sama. */
export const rivalOf = (s: MatchState): RivalState | null => (s.userSide == null || s.avatarId == null ? null : (s.rival ??= newRival()))
export const starOf = (s: MatchState): Player | null => (rivalOf(s) ? foe(s).lineup[RIVAL.starSlot]! : null)
export const pitchReady = (s: MatchState): boolean => (s.rival?.pitch ?? 0) >= RIVAL.max

/** Ubah rencana lemparan sebelum ancang-ancang. Setelah dilepas tidak ada yang berubah. */
export function applyJurus(p: PitchPlan, kind: PitchJurus): PitchPlan {
  const c = (v: number): number => Math.max(-RIVAL.zoneMax, Math.min(RIVAL.zoneMax, v))
  // Bola Gaib memakai lemparan aslinya, jadi letaknya tetap harus dibaca dari cincin.
  if (kind === 'gaib') return { ...p, jurus: kind }
  return { ...p, jurus: kind, type: kind === 'api' ? 'fastball' : 'slider', x: c(p.x), y: c(p.y), flightMs: RIVAL.flight[kind] }
}

export function chargeRival(s: MatchState, o: Outcome): void {
  const r = rivalOf(s)
  if (!r || o.batterId !== s.avatarId) return
  if (o.plan.jurus) { r.pitch = 0; return }
  const ended = o.kind === 'PLAY' || o.kind === 'WALK' || o.kind === 'STRIKEOUT'
  r.pitch = Math.min(RIVAL.max, r.pitch + RIVAL.gain[o.verdict.grade] + (ended ? RIVAL.turnGain : 0) + (o.play?.outs ? RIVAL.outGain : 0))
}
/** Bintang lawan langsung memasang jurusnya begitu meternya penuh. */
export const armStar = (p: PowerState, clubId: string): PowerState => (p.charge >= POWER.max && !p.armed ? { ...p, charge: 0, armed: ULT[jurusOf(clubId)] } : p)
export const foeClub = (s: MatchState): string => foe(s).clubId
