import { ACCOUNT, DERBY, LEVEL_NAME } from '../data/balance'
import { clubById } from '../data/clubs'
import { ROUND_NAME, nextTie, regionOf } from '../career/cup'
import { nextFixture } from '../career/career'
import { score } from '../core/match'
import type { SaveData } from '../storage/save'
import { ONLINE } from '../data/online'
import { asset, close, esc } from './dom'
import { figure } from './figure'
import { bolt, energyText } from './home'
import { halfName } from './hud'
import { LEVEL_BADGE, MODE_NAME, clubImg } from './modes'
import { stageName } from './screens'

/** Pilih permainan: tiap mode berupa poster, dengan laga yang belum selesai di paling atas. */
export function play(s: SaveData): string {
  const c = s.career!, p = c.profile, f = nextFixture(c), cup = s.cup, t = cup && nextTie(cup), a = s.active, e = energyText(s), low = e.v < ACCOUNT.energyPerMatch
  const img = (path: string, cls: string): string => `<img class="${cls}" src="${asset(path)}" alt="">`
  const pay = `<span class="fee ${low ? 'low' : ''}">${bolt}${ACCOUNT.energyPerMatch} energi</span>`, free = '<span class="fee free">Bebas energi</span>'
  const poster = (act: string, bg: string, art: string, name: string, sub: string, fee: string): string => `<button class="poster p-${act}" data-act="${act}" style="background-image:url(${asset(`stadiums/${bg}`)})"><span class="art" aria-hidden="true">${art}</span><span class="tx"><b>${name}</b><small>${sub}</small>${fee}</span></button>`
  const foe = t && cup && (t.home === cup.me ? t.away : t.home)
  const duel = s.started && f ? `<span class="duo">${clubImg(f.away)}<i>VS</i>${clubImg(f.home)}</span>` : ''
  const run = a ? `<button class="run-bar" data-act="resume-match"><span class="duo">${clubImg(a.state.teams[0].clubId)}<strong>${score(a.state, 0)}–${score(a.state, 1)}</strong>${clubImg(a.state.teams[1].clubId)}</span><span><b>Lanjutkan laga</b><small>${MODE_NAME[a.kind]}, ${halfName(a.state).toLowerCase()}</small></span></button>` : ''
  return `<section class="play-page"><div class="tabs2"><h2 class="tab-title">Pilih permainan</h2><p class="energy-tag ${low ? 'low' : ''}" title="Energi">${bolt}<b data-energy>${e.v}/${e.max}</b><small data-wait>${e.wait}</small></p>${close('Tutup pilihan permainan')}</div>
  <div class="posters ${ONLINE ? 'net' : ''}">${run}
    ${poster('career', f ? clubById(f.home).stadium : clubById(p.clubId).stadium, `${img(`badges/${LEVEL_BADGE[c.level]}`, 'badge')}${duel}<img class="star" src="${figure(p.hero)}" alt="">`, 'Karier', !s.started ? 'Pilih klub, mulai dari Liga Pesisir' : f ? `${stageName(f)}, ${LEVEL_NAME[c.level]}` : `Musim ${c.season} selesai`, pay)}
    ${poster('cup', t ? (t.round === 3 ? 'nasional-malam' : clubById(t.home).stadium) : 'candi', img('badges/spesial', 'badge'), 'Piala Nusantara', t ? `${ROUND_NAME[t.round]!}, lawan ${clubById(foe!).city}` : cup ? 'Undian baru menunggu' : '16 kota, sekali kalah gugur', pay)}
    ${poster('allstar', 'nasional-malam', `${img('logos/all-star-barat', 'badge')}${img('logos/all-star-timur', 'badge')}`, 'All Star', `Anda di regu ${regionOf(s.profile.clubId) === 'barat' ? 'Barat' : 'Timur'}`, pay)}
    ${ONLINE ? poster('duel', 'gelora', `${img('heroes/timnas', 'badge')}<i class="vs">VS</i>${img('heroes/garuda', 'badge')}`, 'Duel Online', s.duel.w + s.duel.l + s.duel.d ? `${s.duel.w} menang, ${s.duel.l} kalah` : 'Lawan teman atau pemain acak', free) : ''}
    ${poster('quick', 'pelabuhan', img('badges/rival', 'badge'), 'Laga Cepat', 'Pilih satu dari 30 kota', free)}
    ${poster('derby', 'gelora', img('badges/derbi', 'badge'), 'Home Run Derbi', s.derby.best ? `Rekor ${s.derby.best} home run` : `${DERBY.pitches} bola, kejar pagar`, free)}
    ${poster('practice', 'ruang-latihan', img('people/pelatih', 'badge'), 'Latihan', s.tutorialDone ? 'Atur sendiri lemparannya' : 'Mulai dengan tiga situasi', free)}
  </div><footer class="play-foot">${s.recap ? '<button class="btn ghost" data-act="recap">Rekap terakhir</button>' : ''}<button class="btn ghost" data-act="scenario">Adegan 3–4</button><p>${esc(p.name)}, ${clubById(s.profile.clubId).name}</p></footer></section>`
}
