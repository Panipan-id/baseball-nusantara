import { clubById } from '../data/clubs'
import type { Profile } from '../career/roster'
import { score, type MatchState } from '../core/match'
import type { Settings } from '../storage/save'
import { esc } from './dom'
import { diamond, halfName, lamps } from './hud'
import { clubImg } from './modes'
import { assistCards, heroImg, scene, soundRows } from './screens'

export interface PauseView { settings: Settings; profile: Profile; state: MatchState; /** Nama mode, misalnya "Laga Cepat". */ mode: string; /** Keterangan singkat pada mode tanpa skor. */ note: string; match: boolean; /** Hanya laga sungguhan yang tersimpan dan bisa dilanjutkan. */ saved: boolean }

/** Jeda: pilihan suara dan bantuan di kiri, keadaan laga serta tombol utama di kanan. */
export function pauseMenu(v: PauseView): string {
  const s = v.state, side = (k: 0 | 1): string => `<span class="${s.side === k ? 'up' : ''}">${clubImg(s.teams[k].clubId)}<small>${clubById(s.teams[k].clubId).short}</small><b>${score(s, k)}</b></span>`
  const now = v.match
    ? `<div class="halt-score">${side(0)}<div><em>${halfName(s)}</em>${diamond(s.bases)}</div>${side(1)}</div><div class="halt-count">${lamps('B', s.balls, 3, 'b')}${lamps('S', s.strikes, 2, 's')}${lamps('O', s.outs, 2, 'o')}</div>`
    : `<p class="halt-note">${esc(v.note)}</p>`
  return `<div class="halt"><div class="tabs2"><h2 class="tab-title">Jeda</h2><button class="close" data-act="resume" aria-label="Kembali bermain"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>
  <div class="halt-body"><div class="halt-set">${soundRows(v.settings)}${assistCards(v.settings)}</div>
  <aside class="halt-card">${scene(v.profile, heroImg(v.profile), s.stadium)}<h3>${esc(v.mode)}</h3>${now}
  <button class="btn gold" data-act="resume">Lanjutkan</button><button class="btn ghost" data-act="quit">${v.saved ? 'Simpan dan keluar' : 'Keluar'}</button></aside></div></div>`
}

/** Hitung mundur di atas bola bisbol sebelum jam permainan berjalan lagi. */
export const countdown = (n: number): string => `<div class="countdown" role="status"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="55" fill="#fffdf6" stroke="#1d1526" stroke-width="7"/><path d="M27 19q22 41 0 82M93 19q-22 41 0 82" fill="none" stroke="#d2322d" stroke-width="4"/><path d="M29 32l11-5M34 46l12-3M36 60h12M34 74l12 3M29 88l11 5M91 32l-11-5M86 46l-12-3M84 60H72M86 74l-12 3M91 88l-11 5" stroke="#d2322d" stroke-width="3.5" stroke-linecap="round"/></svg><b>${n}</b></div>`
