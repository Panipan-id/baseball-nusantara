/**
 * Seluruh angka tuning Liga Senja. Waktu dalam milidetik jam permainan kecuali disebut lain.
 * Ubah di sini lalu jalankan `npm test` untuk memeriksa kontrak timing dan distribusi hasil.
 */
import type { PitchType } from '../core/types'

export type Level = 'pesisir' | 'antarkota' | 'nasional'

export const TIMING = {
  /** Bat butuh waktu ini dari tombol ditekan sampai mencapai plate. */
  batLeadMs: 80,
  perfectBase: 18, perfectPerContact: 0.14,
  goodBase: 52, goodPerContact: 0.32,
  edgeBase: 86, edgePerContact: 0.4,
  /** Tenggang antrean input sebelum pitch disimpulkan tanpa ayunan. Tidak memperlebar jendela. */
  queueGraceMs: 34,
} as const

export const PHASE = {
  setMs: 550, setFirstMs: 1100,
  windupMin: 680, windupMax: 920,
  deadBallMs: 620, foulMs: 700, missMs: 640,
  hitStopGood: 35, hitStopPerfect: 65,
  /** Lanjutan ayunan yang terlihat sebelum kamera pindah ke lapangan. */
  followMs: 230,
  resumeCountMs: 1500,
  fieldMinMs: 1200, fieldMaxMs: 2400, fieldTailMs: 650, bigHitTailMs: 1150, hrTailMs: 1500,
  /** Pembuka laga dan kata kualitas kontak, hanya tayangan. */
  versusMs: 1700, contactWordMs: 720,
  hrMinMs: 2500, hrMaxMs: 4000,
  cpuTurnMs: 450,
} as const

export const PITCH = {
  flight: { fastball: 640, changeup: 860, curveball: 930, slider: 735 } as Record<PitchType, number>,
  jitterMs: 25,
  zoneChance: 0.68, zoneChanceThreeBalls: 0.8,
  maxSameInRow: 3,
  outsideMin: 1.18, outsideMax: 1.6,
  tutorialFlightMs: 1100,
  weights: {
    pesisir: { fastball: 60, changeup: 25, curveball: 15, slider: 0 },
    antarkota: { fastball: 45, changeup: 23, curveball: 20, slider: 12 },
    nasional: { fastball: 35, changeup: 20, curveball: 25, slider: 20 },
  } as Record<Level, Record<PitchType, number>>,
} as const

export const FIELD = {
  baseM: 27.4,
  timingDeg: 26, locationDeg: 12, spreadDeg: 6,
  goodSpeed: 24, goodPower: 0.08, perfectSpeed: 31, perfectPower: 0.09, speedJitter: 2,
  mixGood: [0.45, 0.4, 0.15], mixPerfect: [0.15, 0.55, 0.3],
  angles: [[-6, 6], [8, 18], [23, 42]],
  contactHeight: 1, gravity: 9.81,
  fenceBase: 100, fenceExtra: 15, fenceHeight: 3,
  bounceVertical: 0.42, bounceHorizontal: 0.74, wallBounce: 0.35, rollDecel: 5.2, stopSpeed: 0.4,
  // Disetel dari usulan awal (0,25 s; 6,5 m/s; lempar 0,25 s + 30 m/s) karena rata-rata pukulan CPU hanya .167.
  reactS: 0.4, fielderSpeed: 5.6, gloveHeight: 2.3, gloveReach: 0.9,
  runBase: 6.1, runPerSpeed: 0.025,
  throwDelay: 0.45, throwSpeed: 28,
  extraMargin: 0.25,
  stepS: 1 / 90, maxS: 14,
} as const

/** Posisi bertahan: [sudut derajat, jarak meter]. Urutan P C 1B 2B 3B SS LF CF RF. */
export const DEFENSE: ReadonlyArray<readonly [number, number]> = [
  [0, 17.5], [180, 1.6], [35, 34], [14, 43], [-35, 34], [-14, 43], [-27, 84], [0, 91], [27, 84],
]

export const CPU = { swingZone: 0.76, swingOut: 0.24, sigmaMs: 98, sigmaPerContact: 0.7 } as const

export const MATCH = { innings: 9, avatarSlot: 2, maxInnings: 40, maxPitchesPerPA: 60 } as const

/** Home Run Derbi: semua bola masuk zona, Power minimal ini, dan pemukul lebih sering mengangkat bola. */
export const DERBY = { pitches: 10, power: 85, spread: 0.7, mixGood: [0.2, 0.35, 0.45], mixPerfect: [0.03, 0.17, 0.8], stars: [3, 5, 7], nextMs: 350 } as const
/** Tingkat lawan pada tiap babak Piala Nusantara: 16 besar, perempat, semifinal, final. */
export const CUP = { size: 16, levels: ['pesisir', 'pesisir', 'antarkota', 'nasional'] as Level[] } as const

/**
 * Meter Tenaga dan jurus avatar. Meter terisi dari keputusan bagus, dan bantuan dipasang sebelum bola dilepas.
 * `loft` memakai sebaran sudut derbi sehingga bola lebih sering terangkat.
 * `solid` membuat kontak Good memantul sekuat Perfect; penilaian waktunya tetap Good.
 */
export const POWER = {
  max: 100, boostCost: 35, ultCost: 100,
  gain: { PERFECT: 24, GOOD: 16, FOUL: 5, BALL: 10, MISS: 0, CALLED_STRIKE: 0 },
  comboBonus: 3, comboMax: 5,
  effects: {
    fokus: { contact: 30, power: 0, speed: 0, loft: false, solid: false },
    tenaga: { contact: 0, power: 45, speed: 0, loft: false, solid: false },
    lari: { contact: 0, power: 0, speed: 50, loft: false, solid: false },
    'ult-kuat': { contact: 25, power: 60, speed: 0, loft: true, solid: false },
    'ult-jeli': { contact: 50, power: 40, speed: 20, loft: false, solid: true },
    'ult-kilat': { contact: 25, power: 30, speed: 90, loft: false, solid: false },
  },
  cutInMs: 950,
} as const

/**
 * Jurus lawan. Meter pitcher terisi dari kesalahan avatar dan sedikit di setiap akhir giliran, dan lemparan jurusnya selalu diumumkan sebelum ancang-ancang.
 * Bintang lawan memukul di urutan `starSlot` dan mengisi meternya memakai aturan POWER.
 */
export const RIVAL = {
  max: 100, starSlot: 3,
  gain: { MISS: 20, CALLED_STRIKE: 18, FOUL: 6, GOOD: 0, PERFECT: 0, BALL: 0 }, outGain: 8, turnGain: 22,
  flight: { api: 530, liuk: 790 }, zoneMax: 0.8, sway: 105,
  /** Tambahan Tenaga avatar bila jurus pitcher dipukul Good atau Perfect. */
  counter: 25,
} as const

export const CAREER = {
  xpPerMatch: 40, coinsPerMatch: 60, xpPerHit: 10, coinsWin: 30,
  xpPerPoint: 100, attrPerPoint: 2, attrMax: 100, attrStart: 50,
  missionCoins: 15,
  startCoins: 200,
} as const

/** Level akun, energi, dan bonus harian. Latihan, Laga Cepat, dan derbi tidak memakai energi. */
export const ACCOUNT = {
  levelBase: 150, levelStep: 50, levelCoins: 100,
  energyMax: 20, energyPerMatch: 4, energyMs: 6 * 60 * 1000, refillCoins: 100,
  dailyCoins: 100,
} as const
/**
 * Gym: sesi dibayar koin di awal dan berjalan memakai jam nyata. Hasilnya XP dan poin kemahiran (`pts`).
 * Tiap bintang butuh `perStar` poin sesuai tingkatnya dan memberi satu kenaikan.
 */
export const GYM = {
  starsPerTier: 5, attrPerStar: 1, energyPerStar: 1, coinsPerStar: 5,
  tiers: [{ name: 'Pemula', perStar: 40 }, { name: 'Mahir', perStar: 60 }, { name: 'Pro', perStar: 80 }],
  unlock: { lari: 1, pukul: 1, beban: 3, lentur: 5, taktik: 2 },
  runs: [
    { id: 'lari30', name: 'Lari 30 meter', min: 60, cost: 50, xp: 15, pts: 14 },
    { id: 'lari100', name: 'Lari 100 meter', min: 240, cost: 110, xp: 30, pts: 32 },
    { id: 'lari1k', name: 'Lari 1 kilometer', min: 480, cost: 170, xp: 45, pts: 48 },
    { id: 'luncur', name: 'Meluncur ke base', min: 720, cost: 220, xp: 60, pts: 64 },
    { id: 'treadmill', name: 'Treadmill', min: 1440, cost: 350, xp: 95, pts: 102 },
    { id: 'jauh', name: 'Lari jarak jauh', min: 2880, cost: 450, xp: 120, pts: 130 },
  ],
  drills: [
    { id: 'm15', name: '15 menit', min: 15, cost: 25, xp: 5, pts: 6 },
    { id: 'j1', name: '1 jam', min: 60, cost: 50, xp: 15, pts: 14 },
    { id: 'j8', name: '8 jam', min: 480, cost: 170, xp: 45, pts: 48 },
  ],
} as const
/** Target musim avatar dan hadiahnya. */
export const GOALS = { hit: 20, hr: 4, coins: 150 } as const
/** Toko deck. `rates` berisi [bintang terendah, tertinggi, peluang]; di dalam rentang tiap bintang sama peluangnya. */
export const DECK = {
  ratingBase: 38, ratingPerStar: 2.6, minSquad: 12, maxSquad: 40, releasePerStar: 10,
  packs: [
    { id: 'daerah', name: 'Liga Daerah', cost: 150, hero: false, rates: [[1, 4, 1]] },
    { id: 'provinsi', name: 'Liga Provinsi', cost: 400, hero: false, rates: [[5, 8, 1]] },
    { id: 'nasional', name: 'Liga Nasional', cost: 900, hero: false, rates: [[9, 12, 1]] },
    { id: 'utama', name: 'Liga Utama', cost: 1800, hero: false, rates: [[13, 16, 1]] },
    { id: 'heroes', name: 'Garuda Heroes', cost: 1300, hero: true, rates: [[1, 4, 0.05], [5, 8, 0.2], [9, 12, 0.45], [13, 16, 0.3]] },
  ],
} as const

/** Kekuatan rata-rata pemain CPU per liga. */
export const LEVEL_RATING: Record<Level, number> = { pesisir: 46, antarkota: 54, nasional: 60 }
export const LEVELS: Level[] = ['pesisir', 'antarkota', 'nasional']
export const LEVEL_NAME: Record<Level, string> = { pesisir: 'Liga Pesisir', antarkota: 'Liga Antarkota', nasional: 'Liga Nasional' }

/** Seed adegan pembuka: hasil pencarian yang diverifikasi tests/fixture.test.ts lewat mesin normal. */
export const OPENING_SEED = 245
