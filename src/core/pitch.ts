import { PHASE, PITCH, RIVAL, type Level } from '../data/balance'
import { range, stream } from './rng'
import type { PitchPlan, PitchType } from './types'

export const PITCH_TYPES: PitchType[] = ['fastball', 'changeup', 'curveball', 'slider']
export const PITCH_NAME: Record<PitchType, string> = { fastball: 'Fastball', changeup: 'Changeup', curveball: 'Curveball', slider: 'Slider' }
export const inZone = (p: { x: number; y: number }): boolean => Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1

export interface PitchContext { seed: number; pitchNo: number; balls: number; level: Level; recent: PitchType[] }

export function planPitch({ seed, pitchNo, balls, level, recent }: PitchContext): PitchPlan {
  const r = stream(seed, 'pitch', pitchNo)
  const w = PITCH.weights[level]
  const last = recent.slice(-PITCH.maxSameInRow)
  const banned = last.length === PITCH.maxSameInRow && last.every((t) => t === last[0]) ? last[0] : null
  const pool = PITCH_TYPES.filter((t) => w[t] > 0 && t !== banned)
  let roll = r() * pool.reduce((s, t) => s + w[t], 0)
  let type: PitchType = pool[0]!
  for (const t of pool) { type = t; roll -= w[t]; if (roll < 0) break }

  let x: number, y: number
  if (r() < (balls >= 3 ? PITCH.zoneChanceThreeBalls : PITCH.zoneChance)) {
    x = range(r, -0.9, 0.9); y = range(r, -0.85, 0.85)
  } else {
    const out = range(r, PITCH.outsideMin, PITCH.outsideMax), along = range(r, -0.8, 0.8)
    const side = Math.floor(r() * 4)
    ;[x, y] = side === 0 ? [-out, along] : side === 1 ? [out, along] : side === 2 ? [along, -out] : [along, Math.min(out, 1.45)]
  }
  return {
    type, x, y,
    flightMs: Math.round(PITCH.flight[type] + range(r, -PITCH.jitterMs, PITCH.jitterMs)),
    windupMs: Math.round(range(r, PHASE.windupMin, PHASE.windupMax)),
    bend: r() < 0.5 ? -1 : 1,
    seed: Math.floor(r() * 2 ** 31),
  }
}

/** Geometri layar logis 1280x720. */
export const ZONE = { cx: 640, cy: 480, halfW: 102, halfH: 115 } as const
export const HAND = { x: 610, y: 268 } as const
export const BALL_R = { from: 5, to: 18 } as const
export const zoneToScreen = (p: { x: number; y: number }): { x: number; y: number } => ({ x: ZONE.cx + p.x * ZONE.halfW, y: ZONE.cy + p.y * ZONE.halfH })

/** Posisi bola pada waktu `ms` sejak release. Boleh sedikit melewati plate menuju catcher. */
export function ballAt(plan: PitchPlan, ms: number, hand: { x: number; y: number } = HAND): { x: number; y: number; r: number; u: number } {
  const raw = ms / plan.flightMs
  const u = Math.max(0, Math.min(1, raw))
  const p = 0.42 * u + 0.58 * u * u
  const end = zoneToScreen(plan)
  let x = hand.x + (end.x - hand.x) * p
  let y = hand.y + (end.y - hand.y) * p
  if (plan.type === 'curveball') y += -78 * Math.sin(Math.PI * u)
  // Bola Liuk meliuk ke dua sisi lalu kembali tepat ke titik tujuannya.
  if (plan.jurus === 'liuk') x += plan.bend * RIVAL.sway * Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * u)
  else if (plan.type === 'slider') x += plan.bend * 88 * u ** 3 * (1 - u) * 6
  let r = BALL_R.from + (BALL_R.to - BALL_R.from) * p
  if (raw > 1) {
    // Setelah plate bola meneruskan lintasan pendek ke sarung tangan catcher.
    const over = Math.min(0.2, raw - 1)
    x += (end.x - hand.x) * over * 0.35
    y += (end.y - hand.y) * over * 0.5 + 60 * over
    r += over * 22
  }
  return { x, y, r, u: raw }
}
