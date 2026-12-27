import { LEVEL_NAME, LEVELS, type Level } from '../data/balance'
import { CITIES, STADIUM_NAME, areRivals, clubById } from '../data/clubs'
import type { SaveData } from '../storage/save'
import { asset, close, esc } from './dom'
import { LEVEL_BADGE, clubImg } from './modes'

export interface QuickCfg { opp: string; side: 0 | 1; level: Level; stadium: string }
export type QuickTab = 'lawan' | 'stadion'
const LEVEL_NOTE: Record<Level, string> = { pesisir: 'Lemparan tanpa slider.', antarkota: 'Slider mulai muncul.', nasional: 'Semua jenis lemparan, tanpa warna bantuan.' }

/** Laga Cepat: lawan dan stadion dipilih di kiri, kartu laga di kanan selalu mengikuti pilihan. `arena` adalah stadion yang dipakai latar. */
export function quick(s: SaveData, q: QuickCfg, tab: QuickTab, arena: string): string {
  const p = s.profile, foes = CITIES.filter((c) => c.id !== p.clubId), guess = !q.stadium && !q.opp && !q.side
  const pick = (k: keyof QuickCfg, v: string, inner: string, name: string, cls = ''): string => `<button class="${cls}" data-act="q-set" data-k="${k}" data-v="${v}" aria-pressed="${String(q[k]) === v}" aria-label="${name}" title="${name}">${inner}</button>`
  const cities = `<div class="sheet-body pick-city"><header><h3>${q.opp ? clubById(q.opp).name : 'Lawan acak'}</h3><span><i class="tick" aria-hidden="true"></i>${foes.filter((c) => s.beaten.includes(c.id)).length} dari ${foes.length} sudah dikalahkan</span></header>
  <div class="cities">${pick('opp', '', '<span class="any">?</span><small>Acak</small>', 'Lawan acak')}${foes.map((c) => { const won = s.beaten.includes(c.id); return pick('opp', c.id, `<img src="${asset(`logos/${c.logo}`)}" alt="">${won ? '<i class="tick"></i>' : ''}`, `${c.name}${won ? ', sudah dikalahkan' : ''}`) }).join('')}</div></div>`
  const homeArt = guess ? '<span class="any">?</span>' : `<img src="${asset(`stadiums/${clubById(q.side ? p.clubId : q.opp).stadium}`)}" alt="">`
  const arenas = `<div class="sheet-body pick-arena"><header><h3>${q.stadium ? STADIUM_NAME[q.stadium] : 'Kandang tuan rumah'}</h3></header>
  <div class="stadiums">${pick('stadium', '', `${homeArt}<small>Kandang tuan rumah</small>`, 'Kandang tuan rumah', 'house')}${Object.entries(STADIUM_NAME).map(([id, n]) => pick('stadium', id, `<img src="${asset(`thumbs/${id}`)}" alt=""><small>${n}</small>`, n)).join('')}</div></div>`
  const mine = `<figure>${clubImg(p.clubId)}<figcaption>${clubById(p.clubId).city}<small>${q.side ? 'Tuan rumah' : 'Tamu'}</small></figcaption></figure>`
  const foe = `<figure>${q.opp ? clubImg(q.opp) : '<span class="logo any">?</span>'}<figcaption>${q.opp ? clubById(q.opp).city : 'Acak'}<small>${q.side ? 'Tamu' : 'Tuan rumah'}</small></figcaption></figure>`
  const rival = q.opp && areRivals(p.clubId, q.opp)
  return `<section class="market club quick-page" data-tab="${tab}"><div class="stall"><div class="tabs2"><h2 class="sr">Laga Cepat</h2><div class="tab-set" role="tablist">${([['lawan', 'Lawan'], ['stadion', 'Stadion']] as const).map(([k, n]) => `<button role="tab" data-act="quick-tab" data-v="${k}" aria-selected="${tab === k}">${n}</button>`).join('')}</div>${close('Tutup Laga Cepat')}</div>${tab === 'lawan' ? cities : arenas}</div>
  <aside class="fitting"><div class="next-card" style="background-image:linear-gradient(#1d152633,#1d1526c9),url(${asset(`stadiums/${arena}`)})"><h3>Laga Cepat</h3><div class="pair">${q.side ? foe : mine}<i>${rival ? `<img class="rival" src="${asset('badges/rival')}" alt="Laga rival">` : 'VS'}</i>${q.side ? mine : foe}</div><footer><span>${guess ? 'Kandang lawan' : STADIUM_NAME[arena]}<small>Tanpa energi dan hadiah karier</small></span><button class="btn gold" data-act="quick-start">Mulai laga</button></footer></div>
  <div class="plan setup"><fieldset><legend>Tingkat</legend><div class="levels">${LEVELS.map((l) => pick('level', l, `<img src="${asset(`badges/${LEVEL_BADGE[l]}`)}" alt=""><b>${LEVEL_NAME[l].replace('Liga ', '')}</b>`, LEVEL_NAME[l])).join('')}</div><p role="status">${LEVEL_NOTE[q.level]}</p></fieldset>
  <fieldset><legend>Main sebagai</legend><div class="seg">${pick('side', '1', 'Tuan rumah', 'Tuan rumah, memukul di bawah')}${pick('side', '0', 'Tamu', 'Tamu, memukul di atas')}</div><p>${esc(p.name)} memukul di urutan ketiga.</p></fieldset></div></aside></section>`
}
