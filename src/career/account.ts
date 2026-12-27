import { ACCOUNT } from '../data/balance'
/** Level akun, energi, dan bonus harian. Semua lokal; koin tidak pernah dibeli dengan uang nyata. */
export interface Level { level: number; into: number; need: number }
export const needFor = (level: number): number => ACCOUNT.levelBase + ACCOUNT.levelStep * level
export function levelOf(xp: number): Level { let level = 1, into = Math.max(0, xp); while (into >= needFor(level)) { into -= needFor(level); level++ } return { level, into, need: needFor(level) } }

export interface Energy { v: number; at: number }
/** Energi pada waktu `now`. Jam yang dimundurkan tidak memberi atau mengambil energi. */
export function energyNow(e: Energy, now: number, max: number = ACCOUNT.energyMax): Energy {
  if (e.v >= max || e.at > now) return { v: e.v, at: now }
  const n = Math.floor((now - e.at) / ACCOUNT.energyMs), v = Math.min(max, e.v + n)
  return { v, at: v >= max ? now : e.at + n * ACCOUNT.energyMs }
}
export const energyWait = (e: Energy, now: number, max: number = ACCOUNT.energyMax): number => (e.v >= max ? 0 : Math.max(0, e.at + ACCOUNT.energyMs - now))
export function spendEnergy(e: Energy, cost: number, now: number, max: number = ACCOUNT.energyMax): Energy | null { const c = energyNow(e, now, max); return c.v < cost ? null : { ...c, v: c.v - cost } }
export const dayKey = (d: Date): string => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
