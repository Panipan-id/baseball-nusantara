import type { MatchState } from '../core/match'
import { score } from '../core/match'

const gap = (s: MatchState): number => Math.abs(score(s, 0) - score(s, 1))
/** Musik menegang pada inning ke-9 dan seterusnya selama selisihnya paling banyak dua. */
export const isTense = (s: MatchState): boolean => s.inning >= 9 && gap(s) <= 2 && !s.over
/** Ramainya penonton 0..1: naik di inning akhir, saat skor ketat, ada pelari, atau hitungannya penuh. */
export function crowdLevel(s: MatchState): number {
  const run = s.bases[1] || s.bases[2] ? 0.14 : s.bases[0] ? 0.06 : 0, count = s.strikes === 2 || s.balls === 3 ? 0.08 : 0
  return Math.min(1, 0.5 + Math.min(1, s.inning / 9) * 0.14 + (gap(s) <= 1 ? 0.12 : gap(s) <= 3 ? 0.05 : 0) + run + count)
}
