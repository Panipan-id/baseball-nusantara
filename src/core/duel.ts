import { DERBY } from '../data/balance'
import { CLUBS } from '../data/clubs'
import { DUEL } from '../data/online'
import { HEROES, makeSquad, type HeroId } from '../data/players'
import { carry, derbyPlan, homeRuns, type DerbyMark } from './derby'
import { createMatch, resolvePitch, type MatchState, type Outcome } from './match'
import { mix } from './rng'
import type { Hand } from './types'

export type DuelSide = 'host' | 'guest'
export const other = (s: DuelSide): DuelSide => (s === 'host' ? 'guest' : 'host')
export type Say = DuelSide | 'seri'
export interface DuelPlayer { uid: string; name: string; hero: HeroId; color: string; hand: Hand; clubId: string }
/** Isi ruang duel di basis data. `balls` menyimpan waktu ayunan; -1 berarti bola dibiarkan. */
export interface Room {
  seed: number
  kind: 'kode' | 'acak'
  createdAt: number
  host: DuelPlayer
  guest?: DuelPlayer
  startAt?: number
  balls?: Partial<Record<DuelSide, Record<string, number>>>
  /** Waktu sambungan terputus, dihapus saat tersambung lagi. */
  gone?: Partial<Record<DuelSide, number>>
  /** Pemain keluar atau terputus terlalu lama. Tidak bisa dibatalkan. */
  left?: Partial<Record<DuelSide, boolean>>
  /** Pemenang menurut tiap pemain; dipakai aturan basis data untuk mengesahkan peringkat. */
  say?: Partial<Record<DuelSide, Say>>
  /** Kode ruang untuk tanding ulang. */
  next?: string
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const CODE_LENGTH = 5
/** Kode tanpa huruf dan angka yang mirip (I, O, 0, 1). */
export const makeCode = (r: () => number = Math.random): string => Array.from({ length: CODE_LENGTH }, () => ALPHABET[Math.floor(r() * ALPHABET.length)]).join('')
export const cleanCode = (t: string): string => [...t.toUpperCase()].filter((c) => ALPHABET.includes(c)).join('').slice(0, CODE_LENGTH)

/** Data lawan datang dari jaringan, jadi setiap bidang diperiksa sebelum dipakai atau digambar. */
export function cleanPlayer(p: unknown): DuelPlayer | null {
  const q = p as Partial<DuelPlayer> | null
  if (!q || typeof q.uid !== 'string' || typeof q.name !== 'string') return null
  return {
    uid: q.uid, name: q.name.trim().slice(0, 14) || 'Pemain', hand: q.hand === 'L' ? 'L' : 'R',
    hero: HEROES.find((h) => h.id === q.hero)?.id ?? 'timnas',
    color: typeof q.color === 'string' && /^#[0-9a-f]{6}$/i.test(q.color) ? q.color : '#c8202c',
    clubId: CLUBS.find((c) => c.id === q.clubId)?.id ?? CLUBS[0]!.id,
  }
}
/** Seed ikut waktu mulai, jadi pembuat ruang tidak bisa mencoba bolanya lebih dulu. */
export const duelSeed = (r: Pick<Room, 'seed' | 'startAt'>): number => mix(r.seed, 'duel', r.startAt ?? 0)

/** Kedua pemain memakai atribut yang sama; hanya kostum dan tangan yang berbeda. */
export function duelState(p: DuelPlayer, seed: number): MatchState {
  const opp = p.clubId === 'sby' ? 'jkt' : 'sby', home = makeSquad(p.clubId, 7, 'pesisir').slice(0, 8)
  home.unshift({ id: 'avatar', name: p.name, hand: p.hand, look: -1, contact: DUEL.contact, power: DUEL.power, speed: DUEL.speed })
  const s = createMatch({ id: `duel-${seed}`, seed, level: 'pesisir', stadium: 'gelora', away: { clubId: opp, lineup: makeSquad(opp, 7, 'pesisir').slice(0, 9) }, home: { clubId: p.clubId, lineup: home }, userSide: 1, avatarId: 'avatar' })
  s.side = 1; s.line = [[], [0]]; s.derby = true
  return s
}
export const markOf = (o: Outcome): DerbyMark => (o.play?.kind === 'HOME_RUN' ? 'hr' : o.play ? 'hit' : 'miss')
export interface Tally { marks: DerbyMark[]; hr: number; hit: number; far: number }
/** Hasil dihitung ulang dari waktu ayunan di tiap perangkat, bukan diterima sebagai angka jadi. */
export function tally(p: DuelPlayer, seed: number, swings: readonly number[]): Tally {
  const s = duelState(p, seed), marks: DerbyMark[] = []
  let far = 0
  swings.slice(0, DERBY.pitches).forEach((w, i) => {
    s.pitchNo = i; s.script = { [i]: derbyPlan(seed, i) }
    const o = resolvePitch(s, w < 0 ? null : w), m = markOf(o)
    marks.push(m); if (m === 'hr') far = Math.max(far, carry(o.play!))
  })
  return { marks, hr: homeRuns(marks), hit: marks.filter((m) => m === 'hit').length, far }
}
/** Ayunan berurutan sampai bola pertama yang belum ada. */
export function swingsOf(r: Room, side: DuelSide): number[] {
  const b = r.balls?.[side] ?? {}, out: number[] = []
  for (let i = 0; i < DERBY.pitches && typeof b[i] === 'number'; i++) out.push(b[i]!)
  return out
}
export type Verdict = 'menang' | 'kalah' | 'seri'
export interface DuelResult { verdict: Verdict; reason: 'skor' | 'pukulan' | 'jarak' | 'keluar' | 'seri' }
export const completed = (r: Room, side: DuelSide): boolean => swingsOf(r, side).length >= DERBY.pitches
export const expired = (r: Room, now: number): boolean => r.startAt != null && now > r.startAt + DUEL.limitMs + DUEL.graceMs
export const settled = (r: Room, side: DuelSide, now: number): boolean => completed(r, side) || !!r.left?.[side] || expired(r, now)

/** Null selama salah satu pemain masih memukul. Urutannya: home run, bola masuk lapangan, lalu jarak. */
export function judgeDuel(r: Room, me: DuelSide, now: number): DuelResult | null {
  const foe = other(me)
  if (!r.guest || !settled(r, me, now) || !settled(r, foe, now)) return null
  const full = (s: DuelSide): boolean => completed(r, s)
  if (full(me) !== full(foe)) return { verdict: full(me) ? 'menang' : 'kalah', reason: 'keluar' }
  if (!full(me) && !!r.left?.[me] !== !!r.left?.[foe]) return { verdict: r.left?.[foe] ? 'menang' : 'kalah', reason: 'keluar' }
  const seed = duelSeed(r), a = tally(r[me]!, seed, swingsOf(r, me)), b = tally(r[foe]!, seed, swingsOf(r, foe))
  // Jarak dibulatkan ke desimeter agar selisih pembulatan antar-browser tidak menentukan pemenang.
  for (const [k, reason] of [['hr', 'skor'], ['hit', 'pukulan'], ['far', 'jarak']] as const) {
    const d = Math.round(a[k] * 10) - Math.round(b[k] * 10)
    if (d) return { verdict: d > 0 ? 'menang' : 'kalah', reason }
  }
  return { verdict: 'seri', reason: 'seri' }
}

export const sayOf = (r: DuelResult, me: DuelSide): Say => (r.verdict === 'seri' ? 'seri' : r.verdict === 'menang' ? me : other(me))
/** Kapan kemenangan boleh masuk peringkat. Harus sama dengan aturan `board` di database.rules.json. */
export function claimable(r: Room, me: DuelSide, now: number): boolean {
  const foe = other(me), last = (s: DuelSide): boolean => typeof r.balls?.[s]?.[DERBY.pitches - 1] === 'number', late = expired(r, now)
  if (r.kind !== 'acak' || r.startAt == null || r.say?.[me] !== me || !last(me)) return false
  return r.say[foe] === me || (!last(foe) && (!!r.left?.[foe] || late)) || (!r.say[foe] && late)
}
export interface RankRow { uid: string; name: string; hero: HeroId; clubId: string; w: number; at: number }
/** Urutan peringkat: kemenangan terbanyak, lalu yang lebih dulu mencapainya. Baris rusak dibuang. */
export function rankRows(raw: Record<string, unknown> | null): RankRow[] {
  const out: RankRow[] = []
  for (const [uid, v] of Object.entries(raw ?? {})) {
    const q = v as { w?: unknown; at?: unknown } | null, p = cleanPlayer({ ...(v as object), uid })
    if (p && typeof q?.w === 'number' && q.w > 0) out.push({ uid, name: p.name, hero: p.hero, clubId: p.clubId, w: q.w, at: Number(q.at) || 0 })
  }
  return out.sort((a, b) => b.w - a.w || a.at - b.at || (a.uid < b.uid ? -1 : 1))
}
