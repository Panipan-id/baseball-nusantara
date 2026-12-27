import { describe, expect, it } from 'vitest'
import { windowsFor } from '../src/core/timing'
import { median, swingSpot, tutorResult } from '../src/ui/drill'

const base = { right: 4, total: 5, marks: [true, true, false, true, true], windows: windowsFor(50) }
describe('ringkasan tutorial', () => {
  it('median untuk jumlah ganjil, genap, dan kosong', () => { expect(median([30, -10, 5])).toBe(5); expect(median([-20, 10])).toBe(-5); expect(median([])).toBeNull() })
  it('letak ayunan simetris dan tidak keluar dari garis', () => { expect(swingSpot(0, 106)).toBe(50); expect(swingSpot(106, 106)).toBe(98); expect(swingSpot(-500, 106)).toBe(2) })
  it('arah saran mengikuti batas Perfect', () => {
    expect(tutorResult({ ...base, deltas: [-26] })).toContain('terlalu cepat'); expect(tutorResult({ ...base, deltas: [26] })).toContain('cenderung terlambat')
    expect(tutorResult({ ...base, deltas: [25, -25] })).toContain('Ritmenya sudah pas'); expect(tutorResult({ ...base, deltas: [] })).toContain('Belum ada ayunan di zona')
  })
})
