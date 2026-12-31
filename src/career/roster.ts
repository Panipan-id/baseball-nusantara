import { CAREER, LEVEL_RATING, type Level } from '../data/balance'
import { CLEAN_LOOKS, makePlayer, type HeroId } from '../data/players'
import { GEAR, OLD_GEAR, PERK_CAP, type Attr, type Gear, type Slot } from '../data/gear'
import { mix, pick, range, stream } from '../core/rng'
import type { Hand, Perk, Player } from '../core/types'

export const AVATAR_ID = 'avatar'
export interface Profile { name: string; hand: Hand; hero: HeroId; color: string; clubId: string }
export { GEAR, type Attr, type Gear, type Slot }
export type Attrs = Record<Attr, number>
export type Equipped = Partial<Record<Slot, string>>

/** Bonus gear selalu dihitung dari atribut dasar, tidak pernah ditulis kembali ke dasar. */
export function effective(base: Attrs, equipped: Equipped): Attrs {
  const out = { ...base }
  for (const id of Object.values(equipped)) { const g = GEAR.find((x) => x.id === id); if (g) out[g.attr] = Math.min(CAREER.attrMax, out[g.attr] + g.bonus) }
  return out
}
/** Kemampuan semua barang yang dipakai dijumlahkan, lalu dibatasi. */
export function perksOf(equipped: Equipped): Perk | undefined {
  const out: Perk = {}
  for (const id of Object.values(equipped)) for (const [k, v] of Object.entries(GEAR.find((x) => x.id === id)?.perk ?? {}) as Array<[keyof Perk, number]>) out[k] = Math.min(PERK_CAP[k], Math.round(((out[k] ?? 0) + v) * 100) / 100)
  return Object.keys(out).length ? out : undefined
}
/** Gambar tiap bagian: barang yang dipakai, atau bawaan kostumnya. */
export function artOf(e: Equipped | undefined, hero: HeroId): { helm: HeroId; gloves: HeroId; shoes: HeroId; bat: string } {
  const f = (s: Slot): string => GEAR.find((g) => g.id === e?.[s])?.art ?? hero
  return { helm: f('helmet') as HeroId, gloves: f('gloves') as HeroId, shoes: f('shoes') as HeroId, bat: f('bat') }
}
/** Ganti id gear lama dan buang yang tidak dikenal, supaya simpanan lama tetap terbuka. */
export function renewGear<T extends { owned: string[]; equipped: Equipped }>(c: T): T {
  const id = (x: string): string => OLD_GEAR[x] ?? x, known = (x: string): boolean => GEAR.some((g) => g.id === x)
  return { ...c, owned: [...new Set(c.owned.map(id))].filter(known), equipped: Object.fromEntries(Object.entries(c.equipped).map(([s, x]) => [s, id(x)]).filter(([, x]) => known(x!))) as Equipped }
}
export const avatarPlayer = (p: Profile, base: Attrs, equipped: Equipped = {}): Player => ({ id: AVATAR_ID, name: p.name, hand: p.hand, look: -1, ...effective(base, equipped), ...(perksOf(equipped) ? { perk: perksOf(equipped)! } : {}) })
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
