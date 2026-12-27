import { stream } from '../core/rng'
import { angklung, brass, clap, crackle, gong, kendang, noise, recordLoop, saron, suling, tone, voice, wash, waver } from './synth'

export type Place = 'festival' | 'candi' | 'pelabuhan' | 'nasional-siang' | 'nasional-malam' | 'gelora'
export type TrackId = 'menu' | 'tegang' | Place
export const PLACES: Place[] = ['festival', 'candi', 'pelabuhan', 'nasional-siang', 'nasional-malam', 'gelora']
export const placeOf = (id: string): Place => (PLACES as string[]).includes(id) ? (id as Place) : 'pelabuhan'

type Inst = 'saron' | 'bonang' | 'gong' | 'suling' | 'angklung' | 'brass' | 'bas' | 'kendang' | 'rebana' | 'tepuk' | 'marakas'
/**
 * Satu alat musik. Tiap pola berisi 16 ketukan: angka adalah nada tangga lima nada, `-` menahan nada, `.` diam.
 * Untuk alat pukul: `o` rendah, `t` tinggi, `x` keras. `seq` menyusun pola per birama, dengan `_` untuk diam.
 */
export interface Part { inst: Inst; vol: number; oct?: number; pat: Record<string, string>; seq: string }
export interface Track { name: string; bpm: number; root: number; scale: readonly number[]; parts: Part[] }

const SLENDRO = [1, 1.149, 1.32, 1.516, 1.741], PELOG = [1, 1.09, 1.2, 1.498, 1.587], TERANG = [1, 1.125, 1.25, 1.5, 1.667]
const GONG: Part = { inst: 'gong', vol: 0.3, oct: -2, pat: { a: '0...............' }, seq: 'a___a___a___a___' }
/** Lagu asli Liga Senja. Semuanya 16 birama dan berputar tanpa jeda. */
export const TRACKS: Record<TrackId, Track> = {
  menu: { name: 'Senja di Dermaga', bpm: 88, root: 262, scale: SLENDRO, parts: [
    GONG,
    { inst: 'saron', vol: 0.2, pat: { a: '0...2...3...2...', b: '3...5...3...2...', c: '5...7...6...5...', d: '3...2...0.......' }, seq: 'abadabadcbadcdad' },
    { inst: 'bonang', vol: 0.075, oct: 1, pat: { a: '0.3.2.3.0.3.2.3.', b: '1.3.2.4.1.3.2.4.' }, seq: '__baaabaaabaaaba' },
    { inst: 'suling', vol: 0.13, oct: 1, pat: { a: '5-------3---2---', b: '3-----2-0-------', c: '6---5---3-----2-', d: '0-----------....' }, seq: '____abad____cbad' },
    { inst: 'bas', vol: 0.26, oct: -1, pat: { a: '0.......0.....0.', b: '3.......3.......', c: '2.......2.....1.' }, seq: 'abaaabaacbaacbaa' },
    { inst: 'kendang', vol: 0.17, pat: { a: 'o.....t...o.t...', b: 'o..t..o.t.o.tto.' }, seq: '____aaabaaabaaab' },
  ] },
  festival: { name: 'Lampion Sawah', bpm: 100, root: 294, scale: SLENDRO, parts: [
    GONG,
    { inst: 'angklung', vol: 0.085, oct: 1, pat: { a: '0---..2-3---....', b: '5---..3-2---....', c: '3-2-0---2-3-5---', d: '2---0-------....' }, seq: 'abadabadccadccad' },
    { inst: 'saron', vol: 0.12, pat: { a: '0..2..3.0..2..3.', b: '1..3..4.1..3..2.' }, seq: 'aabaaabaaabaaaba' },
    { inst: 'bas', vol: 0.24, oct: -1, pat: { a: '0.....0.3.......', b: '2.....2.0.......' }, seq: 'aabbaabbaabbaabb' },
    { inst: 'rebana', vol: 0.2, pat: { a: 'o..t..t.o.t...t.', b: 'o..t..t.o.ttt.t.' }, seq: '__abaaabaaabaaab' },
    { inst: 'marakas', vol: 0.05, pat: { a: 't.t.t.t.t.t.t.t.' }, seq: '____aaaaaaaaaaaa' },
  ] },
  candi: { name: 'Obor Candi', bpm: 80, root: 220, scale: PELOG, parts: [
    { inst: 'gong', vol: 0.4, oct: -2, pat: { a: '0...............', b: '0.......3.......' }, seq: 'a_a_a_aba_a_a_ab' },
    { inst: 'saron', vol: 0.18, pat: { a: '0...1...3...1...', b: '4...3...1...0...', c: '5...4...3...4...' }, seq: 'ababcbabababcbab' },
    { inst: 'bonang', vol: 0.07, oct: 1, pat: { a: '0131013101310131', b: '3431343134313431' }, seq: '____abab____abab' },
    { inst: 'suling', vol: 0.12, oct: 1, pat: { a: '4-----3-1-------', b: '3---1---0-------', c: '5---------4-3---' }, seq: '________abab_cab' },
    { inst: 'kendang', vol: 0.2, pat: { a: 'o...o..t....o.t.', b: 'o.o.t..to.t.tto.' }, seq: '_aabaaabaaabaaab' },
  ] },
  pelabuhan: { name: 'Layar Pinisi', bpm: 104, root: 294, scale: TERANG, parts: [
    { inst: 'suling', vol: 0.13, oct: 1, pat: { a: '0---2-3-4---3---', b: '2---3-2-0-------', c: '4---5-4-3---2---', d: '1---2-1-0-------' }, seq: 'abadabad__cdcbad' },
    { inst: 'saron', vol: 0.1, pat: { a: '0..2..3.0..2..3.', b: '0..3..4.0..3..4.', c: '1..3..5.1..3..5.' }, seq: 'aabaacaabbcabbca' },
    { inst: 'bas', vol: 0.26, oct: -1, pat: { a: '0...3...0...3...', b: '4...3...4...3...', c: '1...3...1...3...' }, seq: 'aabaacaabbcabbca' },
    { inst: 'rebana', vol: 0.22, pat: { a: 'o.t.t.o.o.t.t.t.', b: 'o.t.t.o.ottot.t.' }, seq: 'aaabaaabaaabaaab' },
    { inst: 'marakas', vol: 0.05, pat: { a: '..t...t...t...t.' }, seq: 'aaaaaaaaaaaaaaaa' },
  ] },
  'nasional-siang': { name: 'Pawai Merah Putih', bpm: 112, root: 262, scale: TERANG, parts: [
    { inst: 'brass', vol: 0.15, pat: { a: '0-..0.2-3---....', b: '4-..3.2-3---....', c: '5-..4.3-2---3---', d: '2-..1.0-0---....' }, seq: 'abadabad____cbcd' },
    { inst: 'saron', vol: 0.1, oct: 1, pat: { a: '0.2.3.2.0.2.3.2.', b: '1.3.4.3.1.3.4.3.' }, seq: '____aabaaabaaaba' },
    { inst: 'bas', vol: 0.28, oct: -1, pat: { a: '0...3...0...3...', b: '4...1...3...3...' }, seq: 'abababababababab' },
    { inst: 'kendang', vol: 0.26, pat: { a: 'o...t...o...t.t.', b: 'o...t.t.o.t.tttt' }, seq: 'aaabaaabaaabaaab' },
    { inst: 'tepuk', vol: 0.09, pat: { a: '....x.......x...' }, seq: '________aaaaaaaa' },
  ] },
  'nasional-malam': { name: 'Lampu Stadion', bpm: 108, root: 220, scale: SLENDRO, parts: [
    GONG,
    { inst: 'bas', vol: 0.3, oct: -1, pat: { a: '0..0..0.0..0..2.', b: '3..3..3.3..3..2.', c: '4..4..4.3..3..3.' }, seq: 'aabaaabaacbaacba' },
    { inst: 'brass', vol: 0.12, oct: 1, pat: { a: '0-----..2-3-....', b: '3-----..2-0-....', c: '5-----..4-3-----' }, seq: '____abab____cbcb' },
    { inst: 'bonang', vol: 0.08, oct: 1, pat: { a: '0.2.3.5.3.2.0.2.', b: '3.5.6.5.3.5.6.5.' }, seq: 'aaaa____aabaaaba' },
    { inst: 'kendang', vol: 0.28, pat: { a: 'o..o..t.o..o..t.', b: 'o..o..t.o.tot.tt' }, seq: 'aaabaaabaaabaaab' },
    { inst: 'marakas', vol: 0.05, pat: { a: 't.ttt.ttt.ttt.tt' }, seq: '____aaaaaaaaaaaa' },
  ] },
  gelora: { name: 'Sebelas Ribu Suara', bpm: 116, root: 196, scale: TERANG, parts: [
    { inst: 'kendang', vol: 0.34, pat: { a: 'o...o...o.o.o...', b: 'o.o.o.o.o.ttt.t.' }, seq: 'aaabaaabaaabaaab' },
    { inst: 'tepuk', vol: 0.12, pat: { a: 'x...x...x.x.x...' }, seq: '__aa__aa__aa__aa' },
    { inst: 'brass', vol: 0.14, oct: 1, pat: { a: '0---0---2-3-----', b: '4---3---2-0-----', c: '3---4---5-3-----' }, seq: '____abab____cbab' },
    { inst: 'bas', vol: 0.28, oct: -1, pat: { a: '0...0...0.0.3...', b: '4...4...3.3.1...' }, seq: 'aabbaabbaabbaabb' },
    { inst: 'saron', vol: 0.1, oct: 1, pat: { a: '0..2..3.4..3..2.' }, seq: '________aaaaaaaa' },
  ] },
  tegang: { name: 'Dua Out', bpm: 92, root: 147, scale: PELOG, parts: [
    { inst: 'gong', vol: 0.34, oct: -1, pat: { a: '0...............' }, seq: 'a_a_a_a_a_a_a_a_' },
    { inst: 'bas', vol: 0.34, pat: { a: '0.0...0.0.0...0.', b: '1.1...1.0.0...0.' }, seq: 'aabaaabaaabaaaba' },
    { inst: 'saron', vol: 0.13, oct: 1, pat: { a: '0.......1.......', b: '4.......3...1...', c: '5...4...3...1...' }, seq: '____abab__acabac' },
    { inst: 'suling', vol: 0.09, oct: 1, pat: { a: '3---------------', b: '4-------3-------' }, seq: '________abab__ab' },
    { inst: 'kendang', vol: 0.24, pat: { a: 'o..t..o...t.o...', b: 'o..t..o.tto.tttt' }, seq: '__abaaabaaabaaab' },
  ] },
}
export const loopSec = (t: Track): number => (16 * 4 * 60) / t.bpm
export const pitchOf = (t: Track, n: number, oct = 0): number => t.root * t.scale[n % 5]! * 2 ** (Math.floor(n / 5) + oct)

function drawPart(t: Track, p: Part): void {
  const step = 60 / t.bpm / 4
  ;[...p.seq].forEach((key, bar) => {
    const pat = key === '_' ? '' : p.pat[key]!
    for (let i = 0; i < pat.length; i++) {
      const c = pat[i]!; if (c === '.' || c === '-') continue
      let n = 1; while (pat[i + n] === '-') n++
      // Ketukan kuat sedikit lebih keras, dan pola tidak persis kaku.
      const at = (bar * 16 + i) * step, v = p.vol * (i % 8 === 0 ? 1.12 : i % 4 === 0 ? 1 : 0.84), dur = n * step, f = c >= '0' && c <= '9' ? pitchOf(t, Number(c), p.oct) : 0
      if (p.inst === 'saron') saron(f, v, at, 0.75)
      else if (p.inst === 'bonang') saron(f, v, at, 0.28)
      else if (p.inst === 'gong') gong(f, 3, v, at)
      else if (p.inst === 'suling') suling(f, dur * 1.08, v, at)
      else if (p.inst === 'angklung') angklung(f, dur, v, at)
      else if (p.inst === 'brass') brass(f, dur * 0.95, v, at)
      else if (p.inst === 'bas') { tone(f, f * 0.995, 0.42, v, 'triangle', at); tone(f * 2, f * 2, 0.16, v * 0.25, 'sine', at) }
      else if (p.inst === 'kendang') kendang(v * (c === 't' ? 0.6 : 1), at, c === 't' ? 260 : 125)
      else if (p.inst === 'rebana') { kendang(v * (c === 't' ? 0.5 : 0.9), at, c === 't' ? 330 : 165); if (c === 't') noise(5200, 1.2, 0.07, v * 0.35, 'highpass', 4200, 0.002, at) }
      else if (p.inst === 'tepuk') clap(v, at)
      else noise(6200, 1, 0.045, v, 'highpass', 5200, 0.004, at)
    }
  })
}
/** Musik lebih pelan daripada bunyi bat; angkanya keras rata-rata dalam dB. */
export const TRACK_DB = -32, BED_DB = -27
export const renderTrack = (id: TrackId): Promise<AudioBuffer> => { const t = TRACKS[id]; return recordLoop(() => t.parts.forEach((p) => drawPart(t, p)), loopSec(t), 3, TRACK_DB) }

// ---------- Suasana stadion ----------
export const BED = { loop: 20, tail: 2 } as const
/** `people` 0..1 adalah padatnya penonton. `place` menambah bunyi alam atau kota di sekitarnya. */
const BEDS: Record<Place, { people: number; place: () => void }> = {
  festival: { people: 0.22, place: () => { crickets(4300, 0.2, 11); wash(500, 0.5, 0.05, BED.loop, BED.tail, 'lowpass', 0.1, 0.4) } },
  candi: { people: 0.24, place: () => { crickets(3100, 0.1, 23); fire(); wash(200, 0.6, 0.16, BED.loop, BED.tail, 'lowpass', 0.05, 0.4) } },
  pelabuhan: { people: 0.3, place: () => { wash(420, 0.4, 0.4, BED.loop, BED.tail, 'lowpass', 0.15, 0.75); wash(1900, 0.6, 0.07, BED.loop, BED.tail, 'bandpass', 0.15, 0.9) } },
  'nasional-siang': { people: 0.8, place: () => { const r = stream(9, 'visual'); for (let i = 0; i < 26; i++) clap(0.12 + r() * 0.12, r() * BED.loop, 3); for (let i = 0; i < 9; i++) { const at = r() * BED.loop; tone(2700, 3300, 0.09, 0.09, 'sine', at); tone(3200, 2800, 0.09, 0.08, 'sine', at + 0.14) } } },
  'nasional-malam': { people: 0.85, place: () => { wash(120, 0.9, 0.5, BED.loop, BED.tail, 'lowpass', 0.1, 0.3); for (const f of [100, 200, 300]) hum(f, 0.05) } },
  gelora: { people: 1, place: () => { const r = stream(5, 'visual'); for (let i = 0; i < 20; i++) { const v = 0.5 + r() * 0.15; kendang(v, i, 85); clap(v * 0.3, i, 5); if (i % 4 === 3) kendang(v, i + 0.5, 85) } } },
}
function crickets(f: number, vol: number, seed: number): void { const r = stream(seed, 'visual'); for (let i = 0; i < 34; i++) { const at = r() * BED.loop, k = f * (0.94 + r() * 0.12), v = vol * (0.4 + r() * 0.6); for (let j = 0; j < 5; j++) tone(k, k, 0.035, v, 'sine', at + j * 0.05) } }
/** Dengung lampu sorot. Frekuensinya kelipatan bulat putaran, jadi tidak ada klik di sambungan. */
function hum(f: number, vol: number): void { for (let i = 0; i < BED.loop / 2; i++) waver(f, f, 3.6, vol, 1, 0.4, 'triangle', i * 2) }
function fire(): void { wash(700, 0.4, 0.12, BED.loop, BED.tail, 'lowpass', 0.6, 0.3); for (let i = 0; i < 8; i++) crackle(7, 2.4, 0.2, i * 2.5) }
function murmur(people: number, seed: number): void {
  const { loop, tail } = BED, r = stream(seed, 'visual')
  wash(480, 0.7, 0.3 * people, loop, tail, 'bandpass', 0.1, 0.18); wash(1050, 0.8, 0.15 * people, loop, tail, 'bandpass', 0.15, 0.22); wash(240, 0.7, 0.2 * people, loop, tail, 'bandpass', 0.05, 0.15)
  // Obrolan: suku kata pendek dari banyak orang yang bertumpuk.
  for (let i = 0; i < 90 + 170 * people; i++) { const f = 105 + r() * 175; voice(f, f * (0.85 + r() * 0.3), 450 + r() * 1100, 0.12 + r() * 0.26, (0.1 + r() * 0.1) * (0.5 + people * 0.4), r() * loop, 0.3) }
}
export const renderBed = (id: Place): Promise<AudioBuffer> => recordLoop(() => { murmur(BEDS[id].people, id.length * 7 + 1); BEDS[id].place() }, BED.loop, BED.tail, BED_DB)

/** Bunyi khas yang muncul sesekali. `beat` menandai bunyi berirama, yang disimpan untuk saat tidak memukul. */
export const DETAILS: Record<Place, Array<{ name: string; beat?: boolean; play: () => void }>> = {
  festival: [
    { name: 'lonceng', play: () => [0, 2, 3].forEach((n, i) => saron(1047 * SLENDRO[n]!, 0.06, i * 0.24, 0.9)) },
    { name: 'katak', play: () => [0, 0.3, 0.75].forEach((d) => voice(190, 150, 700, 0.18, 0.16, d, 0.2)) },
    { name: 'angklung jauh', beat: true, play: () => [0, 2, 3, 2].forEach((n, i) => angklung(587 * SLENDRO[n]!, 0.22, 0.05, i * 0.3)) },
  ],
  candi: [
    { name: 'genta', play: () => { saron(523, 0.09, 0, 1.8); saron(526, 0.07, 0.02, 1.8) } },
    { name: 'burung malam', play: () => { waver(620, 560, 0.4, 0.09, 4, 8); waver(560, 520, 0.6, 0.09, 4, 8, 'sine', 0.55) } },
    { name: 'gong jauh', play: () => gong(82, 2.6, 0.14) },
  ],
  pelabuhan: [
    { name: 'camar', play: () => [0, 0.32, 0.6].forEach((d) => { waver(1500, 950, 0.26, 0.08, 14, 60, 'triangle', d) }) },
    { name: 'kapal', play: () => { for (const f of [98, 123.5]) { voice(f, f * 0.99, 330, 1.9, 0.2, 0, 0.18); tone(f, f, 1.8, 0.07, 'triangle') } } },
    { name: 'tali kapal', play: () => [0, 0.5].forEach((d) => { voice(140, 95, 900, 0.4, 0.07, d, 0.4); noise(900, 5, 0.3, 0.05, 'bandpass', 500, 0.1, d) }) },
  ],
  'nasional-siang': [
    { name: 'burung', play: () => [0, 0.14, 0.28, 0.6, 0.72].forEach((d, i) => tone(2600 + (i % 2) * 500, 3300 - (i % 3) * 300, 0.09, 0.05, 'sine', d)) },
    { name: 'pedagang', play: () => { voice(230, 330, 900, 0.3, 0.16, 0, 0.2); voice(330, 220, 1200, 0.5, 0.16, 0.34, 0.2) } },
    { name: 'tepuk irama', beat: true, play: () => [0, 0.5, 1, 1.25, 1.5].forEach((d) => clap(0.13, d, 6)) },
  ],
  'nasional-malam': [
    { name: 'peluit', play: () => { waver(2300, 2350, 0.3, 0.05, 28, 90, 'triangle'); waver(2300, 2200, 0.5, 0.05, 28, 90, 'triangle', 0.4) } },
    { name: 'terompet', beat: true, play: () => [262, 330, 392, 523].forEach((f, i) => brass(f, i === 3 ? 0.6 : 0.16, 0.13, i * 0.19)) },
    { name: 'tepuk irama', beat: true, play: () => [0, 0.45, 0.9, 1.12, 1.35].forEach((d) => clap(0.14, d, 7)) },
  ],
  gelora: [
    { name: 'teriakan', play: () => [0, 0.05, 0.12].forEach((d, i) => voice(260 + i * 60, 340 + i * 60, 900 + i * 200, 0.7, 0.12, d, 0.2)) },
    { name: 'nyanyian', beat: true, play: () => [0, 0, 2, 3].forEach((n, i) => { for (const k of [0.5, 1, 1.01, 1.5]) voice(196 * TERANG[n]! * k, 196 * TERANG[n]! * k, 760, 0.44, 0.09, i * 0.46, 0.25) }) },
    { name: 'bedug', beat: true, play: () => [0, 0.5, 1, 1.25, 1.5].forEach((d) => { kendang(0.3, d, 80); clap(0.1, d, 6) }) },
  ],
}
