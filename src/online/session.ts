import { DERBY } from '../data/balance'
import { DUEL, RANK } from '../data/online'
import { claimable, cleanPlayer, completed, expired, judgeDuel, makeCode, other, sayOf, settled, swingsOf, type DuelPlayer, type DuelResult, type DuelSide, type Room, type Say } from '../core/duel'
import type { QueueItem } from './firebase'

/** Bagian `Online` yang dipakai duel; tes memakai tiruannya. */
export interface DuelNet {
  now(): number
  hold(): () => void
  createRoom(code: string, kind: Room['kind'], host: DuelPlayer): Promise<boolean>
  readRoom(code: string): Promise<Room | null>
  joinRoom(code: string, p: DuelPlayer): Promise<boolean>
  closeRoom(code: string): Promise<boolean>
  watchRoom(code: string, cb: (r: Room | null) => void): () => void
  startRoom(code: string, at: number): Promise<boolean>
  sendBall(code: string, side: DuelSide, i: number, swing: number): Promise<boolean>
  leaveRoom(code: string, side: DuelSide): Promise<boolean>
  offerNext(code: string, next: string): Promise<boolean>
  presence(code: string, side: DuelSide): () => void
  enqueue(code: string, uid: string): Promise<void>
  dequeue(code: string): Promise<void>
  watchQueue(cb: (q: QueueItem[]) => void): () => void
  say(code: string, side: DuelSide, v: Say): Promise<boolean>
  claim(code: string, last: number, p: DuelPlayer): Promise<boolean>
}
export type DuelStep = 'lobi' | 'menyambung' | 'menunggu' | 'mencari' | 'siap' | 'main' | 'usai'
export interface DuelHooks {
  /** Langkah, ruang, atau pesan berubah. */
  changed(): void
  /** Waktunya bola pertama dilempar. */
  begin(): void
  /** Batas waktu habis saat pemain masih memukul. */
  timeUp(): void
  /** Dipanggil tepat sekali per duel. */
  decided(r: DuelResult): void
  /** Hasil duel yang layarnya sudah ditinggalkan setelah sepuluh bola. */
  late(r: DuelResult, room: Room, side: DuelSide): void
  /** Kemenangan sudah masuk papan peringkat. */
  ranked(): void
}
/** Duel yang sudah selesai dipukul dan tinggal dicatat, walau pemainnya sudah pindah layar. */
interface Trail { code: string; side: DuelSide; me: DuelPlayer; room: Room | null; /** Hasilnya sudah diumumkan lewat layar duel. */ told: boolean; said: boolean; busy: boolean; tries: number; nextAt: number; stop: () => void }

/** Satu duel dari lobi sampai hasil. Tidak menyentuh tampilan maupun Firebase secara langsung. */
export class DuelSession {
  step: DuelStep = 'lobi'
  code = ''
  side: DuelSide = 'host'
  room: Room | null = null
  error = ''
  result: DuelResult | null = null
  /** Nama lawan yang diajak tanding ulang. */
  rematch = ''
  private me: DuelPlayer | null = null
  private frees: Array<() => void> = []
  private queueOff: (() => void) | null = null
  private tried = new Set<string>()
  private moving = false
  private readyAt = 0
  /** Naik tiap kali keluar, agar jawaban jaringan yang terlambat diabaikan. */
  private run = 0
  private trails: Trail[] = []
  constructor(private net: DuelNet, private hooks: DuelHooks) {}

  get foe(): DuelPlayer | null { return this.room ? cleanPlayer(this.room[other(this.side)]) : null }
  get swings(): number[] { return this.room ? swingsOf(this.room, this.side) : [] }
  get foeSwings(): number[] { return this.room ? swingsOf(this.room, other(this.side)) : [] }
  get foeGone(): boolean { const f = other(this.side); return !!this.room && !settled(this.room, f, this.net.now()) && this.room.gone?.[f] != null }
  /** Detik menuju bola pertama. */
  get countdown(): number { return this.room?.startAt == null ? 0 : Math.max(0, Math.ceil((this.room.startAt - this.net.now()) / 1000)) }
  get left(): number { return this.room?.startAt == null ? DUEL.limitMs : Math.max(0, this.room.startAt + DUEL.limitMs - this.net.now()) }

  private to(s: DuelStep): void { this.step = s; this.hooks.changed() }
  private fail(t: string): void { this.reset(); this.error = t; this.hooks.changed() }
  private reset(): void {
    this.run++; this.queueOff?.(); this.queueOff = null
    for (const f of this.frees.splice(0)) f()
    this.step = 'lobi'; this.code = ''; this.room = null; this.result = null; this.error = ''; this.rematch = ''; this.tried.clear(); this.moving = false; this.readyAt = 0
  }
  /** Jalankan langkah jaringan; kegagalan mengembalikan pemain ke lobi dengan pesan. */
  private async go(fn: (alive: () => boolean) => Promise<void>): Promise<void> {
    const id = this.run
    try { await fn(() => id === this.run) } catch { if (id === this.run) this.fail('Sambungan terputus. Periksa internet Anda, lalu coba lagi.') }
  }
  private open(me: DuelPlayer, step: DuelStep): void { this.reset(); this.me = me; this.frees.push(this.net.hold()); this.to(step) }

  private async makeRoom(kind: Room['kind'], alive: () => boolean): Promise<string | null> {
    for (let i = 0; i < 5; i++) { const c = makeCode(); if (await this.net.createRoom(c, kind, this.me!)) { if (alive()) return c; void this.net.closeRoom(c).catch(() => undefined); return null } }
    throw new Error('kode penuh')
  }
  private enter(code: string, side: DuelSide): void {
    this.code = code; this.side = side; this.readyAt = this.net.now()
    this.frees.push(this.net.watchRoom(code, (r) => this.update(r)))
    if (side === 'guest') this.frees.push(this.net.presence(code, side))
  }

  /** Buat ruang untuk teman. `from` menautkan ruang lama untuk tanding ulang. */
  async host(me: DuelPlayer, from = '', rematch = ''): Promise<void> {
    this.open(me, 'menyambung'); this.rematch = rematch
    await this.go(async (alive) => {
      const code = await this.makeRoom('kode', alive)
      if (!code) return
      // Lawan sudah lebih dulu menawarkan tanding ulang: masuk ke ruangnya saja.
      if (from && !(await this.net.offerNext(from, code))) {
        const next = (await this.net.readRoom(from))?.next
        void this.net.closeRoom(code).catch(() => undefined)
        if (alive()) { if (next) await this.enterAs(next, me, alive); else this.fail('Lawan sudah pergi.') }
        return
      }
      if (!alive()) { void this.net.closeRoom(code).catch(() => undefined); return }
      this.enter(code, 'host'); if (this.step === 'menyambung') this.to('menunggu')
    })
  }
  async join(me: DuelPlayer, code: string): Promise<void> { this.open(me, 'menyambung'); await this.go((alive) => this.enterAs(code, me, alive)) }
  private async enterAs(code: string, me: DuelPlayer, alive: () => boolean): Promise<void> {
    const r = await this.net.readRoom(code)
    if (!alive()) return
    if (!r || r.createdAt < this.net.now() - DUEL.roomMs) return this.fail(`Ruang ${code} tidak ditemukan atau sudah ditutup.`)
    if (r.host.uid === me.uid) return this.fail('Itu ruang Anda sendiri. Masuk dengan akun lain untuk melawannya.')
    if (r.guest || r.left) return this.fail(`Ruang ${code} sudah penuh.`)
    if (!(await this.net.joinRoom(code, me))) { if (alive()) this.fail(`Ruang ${code} sudah penuh.`); return }
    if (!alive()) { void this.net.leaveRoom(code, 'guest').catch(() => undefined); return }
    this.enter(code, 'guest')
  }

  /** Cari lawan acak: tunggu di antrean, dan masuk ke ruang yang datang lebih dulu bila ada. */
  async search(me: DuelPlayer): Promise<void> {
    this.open(me, 'mencari')
    await this.go((alive) => this.wait(alive))
  }
  private async wait(alive: () => boolean): Promise<void> {
    const code = await this.makeRoom('acak', alive)
    if (!code) return
    this.enter(code, 'host')
    await this.net.enqueue(code, this.me!.uid)
    if (!alive()) { void this.drop(code); return }
    if (this.step !== 'mencari') return
    this.queueOff = this.net.watchQueue((q) => { void this.go((ok) => this.seek(q, ok)) })
  }
  private async drop(code: string): Promise<void> { try { await this.net.dequeue(code); await this.shut(code) } catch { /* dibersihkan saat sambungan putus */ } }
  /** Tutup ruang yang belum terisi; bila lawan terlanjur masuk, beri tahu bahwa pembuatnya pergi. */
  private async shut(code: string): Promise<void> { if (!(await this.net.closeRoom(code))) await this.net.leaveRoom(code, 'host') }
  /** Yang datang belakangan selalu pindah ke ruang yang lebih lama, jadi dua pencari tidak saling menunggu. */
  private async seek(q: QueueItem[], alive: () => boolean): Promise<void> {
    if (this.moving || this.step !== 'mencari' || this.side !== 'host') return
    const at = q.findIndex((x) => x.code === this.code)
    const goal = q.slice(0, at < 0 ? q.length : at).find((x) => x.uid !== this.me!.uid && !this.tried.has(x.code))
    if (!goal) return
    this.moving = true; this.tried.add(goal.code)
    const mine = this.code
    // Ruang sendiri ditutup dulu. Bila ditolak berarti lawan baru saja masuk, dan duelnya dimulai di sini.
    if (!(await this.net.closeRoom(mine))) { this.moving = false; return }
    if (!alive()) return
    this.queueOff?.(); this.queueOff = null; this.unwatch()
    await this.net.dequeue(mine)
    if (!alive()) return
    const ok = await this.net.joinRoom(goal.code, this.me!)
    if (!alive()) { if (ok) void this.net.leaveRoom(goal.code, 'guest').catch(() => undefined); return }
    this.moving = false
    if (ok) this.enter(goal.code, 'guest'); else await this.wait(alive)
  }
  /** Lepas ruang sekarang tetapi tetap tersambung (langganan pertama adalah `hold`). */
  private unwatch(): void { for (const f of this.frees.splice(1)) f(); this.room = null; this.code = '' }

  private update(r: Room | null): void {
    const before = this.room
    this.room = r
    if (!r) { if (before && !this.moving && this.step !== 'usai') this.fail('Ruang sudah ditutup.'); return }
    if (this.step === 'menunggu' || this.step === 'mencari' || this.step === 'menyambung') {
      if (r.guest && !cleanPlayer(r.guest)) return
      if (r.guest) {
        this.queueOff?.(); this.queueOff = null; this.readyAt = this.net.now()
        if (this.side === 'host') void this.attend(this.code, r.kind)
        this.to('siap'); this.launch()
      } else if (this.step === 'menyambung' && this.side === 'host') this.to('menunggu')
      return
    }
    this.settle(); this.hooks.changed()
  }
  /** Antrean dilepas lebih dulu, karena pembatalannya ikut menghapus penanda terputus di ruang yang sama. */
  private async attend(code: string, kind: Room['kind']): Promise<void> {
    const id = this.run
    if (kind === 'acak') await this.net.dequeue(code).catch(() => undefined)
    if (id === this.run) this.frees.push(this.net.presence(code, 'host'))
  }
  /** Pembuat ruang menentukan waktu mulai, dan hanya saat layarnya terlihat. */
  private launch(): void {
    if (this.side !== 'host' || this.room?.startAt != null || !this.room?.guest || (typeof document !== 'undefined' && document.hidden)) return
    void this.net.startRoom(this.code, this.net.now() + DUEL.countMs).catch(() => undefined)
  }
  /** Dipanggil beberapa kali per detik oleh App. */
  tick(): void {
    for (const t of [...this.trails]) this.follow(t)
    const r = this.room, now = this.net.now(), f = other(this.side)
    if (this.step === 'siap' && r) {
      if (r.left?.[f]) return this.fail('Lawan keluar sebelum duel dimulai.')
      if (r.startAt == null) {
        this.launch()
        // Lawan acak yang tidak menjawab dilewati; teman ditunggu karena mungkin sedang berpindah aplikasi.
        if (r.kind === 'acak' && now - this.readyAt > DUEL.noStartMs) { const me = this.me!; void this.net.leaveRoom(this.code, this.side).catch(() => undefined); void this.search(me) }
      } else if (now >= r.startAt) { this.to('main'); this.hooks.begin() }
    }
    if ((this.step === 'main' || this.step === 'usai') && r?.startAt != null) {
      const g = r.gone?.[f]
      if (g != null && now - g > DUEL.goneMs + 1000 && !settled(r, f, now)) void this.net.leaveRoom(this.code, f).catch(() => undefined)
      if (this.step === 'main' && now > r.startAt + DUEL.limitMs) this.hooks.timeUp()
      this.settle()
    }
  }
  ball(i: number, swing: number | null): void {
    const code = this.code
    if (!this.room || !code) return
    const send = (n: number): void => { void this.net.sendBall(code, this.side, i, swing ?? -1).catch(() => { if (n && this.code === code) setTimeout(() => send(n - 1), 1500) }) }
    send(4)
  }
  /** Pemain selesai memukul; tinggal menunggu lawan. */
  done(): void {
    if (this.step !== 'main') return
    const free = this.net.hold(), t: Trail = { code: this.code, side: this.side, me: this.me!, room: this.room, told: false, said: false, busy: false, tries: 0, nextAt: 0, stop: () => undefined }
    const off = this.net.watchRoom(t.code, (r) => { t.room = r })
    t.stop = () => { off(); free(); this.trails = this.trails.filter((x) => x !== t) }
    this.trails.push(t)
    this.to('usai'); this.settle()
  }
  /** Nyatakan hasilnya, lalu sahkan kemenangan begitu lawan mengakuinya atau waktunya habis. */
  private follow(t: Trail): void {
    const r = t.room, now = this.net.now()
    if (!r) return t.stop()
    if (t.busy) return
    const res = judgeDuel(r, t.side, now)
    if (!res) return
    if (!t.said) {
      t.said = true
      if (!t.told && this.code !== t.code) this.hooks.late(res, r, t.side)
      if (r.kind !== 'acak') return t.stop()
      this.write(t, this.net.say(t.code, t.side, sayOf(res, t.side)), (ok) => { if (!ok || res.verdict !== 'menang') t.stop() })
    } else if (r.say?.[t.side] === t.side && now >= t.nextAt && claimable(r, t.side, now)) {
      t.nextAt = now + RANK.retryMs; t.tries++
      this.write(t, this.net.claim(t.code, r.startAt!, t.me), (ok) => { if (ok) { t.stop(); this.hooks.ranked() } else if (t.tries >= RANK.tries) t.stop() })
    } else if (expired(r, now - 60000)) t.stop()
  }
  private write(t: Trail, p: Promise<boolean>, then: (ok: boolean) => void): void { t.busy = true; void p.catch(() => false).then((ok) => { t.busy = false; then(ok) }) }
  private settle(): void {
    if (this.step !== 'usai' || this.result || !this.room) return
    const r = judgeDuel(this.room, this.side, this.net.now())
    if (r) { this.result = r; for (const t of this.trails) if (t.code === this.code) t.told = true; this.hooks.decided(r); this.hooks.changed() }
  }
  /** Keluar dari langkah apa pun. true bila duel yang sedang berjalan ditinggalkan. */
  quit(): boolean {
    const { step, code, side, room } = this, free = this.net.hold()
    let gaveUp = false
    const jobs: Array<Promise<unknown>> = []
    if (code && (step === 'siap' || step === 'main' || step === 'usai') && room && !completed(room, side) && !expired(room, this.net.now())) { jobs.push(this.net.leaveRoom(code, side)); gaveUp = step === 'main' && swingsOf(room, side).length < DERBY.pitches }
    else if (code && step === 'menunggu') jobs.push(this.shut(code))
    else if (code && step === 'mencari') jobs.push(this.drop(code))
    this.reset()
    void Promise.allSettled(jobs).then(free)
    return gaveUp
  }
}
