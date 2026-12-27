import type { BoostId, UltKind } from '../core/power'
import type { PitchJurus } from '../core/types'

import { into, clap, crackle, gong, kendang, noise, run, saron, tone, voice, waver, angklung, brass, suling, PELOG, SLENDRO } from './synth'
import { DETAILS, renderBed, renderTrack, type Place, type TrackId } from './soundtrack'

/** Efek suara asli yang disintesis dengan WebAudio. Mulai setelah interaksi pertama. */
export type JurusSound = 'siap' | 'balas' | 'bintang' | `pasang-${BoostId}` | `pukul-${UltKind}` | `lawan-${PitchJurus}` | `lempar-${PitchJurus}`
export type CrowdSound = 'sorak' | 'sorak-tamu' | 'desah' | 'tepuk' | 'menang' | 'kalah' | `hr-${Place}`
export type Sound = 'pitch' | 'mitt' | 'whiff' | 'tick' | 'good' | 'perfect' | 'cheer' | 'groan' | 'ui' | 'lamp' | 'step' | CrowdSound | JurusSound
let live: AudioContext | null = null, mix: Mix | null = null, muted = false, held = false
interface Mix { ac: BaseAudioContext; all: GainNode; sfx: GainNode; music: GainNode; duck: GainNode; crowd: GainNode; bed: GainNode }
/** Pilihan volume 0..3 di pengaturan: mati, pelan, sedang, keras. */
export type Vol = 0 | 1 | 2 | 3
const VOL = [0, 0.5, 1, 1.7] as const
const vol: { music: Vol; crowd: Vol } = { music: 2, crowd: 2 }

/** Efek, musik, dan penonton punya saluran sendiri. Pembatas bersama mencegah suara pecah saat bertumpuk. */
function connect(ac: BaseAudioContext): Mix {
  const node = (v: number): GainNode => { const g = ac.createGain(); g.gain.value = v; return g }
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.16
  const m: Mix = { ac, all: node(muted ? 0 : 0.8), sfx: node(0.5), music: node(VOL[vol.music]), duck: node(1), crowd: node(0.5 * VOL[vol.crowd]), bed: node(0) }
  m.sfx.connect(lim); m.duck.connect(m.music).connect(lim); m.bed.connect(m.crowd).connect(lim); lim.connect(m.all).connect(ac.destination)
  return m
}
export function unlockAudio(): void {
  if (!live) { try { live = new AudioContext(); mix = connect(live) } catch { live = null; return }; applyScene() }
  if (live.state === 'suspended' && !held) void live.resume()
}
/** Rekam bunyi (atau tumpukan bunyi) tanpa pengeras suara, untuk memeriksa kerasnya. */
export async function renderSound(s: Sound | Sound[], seconds = 2.6): Promise<Float32Array> {
  const back = [mix, muted] as const, off = new OfflineAudioContext(1, 44100 * seconds, 44100)
  muted = false; mix = connect(off); for (const q of [s].flat()) play(q, 1); [mix, muted] = back
  return (await off.startRendering()).getChannelData(0)
}
export function setMuted(m: boolean): void { muted = m; if (mix) mix.all.gain.value = m ? 0 : 0.8; applyScene() }
/** Bekukan semua bunyi. Klik di jendela jeda tidak boleh menghidupkannya lagi. */
export function suspendAudio(on: boolean): void { held = on; if (live) void (on ? live.suspend() : live.resume()) }
const glide = (g: GainNode, to: number, sec: number): void => { const t = g.context.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(to, t, sec / 3) }

// ---------- Musik dan suasana ----------
export interface Scene { track: TrackId | null; place: Place; crowd: number; home: boolean }
interface Playing { key: string; gain: GainNode; stop: (sec: number) => void }
let scene: Scene | null = null, focus = false
const playing: { music: Playing | null; bed: Playing | null } = { music: null, bed: null }
const cache = new Map<string, Promise<AudioBuffer>>()
/** Rekaman putaran dibuat sekali, lalu lima yang terakhir dipakai disimpan. */
function loopOf(key: string, make: () => Promise<AudioBuffer>): Promise<AudioBuffer> {
  const p = cache.get(key) ?? make(); cache.delete(key); cache.set(key, p)
  if (cache.size > 5) cache.delete(cache.keys().next().value!)
  return p
}
function layer(slot: 'music' | 'bed', key: string | null, make: () => Promise<AudioBuffer>, wait: number): void {
  if ((playing[slot]?.key ?? null) === key) return
  playing[slot]?.stop(1.1); playing[slot] = null
  if (!key || !mix) return
  const m = mix, gain = m.ac.createGain(), sources: AudioBufferSourceNode[] = []; gain.gain.value = 0; gain.connect(slot === 'music' ? m.duck : m.bed)
  let gone = false
  const me: Playing = playing[slot] = { key, gain, stop: (sec) => { gone = true; glide(gain, 0, sec); for (const s of sources) s.stop(m.ac.currentTime + sec * 1.6); if (!sources.length) gain.disconnect() } }
  loopOf(key, make).then((buf) => {
    if (gone) return
    // Suasana diputar dua kali dengan selisih setengah putaran di kiri dan kanan agar terasa mengelilingi.
    for (const pan of slot === 'music' ? [0] : [-0.8, 0.8]) {
      const s = m.ac.createBufferSource(), p = m.ac.createStereoPanner(); s.buffer = buf; s.loop = true; p.pan.value = pan
      s.connect(p).connect(gain); s.start(m.ac.currentTime + wait, pan > 0 ? buf.duration / 2 : 0); sources.push(s)
    }
    gain.gain.setTargetAtTime(1, m.ac.currentTime + wait, 0.5)
  }, () => { if (playing[slot] === me) playing[slot] = null })
}
function applyScene(wait = 0): void {
  if (!mix || !scene) return
  const s = scene, on = !muted
  layer('music', on && vol.music ? s.track : null, () => renderTrack(s.track!), wait)
  layer('bed', on && vol.crowd ? `suasana-${s.place}` : null, () => renderBed(s.place), 0)
  glide(mix.bed, s.crowd * (focus ? 0.65 : 1), 0.8)
}
/** Apa yang sedang diputar, untuk pemeriksaan. */
export const nowPlaying = (): { music: string | null; bed: string | null; crowd: number; home: boolean | null; focus: boolean; state: string } => ({ music: playing.music?.key ?? null, bed: playing.bed?.key ?? null, crowd: scene?.crowd ?? 0, home: scene?.home ?? null, focus, state: live?.state ?? 'belum' })
/** Tentukan lagu, stadion, dan ramainya penonton. Lagu yang sama terus berjalan tanpa diulang. */
export function setScene(s: Scene, wait = 0): void { scene = s; applyScene(wait) }
/** Saat pitcher bersiap dan bola terbang, musik dan penonton mereda supaya bunyi lemparan jelas. */
export function setFocus(on: boolean): void { if (focus === on) return; focus = on; if (mix) { glide(mix.duck, on ? 0.42 : 1, on ? 0.25 : 0.7); if (scene) glide(mix.bed, scene.crowd * (on ? 0.65 : 1), 0.5) } }
export function setVolumes(music: Vol, crowd: Vol): void { vol.music = music; vol.crowd = crowd; if (mix) { glide(mix.music, VOL[music], 0.2); glide(mix.crowd, 0.5 * VOL[crowd], 0.2) } applyScene() }
/** Bunyi khas stadion sesekali, dipanggil tiap detik. Yang berirama hanya muncul di luar giliran memukul. */
let nextDetail = 6
export function tickAmbience(batting: boolean): void {
  if (!live || !mix || !scene || muted || held || !vol.crowd || live.state !== 'running' || --nextDetail > 0) return
  nextDetail = 7 + Math.floor(Math.random() * 9)
  const list = DETAILS[scene.place].filter((d) => !batting || !d.beat), d = list[Math.floor(Math.random() * list.length)]
  if (!d || focus) return
  const pan = live.createStereoPanner(), g = live.createGain(); pan.pan.value = Math.random() * 1.4 - 0.7; g.gain.value = 0.3 + 0.7 * scene.crowd; g.connect(pan).connect(mix.crowd)
  into(live, g, d.play)
}
/** Reaksi penonton terhadap pemukul kita. Di kandang mereka mendukung, di tandang mereka mendukung lawan. */
export function react(to: 'hr' | 'hit' | 'jalan' | 'gagal'): void {
  const home = scene?.home ?? true
  if (to === 'gagal') play(home ? 'desah' : 'sorak', home ? 1 : 0.35)
  else if (!home) { play('sorak-tamu', to === 'hr' ? 1 : 0.6); if (to !== 'jalan') play('desah', 0.6) }
  else if (to === 'jalan') play('tepuk')
  else { play('sorak', to === 'hr' ? 1 : 0.6); if (to === 'hr') play(`hr-${scene?.place ?? 'festival'}`) }
}

function jurus(s: Sound): boolean {
  switch (s) {
    case 'siap': run(SLENDRO, 523, [0, 2, 5], 0.09, 0.26, 0, 0.6); gong(196, 0.9, 0.16, 0.18); return true
    case 'balas': run(SLENDRO, 587, [0, 3, 5, 8], 0.055, 0.26, 0.03, 0.5); noise(5200, 1.5, 0.22, 0.4, 'highpass', 2600, 0.002); return true
    case 'bintang': kendang(0.55); kendang(0.55, 0.13, 180); gong(131, 0.9, 0.3, 0.26); return true
    // Bantuan kecil: singkat supaya tidak menutupi ancang-ancang.
    case 'pasang-fokus': run(SLENDRO, 659, [0, 3], 0.11, 0.24, 0, 0.6); waver(1318, 1318, 0.5, 0.05, 6, 9, 'sine', 0.1); return true
    case 'pasang-tenaga': kendang(0.7); kendang(0.8, 0.12, 120); noise(300, 0.7, 0.4, 0.3, 'bandpass', 1100, 0.12, 0.05); return true
    case 'pasang-lari': run(SLENDRO, 587, [0, 1, 2, 3, 5], 0.042, 0.2, 0, 0.25); noise(900, 0.9, 0.3, 0.3, 'bandpass', 3600, 0.16); return true
    // Pembuka jurus: berlangsung selama tokoh melintas.
    case 'pasang-ult-kuat': [0, 0.13, 0.24, 0.33, 0.4, 0.46].forEach((d, i) => kendang(0.4 + i * 0.07, d, 130 + i * 9)); noise(220, 0.6, 0.75, 0.5, 'bandpass', 1500, 0.45); gong(98, 1.5, 0.5, 0.54); noise(500, 0.5, 0.7, 0.35, 'lowpass', 180, 0.01, 0.54); return true
    case 'pasang-ult-jeli': run(SLENDRO, 440, [0, 2, 3, 5, 7, 8], 0.085, 0.22, 0, 0.8); gong(220, 1.4, 0.26, 0.54); waver(880, 880, 0.9, 0.07, 5, 7, 'sine', 0.5); return true
    case 'pasang-ult-kilat': crackle(12, 0.42, 0.4); run(SLENDRO, 523, [0, 1, 2, 3, 4, 5, 6, 7], 0.034, 0.17, 0.16, 0.2); noise(3000, 0.6, 0.14, 0.9, 'highpass', 1500, 0.002, 0.5); noise(260, 0.6, 0.9, 0.7, 'lowpass', 60, 0.02, 0.53); gong(147, 1, 0.24, 0.52); return true
    // Kontak dengan jurus, ditumpuk di atas bunyi bat.
    case 'pukul-kuat': tone(120, 34, 0.55, 0.9); noise(1400, 0.5, 0.5, 0.8, 'lowpass', 120, 0.003); gong(82, 1.3, 0.4, 0.02); return true
    case 'pukul-jeli': [0, 3, 5].forEach((n) => saron(698 * SLENDRO[n]!, 0.3, 0, 1)); waver(1396, 1396, 0.7, 0.08, 7, 10); gong(175, 1, 0.24); return true
    case 'pukul-kilat': noise(3600, 0.5, 0.16, 1.1, 'highpass', 1200, 0.002); crackle(7, 0.3, 0.45, 0.04); noise(320, 0.6, 1, 0.9, 'lowpass', 55, 0.015, 0.05); return true
    // Peringatan pitcher lawan memakai nada yang lebih rendah dan gelap daripada jurus sendiri.
    case 'lawan-api': gong(73, 1.5, 0.5); run(PELOG, 147, [4, 3, 1, 0], 0.13, 0.26, 0.06, 0.4); noise(260, 0.6, 0.9, 0.5, 'bandpass', 1300, 0.5); return true
    case 'lawan-gaib': gong(69, 1.5, 0.32); waver(587, 294, 1.1, 0.24, 5.5, 22); waver(622, 311, 1.1, 0.14, 4.3, 26, 'sine', 0.06); noise(1800, 3, 1, 0.16, 'bandpass', 500, 0.5); return true
    case 'lawan-liuk': gong(82, 1.4, 0.34); waver(196, 392, 0.9, 0.26, 7, 70, 'triangle'); run(PELOG, 294, [0, 1, 0, 3], 0.12, 0.2, 0.16, 0.3); return true
    case 'lempar-api': noise(380, 0.6, 0.52, 0.75, 'bandpass', 1700, 0.05); noise(140, 0.7, 0.5, 0.7, 'lowpass', 260, 0.08); crackle(8, 0.44, 0.22); return true
    case 'lempar-gaib': noise(700, 0.8, 0.2, 0.16, 'bandpass', 1900); waver(880, 440, 0.62, 0.16, 6, 30); noise(2400, 4, 0.6, 0.12, 'bandpass', 900, 0.2); return true
    case 'lempar-liuk': noise(700, 0.8, 0.28, 0.16, 'bandpass', 1900); waver(420, 520, 0.74, 0.22, 5.4, 150, 'triangle'); return true
    default: return false
  }
}
const CROWD = new Set<Sound>(['sorak', 'sorak-tamu', 'desah', 'tepuk', 'hr-festival', 'hr-candi', 'hr-pelabuhan', 'hr-nasional-siang', 'hr-nasional-malam', 'hr-gelora'])
/** Kerumunan berteriak: banyak suara dengan nada dan waktu mulai yang berbeda. */
const yell = (n: number, base: number, rise: number, dur: number, v: number): void => { for (let i = 0; i < n; i++) { const k = (i * 0.618) % 1, f = base * (0.75 + k * 0.9) * (i % 3 ? 1 : 1.7); voice(f, f * rise, 620 + ((i * 337) % 900), dur * (0.7 + k * 0.5), v, ((i * 0.382) % 1) * 0.22, 0.22) } }
const applause = (sec: number, v: number, from = 0): void => { for (let i = 0; i < sec * 26; i++) { const k = (i * 0.618) % 1; noise(1300 + ((i * 433) % 1700), 1.3, 0.05, v * (0.5 + k * 0.5) * Math.sin(Math.PI * Math.min(1, 0.15 + (i / (sec * 26)) * 0.85)), 'bandpass', 1000, 0.002, from + (i + k) / 26) } }
function stands(s: Sound): boolean {
  switch (s) {
    case 'sorak': yell(16, 230, 1.35, 1.5, 0.2); noise(900, 0.6, 2, 0.5, 'bandpass', 1400, 0.22); noise(2100, 1, 1.6, 0.2, 'bandpass', 1700, 0.3); applause(2, 0.35, 0.25); return true
    case 'sorak-tamu': yell(6, 250, 1.3, 1, 0.2); noise(1000, 1, 1.1, 0.14, 'bandpass', 1300, 0.18); applause(1, 0.25, 0.2); return true
    case 'desah': yell(12, 210, 0.68, 1.15, 0.2); noise(520, 0.8, 1.1, 0.32, 'bandpass', 260, 0.14); return true
    case 'tepuk': applause(1.5, 0.6); return true
    // Tanda home run khas tiap stadion.
    case 'hr-festival': [0, 2, 3, 5].forEach((n, i) => angklung(523 * SLENDRO[n]!, i === 3 ? 0.7 : 0.16, 0.2, 0.15 + i * 0.17)); return true
    case 'hr-candi': gong(65, 2.2, 0.6, 0.1); [0, 0.16, 0.32, 0.44, 0.54, 0.62, 0.68].forEach((d) => kendang(0.4, 0.2 + d, 120)); return true
    case 'hr-pelabuhan': for (const f of [110, 138.6, 165]) { voice(f, f * 0.99, 420, 1.7, 0.4, 0.1, 0.12); tone(f, f, 1.6, 0.14, 'triangle', 0.1) } return true
    case 'hr-nasional-siang': [0, 0.14, 0.28, 0.46].forEach((d, i) => brass([392, 392, 523, 659][i]!, i === 3 ? 0.8 : 0.13, 0.36, 0.1 + d)); return true
    case 'hr-nasional-malam': [0, 0.2, 0.4].forEach((d) => brass(330, 0.16, 0.36, 0.1 + d)); brass(494, 0.9, 0.4, 0.7); [0, 0.2, 0.4, 0.6].forEach((d) => kendang(0.6, 0.1 + d, 95)); return true
    case 'hr-gelora': [0, 0.18, 0.36, 0.45, 0.54, 0.72].forEach((d) => { kendang(0.75, 0.1 + d, 90); clap(0.3, 0.1 + d) }); brass(262, 0.9, 0.35, 0.9); return true
    // Penutup laga.
    case 'menang': [0, 2, 3, 5, 3, 5, 7].forEach((n, i) => { const at = [0, 0.16, 0.32, 0.48, 0.72, 0.84, 0.96][i]!; saron(392 * SLENDRO[n]!, 0.3, at, 0.7); brass(196 * SLENDRO[n]!, i === 6 ? 1.1 : 0.2, 0.16, at) }); [0, 0.48, 0.96].forEach((d) => kendang(0.5, d, 110)); gong(98, 2, 0.4, 0.96); return true
    case 'kalah': [4, 3, 1, 0].forEach((n, i) => suling(330 * PELOG[n]!, i === 3 ? 1.3 : 0.42, 0.22, i * 0.36)); gong(82, 1.9, 0.3, 1.08); return true
    default: return false
  }
}
/** Penguat tiap bunyi, disetel dari pengukuran renderSound. */
const LEVEL: Partial<Record<Sound, number>> = { pitch: 14, mitt: 3.9, whiff: 4.2, tick: 10, good: 6, perfect: 4.6, cheer: 1.7, groan: 3.6, ui: 7.9, lamp: 1.7, step: 42, siap: 0.63, balas: 1.1, bintang: 0.54, 'pasang-fokus': 0.97, 'pasang-tenaga': 0.66, 'pasang-lari': 1, 'pasang-ult-kuat': 0.45, 'pasang-ult-jeli': 0.77, 'pasang-ult-kilat': 0.82, 'pukul-kuat': 0.68, 'pukul-jeli': 1, 'pukul-kilat': 3.8, 'lawan-api': 0.6, 'lawan-gaib': 0.82, 'lawan-liuk': 0.8, 'lempar-api': 2, 'lempar-gaib': 1.1, 'lempar-liuk': 0.93, sorak: 1.5, 'sorak-tamu': 1.6, desah: 1.4, tepuk: 3.1, menang: 0.39, kalah: 0.5, 'hr-festival': 3.6, 'hr-candi': 0.32, 'hr-pelabuhan': 1.3, 'hr-nasional-siang': 2.6, 'hr-nasional-malam': 1.2, 'hr-gelora': 1 }
/** `power` 0..1 menguatkan bunyi kontak sesuai kecepatan bola. */
export function play(s: Sound, power = 0.5): void {
  if (!mix || muted) return
  const people = CROWD.has(s), g = mix.ac.createGain()
  if (people && !vol.crowd) return
  // Tiap bunyi punya penguat sendiri supaya kerasnya seimbang.
  g.gain.value = (LEVEL[s] ?? 1) * (people ? power : 1); g.connect(people ? mix.crowd : mix.sfx)
  into(mix.ac, g, () => { if (!jurus(s) && !stands(s)) basic(s, power) })
}
function basic(s: Sound, power: number): void {
  switch (s) {
    case 'pitch': noise(700, 0.8, 0.28, 0.16, 'bandpass', 1900); break
    case 'mitt': noise(420, 1.2, 0.09, 0.9, 'lowpass', 160); tone(150, 70, 0.1, 0.55); break
    case 'whiff': noise(500, 1.5, 0.2, 0.4, 'bandpass', 2600, 0.05); break
    case 'tick': tone(1700, 900, 0.05, 0.3, 'triangle'); noise(3200, 2, 0.04, 0.35); break
    case 'good': noise(1700, 0.9, 0.07, 0.8); tone(520, 190, 0.1, 0.45 + power * 0.3, 'triangle'); break
    case 'perfect': noise(2300, 0.7, 0.1, 1.1); tone(760, 210, 0.16, 0.6 + power * 0.4, 'triangle'); tone(1520, 480, 0.09, 0.3, 'square'); break
    case 'cheer': noise(900, 0.6, 1.7, 0.42, 'bandpass', 1300, 0.25); noise(1800, 1, 1.3, 0.18, 'bandpass', 1500, 0.3); break
    case 'groan': noise(420, 0.9, 0.8, 0.24, 'bandpass', 240, 0.12); break
    case 'ui': tone(620, 880, 0.06, 0.16, 'triangle'); break
    case 'lamp': tone(660, 660, 0.16, 0.25, 'triangle'); tone(990, 990, 0.3, 0.22, 'triangle', 0.09); break
    case 'step': noise(260, 1, 0.05, 0.4, 'lowpass', 120); break
  }
}
