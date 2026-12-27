import { OPENING_SEED, TIMING } from '../data/balance'
import { makeSquad } from '../data/players'
import { createMatch, type MatchState } from './match'
import type { Hand, PitchPlan, Player } from './types'

/** Adegan pembuka: bawah ke-9, 3–4, B/S/O 1/2/2, pelari di base kedua. */
export function openingScene(avatar: Player, seed = OPENING_SEED): MatchState {
  const home = makeSquad('jkt', 9009, 'pesisir').slice(0, 9), away = makeSquad('sby', 9009, 'pesisir').slice(0, 9)
  home[2] = { ...avatar, id: 'avatar', hand: 'R' as Hand, contact: 50, power: 50, speed: 50 }
  const s = createMatch({ id: `adegan-${seed}`, seed, level: 'antarkota', stadium: 'pelabuhan', away: { clubId: 'sby', lineup: away }, home: { clubId: 'jkt', lineup: home }, userSide: 1, avatarId: 'avatar' })
  s.inning = 9; s.side = 1; s.balls = 1; s.strikes = 2; s.outs = 2
  s.line = [[0, 1, 0, 0, 2, 0, 0, 1, 0], [1, 0, 0, 0, 0, 2, 0, 0, 0]]
  s.hits = [8, 6]
  s.next = [4, 2]
  home[1] = { ...home[1]!, speed: 60 }
  s.bases = [null, home[1]!.id, null]
  s.paNo = 66
  const first: PitchPlan = { type: 'slider', x: 1.42, y: 0.3, flightMs: 735, windupMs: 800, bend: 1, seed: 11 }
  const second: PitchPlan = { type: 'changeup', x: 0.95, y: 0, flightMs: 860, windupMs: 800, bend: 1, seed: 12 }
  s.script = { 0: first, 1: second }
  // Center fielder bergeser ke −6°, right fielder ke +36° sehingga celahnya terbuka.
  s.defense = [[0, 17.5], [180, 1.6], [35, 34], [14, 43], [-35, 34], [-14, 43], [-27, 84], [-6, 92], [36, 89]]
  return s
}
export const idealSwing = (p: PitchPlan): number => p.flightMs - TIMING.batLeadMs
