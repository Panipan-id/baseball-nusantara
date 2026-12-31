export type PitchType = 'fastball' | 'changeup' | 'curveball' | 'slider'
/** Jurus pitcher lawan. */
export type PitchJurus = 'api' | 'gaib' | 'liuk'
export type Hand = 'R' | 'L'
export type Grade = 'PERFECT' | 'GOOD' | 'FOUL' | 'MISS' | 'BALL' | 'CALLED_STRIKE'
export interface Verdict { grade: Grade; delta: number | null }

export interface PitchPlan {
  type: PitchType
  /** Titik akhir dalam koordinat zona, -1..1 berarti di dalam. */
  x: number
  y: number
  flightMs: number
  windupMs: number
  /** Arah belokan slider. */
  bend: 1 | -1
  seed: number
  jurus?: PitchJurus
}

/** Kemampuan gear: jendela waktu (ms), laju bola (m/s), start lari (detik), dan tambahan isi meter (0..1). */
export interface Perk { perfect?: number; good?: number; edge?: number; exit?: number; jump?: number; charge?: number }

export interface Player {
  id: string
  name: string
  hand: Hand
  contact: number
  power: number
  speed: number
  /** Indeks sprite roster (0..31) atau -1 untuk avatar. */
  look: number
  /** Hanya avatar yang memakai gear. */
  perk?: Perk
}

export type BaseIx = 0 | 1 | 2 | 3
export type HitKind = 'SINGLE' | 'DOUBLE' | 'TRIPLE' | 'HOME_RUN'
export type OutKind = 'FLY_OUT' | 'LINE_OUT' | 'GROUND_OUT'
export type PlayKind = HitKind | OutKind

export interface Vec3 { x: number; y: number; z: number }
export interface BallSample extends Vec3 { t: number }
export interface Key { t: number; x: number; y: number }
export interface RunnerTrack {
  id: string
  from: BaseIx
  /** 0 = tetap di home/keluar, 1..3 base, 4 = mencetak run. */
  to: 0 | 1 | 2 | 3 | 4
  out: boolean
  keys: Key[]
}
export type PlayEvent =
  | { t: number; type: 'contact' | 'bounce' | 'wall' | 'overFence' }
  | { t: number; type: 'catch' | 'pickup'; fielder: number }
  | { t: number; type: 'throw'; fielder: number; base: number; receiver: number; arrive: number }
  | { t: number; type: 'base'; runner: string; base: number }
  | { t: number; type: 'run'; runner: string }
  | { t: number; type: 'out'; runner: string }

export interface Play {
  kind: PlayKind
  launch: { angle: number; speed: number; loft: number; lie: 0 | 1 | 2 }
  ball: BallSample[]
  fielders: Key[][]
  runners: RunnerTrack[]
  events: PlayEvent[]
  /** Isi base setelah play. */
  bases: [string | null, string | null, string | null]
  runs: string[]
  outs: 0 | 1
  /** Penjelasan singkat kenapa hasilnya begitu. */
  reason: string
  endT: number
  flight: number
}
