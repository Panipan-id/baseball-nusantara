import type { Perk } from '../core/types'
import type { HeroId } from './players'

export type Attr = 'contact' | 'power' | 'speed'
export type Slot = 'bat' | 'helmet' | 'goggles' | 'gloves' | 'belt' | 'shoes'
/** `art` menunjuk lapisan gambar; kacamata dan sabuk tidak terlihat pada karakter. */
export interface Gear { id: string; slot: Slot; name: string; attr: Attr; bonus: number; cost: number; perk?: Perk; art?: HeroId | 'megamendung' | 'bromo' }
type Row = [art: NonNullable<Gear['art']>, name: string, attr: Attr, bonus: number, cost: number, perk: Perk]
const set = (slot: Slot, prefix: string, label: string, rows: Row[]): Gear[] => rows.map(([art, name, attr, bonus, cost, perk]) => ({ id: `${prefix}-${art}`, slot, name: `${label} ${name}`, attr, bonus, cost, perk, art }))

/** Tiap barang memberi satu atribut dan satu kemampuan. Barang lebih mahal lebih kuat, tetapi tidak ada yang unggul di semua hal. */
export const GEAR: Gear[] = [
  ...set('bat', 'bat', 'Bat', [
    ['garuda', 'Garuda', 'power', 2, 180, { exit: 0.4 }], ['batik', 'Batik', 'contact', 2, 180, { perfect: 1 }], ['timnas', 'Nusantara', 'power', 2, 190, { charge: 0.06 }], ['dayak', 'Dayak', 'power', 3, 290, { edge: 4 }],
    ['betawi', 'Betawi', 'contact', 3, 290, { good: 3 }], ['maung', 'Maung', 'power', 4, 380, { exit: 0.7 }], ['komodo', 'Komodo', 'contact', 4, 380, { edge: 6 }], ['papua', 'Cenderawasih', 'speed', 5, 400, { jump: 0.03 }],
    ['silat', 'Pendekar', 'contact', 4, 420, { perfect: 2 }], ['barong', 'Barong', 'power', 5, 480, { charge: 0.12 }], ['pocong', 'Pocong', 'contact', 5, 500, { charge: 0.12 }], ['megamendung', 'Megamendung', 'contact', 6, 620, { good: 5 }],
    ['gatotkaca', 'Gatotkaca', 'power', 6, 640, { perfect: 2 }], ['bromo', 'Bromo', 'power', 7, 720, { exit: 1.2 }],
  ]),
  ...set('helmet', 'helm', 'Helm', [
    ['timnas', 'Nusantara', 'power', 2, 170, { good: 2 }], ['batik', 'Blangkon', 'contact', 2, 170, { perfect: 1 }], ['silat', 'Pendekar', 'speed', 3, 200, { jump: 0.02 }], ['betawi', 'Betawi', 'contact', 3, 280, { charge: 0.08 }],
    ['papua', 'Cenderawasih', 'speed', 4, 300, { good: 3 }], ['dayak', 'Dayak', 'power', 3, 300, { perfect: 1 }], ['maung', 'Maung', 'power', 4, 380, { exit: 0.5 }], ['komodo', 'Komodo', 'contact', 4, 390, { edge: 6 }],
    ['pocong', 'Pocong', 'contact', 4, 420, { charge: 0.14 }], ['garuda', 'Garuda', 'power', 5, 480, { perfect: 2 }], ['barong', 'Barong', 'power', 5, 520, { charge: 0.15 }], ['gatotkaca', 'Gatotkaca', 'contact', 6, 640, { exit: 0.8 }],
  ]),
  ...set('gloves', 'sarung', 'Sarung', [
    ['timnas', 'Nusantara', 'contact', 2, 160, { good: 2 }], ['silat', 'Pendekar', 'contact', 2, 170, { perfect: 1 }], ['batik', 'Batik', 'contact', 3, 260, { edge: 4 }], ['papua', 'Cenderawasih', 'speed', 3, 260, { good: 3 }],
    ['maung', 'Maung', 'power', 3, 300, { exit: 0.5 }], ['dayak', 'Dayak', 'power', 3, 300, { edge: 5 }], ['pocong', 'Pocong', 'contact', 4, 380, { charge: 0.1 }], ['komodo', 'Komodo', 'contact', 4, 390, { edge: 7 }],
    ['betawi', 'Betawi', 'contact', 5, 460, { good: 4 }], ['barong', 'Barong', 'power', 4, 460, { charge: 0.12 }], ['garuda', 'Garuda', 'contact', 5, 500, { perfect: 2 }], ['gatotkaca', 'Gatotkaca', 'power', 6, 620, { exit: 0.8 }],
  ]),
  ...set('shoes', 'sepatu', 'Sepatu', [
    ['timnas', 'Nusantara', 'speed', 3, 150, { jump: 0.02 }], ['batik', 'Batik', 'speed', 3, 170, { good: 2 }], ['betawi', 'Betawi', 'speed', 4, 230, { charge: 0.06 }], ['dayak', 'Dayak', 'speed', 4, 240, { edge: 4 }],
    ['pocong', 'Pocong', 'contact', 3, 260, { jump: 0.03 }], ['barong', 'Barong', 'power', 3, 290, { jump: 0.03 }], ['komodo', 'Komodo', 'power', 4, 370, { good: 3 }], ['maung', 'Maung', 'speed', 6, 380, { exit: 0.4 }],
    ['garuda', 'Garuda', 'speed', 6, 390, { jump: 0.05 }], ['silat', 'Pendekar', 'speed', 7, 420, { jump: 0.06 }], ['papua', 'Cenderawasih', 'speed', 8, 560, { jump: 0.07 }], ['gatotkaca', 'Gatotkaca', 'speed', 9, 680, { charge: 0.1 }],
  ]),
  { id: 'goggles-1', slot: 'goggles', name: 'Kacamata Pantai', attr: 'contact', bonus: 2, cost: 160 },
  { id: 'goggles-2', slot: 'goggles', name: 'Kacamata Elang', attr: 'contact', bonus: 5, cost: 480 },
  { id: 'belt-1', slot: 'belt', name: 'Sabuk Rotan', attr: 'speed', bonus: 2, cost: 140 },
  { id: 'belt-2', slot: 'belt', name: 'Sabuk Juara', attr: 'speed', bonus: 5, cost: 440 },
]
/** Batas gabungan supaya empat barang sejenis tidak membuat pukulan terlalu mudah. */
export const PERK_CAP: Required<Perk> = { perfect: 6, good: 12, edge: 16, exit: 2.5, jump: 0.15, charge: 0.4 }
const n = (v: number): string => String(v).replace('.', ',')
export const PERK_TEXT: Record<keyof Perk, (v: number) => string> = {
  perfect: (v) => `Perfect +${v} ms`, good: (v) => `Good +${v} ms`, edge: (v) => `Kena tipis +${v} ms`, exit: (v) => `Laju bola +${n(v)} m/s`, jump: (v) => `Start lari +${n(v)} dtk`, charge: (v) => `Isi jurus +${Math.round(v * 100)}%`,
}
export const perkText = (p?: Perk): string[] => (Object.entries(p ?? {}) as Array<[keyof Perk, number]>).map(([k, v]) => PERK_TEXT[k](v))
/** Barang generasi lama menjadi barang baru yang atributnya sama atau lebih baik. */
export const OLD_GEAR: Record<string, string> = { 'helmet-1': 'helm-timnas', 'helmet-2': 'helm-garuda', 'gloves-1': 'sarung-timnas', 'gloves-2': 'sarung-betawi', 'shoes-1': 'sepatu-timnas', 'shoes-2': 'sepatu-silat' }
