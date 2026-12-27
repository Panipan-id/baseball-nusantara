import { ACCOUNT, CAREER, DECK, GOALS, GYM, LEVELS, type Level } from '../data/balance'
import { CLUBS, clubById } from '../data/clubs'
import { makeSquad } from '../data/players'
import { createMatch, emptyStats, score, simMatch, type BatStats, type MatchState } from '../core/match'
import type { Grade, Player } from '../core/types'
import { AVATAR_ID, GEAR, avatarPlayer, market, startAttrs, swapLineup, validLineup, type Attr, type Attrs, type Equipped, type Profile } from './roster'
import { levelOf } from './account'
import { mastery, trainedAttrs, type ProgramId, type Session } from './gym'
import { buildSchedule, fixtureSeed, sideOf, standings, winnerOf, type Fixture } from './season'

export interface Decision { pitchNo: number; inZone: boolean; swing: number | null; ideal: number; grade: Grade; type: string }
export interface Reward { matchId: string; won: boolean; xp: number; coins: number; points: number; mission: string | null; score: [number, number]; levelUp?: number }
export interface Career {
  seed: number; season: number; level: Level
  profile: Profile
  squad: Player[]; lineup: string[]
  attrs: Attrs; points: number; xp: number; coins: number
  owned: string[]; equipped: Equipped; recruited: string[]
  fixtures: Fixture[]
  phase: 'reguler' | 'playoff' | 'selesai'
  champion: string | null
  finalist: boolean
  titles: Array<{ season: number; level: Level }>
  total: BatStats
  claimed: string[]
  lastReward: Reward | null
  /** XP sepanjang karier untuk level akun; `xp` hanya sisa menuju poin latihan. */
  lifeXp?: number
  packs?: number
  /** Statistik avatar musim ini dan target yang hadiahnya sudah diambil. */
  now?: BatStats
  goals?: GoalId[]
  /** Poin kemahiran gym per program dan sesi yang sedang berjalan. */
  mastery?: Partial<Record<ProgramId, number>>
  sessions?: Partial<Record<ProgramId, Session>>
  /** Ringkasan musim yang sudah lewat. */
  history?: Array<{ season: number; level: Level; rank: number; w: number; l: number; end: SeasonEnd }>
}
export type SeasonEnd = 'juara' | 'final' | 'semifinal' | 'reguler'
export type GoalId = 'hit' | 'hr'
/** Simpanan lama belum mencatat XP total, jadi diperkirakan dari laga dan hit. */
export const seasonStats = (c: Career): BatStats => c.now ?? emptyStats()
export const lifeXp = (c: Career): number => c.lifeXp ?? c.claimed.length * CAREER.xpPerMatch + c.total.h * CAREER.xpPerHit

export function newCareer(profile: Profile, seed: number): Career {
  const mates = makeSquad(profile.clubId, seed, 'pesisir', 11)
  const squad = [...mates, avatarPlayer(profile, startAttrs())]
  const starters = mates.slice(0, 8).map((p) => p.id)
  starters.splice(2, 0, AVATAR_ID)
  return {
    seed, season: 1, level: 'pesisir', profile, squad, lineup: starters, attrs: startAttrs(), points: 0, xp: 0, coins: CAREER.startCoins,
    owned: [], equipped: {}, recruited: [], fixtures: buildSchedule(1), phase: 'reguler', champion: null, finalist: false, titles: [], total: emptyStats(), claimed: [], lastReward: null,
  }
}
export const squadPlayer = (c: Career, id: string): Player => (id === AVATAR_ID ? avatarPlayer(c.profile, trainedAttrs(c), c.equipped) : c.squad.find((p) => p.id === id)!)
export const nextFixture = (c: Career): Fixture | null => c.fixtures.find((f) => !f.score && sideOf(f, c.profile.clubId) != null) ?? null

const oppLineup = (c: Career, club: string): Player[] => makeSquad(club, c.seed + c.season * 101, c.level).slice(0, 9)
const lineupFor = (c: Career, club: string): Player[] => (club === c.profile.clubId ? c.lineup.map((id) => squadPlayer(c, id)) : oppLineup(c, club))

export function matchFor(c: Career, f: Fixture): MatchState {
  const side = sideOf(f, c.profile.clubId)
  return createMatch({
    id: `karier-${c.seed}-${f.id}`, seed: fixtureSeed(c.seed, f), level: c.level, stadium: clubById(f.home).stadium,
    away: { clubId: f.away, lineup: lineupFor(c, f.away) }, home: { clubId: f.home, lineup: lineupFor(c, f.home) }, userSide: side, avatarId: side == null ? null : AVATAR_ID,
  })
}
const simFixture = (c: Career, f: Fixture): Fixture => { const m = simMatch(matchFor(c, f)); return { ...f, score: [score(m, 0), score(m, 1)] } }

/** Majukan musim: selesaikan laga non-pengguna, buat bracket, dan tutup musim bila perlu. */
function advance(c: Career): Career {
  const me = c.profile.clubId
  let fx = c.fixtures
  const pending = fx.find((f) => !f.score && sideOf(f, me) != null)
  const cut = pending ? pending.round : Infinity
  fx = fx.map((f) => (!f.score && f.round < cut && sideOf(f, me) == null ? simFixture(c, f) : f))
  let phase = c.phase, champion = c.champion, finalist = c.finalist, titles = c.titles
  const reg = fx.filter((f) => f.stage === 'reguler')
  if (phase === 'reguler' && reg.every((f) => f.score)) {
    const t = standings(fx)
    const semi = (i: number, hi: number, lo: number): Fixture => ({ id: `s${c.season}-sf${i}`, round: 14, stage: 'semifinal', home: t[hi]!.club, away: t[lo]!.club, score: null })
    return advance({ ...c, fixtures: [...fx, semi(0, 0, 3), semi(1, 1, 2)], phase: 'playoff' })
  }
  if (phase === 'playoff') {
    const semis = fx.filter((f) => f.stage === 'semifinal'), final = fx.find((f) => f.stage === 'final')
    if (semis.every((f) => f.score) && !final) {
      const order = standings(fx).map((r) => r.club), two = semis.map(winnerOf).sort((a, b) => order.indexOf(a) - order.indexOf(b))
      return advance({ ...c, fixtures: [...fx, { id: `s${c.season}-final`, round: 15, stage: 'final', home: two[0]!, away: two[1]!, score: null }], finalist: two.includes(me) })
    }
    if (final?.score) {
      phase = 'selesai'; champion = winnerOf(final)
      if (champion === me) titles = [...titles, { season: c.season, level: c.level }]
    }
  }
  return { ...c, fixtures: fx, phase, champion, finalist, titles }
}

export interface Mission { id: string; text: string; done: (d: Decision[], s: BatStats) => boolean; progress: (d: Decision[], s: BatStats) => string }
const held = (d: Decision[]): number => d.filter((x) => !x.inZone && x.swing == null).length
export const MISSIONS: Mission[] = [
  { id: 'tahan3', text: 'Tahan tiga bola luar zona', done: (d) => held(d) >= 3, progress: (d) => `${Math.min(3, held(d))}/3` },
  { id: 'good2', text: 'Dua kontak Good atau Perfect', done: (d) => d.filter((x) => x.grade === 'GOOD' || x.grade === 'PERFECT').length >= 2, progress: (d) => `${Math.min(2, d.filter((x) => x.grade === 'GOOD' || x.grade === 'PERFECT').length)}/2` },
  { id: 'nochase', text: 'Tidak mengejar bola luar sekali pun', done: (d) => d.length > 0 && !d.some((x) => !x.inZone && x.swing != null), progress: (d) => (d.some((x) => !x.inZone && x.swing != null) ? 'gagal' : 'aman') },
  { id: 'base2', text: 'Capai base dua kali lewat hit atau walk', done: (_, s) => s.h + s.bb >= 2, progress: (_, s) => `${Math.min(2, s.h + s.bb)}/2` },
]
export const missionFor = (f: Fixture): Mission => MISSIONS[f.round % MISSIONS.length]!

/** Tambah XP: poin latihan tiap kelipatan, koin tiap naik level. */
export function addXp(c: Career, xp: number): Career {
  const life = lifeXp(c) + xp, up = levelOf(life).level - levelOf(lifeXp(c)).level, sum = c.xp + xp
  return { ...c, lifeXp: life, xp: sum % CAREER.xpPerPoint, points: c.points + Math.floor(sum / CAREER.xpPerPoint), coins: c.coins + up * ACCOUNT.levelCoins }
}
/** XP, poin, koin, dan kenaikan level untuk satu laga, beserta penanda klaimnya. */
function reward(c: Career, m: MatchState, won: boolean, hits: number, mission: string | null): Career {
  const xp = CAREER.xpPerMatch + CAREER.xpPerHit * hits, n = addXp(c, xp), level = levelOf(lifeXp(n)).level
  const coins = CAREER.coinsPerMatch + (won ? CAREER.coinsWin : 0) + (mission ? CAREER.missionCoins : 0) + mastery(c, 'taktik').stars * GYM.coinsPerStar
  return {
    ...n, coins: n.coins + coins, claimed: [...c.claimed, m.id].slice(-40),
    lastReward: { matchId: m.id, won, xp, coins, points: n.points - c.points, mission, score: [score(m, 0), score(m, 1)], ...(level > levelOf(lifeXp(c)).level ? { levelUp: level } : {}) },
  }
}
/** Hadiah laga piala dan All Star. Jadwal liga dan statistik karier tidak berubah. */
export function rewardExtra(c: Career, m: MatchState): Career {
  if (c.claimed.includes(m.id) || !m.over || m.userSide == null) return c
  return reward(c, m, m.winner === m.userSide, m.stats[AVATAR_ID]!.h, null)
}
/** Pindah klub sebelum musim pertama dimulai: jadwal dan rekan baru, milik pemain tetap. */
export function rebase(c: Career, profile: Profile): Career {
  if (profile.clubId === c.profile.clubId) return { ...c, profile }
  const n = newCareer(profile, c.seed), bought = c.squad.filter((p) => /^(deck|rekrut)-/.test(p.id))
  return { ...n, coins: c.coins, points: c.points, xp: c.xp, lifeXp: lifeXp(c), packs: c.packs ?? 0, ...(c.mastery ? { mastery: c.mastery } : {}), ...(c.sessions ? { sessions: c.sessions } : {}), attrs: c.attrs, owned: c.owned, equipped: c.equipped, recruited: c.recruited, claimed: c.claimed, squad: [...n.squad, ...bought] }
}

/** Catat hasil laga pengguna, hadiah, dan ronde sekaligus. Aman dipanggil ulang untuk laga yang sama. */
export function completeMatch(c: Career, m: MatchState, decisions: Decision[]): Career {
  if (c.claimed.includes(m.id)) return c
  const f = nextFixture(c)
  if (!m.over || !f || m.id !== `karier-${c.seed}-${f.id}`) throw new Error('Laga tidak cocok dengan jadwal karier')
  const side = sideOf(f, c.profile.clubId)!, won = m.winner === side, st = m.stats[AVATAR_ID]!
  const mission = missionFor(f), done = mission.done(decisions, st)
  const g = reward(c, m, won, st.h, done ? mission.text : null)
  const total = { ...c.total }
  const cur = { ...seasonStats(c) }
  for (const k of Object.keys(total) as Array<keyof BatStats>) { total[k] += st[k]; cur[k] += st[k] }
  return advance({
    ...g, total, now: cur, fixtures: c.fixtures.map((x) => (x.id === f.id ? { ...x, score: g.lastReward!.score } : x)),
  })
}
/** Sejauh mana klub pengguna melangkah pada musim yang sudah selesai. */
export const seasonEnd = (c: Career): SeasonEnd => { const me = c.profile.clubId; return c.champion === me ? 'juara' : c.finalist ? 'final' : c.fixtures.some((f) => f.stage === 'semifinal' && sideOf(f, me) != null) ? 'semifinal' : 'reguler' }
export function startNextSeason(c: Career): Career {
  if (c.phase !== 'selesai') return c
  const li = LEVELS.indexOf(c.level), up = c.finalist && li < LEVELS.length - 1
  const season = c.season + 1, rows = standings(c.fixtures), at = rows.findIndex((r) => r.club === c.profile.clubId), row = rows[at]!
  const past = c.history ?? c.titles.filter((t) => t.season !== c.season).map((t) => ({ ...t, rank: 0, w: 0, l: 0, end: 'juara' as const }))
  return {
    ...c, season, history: [...past, { season: c.season, level: c.level, rank: at + 1, w: row.w, l: row.l, end: seasonEnd(c) }], level: up ? LEVELS[li + 1]! : c.level, fixtures: buildSchedule(season), phase: 'reguler', champion: null, finalist: false, recruited: [], lastReward: null, now: emptyStats(), goals: [],
    // Rekan ikut berkembang sedikit setiap musim agar tetap relevan di liga berikutnya.
    squad: c.squad.map((p) => (p.id === AVATAR_ID ? p : { ...p, contact: Math.min(95, p.contact + 3), power: Math.min(95, p.power + 3), speed: Math.min(95, p.speed + 2) })),
  }
}

export function trainAttr(c: Career, a: Attr): Career {
  if (c.points <= 0 || c.attrs[a] >= CAREER.attrMax) return c
  return { ...c, points: c.points - 1, attrs: { ...c.attrs, [a]: Math.min(CAREER.attrMax, c.attrs[a] + CAREER.attrPerPoint) } }
}
/** Kembalikan semua poin latihan yang sudah dipakai. Hasil gym dan gear tidak berubah. */
export const spentPoints = (c: Career): number => (Object.values(c.attrs) as number[]).reduce((s, v) => s + Math.ceil((v - CAREER.attrStart) / CAREER.attrPerPoint), 0)
export const resetAttrs = (c: Career): Career => (spentPoints(c) ? { ...c, points: c.points + spentPoints(c), attrs: startAttrs() } : c)
export const goalValue = (c: Career, g: GoalId): number => (g === 'hit' ? seasonStats(c).h : seasonStats(c).hr)
export const goalReady = (c: Career, g: GoalId): boolean => goalValue(c, g) >= GOALS[g] && !(c.goals ?? []).includes(g)
export const claimGoal = (c: Career, g: GoalId): Career => (goalReady(c, g) ? { ...c, coins: c.coins + GOALS.coins, goals: [...(c.goals ?? []), g] } : c)
/** Skor karier untuk beranda: dari statistik avatar dan gelar, tidak memengaruhi permainan. */
export const careerScore = (c: Career): number => c.total.h * 100 + c.total.hr * 400 + c.total.rbi * 150 + c.total.bb * 50 + c.titles.length * 5000
export function buyGear(c: Career, id: string): Career {
  const g = GEAR.find((x) => x.id === id)
  if (!g || c.owned.includes(id) || c.coins < g.cost) return c
  return { ...c, coins: c.coins - g.cost, owned: [...c.owned, id], equipped: { ...c.equipped, [g.slot]: id } }
}
export function equipGear(c: Career, id: string): Career {
  const g = GEAR.find((x) => x.id === id)
  if (!g || !c.owned.includes(id)) return c
  const equipped = { ...c.equipped }
  if (equipped[g.slot] === id) delete equipped[g.slot]; else equipped[g.slot] = id
  return { ...c, equipped }
}
export const reserves = (c: Career): Player[] => c.squad.filter((p) => !c.lineup.includes(p.id))
/** Rekrut langsung: statistiknya terlihat sebelum dibeli dan pemainnya masuk cadangan. */
export function recruit(c: Career, playerId: string): Career {
  const card = market(c.seed, c.season, c.level).find((k) => k.player.id === playerId)
  if (!card || c.recruited.includes(playerId) || c.coins < card.cost || c.squad.some((p) => p.id === playerId) || c.squad.length >= DECK.maxSquad) return c
  return { ...c, coins: c.coins - card.cost, recruited: [...c.recruited, playerId], squad: [...c.squad, card.player] }
}
export function changeLineup(c: Career, a: string, b: string): Career { const lineup = swapLineup(c.squad, c.lineup, a, b); return lineup === c.lineup ? c : { ...c, lineup } }
export function isCareer(v: unknown): v is Career {
  const c = v as Career
  return !!c && typeof c.seed === 'number' && Array.isArray(c.fixtures) && Array.isArray(c.squad) && validLineup(c.squad, c.lineup) && CLUBS.some((k) => k.id === c.profile?.clubId) && !!c.attrs && Array.isArray(c.claimed)
}
