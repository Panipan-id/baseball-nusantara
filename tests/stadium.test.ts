import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { fenceAt, polar } from '../src/core/field'
import { CITIES, STADIUM_NAME } from '../src/data/clubs'
import { PAINT, project } from '../src/game/art/fieldPaint'
import { ART, THEMES, bend, crowdOf } from '../src/game/art/stadium'

describe('stadion', () => {
  it('setiap stadion punya tema dan gambar, dan setiap klub memakai stadion yang ada', () => {
    expect(Object.keys(THEMES).sort()).toEqual(Object.keys(STADIUM_NAME).sort())
    for (const c of CITIES) expect(THEMES[c.stadium]).toBeDefined()
    for (const [id, t] of Object.entries(THEMES)) for (const f of [`stadiums/${id}`, `thumbs/${id}`, ...(t.motif === 'garuda' ? [`stadiums/rumput-${id}`] : [])]) expect(existsSync(`public/assets/${f}.webp`)).toBe(true)
  })
  it('spanduk ilustrasi jatuh tepat di pagar simulasi', () => {
    const b = bend(project, PAINT.x, PAINT.x + PAINT.w)
    for (let d = -45; d <= 45; d += 5) { const p = polar(d, fenceAt(d)), low = project(p.x, p.y), top = project(p.x, p.y, 3); expect(Math.abs(b.foot(low.x) - low.y)).toBeLessThan(1); expect(Math.abs(b.foot(low.x) - (ART.foot - ART.rail) * b.k(low.x) - top.y)).toBeLessThan(1) }
    const mid = b.at(ART.w / 2, ART.foot)!; expect(mid.x).toBeCloseTo(640, 0)
  })
  it('penonton duduk di dalam blok bangku dan tetap sama setiap kali', () => {
    const a = crowdOf('candi'); expect(a).toEqual(crowdOf('candi')); expect(a.length).toBeGreaterThan(100)
    for (const f of a) { expect(f.y).toBeLessThan(ART.rail); expect(f.x > 600 && f.x < 1000).toBe(false) }
  })
})
