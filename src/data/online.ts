/**
 * Sambungan online: login Google, simpanan awan, dan duel.
 * Isi FIREBASE dengan konfigurasi web dari Firebase Console (langkahnya di docs/ONLINE.md).
 * Nilai ini memang terlihat oleh umum; yang menjaga data adalah `database.rules.json`.
 * Selama masih null, tombol akun dan duel tidak ditampilkan.
 */
export interface OnlineConfig { apiKey: string; authDomain: string; databaseURL: string; projectId: string; appId: string }
export const FIREBASE: OnlineConfig | null = {
  apiKey: 'AIzaSyALVI2s9uMp4SDz6cN6aA3zhK4WHnExUcI',
  authDomain: 'baseball-95525.firebaseapp.com',
  databaseURL: 'https://baseball-95525-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'baseball-95525',
  appId: '1:962461222382:web:23176a21d9a73279967aff',
}

/** `npm run online` menjalankan emulator di komputer sendiri, tanpa proyek Firebase. */
export const EMULATOR = import.meta.env.MODE === 'emulator'
export const EMULATOR_CONFIG: OnlineConfig = { apiKey: 'demo', authDomain: 'demo-liga-senja.firebaseapp.com', databaseURL: 'http://127.0.0.1:9000?ns=demo-liga-senja-default-rtdb', projectId: 'demo-liga-senja', appId: 'demo' }
/** Mode `luring` dipakai tes browser supaya tidak pernah menyentuh proyek sungguhan. */
export const ONLINE = import.meta.env.MODE !== 'luring' && (EMULATOR || FIREBASE != null)

export const SYNC = { waitMs: 6000, maxWaitMs: 30000, timeoutMs: 12000, retryMs: 20000 } as const
/** Durasi duel dalam milidetik. `limitMs` dan `goneMs` juga tertulis di database.rules.json. */
export const DUEL = { countMs: 5000, limitMs: 180000, graceMs: 3000, goneMs: 25000, roomMs: 15 * 60000, noStartMs: 9000, contact: 50, power: 85, speed: 50 } as const
/** Papan peringkat: jumlah baris, umur salinan di layar, dan jeda mencoba lagi saat pengesahan ditolak. */
export const RANK = { size: 50, freshMs: 20000, retryMs: 6000, tries: 5 } as const
