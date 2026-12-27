import type { Settings } from '../storage/save'
import { asset } from './dom'

const INK = '#1d1526', svg = (body: string, box = '0 0 64 60'): string => `<svg viewBox="${box}" aria-hidden="true"><g stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" fill="none">${body}</g></svg>`

/** Ikon tiap baris pengaturan, bergaya sama dengan ikon perlengkapan di toko. */
export const SETTING_ART: Record<string, string> = {
  mute: svg('<path d="M7 22h10l14-12v40L17 38H7z" fill="#c8202c"/><path d="M7 22h10v16H7z" fill="#f5b92e"/><path d="M39 21q7 9 0 18M46 14q12 16 0 32M53 8q17 22 0 44" stroke-width="4.5"/>'),
  music: svg('<path d="M8 54V9h48v45" stroke-width="9"/><path d="M8 54V9h48v45" stroke="#8a4b20" stroke-width="3.5"/><path d="M23 10l-2 10M41 10l2 10"/><circle cx="32" cy="33" r="17" fill="#f5b92e"/><circle cx="32" cy="33" r="10.5" stroke-width="2" fill="#ffd566"/><circle cx="32" cy="33" r="4.5" fill="#c98a1c"/>'),
  crowd: `<img src="${asset('people/fan')}" alt="">`,
  reduceMotion: svg('<path d="M5 16h13M3 29h10M7 42h11" stroke="#1f6fa8" stroke-width="5"/><circle cx="41" cy="29" r="19" fill="#fffdf6"/><path d="M30 14q9 15 0 30M52 14q-9 15 0 30" stroke="#d2322d" stroke-width="3"/>'),
  leftButton: svg('<rect x="3" y="8" width="58" height="44" rx="8" fill="#2f8a4a"/><path d="M34 45l6-12h12l6 12" stroke="#fff" stroke-width="3" opacity=".7"/><circle cx="19" cy="36" r="12" fill="#c8202c"/><path d="M14 36h10M18 31l-5 5 5 5" stroke="#fff"/>'),
}
/** Kaus berwarna untuk pilihan warna seragam. */
export const jersey = (color: string): string => svg(`<path d="M22 7 6 16l6 14 7-3v26h26V27l7 3 6-14L42 7q-10 9-20 0z" fill="${color}"/><path d="M22 7q10 9 20 0" stroke="#fff" stroke-width="2.5"/><path d="M32 13v39" stroke="#fff" stroke-width="2" opacity=".85"/><path d="M9 23l7-3M55 23l-7-3" stroke="#fff" stroke-width="2.5"/>`)

/** Peragaan bergerak untuk dua langkah pertama tutorial. */
export function lessonArt(step: 0 | 1): string {
  const base = '<path d="M0 0h120v84H0z" fill="#3b8a3f" stroke="none"/><path d="M0 68h120v16H0z" fill="#c79a60" stroke="none"/><path d="M34 20v-8h9M77 12h9v8M86 58v8h-9M43 66h-9v-8" stroke="#fff" stroke-width="3"/>'
  const ball = '<circle cx="0" cy="0" r="6.5" fill="#fffdf6" stroke-width="2"/>'
  if (step === 0) return svg(`${base}<g transform="translate(60 39)"><path d="M-20 0h-9M20 0h9" stroke="#ffc93c" stroke-width="5"/><g class="les-ring"><circle r="17" stroke="${INK}" stroke-width="6"/><circle r="17" stroke="#fff" stroke-width="3.5"/><path d="M-17 0h6M17 0h-6" stroke="#fff" stroke-width="4"/></g><circle class="les-hit" r="17" stroke="#ffc93c" stroke-width="6"/><g class="les-ball">${ball}</g></g>`, '0 0 120 84')
  return svg(`${base}<g transform="translate(104 40)"><circle r="11" stroke="#8fd4ff" stroke-width="3" stroke-dasharray="5 4"/><g class="les-out">${ball}</g></g><g class="les-hold"><circle cx="60" cy="39" r="14" fill="#1f6fa8" stroke="#fff" stroke-width="3"/><path d="M55 33v12M65 33v12" stroke="#fff" stroke-width="4.5"/></g>`, '0 0 120 84')
}

/** Gambar kecil yang memperlihatkan apa yang tampak di arena pada tiap tingkat bantuan. */
export function assistArt(kind: Settings['assist']): string {
  const zone = '<path d="M38 24v-8h8M74 16h8v8M82 56v8h-8M46 64h-8v-8" stroke="#fff" stroke-width="3"/>'
  const ring = (c: string): string => `<circle cx="60" cy="40" r="17" stroke="${INK}" stroke-width="7"/><circle cx="60" cy="40" r="17" stroke="${c}" stroke-width="4"/>`, ball = `<circle cx="60" cy="40" r="6.5" fill="#fffdf6" stroke-width="2"/>`
  const out = '<circle cx="101" cy="54" r="9" stroke="#8fd4ff" stroke-width="3" stroke-dasharray="5 4"/>', full = `${zone}${ring('#ffc93c')}<path d="M40 40h6M74 40h6" stroke="#ffc93c" stroke-width="4"/>${ball}${out}`, plain = `${zone}${ring('#ffffff')}${ball}`
  const bg = '<path d="M0 0h120v78H0z" fill="#3b8a3f" stroke="none"/><path d="M0 60h120v18H0z" fill="#c79a60" stroke="none"/>'
  if (kind !== 'otomatis') return svg(bg + (kind === 'pemula' ? full : plain), '0 0 120 78')
  return svg(`${bg}<clipPath id="as-l"><path d="M0 0h68L52 78H0z"/></clipPath><clipPath id="as-r"><path d="M68 0h52v78H52z"/></clipPath><g clip-path="url(#as-l)">${full}</g><g clip-path="url(#as-r)"><path d="M0 0h120v78H0z" fill="#1d152655" stroke="none"/>${plain}</g><path d="M68 0 52 78" stroke="#fff" stroke-width="3"/>`, '0 0 120 78')
}
