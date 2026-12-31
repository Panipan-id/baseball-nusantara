import { MATCH, POWER, type Level } from '../data/balance'
import { cpuSwing } from './cpu'
import { resolvePlay } from './field'
import { inZone, planPitch } from './pitch'
import { boosted, chargeUp, newPower, powerOf, spendsBoost, type BoostId, type PowerState } from './power'
import { applyJurus, armStar, chargeRival, foeClub, jurusOf, newRival, pitchReady, rivalOf, starOf, type RivalState } from './rival'
import { mix } from './rng'
import { judge } from './timing'
import type { PitchPlan, PitchType, Play, Player, Verdict } from './types'

export type Side = 0 | 1
export interface BatStats { pa: number; ab: number; h: number; d2: number; d3: number; hr: number; rbi: number; bb: number; k: number; r: number }
export const emptyStats = (): BatStats => ({ pa: 0, ab: 0, h: 0, d2: 0, d3: 0, hr: 0, rbi: 0, bb: 0, k: 0, r: 0 })
export const avg = (s: Pick<BatStats, 'h' | 'ab'>): string => (s.ab === 0 ? '–' : (s.h / s.ab).toFixed(3).replace(/^0/, ''))

export interface TeamSheet { clubId: string; lineup: Player[] }
export interface MatchState {
  id: string
  seed: number
  level: Level
  stadium: string
  /** 0 = tamu (atas), 1 = tuan rumah (bawah). */
  teams: [TeamSheet, TeamSheet]
  next: [number, number]
  inning: number
  side: Side
  balls: number
  strikes: number
  outs: number
  bases: [string | null, string | null, string | null]
  /** Run per inning tiap tim. Panjang array = bagian inning yang sudah atau sedang dimainkan. */
  line: [number[], number[]]
  hits: [number, number]
  stats: Record<string, BatStats>
  paNo: number
  pitchNo: number
  recent: PitchType[]
  userSide: Side | null
  avatarId: string | null
  over: boolean
  winner: Side | null
  lastResult: string
  /** Khusus skenario: pitch dan posisi penjaga yang ditentukan. */
  script?: Record<number, PitchPlan>
  defense?: Array<[number, number]>
  derby?: boolean
  /** Meter Tenaga avatar. Kosong pada simpanan lama. */
  power?: PowerState
  /** Meter jurus tim lawan, hanya pada laga yang dimainkan pengguna. */
  rival?: RivalState
}

export type OutcomeKind = 'BALL' | 'STRIKE' | 'FOUL' | 'WALK' | 'STRIKEOUT' | 'PLAY'
export interface Outcome {
  id: string
  pitchNo: number
  kind: OutcomeKind
  verdict: Verdict
  plan: PitchPlan
  batterId: string
  play?: Play
  /** Bantuan yang aktif saat bola ini dinilai. */
  boost?: BoostId
}

export interface NewMatch { id: string; seed: number; level: Level; stadium: string; away: TeamSheet; home: TeamSheet; userSide?: Side | null; avatarId?: string | null }
export function createMatch(o: NewMatch): MatchState {
  for (const t of [o.away, o.home]) if (t.lineup.length !== 9 || new Set(t.lineup.map((p) => p.id)).size !== 9) throw new Error(`Lineup ${t.clubId} harus berisi sembilan pemain unik`)
  const stats: Record<string, BatStats> = {}
  for (const p of [...o.away.lineup, ...o.home.lineup]) stats[p.id] = emptyStats()
  return {
    id: o.id, seed: o.seed, level: o.level, stadium: o.stadium, teams: [o.away, o.home], next: [0, 0], inning: 1, side: 0,
    balls: 0, strikes: 0, outs: 0, bases: [null, null, null], line: [[0], []], hits: [0, 0], stats, paNo: 0, pitchNo: 0, recent: [],
    userSide: o.userSide ?? null, avatarId: o.avatarId ?? null, over: false, winner: null, lastResult: '', power: newPower(),
    ...(o.userSide != null && o.avatarId != null ? { rival: newRival() } : {}),
  }
}

export const score = (s: MatchState, side: Side): number => s.line[side].reduce((a, b) => a + b, 0)
export const batter = (s: MatchState): Player => s.teams[s.side].lineup[s.next[s.side]]!
export const isAvatarUp = (s: MatchState): boolean => !s.over && s.avatarId != null && batter(s).id === s.avatarId
/** Bantuan hanya berlaku untuk avatar dan bintang lawan. */
export const boostNow = (s: MatchState): BoostId | null => (s.over ? null : isAvatarUp(s) ? s.power?.armed ?? null : s.rival?.star.armed && batter(s).id === starOf(s)?.id ? s.rival.star.armed : null)
/** Pemukul yang dinilai mesin, termasuk bantuan yang aktif. */
export const batterNow = (s: MatchState): Player => boosted(batter(s), boostNow(s))
export const findPlayer = (s: MatchState, id: string): Player => {
  const p = s.teams[0].lineup.find((q) => q.id === id) ?? s.teams[1].lineup.find((q) => q.id === id)
  if (!p) throw new Error(`Pemain ${id} tidak ada di lineup`)
  return p
}
export function currentPlan(s: MatchState): PitchPlan {
  const fixed = s.script?.[s.pitchNo]
  if (fixed) return fixed
  const p = planPitch({ seed: s.seed, pitchNo: s.pitchNo, balls: s.balls, level: s.level, recent: s.recent })
  return isAvatarUp(s) && pitchReady(s) ? applyJurus(p, jurusOf(foeClub(s))) : p
}

/** Run yang mengakhiri laga saat tuan rumah memukul di inning akhir. */
export function walkOffNeed(s: MatchState): number | null {
  if (s.side !== 1 || s.inning < MATCH.innings) return null
  return score(s, 0) - score(s, 1) + 1
}

/** Hitung akibat satu pitch tanpa mengubah state. `swing` relatif terhadap release. */
export function resolvePitch(s: MatchState, swing: number | null): Outcome {
  const plan = currentPlan(s), b = batterNow(s), boost = boostNow(s)
  const verdict = judge({ releaseAt: 0, flightMs: plan.flightMs, swingAt: swing, inZone: inZone(plan), contact: b.contact, perk: b.perk })
  const base = { id: `${s.id}:${s.pitchNo}`, pitchNo: s.pitchNo, verdict, plan, batterId: b.id, ...(boost ? { boost } : {}) }
  switch (verdict.grade) {
    case 'BALL': return { ...base, kind: s.balls >= 3 ? 'WALK' : 'BALL' }
    case 'CALLED_STRIKE':
    case 'MISS': return { ...base, kind: s.strikes >= 2 ? 'STRIKEOUT' : 'STRIKE' }
    case 'FOUL': return { ...base, kind: 'FOUL' }
    default: {
      const play = resolvePlay(
        { batter: b, bases: s.bases, speedOf: (id) => findPlayer(s, id).speed, outs: s.outs, walkOff: walkOffNeed(s), defense: s.defense, derby: s.derby || (boost != null && POWER.effects[boost].loft) },
        { grade: boost && POWER.effects[boost].solid ? 'PERFECT' : verdict.grade, delta: verdict.delta!, pitchX: plan.x }, mix(s.seed, 'play', s.pitchNo),
      )
      return { ...base, kind: 'PLAY', play }
    }
  }
}

function addRuns(s: MatchState, ids: string[], batterId: string): void {
  if (!ids.length) return
  const line = s.line[s.side]
  line[line.length - 1]! += ids.length
  s.stats[batterId]!.rbi += ids.length
  for (const id of ids) s.stats[id]!.r++
}

export const PLAY_LABEL: Record<string, string> = {
  SINGLE: 'Single', DOUBLE: 'Double', TRIPLE: 'Triple', HOME_RUN: 'Home Run', FLY_OUT: 'Fly Out', LINE_OUT: 'Line Out', GROUND_OUT: 'Ground Out',
  WALK: 'Walk', STRIKEOUT: 'Strikeout',
}

/** Terapkan hasil tepat sekali. Outcome yang sudah diterapkan atau usang diabaikan (mengembalikan false). */
export function commitOutcome(s: MatchState, o: Outcome): boolean {
  if (s.over || o.pitchNo !== s.pitchNo || o.id !== `${s.id}:${s.pitchNo}`) return false
  s.pitchNo++
  s.recent = [...s.recent, o.plan.type].slice(-3)
  if (o.batterId === s.avatarId) { s.power = chargeUp(powerOf(s), o, findPlayer(s, o.batterId).perk?.charge); chargeRival(s, o) }
  else { const r = rivalOf(s); if (r && o.batterId === starOf(s)!.id) r.star = armStar(chargeUp(r.star, o), foeClub(s)) }
  const st = s.stats[o.batterId]!
  switch (o.kind) {
    case 'BALL': s.balls++; return true
    case 'STRIKE': s.strikes++; return true
    case 'FOUL': if (s.strikes < 2) s.strikes++; return true
    case 'STRIKEOUT': st.pa++; st.ab++; st.k++; s.outs++; break
    case 'WALK': {
      st.pa++; st.bb++
      const [a, b, c] = s.bases
      const runs: string[] = []
      if (a && b && c) runs.push(c)
      s.bases = [o.batterId, a ? a : b, a && b ? b : c]
      addRuns(s, runs, o.batterId)
      break
    }
    case 'PLAY': {
      const p = o.play!
      st.pa++; st.ab++
      if (p.outs === 0) {
        st.h++; s.hits[s.side]++
        if (p.kind === 'DOUBLE') st.d2++
        if (p.kind === 'TRIPLE') st.d3++
        if (p.kind === 'HOME_RUN') st.hr++
      }
      s.bases = [...p.bases]
      s.outs += p.outs
      addRuns(s, p.runs, o.batterId)
    }
  }
  s.lastResult = PLAY_LABEL[o.play?.kind ?? o.kind]!
  endPA(s)
  return true
}

function endPA(s: MatchState): void {
  s.balls = 0; s.strikes = 0; s.paNo++
  s.next[s.side] = (s.next[s.side] + 1) % 9
  if (s.side === 1 && s.inning >= MATCH.innings && score(s, 1) > score(s, 0)) return finish(s)
  if (s.outs < 3) return
  s.outs = 0; s.bases = [null, null, null]
  if (s.side === 0) {
    if (s.inning >= MATCH.innings && score(s, 1) > score(s, 0)) return finish(s)
    s.side = 1; s.line[1].push(0)
  } else {
    if (s.inning >= MATCH.innings && score(s, 0) !== score(s, 1)) return finish(s)
    if (s.inning >= MATCH.maxInnings) throw new Error('Laga melewati batas inning, kemungkinan ada bug aturan')
    s.inning++; s.side = 0; s.line[0].push(0)
  }
}
function finish(s: MatchState): void { s.over = true; s.winner = score(s, 0) > score(s, 1) ? 0 : 1; s.balls = 0; s.strikes = 0 }

export interface PaSummary { batterId: string; side: Side; inning: number; label: string; runs: number; bases: MatchState['bases']; outs: number; jurus?: BoostId }
/** Satu plate appearance CPU. Jangan panggil saat giliran avatar. */
export function simPlateAppearance(s: MatchState): PaSummary {
  const id = batter(s).id, side = s.side, inning = s.inning, pa = s.paNo, before = score(s, side)
  let jurus: BoostId | undefined
  for (let i = 0; s.paNo === pa && !s.over; i++) {
    if (i > MATCH.maxPitchesPerPA) throw new Error('Giliran pukul tidak selesai')
    const o = resolvePitch(s, cpuSwing(currentPlan(s), batterNow(s), s.seed, s.pitchNo))
    if (o.boost && spendsBoost(o)) jurus = o.boost
    commitOutcome(s, o)
  }
  return { batterId: id, side, inning, label: s.lastResult, runs: score(s, side) - before, bases: [...s.bases], outs: s.outs, ...(jurus ? { jurus } : {}) }
}
export function simToAvatar(s: MatchState): PaSummary[] {
  const out: PaSummary[] = []
  while (!s.over && !isAvatarUp(s)) { out.push(simPlateAppearance(s)); if (out.length > 2000) throw new Error('Simulasi macet') }
  return out
}
export function simMatch(s: MatchState): MatchState {
  for (let i = 0; !s.over; i++) { if (i > 2000) throw new Error('Simulasi macet'); simPlateAppearance(s) }
  return s
}
