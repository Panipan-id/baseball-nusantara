import { DECK } from '../data/balance'
import { CLEAN_LOOKS, HERO_LOOK, HEROES, makePlayer, overall, starRating } from '../data/players'
import { mix, pick, stream } from '../core/rng'
import type { Player } from '../core/types'
import type { Career } from './career'
import { fitRating } from './roster'

export type PackId = (typeof DECK.packs)[number]['id']
export const packById = (id: string) => DECK.packs.find((p) => p.id === id)
/** Isi kartu ditentukan seed karier dan nomor bungkus, jadi memuat ulang tidak mengocok lagi. */
export function rollCard(seed: number, no: number, id: PackId): Player {
  const p = packById(id)!, r = stream(seed, 'deck', no, id)
  let roll = r(), band: (typeof p.rates)[number] = p.rates[0]!
  for (const b of p.rates) { band = b; roll -= b[2]; if (roll < 0) break }
  const star = band[0] + Math.floor(r() * (band[1] - band[0] + 1)), target = Math.round(DECK.ratingBase + DECK.ratingPerStar * star)
  const look = p.hero ? HERO_LOOK + Math.floor(r() * HEROES.length) : pick(r, CLEAN_LOOKS)
  return fitRating(makePlayer(`deck-${no}`, mix(seed, 'kartu', no), target, look), target)
}
export function openPacks(c: Career, id: string, n: number): { career: Career; cards: Player[] } | null {
  const p = packById(id), no = c.packs ?? 0
  if (!p || c.coins < p.cost * n || c.squad.length + n > DECK.maxSquad) return null
  const cards = Array.from({ length: n }, (_, i) => rollCard(c.seed, no + i, p.id))
  return { cards, career: { ...c, coins: c.coins - p.cost * n, packs: no + n, squad: [...c.squad, ...cards] } }
}
export const releaseValue = (p: Player): number => starRating(overall(p)) * DECK.releasePerStar
export function releasePlayer(c: Career, id: string): Career {
  const p = c.squad.find((x) => x.id === id)
  if (!p || c.lineup.includes(id) || c.squad.length <= DECK.minSquad) return c
  return { ...c, coins: c.coins + releaseValue(p), squad: c.squad.filter((x) => x.id !== id) }
}
