import type { Outcome } from '../core/match'
import { PITCH_NAME, inZone } from '../core/pitch'
import type { PitchType } from '../core/types'
import { $, asset, signed } from './dom'
import { lamps } from './hud'
import { lessonArt } from './settingArt'

export interface DrillStats { balls: number; right: number; contact: number; perfect: number }
export const newDrillStats = (): DrillStats => ({ balls: 0, right: 0, contact: 0, perfect: 0 })
const swung = (o: Outcome): boolean => o.verdict.delta != null
/** Keputusan benar: mengayun bola di dalam zona atau menahan bola di luar zona. */
export function countDrill(s: DrillStats, o: Outcome): DrillStats {
  const g = o.verdict.grade
  return { balls: s.balls + 1, right: s.right + Number(swung(o) === inZone(o.plan)), contact: s.contact + Number(g === 'PERFECT' || g === 'GOOD'), perfect: s.perfect + Number(g === 'PERFECT') }
}
/** Saran pelatih setelah satu bola. Arah koreksi selalu mengikuti selisih ayunan. */
export function coachTip(o: Outcome): string {
  const d = o.verdict.delta, g = o.verdict.grade
  if (!inZone(o.plan)) return d == null ? 'Bagus, bola luar memang dibiarkan.' : 'Itu bola luar. Tahan, biarkan jadi ball.'
  if (d == null) return 'Bola itu masuk kotak. Berani ayun!'
  if (g === 'PERFECT') return 'Pas sekali! Ingat ritme itu.'
  const early = d < 0
  if (g === 'GOOD') return early ? 'Sudah kena. Tunggu sekejap lagi.' : 'Sudah kena. Tekan sedikit lebih awal.'
  return early ? 'Terlalu cepat. Tunggu dua garis bertemu.' : 'Terlambat. Mulai tekan lebih awal.'
}

/** Lintasan tiap jenis lemparan dari tangan pitcher (kiri) ke plate (kanan). */
const PATH: Record<PitchType | 'acak' | 'jurus', string> = { jurus: 'M4 13C12 2 16 2 22 13S34 23 40 13', fastball: 'M4 10L40 13', changeup: 'M4 9Q28 9 40 17', curveball: 'M4 13Q20-3 40 20', slider: 'M4 10Q28 10 34 14T40 21', acak: 'M4 8L40 5M4 12L40 13M4 16L40 21' }
export const pitchIcon = (t: PitchType | 'acak' | 'jurus'): string => `<svg class="pitch-ico" viewBox="0 0 48 25" aria-hidden="true"><path d="${PATH[t]}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="${t === 'changeup' ? '1 5' : 'none'}"/>${t === 'acak' ? '' : `<circle cx="42" cy="${{ jurus: 13, fastball: 13, changeup: 18, curveball: 20.5, slider: 21 }[t]}" r="4" fill="#fff" stroke="#1d1526" stroke-width="1.8"/>`}</svg>`

export interface DrillCfg { type: PitchType | 'acak' | 'jurus'; loc: string; speed: number; seed: number }
/** Peta sasaran 5 × 5: sembilan titik di dalam zona dan empat di luar garis. */
const SPOTS: Array<[string, string, number, number]> = [['atas', 'Luar atas', 1, 3], ['0', 'Kiri atas', 2, 2], ['1', 'Atas', 2, 3], ['2', 'Kanan atas', 2, 4], ['kiri', 'Luar kiri', 3, 1], ['3', 'Kiri', 3, 2], ['4', 'Tengah', 3, 3], ['5', 'Kanan', 3, 4], ['kanan', 'Luar kanan', 3, 5], ['6', 'Kiri bawah', 4, 2], ['7', 'Bawah', 4, 3], ['8', 'Kanan bawah', 4, 4], ['bawah', 'Luar bawah', 5, 3]]
export function drillTools(c: DrillCfg, open: boolean, canRepeat: boolean): string {
  const b = (k: string, v: string | number, on: boolean, inner: string, extra = ''): string => `<button data-act="drill-set" data-k="${k}" data-v="${v}" aria-pressed="${on}" ${extra}>${inner}</button>`
  return `<details class="drill paper" ${open ? 'open' : ''}><summary>Atur lemparan</summary><div class="drill-form">
  <fieldset class="kinds"><legend>Jenis</legend>${(['acak', 'jurus', ...Object.keys(PITCH_NAME)] as Array<DrillCfg['type']>).map((t) => b('type', t, c.type === t, `${pitchIcon(t)}<span>${t === 'acak' ? 'Acak' : t === 'jurus' ? 'Jurus<i> lawan</i>' : PITCH_NAME[t]}</span>`)).join('')}</fieldset>
  <fieldset class="spots"><legend>Lokasi</legend><div>${SPOTS.map(([v, n, y, x]) => b('loc', v, c.loc === v, '', `class="${v.length > 1 ? 'out' : ''}" style="grid-area:${y}/${x}" aria-label="${n}" title="${n}"`)).join('')}</div>${b('loc', 'acak', c.loc === 'acak', 'Acak')}</fieldset>
  <fieldset class="tempo"><legend>Kecepatan</legend>${([[1.35, 'Lambat'], [1, 'Normal'], [0.88, 'Cepat']] as const).map(([v, l]) => b('speed', v, c.speed === v, l)).join('')}</fieldset>
  <label class="seed">Seed acak<input data-cfg="seed" type="number" min="0" max="999999" value="${c.seed}"></label></div></details>
  <div class="row"><button class="btn" data-act="repeat" ${canRepeat ? '' : 'disabled'}>Ulangi bola</button><button class="btn ghost" data-act="tutorial">Tutorial</button></div>`
}

const cell = (n: string, v: string): string => `<div class="cell"><span>${n}</span><b>${v}</b></div>`
const head = (img: string, small: string, name: string): string => `<div class="team up t0" style="--c:#1f5f9c"><img src="${asset(`people/${img}`)}" alt=""><div class="drill-name"><small>${small}</small><b>${name}</b></div></div>`
export function renderDrillBoard(balls: number, strikes: number, st: DrillStats): void {
  $('#board').className = 'board duel-board drill-board'
  $('#board').innerHTML = `${head('pelatih', 'Latihan', 'Bebas')}<div class="mid"><div class="count">${lamps('B', balls, 3, 'b')}${lamps('S', strikes, 2, 's')}</div></div>${cell('Bola', String(st.balls))}${cell('Zona benar', `${st.right}/${st.balls}`)}${cell('Kontak', String(st.contact))}${cell('Perfect', String(st.perfect))}`
}
export const STEP = ['Ayun', 'Tahan', 'Uji baca'] as const
/** `marks` berisi benar atau salahnya keputusan pada lima bola terakhir tutorial. */
export function renderTutorBoard(balls: number, strikes: number, step: number, marks: boolean[], total: number): void {
  $('#board').className = 'board duel-board drill-board'
  $('#board').innerHTML = `${head('pelatih', `Langkah ${step + 1} dari 3`, STEP[step]!)}<div class="mid"><div class="count">${lamps('B', balls, 3, 'b')}${lamps('S', strikes, 2, 's')}</div></div>${step < 2 ? `<ol class="steps">${STEP.map((n, i) => `<li class="${i < step ? 'done' : i === step ? 'now' : ''}">${i + 1}<span class="sr">${n}</span></li>`).join('')}</ol>` : `<div class="marks" role="img" aria-label="Bola ${marks.length} dari ${total}">${Array.from({ length: total }, (_, i) => `<i class="${marks[i] == null ? '' : marks[i] ? 'ok' : 'miss'} ${i === marks.length ? 'now' : ''}"></i>`).join('')}</div>`}`
}
export const bubble = (img: string, text: string): string => (text ? `<div class="sari"><img src="${asset(`people/${img}`)}" alt=""><p>${text}</p></div>` : '')

const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L19 7"/></svg>', CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
/** Petunjuk satu baris beserta peragaannya, sesuai langkah tutorial. */
export const lesson = (step: 0 | 1, text: string, more = ''): string => `<div class="sari lesson"><img src="${asset('people/sari-tunjuk')}" alt=""><div class="say"><span class="les-art">${lessonArt(step)}</span><p>${text}${more && `<small>${more}</small>`}${step === 0 ? '<span class="les-key"><kbd>Spasi</kbd><i>Ayun</i></span>' : ''}</p></div></div>`
/** Tanggapan setelah satu bola. Tanda benar atau salah selalu disertai kalimat. */
export const verdictBubble = (img: string, text: string, ok: boolean): string => `<div class="sari"><img src="${asset(`people/${img}`)}" alt=""><p class="${ok ? 'benar' : 'salah'}">${ok ? TICK : CROSS}<span>${text}</span></p></div>`

export interface TutorScore { right: number; total: number; marks: boolean[]; deltas: number[]; windows: { perfect: number; good: number; edge: number } }
export const median = (xs: number[]): number | null => { const d = [...xs].sort((a, b) => a - b), n = d.length; return n ? (n % 2 ? d[(n - 1) / 2]! : (d[n / 2 - 1]! + d[n / 2]!) / 2) : null }
/** Letak ayunan pada garis waktu dalam persen. Ayunan di luar batas berhenti di ujung garis. */
export const swingSpot = (delta: number, edge: number): number => 50 + 48 * Math.max(-1, Math.min(1, delta / edge))
export function tutorResult(t: TutorScore): string {
  const med = median(t.deltas), w = t.windows, band = (v: number): string => `left:${50 - (48 * v) / w.edge}%;width:${(96 * v) / w.edge}%`
  const line = med == null ? '<p class="swings-none">Belum ada ayunan di zona</p>' : `<div class="swings" aria-hidden="true"><i class="g" style="${band(w.good)}"></i><i class="p" style="${band(w.perfect)}"></i>${t.deltas.map((d) => `<b style="left:${swingSpot(d, w.edge)}%"></b>`).join('')}<u style="left:${swingSpot(med, w.edge)}%"></u></div><div class="swings-key"><span>Terlalu cepat</span><strong>${signed(med)} ms</strong><span>Terlambat</span></div>`
  return `<div class="tutor-end"><div class="stage-art"><div class="boom"></div><img src="${asset(t.right >= t.total - 1 ? 'people/sari-senang' : 'people/sari-tunjuk')}" alt=""></div><div class="tutor-sum"><h2>Latihan pertama selesai</h2>
  <section><h3>Keputusan zona benar <b>${t.right}/${t.total}</b></h3><ol class="verdicts">${t.marks.map((ok, i) => `<li class="${ok ? 'benar' : 'salah'}" aria-label="Bola ${i + 1} ${ok ? 'benar' : 'salah'}">${ok ? TICK : CROSS}</li>`).join('')}</ol></section>
  <section><h3>Median selisih ayunan</h3>${line}</section>
  <p class="tutor-tip">${med == null ? 'Coba lagi dan ayun bola yang masuk kotak.' : med < -w.perfect ? 'Anda cenderung terlalu cepat. Tunggu sedikit lebih lama pada changeup.' : med > w.perfect ? 'Anda cenderung terlambat. Mulai tekan sedikit lebih awal.' : 'Ritmenya sudah pas.'}</p></div></div>
  <div class="row"><button class="btn ghost" data-act="tutorial-3">Ulangi lima bola</button><button class="btn" data-act="practice-free">Latihan bebas</button><button class="btn gold" data-act="quick">Laga Cepat</button></div>`
}
