import type { Account } from '../online/firebase'
import type { SyncStatus } from '../online/sync'
import { LEVEL_NAME } from '../data/balance'
import { clubById } from '../data/clubs'
import { levelOf } from '../career/account'
import { lifeXp } from '../career/career'
import type { SaveData } from '../storage/save'
import { esc } from './dom'
import { num } from './home'

export interface AccountView { user: Account | null; ready: boolean; status: SyncStatus; savedAt: number; busy: boolean }

const G = '<svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>'
export const signInButton = (v: AccountView): string => `<button class="btn google" data-act="sign-in" ${v.ready && !v.busy ? '' : 'disabled'}>${G}<span>${v.busy ? 'Membuka Google…' : 'Masuk dengan Google'}</span></button>`

const clockText = (t: number): string => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
export function statusText(v: AccountView): string {
  switch (v.status) {
    case 'tersimpan': return `Tersimpan di akun pukul ${clockText(v.savedAt)}`
    case 'menunggu': return 'Ada perubahan, segera disimpan'
    case 'menyimpan': return 'Menyimpan ke akun…'
    case 'memeriksa': return 'Memeriksa simpanan akun…'
    case 'luring': return 'Belum tersambung. Progres aman di perangkat ini dan dikirim nanti'
    case 'beda': return 'Pilih dulu progres yang dipakai'
    case 'versi': return 'Akun ini memakai versi game yang lebih baru. Muat ulang halaman'
    default: return ''
  }
}
/** Bagian Akun di Pengaturan. */
export function accountRow(v: AccountView): string {
  if (!v.user) return `<section class="acct"><h3>Akun</h3><div class="acct-card"><p><b>Progres Anda baru ada di perangkat ini.</b>Masuk agar tetap aman dan bisa dilanjutkan di perangkat lain.</p>${signInButton(v)}</div></section>`
  return `<section class="acct"><h3>Akun</h3><div class="acct-card in"><p><b>${esc(v.user.email || v.user.name)}</b><span role="status" data-sync class="s-${v.status}">${statusText(v)}</span></p><div class="row">${v.status === 'beda' ? '<button class="btn gold" data-act="sync-ask">Pilih progres</button>' : '<button class="btn" data-act="sync-now">Simpan sekarang</button>'}<button class="btn ghost" data-act="sign-out">Keluar</button><button class="btn ghost" data-act="erase-ask">Hapus akun</button></div></div></section>`
}

function summary(s: SaveData): string {
  const c = s.career
  if (!c) return '<li>Belum ada karier</li>'
  return `<li><b>Level ${levelOf(lifeXp(c)).level}</b></li><li>${esc(c.profile.name)}, ${clubById(c.profile.clubId).name}</li><li>${LEVEL_NAME[c.level]}, musim ${c.season}</li><li>${num(c.coins)} koin</li><li>Rekor derbi ${s.derby.best} HR</li>`
}
/** Dua simpanan berbeda: pemain melihat isinya sebelum memilih, dan pilihan lain akan hilang. */
export function chooseSave(local: SaveData, cloud: SaveData | null, at: number): string {
  const card = (v: string, title: string, sub: string, body: string): string => `<button class="save-card" data-act="sync-pick" data-v="${v}"><b>${title}</b><small>${sub}</small><ul>${body}</ul><span class="btn gold">Pakai ini</span></button>`
  return `<h2>${cloud ? 'Pilih progres yang dipakai' : 'Akun ini masih kosong'}</h2><p>${cloud ? 'Progres di perangkat ini berbeda dengan yang ada di akun. Yang tidak dipilih akan diganti.' : 'Perangkat ini menyimpan progres dari akun lain. Bawa ke akun ini, atau mulai dari awal?'}</p>
  <div class="save-pick">${card('perangkat', 'Perangkat ini', cloud ? 'Progres yang terbuka sekarang' : 'Salin ke akun ini', summary(local))}${cloud ? card('akun', 'Akun Google', `Disimpan ${new Date(at).toLocaleString('id-ID', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}`, summary(cloud)) : card('akun', 'Mulai baru', 'Progres di perangkat ini diganti', '<li>Level 1</li><li>Karier dari awal</li>')}</div><div class="row"><button class="btn ghost" data-act="sign-out">Batal dan keluar</button></div>`
}
export const eraseModal = (): string => '<h2>Hapus akun?</h2><p>Simpanan di akun, baris peringkat, dan akun game ini dihapus permanen. Progres di perangkat ini tetap ada.</p><p class="note">Google akan meminta Anda masuk sekali lagi.</p><div class="stack"><button class="btn" data-act="erase">Hapus akun</button><button class="btn gold" data-act="dismiss">Batal</button></div>'
