import { DECK, LEVEL_RATING, type Level } from './balance'
import { pick, range, shuffle, stream } from '../core/rng'
import type { Hand, Player } from '../core/types'

export const FIRST = ['Bagas', 'Damar', 'Rizky', 'Yoga', 'Fajar', 'Galih', 'Ilham', 'Jaka', 'Kevin', 'Lukman', 'Made', 'Nanda', 'Okta', 'Putu', 'Raka', 'Satria', 'Teguh', 'Umar', 'Wahyu', 'Yusuf', 'Arga', 'Bima', 'Cakra', 'Dion', 'Eko', 'Gilang', 'Hendra', 'Indra', 'Bayu', 'Surya', 'Tio', 'Rangga']
const LAST = ['Pratama', 'Saputra', 'Wijaya', 'Siregar', 'Lubis', 'Hidayat', 'Kusuma', 'Santoso', 'Nugroho', 'Wenda', 'Tanjung', 'Ramadhan', 'Setiawan', 'Mahendra', 'Rumbiak', 'Ginting', 'Basri', 'Purnama', 'Firdaus', 'Laksana']

/** Avatar: sprite pahlawan dari art-source/2.webp. */
export const HEROES = [
  { id: 'timnas', name: 'Timnas' }, { id: 'garuda', name: 'Garuda' }, { id: 'maung', name: 'Maung' }, { id: 'batik', name: 'Blangkon' },
  { id: 'barong', name: 'Barong' }, { id: 'komodo', name: 'Komodo' }, { id: 'betawi', name: 'Betawi' }, { id: 'gatotkaca', name: 'Gatotkaca' },
  { id: 'pocong', name: 'Pocong' }, { id: 'dayak', name: 'Dayak' }, { id: 'papua', name: 'Cenderawasih' }, { id: 'silat', name: 'Pendekar' },
] as const
export type HeroId = (typeof HEROES)[number]['id']

/** Warna kulit tiap sprite roster agar tangan pada karakter bersendi cocok dengan wajahnya. */
export const LOOK_SKIN = ['#6b4632', '#5b3826', '#e0a878', '#a8623c', '#eab68c', '#b98a68', '#6d4630', '#f0d8d0', '#a8683e', '#e8a884', '#5d3a28', '#f3c7a4', '#e8b088', '#e6b48c', '#7d5034', '#dfa57a', '#e2a67c', '#9a6440', '#a56c48', '#eec09c', '#d9a074', '#f0c8a4', '#9a6242', '#f0c49c', '#d89066', '#eebc90', '#ecc096', '#6e452e', '#e8b68e', '#9c6444', '#f0c8a8', '#6a4430']
/** Kepala tanpa bat di belakangnya, aman dipakai pada karakter bersendi. */
export const CLEAN_LOOKS = [0, 1, 2, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 23, 25, 26, 28, 29, 30]

export function makePlayer(id: string, seed: number, rating: number, look: number, name?: string): Player {
  const r = stream(seed, 'player', id)
  const a = (): number => Math.round(Math.max(20, Math.min(95, rating + range(r, -14, 14))))
  return { id, name: name ?? `${pick(r, FIRST)} ${pick(r, LAST)}`, hand: (r() < 0.28 ? 'L' : 'R') as Hand, contact: a(), power: a(), speed: a(), look }
}

export function makeSquad(clubId: string, seed: number, level: Level, size = 12): Player[] {
  const r = stream(seed, 'squad', clubId, level)
  const looks = shuffle(r, CLEAN_LOOKS), names = shuffle(r, FIRST)
  return Array.from({ length: size }, (_, i) => makePlayer(`${clubId}-${i}`, seed, LEVEL_RATING[level] - (i >= 9 ? 4 : 0), looks[i % looks.length]!, `${names[i]} ${pick(r, LAST)}`))
}
export const overall = (p: Pick<Player, 'contact' | 'power' | 'speed'>): number => Math.round((p.contact * 2 + p.power * 2 + p.speed) / 5)

/** `look` mulai dari angka ini menunjuk kostum pahlawan, bukan sprite roster. */
export const HERO_LOOK = 100
export const heroOf = (look: number): HeroId | null => HEROES[look - HERO_LOOK]?.id ?? null
export const faceArt = (look: number): string => { const h = heroOf(look); return h ? `heroes/${h}` : `roster/p${String(Math.max(0, look)).padStart(2, '0')}` }
export const starRating = (ovr: number): number => Math.max(1, Math.min(16, Math.round((ovr - DECK.ratingBase) / DECK.ratingPerStar)))
export type Rank = 'C' | 'B' | 'A' | 'S'
export const rankOf = (p: Pick<Player, 'contact' | 'power' | 'speed'>): Rank => (['C', 'B', 'A', 'S'] as const)[Math.floor((starRating(overall(p)) - 1) / 4)]!
