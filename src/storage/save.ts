import type { Vol } from '../game/audio'
import { upgradeGym } from '../career/gym'
import type { MatchState } from '../core/match'
import { isCareer, type Career, type Decision } from '../career/career'
import type { Energy } from '../career/account'
import { ACCOUNT } from '../data/balance'
import { isCup, type Cup } from '../career/cup'
import { renewGear, type Profile } from '../career/roster'

export const SAVE_VERSION = 1
const KEY = 'liga-senja', BACKUP = 'liga-senja.cadangan'
export interface Settings { assist: 'otomatis' | 'pemula' | 'lanjut'; mute: boolean; reduceMotion: boolean; leftButton: boolean; /** Volume 0..3: mati, pelan, sedang, keras. */ music: Vol; crowd: Vol }
export type MatchKind = 'cepat' | 'karier' | 'piala' | 'allstar'
export interface DerbyRecord { best: number; far: number; plays: number }
/** Menang, seri, kalah, dan home run terbanyak dalam duel daring. */
export interface DuelRecord { w: number; d: number; l: number; best: number }
/** Giliran yang bisa dibaca ulang: salinan state sebelum pitch pertama dan keputusan aslinya. */
export interface TurnRecord { state: MatchState; decisions: Decision[]; leverage: number; result: string }
export interface ActiveMatch { kind: MatchKind; state: MatchState; decisions: Decision[]; turn: TurnRecord | null; best: TurnRecord | null }
/** Rekap terakhir disimpan agar bisa dibuka ulang tanpa menghitung hadiah lagi. */
export interface Recap { kind: MatchKind; state: MatchState }
export interface SaveData {
  v: number
  profile: Profile
  settings: Settings
  career: Career | null
  active: ActiveMatch | null
  replay: TurnRecord | null
  recap: Recap | null
  tutorialDone: boolean
  cup: Cup | null
  /** Jumlah gelar Piala Nusantara. */
  cupTitles: number
  derby: DerbyRecord
  duel: DuelRecord
  /** ID kota yang pernah dikalahkan, untuk Album Kota. */
  beaten: string[]
  energy: Energy
  /** Tanggal bonus harian terakhir diambil. */
  daily: string
  /** Musim liga sudah dimulai, sehingga klub terkunci. */
  started: boolean
}
export const defaultProfile = (): Profile => ({ name: 'Senja', hand: 'R', hero: 'timnas', color: '#c8202c', clubId: 'jkt' })
export const freshSave = (): SaveData => ({ v: SAVE_VERSION, profile: defaultProfile(), settings: { assist: 'otomatis', mute: false, reduceMotion: false, leftButton: false, music: 2, crowd: 2 }, career: null, active: null, replay: null, recap: null, tutorialDone: false, cup: null, cupTitles: 0, derby: { best: 0, far: 0, plays: 0 }, duel: { w: 0, d: 0, l: 0, best: 0 }, beaten: [], energy: { v: ACCOUNT.energyMax, at: 0 }, daily: '', started: false })

const validActive = (a: ActiveMatch | null | undefined): boolean => a == null || (!!a.state && Array.isArray(a.state.teams) && a.state.teams.length === 2 && typeof a.state.pitchNo === 'number' && Array.isArray(a.decisions))
export function parseSave(text: string | null): SaveData | null {
  if (!text) return null
  try {
    const raw = JSON.parse(text) as Partial<SaveData>
    if (typeof raw.v !== 'number' || raw.v > SAVE_VERSION || !raw.profile) return null
    const f = freshSave()
    // Isi bidang yang belum ada pada versi lama; data rusak membuat dokumen ditolak.
    const d: SaveData = { ...f, ...raw, v: SAVE_VERSION, profile: { ...f.profile, ...raw.profile }, settings: { ...f.settings, ...raw.settings } }
    for (const k of ['music', 'crowd'] as const) if (![0, 1, 2, 3].includes(d.settings[k])) d.settings[k] = 2
    if (d.career && !isCareer(d.career)) return null
    if (d.career) d.career = renewGear(upgradeGym(d.career))
    if (!validActive(d.active)) return null
    // Mode tambahan tidak boleh menjatuhkan karier: bila rusak, cukup bagian itu yang dimulai ulang.
    if (d.cup && !isCup(d.cup)) { d.cup = null; if (d.active?.kind === 'piala') d.active = null }
    // Simpanan lama yang sudah punya karier berarti musimnya sudah berjalan.
    if (raw.started == null) d.started = !!raw.career
    if (typeof d.energy?.v !== 'number' || typeof d.energy.at !== 'number') d.energy = f.energy
    if (!Array.isArray(d.beaten)) d.beaten = []
    d.derby = { ...f.derby, ...d.derby }
    d.duel = { ...f.duel, ...d.duel }
    return d
  } catch { return null }
}
export type Store = Pick<Storage, 'getItem' | 'setItem'>
export function loadSave(store: Store): { data: SaveData; recovered: boolean } {
  let main: string | null = null, backup: string | null = null
  try { main = store.getItem(KEY); backup = store.getItem(BACKUP) } catch { /* penyimpanan diblokir */ }
  const a = parseSave(main)
  if (a) return { data: a, recovered: false }
  const b = parseSave(backup)
  return { data: b ?? freshSave(), recovered: main != null }
}
/** Seluruh dokumen ditulis sekaligus; salinan valid terakhir disimpan lebih dulu. */
export function writeSave(store: Store, d: SaveData): boolean {
  try {
    const prev = store.getItem(KEY)
    if (parseSave(prev)) store.setItem(BACKUP, prev!)
    store.setItem(KEY, JSON.stringify(d))
    return true
  } catch { return false }
}
