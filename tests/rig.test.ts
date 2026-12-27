import { describe, expect, it } from 'vitest'
import { PITCH_FROM, PITCH_TO, SWING_MS, barrelAt, batterFrame, pitcherFrame, type BatterPose } from '../src/game/art/rig'
import { HAND } from '../src/core/pitch'
import { TIMING } from '../src/data/balance'

const pose = (x: number, y: number, over: Partial<BatterPose> = {}): BatterPose => ({ swing: null, load: 0, stride: 1, target: [x, y], idle: 0, ...over })
describe('animasi pemukul', () => {
  it('ujung bat bertemu bola tepat saat kontak di seluruh zona', () => {
    for (let x = 140; x <= 400; x += 20) for (let y = -320; y <= -50; y += 15) { const b = barrelAt(pose(x, y), TIMING.batLeadMs); expect(b[0]).toBeCloseTo(x, 6); expect(b[1]).toBeCloseTo(y, 6) }
  })
  it('tangan dan badan bergerak tanpa lompatan dari tekan sampai siap lagi', () => {
    for (const miss of [false, true]) for (const [x, y] of [[170, -300], [270, -185], [390, -70]] as const) {
      const p = pose(x, y, { stride: 0, miss }); let a = batterFrame(p, 0)
      for (let s = 2; s <= SWING_MS; s += 2) { const b = batterFrame(p, s); for (const k of ['hand', 'chest', 'hips'] as const) expect(Math.hypot(b[k][0] - a[k][0], b[k][1] - a[k][1])).toBeLessThan(16); a = b }
      const r = batterFrame(p, null); for (const k of ['hand', 'chest', 'hips'] as const) expect(Math.hypot(r[k][0] - a[k][0], r[k][1] - a[k][1])).toBeLessThan(4)
    }
  })
})
describe('animasi pitcher', () => {
  it('tangan tepat di titik lepas bola pada saat release', () => {
    const { rh } = pitcherFrame(1); expect(640 + rh[0] * 0.45).toBeCloseTo(HAND.x, 0); expect(372 + rh[1] * 0.45).toBeCloseTo(HAND.y, 0)
  })
  it('gerak menerus, kembali ke pose siap, dan kaki depan menapak sebelum release', () => {
    let a = pitcherFrame(PITCH_FROM)
    for (let t = PITCH_FROM; t <= PITCH_TO; t += 0.005) { const b = pitcherFrame(t); for (const k of ['hip', 'chest', 'head', 'rh', 'lh', 'rf', 'lf'] as const) expect(Math.hypot(b[k][0] - a[k][0], b[k][1] - a[k][1])).toBeLessThan(6.5); a = b }
    expect(pitcherFrame(PITCH_TO)).toEqual(pitcherFrame(PITCH_FROM)); expect(pitcherFrame(0.42).lf[1]).toBeLessThan(-40); expect(pitcherFrame(0.9).lf[1]).toBeGreaterThan(8)
  })
})
