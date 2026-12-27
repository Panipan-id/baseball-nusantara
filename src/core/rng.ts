/** RNG deterministik kecil. Setiap keperluan memakai aliran sendiri agar tampilan tak mengubah hasil. */
export type Rng = () => number
export function mulberry(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function mix(...parts: Array<number | string>): number {
  let h = 2166136261
  for (const p of parts) {
    const s = String(p)
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
    h ^= 0x7c; h = Math.imul(h, 16777619)
  }
  h ^= h >>> 16; h = Math.imul(h, 0x45d9f3b); h ^= h >>> 16
  return h >>> 0
}
export const stream = (...parts: Array<number | string>): Rng => mulberry(mix(...parts))
export function gauss(r: Rng): number {
  const u = Math.max(1e-9, r()), v = r()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}
export const range = (r: Rng, a: number, b: number): number => a + (b - a) * r()
export function pick<T>(r: Rng, xs: readonly T[]): T { return xs[Math.floor(r() * xs.length)]! }
export function shuffle<T>(r: Rng, xs: readonly T[]): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!] }
  return a
}
