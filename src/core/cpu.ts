import { CPU } from '../data/balance'
import { inZone } from './pitch'
import { gauss, stream } from './rng'
import { idealPress } from './timing'
import type { PitchPlan, Player } from './types'

/** Keputusan ayun CPU, relatif terhadap release (0 ms). */
export function cpuSwing(plan: PitchPlan, p: Player, seed: number, pitchNo: number): number | null {
  const r = stream(seed, 'cpu', pitchNo)
  const roll = r()
  if (roll >= (inZone(plan) ? CPU.swingZone : CPU.swingOut)) return null
  const sigma = Math.max(45, CPU.sigmaMs - (p.contact - 50) * CPU.sigmaPerContact)
  return Math.max(0, idealPress(0, plan.flightMs) + gauss(r) * sigma)
}
