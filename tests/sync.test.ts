import { beforeEach, describe, expect, it } from 'vitest'
import { CloudSync, planSync, type CloudDoc, type Remote } from '../src/online/sync'
import { freshSave, type SaveData, type Store } from '../src/storage/save'

class Server implements Remote {
  doc: Record<string, CloudDoc> = {}; down = false; loseReply = false
  async get(u: string): Promise<CloudDoc | null> { if (this.down) throw new Error('luring'); return this.doc[u] ? { ...this.doc[u]! } : null }
  async put(u: string, d: Omit<CloudDoc, 'at'>): Promise<boolean> { if (this.down) throw new Error('luring'); if (d.rev !== (this.doc[u]?.rev ?? 0) + 1) return false; this.doc[u] = { ...d, at: 1 }; if (this.loseReply) { this.loseReply = false; throw new Error('balasan hilang') } return true }
}
const store = (): Store => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v) } } }
class Device {
  save: SaveData = freshSave(); asked: Array<SaveData | null> = []; playing = false; s: CloudSync
  constructor(srv: Remote, st = store()) { this.s = new CloudSync(st, srv, { read: () => this.save, apply: (d) => { this.save = d }, canApply: () => !this.playing, ask: (c) => { this.asked.push(c) }, changed: () => undefined }) }
  play(n: number): void { this.save = { ...this.save, derby: { best: n, far: 0, plays: n } }; this.s.touch() }
  async login(u: string): Promise<void> { this.s.link(u); await settle() }
  async send(): Promise<void> { this.s.flush(); await settle() }
}
const settle = async (): Promise<void> => { for (let i = 0; i < 30; i++) await Promise.resolve() }
const best = (d: CloudDoc | undefined): number => (JSON.parse(d!.json) as SaveData).derby.best
let srv: Server
beforeEach(() => { srv = new Server() })

it('rencana sinkronisasi', () => {
  expect(planSync(null, 'a', null, true)).toBe('kirim'); expect(planSync(null, 'a', 3, false)).toBe('ambil'); expect(planSync(null, 'a', 3, true)).toBe('tanya'); expect(planSync({ uid: 'b', rev: 1, dirty: false }, 'a', null, true)).toBe('tanya')
  const m = { uid: 'a', rev: 3, dirty: false }; expect(planSync(m, 'a', 3, true)).toBe('sama'); expect(planSync(m, 'a', 4, true)).toBe('ambil'); expect(planSync({ ...m, dirty: true }, 'a', 3, true)).toBe('kirim'); expect(planSync({ ...m, dirty: true }, 'a', 4, true)).toBe('tanya')
})
describe('simpanan awan', () => {
  it('pindah perangkat: perangkat baru menerima progres dan pengaturannya tetap', async () => {
    const a = new Device(srv); a.play(4); await a.login('u'); expect(best(srv.doc.u)).toBe(4)
    const b = new Device(srv); b.save = { ...b.save, settings: { ...b.save.settings, leftButton: true } }; await b.login('u'); expect(b.save.derby.best).toBe(4); expect(b.save.settings.leftButton).toBe(true); expect(b.asked).toEqual([])
    b.play(6); await b.send(); expect(best(srv.doc.u)).toBe(6)
    a.s.check(); await settle(); expect(a.save.derby.best).toBe(6)
  })
  it('dua perangkat berubah bersamaan: pemain ditanya dan tidak ada yang tertimpa diam-diam', async () => {
    const a = new Device(srv), b = new Device(srv); a.play(1); await a.login('u'); await b.login('u')
    a.play(3); await a.send(); b.play(5); await b.send(); expect(best(srv.doc.u)).toBe(3); expect(b.s.status).toBe('beda'); expect(b.asked[0]!.derby.best).toBe(3); expect(b.save.derby.best).toBe(5)
    await b.s.choose('perangkat', freshSave); expect(best(srv.doc.u)).toBe(5); expect(b.s.status).toBe('tersimpan')
  })
  it('memilih simpanan akun mengganti progres perangkat', async () => { const a = new Device(srv); a.play(7); await a.login('u'); const b = new Device(srv); b.play(2); await b.login('u'); expect(b.s.status).toBe('beda'); await b.s.choose('akun', freshSave); expect(b.save.derby.best).toBe(7); expect(srv.doc.u!.rev).toBe(1) })
  it('luring: progres menunggu lalu terkirim', async () => { const a = new Device(srv); await a.login('u'); srv.down = true; a.play(9); await a.send(); expect(a.s.status).toBe('luring'); srv.down = false; await a.send(); expect(best(srv.doc.u)).toBe(9); a.s.link(null) })
  it('balasan yang hilang tidak dianggap bentrok', async () => { const a = new Device(srv); await a.login('u'); a.play(3); srv.loseReply = true; await a.send(); expect(a.s.status).toBe('luring'); a.play(4); await a.send(); expect(a.asked).toEqual([]); expect(best(srv.doc.u)).toBe(4) })
  it('akun lain di perangkat yang sama tidak menerima progres tanpa ditanya', async () => { const st = store(), a = new Device(srv, st); a.play(8); await a.login('u'); a.s.link(null); await a.login('v'); expect(srv.doc.v).toBeUndefined(); expect(a.asked).toEqual([null]); await a.s.choose('akun', freshSave); expect(a.save.derby.best).toBe(0); expect(best(srv.doc.v)).toBe(0); expect(best(srv.doc.u)).toBe(8) })
  it('tidak mengganti simpanan di tengah laga', async () => { const a = new Device(srv); a.play(2); await a.login('u'); const b = new Device(srv); b.playing = true; await b.login('u'); expect(b.save.derby.best).toBe(0); expect(b.s.waiting).toBe(true); b.playing = false; b.s.check(); await settle(); expect(b.save.derby.best).toBe(2) })
  it('simpanan dari versi yang lebih baru tidak ditimpa', async () => { srv.doc.u = { rev: 4, at: 1, device: 'x', json: '{"v":99,"profile":{}}' }; const a = new Device(srv); a.play(1); await a.login('u'); expect(a.s.status).toBe('versi'); a.play(2); await a.send(); expect(srv.doc.u.rev).toBe(4) })
})
