import { ACCOUNT, CUP, LEVELS, LEVEL_NAME } from '../data/balance'
import { CITIES, albumCities, STADIUM_NAME, clubById } from '../data/clubs'
import { ROUND_NAME, nextTie, tieWinner, type Cup, type Tie } from '../career/cup'
import { GEAR } from '../career/roster'
import type { SaveData } from '../storage/save'
import type { MatchState } from '../core/match'
import { lineupMean } from './allstar'
import { asset, close } from './dom'
import { figure } from './figure'
import { attrTag, bolt, coin } from './home'
import { confetti } from './hud'
import { LEVEL_BADGE, clubImg } from './modes'

/** Enam bat yang dipajang di rak. */
const RACK = ['bat-garuda', 'bat-batik', 'bat-maung', 'bat-komodo', 'bat-megamendung', 'bat-bromo']
/** Bola emas di atas tumpuan, gambar sendiri untuk home run karier. */
const GOLD_BALL = '<svg viewBox="0 0 120 132" aria-hidden="true"><g stroke="#1d1526" stroke-width="5" stroke-linejoin="round"><path d="M30 126h60l-6-18H36z" fill="#7a3f1c"/><path d="M44 108h32l5-20H39z" fill="#e79a1e"/><circle cx="60" cy="50" r="44" fill="#ffc93c"/></g><path d="M31 26q22 24 0 48M89 26q-22 24 0 48" fill="none" stroke="#b5561a" stroke-width="4.500"/><path d="M34 34l9-4M40 46l10-1M40 56l10 2M33 67l9 5M86 34l-9-4M80 46l-10-1M80 56l-10 2M87 67l-9 5" stroke="#b5561a" stroke-width="4" stroke-linecap="round"/><path d="M42 18q14-9 32-3" fill="none" stroke="#fff6cf" stroke-width="6" stroke-linecap="round"/></svg>'

export function shelf(s: SaveData): string {
  const c = s.career!, bats = GEAR.filter((g) => RACK.includes(g.id)), own = c.profile.clubId, album = albumCities(s.beaten, own), got = album.length, beat = CITIES.filter((k) => k.id !== own && s.beaten.includes(k.id)).length, img = (a: string): string => `<img src="${asset(a)}" alt="">`
  const LOCK = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke-width="3" d="M7 11V8a5 5 0 0 1 10 0v3"/><rect x="4" y="10.500" width="16" height="11" rx="2.500"/></svg>'
  /** Satu benda di rak. Menekannya membuka mode tempat benda itu diraih. */
  const prize = (art: string, n: number, label: string, note: string, how: string, act: string, cls = ''): string => `<li class="prize ${n ? '' : 'off'} ${cls}"><button data-act="${act}" aria-label="${label}, ${n ? `${n}, ${note}` : `belum diraih, ${how}`}"><span class="glow">${art}</span>${n ? `<b class="tally">${n}</b>` : LOCK}<span class="plate">${label}<small>${n ? note : how}</small></span></button></li>`
  const cups = s.cupTitles + c.titles.length
  const say = got === CITIES.length ? 'Album penuh! Semua kota sudah Anda kalahkan.' : beat ? `Tinggal ${CITIES.length - got} kota lagi. Mode apa pun dihitung.` : 'Kalahkan sebuah kota di mode apa pun untuk menempel stikernya.'
  return `<section class="market shelf"><div class="shop-bg" style="background-image:url(${asset(`stadiums/${clubById(own).stadium}`)})"></div><div class="stall"><div class="tabs2"><h2 class="tab-title">Lemari Piala</h2><p class="league-tag"><img src="${asset('badges/spesial')}" alt=""><span>${cups} gelar</span></p>${close('Tutup lemari piala')}</div>
  <div class="cabinet"><ul class="plank" aria-label="Gelar juara">${prize(img('badges/spesial'), s.cupTitles, 'Piala Nusantara', 'gelar juara', 'Menangi empat babak', 'cup')}${LEVELS.map((l) => { const won = c.titles.filter((t) => t.level === l).map((t) => t.season); return prize(img(`badges/${LEVEL_BADGE[l]}`), won.length, `Juara ${LEVEL_NAME[l].replace('Liga ', '')}`, `Musim ${won.slice(-3).join(', ')}`, 'Menangi final liga', 'career') }).join('')}</ul>
  <ul class="plank three" aria-label="Rekor">${prize(GOLD_BALL, c.total.hr, 'Home run karier', `dari ${c.total.h} hit`, 'Main di Karier', 'career')}${prize(img('badges/derbi'), s.derby.best, 'Rekor derbi', `Terjauh ${Math.round(s.derby.far)} m`, 'Ikuti Home Run Derbi', 'derby', 'wide')}${prize(img('badges/rival'), beat, 'Kota dikalahkan', `dari ${CITIES.length - 1} kota`, 'Menangi satu laga', 'quick')}</ul>
  <ul class="plank rack" aria-label="Koleksi bat">${bats.map((g) => { const on = c.owned.includes(g.id), name = g.name.replace('Bat ', ''); return `<li class="${on ? '' : 'off'}"><button data-act="shelf-bat" data-v="${on ? 1 : 0}" aria-label="${g.name}, ${on ? 'dimiliki, buka Inventori' : `belum dimiliki, ${g.cost} koin di Toko`}"><img src="${asset(`heroes/${g.id}`)}" alt=""><span class="${name.length > 9 ? 'slim' : ''}">${name}</span>${on ? attrTag(g.attr, g.bonus) : `<em>${coin}${g.cost}</em>`}</button></li>` }).join('')}</ul></div></div>
  <aside class="album-book"><header><h3>Album Kota</h3><span class="live-bar mast" style="--v:${(got / CITIES.length) * 100}%"><b>${got}/${CITIES.length}</b></span></header>
  <ul class="stickers">${CITIES.map((k, i) => { const on = album.includes(k); return `<li class="${on ? '' : 'off'} ${k.id === own ? 'own' : ''}" style="--r:${((i * 7) % 5) - 2}deg;--c:${k.primary}" title="${k.name}"><img src="${asset(`logos/${k.logo}`)}" alt="${k.name}${on ? '' : ', belum dikalahkan'}"><small>${k.id === own ? 'Klub Anda' : k.city}</small></li>` }).join('')}</ul>
  <footer><img src="${asset('people/fan')}" alt=""><p>${say}</p><button class="btn gold" data-act="quick">Cari lawan</button></footer></aside></section>`
}

const COLS = ['16 besar', 'Perempat final', 'Semifinal'] as const
/** Bagan dua sisi: undian ke-1 sampai 4 di kiri, ke-5 sampai 8 di kanan, final di tengah. */
export function cup(s: SaveData, m: MatchState | null): string {
  const c: Cup = s.cup!, t = nextTie(c), won = c.champion === c.me, live = s.active?.kind === 'piala', byRound = [0, 1, 2, 3].map((r) => c.ties.filter((x) => x.round === r))
  const tie = (x: Tie | undefined): string => {
    if (!x) return '<div class="tie empty"><span>?</span><span>?</span></div>'
    const mine = x.home === c.me || x.away === c.me, win = x.score ? tieWinner(x) : null
    return `<div class="tie ${mine ? 'mine' : ''} ${x === t ? 'now' : ''}">${([['home', 1], ['away', 0]] as const).map(([k, i]) => `<span class="${x[k] === c.me ? 'own' : ''} ${win ? (win === x[k] ? 'win' : 'gone') : ''}" style="--c:${clubById(x[k]).primary}">${clubImg(x[k])}<i class="long ${clubById(x[k]).city.length > 8 ? 'slim' : ''}">${clubById(x[k]).city}</i><i class="code" aria-hidden="true">${clubById(x[k]).short}</i><b>${x.score ? x.score[i] : ''}</b></span>`).join('')}</div>`
  }
  const through = (x: Tie | undefined): boolean => !!x?.score && tieWinner(x) === c.me
  const side = (right: boolean): string => { const cols = COLS.map((name, r) => { const n = 4 >> r, from = right ? n : 0; return `<div class="round r${r}"><h3>${name}</h3><div>${Array.from({ length: n }, (_, i) => { const x = byRound[r]![from + i]; return `<div class="leg ${through(x) ? 'path' : ''}">${tie(x)}</div>` }).join('')}</div></div>` }); return `<div class="wing ${right ? 'right' : 'left'}">${(right ? cols.reverse() : cols).join('')}</div>` }
  const lost = c.out ? c.ties.find((x) => x.score && (x.home === c.me || x.away === c.me) && tieWinner(x) !== c.me) : null
  const opp = t && (t.home === c.me ? t.away : t.home), rate = (id: string): string => (m ? `<small>Nilai ${lineupMean(m.teams[m.teams[0].clubId === id ? 0 : 1].lineup)}</small>` : '')
  // Empat pos menuju piala: lawan tiap babak beserta skornya dari sisi pemain.
  const trek = ROUND_NAME.map((name, r) => {
    const x = byRound[r]!.find((k) => k.home === c.me || k.away === c.me), foe = x && (x.home === c.me ? x.away : x.home), won = x?.score ? tieWinner(x) === c.me : null
    const [a, b] = x?.score ? (x.home === c.me ? [x.score[1], x.score[0]] : x.score) : [0, 0]
    const say = won == null ? (x ? 'laga berikutnya' : c.out ? 'tidak dimainkan' : 'belum terbuka') : `${won ? 'menang' : 'kalah'} ${a}–${b}`
    return `<li class="${won == null ? (x === t && t ? 'now' : 'wait') : won ? 'win' : 'lose'}" aria-label="${name}${foe ? ` lawan ${clubById(foe).city}` : ''}, ${say}">${foe ? clubImg(foe) : `<span class="logo any">?</span>`}<span><b>${COLS[r] ?? 'Final'}</b><small>${won == null ? (x ? clubById(foe!).city : c.out ? 'Terlewat' : 'Menunggu') : `${won ? 'Menang' : 'Kalah'} ${a}–${b}`}</small></span></li>`
  }).join('')
  const mid = t && opp
    ? `<div class="next-card" style="background-image:linear-gradient(#1d152633,#1d1526c9),url(${asset(`stadiums/${t.round === 3 ? 'nasional-malam' : clubById(t.home).stadium}`)})"><h3>${ROUND_NAME[t.round]}</h3><div class="pair"><figure>${clubImg(c.me)}<figcaption>${clubById(c.me).city}${rate(c.me)}</figcaption></figure><i>VS</i><figure>${clubImg(opp)}<figcaption>${clubById(opp).city}${rate(opp)}</figcaption></figure></div><footer><span>${STADIUM_NAME[t.round === 3 ? 'nasional-malam' : clubById(t.home).stadium]}<small>${live ? `Setara ${LEVEL_NAME[CUP.levels[t.round]!]}` : `${bolt}${ACCOUNT.energyPerMatch} energi`}</small></span><button class="btn gold" data-act="cup-play">${live ? 'Lanjutkan laga' : 'Main'}</button></footer></div>`
    : `<div class="next-card champ" style="background-image:linear-gradient(#1d152600 30%,#1d1526d9),url(${asset(won ? 'panels/juara' : 'panels/suporter')})"><h3>${won ? 'Anda juara!' : `${clubById(c.champion!).city} juara!`}</h3><footer>${clubImg(c.champion!)}<span>${won ? `Gelar ke-${s.cupTitles}` : lost ? `Anda gugur di ${ROUND_NAME[lost.round].toLowerCase()}` : ''}</span><button class="btn gold" data-act="cup-new">Undian baru</button></footer></div>`
  // Podium: piala selama turnamen berjalan, avatar bila juara, lambang juaranya bila gugur.
  const podium = won ? `<img class="hero" src="${figure(s.profile.hero)}" alt=""><img class="mug" src="${asset('badges/spesial')}" alt="">` : c.champion ? `${clubImg(c.champion, 'king')}<img class="mug" src="${asset('badges/spesial')}" alt="">` : `<img src="${asset('badges/spesial')}" alt="">`
  return `<section class="cup-page"><div class="shop-bg" style="background-image:url(${asset('stadiums/nasional-malam')})"></div><header><h2 class="tab-title"><img src="${asset('badges/spesial')}" alt="">Piala Nusantara</h2><ol class="trek" aria-label="Perjalanan Anda">${trek}</ol><button class="purse" data-act="shelf" aria-label="${s.cupTitles} gelar, buka lemari piala"><b>${s.cupTitles} gelar</b></button>${close('Tutup piala')}</header>
  <div class="tree ${won ? 'glory' : ''}">${won ? confetti() : ''}${side(false)}<div class="heart"><div class="cup-top ${c.champion ? 'pair-up' : ''} ${won ? 'lit' : ''}"><i class="rays" aria-hidden="true"></i>${podium}</div><div class="final-tie"><h3>Final</h3>${tie(byRound[3]![0])}</div>${mid}</div>${side(true)}</div></section>`
}
