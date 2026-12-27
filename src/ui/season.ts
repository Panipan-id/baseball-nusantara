import { ACCOUNT, CAREER, GOALS, LEVEL_NAME, LEVELS } from '../data/balance'
import { STADIUM_NAME, clubById } from '../data/clubs'
import { goalReady, goalValue, missionFor, nextFixture, seasonEnd, seasonStats, type Career, type GoalId, type SeasonEnd } from '../career/career'
import { myScore, recentForm, standings, winnerOf, type Fixture } from '../career/season'
import type { BatStats } from '../core/match'
import type { SaveData } from '../storage/save'
import { asset, close } from './dom'
import { bolt, coin } from './home'
import { avg } from '../core/match'
import { LEVEL_BADGE, clubImg } from './modes'
import { stageName } from './screens'

export type SeasonTab = 'karier' | 'jadwal' | 'klasemen'
const TABS: Array<[SeasonTab, string]> = [['karier', 'Karier'], ['jadwal', 'Jadwal'], ['klasemen', 'Klasemen']]
const END_NAME: Record<SeasonEnd, string> = { juara: 'Juara', final: 'Finalis', semifinal: 'Semifinalis', reguler: 'Musim reguler' }
const isMine = (f: Fixture, me: string): boolean => f.home === me || f.away === me

/** Tangga tiga liga. Kendaraan di jalan maju mengikuti laga musim ini yang sudah dimainkan. */
function ladder(c: Career): string {
  const at = LEVELS.indexOf(c.level), mine = c.fixtures.filter((f) => f.stage === 'reguler' && isMine(f, c.profile.clubId)), go = c.finalist ? 1 : mine.filter((f) => f.score).length / mine.length
  return `<ol class="ladder">${LEVELS.map((l, i) => {
    const won = c.titles.filter((t) => t.level === l).length, sub = i < at ? 'Sudah dilewati' : i === at ? `Musim ${c.season}` : c.finalist && i === at + 1 ? 'Naik musim depan' : 'Capai final untuk naik'
    const lane = i ? `<li class="lane ${i <= at ? 'done' : i === at + 1 ? 'on' : ''}" aria-hidden="true">${i === at + 1 ? `<img style="--go:${go}" src="${asset(i === 1 ? 'people/angkot' : 'people/bus')}" alt="">` : ''}</li>` : ''
    return `${lane}<li class="stop ${i === at ? 'here' : i > at ? 'next' : ''}" ${i === at ? 'aria-current="step"' : ''}><img src="${asset(`badges/${LEVEL_BADGE[l]}`)}" alt=""><b>${LEVEL_NAME[l]}</b><small>${sub}</small>${won ? `<em>${won} gelar</em>` : ''}</li>`
  }).join('')}</ol>`
}

function career(c: Career): string {
  const now = seasonStats(c), rows = standings(c.fixtures), me = c.profile.clubId, ix = rows.findIndex((r) => r.club === me), row = rows[ix]!
  const stat = (n: string, f: (s: BatStats) => string | number): string => `<tr><th scope="row">${n}</th><td>${f(now)}</td><td>${f(c.total)}</td></tr>`
  const goal = (g: GoalId, label: string): string => {
    const v = goalValue(c, g), got = (c.goals ?? []).includes(g), ready = goalReady(c, g)
    return `<li><span><b>${label}</b><small>${Math.min(v, GOALS[g])}/${GOALS[g]}</small></span><i style="--v:${Math.min(100, (v / GOALS[g]) * 100)}%"></i>${got ? '<em>Sudah diambil</em>' : `<button class="btn ${ready ? 'gold' : ''}" data-act="goal" data-v="${g}" aria-label="Ambil ${GOALS.coins} koin, target ${label}" ${ready ? '' : 'disabled'}>${coin}${GOALS.coins}</button>`}</li>`
  }
  const over = c.phase === 'selesai' ? `<p class="season-over"><img src="${asset('badges/pascamusim')}" alt=""><span><b>${END_NAME[seasonEnd(c)]} musim ${c.season}</b>Peringkat ${ix + 1}, ${row.w} menang dan ${row.l} kalah</span></p>` : ''
  // Simpanan lama hanya mencatat gelar, jadi musim tanpa riwayat tetap diwakili gelarnya.
  const log = c.history ?? c.titles.map((t) => ({ ...t, rank: 0, w: 0, l: 0, end: 'juara' as const }))
  return `<div class="sheet-body career">${over}${ladder(c)}<div class="career-cols">
  <section><h3>Statistik Anda</h3><table class="table"><thead><tr><th></th><th>Musim ini</th><th>Karier</th></tr></thead><tbody>${stat('AVG', avg)}${stat('Hit', (s) => s.h)}${stat('Home run', (s) => s.hr)}${stat('RBI', (s) => s.rbi)}${stat('Walk', (s) => s.bb)}</tbody></table></section>
  <section><h3>Target musim</h3><ul class="aims">${goal('hit', 'Hit')}${goal('hr', 'Home run')}</ul></section></div>
  <section><h3>Riwayat musim</h3>${log.length ? `<ol class="past">${[...log].reverse().map((h) => `<li class="${h.end === 'juara' ? 'won' : ''}"><img src="${asset(`badges/${LEVEL_BADGE[h.level]}`)}" alt="${LEVEL_NAME[h.level]}"><span><b>Musim ${h.season}, ${END_NAME[h.end].toLowerCase()}</b><small>${h.rank ? `Peringkat ${h.rank}, ${h.w}–${h.l}` : LEVEL_NAME[h.level]}</small></span></li>`).join('')}</ol>` : `<p class="past-none"><img src="${asset('people/pencatat')}" alt=""><span>Hasil musim pertama Anda dicatat di sini.</span></p>`}</section></div>`
}

/** Jadwal: jalan 14 putaran milik klub sendiri, lalu keempat laga pada putaran terpilih. */
function schedule(c: Career, pick: number | null): string {
  const me = c.profile.clubId, next = nextFixture(c), mine = c.fixtures.filter((f) => f.stage === 'reguler' && isMine(f, me)), round = pick ?? Math.min(13, next?.round ?? 13)
  const stop = (f: Fixture): string => {
    const home = f.home === me, opp = home ? f.away : f.home, won = f.score ? winnerOf(f) === me : null
    return `<li><button class="fx ${f === next ? 'now' : ''} ${won == null ? '' : won ? 'win' : 'lose'}" data-act="season-round" data-v="${f.round}" aria-pressed="${f.round === round}" aria-label="Putaran ${f.round + 1}, ${home ? 'kandang lawan' : 'tandang ke'} ${clubById(opp).name}${won == null ? '' : won ? `, menang ${myScore(f, me)}` : `, kalah ${myScore(f, me)}`}"><small>${home ? 'vs' : 'di'}</small>${clubImg(opp)}${f.score ? `<em>${myScore(f, me)}</em>` : ''}</button><b>${f.round + 1}</b>${f === next ? `<img class="ride" src="${asset(home ? 'people/angkot' : 'people/bus')}" alt="">` : ''}</li>`
  }
  const leg = (n: 0 | 1): string => `<h3>Putaran ${n ? '8 sampai 14' : '1 sampai 7'}</h3><ol class="trip">${mine.slice(n * 7, n * 7 + 7).map(stop).join('')}</ol>`
  const side = (f: Fixture, k: 'home' | 'away'): string => `<span class="${f.score ? (winnerOf(f) === f[k] ? 'win' : 'gone') : ''}">${clubImg(f[k])}<b>${clubById(f[k]).name}</b><strong>${f.score ? f.score[k === 'away' ? 0 : 1] : ''}</strong></span>`
  return `<div class="sheet-body rounds">${leg(0)}${leg(1)}<section class="round-box"><h3>Laga putaran ${round + 1}</h3><ul>${c.fixtures.filter((f) => f.stage === 'reguler' && f.round === round).map((f) => `<li class="${isMine(f, me) ? 'mine' : ''}"><img class="venue" src="${asset(`thumbs/${clubById(f.home).stadium}`)}" alt="">${side(f, 'away')}${side(f, 'home')}<small>${STADIUM_NAME[clubById(f.home).stadium]!}</small></li>`).join('')}</ul></section></div>`
}

function table(c: Career): string {
  const me = c.profile.clubId, played = c.fixtures.some((f) => f.score)
  const rows = standings(c.fixtures), ix = rows.findIndex((r) => r.club === me), gap = rows[3]!.w - rows[ix]!.w, done = c.fixtures.every((f) => f.stage !== 'reguler' || f.score)
  const say = !played ? 'Musim belum dimulai. Empat klub teratas lolos ke semifinal.'
    : done ? `Anda finis di peringkat ${ix + 1}${ix < 4 ? ' dan lolos ke semifinal.' : '. Empat teratas lolos ke semifinal.'}`
      : ix < 4 ? `Anda peringkat ${ix + 1}, di zona semifinal.` : gap ? `Anda peringkat ${ix + 1}, kurang ${gap} kemenangan dari zona semifinal.` : `Anda peringkat ${ix + 1}. Jumlah menang sama dengan peringkat 4.`
  const body = rows.map((r, i) => {
    const d = r.rs - r.ra, form = recentForm(c.fixtures, r.club)
    return `${i === 4 ? '</tbody><tbody>' : ''}<tr class="${r.club === me ? 'me' : ''} ${i === 3 ? 'cut' : ''} ${i < 4 ? 'zone' : ''}" style="--c:${clubById(r.club).primary}"><td><i class="pos ${played && i < 3 ? `p${i + 1}` : i < 4 ? 'in' : ''}">${i + 1}</i></td><th scope="row">${clubImg(r.club)}${clubById(r.club).name}</th><td class="last5"><span role="img" aria-label="${form.map((w) => (w ? 'menang' : 'kalah')).join(', ') || 'belum bermain'}">${Array.from({ length: 5 }, (_, k) => `<i class="${form[k] == null ? '' : form[k] ? 'w' : 'l'}"></i>`).join('')}</span></td><td><b>${r.w}</b></td><td>${r.l}</td><td>${r.rs}</td><td>${r.ra}</td><td class="${d > 0 ? 'plus' : d < 0 ? 'minus' : ''}">${d > 0 ? '+' : ''}${d}</td></tr>`
  }).join('')
  return `<div class="sheet-body standings"><div class="clerk"><img src="${asset('people/pencatat')}" alt=""><p>${say}</p></div><div class="scroll"><table class="table league"><thead><tr><th></th><th>Klub</th><th class="last5">Lima terakhir</th><th title="Menang">M</th><th title="Kalah">K</th><th title="Run dicetak">RS</th><th title="Run kemasukan">RA</th><th title="Selisih run">±</th></tr></thead><tbody>${body}</tbody></table></div><p class="note">Urutan ditentukan oleh kemenangan, selisih run, lalu run dicetak.</p></div>`
}

function playoff(c: Career): string {
  const me = c.profile.clubId, semi = c.fixtures.filter((f) => f.stage === 'semifinal'), last = c.fixtures.find((f) => f.stage === 'final')
  // Sebelum semifinal ditetapkan, bagan memakai peringkat sementara.
  const rows = !semi.length && c.fixtures.some((f) => f.score) ? standings(c.fixtures) : null
  const tie = (f: Fixture | undefined, seeds: [number, number] | null, label: string): string => `<div class="tie ${f && isMine(f, me) ? 'mine' : ''}"><small>${label}</small>${([['home', 1, 0], ['away', 0, 1]] as const).map(([k, i, n]) => (f ? `<span class="${f.score ? (winnerOf(f) === f[k] ? 'win' : 'gone') : ''}">${clubImg(f[k])}${clubById(f[k]).short}<b>${f.score ? f.score[i] : ''}</b></span>` : `<span class="wait">${seeds && rows ? `${clubImg(rows[seeds[n]! - 1]!.club)}${clubById(rows[seeds[n]! - 1]!.club).short}<small>#${seeds[n]}</small>` : seeds ? `Peringkat ${seeds[n]}` : 'Pemenang semifinal'}</span>`)).join('')}</div>`
  return `<div class="plan post"><h3><img src="${asset('badges/pascamusim')}" alt="">Playoff${rows ? '<small>Peringkat sementara</small>' : ''}</h3><div class="road"><div>${tie(semi[0], [1, 4], 'Semifinal')}${tie(semi[1], [2, 3], 'Semifinal')}</div><i aria-hidden="true"></i><div>${tie(last, null, 'Final')}</div></div></div>`
}

/** Bekal sebelum laga: misi, hadiah, dan hasil pertemuan sebelumnya. */
function brief(c: Career, f: Fixture): string {
  const me = c.profile.clubId, opp = f.home === me ? f.away : f.home, met = c.fixtures.filter((x) => x.score && isMine(x, me) && isMine(x, opp)).at(-1)
  return `<div class="plan brief"><div class="task"><img src="${asset('people/pelatih')}" alt=""><p><small>Misi laga<span>${coin}+${CAREER.missionCoins}</span></small><b>${missionFor(f).text}</b></p></div>
  <dl><div><dt>Hadiah laga</dt><dd>${CAREER.xpPerMatch} XP ${coin}${CAREER.coinsPerMatch}</dd></div><div><dt>Jika menang</dt><dd>${coin}+${CAREER.coinsWin}</dd></div><div><dt>Pertemuan terakhir</dt><dd>${met ? `${winnerOf(met) === me ? 'Menang' : 'Kalah'} ${myScore(met, me)}` : 'Belum pernah'}</dd></div></dl></div>`
}

/** Musim: isi tab di kiri; laga berikutnya selalu tampil di kanan. */
export function season(s: SaveData, tab: SeasonTab, round: number | null): string {
  const c = s.career!, me = c.profile.clubId, next = nextFixture(c), run = s.active?.kind === 'karier', rows = standings(c.fixtures)
  const team = (id: string): string => { const i = rows.findIndex((r) => r.club === id), r = rows[i]!; return `<figure>${clubImg(id)}<figcaption>${clubById(id).name}<small>${r.w + r.l ? `Peringkat ${i + 1}, ${r.w}–${r.l}` : 'Belum bermain'}</small></figcaption></figure>` }
  const act = run ? 'resume-match' : s.started ? 'career-play' : 'career'
  const hero = next
    ? `<div class="next-card" style="background-image:linear-gradient(#1d152633,#1d1526c9),url(${asset(`stadiums/${clubById(next.home).stadium}`)})"><h3>${stageName(next)}</h3><div class="pair">${team(next.away)}<i>VS</i>${team(next.home)}</div><footer><span>${STADIUM_NAME[clubById(next.home).stadium] ?? ''}${run ? '' : `<small>${bolt}${ACCOUNT.energyPerMatch} energi</small>`}</span><button class="btn gold" data-act="${act}">${run ? 'Lanjutkan' : 'Main'}</button></footer></div>`
    : `<div class="next-card champ" style="background-image:linear-gradient(#1d152600 30%,#1d1526d9),url(${asset(c.champion === me ? 'panels/juara' : 'panels/suporter')})"><h3>${clubById(c.champion!).name} juara!</h3><footer>${clubImg(c.champion!)}<span>${c.finalist && c.level !== 'nasional' ? `Anda naik ke ${LEVEL_NAME[LEVELS[LEVELS.indexOf(c.level) + 1]!]}` : 'Musim selesai'}</span><button class="btn gold" data-act="season-next">Mulai musim ${c.season + 1}</button></footer></div>`
  return `<section class="market club season-page" data-tab="${tab}"><div class="shop-bg" style="background-image:url(${asset(`stadiums/${clubById(next?.home ?? me).stadium}`)})"></div><div class="stall"><div class="tabs2"><h2 class="sr">Musim</h2><div class="tab-set" role="tablist">${TABS.map(([k, n]) => `<button role="tab" data-act="season-tab" data-v="${k}" aria-selected="${tab === k}">${n}</button>`).join('')}</div><p class="league-tag"><img src="${asset(`badges/${LEVEL_BADGE[c.level]}`)}" alt=""><span>${LEVEL_NAME[c.level]}<small>Musim ${c.season}</small></span></p>${close('Tutup musim')}</div>
  ${tab === 'karier' ? career(c) : tab === 'jadwal' ? schedule(c, round) : table(c)}${tab === 'karier' ? `<button class="btn gold play-now" data-act="${next ? act : 'season-next'}">${!next ? `Mulai musim ${c.season + 1}` : `${run ? 'Lanjutkan' : 'Main'}, ${stageName(next).toLowerCase()}`}</button>` : ''}</div>
  <aside class="fitting">${hero}${tab === 'karier' && next ? brief(c, next) : playoff(c)}</aside></section>`
}
