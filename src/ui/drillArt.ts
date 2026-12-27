import { drawMini, dust, type MiniAct } from '../game/art/mini'
import type { Look } from '../game/art/rig'

type Ctx = CanvasRenderingContext2D
const W = 440, H = 130, INK = '#1d1526'
const box = (c: Ctx, x: number, y: number, w: number, h: number, fill: string, line = 0): void => { c.fillStyle = fill; c.fillRect(x, y, w, h); if (line) { c.strokeStyle = INK; c.lineWidth = line; c.strokeRect(x, y, w, h) } }
function sky(c: Ctx, a: string, b: string): void { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, H) }
/** Garis kecepatan bergeser ke kiri mengikuti waktu. */
function rush(c: Ctx, t: number): void { c.fillStyle = 'rgba(255,255,255,.28)'; for (let i = 0; i < 13; i++) { const w = 60 + (i * 47) % 120; c.fillRect(W - ((t * 0.22 + i * 97) % (W + 200)), 8 + i * 9.4, w, i % 3 ? 2 : 4) } }
function label(c: Ctx, big: string, unit: string): void {
  c.save(); c.translate(22, 92); c.rotate(-0.07); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 11; c.fillStyle = '#ffd23f'
  c.font = '400 66px "Lilita One"'; c.strokeText(big, 0, 0); c.fillText(big, 0, 0); const w = c.measureText(big).width; c.font = '400 34px "Lilita One"'; c.strokeText(unit, w + 8, 0); c.fillText(unit, w + 8, 0); c.restore()
}
function track(c: Ctx, y: number): void { box(c, 0, y, W, H - y, '#c4532f'); c.fillStyle = '#ffe9d8'; c.fillRect(0, y, W, 3); c.fillRect(0, y + 17, W, 2) }
/** Gambar sesi lari memakai avatar pemain sendiri. `t` dalam milidetik, 0 untuk gambar diam. */
export function drawDrill(c: Ctx, id: string, look: Look, t: number): void {
  const man = (x: number, y: number, h: number, act: MiniAct = 'lari', dx = 1): void => drawMini(c, look, { x, y, h, act, phase: t / 85 + 0.6, dx, away: false, glove: false, helmet: true })
  c.clearRect(0, 0, W, H)
  if (id === 'lari30' || id === 'lari100' || id === 'lari1k') {
    sky(c, '#1c4f94', '#4fb0e6'); rush(c, t); if (id === 'lari30') { box(c, 0, 104, W, 26, '#c98d4c'); box(c, 0, 104, W, 4, '#fff'); for (let i = 0; i < 4; i++) dust(c, 292, 120, 14 + (i % 2) * 6, ((t / 480 + i / 4) % 1) * 0.9 + 0.05, 1) } else track(c, 104)
    label(c, { lari30: '30', lari100: '100', lari1k: '1' }[id], id === 'lari1k' ? 'KM' : 'M')
    const [x, y, h] = ({ lari30: [336, 122, 116], lari100: [336, 121, 112], lari1k: [342, 118, 104] } as const)[id]; man(x, y, h)
  } else if (id === 'luncur') {
    sky(c, '#2a6fae', '#8fd0ee'); rush(c, t); box(c, 0, 96, W, 34, '#c98d4c'); box(c, 0, 96, W, 3, '#8d5a2a')
    for (let i = 0; i < 6; i++) dust(c, 196, 116, 26 + (i % 3) * 7, ((t / 520 + i / 6) % 1) * 0.9 + 0.05, 1)
    c.strokeStyle = INK; c.lineWidth = 4; c.lineJoin = 'round'
    man(236, 114, 112, 'luncur'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(330, 112); c.lineTo(368, 102); c.lineTo(406, 112); c.lineTo(368, 122); c.closePath(); c.fill(); c.stroke()
  } else if (id === 'treadmill') {
    sky(c, '#6f8ea6', '#a9c0cf'); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; for (let x = 30; x < W; x += 82) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 100); c.stroke() }
    box(c, 0, 100, W, 30, '#3f9a3a'); box(c, 292, 20, 112, 58, '#fff3d6', 4); c.font = '400 23px "Lilita One"'; c.fillStyle = '#b01c28'; c.textAlign = 'center'; c.fillText('PELATNAS', 348, 57); c.textAlign = 'left'
    man(150, 103, 98); box(c, 78, 101, 150, 14, '#33293f', 4); c.fillStyle = '#ffd23f'; for (let i = 0; i < 5; i++) c.fillRect(84 + ((i * 30 + 3000 - (t * 0.12) % 150) % 138), 106, 12, 4)
    c.lineCap = 'round'; for (const [w, s] of [[11, INK], [5, '#c8202c']] as const) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.moveTo(222, 100); c.lineTo(212, 48); c.lineTo(190, 48); c.stroke() } box(c, 196, 30, 32, 18, '#1f5f9c', 4)
  } else {
    sky(c, '#f28a4a', '#ffd98a'); c.fillStyle = '#fff1b8'; c.beginPath(); c.arc(96, 76, 28, 0, 7); c.fill(); c.fillStyle = '#7a4a6e'; c.beginPath(); c.moveTo(0, 92); c.lineTo(70, 56); c.lineTo(130, 84); c.lineTo(230, 40); c.lineTo(330, 82); c.lineTo(390, 62); c.lineTo(W, 88); c.lineTo(W, 100); c.lineTo(0, 100); c.fill()
    box(c, 0, 90, W, 40, '#5b5566'); c.fillStyle = '#ffe9a8'; for (let i = 0; i < 6; i++) c.fillRect(((i * 88 + 5000 - (t * 0.09) % 528) % 528) - 60, 119, 42, 4)
    for (let i = 0; i < 6; i++) box(c, ((i * 92 + 5000 - (t * 0.09) % 552) % 552) - 60, 70, 10, 28, '#fff', 3); box(c, -4, 66, W + 8, 8, '#d8323a', 3)
    man(290, 117, 100)
  }
}
/** Semua kanvas bergerak bersama dan berhenti sendiri saat jendela ditutup. */
export function runDrillArt(root: ParentNode, look: Look, still: () => boolean): void {
  const list = [...root.querySelectorAll<HTMLCanvasElement>('canvas[data-drill]')], t0 = performance.now()
  const step = (): void => { if (!list[0]?.isConnected) return; for (const c of list) drawDrill(c.getContext('2d')!, c.dataset.drill!, look, still() ? 0 : performance.now() - t0); requestAnimationFrame(step) }
  step()
}
