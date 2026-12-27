import { CUP, MATCH } from '../data/balance'
import { ALL_STARS, CITIES, clubById } from '../data/clubs'
import { CLEAN_LOOKS, FIRST, makeSquad, overall } from '../data/players'
import { createMatch, score, simMatch, type MatchState, type TeamSheet } from '../core/match'
import { mix, shuffle, stream } from '../core/rng'
import type { Player } from '../core/types'
import { AVATAR_ID } from './roster'

/** Piala Nusantara: 16 kota, sistem gugur empat babak. */
export interface Tie { id: string; round: number; home: string; away: string; score: [number, number] | null }
export interface Cup { seed: number; me: string; ties: Tie[]; out: boolean; champion: string | null }
export const ROUND_NAME = ['Babak 16 besar', 'Perempat final', 'Semifinal', 'Final'] as const

const pair = (round: number, clubs: string[]): Tie[] => Array.from({ length: clubs.length / 2 }, (_, i) => ({ id: `r${round}-${i}`, round, home: clubs[i * 2]!, away: clubs[i * 2 + 1]!, score: null }))
export function newCup(me: string, seed: number): Cup {
  const r = stream(seed, 'undian'), others = shuffle(r, CITIES.filter((c) => c.id !== me)).slice(0, CUP.size - 1).map((c) => c.id)
  return { seed, me, ties: pair(0, shuffle(r, [me, ...others])), out: false, champion: null }
}
export const tieWinner = (t: Tie): string => { if (!t.score) throw new Error('Laga belum dimainkan'); return t.score[0] > t.score[1] ? t.away : t.home }
export const nextTie = (c: Cup): Tie | null => (c.out ? null : c.ties.find((t) => !t.score && (t.home === c.me || t.away === c.me)) ?? null)

/** Delapan rekan ditambah avatar di urutan ketiga. */
export function withAvatar(mates: Player[], avatar: Player): Player[] { const l = mates.slice(0, 8); l.splice(MATCH.avatarSlot, 0, avatar); return l }

/** `avatar` null dipakai untuk laga antarkota lain. */
export function cupMatch(c: Cup, t: Tie, avatar: Player | null): MatchState {
  const level = CUP.levels[t.round]!, mine = avatar && (t.home === c.me || t.away === c.me)
  const sheet = (club: string): TeamSheet => { const squad = makeSquad(club, c.seed, level); return { clubId: club, lineup: mine && club === c.me ? withAvatar(squad, avatar) : squad.slice(0, 9) } }
  return createMatch({
    id: `piala-${c.seed}-${t.id}`, seed: mix(c.seed, t.id), level, stadium: t.round === 3 ? 'nasional-malam' : clubById(t.home).stadium,
    away: sheet(t.away), home: sheet(t.home), userSide: mine ? (t.home === c.me ? 1 : 0) : null, avatarId: mine ? AVATAR_ID : null,
  })
}
/** Catat laga pengguna lalu mainkan laga lain. Laga yang sama hanya tercatat sekali. */
export function completeCup(c: Cup, m: MatchState): Cup {
  const t = nextTie(c)
  if (!m.over || !t || m.id !== `piala-${c.seed}-${t.id}`) return c
  let ties = c.ties.map((x) => (x.id === t.id ? { ...x, score: [score(m, 0), score(m, 1)] as [number, number] } : x))
  const out = tieWinner(ties.find((x) => x.id === t.id)!) !== c.me
  // Jika pengguna tersingkir, sisa bagan dimainkan sampai ada juara.
  for (let round = t.round; round < 4; round++) {
    ties = ties.map((x) => { if (x.score || x.round !== round) return x; const s = simMatch(cupMatch(c, x, null)); return { ...x, score: [score(s, 0), score(s, 1)] } })
    const won = ties.filter((x) => x.round === round).map(tieWinner)
    if (round === 3) return { ...c, ties, out, champion: won[0]! }
    ties = [...ties, ...pair(round + 1, won)]
    if (!out) break
  }
  return { ...c, ties, out }
}
export function isCup(v: unknown): v is Cup {
  const c = v as Cup, known = (id: string): boolean => CITIES.some((k) => k.id === id)
  return !!c && typeof c.seed === 'number' && known(c.me) && Array.isArray(c.ties) && c.ties.length >= 8 && c.ties.every((t) => known(t.home) && known(t.away))
}

export type Region = keyof typeof ALL_STARS
export const regionOf = (clubId: string): Region => (ALL_STARS.timur.from.includes(clubId) ? 'timur' : 'barat')
/** Pemain terbaik dari empat klub tiap wilayah. Avatar mengisi satu tempat di regunya. */
export function allStarMatch(seed: number, clubId: string, avatar: Player): MatchState {
  const mine = regionOf(clubId), best = (g: Region): Player[] => {
    const groups = ALL_STARS[g].from.map((id) => makeSquad(id, seed, 'nasional').sort((a, b) => overall(b) - overall(a)))
    // Dua terbaik dari tiap klub, lalu satu tambahan dengan nilai tertinggi.
    return [...groups.flatMap((s) => s.slice(0, 2)), ...groups.map((s) => s[2]!).sort((a, b) => overall(b) - overall(a)).slice(0, 1)]
  }
  // Pemain berasal dari delapan skuad terpisah, jadi nama depan dan wajah yang kembar diganti. Atributnya tetap.
  const looks = new Set<number>(), names = new Set([avatar.name.split(' ')[0]!])
  const unique = (p: Player): Player => {
    const [first, ...rest] = p.name.split(' '), look = looks.has(p.look) ? CLEAN_LOOKS.find((l) => !looks.has(l)) ?? p.look : p.look, name = names.has(first!) ? FIRST.find((n) => !names.has(n)) ?? first! : first!
    looks.add(look); names.add(name); return { ...p, look, name: [name, ...rest].join(' ') }
  }
  const nine: Record<Region, Player[]> = { barat: best('barat').map(unique), timur: best('timur').map(unique) }
  const sheet = (g: Region): TeamSheet => ({ clubId: ALL_STARS[g].club.id, lineup: g === mine ? withAvatar(nine[g], avatar) : nine[g] })
  return createMatch({ id: `allstar-${seed}`, seed, level: 'nasional', stadium: 'nasional-malam', away: sheet(mine === 'barat' ? 'timur' : 'barat'), home: sheet(mine), userSide: 1, avatarId: AVATAR_ID })
}
