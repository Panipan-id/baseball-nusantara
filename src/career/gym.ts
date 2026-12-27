import { ACCOUNT, CAREER, GYM } from '../data/balance'
import { levelOf } from './account'
import { addXp, lifeXp, type Career } from './career'
import type { Attr, Attrs } from './roster'

export type ProgramId = keyof typeof GYM.unlock
export interface Drill { id: string; name: string; min: number; cost: number; xp: number; pts: number }
/** Sesi berjalan memakai jam nyata, jadi tetap maju saat browser ditutup. */
export interface Session { drill: string; start: number; end: number }
/** Posisi pelatih mengikuti ilustrasi ruang latihan, dari kiri ke kanan. */
export const PROGRAMS: Array<{ id: ProgramId; name: string; attr: Attr | null; gain: string }> = [
  { id: 'lari', name: 'Lari', attr: 'speed', gain: `+${GYM.attrPerStar} Speed` },
  { id: 'pukul', name: 'Pukulan', attr: 'contact', gain: `+${GYM.attrPerStar} Contact` },
  { id: 'beban', name: 'Angkat beban', attr: 'power', gain: `+${GYM.attrPerStar} Power` },
  { id: 'lentur', name: 'Peregangan', attr: null, gain: `+${GYM.energyPerStar} energi maks` },
  { id: 'taktik', name: 'Taktik', attr: null, gain: `+${GYM.coinsPerStar} koin per laga` },
]
export const drillsOf = (id: ProgramId): readonly Drill[] => (id === 'lari' ? GYM.runs : GYM.drills)
export const STARS = GYM.tiers.length * GYM.starsPerTier
export const MAX_POINTS = GYM.tiers.reduce((a, t) => a + t.perStar * GYM.starsPerTier, 0)
const perStar = (star: number): number => GYM.tiers[Math.floor(star / GYM.starsPerTier)]!.perStar

/** Bintang penuh, tingkat berjalan, dan kemajuan menuju bintang berikutnya. */
export function mastery(c: Career, id: ProgramId): { stars: number; tier: number; into: number; need: number; points: number; max: boolean } {
  const points = Math.min(MAX_POINTS, c.mastery?.[id] ?? 0)
  let into = points, stars = 0
  while (stars < STARS && into >= perStar(stars)) { into -= perStar(stars); stars++ }
  const max = stars >= STARS
  return { stars, tier: Math.min(GYM.tiers.length - 1, Math.floor(stars / GYM.starsPerTier)), into: max ? 1 : into, need: max ? 1 : perStar(stars), points, max }
}
export const unlocked = (c: Career, id: ProgramId): boolean => levelOf(lifeXp(c)).level >= GYM.unlock[id]
export const maxEnergy = (c: Career): number => ACCOUNT.energyMax + mastery(c, 'lentur').stars * GYM.energyPerStar
/** Atribut dasar ditambah hasil gym, sebelum bonus gear. */
export function trainedAttrs(c: Career): Attrs {
  const out = { ...c.attrs }
  for (const p of PROGRAMS) if (p.attr) out[p.attr] = Math.min(CAREER.attrMax, out[p.attr] + mastery(c, p.id).stars * GYM.attrPerStar)
  return out
}

export interface Running { drill: Drill; left: number; ratio: number; ready: boolean }
/** Jam yang dimundurkan tidak pernah membuat sisa waktu lebih lama dari durasi sesi. */
export function running(c: Career, id: ProgramId, now: number): Running | null {
  const s = c.sessions?.[id], drill = s && drillsOf(id).find((d) => d.id === s.drill)
  if (!s || !drill) return null
  const all = s.end - s.start, left = Math.max(0, Math.min(all, s.end - now))
  return { drill, left, ratio: 1 - left / all, ready: left <= 0 }
}
export const readyPrograms = (c: Career, now: number): ProgramId[] => PROGRAMS.map((p) => p.id).filter((id) => running(c, id, now)?.ready)
export function canStart(c: Career, id: ProgramId, drill: Drill): boolean { return unlocked(c, id) && !mastery(c, id).max && !c.sessions?.[id] && c.coins >= drill.cost }
/** Koin dipotong saat mulai. Satu sesi per pelatih. */
export function startDrill(c: Career, id: ProgramId, drillId: string, now: number): Career {
  const d = drillsOf(id).find((x) => x.id === drillId)
  return d && canStart(c, id, d) ? { ...c, coins: c.coins - d.cost, sessions: { ...c.sessions, [id]: { drill: d.id, start: now, end: now + d.min * 60000 } } } : c
}
const without = (c: Career, id: ProgramId): Career => { const sessions = { ...c.sessions }; delete sessions[id]; return { ...c, sessions } }
/** Batal sebelum selesai: koin kembali penuh, tanpa hasil. */
export function cancelDrill(c: Career, id: ProgramId, now: number): Career { const r = running(c, id, now); return r && !r.ready ? { ...without(c, id), coins: c.coins + r.drill.cost } : c }
export function claimDrill(c: Career, id: ProgramId, now: number): Career {
  const r = running(c, id, now)
  return r?.ready ? addXp({ ...without(c, id), mastery: { ...c.mastery, [id]: Math.min(MAX_POINTS, (c.mastery?.[id] ?? 0) + r.drill.pts) } }, r.drill.xp) : c
}

/** Simpanan lama mencatat jumlah sesi per program (langkah ke-n butuh n + 2 sesi). Ubah menjadi poin dengan hasil yang sama atau lebih baik. */
export function upgradeGym(c: Career & { gym?: Partial<Record<ProgramId, number>> }): Career {
  const { gym, ...rest } = c, sessions: Career['sessions'] = {}
  for (const p of PROGRAMS) { const s = c.sessions?.[p.id]; if (s && Number.isFinite(s.start) && Number.isFinite(s.end) && s.end > s.start && drillsOf(p.id).some((d) => d.id === s.drill)) sessions[p.id] = s }
  const mast: Career['mastery'] = { ...c.mastery }
  if (gym) for (const p of PROGRAMS) {
    let n = gym[p.id] ?? 0, done = 0
    while (done < 5 && n >= 3 + done) { n -= 3 + done; done++ }
    const pts = done * GYM.tiers[0].perStar + (done < 5 ? Math.floor((n / (3 + done)) * GYM.tiers[0].perStar) : 0)
    if (pts) mast[p.id] = Math.max(mast[p.id] ?? 0, pts)
  }
  return { ...rest, mastery: mast, sessions }
}
