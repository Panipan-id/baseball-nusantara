import type { AvatarLook } from './looks'
import type { Director } from './director'
/** Data yang dibaca kedua adegan. UI menulis, adegan hanya menggambar. */
export interface View {
  director: Director
  stadium: string
  avatar: AvatarLook
  reduceMotion: boolean
  /** Tampilkan karakter diam di arena ketika tidak ada pitch, misalnya di menu. */
  attract: boolean
  layout: { vw: number; vh: number; res: number }
}
