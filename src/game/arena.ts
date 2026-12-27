import Phaser from 'phaser'
import { BatterScene } from './scenes/BatterScene'
import { FieldScene } from './scenes/FieldScene'
import type { View } from './view'

/** Memasang Phaser pada wadah dan menjaga skala seragam. Kanvas logis 1280x720, melebar sampai 1600 di layar lebar. */
export class Arena {
  readonly game: Phaser.Game
  private onResize = (): void => this.fit()
  constructor(private readonly host: HTMLElement, private readonly view: View, onFrame: () => void) {
    this.measure()
    const { vw, vh, res } = view.layout
    this.game = new Phaser.Game({
      type: Phaser.CANVAS, parent: host, width: vw * res, height: vh * res, backgroundColor: '#1a1430', banner: false, audio: { noAudio: true },
      scale: { mode: Phaser.Scale.NONE }, input: { mouse: false, touch: false, keyboard: false, gamepad: false }, render: { antialias: true },
      scene: [new BatterScene(view), new FieldScene(view)],
    })
    // Jam permainan dimajukan sekali per frame sebelum adegan menggambar.
    this.game.events.on(Phaser.Core.Events.PRE_STEP, onFrame)
    this.game.events.once(Phaser.Core.Events.READY, () => { this.game.scene.start('field'); this.fit() })
    window.addEventListener('resize', this.onResize)
  }
  private measure(): { css: number; w: number; h: number } {
    const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight)
    const vw = Math.max(1280, Math.min(1600, Math.round((720 * w) / h))), css = Math.min(w / vw, h / 720)
    this.view.layout = { vw, vh: 720, res: Math.max(0.5, Math.min(2, css * Math.min(2, window.devicePixelRatio || 1))) }
    return { css, w: vw * css, h: 720 * css }
  }
  fit(): void {
    const m = this.measure(), { vw, vh, res } = this.view.layout, c = this.game.canvas
    if (!c) return
    this.game.scale.resize(Math.round(vw * res), Math.round(vh * res))
    Object.assign(c.style, { width: `${m.w}px`, height: `${m.h}px`, position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', margin: '0' })
    const root = document.documentElement.style
    root.setProperty('--u', `${m.css}px`); root.setProperty('--stage-w', `${m.w}px`); root.setProperty('--stage-h', `${m.h}px`)
  }
  destroy(): void { window.removeEventListener('resize', this.onResize); this.game.destroy(true) }
}
