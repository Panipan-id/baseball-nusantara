import { ACCOUNT, CAREER, DECK, GOALS, LEVEL_NAME, LEVELS } from '../data/balance'
import { CITIES, albumCities, clubById } from '../data/clubs'
import { faceArt, heroOf, overall, rankOf, starRating } from '../data/players'
import { avg, score } from '../core/match'
import type { Player } from '../core/types'
import { careerScore, goalReady, goalValue, lifeXp, missionFor, nextFixture, reserves, seasonStats, squadPlayer, type GoalId } from '../career/career'
import { dayKey, energyNow, energyWait, levelOf } from '../career/account'
import { packById } from '../career/deck'
import { maxEnergy, readyPrograms } from '../career/gym'
import { AVATAR_ID, type Attr, type Slot } from '../career/roster'
import { myScore, standings, winnerOf } from '../career/season'
import type { SaveData } from '../storage/save'
import { ONLINE } from '../data/online'
import { asset, esc } from './dom'
import { figure } from './figure'
import { halfName } from './hud'
import { LEVEL_BADGE, MODE_NAME, clubImg } from './modes'
import { stageName } from './screens'

export const num = (n: number): string => n.toLocaleString('id-ID')
const STAR = 'M12 2l3 6.6 7.1.8-5.3 4.9 1.5 7.1L12 17.8 5.7 21.4l1.5-7.1L1.9 9.4 9 8.6z'
export const coin = '<svg class="coin" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="#f5b92e" stroke="#1d1526" stroke-width="2.6"/><circle cx="16" cy="16" r="9.6" fill="none" stroke="#a86a0c" stroke-width="1.6"/><path d="M11.500 9q4.500 7 0 14M20.500 9q-4.500 7 0 14" fill="none" stroke="#a81f2b" stroke-width="2" stroke-linecap="round"/></svg>'
export const bolt = '<svg class="bolt" viewBox="0 0 32 32" aria-hidden="true"><path d="M19 2L6 18h8l-3 12 15-18h-9z" fill="#ffd84a" stroke="#1d1526" stroke-width="2.6" stroke-linejoin="round"/></svg>'
const ICON: Record<string, string> = {
  account: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4.500 4-6.500 8-6.500s7 2 8 6.500"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>',
}
export const clock = (ms: number): string => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
export function energyText(s: SaveData, now = Date.now()): { v: number; max: number; wait: string } { const e = energyNow(s.energy, now, maxEnergy(s.career!)), max = maxEnergy(s.career!); return { v: e.v, max, wait: e.v >= max ? 'penuh' : `+1 dalam ${clock(energyWait(e, now, max))}` } }

export function wallet(s: SaveData): string {
  const c = s.career!, l = levelOf(lifeXp(c)), e = energyText(s)
  return `<div class="wallet-bar"><div class="stat lv" role="img" aria-label="Level ${l.level}, ${l.into} dari ${l.need} XP"><span class="lv-star"><svg viewBox="0 0 24 24"><path d="${STAR}"/></svg><b>${l.level}</b></span><span class="meter" style="--v:${(l.into / l.need) * 100}%"><b>${l.into}/${l.need}</b><small>XP</small></span></div>
  <button class="stat en" data-act="energy" aria-label="Energi ${e.v} dari ${e.max}">${bolt}<span class="meter" style="--v:${Math.min(100, (e.v / e.max) * 100)}%"><b data-energy>${e.v}/${e.max}</b><small data-wait>${e.wait}</small></span></button>
  <button class="stat co" data-act="coins" aria-label="${c.coins} koin, cara menambah">${coin}<span class="meter"><b>${num(c.coins)}</b><i>+</i></span></button></div>`
}
export const rankChip = (p: Player): string => `<i class="rank r-${heroOf(p.look) ? 'H' : rankOf(p)}">${heroOf(p.look) ? 'H' : rankOf(p)}</i>`
export const canFullscreen = (): boolean => document.fullscreenEnabled === true

/** Lima laga liga yang tampil di jadwal beranda, berpusat pada laga berikutnya. */
function strip(c: SaveData['career'] & object, shift: number): string {
  const me = c.profile.clubId, mine = c.fixtures.filter((f) => f.home === me || f.away === me), next = nextFixture(c), at = next ? mine.indexOf(next) : mine.length - 1
  const from = Math.max(0, Math.min(mine.length - 5, at - 2 + shift)), view = mine.slice(from, from + 5)
  return `<div class="strip"><button class="arrow" data-act="strip" data-v="-1" aria-label="Laga sebelumnya" ${from === 0 ? 'disabled' : ''}>◀</button>${view.map((f) => { const opp = f.home === me ? f.away : f.home, w = f.score ? winnerOf(f) === me : null; return `<button class="fx ${f === next ? 'now' : ''} ${w == null ? '' : w ? 'win' : 'lose'}" data-act="${f === next ? 'career' : 'season'}" data-v="${f.round}" aria-label="${stageName(f)}, ${f.home === me ? 'lawan' : 'tandang ke'} ${clubById(opp).name}${w == null ? '' : `, ${w ? 'menang' : 'kalah'} ${myScore(f, me)}`}"><small aria-hidden="true">${f.home === me ? 'vs' : 'di'}</small>${clubImg(opp)}${w == null ? '' : `<em>${myScore(f, me)}</em>`}</button>` }).join('')}<button class="arrow" data-act="strip" data-v="1" aria-label="Laga berikutnya" ${from + 5 >= mine.length ? 'disabled' : ''}>▶</button></div>`
}
export function home(s: SaveData, statTab: 'musim' | 'total', shift: number, signedIn = false): string {
  const c = s.career!, p = c.profile, a = s.active, f = nextFixture(c), rows = standings(c.fixtures), ix = rows.findIndex((r) => r.club === p.clubId)
  const st = statTab === 'musim' ? seasonStats(c) : c.total, me = squadPlayer(c, AVATAR_ID)
  const icon = (act: string, k: string, label: string): string => `<button class="ico" data-act="${act}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg><span>${label}</span></button>`
  const line = `<ol class="lineup">${c.lineup.map((id, i) => { const q = squadPlayer(c, id); return `<li style="--i:${i}"><button data-act="squad" class="${id === AVATAR_ID ? 'me' : ''}" aria-label="Urutan ${i + 1}, ${esc(q.name)}, nilai ${overall(q)}">${rankChip(q)}<img src="${asset(id === AVATAR_ID ? `heroes/${p.hero}` : faceArt(q.look))}" alt=""><b>${i + 1}</b></button></li>` }).join('')}</ol>`
  const daily = s.daily !== dayKey(new Date()), quest = (act: string, art: string, name: string, sub: string, cls = ''): string => `<button class="quest ${cls}" data-act="${act}"><img src="${asset(art)}" alt=""><span><b>${name}</b><small>${sub}</small></span></button>`
  const quests = `<div class="quests">${!s.tutorialDone ? quest('practice', 'people/sari-tunjuk', 'Latihan dulu', 'Tiga situasi singkat', 'promo') : daily ? quest('daily', 'people/sari-senang', 'Bonus harian', `Ambil ${ACCOUNT.dailyCoins} koin`, 'promo') : ''}${f ? quest('career', 'people/pelatih', 'Misi laga', `${missionFor(f).text}, +${CAREER.missionCoins} koin`) : ''}${quest('shelf', 'people/fan', 'Album Kota', `${albumCities(s.beaten, p.clubId).length} dari ${CITIES.length} stiker kota`)}</div>`
  const goal = (g: GoalId, label: string): string => { const v = goalValue(c, g), got = (c.goals ?? []).includes(g), ready = goalReady(c, g); return `<button class="goal ${ready ? 'ready' : got ? 'got' : ''}" data-act="goal" data-v="${g}" ${ready ? '' : 'disabled'} aria-label="Target ${label} ${v} dari ${GOALS[g]}${ready ? `, ambil ${GOALS.coins} koin` : got ? ', sudah diambil' : ''}"><b>${label}</b><small>${ready ? `Ambil ${GOALS.coins}` : got ? 'Tercapai' : `${v}/${GOALS[g]}`}</small></button>` }
  const bench = reserves(c).sort((x, y) => overall(y) - overall(x)), slots = Math.max(1, 7 - bench.length)
  const cards = `<ul class="bench" tabindex="0" aria-label="Pemain cadangan">${bench.map((q) => `<li><button class="r-${heroOf(q.look) ? 'H' : rankOf(q)}" data-act="squad" aria-label="Cadangan ${esc(q.name)}, nilai ${overall(q)}">${rankChip(q)}<span class="face"><img src="${asset(faceArt(q.look))}" alt=""></span><b>${esc(q.name.split(' ')[0]!)}</b><small>Nilai ${overall(q)}</small></button></li>`).join('')}${Array.from({ length: slots }, (_, i) => i ? '<li class="gap"></li>' : `<li><button class="empty" data-act="scout"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 21a12 12 0 0 1 24 0h7v4H12zM15 27h18c0 6-4 9-9 9s-9-3-9-9zM6 48c1-7 8-10 18-10s17 3 18 10z"/></svg><b>Cari pemain</b></button></li>`).join('')}</ul>`
  const mate = c.lineup.find((id) => id !== AVATAR_ID)!
  const big = (act: string, art: string, label: string): string => `<button class="tile" data-act="${act}"><img src="${asset(art)}" alt=""><span>${label}</span></button>`
  const status = f ? `${stageName(f)}, ${LEVEL_NAME[c.level]} musim ${c.season}` : `${c.champion === p.clubId ? 'Anda juara!' : `${clubById(c.champion!).name} juara.`} ${c.finalist && c.level !== 'nasional' ? `Naik ke ${LEVEL_NAME[LEVELS[LEVELS.indexOf(c.level) + 1]!]}.` : ''}`
  return `<section class="home"><div class="home-bg" style="background-image:url(${asset(`stadiums/${clubById(p.clubId).stadium}`)})"></div><header><img class="league-badge" src="${asset(`badges/${LEVEL_BADGE[c.level]}`)}" alt="${LEVEL_NAME[c.level]}">${wallet(s)}<nav class="icons" aria-label="Menu">${canFullscreen() ? icon('fullscreen', 'full', 'Layar') : ''}${ONLINE ? icon('account', 'account', signedIn ? 'Akun' : 'Masuk') : ''}${icon('settings', 'settings', 'Atur')}</nav></header>
  ${line}${quests}
  <button class="gym-btn" data-act="gym"><img src="${asset('people/staf-speed')}" alt=""><b>Gym</b>${readyPrograms(c, Date.now()).length ? '<em aria-label="Hasil latihan siap diambil">!</em>' : ''}</button>
  <div class="hero-stand"><img src="${figure(p.hero)}" alt="Avatar ${esc(p.name)}"></div>
  <aside class="card-me"><button class="who" data-act="profile">${clubImg(p.clubId)}<b>${esc(p.name)}</b></button><div class="seg" role="group" aria-label="Rentang statistik">${(['musim', 'total'] as const).map((k) => `<button data-act="stat-tab" data-v="${k}" aria-pressed="${statTab === k}">${k === 'musim' ? 'Musim' : 'Total'}</button>`).join('')}</div><dl>${([['Nilai', overall(me)], ['AVG', avg(st)], ['HR', st.hr], ['RBI', st.rbi], ['Hit', st.h]] as const).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${c.points ? `<button class="pts" data-act="train-tab">+${c.points} poin latihan</button>` : ''}</aside>
  <div class="dock"><button class="go" data-act="${a ? 'resume-match' : 'play'}" aria-label="${a ? 'Lanjutkan laga' : 'Main'}"><img src="${asset('heroes/bat-garuda')}" alt=""><img src="${asset('heroes/bat-timnas')}" alt=""><span>${a ? 'Lanjut!' : 'Ayo Main!'}</span>${a ? `<small>${MODE_NAME[a.kind]} ${score(a.state, 0)}–${score(a.state, 1)}, ${halfName(a.state)}</small>` : ''}</button>
    <div class="next-bar"><p>${status}</p>${f ? strip(c, shift) : `<button class="btn gold" data-act="season-next">Mulai musim ${c.season + 1}</button>`}</div>
    <div class="rank-box"><small>Peringkat</small><b>${ix + 1}</b></div><div class="goals"><small>Target musim</small><div>${goal('hit', 'Hit')}${goal('hr', 'HR')}</div></div><div class="score-box"><small>Skor</small><b>${num(careerScore(c))}</b></div>
    ${cards}<nav class="tiles" aria-label="Menu utama">${big('shop', 'packs/heroes', 'Toko')}${big('season', 'badges/liga-utama', 'Klasemen')}${big('squad', faceArt(squadPlayer(c, mate).look), 'Skuad')}${big('shelf', 'badges/spesial', 'Lemari piala')}</nav></div></section>`
}

// ---------- Toko ----------
export type ShopTab = 'gear' | 'deck' | 'pilihan' | 'kostum' | 'energi'
export interface ShopView { bag: boolean; tab: ShopTab; slot: Slot | 'semua'; n: 1 | 5 }
export const ATTR_NAME = { contact: 'Contact', power: 'Power', speed: 'Speed' } as const
export const statBars = (p: { contact: number; power: number; speed: number }): string => `<span class="bars">${(['contact', 'power', 'speed'] as const).map((k) => `<span title="${ATTR_NAME[k]} ${p[k]}"><small>${ATTR_NAME[k][0]}</small><i style="--v:${p[k]}%"></i><b>${p[k]}</b></span>`).join('')}</span>`
export const starTag = (p: Player): string => `<span class="star-tag"><svg viewBox="0 0 24 24"><path d="${STAR}"/></svg>${starRating(overall(p))}</span>`
export const attrTag = (a: Attr, v: number): string => `<span class="at at-${a}"><i>${ATTR_NAME[a][0]}</i>+${v}</span>`
export function rates(): string {
  const pct = (v: number): string => `${Math.round(v * 100)}%`
  return `<h2>Peluang isi bungkus</h2><div class="scroll"><table class="table"><thead><tr><th></th><th>Bungkus</th><th>★1–4</th><th>★5–8</th><th>★9–12</th><th>★13–16</th></tr></thead><tbody>${DECK.packs.map((k) => `<tr><td></td><th scope="row">${k.name}</th>${[1, 5, 9, 13].map((b) => `<td>${pct(k.rates.find((r) => r[0] === b)?.[2] ?? 0)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="note">Satu bungkus berisi satu kartu. Di dalam satu rentang, tiap bintang sama peluangnya. Garuda Heroes selalu berisi pemain berkostum pahlawan. Koin hanya didapat dari bermain.</p><div class="row"><button class="btn gold" data-act="dismiss">Tutup</button></div>`
}
export function reveal(cards: Player[], pack: string, canAgain: boolean): string {
  const k = packById(pack)!, best = Math.max(...cards.map((c) => overall(c)))
  return `<h2>${k.name}</h2><ul class="reveal n${cards.length}">${cards.map((p, i) => `<li class="r-${heroOf(p.look) ? 'H' : rankOf(p)} ${cards.length > 1 && overall(p) === best ? 'best' : ''}" style="--i:${i}">${rankChip(p)}${starTag(p)}<span class="pic"><img src="${asset(faceArt(p.look))}" alt=""></span><b>${esc(p.name)}</b><small>Nilai ${overall(p)}, ${p.hand === 'R' ? 'kanan' : 'kidal'}</small>${statBars(p)}</li>`).join('')}</ul><div class="row"><button class="btn ghost" data-act="dismiss">Tutup</button><button class="btn" data-act="squad">Atur lineup</button><button class="btn gold" data-act="pack" data-v="${pack}" ${canAgain ? '' : 'disabled'}>Buka lagi</button></div>`
}
export function energyModal(s: SaveData, short: boolean): string {
  const e = energyText(s), c = s.career!, can = e.v < e.max && c.coins >= ACCOUNT.refillCoins
  return `<h2>${short ? 'Energi belum cukup' : 'Energi'}</h2><p class="big-score">${e.v}/${e.max}</p><p>Karier, Piala, dan All Star memakai ${ACCOUNT.energyPerMatch} energi per laga. Terisi satu tiap ${ACCOUNT.energyMs / 60000} menit dan penuh lagi saat naik level.</p><p class="note">Laga Cepat, derbi, dan Latihan selalu bebas energi.</p><div class="stack"><button class="btn ${can ? 'gold' : ''} price" data-act="refill" ${can ? '' : 'disabled'}>${e.v >= e.max ? 'Sudah penuh' : `Isi penuh ${coin}${ACCOUNT.refillCoins}`}</button><button class="btn ghost" data-act="dismiss">Tutup</button></div>`
}
export function coinsModal(s: SaveData): string {
  const ready = s.daily !== dayKey(new Date()), C = CAREER
  return `<h2>Cara dapat koin</h2><ul class="earn"><li>Selesaikan laga <b>+${C.coinsPerMatch}</b></li><li>Menang <b>+${C.coinsWin}</b></li><li>Misi laga karier <b>+${C.missionCoins}</b></li><li>Naik level <b>+${ACCOUNT.levelCoins}</b></li><li>Bonus harian <b>+${ACCOUNT.dailyCoins}</b></li></ul><div class="stack"><button class="btn ${ready ? 'gold' : ''}" data-act="daily" ${ready ? '' : 'disabled'}>${ready ? 'Ambil bonus harian' : 'Bonus hari ini sudah diambil'}</button><button class="btn ghost" data-act="dismiss">Tutup</button></div>`
}
