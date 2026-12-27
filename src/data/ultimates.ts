import type { UltKind } from '../core/power'
import type { PitchJurus } from '../core/types'
import type { HeroId } from './players'

/** Jurus pamungkas tiap karakter. Angka pengaruhnya ada di POWER.effects pada balance.ts. */
export const ULTIMATES: Record<HeroId, { name: string; kind: UltKind; color: string }> = {
  timnas: { name: 'Merah Putih Membara', kind: 'kuat', color: '#ff5a3c' },
  garuda: { name: 'Kepak Garuda', kind: 'kilat', color: '#ffc93c' },
  maung: { name: 'Cakar Maung', kind: 'kuat', color: '#ff9a2e' },
  batik: { name: 'Tatapan Keris', kind: 'jeli', color: '#e0b060' },
  barong: { name: 'Amukan Barong', kind: 'kuat', color: '#ff4d6d' },
  komodo: { name: 'Sergapan Komodo', kind: 'kilat', color: '#7fdc5a' },
  betawi: { name: 'Pantun Pamungkas', kind: 'jeli', color: '#ff8fc4' },
  gatotkaca: { name: 'Otot Kawat Tulang Besi', kind: 'kuat', color: '#6fb7ff' },
  pocong: { name: 'Lompatan Gaib', kind: 'kilat', color: '#b7f0e0' },
  dayak: { name: 'Bidikan Sumpit', kind: 'jeli', color: '#5fd6a0' },
  papua: { name: 'Tarian Cenderawasih', kind: 'kilat', color: '#ffb347' },
  silat: { name: 'Jurus Tenaga Dalam', kind: 'jeli', color: '#7cc8ff' },
}
export const ULT_TEXT: Record<UltKind, string> = { kuat: 'Bola melambung jauh lebih kencang', jeli: 'Waktu lebih longgar, kontak Good sekuat Perfect', kilat: 'Lari ke base secepat kilat' }
/** Jurus pitcher lawan. Selalu diumumkan sebelum ancang-ancang. */
export const PITCH_JURUS: Record<PitchJurus, { name: string; color: string; text: string }> = {
  api: { name: 'Bola Api', color: '#ff7a2e', text: 'Jauh lebih cepat, pasti masuk kotak' },
  gaib: { name: 'Bola Gaib', color: '#b79cff', text: 'Bola menghilang, percayai cincinnya' },
  liuk: { name: 'Bola Liuk', color: '#4fe0c0', text: 'Meliuk dua kali, pasti masuk kotak' },
}
export const BOOSTS = [
  { id: 'fokus', name: 'Fokus', color: '#5cc4ff', text: 'Contact +30, waktu mengayun lebih longgar' },
  { id: 'tenaga', name: 'Kuat', color: '#ff6a5f', text: 'Power +45, bola lebih kencang' },
  { id: 'lari', name: 'Lari', color: '#7fe08a', text: 'Speed +50, lebih cepat ke base' },
] as const
