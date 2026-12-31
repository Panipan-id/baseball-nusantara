import { FIELD } from '../data/balance'
import type { Key } from './types'

export const runSpeed = (speed: number): number => FIELD.runBase + FIELD.runPerSpeed * speed
export const throwTime = (dist: number): number => FIELD.throwDelay + dist / FIELD.throwSpeed
const h = FIELD.baseM / Math.SQRT2
/** Koordinat meter, home di (0,0), y ke tengah lapangan. Indeks 4 = home. */
export const BASE_POS: ReadonlyArray<{ x: number; y: number }> = [{ x: 0, y: 0 }, { x: h, y: h }, { x: 0, y: 2 * h }, { x: -h, y: h }, { x: 0, y: 0 }]
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y)

export interface Candidate { id: string; from: number; speed: number; /** Detik yang dihemat pemukul saat meninggalkan home. */ jump?: number }
export interface Advance extends Candidate { to: number }
export const arrival = (c: Candidate, base: number): number => ((base - c.from) * FIELD.baseM) / runSpeed(c.speed) - (c.jump ?? 0)

/** Pelari terdepan dahulu. `throwArrive(base)` = waktu bola tiba. Mengembalikan base akhir tiap pelari. */
export function decideAdvances(cands: Candidate[], throwArrive: (base: number) => number, batterReaches: boolean): Advance[] {
  const sorted = [...cands].sort((a, b) => b.from - a.from)
  const occupied = new Set(sorted.map((c) => c.from))
  let limit = 5
  return sorted.map((c) => {
    // Terpaksa maju hanya bila semua base di belakangnya terisi berantai sampai pemukul.
    let forced = occupied.has(0)
    for (let b = 1; b < c.from; b++) if (!occupied.has(b)) forced = false
    let to = c.from + (forced || (c.from === 0 && batterReaches) ? 1 : 0)
    if (c.from === 0 && !batterReaches) to = 1
    const canExtend = c.from > 0 || batterReaches
    while (canExtend && to < 4 && (to + 1 < limit || (to + 1 === 4)) && arrival(c, to + 1) + FIELD.extraMargin <= throwArrive(to + 1)) to++
    limit = to >= 4 ? 5 : to
    return { ...c, to }
  })
}

export function runnerKeys(c: Candidate, to: number, back: boolean): Key[] {
  const start = BASE_POS[c.from]!
  if (back || to === c.from) {
    // Ambil langkah kecil lalu kembali menyentuh base.
    if (c.from === 0) return [{ t: 0, ...start }]
    const n = BASE_POS[c.from + 1]!, k = 0.16
    return [{ t: 0, ...start }, { t: 0.7, x: start.x + (n.x - start.x) * k, y: start.y + (n.y - start.y) * k }, { t: 1.5, ...start }]
  }
  const keys: Key[] = [{ t: 0, ...start }]
  for (let b = c.from + 1; b <= to; b++) keys.push({ t: arrival(c, b), ...BASE_POS[b]! })
  return keys
}
