import { DERBY, FIELD } from '../data/balance'
import { derbyStars, homeRuns, type DerbyMark } from '../core/derby'
import type { SaveData } from '../storage/save'
import { $, asset, close, esc } from './dom'
import { figure } from './figure'
import { confetti } from './hud'
import { starRow } from './modes'

export const ball = (cls: string): string => `<svg class="ball-ico ${cls}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7.500 4.500q4 7.500 0 15M16.500 4.500q-4 7.500 0 15"/></svg>`
export const row = (marks: DerbyMark[]): string => Array.from({ length: DERBY.pitches }, (_, i) => ball(`${marks[i] ?? ''} ${i === marks.length ? 'now' : ''}`)).join('')
const hero = (s: SaveData): string => s.career?.profile.hero ?? s.profile.hero

/** Penggaris jarak: pagar tengah dan pukulan terjauh pada skala meter yang sama. */
const RULER = [80, 180] as const, FENCE = FIELD.fenceBase + FIELD.fenceExtra
const at = (m: number): number => Math.max(0, Math.min(100, ((m - RULER[0]) / (RULER[1] - RULER[0])) * 100))
const ruler = (far: number, label: string): string => `<div class="ruler" role="img" aria-label="Pagar tengah ${FENCE} meter. ${far ? `${label} ${Math.round(far)} meter.` : 'Belum ada home run.'}"><i class="wall" style="--x:${at(FENCE)}%"><span>Pagar ${FENCE} m</span></i>${far ? `<svg class="arc" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M-25 96Q${(at(far) - 25) * 0.62} -78 ${at(far)} 82"/></svg><i class="mark ${at(far) > 62 ? 'flip' : ''}" style="--x:${at(far)}%">${ball('hr')}<span>${label} ${Math.round(far)} m</span></i>` : ''}<ol>${[80, 100, 120, 140, 160, 180].map((m) => `<li style="--x:${at(m)}%">${m}</li>`).join('')}</ol></div>`

export function derbyIntro(s: SaveData): string {
  const d = s.derby, got = derbyStars(d.best), need = DERBY.stars[got]
  const say = !d.plays ? 'Sepuluh bola, semuanya bisa dipukul. Tunggu sampai cincin bertemu.' : need ? `${need - d.best} home run lagi dari rekor Anda untuk ${got + 1} bintang.` : d.best < DERBY.pitches ? `Semua bintang didapat. Kejar ${d.best + 1} home run!` : 'Sepuluh dari sepuluh. Rekor ini tidak bisa dilewati!'
  return `<section class="market derby"><div class="shop-bg" style="background-image:url(${asset('stadiums/gelora')})"></div><div class="stall"><div class="tabs2"><h2 class="derby-sign"><img src="${asset('badges/derbi')}" alt="Home Run Derbi"></h2>${close('Tutup Home Run Derbi', 'play')}</div>
  <div class="sheet-body"><div class="clerk"><img src="${asset('people/pelatih')}" alt=""><p>${say}</p></div>
  <ol class="goals3">${DERBY.stars.map((n, i) => `<li class="${got > i ? 'got' : ''}">${starRow(i + 1)}<b>${n}</b><small>home run</small><span class="sr">${got > i ? 'sudah diraih' : 'belum diraih'}</span></li>`).join('')}</ol>
  ${ruler(d.far, 'Terjauh')}
  <div class="ballrack"><div class="derby-row" aria-hidden="true">${row([])}</div><ul><li><b>${DERBY.pitches} bola</b>Yang dibiarkan tetap dihitung</li><li><b>Pasti di zona</b>Tidak ada bola luar</li><li><b>Power ${DERBY.power}+</b>Berlaku untuk semua pemukul</li></ul></div></div></div>
  <aside class="fitting"><div class="slugger"><div class="cage" style="--bg:url(${asset('stadiums/gelora')})" aria-hidden="true"><div class="boom"></div><img src="${figure(hero(s))}" alt=""></div>
  <dl><div><dt>Rekor</dt><dd>${d.plays ? `${d.best} HR` : '–'}</dd></div><div><dt>Terjauh</dt><dd>${d.far ? `${Math.round(d.far)} m` : '–'}</dd></div><div><dt>Dimainkan</dt><dd>${d.plays}×</dd></div></dl>
  <button class="btn gold big" data-act="derby-start">Mulai derbi</button><small>Tanpa energi, boleh diulang</small></div></aside></section>`
}
/** Papan derbi menggantikan papan skor. `data-score` tetap ada agar angka menyala saat pelari mencapai home. */
export function renderDerbyBoard(marks: DerbyMark[], best: number): void {
  const n = homeRuns(marks)
  $('#board').className = 'board duel-board derby-board'
  $('#board').innerHTML = `<div class="team up t0" style="--c:#c8202c"><img src="${asset('badges/derbi')}" alt=""><span>HR</span><strong data-score="1">${n}</strong></div><div class="marks" role="img" aria-label="Bola ${marks.length} dari ${DERBY.pitches}">${row(marks)}</div><div class="cell">${starRow(derbyStars(n))}</div><div class="cell"><span>Rekor</span><b>${best}</b></div>`
}
/** Konfeti di atas lapangan untuk home run derbi. Lapangan tetap terlihat. */
export function showSpark(): void { $('#art').className = 'spark'; $('#art').innerHTML = confetti() }
export function derbyResult(s: SaveData, marks: DerbyMark[], far: number, record: boolean): string {
  const n = homeRuns(marks), k = derbyStars(n)
  const count = (m: DerbyMark): number => marks.filter((x) => x === m).length
  return `<div class="derby-end ${k ? 'won' : ''}"><div class="stage-art" style="--bg:url(${asset('stadiums/gelora')})">${k ? '<div class="rays"></div>' : ''}<div class="boom"></div><img src="${figure(hero(s))}" alt="Avatar ${esc(s.career?.profile.name ?? s.profile.name)}">${record ? '<em>Rekor baru!</em>' : ''}</div>
  <div class="tally-side"><img class="photo-strip" src="${asset(k ? 'panels/angkat' : 'panels/suporter')}" alt=""><h2>${n} home run</h2>${starRow(k)}<div class="ballrack"><div class="derby-row" role="img" aria-label="${n} home run dari ${marks.length} bola">${row(marks)}</div><ul class="legend"><li>${ball('hr')}${n} home run</li><li>${ball('hit')}${count('hit')} di lapangan</li><li>${ball('miss')}${count('miss')} gagal</li></ul></div>${ruler(far, 'Terjauh')}<p>${k < 3 ? `${DERBY.stars[k]! - n} home run lagi untuk ${k + 1} bintang.` : 'Semua bintang didapat!'}</p>
  <div class="row"><button class="btn ghost" data-act="title">Beranda</button><button class="btn gold" data-act="derby-start">Coba lagi</button></div></div></div>`
}
