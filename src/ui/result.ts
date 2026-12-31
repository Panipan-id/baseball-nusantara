import { ACCOUNT } from '../data/balance'
import { STADIUM_NAME, clubById } from '../data/clubs'
import { faceArt } from '../data/players'
import { score, type BatStats, type MatchState, type Side } from '../core/match'
import type { Player } from '../core/types'
import { lifeXp } from '../career/career'
import { levelOf } from '../career/account'
import type { Recap, SaveData, TurnRecord } from '../storage/save'
import { asset, esc } from './dom'
import { figure } from './figure'
import { coin } from './home'
import { confetti, halfName, lineScore, runnersText, statLine, swirl } from './hud'
import { MODE_NAME } from './modes'

const turnText = (t: TurnRecord): string => `${halfName(t.state)}, skor ${score(t.state, 0)}–${score(t.state, 1)}, ${runnersText(t.state.bases).toLowerCase()}, ${t.state.outs} out. Hasilnya: ${t.result.toLowerCase()}.`
const worth = (b: BatStats): number => b.h + b.d2 + 2 * b.d3 + 3 * b.hr + b.rbi + 0.5 * (b.bb + b.r)
/** Pemain terbaik diambil dari tim pemenang menurut statistik pukulan. Seri dimenangkan urutan pukul lebih awal. */
export function bestPlayer(m: MatchState): { p: Player; st: BatStats } {
  return m.teams[m.winner ?? 0].lineup.map((p) => ({ p, st: m.stats[p.id]! })).reduce((a, b) => (worth(b.st) > worth(a.st) ? b : a))
}
const deeds = (b: BatStats): string => [`${b.h} hit`, b.hr ? `${b.hr} HR` : '', b.rbi ? `${b.rbi} RBI` : '', b.bb ? `${b.bb} walk` : ''].filter(Boolean).join(', ')
/** Komentar Sari hanya menyebut hal yang benar-benar tercatat di laga. */
export function comment(m: MatchState, won: boolean, replay: boolean): string {
  const b = m.stats[m.avatarId!]!, gap = Math.abs(score(m, 0) - score(m, 1))
  if (won) return b.hr ? `${b.hr > 1 ? `${b.hr} home run` : 'Home run'} dari Anda. Penonton berdiri!` : b.rbi ? `${b.rbi} run masuk berkat pukulan Anda!` : b.h ? `${b.h} hit untuk kemenangan tim!` : b.bb ? 'Sabar menunggu bola luar juga membantu tim.' : 'Rekan tim menuntaskan laga ini. Giliran Anda berikutnya!'
  return replay ? 'Satu giliran bisa mengubah laga. Coba Baca Ulang.' : gap === 1 ? 'Selisih satu run saja. Nyaris!' : b.h ? `${b.h} hit dari Anda. Pukulannya sudah terasa.` : 'Tunggu cincin bertemu sasaran, lalu ayun.'
}

export function result(r: Recap, s: SaveData): string {
  const m = r.state, me = m.userSide!, foe: Side = me ? 0 : 1, won = m.winner === me, c = s.career, rw = r.kind !== 'cepat' && c?.lastReward?.matchId === m.id ? c.lastReward : null
  const cup = r.kind === 'piala' && won && s.cup?.champion === s.cup?.me, replay = s.replay && s.replay.state.id === m.id ? s.replay : null, best = bestPlayer(m), mine = best.p.id === m.avatarId
  const side = (k: Side): string => { const t = clubById(m.teams[k].clubId); return `<div class="club ${m.winner === k ? 'win' : ''}" style="--c:${t.primary}"><img src="${asset(`logos/${t.logo}`)}" alt=""><b>${esc(t.name)}</b></div>` }
  const l = rw && c ? levelOf(lifeXp(c)) : null
  return `<section class="final ${won ? 'won' : 'lost'}"><div class="final-back" aria-hidden="true">${won ? `<div class="rays"></div>${swirl('a')}${swirl('b')}${confetti()}` : `${swirl('a')}${swirl('b')}`}</div>
  <header class="verdict">${side(me)}<h2><span>${won ? 'Menang' : 'Kalah'}</span> <b>${score(m, me)}–${score(m, foe)}</b></h2>${side(foe)}<p>${cup ? 'Juara Piala Nusantara · ' : ''}${MODE_NAME[r.kind]} · ${STADIUM_NAME[m.stadium] ?? ''}${m.inning > 9 ? ` · ${m.inning} inning` : ''}</p></header>
  <div class="final-hero"><div class="boom"></div><img class="photo" src="${asset(`panels/${cup ? 'piala' : won ? 'juara' : 'tos'}`)}" alt=""><img class="me-img" src="${figure(s.profile.hero)}" alt="Avatar ${esc(s.profile.name)}"><div class="say"><p>${comment(m, won, !!replay)}</p><img src="${asset(won ? 'people/sari-senang' : 'people/sari-sedih')}" alt=""></div></div>
  <div class="paper final-card">${lineScore(m)}
  <div class="duo"><div><h3>${esc(s.profile.name)}</h3>${statLine(m)}</div>
  <div class="mvp" style="--c:${clubById(m.teams[m.winner ?? 0].clubId).primary}"><span class="face"><img src="${best.p.look < 0 ? figure(s.profile.hero) : asset(faceArt(best.p.look))}" alt=""></span><div><small>Pemain terbaik</small><b>${esc(best.p.name)}</b><small>${mine ? 'Itu Anda! ' : ''}${deeds(best.st)}</small></div></div></div>
  ${rw ? `<ul class="reward">${rw.levelUp ? `<li class="up">Naik ke level ${rw.levelUp}! +${ACCOUNT.levelCoins} koin, energi penuh</li>` : ''}<li class="xp" style="--v:${(l!.into / l!.need) * 100}%"><b>+${rw.xp} XP</b><i></i><small>Level ${l!.level}, ${l!.into}/${l!.need}</small></li><li>${coin} +${rw.coins} koin</li>${rw.points ? `<li>+${rw.points} poin latihan</li>` : ''}${rw.mission ? `<li>Misi selesai: ${rw.mission}</li>` : ''}</ul>` : ''}
  <div class="final-end">${replay ? `<div class="reread"><div><b>Baca Ulang</b><p>${turnText(replay)}</p></div><button class="btn" data-act="reread">Coba lagi giliran ini</button></div>` : ''}
  <footer>${r.kind === 'karier' ? '<button class="btn gold" data-act="title">Ke beranda</button>' : r.kind === 'piala' ? '<button class="btn gold" data-act="cup">Ke bagan piala</button>' : '<button class="btn ghost" data-act="title">Menu utama</button><button class="btn gold" data-act="rematch">Tanding ulang</button>'}</footer></div></div></section>`
}
