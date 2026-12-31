// Dimuat terpisah hanya saat fitur online aktif, jadi permainan luring tidak ikut memuat SDK Firebase.
import { initializeApp } from 'firebase/app'
import { browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, deleteUser, GoogleAuthProvider, initializeAuth, onAuthStateChanged, reauthenticateWithPopup, signInWithCredential, signInWithPopup, signOut, type User } from 'firebase/auth'
import { connectDatabaseEmulator, get, getDatabase, goOffline, goOnline, limitToFirst, limitToLast, onDisconnect, onValue, orderByChild, query, ref, remove, serverTimestamp, set, type Database } from 'firebase/database'
import { rankRows, type DuelPlayer, type DuelSide, type RankRow, type Room, type Say } from '../core/duel'
import { EMULATOR, EMULATOR_CONFIG, FIREBASE, RANK, SYNC } from '../data/online'
import type { CloudDoc, Remote } from './sync'

export interface Account { uid: string; name: string; email: string }
export interface QueueItem { code: string; uid: string; at: number }

const denied = (e: unknown): boolean => /permission[_ -]denied/i.test(String((e as { code?: string })?.code ?? '') + String((e as Error)?.message ?? ''))
const timed = <T>(p: Promise<T>, ms: number = SYNC.timeoutMs): Promise<T> => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('waktu habis')), ms); p.then((v) => { clearTimeout(t); ok(v) }, (e: unknown) => { clearTimeout(t); no(e) }) })
/** true bila berhasil, false bila ditolak aturan. Gangguan jaringan tetap dilempar. */
const tryWrite = async (p: Promise<unknown>): Promise<boolean> => { try { await timed(p); return true } catch (e) { if (denied(e)) return false; throw e } }

/** Seluruh pemakaian Firebase ada di sini; bagian lain game hanya mengenal metode kelas ini. */
export class Online implements Remote {
  private app = initializeApp(EMULATOR ? EMULATOR_CONFIG : FIREBASE!)
  private auth = initializeAuth(this.app, { persistence: browserLocalPersistence, popupRedirectResolver: browserPopupRedirectResolver })
  private db: Database = getDatabase(this.app)
  private offset = 0
  private holds = 0
  private idle: ReturnType<typeof setTimeout> | null = null

  constructor() {
    if (EMULATOR) { connectAuthEmulator(this.auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectDatabaseEmulator(this.db, '127.0.0.1', 9000) }
    onValue(ref(this.db, '.info/serverTimeOffset'), (s) => { this.offset = Number(s.val()) || 0 })
    goOffline(this.db)
  }
  /** Sambungan hanya dibuka selama dibutuhkan, karena paket gratis membatasi jumlah pemain yang tersambung. */
  hold(): () => void {
    if (this.idle) { clearTimeout(this.idle); this.idle = null }
    if (this.holds++ === 0) goOnline(this.db)
    let done = false
    return () => { if (done) return; done = true; if (--this.holds === 0) this.idle = setTimeout(() => { this.idle = null; if (!this.holds) goOffline(this.db) }, 4000) }
  }
  private async held<T>(go: () => Promise<T>): Promise<T> { const free = this.hold(); try { return await go() } finally { free() } }
  now(): number { return Date.now() + this.offset }

  // ---------- Akun ----------
  onAccount(cb: (a: Account | null) => void): void { onAuthStateChanged(this.auth, (u) => cb(u && this.account(u))) }
  private account(u: User): Account { return { uid: u.uid, name: u.displayName ?? '', email: u.email ?? '' } }
  private google(): GoogleAuthProvider { const g = new GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' }); return g }
  /** Harus dipanggil langsung dari klik agar jendela Google tidak diblokir. */
  async signIn(): Promise<void> { await signInWithPopup(this.auth, this.google()) }
  signOut(): Promise<void> { return signOut(this.auth) }
  /** Hapus simpanan awan dan baris peringkat, lalu akunnya. Google meminta masuk ulang lebih dulu. */
  async erase(): Promise<void> {
    const u = this.auth.currentUser
    if (!u) return
    await reauthenticateWithPopup(u, this.google())
    await this.held(async () => { await timed(remove(ref(this.db, `board/${u.uid}`))); await timed(remove(ref(this.db, `users/${u.uid}/save`))) })
    await deleteUser(u)
  }
  /** Khusus emulator: masuk tanpa jendela Google, dipakai tes browser. */
  async signInTest(id: string): Promise<void> { if (EMULATOR) await signInWithCredential(this.auth, GoogleAuthProvider.credential(JSON.stringify({ sub: id, email: `${id}@contoh.test`, email_verified: true, name: id }))) }

  // ---------- Simpanan ----------
  get(uid: string): Promise<CloudDoc | null> { return this.held(async () => (await timed(get(ref(this.db, `users/${uid}/save`)))).val() as CloudDoc | null) }
  put(uid: string, d: Omit<CloudDoc, 'at'>): Promise<boolean> { return this.held(() => tryWrite(set(ref(this.db, `users/${uid}/save`), { ...d, at: serverTimestamp() }))) }

  // ---------- Ruang duel ----------
  private room(code: string, path = ''): ReturnType<typeof ref> { return ref(this.db, `rooms/${code}${path}`) }
  createRoom(code: string, kind: Room['kind'], host: DuelPlayer): Promise<boolean> { return tryWrite(set(this.room(code), { kind, host, seed: Math.floor(Math.random() * 2 ** 31), createdAt: serverTimestamp() })) }
  async readRoom(code: string): Promise<Room | null> { return (await timed(get(this.room(code)))).val() as Room | null }
  joinRoom(code: string, p: DuelPlayer): Promise<boolean> { return tryWrite(set(this.room(code, '/guest'), p)) }
  /** Gagal bila sudah ada lawan yang masuk. */
  closeRoom(code: string): Promise<boolean> { return tryWrite(remove(this.room(code))) }
  watchRoom(code: string, cb: (r: Room | null) => void): () => void { return onValue(this.room(code), (s) => cb(s.val() as Room | null), () => cb(null)) }
  startRoom(code: string, at: number): Promise<boolean> { return tryWrite(set(this.room(code, '/startAt'), Math.round(at))) }
  sendBall(code: string, side: DuelSide, i: number, swing: number): Promise<boolean> { return tryWrite(set(this.room(code, `/balls/${side}/${i}`), swing)) }
  leaveRoom(code: string, side: DuelSide): Promise<boolean> { return tryWrite(set(this.room(code, `/left/${side}`), true)) }
  offerNext(code: string, next: string): Promise<boolean> { return tryWrite(set(this.room(code, '/next'), next)) }
  /** Tandai pemain terputus secara otomatis, dan cabut tandanya tiap kali tersambung lagi. */
  presence(code: string, side: DuelSide): () => void {
    const at = this.room(code, `/gone/${side}`)
    const off = onValue(ref(this.db, '.info/connected'), (s) => { if (s.val() === true) void onDisconnect(at).set(serverTimestamp()).then(() => set(at, null)).catch(() => undefined) })
    return () => { off(); void onDisconnect(at).cancel().catch(() => undefined) }
  }

  // ---------- Peringkat ----------
  say(code: string, side: DuelSide, v: Say): Promise<boolean> { return tryWrite(set(this.room(code, `/say/${side}`), v)) }
  /** Tambah satu kemenangan. Aturan basis data memeriksa ruangnya, jadi angka karangan ditolak. */
  async claim(code: string, last: number, p: DuelPlayer): Promise<boolean> {
    const at = ref(this.db, `board/${p.uid}`), old = (await timed(get(at))).val() as { w: number; last: number } | null
    if (old && old.last >= last) return true
    return tryWrite(set(at, { name: p.name, hero: p.hero, clubId: p.clubId, w: (old?.w ?? 0) + 1, last, room: code, at: serverTimestamp() }))
  }
  /** Baris teratas, ditambah baris pemain sendiri bila berada di luar daftar. */
  ranks(uid: string): Promise<{ rows: RankRow[]; mine: RankRow | null }> {
    return this.held(async () => {
      const [top, own] = await Promise.all([timed(get(query(ref(this.db, 'board'), orderByChild('w'), limitToLast(RANK.size)))), timed(get(ref(this.db, `board/${uid}`)))])
      return { rows: rankRows(top.val() as Record<string, unknown> | null), mine: rankRows({ [uid]: own.val() })[0] ?? null }
    })
  }

  // ---------- Antrean lawan acak ----------
  async enqueue(code: string, uid: string): Promise<void> {
    // Server memeriksa hapus-otomatis saat didaftarkan, jadi entrinya harus sudah ada.
    await timed(set(ref(this.db, `queue/${code}`), { uid, at: serverTimestamp() }))
    await tryWrite(onDisconnect(ref(this.db, `queue/${code}`)).remove()); await tryWrite(onDisconnect(this.room(code)).remove())
  }
  async dequeue(code: string): Promise<void> {
    await tryWrite(remove(ref(this.db, `queue/${code}`)))
    await onDisconnect(ref(this.db, `queue/${code}`)).cancel(); await onDisconnect(this.room(code)).cancel()
  }
  watchQueue(cb: (q: QueueItem[]) => void): () => void {
    return onValue(query(ref(this.db, 'queue'), orderByChild('at'), limitToFirst(20)), (s) => { const q: QueueItem[] = []; s.forEach((c) => { q.push({ code: c.key!, ...(c.val() as { uid: string; at: number }) }) }); cb(q) }, () => cb([]))
  }
}
export const authMessage = (e: unknown): string | null => {
  const c = String((e as { code?: string })?.code ?? '')
  if (c.includes('popup-closed') || c.includes('cancelled-popup')) return null
  if (c.includes('popup-blocked')) return 'Jendela Google diblokir browser. Izinkan pop-up, lalu coba lagi'
  if (c.includes('unauthorized-domain')) return 'Alamat situs ini belum diizinkan di Firebase'
  if (c.includes('operation-not-allowed') || c.includes('configuration-not-found')) return 'Login Google belum diaktifkan di Firebase'
  if (c.includes('user-mismatch')) return 'Pilih akun Google yang sama dengan yang sedang dipakai'
  return 'Tidak bisa menghubungi server. Periksa internet Anda'
}
