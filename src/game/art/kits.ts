import { CLOTHS, img } from '../assets'
import { tone, type P, type Paint } from './draw'
import type { HeroId } from '../../data/players'
import type { Look } from './rig'

type At = (o: P) => Paint
/** Kostum satu karakter dilihat dari belakang. Warna diambil dari sprite, kain dari ubin `heroes/kain-*`. */
export interface Kit {
  top: At; arms: At; pants: At; skirt: At | null; hem: string
  /** Panel bawah jersey, garis samping, dan garis celana; null bila tidak ada pada kostumnya. */
  low: string | null; panel: string | null; stripe: string | null
  trim: string; arm: string; cuff: string; glove: string; knuckle: string; belt: string; loops: string | null; pad: string | null
  sock: string; shoe: string; sole: string | null; lace: string | null; number: string | null
  /** Panjang lengan baju: 0 tanpa lengan, <1 pendek, >1 panjang. `crop` = panjang celana di bawah lutut. */
  sleeve: number; crop: number
}
const solid = (c: string): At => () => c
const made = new Map<string, CanvasPattern>()
let brush: CanvasRenderingContext2D | null = null
/** Kain ditambatkan ke badan supaya motifnya tidak bergeser ketika pemukul bergerak. */
const cloth = (id: (typeof CLOTHS)[number], fallback: string): At => (o) => {
  let p = made.get(id)
  if (!p) {
    const im = img(`heroes/kain-${id}`)
    if (!im) return fallback
    brush ??= document.createElement('canvas').getContext('2d')!
    p = brush.createPattern(im, 'repeat')!; made.set(id, p)
  }
  p.setTransform(new DOMMatrix([0.42, 0, 0, 0.42, o[0], o[1]])); return p
}

/** Warna sarung tangan: punggung, buku jari, manset. */
const GLOVE: Record<HeroId, [string, string, string]> = {
  timnas: ['#cf232a', '#f3efe8', '#a81c22'], garuda: ['#cf232a', '#f0b63c', '#d9992a'], maung: ['#3a302e', '#ef8a1e', '#ef8a1e'], batik: ['#7a4720', '#c98f4c', '#4a2812'], barong: ['#c8302c', '#f3eee6', '#c8302c'], komodo: ['#666b3c', '#8c9158', '#565b33'],
  betawi: ['#2f63b8', '#f3eee6', '#2f63b8'], gatotkaca: ['#d99420', '#332b2e', '#332b2e'], pocong: ['#cfc5b0', '#f3eee2', '#cfc5b0'], dayak: ['#c8302c', '#5a3420', '#c8302c'], papua: ['#6e3f22', '#a06a42', '#33201a'], silat: ['#c8302c', '#2b272e', '#c8302c'],
}
/** Warna sepatu: badan, sol, tali. */
const SHOE: Record<HeroId, [string, string, string]> = {
  timnas: ['#d8232a', '#f3efe8', '#ffffff'], garuda: ['#cf232a', '#e6b84a', '#ffd25e'], maung: ['#c4581a', '#f3efe8', '#ffffff'], batik: ['#8a5426', '#e8c48a', '#e8c48a'], barong: ['#2b2528', '#c8302c', '#c8302c'], komodo: ['#7f8450', '#cfcf96', '#cfcf96'],
  betawi: ['#2f63b8', '#f0506a', '#f0506a'], gatotkaca: ['#2a2427', '#eeb233', '#eeb233'], pocong: ['#ece5d6', '#cfc5b0', '#cfc5b0'], dayak: ['#2b2222', '#c8302c', '#c8302c'], papua: ['#6e3f22', '#ecd9ae', '#ecd9ae'], silat: ['#2b272e', '#eeb233', '#eeb233'],
}
/** Kostum badan ditambah sarung tangan dan sepatu yang sedang dipakai. */
export function kitOf(look: Look): Kit {
  const k = bodyKit(look)
  if (!look.hero) return k
  const g = GLOVE[look.gloves ?? look.hero], s = SHOE[look.shoes ?? look.hero]
  return { ...k, glove: g[0], knuckle: g[1], cuff: g[2], shoe: s[0], sole: s[1], lace: s[2] }
}
function bodyKit(look: Look): Kit {
  const m = look.primary, skin = look.skin
  const base: Kit = { top: solid(m), arms: solid(m), pants: solid('#f6f4f0'), skirt: null, hem: m, low: null, panel: look.secondary, stripe: m, trim: look.secondary, arm: skin, cuff: tone(m, -0.2), glove: m, knuckle: '#f6f1ea', belt: '#2b2632', loops: null, pad: null, sock: m, shoe: tone(m, -0.08), sole: '#f6f1ea', lace: '#ffffff', number: look.secondary, sleeve: 0.82, crop: 0.42 }
  const team: Kit = { ...base, low: '#f6f4f0', panel: null, stripe: null, belt: tone(m, -0.25), loops: '#f6f4f0', sock: '#f1eeea' }
  const plain = { panel: null, stripe: null, lace: null }
  switch (look.hero) {
    case null: return base
    case 'timnas': return team
    case 'garuda': return { ...team, trim: '#eeb233', sock: m }
    case 'maung': { const c = cloth('maung', '#e0862a'); return { ...base, ...plain, top: c, arms: c, pants: c, trim: '#ef8a1e', arm: '#ef9a55', cuff: '#c8742a', glove: '#4a3a34', knuckle: '#b5733a', belt: '#4a2d1c', sock: '#2b2324', shoe: '#b8642a', lace: '#f3e6d2', number: '#fff4e2', crop: 0.7 } }
    case 'batik': { const c = cloth('batik', '#8a5a2c'); return { ...base, ...plain, top: c, arms: c, pants: c, trim: '#e2c08a', cuff: '#4a2c1c', glove: '#4a2c1c', knuckle: '#7a4c2c', belt: '#3a2418', sock: '#2a2428', shoe: '#a56e38', lace: '#f0dcb8', number: '#fff0d0', crop: 0.3 } }
    case 'barong': { const c = cloth('barong', '#8a8688'); return { ...base, ...plain, top: c, arms: c, pants: solid('#2a262e'), skirt: c, hem: '#c42a2c', trim: '#c42a2c', arm: '#2f2b33', cuff: '#c42a2c', glove: '#c42a2c', knuckle: '#f6f1ea', belt: '#e0a836', sock: '#b8282c', shoe: '#2c2830', lace: '#f6f1ea', number: '#ffd24a', crop: 0.7 } }
    case 'komodo': { const c = cloth('komodo', '#77794a'); return { ...base, ...plain, top: c, arms: c, pants: c, trim: '#4d5230', arm: '#6a6c42', cuff: '#55583a', glove: '#4b4e34', knuckle: '#74774c', belt: '#4a4630', sock: '#74774a', shoe: '#6d7046', sole: null, number: '#e6e0a8', crop: 0.8 } }
    case 'betawi': return { ...base, ...plain, top: solid('#d8303a'), arms: solid('#d8303a'), low: null, trim: '#f2c230', cuff: '#2c4fa0', glove: '#2c4fa0', belt: '#2c4fa0', sock: '#f1eeea', shoe: '#c4304a', lace: '#ffffff', number: '#ffffff' }
    case 'gatotkaca': return { ...base, ...plain, top: solid('#2e2a29'), arms: solid('#2e2a29'), pants: solid('#2a2626'), skirt: solid('#332d2a'), hem: '#d9a236', trim: '#d9a236', cuff: '#2a2626', glove: '#2f2a28', knuckle: '#d9a236', belt: '#e0a836', pad: '#d9a236', sock: '#c8922e', shoe: '#2a2626', sole: '#d9a236', number: '#f2c24a', sleeve: 0.5, crop: 0.4 }
    case 'pocong': return { ...base, ...plain, top: solid('#f5f2ec'), arms: solid('#f5f2ec'), pants: solid('#f3f0ea'), trim: '#d8d0c0', arm: '#ddd4c2', cuff: '#c8282e', glove: '#cfc6b4', knuckle: '#efe8da', belt: '#c9bfaa', sock: '#d8d0be', shoe: '#ddd5c4', sole: null, lace: '#8f8674', number: '#c8282e', crop: 0.5 }
    case 'dayak': { const c = cloth('dayak', '#2b2622'); return { ...base, ...plain, top: c, pants: solid('#2a2526'), skirt: c, hem: '#b5262a', trim: '#b5262a', cuff: '#a8282a', glove: skin, knuckle: tone(skin, 0.18), belt: '#b5262a', sock: skin, shoe: skin, sole: null, number: '#ffd24a', sleeve: 0, crop: 0.42 } }
    case 'papua': { const c = cloth('papua', '#7a4a2c'); return { ...base, ...plain, top: c, arms: c, pants: solid('#8a5a34'), trim: '#a83a2c', cuff: '#3a2822', glove: '#3a2822', knuckle: '#6a4a38', belt: '#5a3620', sock: skin, shoe: '#3c2c26', sole: '#2a1f1c', number: '#fff0c8', crop: 0.25 } }
    case 'silat': return { ...base, ...plain, top: solid('#2c292d'), arms: solid('#2c292d'), pants: solid('#2a272b'), skirt: cloth('silat', '#a87a30'), hem: '#8a6224', trim: '#b8262c', cuff: '#2c292d', arm: skin, glove: skin, knuckle: tone(skin, 0.2), belt: '#d9a640', sock: '#2b272e', shoe: '#29262a', sole: null, number: '#e8b84a', sleeve: 0.82, crop: 0.72 }
  }
}
