import { DERBY, FIELD } from '../data/balance'
import { planPitch } from './pitch'
import type { PitchPlan, Play } from './types'

export type DerbyMark = 'hr' | 'hit' | 'miss'
export const homeRuns = (m: DerbyMark[]): number => m.filter((x) => x === 'hr').length
export const derbyStars = (hr: number): number => DERBY.stars.filter((n) => hr >= n).length
/** Lemparan derbi selalu masuk zona; jenis dan waktunya tetap dari generator biasa. */
export function derbyPlan(seed: number, n: number): PitchPlan {
  const p = planPitch({ seed, pitchNo: n, balls: 0, level: 'pesisir', recent: [] }), f = (v: number): number => Math.max(-DERBY.spread, Math.min(DERBY.spread, v))
  return { ...p, x: f(p.x), y: f(p.y) }
}
/** Jarak bola bila tidak terhalang pagar atau tribun, dalam meter. */
export function carry(p: Play): number {
  const a = (p.launch.loft * Math.PI) / 180, vy = p.launch.speed * Math.sin(a), g = FIELD.gravity
  return p.launch.speed * Math.cos(a) * ((vy + Math.sqrt(vy * vy + 2 * g * FIELD.contactHeight)) / g)
}
