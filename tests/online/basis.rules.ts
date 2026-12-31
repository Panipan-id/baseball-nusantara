import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { get, ref, remove, serverTimestamp, set, type Database } from 'firebase/database'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

let env: RulesTestEnvironment
const db = (uid?: string): Database => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).database() as unknown as Database
const seed = (path: string, v: unknown): Promise<void> => env.withSecurityRulesDisabled(async (c) => { await set(ref(c.database() as unknown as Database, path), v) })
const player = (uid: string): object => ({ uid, name: 'Rara', hero: 'timnas', color: '#c8202c', hand: 'R', clubId: 'jkt' })
const room = (o: object = {}): object => ({ seed: 1, kind: 'kode', createdAt: Date.now(), host: player('a'), ...o })
beforeAll(async () => { env = await initializeTestEnvironment({ projectId: 'demo-liga-senja', database: { host: '127.0.0.1', port: 9000, rules: readFileSync('database.rules.json', 'utf8') } }) })
beforeEach(() => env.clearDatabase())
afterAll(() => env.cleanup())

describe('simpanan', () => {
  const doc = (rev: number): object => ({ rev, at: serverTimestamp(), device: 'd', json: '{}' })
  it('hanya bisa dibaca dan ditulis pemiliknya', async () => {
    await assertSucceeds(set(ref(db('a'), 'users/a/save'), doc(1))); await assertSucceeds(get(ref(db('a'), 'users/a/save')))
    await assertFails(get(ref(db('b'), 'users/a/save'))); await assertFails(set(ref(db('b'), 'users/a/save'), doc(2))); await assertFails(get(ref(db(), 'users/a/save'))); await assertFails(get(ref(db('a'), 'users')))
  })
  it('menolak penulisan dari perangkat yang tertinggal', async () => {
    await assertFails(set(ref(db('a'), 'users/a/save'), doc(2))); await set(ref(db('a'), 'users/a/save'), doc(1)); await assertSucceeds(set(ref(db('a'), 'users/a/save'), doc(2)))
    await assertFails(set(ref(db('a'), 'users/a/save'), doc(2))); await assertFails(set(ref(db('a'), 'users/a/save/json'), 'x')); await assertSucceeds(remove(ref(db('a'), 'users/a/save')))
  })
})
describe('ruang duel', () => {
  it('dibuat atas nama sendiri dan tidak bisa ditimpa', async () => {
    const r = room({ createdAt: serverTimestamp() })
    await assertFails(set(ref(db(), 'rooms/ABCDE'), r)); await assertFails(set(ref(db('b'), 'rooms/ABCDE'), r)); await assertFails(set(ref(db('a'), 'rooms/ABCDE'), { ...r, guest: player('b') })); await assertFails(set(ref(db('a'), 'rooms/ab'), r))
    await assertSucceeds(set(ref(db('a'), 'rooms/ABCDE'), r)); await assertFails(set(ref(db('a'), 'rooms/ABCDE'), r)); await assertFails(get(ref(db('a'), 'rooms')))
    await seed('rooms/ABCDE', room({ createdAt: Date.now() - 3700000, guest: player('b') })); await assertSucceeds(set(ref(db('a'), 'rooms/ABCDE'), r))
  })
  it('menerima satu lawan saja', async () => {
    await seed('rooms/ABCDE', room())
    await assertFails(set(ref(db('a'), 'rooms/ABCDE/guest'), player('a'))); await assertFails(set(ref(db('b'), 'rooms/ABCDE/guest'), player('c'))); await assertFails(set(ref(db('b'), 'rooms/ABCDE/guest'), { ...player('b'), name: 'x'.repeat(15) }))
    await assertSucceeds(set(ref(db('b'), 'rooms/ABCDE/guest'), player('b'))); await assertFails(set(ref(db('c'), 'rooms/ABCDE/guest'), player('c')))
    await assertFails(remove(ref(db('a'), 'rooms/ABCDE'))); await assertFails(set(ref(db('b'), 'rooms/FGHJK/guest'), player('b')))
  })
  it('pembuatnya boleh menutup ruang kosong, ruang lama tidak menerima lawan', async () => {
    await seed('rooms/ABCDE', room()); await assertFails(remove(ref(db('b'), 'rooms/ABCDE'))); await assertSucceeds(remove(ref(db('a'), 'rooms/ABCDE')))
    await seed('rooms/ABCDE', room({ createdAt: Date.now() - 1000000 })); await assertFails(set(ref(db('b'), 'rooms/ABCDE/guest'), player('b')))
  })
  it('waktu mulai hanya dari pembuat, sekali, dan setelah ada lawan', async () => {
    await seed('rooms/ABCDE', room()); await assertFails(set(ref(db('a'), 'rooms/ABCDE/startAt'), Date.now() + 4000)); await seed('rooms/ABCDE/guest', player('b'))
    await assertFails(set(ref(db('b'), 'rooms/ABCDE/startAt'), Date.now() + 4000)); await assertFails(set(ref(db('a'), 'rooms/ABCDE/startAt'), Date.now() + 90000))
    await assertSucceeds(set(ref(db('a'), 'rooms/ABCDE/startAt'), Date.now() + 4000)); await assertFails(set(ref(db('a'), 'rooms/ABCDE/startAt'), Date.now() + 5000))
  })
  it('ayunan hanya milik sendiri, sekali per bola, selama duel berjalan', async () => {
    await seed('rooms/ABCDE', room({ guest: player('b') })); await assertFails(set(ref(db('a'), 'rooms/ABCDE/balls/host/0'), 500))
    await seed('rooms/ABCDE/startAt', Date.now() - 1000)
    await assertSucceeds(set(ref(db('a'), 'rooms/ABCDE/balls/host/0'), 512.25)); await assertFails(set(ref(db('a'), 'rooms/ABCDE/balls/host/0'), 560)); await assertFails(set(ref(db('a'), 'rooms/ABCDE/balls/guest/0'), -1)); await assertFails(set(ref(db('c'), 'rooms/ABCDE/balls/host/1'), 1))
    await assertSucceeds(set(ref(db('b'), 'rooms/ABCDE/balls/guest/0'), -1)); await assertFails(set(ref(db('b'), 'rooms/ABCDE/balls/guest/10'), 1)); await assertFails(set(ref(db('b'), 'rooms/ABCDE/balls/guest/1'), 'hr'))
    await seed('rooms/ABCDE/startAt', Date.now() - 200000); await assertFails(set(ref(db('a'), 'rooms/ABCDE/balls/host/1'), 500))
  })
  it('lawan hanya bisa dinyatakan keluar setelah terputus 25 detik', async () => {
    await seed('rooms/ABCDE', room({ guest: player('b'), startAt: Date.now() - 1000 }))
    await assertFails(set(ref(db('a'), 'rooms/ABCDE/left/guest'), true)); await assertFails(set(ref(db('a'), 'rooms/ABCDE/gone/guest'), serverTimestamp())); await assertSucceeds(set(ref(db('b'), 'rooms/ABCDE/gone/guest'), serverTimestamp())); await assertFails(set(ref(db('a'), 'rooms/ABCDE/left/guest'), true))
    await seed('rooms/ABCDE/gone/guest', Date.now() - 26000); await assertFails(set(ref(db('c'), 'rooms/ABCDE/left/guest'), true)); await assertSucceeds(set(ref(db('a'), 'rooms/ABCDE/left/guest'), true))
    await assertFails(set(ref(db('b'), 'rooms/ABCDE/balls/guest/0'), 500)); await assertFails(remove(ref(db('b'), 'rooms/ABCDE/left/guest'))); await assertSucceeds(set(ref(db('a'), 'rooms/ABCDE/left/host'), true))
  })
})
it('antrean hanya untuk ruang sendiri dan bisa dibaca pemain yang masuk', async () => {
  await seed('rooms/ABCDE', room({ kind: 'acak' })); const at = { uid: 'a', at: serverTimestamp() }
  await assertFails(set(ref(db('b'), 'queue/ABCDE'), { uid: 'b', at: serverTimestamp() })); await assertSucceeds(set(ref(db('a'), 'queue/ABCDE'), at)); await assertFails(get(ref(db(), 'queue'))); expect((await assertSucceeds(get(ref(db('b'), 'queue')))).size).toBe(1)
  await assertFails(remove(ref(db('b'), 'queue/ABCDE'))); await assertSucceeds(remove(ref(db('a'), 'queue/ABCDE')))
})

describe('peringkat', () => {
  const ten = { ...Array(10).fill(500) }, ago = (ms: number): number => Date.now() - ms
  const game = (o: object = {}): object => room({ kind: 'acak', guest: player('b'), startAt: ago(60000), balls: { host: ten, guest: ten }, say: { host: 'host', guest: 'host' }, ...o })
  const start = async (): Promise<number> => { let v = 0; await env.withSecurityRulesDisabled(async (c) => { v = (await get(ref(c.database() as unknown as Database, 'rooms/ABCDE/startAt'))).val() as number }); return v }
  const win = async (uid: string, w = 1, o: object = {}): Promise<void> => set(ref(db(uid), `board/${uid}`), { name: 'Rara', hero: 'timnas', clubId: 'jkt', w, last: await start(), room: 'ABCDE', at: serverTimestamp(), ...o })
  it('hanya pemenang yang diakui lawan, dan hanya satu angka per duel', async () => {
    await seed('rooms/ABCDE', game()); await assertFails(win('b')); await assertFails(win('c')); await assertFails(win('a', 2)); await assertFails(win('a', 1, { last: Date.now() })); await assertFails(win('a', 1, { name: 'x'.repeat(15) }))
    await assertFails(set(ref(db('b'), 'board/a'), { w: 1 })); await assertSucceeds(win('a')); await assertFails(win('a', 2)); await seed('board/a/at', ago(60000)); await assertFails(win('a', 2)); await assertFails(set(ref(db('a'), 'board/a/w'), 99))
    await assertFails(get(ref(db(), 'board'))); await assertSucceeds(get(ref(db('c'), 'board')))
    // Duel berikutnya boleh, tetapi tidak dalam 30 detik.
    await seed('rooms/ABCDE', game({ startAt: ago(50000) })); await assertSucceeds(win('a', 2)); await seed('rooms/ABCDE', game({ startAt: ago(45000) })); await assertFails(win('a', 3)); await assertSucceeds(remove(ref(db('a'), 'board/a')))
  })
  it('ruang kode, hasil yang diperselisihkan, dan pemain yang belum selesai ditolak', async () => {
    await seed('rooms/ABCDE', game({ kind: 'kode' })); await assertFails(win('a')); await seed('rooms/ABCDE', game({ say: { host: 'host', guest: 'guest' }, startAt: ago(200000) })); await assertFails(win('a')); await assertFails(win('b'))
    await seed('rooms/ABCDE', game({ balls: { host: { 0: 500 }, guest: ten } })); await assertFails(win('a')); await seed('rooms/ABCDE', game({ say: { guest: 'host' } })); await assertFails(win('a'))
  })
  it('lawan yang diam menunggu batas waktu, lawan yang kabur langsung sah', async () => {
    await seed('rooms/ABCDE', game({ say: { host: 'host' } })); await assertFails(win('a')); await seed('rooms/ABCDE', game({ say: { host: 'host' }, left: { guest: true } })); await assertFails(win('a')); await seed('rooms/ABCDE', game({ say: { host: 'host' }, startAt: ago(184000) })); await assertSucceeds(win('a')); await seed('board', null)
    await seed('rooms/ABCDE', game({ say: { host: 'host' }, balls: { host: ten }, left: { guest: true } })); await assertSucceeds(win('a')); await seed('rooms/ABCDE', game({ say: { guest: 'guest' }, balls: { guest: ten }, left: { host: true } })); await assertSucceeds(win('b'))
  })
  it('pernyataan hasil hanya milik sendiri dan sekali', async () => {
    await seed('rooms/ABCDE', game({ say: null })); const at = (u: string, s: string, v: string): Promise<void> => set(ref(db(u), `rooms/ABCDE/say/${s}`), v)
    await assertFails(at('a', 'guest', 'host')); await assertFails(at('c', 'host', 'host')); await assertFails(at('a', 'host', 'x')); await assertSucceeds(at('a', 'host', 'guest')); await assertFails(at('a', 'host', 'host')); await assertSucceeds(at('b', 'guest', 'seri'))
  })
})
