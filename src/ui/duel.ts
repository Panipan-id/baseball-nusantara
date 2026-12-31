import { DERBY } from '../data/balance'
import { CODE_LENGTH, type DuelPlayer, type DuelResult, type RankRow, type Tally } from '../core/duel'
import { RANK } from '../data/online'
import type { DuelSession } from '../online/session'
import type { DerbyMark } from '../core/derby'
import { clubById } from '../data/clubs'
import type { SaveData } from '../storage/save'
import { signInButton, type AccountView } from './account'
import { $, asset, close, esc } from './dom'
import { ball, row } from './derby'
import { clubImg } from './modes'

const REASON: Record<DuelResult['reason'], [string, string]> = {
  skor: ['Home run Anda lebih banyak.', 'Home run lawan lebih banyak.'], pukulan: ['Home run sama, tetapi pukulan Anda lebih sering masuk lapangan.', 'Home run sama, tetapi pukulan lawan lebih sering masuk lapangan.'],
  jarak: ['Skor sama, tetapi pukulan Anda paling jauh.', 'Skor sama, tetapi pukulan lawan paling jauh.'], keluar: ['Lawan tidak menyelesaikan sepuluh bola.', 'Anda tidak menyelesaikan sepuluh bola.'], seri: ['Semuanya sama persis.', 'Semuanya sama persis.'],
}
const fighter = (p: DuelPlayer, cls: string): string => `<div class="fighter ${cls}" style="--c:${clubById(p.clubId).primary}"><img src="${asset(`heroes/${p.hero}`)}" alt=""><b>${clubImg(p.clubId)}${esc(p.name)}</b></div>`

export type DuelTab = 'duel' | 'peringkat'
export interface RankView { step: 'muat' | 'ada' | 'gagal'; rows: RankRow[]; mine: RankRow | null }
const TABS: Array<[DuelTab, string]> = [['duel', 'Duel'], ['peringkat', 'Peringkat']]
const rankLine = (r: RankRow, pos: string, me: boolean): string => `<li class="${me ? 'me' : ''}" ${me ? 'aria-current="true"' : ''}><b class="pos">${pos}</b><img src="${asset(`heroes/${r.hero}`)}" alt="">${clubImg(r.clubId)}<span>${esc(r.name)}${me ? '<small>Anda</small>' : ''}</span><strong>${r.w}<small> menang</small></strong></li>`
function rankBody(v: RankView, uid: string): string {
  if (v.step === 'gagal') return '<div class="duel-wait"><h3 role="alert">Peringkat belum bisa dimuat</h3><p>Periksa internet Anda, lalu coba lagi.</p><button class="btn gold" data-act="rank-retry">Coba lagi</button></div>'
  if (v.step === 'muat') return `<div class="duel-wait"><div class="seek" aria-hidden="true">${ball('hr')}</div><h3 role="status">Memuat peringkat…</h3></div>`
  if (!v.rows.length) return '<div class="duel-wait"><h3>Papan masih kosong</h3><p>Menangkan satu duel dari Cari lawan untuk jadi yang pertama.</p><button class="btn gold" data-act="duel-search">Cari lawan</button></div>'
  const inTop = v.rows.some((r) => r.uid === uid)
  return `<ol class="ranks">${v.rows.map((r, i) => rankLine(r, String(i + 1), r.uid === uid)).join('')}</ol>${!inTop && v.mine ? `<ol class="ranks own">${rankLine(v.mine, '–', true)}</ol>` : ''}`
}
function rankSay(v: RankView, uid: string): string {
  const i = v.rows.findIndex((r) => r.uid === uid)
  if (v.step !== 'ada' || !v.rows.length) return 'Yang dihitung hanya kemenangan dari Cari lawan.'
  if (i === 0) return 'Anda di puncak! Pertahankan.'
  if (i > 0) { const gap = v.rows[i - 1]!.w - v.rows[i]!.w + 1; return `Anda peringkat ${i + 1}. ${gap} kemenangan lagi untuk naik.` }
  return v.mine ? `Anda belum masuk ${RANK.size} besar. Terus bertanding!` : 'Nama Anda muncul setelah menang dari Cari lawan.'
}

/** Lobi duel. Isi panel kiri mengikuti langkah sesi. */
export function duelLobby(s: SaveData, d: DuelSession, a: AccountView, me: DuelPlayer, prefill: string, tab: DuelTab, ranks: RankView): string {
  const r = s.duel, foe = d.foe, busy = d.step !== 'lobi'
  const board = tab === 'peringkat' && !!a.user
  const body = board ? rankBody(ranks, me.uid) : !a.user
    ? `<div class="duel-login"><h3>Masuk dulu untuk bertanding</h3><p>Lawan dan papan peringkat hanya menampilkan nama panggilan, kostum, dan klub Anda. Nama dan email Google tidak ditampilkan.</p>${signInButton(a)}</div>`
    : d.step === 'menunggu'
      ? `<div class="duel-wait"><h3>${d.rematch ? `Menunggu ${esc(d.rematch)} menerima` : 'Kirim kode ini ke teman'}</h3><output class="code" aria-label="Kode ruang ${[...d.code].join(' ')}">${[...d.code].map((c) => `<i>${c}</i>`).join('')}</output><div class="row"><button class="btn gold" data-act="duel-share">Bagikan tautan</button><button class="btn ghost" data-act="duel-cancel">Batal</button></div><p role="status">Menunggu teman masuk. Kode berlaku 15 menit.</p></div>`
      : d.step === 'mencari' || d.step === 'menyambung'
        ? `<div class="duel-wait"><div class="seek" aria-hidden="true">${ball('hr')}</div><h3 role="status">${d.step === 'mencari' ? 'Mencari lawan…' : 'Menyambung…'}</h3><p>${d.step === 'mencari' ? 'Duel dimulai begitu ada pemain lain yang mencari.' : ''}</p><button class="btn ghost" data-act="duel-cancel">Batal</button></div>`
        : d.step === 'siap' && foe
          ? `<div class="duel-vs">${fighter(me, 'a')}<div class="vs-mid"><i>VS</i><strong data-count>${d.countdown || '…'}</strong></div>${fighter(foe, 'b')}<p role="status" data-count-note>${d.room?.startAt == null ? `Menunggu ${esc(foe.name)}…` : 'Bersiap, bola pertama segera dilempar'}</p></div>`
          : `<div class="duel-ways"><section><img src="${asset('badges/rival')}" alt=""><h3>Cari lawan</h3><p>Siapa pun yang sedang online. Menang di sini masuk peringkat.</p><button class="btn gold big" data-act="duel-search">Cari lawan</button></section>
          <section><img src="${asset('panels/tos')}" alt="" class="wide"><h3>Lawan teman</h3><button class="btn big" data-act="duel-host">Buat ruang</button><form data-form="duel-join"><label for="duel-code">Punya kode?</label><div><input id="duel-code" maxlength="${CODE_LENGTH}" value="${esc(prefill)}" placeholder="KODE" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go"><button class="btn" type="submit">Gabung</button></div></form></section></div>`
  const say = board ? rankSay(ranks, me.uid) : d.error || (busy ? 'Tahan napas, lihat tangan pelemparnya.' : prefill ? 'Teman Anda menunggu. Tekan Gabung!' : 'Bola yang sama untuk berdua. Siapa yang lebih sering melewati pagar?')
  return `<section class="market derby pvp" data-tab="${tab}"><div class="shop-bg" style="background-image:url(${asset('stadiums/gelora')})"></div><div class="stall"><div class="tabs2"><h2 class="${a.user ? 'sr' : 'tab-title'}">Duel Pukulan</h2>${a.user ? `<div class="tab-set" role="tablist">${TABS.map(([k, n]) => `<button role="tab" data-act="duel-tab" data-v="${k}" aria-selected="${tab === k}">${n}</button>`).join('')}</div>` : ''}${close('Tutup duel', 'play')}</div>
  <div class="sheet-body"><div class="clerk ${d.error && !board ? 'bad' : ''}"><img src="${asset('people/pelatih')}" alt=""><p ${d.error && !board ? 'role="alert"' : ''}>${esc(say)}</p></div>${body}
  ${board ? '' : `<ul class="pvp-rules"><li><b>${DERBY.pitches} bola</b>Sama untuk kedua pemain</li><li><b>Atribut setara</b>Gear dan latihan tidak dihitung</li><li><b>3 menit</b>Batas waktu tiap duel</li></ul>`}</div></div>
  <aside class="fitting"><div class="slugger"><div class="cage" style="--bg:url(${asset('stadiums/gelora')})" aria-hidden="true"><div class="boom"></div><img src="${asset(`heroes/${me.hero}`)}" alt=""></div><h3>${esc(me.name)}</h3>
  <dl><div><dt>Menang</dt><dd>${r.w}</dd></div><div><dt>Kalah</dt><dd>${r.l}</dd></div><div><dt>Terbanyak</dt><dd>${r.best} HR</dd></div></dl><small>Tanpa energi dan tanpa hadiah koin</small></div></aside></section>`
}

export const timeText = (ms: number): string => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
export interface DuelBoard { me: DuelPlayer; foe: DuelPlayer; marks: DerbyMark[]; foeMarks: DerbyMark[]; left: number; gone: boolean }
/** Papan duel: skor kedua pemain dan bola yang sudah dipukul. `data-score="1"` milik pemain sendiri. */
export function renderDuelBoard(v: DuelBoard): void {
  const hr = (m: DerbyMark[]): number => m.filter((x) => x === 'hr').length, n = hr(v.marks), k = hr(v.foeMarks)
  const team = (p: DuelPlayer, cls: string, id: number, count: number): string => `<div class="team ${cls}" style="--c:${clubById(p.clubId).primary}">${clubImg(p.clubId)}<span>${esc(p.name)}</span><strong data-score="${id}">${count}</strong></div>`
  $('#board').className = 'board duel-board pvp-board'
  $('#board').innerHTML = `${team(v.me, `t0 ${n >= k ? 'up' : ''}`, 1, n)}<div class="pvp-mid"><div class="marks" role="img" aria-label="Anda sudah ${v.marks.length} dari ${DERBY.pitches} bola">${row(v.marks)}</div><div class="marks foe" role="img" aria-label="${esc(v.foe.name)} sudah ${v.foeMarks.length} dari ${DERBY.pitches} bola">${row(v.foeMarks)}</div><em data-left>${v.gone ? 'Lawan terputus' : timeText(v.left)}</em></div>${team(v.foe, `t1 ${k >= n ? 'up' : ''}`, 0, k)}`
}

export function duelEnd(me: DuelPlayer, foe: DuelPlayer, a: Tally, b: Tally, result: DuelResult | null, o: { gone: boolean; next: boolean; foeLeft: boolean }): string {
  const won = result?.verdict === 'menang', tie = result?.verdict === 'seri'
  const side = (p: DuelPlayer, t: Tally, cls: string): string => `<div class="end-side ${cls}">${fighter(p, cls)}<strong>${t.hr}<small>home run</small></strong><div class="derby-row" role="img" aria-label="${t.hr} home run dari ${t.marks.length} bola">${row(t.marks)}</div><p>${t.hit} di lapangan, terjauh ${t.far ? `${Math.round(t.far)}&nbsp;m` : '–'}</p></div>`
  const head = !result ? `Menunggu ${esc(foe.name)}` : won ? 'Anda menang!' : tie ? 'Seri!' : `${esc(foe.name)} menang`
  const note = !result ? (o.gone ? 'Sambungan lawan terputus. Duel diputuskan bila lawan tidak kembali.' : `Lawan sudah memukul ${b.marks.length} dari ${DERBY.pitches} bola. Sisa waktu <span data-left></span>.`) : REASON[result.reason][won || tie ? 0 : 1]
  return `<div class="duel-end ${won ? 'won' : ''}">${won ? '<div class="rays"></div>' : ''}<h2 role="status">${head}</h2><div class="end-pair">${side(me, a, 'a')}<i>VS</i>${side(foe, b, 'b')}</div><p class="why">${note}</p>
  <div class="row"><button class="btn ghost" data-act="duel">Ke lobi</button>${result ? `<button class="btn gold" data-act="duel-again" ${o.foeLeft && !o.next ? 'disabled' : ''}>${o.next ? 'Terima tanding ulang' : 'Ajak tanding ulang'}</button>` : ''}</div></div>`
}
