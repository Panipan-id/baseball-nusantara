import type { HeroId } from '../../data/players'
import { img } from '../assets'
import { disc, type Ctx } from './draw'

/** Bingkai kepala di kanvas acuan (lihat FRAME di scripts/build-assets.mjs): sumbu x=300, dagu y=632, dari 600x660. */
const W = 600, H = 660, CX = 300, CHIN = 632
/** Kepala tampak belakang lengkap dengan helmnya. Mengembalikan false bila gambarnya belum siap. */
export function backHead(ctx: Ctx, helm: HeroId, skin: string): boolean {
  const im = img(`heroes/back-${helm}`)
  if (!im) return false
  const q = 0.3
  disc(ctx, 0, 62, 17, 16, skin)
  ctx.drawImage(im, -CX * q, 66 - (CHIN - 10) * q, W * q, H * q); return true
}
/** Wajah karakter dengan helm pilihannya, dagu di (0,0). */
export function frontHead(ctx: Ctx, hero: HeroId, helm: HeroId, q: number): boolean {
  const face = img(`heroes/face-${hero}`), hat = img(`heroes/topi-${helm}`)
  if (!face || !hat) return false
  for (const im of [face, hat]) ctx.drawImage(im, -CX * q, -CHIN * q, W * q, H * q)
  return true
}
