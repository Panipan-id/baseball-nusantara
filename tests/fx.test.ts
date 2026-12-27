import { describe, expect, it } from 'vitest'
import { FX, drawAura, drawImpact, drawShatter, drawTrail, type Fx } from '../src/game/art/fx'
import type { Ctx, P } from '../src/game/art/draw'
import { POWER } from '../src/data/balance'
import { PITCH_JURUS } from '../src/data/ultimates'

/** Kanvas tiruan yang mencatat perintah dan menolak angka tidak sah. */
function fake(): { ctx: Ctx; calls: string[]; depth: () => number } {
  const calls: string[] = []; let depth = 0
  const check = (n: string, a: unknown[]): void => { for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${n} menerima ${v}`); if (n === 'arc' && (a[2] as number) < 0) throw new Error('jari-jari negatif') }
  const store: Record<string, unknown> = { globalAlpha: 1 }
  const ctx = new Proxy(store, { get: (o, k: string) => (k in o ? o[k] : (...a: unknown[]) => { check(k, a); if (k === 'save') depth++; if (k === 'restore') depth--; calls.push(`${k}:${a.map((v) => (typeof v === 'number' ? v.toFixed(2) : '')).join()}`); return { addColorStop: () => undefined } }), set: (o, k: string, v) => { check(k, [v]); o[k] = v; return true } }) as unknown as Ctx
  return { ctx, calls, depth: () => depth }
}
const ALL: Fx[] = ['api', 'mata', 'petir', 'asap', 'pita']
describe('efek jurus', () => {
  it('setiap bantuan dan jurus pitcher punya efek, dan kelimanya terpakai', () => { for (const id of [...Object.keys(POWER.effects), ...Object.keys(PITCH_JURUS)]) expect(ALL).toContain(FX[id as keyof typeof FX]); expect(new Set(Object.values(FX)).size).toBe(5) })
  it('semua efek tergambar dengan angka sah, state kanvas pulih, dan sama untuk waktu yang sama', () => {
    const pts = Array.from({ length: 9 }, (_, i): P => [i * 12, i * -7])
    for (const fx of ALL) for (const big of [true, false]) for (const now of [0, 333, 98765]) {
      const run = (): string[] => { const f = fake(); drawAura(f.ctx, fx, '#ff8800', 370, 665, 470, big, now); drawTrail(f.ctx, fx, '#ff8800', pts, 12, now, big); for (const k of [0, 0.3, 0.99, 1, -1]) { drawImpact(f.ctx, fx, '#ff8800', 1, 2, k, 200); drawShatter(f.ctx, '#ff8800', 1, 2, k, 100) } expect(f.depth()).toBe(0); return f.calls }
      const a = run(); expect(a.length).toBeGreaterThan(30); expect(run()).toEqual(a)
    }
  })
  it('jejak dari bola yang belum bergerak tidak gagal', () => { for (const fx of ALL) { const f = fake(); drawTrail(f.ctx, fx, '#ff8800', [[5, 5], [5, 5], [5, 5]], 8, 10); drawTrail(f.ctx, fx, '#ff8800', [[5, 5]], 8, 10); expect(f.depth()).toBe(0) } })
})
