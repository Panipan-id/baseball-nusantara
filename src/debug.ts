// Panel debug, hanya dimuat pada build development. Buka dengan tombol ` atau ?debug.
import type { App } from './app'
import { PITCH } from './data/balance'
import { createMatch, type MatchState } from './core/match'
import type { PitchType } from './core/types'

export function mountDebug(app: App): void {
  ;(window as unknown as { __liga: App }).__liga = app
  const p = document.createElement('details')
  p.id = 'debug'; p.hidden = !location.search.includes('debug'); p.open = true
  p.innerHTML = `<summary>Debug</summary><label>Seed <input id="d-seed" type="number" value="245"></label><label>Pitch <select id="d-type">${Object.keys(PITCH.flight).map((t) => `<option>${t}</option>`).join('')}</select></label>
  <label>x <input id="d-x" type="number" step="0.05" value="0"></label><label>y <input id="d-y" type="number" step="0.05" value="0"></label><label>Durasi ms <input id="d-ms" type="number" value="640"></label>
  <label>Situasi <select id="d-sit"><option value="kosong">Awal laga</option><option value="penuh">Base penuh, 2 out</option><option value="walkoff">Bawah 10, seri, dua pelari</option></select></label>
  <button id="d-go">Lempar</button><button id="d-scene">Adegan dengan seed</button><output id="d-out"></output>`
  document.body.append(p)
  const v = (id: string): string => p.querySelector<HTMLInputElement>(id)!.value
  p.querySelector('#d-go')!.addEventListener('click', () => {
    const a = app as unknown as { drillState: (s: number) => MatchState; enterGame: (m: string, s: MatchState) => void; pitch: (f: boolean) => void }
    const base = a.drillState(Number(v('#d-seed'))), s = createMatch({ id: `debug-${Date.now()}`, seed: base.seed, level: 'nasional', stadium: 'pelabuhan', away: base.teams[0], home: base.teams[1], userSide: 1, avatarId: 'avatar' })
    s.side = 1; s.line = [[0], [0]]
    const l = s.teams[1].lineup
    if (v('#d-sit') === 'penuh') { s.bases = [l[8]!.id, l[7]!.id, l[6]!.id]; s.outs = 2 }
    if (v('#d-sit') === 'walkoff') { s.inning = 10; s.line = [Array(10).fill(0), Array(10).fill(0)]; s.bases = [l[8]!.id, l[7]!.id, null] }
    s.script = { 0: { type: v('#d-type') as PitchType, x: Number(v('#d-x')), y: Number(v('#d-y')), flightMs: Number(v('#d-ms')), windupMs: 800, bend: 1, seed: base.seed } }
    a.enterGame('adegan', s); a.pitch(true); (document.activeElement as HTMLElement | null)?.blur()
  })
  p.querySelector('#d-scene')!.addEventListener('click', () => { app.startScenario(Number(v('#d-seed'))); (document.activeElement as HTMLElement | null)?.blur() })
  window.addEventListener('keydown', (e) => { if (e.code === 'Backquote') p.hidden = !p.hidden })
  const out = p.querySelector('#d-out')!
  setInterval(() => { if (!p.hidden) { const d = app.director, o = d.outcome; out.textContent = `${d.phase} Δ ${o?.verdict.delta?.toFixed(1) ?? '–'} ${o?.verdict.grade ?? ''} ${o?.play ? `${o.play.kind} ${o.play.launch.speed.toFixed(1)} m/s ${o.play.launch.angle.toFixed(0)}°` : ''}` } }, 120)
}
