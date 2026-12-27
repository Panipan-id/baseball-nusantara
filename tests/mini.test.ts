import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { HEROES } from '../src/data/players'
import { Motion, miniPose, type Mini, type MiniAct } from '../src/game/art/mini'

const base: Mini = { x: 0, y: 0, h: 120, act: 'siap', phase: 0, dx: 0, away: false, glove: true, helmet: false }
const POINTS = ['hip', 'chest', 'head', 'h1', 'h2', 'f1', 'f2'] as const
describe('karakter lapangan', () => {
  it('telapak yang menapak bergerak berlawanan arah lari dan selalu ada kaki di tanah', () => {
    for (const dx of [1, -1]) for (let p = 0; p < 12.5; p += 0.1) {
      const a = miniPose({ ...base, act: 'lari', dx, phase: p }), b = miniPose({ ...base, act: 'lari', dx, phase: p + 0.05 })
      expect(Math.max(a.f1[1], a.f2[1])).toBeCloseTo(0, 5)
      for (const f of ['f1', 'f2'] as const) if (a[f][1] === 0 && b[f][1] === 0) expect((b[f][0] - a[f][0]) * dx).toBeLessThanOrEqual(0.001)
    }
  })
  it('sarung tangan mengejar bola dan bola dilepas dari atas kepala', () => {
    const { h2 } = miniPose({ ...base, act: 'tangkap', aim: [30, -70] }); expect(h2[0]).toBeCloseTo(30, 0); expect(h2[1]).toBeCloseTo(-70, 0)
    expect(miniPose({ ...base, act: 'lempar', k: 0.5 }).h1[1]).toBeLessThan(-95)
  })
  it('pergantian gerak disambung tanpa lompatan', () => {
    const m = new Motion(), acts: MiniAct[] = ['siap', 'lari', 'tangkap', 'lempar', 'lari', 'luncur', 'rayakan', 'keluar']
    let last = m.pose('a', base, 0)
    for (let i = 1; i < 480; i++) {
      const t = i / 120, act = acts[Math.floor(t * 2) % acts.length]!, now = m.pose('a', { ...base, act, dx: 1, phase: t * 12, k: 0.3, aim: [20, -80] }, t)
      for (const k of POINTS) expect(Math.hypot(now[k][0] - last[k][0], now[k][1] - last[k][1])).toBeLessThan(13)
      last = now
    }
  })
  it('semua kepala punya tampak depan dan belakang', () => {
    for (let i = 0; i < 32; i++) for (const s of ['p', 'b']) expect(existsSync(`public/assets/heads/${s}${String(i).padStart(2, '0')}.webp`)).toBe(true)
    for (const h of HEROES) for (const s of ['face', 'back']) expect(existsSync(`public/assets/heroes/${s}-${h.id}.webp`)).toBe(true)
  })
})
