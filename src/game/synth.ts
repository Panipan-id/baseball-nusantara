/** Alat musik dan bunyi dasar yang disintesis. `rig` menunjuk ke konteks dan saluran yang sedang dipakai. */
export const rig: { ac: BaseAudioContext | null; bus: AudioNode | null; noise: AudioBuffer | null; /** Potongan rekaman yang sedang digambar. `null` berarti bunyi langsung. */ cut: { from: number; to: number } | 'desau' | null } = { ac: null, bus: null, noise: null, cut: null }
/** Waktu mulai di konteks sekarang, atau `null` bila bunyi ini milik potongan lain. */
function startAt(delay: number): number | null { const c = rig.cut; if (!c) return rig.ac!.currentTime + delay; return c === 'desau' || delay < c.from || delay >= c.to ? null : delay - c.from }
let white: AudioBuffer | null = null
function whiteNoise(): AudioBuffer {
  if (white) return white
  white = new AudioBuffer({ length: 44100 * 6, sampleRate: 44100 })
  const d = white.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return white
}
/** Arahkan semua alat ke satu saluran selama `draw` berjalan. */
export function into(ac: BaseAudioContext, bus: AudioNode, draw: () => void, cut: typeof rig.cut = null): void {
  const back = { ...rig }; Object.assign(rig, { ac, bus, noise: whiteNoise(), cut })
  try { draw() } finally { Object.assign(rig, back) }
}
/** Penguat yang mulai dari senyap. Nilai bawaan 1 bisa lolos satu sampel sebelum pudarnya berlaku dan terdengar sebagai klik. */
const silent = (ac: BaseAudioContext): GainNode => new GainNode(ac, { gain: 0 })
const CUT = 2.5
/** Rekam putaran tanpa sambungan: ekor yang melewati akhir putaran dilipat ke awalnya. `db` adalah keras rata-rata hasilnya. */
export async function recordLoop(draw: () => void, loop: number, tail: number, db: number, rate = 32000): Promise<AudioBuffer> {
  const n = Math.round(loop * rate), out = new AudioBuffer({ length: n, sampleRate: rate }), d = out.getChannelData(0)
  // Direkam per potongan pendek: konteks yang memuat semua not sekaligus memproses setiap not sepanjang lagu.
  const one = async (cut: { from: number; to: number } | 'desau', from: number, sec: number): Promise<void> => {
    const off = new OfflineAudioContext(1, Math.ceil(sec * rate), rate); into(off, off.destination, draw, cut)
    const src = (await off.startRendering()).getChannelData(0), at = Math.round(from * rate)
    for (let i = 0; i < src.length; i++) d[(at + i) % n]! += src[i]!
  }
  await one('desau', 0, loop + tail)
  for (let from = 0; from < loop; from += CUT) await one({ from: Math.round(from * rate) / rate, to: from + CUT >= loop ? Infinity : Math.round((from + CUT) * rate) / rate }, Math.round(from * rate) / rate, Math.min(CUT, loop - from) + tail)
  let e = 0, peak = 0
  for (let i = 0; i < n; i++) { const v = d[i]!; e += v * v; peak = Math.max(peak, Math.abs(v)) }
  const k = Math.min(10 ** (db / 20) / Math.sqrt(e / n || 1), 0.9 / (peak || 1))
  for (let i = 0; i < n; i++) d[i]! *= k
  return out
}

export function noise(freq: number, q: number, dur: number, vol: number, type: BiquadFilterType = 'bandpass', to = freq, attack = 0.004, delay = 0): void {
  const { ac, bus, noise: noiseBuf } = rig
  if (!ac || !bus || !noiseBuf) return
  const t = startAt(delay)
  if (t == null) return
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = silent(ac)
  s.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * 4); s.stop(t + dur + 0.02)
}
export function tone(freq: number, to: number, dur: number, vol: number, type: OscillatorType = 'sine', delay = 0): void {
  const { ac, bus } = rig
  if (!ac || !bus) return
  const t = startAt(delay)
  if (t == null) return
  const o = ac.createOscillator(), g = silent(ac)
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.02)
}
/** Tangga nada lima nada bernuansa slendro dan pelog. */
export const SLENDRO = [1, 1.149, 1.32, 1.516, 1.741, 2, 2.298, 2.64, 3.03], PELOG = [1, 1.09, 1.2, 1.498, 1.587, 2]
/** Gong: nada dasar bergelombang dengan harmonik logam yang lebih cepat hilang. */
export function gong(f: number, dur: number, vol: number, delay = 0): void { [[1, 1], [1.007, 0.7], [2.02, 0.45], [2.76, 0.3], [4.07, 0.16]].forEach(([k, v]) => tone(f * k!, f * k! * 0.985, dur / Math.sqrt(k!), vol * v!, 'sine', delay)) }
/** Bilah saron: pukulan pendek dan jernih. */
export function saron(f: number, vol: number, delay = 0, dur = 0.5): void { tone(f, f, dur, vol, 'triangle', delay); tone(f * 2.76, f * 2.76, dur * 0.4, vol * 0.4, 'sine', delay); tone(f * 5.4, f * 5.4, dur * 0.16, vol * 0.25, 'sine', delay) }
export function kendang(vol: number, delay = 0, f = 150): void { tone(f, f * 0.42, 0.16, vol, 'sine', delay); noise(900, 1, 0.04, vol * 0.5, 'bandpass', 400, 0.002, delay) }
/** Nada yang bergetar naik turun, untuk suara gaib dan liukan. */
export function waver(from: number, to: number, dur: number, vol: number, rate: number, depth: number, type: OscillatorType = 'sine', delay = 0): void {
  const { ac, bus } = rig
  if (!ac || !bus) return
  const t = startAt(delay)
  if (t == null) return
  const o = ac.createOscillator(), l = ac.createOscillator(), m = ac.createGain(), g = silent(ac)
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); l.frequency.value = rate; m.gain.value = depth
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  l.connect(m).connect(o.frequency); o.connect(g).connect(bus); o.start(t); l.start(t); o.stop(t + dur + 0.02); l.stop(t + dur + 0.02)
}
export const crackle = (n: number, span: number, vol: number, delay = 0): void => { for (let i = 0; i < n; i++) noise(2600 + ((i * 1733) % 2600), 1.2, 0.03 + (i % 3) * 0.015, vol * (0.6 + (i % 2) * 0.4), 'highpass', 1800, 0.002, delay + (span * ((i * 0.618) % 1))) }
export const run = (scale: number[], base: number, notes: number[], gap: number, vol: number, delay = 0, dur = 0.4): void => notes.forEach((n, i) => saron(base * scale[n]!, vol, delay + i * gap, dur))


/** Desau terus-menerus sepanjang putaran, dengan silang pudar di sambungannya. */
export function wash(freq: number, q: number, vol: number, loop: number, tail: number, type: BiquadFilterType = 'bandpass', rate = 0, depth = 0): void {
  const { ac, bus, noise: buf } = rig
  if (!ac || !bus || !buf || (rig.cut && rig.cut !== 'desau')) return
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = silent(ac), m = ac.createGain(), n = 32
  s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q
  g.gain.setValueCurveAtTime(Float32Array.from({ length: n }, (_, i) => vol * Math.sqrt(i / (n - 1))), 0, tail)
  g.gain.setValueCurveAtTime(Float32Array.from({ length: n }, (_, i) => vol * Math.sqrt(1 - i / (n - 1))), loop, tail)
  // Ayunan keras memakai kelipatan bulat dari putaran supaya sambungannya tidak melompat.
  if (rate) { const l = ac.createOscillator(), d = ac.createGain(); l.frequency.value = Math.max(1, Math.round(rate * loop)) / loop; d.gain.value = depth; l.connect(d).connect(m.gain); l.start(0); l.stop(loop + tail) }
  s.connect(f).connect(g).connect(m).connect(bus); s.start(0, Math.random() * 4); s.stop(loop + tail)
}
/** Satu suara manusia sederhana: gelombang gergaji lewat satu rongga mulut. */
export function voice(from: number, to: number, mouth: number, dur: number, vol: number, delay = 0, attack = 0.3): void {
  const { ac, bus } = rig
  if (!ac || !bus) return
  const t = startAt(delay)
  if (t == null) return
  const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = silent(ac)
  o.type = 'sawtooth'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur)
  f.type = 'bandpass'; f.frequency.value = mouth; f.Q.value = 2.2
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(f).connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.02)
}
/** Tepukan banyak orang: beberapa letupan pendek yang tidak persis bersamaan. */
export function clap(vol: number, delay = 0, people = 4): void { for (let i = 0; i < people; i++) noise(1100 + ((i * 370) % 900), 1.1, 0.07, vol, 'bandpass', 900, 0.002, delay + ((i * 0.618) % 1) * 0.035) }
/** Suling: nada tiup dengan getar halus dan desah napas. */
export function suling(f: number, dur: number, vol: number, delay = 0): void { waver(f, f, dur, vol, 5.2, f * 0.006, 'sine', delay); waver(f * 2, f * 2, dur, vol * 0.16, 5.2, f * 0.012, 'sine', delay); noise(f * 2, 3, dur * 0.7, vol * 0.18, 'bandpass', f * 2, 0.03, delay) }
/** Angklung: bambu yang digoyang cepat. */
export function angklung(f: number, dur: number, vol: number, delay = 0): void { const n = Math.max(2, Math.round(dur / 0.062)); for (let i = 0; i < n; i++) { tone(f, f, 0.11, vol * (0.7 + 0.3 * ((i * 0.618) % 1)), 'triangle', delay + i * 0.062); tone(f * 2, f * 2, 0.06, vol * 0.3, 'sine', delay + i * 0.062) } }
/** Tiupan logam pendek untuk stadion besar. */
export function brass(f: number, dur: number, vol: number, delay = 0): void { for (const d of [1, 1.006]) voice(f * d, f * d, 1100, dur, vol, delay, 0.12); tone(f, f, dur, vol * 0.35, 'triangle', delay) }
