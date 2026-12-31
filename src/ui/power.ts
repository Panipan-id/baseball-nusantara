import { boostNow, type MatchState } from '../core/match'
import { canArm, isUlt, powerOf, type BoostId } from '../core/power'
import { POWER } from '../data/balance'
import type { HeroId } from '../data/players'
import { rivalOf } from '../core/rival'
import type { PitchJurus } from '../core/types'
import { clubById } from '../data/clubs'
import { BOOSTS, PITCH_JURUS, ULTIMATES, ULT_TEXT } from '../data/ultimates'
import { FX, type Fx } from '../game/art/fx'
import { $, asset } from './dom'
import { figure } from './figure'

/** Motif latar pembuka jurus, satu untuk tiap keluarga efek. */
const MOTIF: Record<Fx, string> = {
  api: '<path d="M30 4C40 18 50 26 46 42A17 17 0 0 1 14 42C12 32 20 28 22 18 26 22 28 14 30 4Z"/>',
  petir: '<path d="M34 2 12 34H28L22 58 50 24H33Z"/>',
  mata: '<g fill="none" stroke="white" stroke-width="4"><ellipse cx="17" cy="17" rx="14" ry="7" transform="rotate(45 17 17)"/><ellipse cx="43" cy="43" rx="14" ry="7" transform="rotate(45 43 43)"/><ellipse cx="43" cy="17" rx="14" ry="7" transform="rotate(-45 43 17)"/><ellipse cx="17" cy="43" rx="14" ry="7" transform="rotate(-45 17 43)"/></g>',
  asap: '<path d="M10 42c-9-10 4-20 12-13 3-15 24-13 22 1 13-1 14 14 2 14z"/>',
  pita: '<path d="M0 20q15-22 30 0t30 0M0 46q15-22 30 0t30 0" fill="none" stroke="white" stroke-width="6"/>',
}
const motif = (fx: Fx): string => `--m:url(&quot;data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60" fill="white">${MOTIF[fx]}</svg>`).replace(/'/g, '%27')}&quot;)`

const ICON: Record<(typeof BOOSTS)[number]['id'], string> = {
  fokus: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5"/>',
  tenaga: '<path d="M5 20 16.5 8.5M14 4.5l5.5 5.5M12.5 6.5l5 5M3.5 18.5l2 2"/><path d="M3 9h4M5 4l3 3M10 2v4"/>',
  lari: '<path d="M13.5 2 5 13.5h6L9.5 22 19 9.5h-6.5z"/>',
}
export const ultId = (hero: string): BoostId => `ult-${ULTIMATES[hero as HeroId].kind}`
export const boostColor = (id: BoostId | null | undefined, hero: string): string | null => (!id ? null : isUlt(id) ? ULTIMATES[hero as HeroId].color : BOOSTS.find((b) => b.id === id)!.color)

/** Meter dan tombol bantuan di sebelah tombol Ayun. */
export function renderPower(s: MatchState | null, hero: string): void {
  const e = $('#power')
  e.hidden = !s
  if (!s) { e.innerHTML = ''; return }
  const p = powerOf(s), on = boostNow(s), u = ULTIMATES[hero as HeroId], id = ultId(hero), was = Number(e.dataset.charge ?? p.charge), diff = Math.round(p.charge - was), ready = canArm(p, id)
  e.dataset.charge = String(p.charge)
  e.innerHTML = `<div class="boosts">${BOOSTS.map((b, i) => `<button data-act="boost" data-v="${b.id}" style="--k:${b.color}" aria-pressed="${on === b.id}" ${canArm(p, b.id) ? '' : 'disabled'} aria-label="${b.name}. ${b.text}" title="${b.text} (${i + 1})"><svg viewBox="0 0 24 24" class="i-${b.id}">${ICON[b.id]}</svg><span>${b.name}</span></button>`).join('')}</div>
  <button class="ult ${ready ? 'ready' : ''}" data-act="boost" data-v="${id}" style="--k:${u.color};--v:${isUlt(on) ? 100 : (p.charge / POWER.max) * 100}%" aria-pressed="${on === id}" ${ready ? '' : 'disabled'} aria-label="Jurus ${u.name}. ${ULT_TEXT[u.kind]}. Tenaga ${Math.round(p.charge)} persen" title="${u.name}: ${ULT_TEXT[u.kind]} (E)"><i><img src="${asset(`heroes/face-${hero}`)}" alt=""></i><b>${on === id ? 'Aktif' : ready ? 'Jurus!' : `${Math.round(p.charge)}%`}</b></button>
  ${p.combo > 1 ? `<em class="combo">Kombo ×${p.combo}</em>` : ''}${diff > 0 ? `<em class="gain">+${diff}</em>` : ''}`
}
/** Pembuka jurus: tokoh melintas bersama nama jurusnya. */
export function showFoeJurus(kind: PitchJurus, clubId: string | null): void {
  const u = PITCH_JURUS[kind], c = clubId ? clubById(clubId) : null
  $('#art').className = 'ulti lawan'
  $('#art').innerHTML = `<div class="ulti-band" style="--k:${u.color};${motif(FX[kind])}"><img src="${asset(c ? `logos/${c.logo}` : 'people/pelatih')}" alt=""><p><small>Jurus ${c ? c.name : 'pelatih'}</small><b>${u.name}</b><span>${u.text}</span></p></div>`
}
/** Bilah ancaman di papan skor, tepat di bawah angka tim lawan. */
export function renderThreat(s: MatchState, show: boolean): void {
  const side = s.userSide === 0 ? 1 : 0, cell = document.querySelector<HTMLElement>(`#board .t${side}`), r = rivalOf(s)
  if (!cell || !r || !show) return
  const v = Math.min(100, Math.round(r.pitch)), e = document.createElement('u')
  e.className = `threat ${v >= 100 ? 'full' : ''}`; e.style.setProperty('--v', `${v}%`); e.title = `Meter jurus pitcher lawan ${v}%`; e.setAttribute('role', 'img'); e.setAttribute('aria-label', e.title)
  cell.append(e)
}
export function showUltimate(hero: string): void {
  const u = ULTIMATES[hero as HeroId]
  $('#art').className = 'ulti'
  $('#art').innerHTML = `<div class="ulti-band" style="--k:${u.color};${motif(FX[ultId(hero)])}"><img src="${figure(hero)}" alt=""><p><b>${u.name}</b><span>${ULT_TEXT[u.kind]}</span></p></div>`
}
