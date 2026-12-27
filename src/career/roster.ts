import { CAREER, LEVEL_RATING, type Level } from '../data/balance'
import { CLEAN_LOOKS, makePlayer, type HeroId } from '../data/players'
import { mix, pick, range, stream } from '../core/rng'
import type { Hand, Player } from '../core/types'

export const AVATAR_ID = 'avatar'
export interface Profile { name: string; hand: Hand; hero: HeroId; color: string; clubId: string }
export type Attr = 'contact' | 'power' | 'speed'
export type Slot = 'bat' | 'helmet' | 'goggles' | 'gloves' | 'belt' | 'shoes'
export interface Gear { id: string; slot: Slot; name: string; attr: Attr; bonus: number; cost: number }
export const GEAR: Gear[] = [
  { id: 'bat-garuda', slot: 'bat', name: 'Bat Garuda', attr: 'power', bonus: 2, cost: 180 },
  { id: 'bat-batik', slot: 'bat', name: 'Bat Batik', attr: 'contact', bonus: 2, cost: 180 },
  { id: 'bat-maung', slot: 'bat', name: 'Bat Maung', attr: 'power', bonus: 4, cost: 380 },
  { id: 'bat-komodo', slot: 'bat', name: 'Bat Komodo', attr: 'contact', bonus: 4, cost: 380 },
  { id: 'bat-megamendung', slot: 'bat', name: 'Bat Megamendung', attr: 'contact', bonus: 6, cost: 620 },
  { id: 'bat-bromo', slot: 'bat', name: 'Bat Bromo', attr: 'power', bonus: 7, cost: 720 },
  { id: 'gloves-1', slot: 'gloves', name: 'Sarung Senja', attr: 'contact', bonus: 2, cost: 160 },
  { id: 'gloves-2', slot: 'gloves', name: 'Sarung Dermaga', attr: 'contact', bonus: 5, cost: 460 },
  { id: 'helmet-1', slot: 'helmet', name: 'Helm Nusantara', attr: 'power', bonus: 2, cost: 170 },
  { id: 'helmet-2', slot: 'helmet', name: 'Helm Baja', attr: 'power', bonus: 5, cost: 480 },
  { id: 'goggles-1', slot: 'goggles', name: 'Kacamata Pantai', attr: 'contact', bonus: 2, cost: 160 },
  { id: 'goggles-2', slot: 'goggles', name: 'Kacamata Elang', attr: 'contact', bonus: 5, cost: 480 },
  { id: 'belt-1', slot: 'belt', name: 'Sabuk Rotan', attr: 'speed', bonus: 2, cost: 140 },
  { id: 'belt-2', slot: 'belt', name: 'Sabuk Juara', attr: 'speed', bonus: 5, cost: 440 },
  { id: 'shoes-1', slot: 'shoes', name: 'Sepatu Ombak', attr: 'speed', bonus: 3, cost: 150 },
  { id: 'shoes-2', slot: 'shoes', name: 'Sepatu Angin Timur', attr: 'speed', bonus: 7, cost: 420 },
]
export type Attrs = Record<Attr, number>
export type Equipped = Partial<Record<Slot, string>>

/** Bonus gear selalu dihitung dari atribut dasar, tidak pernah ditulis kembali ke dasar. */
export function effective(base: Attrs, equipped: Equipped): Attrs {
  const out = { ...base }
  for (const id of Object.values(equipped)) { const g = GEAR.find((x) => x.id === id); if (g) out[g.attr] = Math.min(CAREER.attrMax, out[g.attr] + g.bonus) }
  return out
}
export const avatarPlayer = (p: Profile, base: Attrs, equipped: Equipped = {}): Player => ({ id: AVATAR_ID, name: p.name, hand: p.hand, look: -1, ...effective(base, equipped) })
export const startAttrs = (): Attrs => ({ contact: CAREER.attrStart, power: CAREER.attrStart, speed: CAREER.attrStart })

export interface Card { player: Player; cost: number; tier: 'daerah' | 'provinsi' | 'nasional' | 'utama' }
/** Geser atribut sampai nilai keseluruhan tepat di target. */
export function fitRating(p: Player, target: number): Player {
  let q = p
  for (let i = 0; i < 6; i++) { const d = Math.round(target - (q.contact * 2 + q.power * 2 + q.speed) / 5), f = (v: number): number => Math.max(20, Math.min(95, v + d)); if (!d) break; q = { ...q, contact: f(q.contact), power: f(q.power), speed: f(q.speed) } }
  return q
}
export function market(seed: number, season: number, level: Level): Card[] {
  const r = stream(seed, 'market', season, level)
  // Nilai keseluruhan dipatok per tingkat supaya kartu lebih mahal selalu lebih kuat.
  return ([['daerah', 3, 120], ['daerah', 5, 140], ['provinsi', 9, 220], ['provinsi', 11, 250], ['nasional', 17, 420], ['nasional', 20, 480], ['utama', 24, 640], ['utama', 27, 760]] as const).map(([tier, up, cost], i) => ({
    tier, cost, player: fitRating(makePlayer(`rekrut-${season}-${i}`, mix(seed, season), LEVEL_RATING[level] + up + range(r, -1, 1), pick(r, CLEAN_LOOKS)), LEVEL_RATING[level] + up),
  }))
}
export function validLineup(squad: Player[], lineup: string[]): boolean {
  return lineup.length === 9 && new Set(lineup).size === 9 && lineup.includes(AVATAR_ID) && lineup.every((id) => squad.some((p) => p.id === id))
}
export function swapLineup(squad: Player[], lineup: string[], a: string, b: string): string[] {
  const next = lineup.map((id) => (id === a ? b : id === b ? a : id))
  return validLineup(squad, next) ? next : lineup
}
