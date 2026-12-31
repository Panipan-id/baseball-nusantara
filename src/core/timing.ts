import { TIMING } from '../data/balance'
import type { Perk, Verdict } from './types'

export function windowsFor(contact: number, perk?: Perk): { perfect: number; good: number; edge: number } {
  const c = Math.max(0, Math.min(100, contact))
  return {
    perfect: TIMING.perfectBase + Math.round(TIMING.perfectPerContact * c) + (perk?.perfect ?? 0),
    good: TIMING.goodBase + Math.round(TIMING.goodPerContact * c) + (perk?.good ?? 0),
    edge: TIMING.edgeBase + Math.round(TIMING.edgePerContact * c) + (perk?.edge ?? 0),
  }
}
export interface JudgeInput { releaseAt: number; flightMs: number; swingAt: number | null; inZone: boolean; contact?: number; perk?: Perk }
export const idealPress = (releaseAt: number, flightMs: number): number => releaseAt + flightMs - TIMING.batLeadMs
export const deadlineFor = (releaseAt: number, flightMs: number, contact = 50, perk?: Perk): number => idealPress(releaseAt, flightMs) + windowsFor(contact, perk).edge

export function judge({ releaseAt, flightMs, swingAt, inZone, contact = 50, perk }: JudgeInput): Verdict {
  const w = windowsFor(contact, perk)
  const ideal = idealPress(releaseAt, flightMs)
  if (swingAt == null || swingAt < releaseAt || swingAt > ideal + w.edge) return { grade: inZone ? 'CALLED_STRIKE' : 'BALL', delta: null }
  const delta = swingAt - ideal
  const d = Math.abs(delta)
  if (!inZone || d > w.edge) return { grade: 'MISS', delta }
  if (d <= w.perfect) return { grade: 'PERFECT', delta }
  if (d <= w.good) return { grade: 'GOOD', delta }
  return { grade: 'FOUL', delta }
}
