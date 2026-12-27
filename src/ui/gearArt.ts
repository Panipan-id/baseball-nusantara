import { GEAR, type Slot } from '../career/roster'
import { asset } from './dom'
export const SLOTS: Array<[Slot, string]> = [['bat', 'Bat'], ['helmet', 'Helm'], ['goggles', 'Kacamata'], ['gloves', 'Sarung'], ['belt', 'Sabuk'], ['shoes', 'Sepatu']]
/** Warna utama dan aksen tiap barang. Bat memakai gambar dari lembar aset. */
const TINT: Record<string, [string, string]> = { 'helmet-1': ['#c8202c', '#fff'], 'helmet-2': ['#4f6479', '#f5b92e'], 'goggles-1': ['#f4efe2', '#3fa7d6'], 'goggles-2': ['#2b2430', '#f08a24'], 'belt-1': ['#a8703a', '#e9cf9b'], 'belt-2': ['#2b2430', '#f5b92e'], 'gloves-1': ['#d9a066', '#a81f2b'], 'gloves-2': ['#1f6fa8', '#fff'], 'shoes-1': ['#c8202c', '#fff'], 'shoes-2': ['#1d7a5a', '#f5b92e'] }
const DRAW: Record<Exclude<Slot, 'bat'>, (a: string, b: string) => string> = {
  helmet: (a, b) => `<path fill="${a}" d="M9 40C7 20 19 8 34 8s24 11 24 28v14c0 4-9 5-11 1l-2-10H12z"/><path fill="${b}" d="M29 8.500h9l3 32h-13z"/><path fill="${a}" d="M12 38c-6 1-9 4-9 7 12 3 27 2 41-3v-5z"/><circle cx="50" cy="43" r="4" fill="#1d1526"/>`,
  goggles: (a, b) => `<path fill="none" d="M3 24l7 4M61 24l-7 4"/><path fill="${a}" d="M7 24c8-4 17-3 25 1 8-4 17-5 25-1 2 13-3 21-12 21-7 0-11-5-13-11-2 6-6 11-13 11-9 0-14-8-12-21z"/><path fill="${b}" d="M12 28c5-2 10-2 15 1-1 7-4 11-8 11-5 0-7-5-7-12zM52 28c-5-2-10-2-15 1 1 7 4 11 8 11 5 0 7-5 7-12z"/>`,
  belt: (a, b) => `<path fill="${a}" d="M3 25c18 7 40 7 58 0v15c-18 7-40 7-58 0z"/><rect x="21" y="24" width="22" height="22" rx="3" fill="${b}"/><rect x="27" y="30" width="10" height="10" fill="${a}"/>`,
  gloves: (a, b) => `<path fill="${a}" d="M16 52V37L9 27l6-5 6 6V11a4 4 0 0 1 8 0v11-14a4 4 0 0 1 8 0v14-11a4 4 0 0 1 8 0v13-7a4 4 0 0 1 7 0v20l-6 12v3z"/><path fill="${b}" d="M15 46h33v11H15z"/>`,
  shoes: (a, b) => `<path fill="${a}" d="M6 45V20l14 5 9-5 8 13 19 6c5 2 5 6 4 9H8z"/><path fill="${b}" d="M4 45h56v7H4z"/><path fill="none" stroke="${b}" d="M29 31l7-4M34 36l7-4"/>`,
}
/** Kilau, bayangan, dan jahitan di atas bentuk dasar supaya sepadan dengan gambar bat. */
const shine = (d: string, w = 3): string => `<path stroke="#fff" stroke-opacity=".6" stroke-width="${w}" d="${d}"/>`, dark = (d: string): string => `<path fill="#1d1526" fill-opacity=".22" d="${d}"/>`, sew = (d: string): string => `<path stroke="#fff" stroke-opacity=".85" stroke-width="1.300" stroke-dasharray="2.200 2.400" d="${d}"/>`
const SHADE: Record<Exclude<Slot, 'bat'>, string> = {
  helmet: dark('M44 11c8 4 12.500 12 12.500 24v7c0 2-6 3-8 1l-2-6c2-10 1-19-2.500-26z') + shine('M14 28c1.500-8 6-13 12-15.500') + `<path fill="#fff4df" stroke="#1d1526" stroke-width="1.500" d="M34 16l1.700 3.500 3.800.5-2.800 2.600.7 3.800-3.400-1.900-3.400 1.900.7-3.800-2.800-2.600 3.800-.5z"/>` + sew('M14 41c11 1.500 22 1 32-2'),
  goggles: dark('M9 37c3 6 8 7 12 6 5-1 8-5 10-9l1-4 1 4c2 5 5 8 9 9 6 1 11-2 13-8-1 7-6 9-11 9.500-7 0-10-5-12-10-2 5-6 10-13 10-6 0-9-3-10-7.500z') + shine('M15 32l4-3M42 32l4-3', 3.500),
  belt: dark('M4.500 34c17 6.500 38 6.500 55 0v5c-17 6-38 6-55 0z') + sew('M6 29c5 1.700 9 2.600 13 3M45 32c4-.4 8-1.300 13-3') + shine('M24 27.500h12', 2) + '<circle cx="50" cy="36" r="1.600" fill="#1d1526"/><circle cx="55.500" cy="34.500" r="1.600" fill="#1d1526"/>',
  gloves: dark('M40 28c4 4 6 8 5 17h3l5.500-11V20c0-2-1-3-2-3v12z') + shine('M19.500 12v12M27.500 9v12', 2.500) + sew('M17 49.500h29') + `<path stroke="#1d1526" stroke-opacity=".5" stroke-width="2" d="M22 36c5 3 12 3 18-1"/>`,
  shoes: dark('M7.500 38c14 3 31 3 50-1v7h-50z') + shine('M9 25l9 3.500', 2.500) + `<path stroke="#1d1526" stroke-width="3" d="M11 53.500v3M20 53.500v3M42 53.500v3M52 53.500v3"/><path fill="#fff" fill-opacity=".9" d="M11 40c8-1 14-4 19-9-2 7-8 11-19 12z"/>`,
}
export function gearArt(id: string): string { const g = GEAR.find((x) => x.id === id)!; return g.slot === 'bat' ? `<img class="g-bat" src="${asset(`heroes/${id}`)}" alt="">` : gearShape(g.slot, ...TINT[id]!) }
export const gearShape = (s: Slot, a = '#d8c7a0', b = '#f3e6c8'): string => (s === 'bat' ? `<img class="g-bat" src="${asset('heroes/bat-nusantara')}" alt="">` : `<svg class="g-svg" viewBox="0 0 64 64" aria-hidden="true"><g stroke="#1d1526" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${DRAW[s](a, b)}</g><g fill="none" stroke-linecap="round" stroke-linejoin="round">${SHADE[s]}</g></svg>`)
