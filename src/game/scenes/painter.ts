import Phaser from 'phaser'
import type { Ctx } from '../art/draw'

/** Objek Phaser yang menggambar vektor langsung ke kanvas lewat transform kamera. Dipakai dengan renderer CANVAS. */
export class Painter extends Phaser.GameObjects.GameObject {
  // Nama ini dibaca langsung oleh pengurut kedalaman Phaser.
  _depth = 0
  constructor(scene: Phaser.Scene, depth: number, private readonly paint: (ctx: Ctx) => void) { super(scene, 'Painter'); this._depth = depth; scene.sys.displayList.add(this) }
  get depth(): number { return this._depth }
  set depth(v: number) { this._depth = v; this.scene.sys.displayList.queueDepthSort() }
  renderCanvas(renderer: Phaser.Renderer.Canvas.CanvasRenderer, _src: this, camera: Phaser.Cameras.Scene2D.Camera): void {
    const ctx = renderer.currentContext, m = (camera as unknown as { matrix: { matrix: Float32Array } }).matrix.matrix
    ctx.save()
    ctx.setTransform(m[0]!, m[1]!, m[2]!, m[3]!, m[4]!, m[5]!)
    ctx.translate(-camera.scrollX, -camera.scrollY)
    ctx.globalAlpha = camera.alpha; ctx.globalCompositeOperation = 'source-over'
    this.paint(ctx)
    ctx.restore()
  }
}
