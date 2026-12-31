import { SYNC } from '../data/online'
import { parseSave, type SaveData, type Store } from '../storage/save'

/** Dokumen simpanan di awan. `rev` naik satu tiap penulisan dan dijaga oleh aturan basis data. */
export interface CloudDoc { rev: number; at: number; device: string; json: string }
export interface Remote {
  get(uid: string): Promise<CloudDoc | null>
  /** false bila ditolak karena `rev` di awan sudah berubah. */
  put(uid: string, doc: Omit<CloudDoc, 'at'>): Promise<boolean>
}
export interface SyncMeta { uid: string; rev: number; dirty: boolean }
export type SyncPlan = 'kirim' | 'ambil' | 'tanya' | 'sama'
export type SyncStatus = 'mati' | 'memeriksa' | 'tersimpan' | 'menunggu' | 'menyimpan' | 'luring' | 'beda' | 'versi'

/** Ada kemajuan yang layak ditanyakan sebelum diganti simpanan lain. */
export const hasProgress = (s: SaveData): boolean => s.started || s.tutorialDone || s.active != null || s.recap != null || s.cup != null || s.derby.plays > 0 || s.beaten.length > 0 || s.daily !== '' || s.duel.w + s.duel.d + s.duel.l > 0

export function planSync(meta: SyncMeta | null, uid: string, cloudRev: number | null, progress: boolean): SyncPlan {
  if (meta?.uid !== uid) return cloudRev == null ? (meta && progress ? 'tanya' : 'kirim') : progress ? 'tanya' : 'ambil'
  if (cloudRev == null || cloudRev < meta.rev) return 'kirim'
  if (cloudRev === meta.rev) return meta.dirty ? 'kirim' : 'sama'
  return meta.dirty ? 'tanya' : 'ambil'
}

const META = 'liga-senja.akun', DEVICE = 'liga-senja.perangkat'
export interface SyncHooks {
  read(): SaveData
  /** Pasang simpanan dari awan. Pengaturan perangkat tetap milik perangkat. */
  apply(d: SaveData): void
  /** Hanya di menu, supaya laga yang sedang berjalan tidak diganti. */
  canApply(): boolean
  /** Dua simpanan berbeda: pemain yang memilih. `cloud` null berarti akun ini masih kosong. */
  ask(cloud: SaveData | null, at: number): void
  changed(): void
}

export class CloudSync {
  status: SyncStatus = 'mati'
  savedAt = 0
  private uid: string | null = null
  private busy = false
  private again = false
  private timer: ReturnType<typeof setTimeout> | null = null
  private firstTouch = 0
  /** Baris awan yang sudah dibaca saat dialog pilihan terbuka. */
  private pending: CloudDoc | null = null
  private known = false
  constructor(private store: Store, private remote: Remote, private hooks: SyncHooks) {}

  private meta(): SyncMeta | null { try { const m = JSON.parse(this.store.getItem(META) ?? 'null') as SyncMeta | null; return m && typeof m.uid === 'string' && typeof m.rev === 'number' ? m : null } catch { return null } }
  private setMeta(m: SyncMeta): void { try { this.store.setItem(META, JSON.stringify(m)) } catch { /* penyimpanan diblokir */ } }
  private device(): string {
    try { let d = this.store.getItem(DEVICE); if (!d) { d = Math.random().toString(36).slice(2, 12); this.store.setItem(DEVICE, d) } return d } catch { return 'sementara' }
  }
  private set(s: SyncStatus): void { this.status = s; this.hooks.changed() }

  link(uid: string | null): void {
    if (this.timer) clearTimeout(this.timer)
    this.timer = null; this.uid = uid; this.pending = null; this.known = false
    if (!uid) { this.set('mati'); return }
    void this.run()
  }
  /** Panggil setelah setiap penulisan lokal. */
  touch(): void {
    const m = this.meta()
    if (m && !m.dirty) this.setMeta({ ...m, dirty: true })
    if (!this.uid || this.status === 'beda' || this.status === 'versi') return
    if (this.busy) { this.again = true; return }
    if (this.status !== 'luring') this.set('menunggu')
    const now = Date.now()
    if (!this.timer) this.firstTouch = now
    this.plan(Math.max(0, Math.min(SYNC.waitMs, this.firstTouch + SYNC.maxWaitMs - now)))
  }
  private plan(ms: number): void { if (this.timer) clearTimeout(this.timer); this.timer = setTimeout(() => { this.timer = null; void this.run() }, ms) }
  /** Kirim sekarang bila ada perubahan, misalnya saat tab disembunyikan. */
  flush(): void { if (this.uid && (this.timer || this.status === 'luring')) { if (this.timer) clearTimeout(this.timer); this.timer = null; void this.run() } }
  /** Periksa ulang, dipakai tombol "Simpan sekarang" dan saat kembali ke menu. */
  check(): void { if (this.uid && this.status !== 'beda') { this.known = false; void this.run() } }
  /** Simpanan awan yang menunggu karena laga sedang berjalan. */
  get waiting(): boolean { return this.held }
  private held = false

  async run(): Promise<void> {
    const uid = this.uid
    if (!uid) return
    if (this.busy) { this.again = true; return }
    this.busy = true; this.again = false; this.held = false
    try {
      const m = this.meta()
      if (this.known && m?.uid === uid) await this.push(uid, m.rev)
      else {
        this.set('memeriksa')
        const doc = await this.remote.get(uid)
        if (this.uid !== uid) return
        await this.settle(uid, doc)
      }
    } catch { if (this.uid === uid) { this.set('luring'); this.plan(SYNC.retryMs) } }
    finally { this.busy = false; if (this.uid !== uid) { if (this.uid) void this.run() } else if (this.again) { this.again = false; this.touch() } }
  }
  private async settle(uid: string, doc: CloudDoc | null): Promise<void> {
    const m = this.meta()
    // Kiriman terakhir dari perangkat ini sampai, tetapi balasannya hilang: simpanan lokal adalah kelanjutannya.
    if (doc && m?.uid === uid && doc.device === this.device() && doc.rev === m.rev + 1) this.setMeta({ uid, rev: doc.rev, dirty: m.dirty })
    const plan = planSync(this.meta(), uid, doc?.rev ?? null, hasProgress(this.hooks.read()))
    if (plan === 'kirim') return this.push(uid, doc?.rev ?? 0)
    if (plan === 'sama') { this.known = true; this.savedAt = doc!.at; this.set('tersimpan'); return }
    const cloud = doc && parseSave(doc.json)
    // Simpanan dari versi game yang lebih baru tidak boleh ditimpa.
    if (doc && !cloud) { this.set('versi'); return }
    if (!this.hooks.canApply()) { this.held = true; this.set('menunggu'); return }
    if (plan === 'tanya') { this.pending = doc; this.set('beda'); this.hooks.ask(cloud, doc?.at ?? 0); return }
    this.take(uid, doc!, cloud!)
  }
  private take(uid: string, doc: CloudDoc, cloud: SaveData): void {
    this.hooks.apply({ ...cloud, settings: this.hooks.read().settings })
    this.setMeta({ uid, rev: doc.rev, dirty: false }); this.known = true; this.savedAt = doc.at; this.set('tersimpan')
  }
  private async push(uid: string, base: number): Promise<void> {
    this.set('menyimpan')
    const json = JSON.stringify(this.hooks.read()), device = this.device()
    // Tetap ditandai belum terkirim sampai ada balasan, supaya aman bila tab ditutup di tengah jalan.
    this.setMeta({ uid, rev: base, dirty: true })
    let ok = false
    try { ok = await this.remote.put(uid, { rev: base + 1, device, json }) } catch (e) { this.known = false; throw e }
    if (ok) { this.setMeta({ uid, rev: base + 1, dirty: this.again }); this.known = true; this.savedAt = Date.now(); if (this.uid === uid) this.set('tersimpan'); return }
    this.known = false
    const doc = await this.remote.get(uid)
    if (this.uid !== uid) return
    await this.settle(uid, doc)
  }
  /** Jawaban dialog: pakai simpanan perangkat ini, atau yang dari akun. */
  async choose(which: 'perangkat' | 'akun', fresh: () => SaveData): Promise<void> {
    const uid = this.uid, doc = this.pending
    if (!uid || this.status !== 'beda' || this.busy) return
    this.pending = null
    if (which === 'akun' && doc) { this.take(uid, doc, parseSave(doc.json)!); return }
    if (which === 'akun') this.hooks.apply({ ...fresh(), settings: this.hooks.read().settings })
    this.setMeta({ uid, rev: doc?.rev ?? 0, dirty: true }); this.known = true
    await this.run()
  }
  /** Kirim sisa perubahan sebelum keluar akun. Kegagalan tidak menghalangi keluar karena progres tetap ada di perangkat. */
  async drain(): Promise<void> { if (this.uid && this.status !== 'beda' && this.status !== 'versi' && this.meta()?.dirty && !this.busy) await this.run() }
  /** Lupakan tautan akun setelah data awannya dihapus. */
  forget(): void { this.link(null); try { this.store.setItem(META, 'null') } catch { /* penyimpanan diblokir */ } }
}
