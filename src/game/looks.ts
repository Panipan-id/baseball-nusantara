import type { MatchState } from '../core/match'
import type { Player } from '../core/types'
import { clubById } from '../data/clubs'
import { LOOK_SKIN, heroOf, type HeroId } from '../data/players'
import { headInfo, img, lookKey } from './assets'
import type { Look } from './art/rig'
import { HERO_SKIN } from './art/heads'

export interface AvatarLook { hero: HeroId; color: string; bat: string; /** Kostum asal tiap bagian; kosong berarti sama dengan `hero`. */ helm?: HeroId; gloves?: HeroId; shoes?: HeroId }
export const avatarLook = (a: AvatarLook, secondary = '#ffffff', number = '7'): Look => ({ primary: a.color, secondary, skin: HERO_SKIN[a.hero], hero: a.hero, helm: a.helm ?? a.hero, gloves: a.gloves ?? a.hero, shoes: a.shoes ?? a.hero, head: null, headW: 1, headH: 1, headCx: 0, number })
export function lookOf(p: Player, clubId: string, slot: number, avatar: AvatarLook | null): Look {
  const c = clubById(clubId)
  if (p.look < 0 && avatar) return avatarLook(avatar, '#ffffff', '7')
  const h0 = heroOf(p.look)
  if (h0) return { ...avatarLook({ hero: h0, color: c.primary, bat: '' }, c.secondary, String(slot + 1)) }
  const i = Math.max(0, p.look), [w, h, cx] = headInfo(i)
  return { primary: c.primary, secondary: c.secondary, skin: LOOK_SKIN[i]!, hero: null, head: img(`heads/${lookKey(i)}`), back: img(`heads/b${lookKey(i).slice(1)}`), headW: w, headH: h, headCx: cx, number: String(slot + 1) }
}
/** Penampilan seluruh pemain di lapangan untuk satu state. */
export function looksFor(s: MatchState, avatar: AvatarLook | null): { batter: (id: string) => Look; defense: Look[] } {
  const off = s.teams[s.side], def = s.teams[s.side === 0 ? 1 : 0]
  return {
    batter: (id) => { const i = off.lineup.findIndex((p) => p.id === id); return lookOf(off.lineup[Math.max(0, i)]!, off.clubId, Math.max(0, i), avatar) },
    defense: def.lineup.map((p, i) => lookOf(p, def.clubId, i, avatar)),
  }
}
