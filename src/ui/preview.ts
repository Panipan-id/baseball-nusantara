import { drawBatter } from '../game/art/rig'
import { avatarLook, type AvatarLook } from '../game/looks'
import { img } from '../game/assets'
import type { Hand } from '../core/types'
/** Pratinjau memakai rig yang sama persis dengan arena, sesekali mengayun. */
export function runPreview(c: HTMLCanvasElement, get: () => { look: AvatarLook; hand: Hand }, still: () => boolean): void {
  const x = c.getContext('2d')!, t0 = performance.now()
  const step = (): void => {
    if (!c.isConnected) return
    const { look, hand } = get(), t = performance.now() - t0, cyc = t % 3600, m = hand === 'L' ? -1 : 1
    x.clearRect(0, 0, c.width, c.height); x.save(); x.translate(hand === 'L' ? 330 : 190, 580); x.scale(1.22 * m, 1.22)
    drawBatter(x, avatarLook(look), { swing: still() || cyc < 2000 ? null : cyc - 2000, load: still() ? 0 : Math.max(0, Math.min(1, (cyc - 1300) / 500)), stride: 0, target: [230, -180], idle: still() ? 0 : t }, img(`heroes/${look.bat}`), m < 0)
    x.restore(); requestAnimationFrame(step)
  }
  step()
}
