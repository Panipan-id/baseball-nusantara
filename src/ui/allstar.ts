import { ACCOUNT, LEVEL_NAME } from '../data/balance'
import { ALL_STARS, STADIUM_NAME, clubById } from '../data/clubs'
import { faceArt, heroOf, overall, rankOf } from '../data/players'
import { AVATAR_ID } from '../career/roster'
import type { Region } from '../career/cup'
import type { MatchState } from '../core/match'
import type { Player } from '../core/types'
import type { SaveData } from '../storage/save'
import { asset, close, esc } from './dom'
import { figure } from './figure'
import { ATTR_NAME, bolt, rankChip } from './home'
import { clubImg } from './modes'
import { best } from './club'

const ATTRS = ['contact', 'power', 'speed'] as const
const REGIONS: Region[] = ['barat', 'timur']
export const lineupMean = (l: Player[], f: (p: Player) => number = overall): number => Math.round(l.reduce((a, p) => a + f(p), 0) / l.length)

/** All Star: susunan yang terlihat di sini persis yang turun ke lapangan. */
export function allstar(s: SaveData, m: MatchState, tab: Region): string {
  const team = (k: Region): Player[] => m.teams[m.teams[0].clubId === k ? 0 : 1].lineup
  const mine = m.teams[1].clubId as Region, live = s.active?.kind === 'allstar', p = s.profile
  // Bintang regu: nilai tertinggi, seri dimenangkan urutan pukul lebih awal.
  const ace = (k: Region): Player => team(k).reduce((a, q) => (overall(q) > overall(a) ? q : a)), top = ace(tab).id
  const body = (q: Player): string => q.id === AVATAR_ID ? figure(p.hero) : asset(faceArt(q.look))
  const card = (q: Player, i: number): string => {
    const me = q.id === AVATAR_ID, club = me ? p.clubId : q.id.split('-')[0]!
    return `<li><div class="pcard r-${heroOf(q.look) ? 'H' : rankOf(q)} ${me ? 'me' : ''} ${q.id === top ? 'top' : ''}" style="--c:${clubById(club).primary}">${rankChip(q)}<i class="nth"><span class="sr">Urutan </span>${i + 1}</i><img src="${body(q)}" alt=""><b>${esc(q.name.split(' ')[0]!)}</b><small><span class="sr">Nilai </span>${overall(q)}<i class="best at-${best(q)}"><span class="sr">, unggul di ${ATTR_NAME[best(q)]}</span><span aria-hidden="true">${ATTR_NAME[best(q)][0]}</span></i></small>${clubImg(club, 'from-club')}${q.id === top ? '<em class="ace"><i aria-hidden="true">★</i><span>Bintang</span></em>' : ''}</div></li>`
  }
  const crest = (k: Region): string => `<figure class="${k === mine ? 'mine' : ''}"><img class="logo" src="${asset(`logos/${ALL_STARS[k].club.logo}`)}" alt=""><figcaption>${ALL_STARS[k].club.city}<small>Nilai ${lineupMean(team(k))}</small></figcaption></figure>`
  const rival = (k: Region): string => { const q = ace(k); return `<li class="${k}"><img src="${body(q)}" alt=""><span><strong>${esc(q.name.split(' ')[0]!)}</strong><small>Bintang ${ALL_STARS[k].club.city}, ${overall(q)}</small></span></li>` }
  const duel = ATTRS.map((a) => { const [b, t] = REGIONS.map((k) => lineupMean(team(k), (q) => q[a])) as [number, number]; return `<li><b class="${b > t ? 'up' : ''}">${b}</b><em class="west" style="--v:${b}%"></em><span>${ATTR_NAME[a]}</span><em class="east" style="--v:${t}%"></em><b class="${t > b ? 'up' : ''}">${t}</b></li>` }).join('')
  return `<section class="market club star-page" data-tab="${tab}"><div class="shop-bg" style="background-image:url(${asset(`stadiums/${m.stadium}`)})"></div><div class="stall"><div class="tabs2"><h2 class="sr">All Star</h2><div class="tab-set" role="tablist">${REGIONS.map((k) => `<button role="tab" data-act="star-tab" data-v="${k}" aria-selected="${tab === k}"><img src="${asset(`logos/${ALL_STARS[k].club.logo}`)}" alt="">${ALL_STARS[k].club.city}</button>`).join('')}</div><div class="league-tag"><img src="${asset('badges/all-star')}" alt=""><span>All Star<small>Tingkat ${LEVEL_NAME[m.level]}</small></span></div>${close('Tutup All Star')}</div>
  <div class="sheet-body squad"><header><h3>${tab === mine ? 'Regu Anda' : 'Regu lawan'}</h3><ul class="from-list" aria-label="Klub asal pemain">${ALL_STARS[tab].from.map((id) => `<li title="${clubById(id).name}">${clubImg(id)}</li>`).join('')}</ul></header>
  <ol class="nine">${team(tab).map(card).join('')}<li class="tip"><span>${tab === mine ? 'Anda memukul ketiga, bersama delapan pemain terbaik wilayah ini.' : 'Sembilan pemain terbaik dari empat klub wilayah lawan.'}</span><img src="${asset(tab === mine ? 'people/pelatih' : 'people/pencatat')}" alt=""></li></ol></div></div>
  <aside class="fitting"><div class="next-card" style="background-image:linear-gradient(#1d152633,#1d1526c9),url(${asset(`stadiums/${m.stadium}`)})"><h3>Barat lawan Timur</h3><div class="pair">${crest('barat')}<i>VS</i>${crest('timur')}</div><ul class="aces" aria-label="Bintang tiap regu">${REGIONS.map(rival).join('')}</ul><footer><span>${STADIUM_NAME[m.stadium]}<small>${live ? LEVEL_NAME[m.level] : `${bolt}${ACCOUNT.energyPerMatch} energi`}</small></span><button class="btn gold" data-act="${live ? 'resume-match' : 'allstar-start'}">${live ? 'Lanjutkan laga' : 'Mulai All Star'}</button></footer></div>
  <div class="plan duel"><h3>Rata-rata regu</h3><p aria-hidden="true"><b>Barat</b><b>Timur</b></p><ul>${duel}</ul></div></aside></section>`
}
