import { CLUBS } from '../data/clubs'
import { mix } from '../core/rng'
import type { Side } from '../core/match'

export interface Fixture { id: string; round: number; stage: 'reguler' | 'semifinal' | 'final'; home: string; away: string; score: [number, number] | null }
export interface Row { club: string; w: number; l: number; rs: number; ra: number }

/** Dua putaran penuh metode lingkaran: 14 ronde x 4 laga. Putaran kedua membalik kandang. */
export function buildSchedule(season: number): Fixture[] {
  const ids = CLUBS.map((c) => c.id), n = ids.length, out: Fixture[] = []
  const ring = ids.slice(1)
  for (let r = 0; r < n - 1; r++) {
    const order = [ids[0]!, ...ring]
    for (let i = 0; i < n / 2; i++) {
      const a = order[i]!, b = order[n - 1 - i]!, flip = (r + i) % 2 === 1
      const [home, away] = flip ? [b, a] : [a, b]
      out.push({ id: `s${season}-r${r}-${i}`, round: r, stage: 'reguler', home, away, score: null })
      out.push({ id: `s${season}-r${r + n - 1}-${i}`, round: r + n - 1, stage: 'reguler', home: away, away: home, score: null })
    }
    ring.unshift(ring.pop()!)
  }
  return out.sort((x, y) => x.round - y.round)
}
export function standings(fixtures: Fixture[]): Row[] {
  const rows = new Map<string, Row>(CLUBS.map((c) => [c.id, { club: c.id, w: 0, l: 0, rs: 0, ra: 0 }]))
  for (const f of fixtures) if (f.score && f.stage === 'reguler') {
    const [a, h] = f.score, A = rows.get(f.away)!, H = rows.get(f.home)!
    A.rs += a; A.ra += h; H.rs += h; H.ra += a
    if (a > h) { A.w++; H.l++ } else { H.w++; A.l++ }
  }
  return [...rows.values()].sort((x, y) => y.w - x.w || y.rs - y.ra - (x.rs - x.ra) || y.rs - x.rs || x.club.localeCompare(y.club))
}
/** Hasil laga reguler terakhir sebuah klub, dari yang lama ke yang terbaru. */
export const recentForm = (fixtures: Fixture[], club: string, n = 5): boolean[] => fixtures.filter((f) => f.stage === 'reguler' && f.score && (f.home === club || f.away === club)).sort((a, b) => a.round - b.round).slice(-n).map((f) => winnerOf(f) === club)
export const winnerOf = (f: Fixture): string => { if (!f.score) throw new Error('Laga belum dimainkan'); return f.score[0] > f.score[1] ? f.away : f.home }
export const fixtureSeed = (careerSeed: number, f: Fixture): number => mix(careerSeed, f.id)
export const sideOf = (f: Fixture, club: string): Side | null => (f.away === club ? 0 : f.home === club ? 1 : null)
/** Skor dari sudut pandang klub sendiri, misalnya "5–1". */
export const myScore = (f: Fixture, me: string): string => (f.score ? (f.home === me ? `${f.score[1]}–${f.score[0]}` : `${f.score[0]}–${f.score[1]}`) : '')
