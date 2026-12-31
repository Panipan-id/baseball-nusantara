import { DECK } from '../data/balance'
import { clubById } from '../data/clubs'
import { faceArt, overall, rankOf, heroOf } from '../data/players'
import { reserves, squadPlayer, type Career } from '../career/career'
import { releaseValue } from '../career/deck'
import { AVATAR_ID } from '../career/roster'
import type { Player } from '../core/types'
import type { SaveData } from '../storage/save'
import { asset, close, esc } from './dom'
import { figure } from './figure'
import { ATTR_NAME, coin, num, rankChip, starTag } from './home'
import { clubImg } from './modes'

const body = (c: Career, p: Player): string => p.id === AVATAR_ID ? figure(c.profile.hero) : asset(faceArt(p.look))
const mean = (list: Player[], k: 'contact' | 'power' | 'speed'): number => Math.round(list.reduce((a, p) => a + p[k], 0) / list.length)
const meters = (p: { contact: number; power: number; speed: number }): string => `<ul class="meters">${(['contact', 'power', 'speed'] as const).map((k) => `<li><i class="at-${k}">${ATTR_NAME[k][0]}</i><span>${ATTR_NAME[k]}</span><em style="--v:${p[k]}%"></em><b>${p[k]}</b></li>`).join('')}</ul>`

const ATTRS = ['contact', 'power', 'speed'] as const
/** Atribut terkuat pemain. Seri dimenangkan urutan Contact, Power, Speed. */
export const best = (p: Player): (typeof ATTRS)[number] => ATTRS.reduce((a, k) => (p[k] > p[a] ? k : a))

/** Skuad: urutan pukul dan cadangan sebagai kartu, pemain terpilih tampil besar di samping. */
export function squad(s: SaveData, sel: string | null, locked: boolean): string {
  const c = s.career!, nine = c.lineup.map((id) => squadPlayer(c, id)), bench = reserves(c).sort((a, b) => overall(b) - overall(a))
  const me = squadPlayer(c, sel ?? AVATAR_ID), at = c.lineup.indexOf(me.id), picked = sel ? me : null
  const card = (p: Player, n: number): string => {
    // Selisih nilai hanya muncul pada pertukaran yang mengubah isi lineup.
    const diff = picked && picked.id !== p.id && (n > 0) !== (at >= 0) && !locked ? overall(n > 0 ? picked : p) - overall(n > 0 ? p : picked) : null
    return `<li><button class="pcard r-${heroOf(p.look) ? 'H' : rankOf(p)} ${p.id === AVATAR_ID ? 'me' : ''}" data-act="lineup-pick" data-v="${esc(p.id)}" aria-pressed="${sel === p.id}" aria-label="${n ? `Urutan ${n}` : 'Cadangan'}, ${esc(p.name)}, nilai ${overall(p)}, unggul di ${ATTR_NAME[best(p)]}">${rankChip(p)}${n ? `<i class="nth">${n}</i>` : ''}<img src="${body(c, p)}" alt=""><b>${esc(p.name.split(' ')[0]!)}</b><small>${overall(p)}<i class="best at-${best(p)}">${ATTR_NAME[best(p)][0]}</i></small>${diff == null || !diff ? '' : `<em class="${diff > 0 ? 'up' : 'down'}">${diff > 0 ? '+' : ''}${diff}</em>`}</button></li>`
  }
  const tip = locked ? 'Lineup terkunci selama laga karier berjalan.' : !sel ? 'Pilih dua pemain untuk bertukar tempat.' : at >= 0 ? `Ketuk pemain lain untuk ditukar dengan ${esc(me.name.split(' ')[0]!)}.` : 'Ketuk pemain di lineup untuk memasukkan cadangan ini.'
  const free = at < 0 && c.squad.length > DECK.minSquad && !locked
  const empty = Math.max(1, 9 - bench.length), home = clubById(c.profile.clubId)
  return `<section class="market club squad-page"><div class="shop-bg" style="background-image:url(${asset('stadiums/ruang-latihan')})"></div><div class="stall"><div class="tabs2"><h2 class="tab-title">Skuad</h2><span class="purse">${coin}<b>${num(c.coins)}</b></span>${close('Tutup skuad')}</div>
  <div class="sheet-body squad"><header><h3>Urutan pukul</h3><span class="hint" aria-hidden="true">${tip}</span></header><ol class="nine">${nine.map((p, i) => card(p, i + 1)).join('')}<li class="tip" role="status"><span>${tip}</span><img src="${asset('people/pelatih')}" alt=""></li></ol>
  <header><h3>Cadangan</h3><span>${c.squad.length} dari ${DECK.maxSquad} pemain</span></header><ul class="nine subs">${bench.map((p) => card(p, 0)).join('')}${Array.from({ length: empty }, (_, i) => (i ? `<li class="gap ${bench.length + i > 4 ? 'far' : ''}"></li>` : '<li><button class="pcard add" data-act="scout"><span>+</span><b>Cari pemain</b></button></li>')).join('')}</ul></div></div>
  <aside class="fitting"><div class="spot r-${heroOf(me.look) ? 'H' : rankOf(me)}"><div class="spot-art" style="--bg:url(${asset(`stadiums/${home.stadium}`)})"><img src="${body(c, me)}" alt=""><strong class="ball">${overall(me)}</strong></div>
    <h3>${esc(me.name)}</h3><p>${rankChip(me)}${starTag(me)}<span>${at >= 0 ? `Pemukul ke-${at + 1}` : 'Cadangan'}, ${me.hand === 'R' ? 'kanan' : 'kidal'}</span></p>${meters(me)}
    ${me.id === AVATAR_ID ? '<button class="btn" data-act="train-tab">Tingkatkan di Toko</button>' : at >= 0 ? '' : `<button class="btn price let-go" data-act="release" data-v="${esc(me.id)}" aria-label="Lepas ${esc(me.name)}, dapat ${releaseValue(me)} koin" ${free ? '' : 'disabled'}>${free ? `Lepas +${coin}${releaseValue(me)}` : locked ? 'Terkunci' : `Minimal ${DECK.minSquad} pemain`}</button>`}</div>
  <div class="club-avg" style="--c:${home.primary}">${clubImg(c.profile.clubId)}<div><b>${home.name}</b><small>Rata-rata lineup</small></div><strong>${Math.round(nine.reduce((a, p) => a + overall(p), 0) / 9)}</strong><p>${(['contact', 'power', 'speed'] as const).map((k) => `<span class="at at-${k}"><i>${ATTR_NAME[k][0]}</i>${mean(nine, k)}</span>`).join('')}</p></div></aside></section>`
}
