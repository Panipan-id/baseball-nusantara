import { avg, batter, batterNow, boostNow, score, type MatchState, type Outcome, type PaSummary } from '../core/match'
import { idealPress, windowsFor } from '../core/timing'
import { PITCH_NAME } from '../core/pitch'
import { starOf } from '../core/rival'
import { PITCH_JURUS } from '../data/ultimates'
import type { Perk, Play, Player } from '../core/types'
import { clubById } from '../data/clubs'
import { faceArt, overall } from '../data/players'
import { $, asset, esc, signed } from './dom'
import { figure } from './figure'

const BASE_NAME = ['pertama', 'kedua', 'ketiga']
export const halfName = (s: Pick<MatchState, 'side' | 'inning'>): string => `${s.side === 0 ? 'Atas' : 'Bawah'} ${s.inning}`
export const runnersText = (b: MatchState['bases']): string => { const on = b.map((x, i) => (x ? BASE_NAME[i]! : '')).filter(Boolean); return on.length === 3 ? 'Base penuh' : on.length ? `Pelari di base ${on.join(' dan ')}` : 'Base kosong' }
export const diamond = (b: MatchState['bases'], cls = ''): string => {
  const sq = (x: number, y: number, on: boolean): string => `<rect x="${x - 9}" y="${y - 9}" width="18" height="18" transform="rotate(45 ${x} ${y})" class="${on ? 'on' : ''}"/>${on ? `<circle cx="${x}" cy="${y}" r="4.2" class="dot"/>` : ''}`
  return `<svg class="diamond ${cls}" viewBox="0 0 76 54" role="img" aria-label="${runnersText(b)}">${sq(38, 15, !!b[1])}${sq(16, 36, !!b[2])}${sq(60, 36, !!b[0])}</svg>`
}
export const lamps = (label: string, n: number, max: number, cls: string): string => `<span class="lamps ${cls}" aria-label="${label} ${n}"><b>${label}</b>${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`

/** Papan skor simetris: maskot kedua klub mengapit inning, base, dan hitungan. */
export function renderHud(s: MatchState, extraRuns = 0): void {
  const side = (k: 0 | 1): string => { const c = clubById(s.teams[k].clubId), up = s.side === k && !s.over; return `<div class="team t${k} ${up ? 'up' : ''}" style="--c:${c.primary}"><img src="${asset(`logos/${c.logo}`)}" alt=""><span>${c.short}</span><strong data-score="${k}">${score(s, k) + (up || s.side === k ? extraRuns : 0)}</strong></div>` }
  $('#board').className = 'board duel-board'
  $('#board').innerHTML = `${side(0)}<div class="mid"><div class="inn"><span aria-label="${halfName(s)}">${s.side === 0 ? '▲' : '▼'}</span><b>${s.inning}</b></div>${diamond(s.bases)}<div class="count">${lamps('B', s.balls, 3, 'b')}${lamps('S', s.strikes, 2, 's')}${lamps('O', s.outs, 2, 'o')}</div></div>${side(1)}`
}
const faceOf = (p: Player, hero: string): string => `<span class="face"><img src="${p.look < 0 ? figure(hero) : asset(faceArt(p.look))}" alt=""></span>`
/** Bilah pemukul di bawah arena. Pitcher lawan hanya tampil saat laga. */
export function renderBar(s: MatchState, hero: string, laga: boolean, note = 'Latihan'): void {
  const b = batter(s), n = batterNow(s), st = s.stats[b.id]!, foe = s.teams[s.side === 0 ? 1 : 0], pit = foe.lineup[0]!
  const chip = (k: 'contact' | 'power' | 'speed', c: string): string => `<span class="at at-${k} ${n[k] > b[k] ? 'up' : ''}"><i>${c}</i>${n[k]}</span>`
  $('#who').innerHTML = `<div class="at-bat" style="--c:${clubById(s.teams[s.side].clubId).primary}">${faceOf(b, hero)}<div><b><i>${s.next[s.side] + 1}</i>${esc(b.name)}</b><small>${laga ? `Hari ini ${st.h}–${st.ab}, HR ${st.hr}` : note}</small></div><p>${chip('contact', 'C')}${chip('power', 'P')}${chip('speed', 'S')}</p></div>${laga ? `<div class="versus-pit" style="--c:${clubById(foe.clubId).primary}">${faceOf(pit, hero)}<div><small>Pitcher</small><b>${esc(pit.name)}</b></div></div>` : ''}`
}
/** Kata kualitas kontak, terpisah dari hasil permainan. */
export const WORD = { PERFECT: 'Keren!', GOOD: 'Bagus!', FOUL: 'Tipis!' } as const
export function showWord(g: keyof typeof WORD | null, left = false): void { const e = $('#word'); e.className = g ? `show ${g.toLowerCase()} ${left ? 'sisi-kiri' : ''}` : ''; e.textContent = g ? WORD[g] : '' }
export const confetti = (): string => `<div class="confetti">${Array.from({ length: 26 }, (_, i) => `<i style="--x:${(i * 37) % 100};--d:${(i * 53) % 90};--k:${i % 5}"></i>`).join('')}</div>`
export const swirl = (cls: string): string => `<svg class="swirl ${cls}" viewBox="0 0 300 200"><g fill="none" stroke-linecap="round"><path d="M10 150c40-70 110-90 170-60s60 90 10 92-50-58-10-58 40 34 16 36"/><path d="M40 176c30-60 90-90 140-66M90 60c40-50 130-50 170 0s10 90-20 74-14-48 12-42M130 40c40-24 96-12 120 24M8 110C40 40 90 20 140 22"/></g></svg>`
/** Layar penuh untuk double, triple, dan home run: tokoh avatar di atas sinar dan awan megamendung. */
export function showCutIn(p: Play, hero: string, far: number): void {
  const hr = p.kind === 'HOME_RUN', slam = p.runs.length === 4 && hr
  const say = slam ? 'Empat pelari pulang sekaligus!' : hr ? `Bola terbang ${far} meter!` : p.runs.length ? `${p.runs.length} run masuk!` : p.kind === 'TRIPLE' ? 'Tinggal satu base lagi!' : 'Pelari di posisi mencetak angka!'
  $('#art').className = `cut ${slam ? 'slam' : hr ? 'hr' : 'hit'}`
  $('#art').innerHTML = `<div class="rays"></div>${swirl('a')}${swirl('b')}${hr ? confetti() : ''}<div class="boom"></div><img class="star-man" src="${figure(hero)}" alt=""><div class="say"><p>${say}</p><img src="${asset(hr ? 'people/sari-senang' : 'people/sari-tunjuk')}" alt=""></div>`
}
export function clearCutIn(): void { $('#art').className = ''; $('#art').innerHTML = '' }
export function showVersus(s: MatchState, mode: string): void {
  const side = (k: 0 | 1): string => { const c = clubById(s.teams[k].clubId); return `<div class="v${k}" style="--c:${c.primary}"><img src="${asset(`logos/${c.logo}`)}" alt=""><b>${esc(c.name)}</b><small>${k ? 'Tuan rumah' : 'Tamu'}</small></div>` }
  $('#vs').innerHTML = `<p>${esc(mode)}</p>${side(0)}<i>VS</i>${side(1)}`
}
export function bumpScore(side: 0 | 1, value: number): void { const e = document.querySelector<HTMLElement>(`#board [data-score="${side}"]`); if (!e) return; e.textContent = String(value); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump') }

export interface ResultText { title: string; sub: string; tone: 'baik' | 'buruk' | 'netral' }
export function describe(o: Outcome, detail: boolean): ResultText {
  const r = describePlain(o, detail), j = o.plan.jurus && PITCH_JURUS[o.plan.jurus].name, g = o.verdict.grade
  return j ? { ...r, sub: g === 'GOOD' || g === 'PERFECT' ? `${j} terpukul! ${r.sub}` : `${j}. ${r.sub}` } : r
}
function describePlain(o: Outcome, detail: boolean): ResultText {
  const d = o.verdict.delta, time = d == null ? '' : Math.abs(d) < 0.5 ? 'Tepat 0 ms' : `${d < 0 ? 'Cepat' : 'Lambat'} ${Math.abs(Math.round(d))} ms`
  const inside = Math.abs(o.plan.x) <= 1 && Math.abs(o.plan.y) <= 1
  switch (o.kind) {
    case 'BALL': return { title: 'Ball', sub: 'Luar zona, bagus ditahan', tone: 'baik' }
    case 'WALK': return { title: 'Walk', sub: 'Empat ball, maju ke base pertama', tone: 'baik' }
    case 'FOUL': return { title: 'Foul', sub: detail ? time : d! < 0 ? 'Sedikit terlalu cepat' : 'Sedikit terlambat', tone: 'netral' }
    case 'STRIKE': case 'STRIKEOUT': {
      const t = o.kind === 'STRIKEOUT' ? 'Strikeout' : 'Strike'
      if (o.verdict.grade === 'CALLED_STRIKE') return { title: t, sub: 'Bola masuk zona, tidak diayun', tone: 'buruk' }
      if (!inside) return { title: t, sub: 'Mengejar bola luar zona', tone: 'buruk' }
      return { title: t, sub: detail ? time : 'Terlalu cepat', tone: 'buruk' }
    }
    case 'PLAY': {
      const p = o.play!, names: Record<string, string> = { SINGLE: 'Single!', DOUBLE: 'Double!', TRIPLE: 'Triple!', HOME_RUN: p.runs.length === 4 ? 'Grand Slam!' : 'Home Run!', FLY_OUT: 'Fly Out', LINE_OUT: 'Line Out', GROUND_OUT: 'Ground Out' }
      return { title: names[p.kind]!, sub: `Kontak ${o.verdict.grade === 'PERFECT' ? 'Perfect' : 'Good'}. ${p.reason}`, tone: p.outs ? 'buruk' : 'baik' }
    }
  }
}
export function showResult(r: ResultText | null, field = false): void {
  const e = $('#result')
  if (!r) { e.className = ''; e.innerHTML = ''; return }
  e.className = `show ${r.tone} ${field ? 'field' : ''}`; e.innerHTML = `<strong>${esc(r.title)}</strong><span>${esc(r.sub)}</span>`
}
/** Garis waktu latihan: penanda tekan dan ideal beserta selisih bertanda. */
export function showTimeline(o: Outcome | null, contact = 50, old: number | null = null, perk?: Perk): void {
  const e = $('#timeline')
  if (!o) { e.hidden = true; return }
  const w = windowsFor(contact, perk), span = 170, pos = (d: number): number => 50 + (Math.max(-span, Math.min(span, d)) / span) * 48, seg = (v: number, c: string): string => `<i class="${c}" style="left:${pos(-v)}%;width:${pos(v) - pos(-v)}%"></i>`
  const d = o.verdict.delta
  e.hidden = false
  e.innerHTML = `<div class="tl-head"><span>${o.plan.jurus ? PITCH_JURUS[o.plan.jurus].name : PITCH_NAME[o.plan.type]} · ${(o.plan.flightMs / 1000).toFixed(2)} dtk</span><b>${d == null ? 'Tidak mengayun' : `${signed(d)} ms`}</b></div>
  <div class="bar">${seg(w.edge, 'edge')}${seg(w.good, 'good')}${seg(w.perfect, 'perfect')}<u style="left:50%"></u>${old == null ? '' : `<em class="old" style="left:${pos(old)}%" title="tekan lama"></em>`}${d == null ? '' : `<em style="left:${pos(d)}%"></em>`}</div>
  <div class="tl-foot"><span>dini</span><span>ideal${d == null ? '' : ' · ▼ tekan'}${old == null ? '' : ' · ◇ tekan lama'}</span><span>terlambat</span></div>`
}
export const oldDelta = (o: Outcome, swing: number | null): number | null => (swing == null ? null : swing - idealPress(0, o.plan.flightMs))

export const lineScore = (s: MatchState): string => {
  const n = Math.max(9, s.line[0].length)
  const row = (k: 0 | 1): string => { const c = clubById(s.teams[k].clubId); return `<tr class="${s.userSide === k ? 'me' : ''}"><th scope="row"><img src="${asset(`logos/${c.logo}`)}" alt="">${c.short}</th>${Array.from({ length: n }, (_, i) => `<td class="${!s.over && i === s.inning - 1 && s.side === k ? 'now' : ''}">${s.line[k][i] ?? '<span class="blank">–</span>'}</td>`).join('')}<td class="tot">${score(s, k)}</td><td class="tot">${s.hits[k]}</td></tr>` }
  return `<div class="scroll"><table class="line"><thead><tr><th></th>${Array.from({ length: n }, (_, i) => `<th>${i + 1}</th>`).join('')}<th>R</th><th>H</th></tr></thead><tbody>${row(0)}${row(1)}</tbody></table></div>`
}
/** Simulasi: dua daftar pemukul mengapit lapangan kecil. Pemukul berikutnya tiap tim selalu ditandai. */
export function renderSim(s: MatchState, log: PaSummary[], speed: number, nameOf: (id: string) => string, hero: string): void {
  const b = batter(s), last = log[log.length - 1], st = s.stats[b.id]!, club = clubById(s.teams[s.side].clubId)
  const star = starOf(s)?.id
  const list = (k: 0 | 1): string => {
    const t = s.teams[k], c = clubById(t.clubId), up = s.side === k
    return `<section class="order ${up ? 'up' : ''}" style="--c:${c.primary}" aria-label="Urutan pukul ${esc(c.name)}"><h3><img src="${asset(`logos/${c.logo}`)}" alt="">${esc(c.name)}</h3><ol>${t.lineup.map((p, i) => { const q = s.stats[p.id]!; return `<li class="${i === s.next[k] ? (up ? 'now' : 'next') : ''} ${p.id === s.avatarId ? 'me' : ''}"><i>${i + 1}</i>${faceOf(p, hero)}<b>${esc(p.name)}${p.id === star ? '<s title="Bintang lawan, bisa memakai jurus" aria-label="bintang">★</s>' : ''}</b><span>${q.h}–${q.ab}</span></li>` }).join('')}</ol></section>`
  }
  $('#sim').innerHTML = `<div class="sim-card">
    <div class="sim-line">${lineScore(s)}</div>
    ${list(0)}
    <div class="sim-mid"><header><h2>${halfName(s)}</h2><span>${s.outs} out · ${runnersText(s.bases)}</span></header>
      <div class="mini-field">${diamond(s.bases, 'big')}</div>
      <div class="up-card" style="--c:${club.primary}">${faceOf(b, hero)}<div><small>${boostNow(s) ? 'Jurus siap!' : 'Memukul'}</small><b>${esc(b.name)}</b><small>Nilai ${overall(b)} · hari ini ${st.h}–${st.ab}</small></div></div>
      <ol class="log" aria-live="polite">${log.slice(-3).reverse().map((l) => `<li class="${l === last ? 'new' : ''}"><b>${esc(l.label)}</b> ${esc(nameOf(l.batterId))}${l.jurus ? ' <em class="jur">Jurus!</em>' : ''}${l.runs ? ` <em>+${l.runs} run</em>` : ''}</li>`).join('') || '<li>Laga dimulai</li>'}</ol></div>
    ${list(1)}
    <footer><div class="seg" role="group" aria-label="Kecepatan simulasi"><button data-act="sim-speed" data-v="1" aria-pressed="${speed === 1}">×1</button><button data-act="sim-speed" data-v="3" aria-pressed="${speed === 3}">×3</button></div><button class="btn gold" data-act="sim-skip">${s.avatarId ? 'Ke giliran saya' : 'Ke hasil'}</button></footer></div>`
}
export const statLine = (s: MatchState): string => {
  const st = s.stats[s.avatarId!]!
  return `<dl class="stats">${([['PA', st.pa], ['AB', st.ab], ['H', st.h], ['2B', st.d2], ['3B', st.d3], ['HR', st.hr], ['RBI', st.rbi], ['BB', st.bb], ['K', st.k], ['AVG', avg(st)]] as const).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
}
