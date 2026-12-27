import type { Level } from '../data/balance'
import { clubById } from '../data/clubs'
import type { MatchKind } from '../storage/save'
import { asset } from './dom'

export const back = (to: string, label = 'Kembali'): string => `<button class="btn ghost" data-act="${to}">${label}</button>`
export const sheet = (head: string, body: string, foot: string, cls = ''): string => `<section class="sheet paper ${cls}"><header>${head}</header><div class="sheet-body">${body}</div><footer>${foot}</footer></section>`
export const clubImg = (id: string, cls = ''): string => `<img class="logo ${cls}" src="${asset(`logos/${clubById(id).logo}`)}" alt="${clubById(id).name}">`
export const LEVEL_BADGE: Record<Level, string> = { pesisir: 'pemula', antarkota: 'divisi-aaa', nasional: 'liga-utama' }
export const MODE_NAME: Record<MatchKind, string> = { cepat: 'Laga Cepat', karier: 'Karier', piala: 'Piala Nusantara', allstar: 'All Star' }

export const starRow = (n: number): string => `<span class="stars" role="img" aria-label="${n} dari 3 bintang">${[0, 1, 2].map((i) => `<svg viewBox="0 0 24 24" class="${i < n ? 'on' : ''}"><path d="M12 2l3 6.6 7.1.8-5.300 4.900 1.500 7.100L12 17.800 5.700 21.400l1.500-7.100L1.900 9.400 9 8.600z"/></svg>`).join('')}</span>`
