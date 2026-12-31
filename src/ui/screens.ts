import type { Career } from '../career/career'
import type { Profile } from '../career/roster'
import type { Fixture } from '../career/season'
import { CLUBS, STADIUM_NAME, clubById } from '../data/clubs'
import { HEROES } from '../data/players'
import { ULTIMATES, ULT_TEXT } from '../data/ultimates'
import type { SaveData, Settings } from '../storage/save'
import { asset, close, esc } from './dom'
import { figure } from './figure'
import { back, clubImg } from './modes'
import { accountRow, type AccountView } from './account'
import { SETTING_ART, assistArt, jersey } from './settingArt'

const heroName = (p: Profile): string => HEROES.find((h) => h.id === p.hero)!.name
/** Tokoh berdiri di stadion klubnya, dipakai di Profil dan Pengaturan. */
export const scene = (p: Profile, inner: string, stadium = clubById(p.clubId).stadium as string): string => `<div class="me-art" style="--st:url('${asset(`stadiums/${stadium}`)}')">${inner}<span class="me-club">${clubImg(p.clubId)}</span></div>`
export const heroImg = (p: Profile): string => `<img class="front" src="${figure(p.hero)}" alt="Avatar ${esc(p.name)}">`

const COLORS: Array<[string, string]> = [['#c8202c', 'Merah'], ['#1f6fa8', 'Biru'], ['#1d7a5a', 'Hijau'], ['#e07a18', 'Oranye'], ['#8e1f4f', 'Marun'], ['#3b3f7a', 'Nila'], ['#e3ac1c', 'Kuning'], ['#25222c', 'Hitam']]
/** Warna klub selalu tersedia, juga bila tidak termasuk delapan warna dasar. */
export function shirtColors(p: Profile): Array<[string, string]> {
  const c = clubById(p.clubId).primary, all: Array<[string, string]> = COLORS.some(([v]) => v === c) ? COLORS : [[c, 'Warna klub'], ...COLORS]
  return all.some(([v]) => v === p.color) ? all : [[p.color, 'Warna sekarang'], ...all]
}

/** Profil: pilihan di kiri, kartu pemain dengan pratinjau arena di kanan. `locked` berarti klub sudah terikat musim. */
export function profile(p: Profile, forCareer: boolean, locked = false): string {
  const u = ULTIMATES[p.hero], club = clubById(p.clubId)
  return `<section class="market club me-page"><div class="stall"><div class="tabs2"><h2 class="tab-title">${forCareer ? 'Pemain baru' : 'Profil'}</h2>${close(forCareer ? 'Batal membuat pemain' : 'Tutup profil')}</div>
  <div class="sheet-body me-form">
  <div class="me-top"><label class="me-name"><span>Nama panggilan</span><input id="p-name" maxlength="14" value="${esc(p.name)}" autocomplete="off" spellcheck="false"></label>
  <fieldset><legend>Tangan dominan</legend><div class="hands">${([['R', 'Kanan'], ['L', 'Kidal']] as const).map(([v, n]) => `<button data-act="p-hand" data-v="${v}" aria-pressed="${p.hand === v}"><img src="${asset('heroes/bat-timnas')}" alt="">${n}</button>`).join('')}</div></fieldset></div>
  <fieldset><legend>Kostum</legend><div class="wear">${HEROES.map((h) => `<button class="pcard" style="--k:${ULTIMATES[h.id].color}" data-act="p-hero" data-v="${h.id}" aria-pressed="${p.hero === h.id}" aria-label="${h.name}"><img src="${asset(`heroes/${h.id}`)}" alt=""><b>${h.name}</b></button>`).join('')}</div></fieldset>
  <fieldset><legend>Warna seragam</legend><div class="shirts">${shirtColors(p).map(([c, n]) => `<button data-act="p-color" data-v="${c}" aria-pressed="${p.color === c}" aria-label="${n}" title="${n}">${jersey(c)}</button>`).join('')}</div></fieldset>
  <fieldset class="${locked ? 'shut' : ''}"><legend>Klub${locked ? '<small>Tetap selama karier berjalan</small>' : ''}</legend><div class="crests">${CLUBS.map((c) => `<button style="--c:${c.primary}" data-act="p-club" data-v="${c.id}" aria-pressed="${p.clubId === c.id}" ${locked ? 'aria-disabled="true"' : ''}>${clubImg(c.id)}<span>${c.name}<small>${STADIUM_NAME[c.stadium]!.replace(/^(Stadion|Lapangan) /, '')}</small></span></button>`).join('')}</div></fieldset></div></div>
  <aside class="fitting"><div class="spot me-card">${scene(p, `<canvas id="pv" width="520" height="620" aria-label="Pratinjau pemukul di arena"></canvas>${heroImg(p)}`)}
    <h3 id="me-name">${esc(p.name) || 'Senja'}</h3><p><span>${heroName(p)}, ${club.name}</span></p>
    <div class="me-ult" style="--k:${u.color}"><small>Jurus</small><b>${u.name}</b><span>${ULT_TEXT[u.kind]}</span></div></div>
  <div class="me-go">${back(forCareer ? 'play' : 'title')}<button class="btn gold" data-act="${forCareer ? 'career-create' : 'profile-save'}">${forCareer ? 'Mulai karier' : 'Simpan profil'}</button></div></aside></section>`
}

export const VOLUME = ['Mati', 'Pelan', 'Sedang', 'Keras']
const ASSIST = [['otomatis', 'Ikuti liga', 'Penuh, lalu minimal di liga ketiga'], ['pemula', 'Penuh', 'Cincin berwarna, bola luar ditandai'], ['lanjut', 'Minimal', 'Hanya kotak dan cincin putih']] as const

const KEYS: Array<[string[], string]> = [[['Spasi'], 'Ayun'], [['1', '2', '3'], 'Fokus, Kuat, Lari'], [['E'], 'Jurus'], [['P'], 'Jeda'], [['R'], 'Ulangi bola di latihan']]

const toggle = (k: string, on: boolean, label: string, sub: string): string => `<button class="toggle set-row" role="switch" aria-checked="${on}" data-act="set" data-k="${k}">${SETTING_ART[k]}<span>${label}<small>${sub}</small></span><i></i></button>`
const volume = (o: Settings, k: 'music' | 'crowd', label: string, sub: string): string => `<fieldset class="set-row vol" ${o.mute ? 'data-off' : ''}><legend>${label}</legend>${SETTING_ART[k]}<span aria-hidden="true">${label}<small>${sub}</small></span><div class="bars4">${VOLUME.map((n, v) => `<button data-act="vol" data-k="${k}" data-v="${v}" aria-pressed="${v === o[k]}"><span aria-hidden="true">${[1, 2, 3].map((b) => `<i${b <= v ? ' class="lit"' : ''}></i>`).join('')}</span>${n}</button>`).join('')}</div></fieldset>`
/** Baris suara dan pilihan bantuan juga dipakai di jendela jeda. */
export const soundRows = (o: Settings): string => `${toggle('mute', !o.mute, 'Suara', 'Semua suara permainan')}${volume(o, 'music', 'Musik', 'Lagu menu dan stadion')}${volume(o, 'crowd', 'Penonton', 'Sorak dan suasana stadion')}`
export const assistCards = (o: Settings): string => `<fieldset class="assist"><legend>Bantuan zona dan cincin</legend>${ASSIST.map(([v, n, t]) => `<button data-act="assist" data-v="${v}" aria-pressed="${o.assist === v}">${assistArt(v)}<b>${n}</b><small>${t}</small></button>`).join('')}</fieldset>`

/** Pengaturan: suara dan permainan di kiri, kartu pemain di kanan. Setiap perubahan langsung tersimpan. */
export function settings(s: SaveData, account: AccountView | null = null): string {
  const o = s.settings, p = (s.career as Career).profile
  return `<section class="market club set-page"><div class="stall"><div class="tabs2"><h2 class="tab-title">Pengaturan</h2>${close('Tutup pengaturan')}</div>
  <div class="sheet-body sets">${account ? accountRow(account) : ''}<section><h3>Suara</h3>${soundRows(o)}</section>
  <section><h3>Permainan</h3>${assistCards(o)}
  ${toggle('reduceMotion', o.reduceMotion, 'Kurangi gerak', 'Kamera diam, tanpa guncangan')}${toggle('leftButton', o.leftButton, 'Tombol Ayun di kiri', 'Untuk ibu jari kiri di layar sentuh')}</section>
  <section class="keys"><h3>Tombol papan ketik</h3><dl>${KEYS.map(([k, t]) => `<div><dt>${k.map((x) => `<kbd>${x}</kbd>`).join('')}</dt><dd>${t}</dd></div>`).join('')}</dl></section></div></div>
  <aside class="fitting"><div class="spot me-card">${scene(p, heroImg(p))}<h3>${esc(p.name)}</h3><p><span>${heroName(p)}, ${p.hand === 'R' ? 'kanan' : 'kidal'}</span></p><button class="btn gold" data-act="profile">Ubah profil</button></div>
  <div class="set-say"><img src="${asset('people/sari-tunjuk')}" alt=""><p>${account?.user ? 'Progresmu ikut tersimpan di akun Google.' : 'Pilihanmu langsung tersimpan di perangkat ini.'}</p></div></aside></section>`
}

export const stageName = (f: Fixture): string => (f.stage === 'reguler' ? `Putaran ${f.round + 1} dari 14` : f.stage === 'semifinal' ? 'Semifinal' : 'Final')
