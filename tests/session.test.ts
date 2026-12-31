import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DuelSession, type DuelNet } from '../src/online/session'
import { claimable, type DuelPlayer, type DuelResult, type Room } from '../src/core/duel'
import type { QueueItem } from '../src/online/firebase'

/** Tiruan server kecil dengan aturan yang sama seperti database.rules.json. */
class Hub {
  t = 1_000_000; rooms: Record<string, Room> = {}; queue: QueueItem[] = []; subs: Array<[string, (r: Room | null) => void]> = []; qs = new Set<(q: QueueItem[]) => void>()
  board: Record<string, { w: number; last: number }> = {}
  emit(c: string): void { for (const [k, f] of [...this.subs]) if (k === c) f(this.rooms[c] ? structuredClone(this.rooms[c]!) : null) }
  q(): void { for (const f of [...this.qs]) f([...this.queue]) }
  net(): DuelNet {
    const w = async (c: string, ok: () => boolean, fn: () => void): Promise<boolean> => { await Promise.resolve(); if (!ok()) return false; fn(); this.emit(c); return true }
    const h = this
    return {
      now: () => h.t, hold: () => () => undefined,
      createRoom: (c, kind, host) => w(c, () => !h.rooms[c], () => { h.rooms[c] = { seed: 9, kind, host, createdAt: h.t } }),
      readRoom: async (c) => (h.rooms[c] ? structuredClone(h.rooms[c]!) : null),
      joinRoom: (c, p) => w(c, () => !!h.rooms[c] && !h.rooms[c]!.guest && h.rooms[c]!.host.uid !== p.uid, () => { h.rooms[c]!.guest = p }),
      closeRoom: (c) => w(c, () => !!h.rooms[c] && !h.rooms[c]!.guest, () => { delete h.rooms[c] }),
      watchRoom: (c, cb) => { const e: [string, typeof cb] = [c, cb]; h.subs.push(e); cb(h.rooms[c] ? structuredClone(h.rooms[c]!) : null); return () => { h.subs = h.subs.filter((x) => x !== e) } },
      startRoom: (c, at) => w(c, () => h.rooms[c]?.startAt == null, () => { h.rooms[c]!.startAt = at }),
      sendBall: (c, s, i, v) => w(c, () => true, () => { const b = (h.rooms[c]!.balls ??= {}); (b[s] ??= {})[i] = v }),
      leaveRoom: (c, s) => w(c, () => !!h.rooms[c], () => { (h.rooms[c]!.left ??= {})[s] = true }),
      offerNext: (c, n) => w(c, () => !!h.rooms[c] && !h.rooms[c]!.next, () => { h.rooms[c]!.next = n }),
      presence: () => () => undefined,
      enqueue: async (code, uid) => { h.queue.push({ code, uid, at: h.t++ }); h.q() },
      dequeue: async (c) => { h.queue = h.queue.filter((x) => x.code !== c); h.q() },
      say: (c, s, v) => w(c, () => h.rooms[c]?.say?.[s] == null, () => { (h.rooms[c]!.say ??= {})[s] = v }),
      claim: async (c, last, p) => { const r = h.rooms[c]!; if (!claimable(r, r.host.uid === p.uid ? 'host' : 'guest', h.t)) return false; if ((h.board[p.uid]?.last ?? 0) < last) h.board[p.uid] = { w: (h.board[p.uid]?.w ?? 0) + 1, last }; return true },
      watchQueue: (cb) => { h.qs.add(cb); cb([...h.queue]); return () => { h.qs.delete(cb) } },
    }
  }
}
const who = (uid: string): DuelPlayer => ({ uid, name: uid, hero: 'timnas', color: '#c8202c', hand: 'R', clubId: 'jkt' })
let hub: Hub
type Side = { s: DuelSession; begun: number; res: DuelResult[]; late: DuelResult[]; ranked: number }
const mk = (): Side => { const o = { begun: 0, res: [], late: [], ranked: 0 } as unknown as Side; o.s = new DuelSession(hub.net(), { changed: () => undefined, begin: () => { o.begun++ }, timeUp: () => o.s.done(), decided: (r) => { o.res.push(r) }, late: (r) => { o.late.push(r) }, ranked: () => { o.ranked++ } }); return o }
const settle = async (): Promise<void> => { for (let i = 0; i < 80; i++) await Promise.resolve() }
const go = async (...d: Array<{ s: DuelSession }>): Promise<void> => { hub.t += 6000; for (const x of d) x.s.tick(); await settle() }
beforeEach(() => { hub = new Hub() }); afterEach(() => { vi.restoreAllMocks() })

it('teman masuk dengan kode, bermain, dan keduanya sepakat', async () => {
  const a = mk(), b = mk(); await a.s.host(who('a')); await settle(); expect(a.s.step).toBe('menunggu'); await b.s.join(who('b'), a.s.code); await settle()
  expect([a.s.step, b.s.step]).toEqual(['siap', 'siap']); expect(a.s.foe!.name).toBe('b'); await go(a, b); expect([a.begun, b.begun]).toEqual([1, 1])
  for (let i = 0; i < 10; i++) { a.s.ball(i, 560); b.s.ball(i, null) } await settle(); expect(a.res).toEqual([]); a.s.done(); b.s.done(); hub.emit(a.s.code); await go(a, b)
  expect(a.res).toHaveLength(1); expect(b.res).toHaveLength(1); expect([a.res[0]!.verdict, b.res[0]!.verdict].sort()).toEqual(['kalah', 'menang'])
  // Tanding ulang: keduanya menekan tombol yang sama dan tetap bertemu di satu ruang.
  const c = a.s.code; a.s.quit(); b.s.quit(); await settle(); await Promise.all([a.s.host(who('a'), c), b.s.host(who('b'), c)]); await settle(); expect([a.s.step, b.s.step]).toEqual(['siap', 'siap']); expect(a.s.code).toBe(b.s.code)
})
it('kode salah, ruang sendiri, dan ruang penuh diberi alasan', async () => {
  const a = mk(), b = mk(), c = mk(); await a.s.join(who('a'), 'ZZZZZ'); expect(a.s.error).toContain('tidak ditemukan'); await a.s.host(who('a')); await b.s.join(who('a'), a.s.code); expect(b.s.error).toContain('ruang Anda sendiri')
  await b.s.join(who('b'), a.s.code); await settle(); await c.s.join(who('c'), a.s.code); expect(c.s.error).toContain('penuh'); expect(c.s.step).toBe('lobi')
})
it('pencari acak selalu berpasangan, juga saat datang bersamaan', async () => {
  for (const n of [2, 4, 6]) { hub = new Hub(); const all = Array.from({ length: n }, mk); await Promise.all(all.map((x, i) => x.s.search(who(`p${i}`)))); await settle(); expect(all.map((x) => x.s.step)).toEqual(Array(n).fill('siap')); const foes = all.map((x) => x.s.foe!.uid); expect(new Set(foes).size).toBe(n); expect(hub.queue).toEqual([]) }
})
it('membatalkan pencarian membersihkan ruang dan antrean', async () => { const a = mk(); await a.s.search(who('a')); await settle(); a.s.quit(); await settle(); expect(hub.rooms).toEqual({}); expect(hub.queue).toEqual([]); const b = mk(); await b.s.search(who('b')); await settle(); expect(b.s.step).toBe('mencari') })
it('keluar di tengah duel memenangkan lawan', async () => {
  const a = mk(), b = mk(); await a.s.host(who('a')); await b.s.join(who('b'), a.s.code); await settle(); await go(a, b); expect(b.s.quit()).toBe(true); await settle()
  for (let i = 0; i < 10; i++) a.s.ball(i, null); await settle(); a.s.done(); expect(a.res).toEqual([{ verdict: 'menang', reason: 'keluar' }])
})
it('lawan yang terputus lama dinyatakan keluar, dan waktu habis menutup duel', async () => {
  const a = mk(), b = mk(); await a.s.host(who('a')); await b.s.join(who('b'), a.s.code); await settle(); await go(a, b); const r = hub.rooms[a.s.code]!; r.gone = { guest: hub.t }; hub.emit(a.s.code); expect(a.s.foeGone).toBe(true); expect(r.left).toBeUndefined()
  for (let i = 0; i < 5; i++) await go(a); expect(r.left).toEqual({ guest: true }); hub.t += 200000; a.s.tick(); a.s.tick(); expect(a.res).toHaveLength(1)
})

describe('peringkat', () => {
  const pair = async (kind: 'acak' | 'kode'): Promise<[Side, Side]> => { const a = mk(), b = mk(); if (kind === 'acak') { await a.s.search(who('a')); await b.s.search(who('b')) } else { await a.s.host(who('a')); await settle(); await b.s.join(who('b'), a.s.code) } await settle(); await go(a, b); expect([a.s.step, b.s.step]).toEqual(['main', 'main']); return [a, b] }
  const bat = async (x: Side, swing: number | null): Promise<void> => { for (let i = 0; i < 10; i++) x.s.ball(i, swing); await settle(); x.s.done() }
  const tick = async (...d: Side[]): Promise<void> => { for (let i = 0; i < 4; i++) { hub.t += 500; for (const x of d) x.s.tick(); await settle() } }
  it('kemenangan acak yang diakui lawan tercatat sekali, dan hanya untuk pemenang', async () => { const [a, b] = await pair('acak'); await bat(a, 560); await bat(b, null); await tick(a, b); await tick(a, b); expect(hub.board).toMatchObject({ a: { w: 1 } }); expect(hub.board['b']).toBeUndefined(); expect([a.ranked, b.ranked]).toEqual([1, 0]); expect([a.res.length, b.res.length, a.late.length, b.late.length]).toEqual([1, 1, 0, 0]) })
  it('ruang kode tidak masuk peringkat', async () => { const [a, b] = await pair('kode'); await bat(a, 560); await bat(b, null); await tick(a, b); expect(hub.board).toEqual({}) })
  it('pemenang yang pulang lebih dulu tetap tercatat, tepat sekali', async () => { const [a, b] = await pair('acak'); await bat(a, 560); expect(a.s.quit()).toBe(false); await tick(a, b); expect(a.late).toEqual([]); await bat(b, null); await tick(a, b); expect(a.late).toHaveLength(1); expect(a.res).toEqual([]); expect(hub.board).toMatchObject({ a: { w: 1 } }) })
  it('keluar tepat setelah hasil tampil tidak menghitung dua kali', async () => { const [a, b] = await pair('acak'); await bat(a, 560); await bat(b, null); hub.emit(a.s.code); expect(a.res).toHaveLength(1); a.s.quit(); await tick(a, b); expect(a.late).toEqual([]); expect(hub.board).toMatchObject({ a: { w: 1 } }) })
  it('lawan yang diam ditunggu sampai batas waktu, lawan yang kabur tidak', async () => {
    const [a, b] = await pair('acak'); await bat(b, null); b.s.quit(); await bat(a, 560); await tick(a); expect(a.res).toHaveLength(1); expect(hub.board).toEqual({}); hub.t += 180000; await tick(a); expect(hub.board).toMatchObject({ a: { w: 1 } })
    hub = new Hub(); const [c, d] = await pair('acak'); expect(d.s.quit()).toBe(true); await settle(); await bat(c, null); await tick(c); expect(hub.board).toMatchObject({ a: { w: 1 } })
  })
})
