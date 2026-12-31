import { ACCOUNT, CAREER, DECK } from '../data/balance'
import { HEROES, faceArt, heroOf, overall, rankOf } from '../data/players'
import { spentPoints } from '../career/career'
import { trainedAttrs } from '../career/gym'
import { GEAR, effective, market, type Attr, type Gear, type Slot } from '../career/roster'
import type { SaveData } from '../storage/save'
import { asset, close, esc } from './dom'
import { figure } from './figure'
import { SLOTS, gearArt, gearShape } from './gearArt'
import { ATTR_NAME, attrTag, bolt, coin, energyText, num, rankChip, starTag, type ShopTab, type ShopView } from './home'
import { perkText } from '../data/gear'
import { clubById } from '../data/clubs'

const ATTRS = ['contact', 'power', 'speed'] as const
const im = (p: string): string => `<img src="${asset(p)}" alt="">`
/** Penjaga toko: satu tokoh dan satu kalimat per rak, dengan tombol pelengkap di kanan. */
const clerk = (art: string, text: string, extra = ''): string => `<div class="clerk c-${art}">${im(`people/${art}`)}<p>${text}</p>${extra}</div>`

export function shop(s: SaveData, v: ShopView): string {
  const c = s.career!, locked = s.active?.kind === 'karier', full = (k: number): boolean => c.squad.length + k > DECK.maxSquad, n = v.n
  const buy = (act: string, id: string, cost: number, ok: boolean, name: string, done = '', verb = ''): string => {
    const short = done || c.coins >= cost ? 0 : cost - c.coins
    return `<button aria-label="${done || `Beli ${esc(name)}, ${cost} koin${short ? `, kurang ${short}` : ''}`}" class="btn price ${ok ? 'gold' : ''}" data-act="${act}" data-v="${id}" ${ok ? '' : 'disabled'}>${done || `${verb}${coin}${num(cost)}${short ? `<small>kurang ${num(short)}</small>` : ''}`}</button>`
  }
  const equip = (g: Gear): string => { const on = c.equipped[g.slot] === g.id; return `<button class="btn ${on ? '' : 'gold'}" data-act="equip" data-v="${g.id}" aria-label="${on ? 'Lepas' : 'Pakai'} ${g.name}" ${locked ? 'disabled' : ''}>${on ? 'Lepas' : 'Pakai'}</button>` }
  const slots = `<div class="slots" role="group" aria-label="Jenis gear">${([['semua', 'Semua'], ...SLOTS] as Array<[string, string]>).map(([k, l]) => `<button data-act="shop-slot" data-v="${k}" aria-pressed="${v.slot === k}">${l}</button>`).join('')}</div>`
  const items = GEAR.filter((g) => (v.slot === 'semua' || g.slot === v.slot) && (!v.bag || c.owned.includes(g.id)))
  const grid = `<ul class="goods">${items.map((g) => { const own = c.owned.includes(g.id), on = c.equipped[g.slot] === g.id; return `<li class="w-${g.attr} ${on ? 'on' : ''}"><div class="ware"><span class="shelf-art">${gearArt(g.id)}</span>${attrTag(g.attr, g.bonus)}<b>${g.name}</b>${perkText(g.perk).map((t) => `<small class="perk">${t}</small>`).join('')}${on ? '<em>Dipakai</em>' : own && !v.bag ? '<em class="mine">Punya</em>' : ''}</div>${own ? equip(g) : buy('buy', g.id, g.cost, c.coins >= g.cost && !locked, g.name)}</li>` }).join('')}</ul>`
  const base = trainedAttrs(c), eff = effective(base, c.equipped), spent = spentPoints(c), worn = Object.values(c.equipped).filter(Boolean).length
  const lock = 'Gear terkunci selama laga karier berjalan.'
  let body = ''
  if (v.bag) body = clerk('staf-gear', locked ? lock : `Anda punya ${c.owned.length} dari ${GEAR.length} barang, ${worn} sedang dipakai.`) + slots + (items.length ? grid : `<div class="none">${gearShape(v.slot === 'semua' ? 'gloves' : v.slot)}<p>Belum ada barang di sini.</p><button class="btn gold" data-act="shop-bag" data-v="0">Lihat di Toko</button></div>`)
  else if (v.tab === 'gear') body = clerk('staf-gear', locked ? lock : 'Helm, bat, sarung, dan sepatu bebas dicampur. Tiap barang punya kemampuan sendiri.') + slots + grid
  else if (v.tab === 'deck') body = clerk('sari-senang', full(n) ? 'Skuad hampir penuh. Lepas beberapa cadangan di layar Skuad dulu.' : `Satu bungkus berisi satu pemain. Skuad Anda ${c.squad.length} dari ${DECK.maxSquad}.`, `<div class="seg" role="group" aria-label="Jumlah bungkus">${[1, 5].map((k) => `<button data-act="shop-n" data-v="${k}" aria-pressed="${n === k}">×${k}</button>`).join('')}</div><button class="btn ghost" data-act="rates">Lihat peluang</button>`)
    + `<ul class="decks">${DECK.packs.map((k) => `<li class="d-${k.id}">${im(`packs/${k.id}`)}<div><b>${k.name}</b><small>${k.hero ? 'Selalu pemain berkostum pahlawan' : `Bintang ${k.rates[0]![0]}–${k.rates[0]![1]}`}</small>${buy('pack', k.id, k.cost * n, c.coins >= k.cost * n && !full(n), n > 1 ? `${n} bungkus ${k.name}` : k.name)}</div></li>`).join('')}</ul>`
  else if (v.tab === 'pilihan') body = clerk('pelatih', full(1) ? 'Skuad sudah penuh. Lepas satu cadangan di layar Skuad dulu.' : 'Statistiknya terlihat sebelum dibeli. Daftar berganti setiap musim.')
    + `<ul class="scouts">${market(c.seed, c.season, c.level).map((k) => { const p = k.player, got = c.recruited.includes(p.id); return `<li class="r-${heroOf(p.look) ? 'H' : rankOf(p)} ${got ? 'got' : ''}">${rankChip(p)}${starTag(p)}<span class="pic">${im(faceArt(p.look))}</span><b>${esc(p.name)}</b><small>Nilai ${overall(p)}, ${p.hand === 'R' ? 'kanan' : 'kidal'}</small><dl>${ATTRS.map((a) => `<div><dt class="at-${a}" title="${ATTR_NAME[a]}">${ATTR_NAME[a][0]}</dt><dd>${p[a]}</dd></div>`).join('')}</dl>${buy('recruit', p.id, k.cost, !got && c.coins >= k.cost && !full(1), p.name, got ? 'Sudah bergabung' : '')}</li>` }).join('')}</ul>`
  else if (v.tab === 'kostum') body = clerk('sari-tunjuk', 'Kostum gratis dan tidak mengubah atribut. Gear yang dipakai tetap menempel.')
    + `<ul class="robes">${HEROES.map((h) => { const on = c.profile.hero === h.id; return `<li><button class="${on ? 'on' : ''}" data-act="wear" data-v="${h.id}" aria-label="Pakai kostum ${h.name}" ${on ? 'disabled' : ''}>${im(`heroes/${h.id}`)}<b>${h.name}</b>${on ? '<em>Dipakai</em>' : ''}</button></li>` }).join('')}</ul>`
  else {
    const e = energyText(s), done = e.v >= e.max, games = Math.floor(e.v / ACCOUNT.energyPerMatch)
    body = clerk('coach-lentur', 'Peregangan di gym menambah batas energi Anda.')
      + `<div class="refill"><div class="tank" role="img" aria-label="Energi ${e.v} dari ${e.max}">${bolt}<span style="--n:${e.max}">${Array.from({ length: e.max }, (_, i) => `<i class="${i < e.v ? 'full' : ''}"></i>`).join('')}</span></div><p class="big-score"><b data-energy>${e.v}/${e.max}</b><small data-wait>${e.wait}</small></p>
      <ul><li><b>${games}</b> laga berhadiah lagi</li><li><b>${ACCOUNT.energyPerMatch}</b> energi per laga</li><li><b>${ACCOUNT.energyMs / 60000} menit</b> per satu energi</li></ul><p>Energi penuh lagi saat naik level. Laga Cepat, derbi, dan Latihan selalu bebas energi.</p>${done ? '<button class="btn" disabled>Sudah penuh</button>' : buy('refill', '', ACCOUNT.refillCoins, c.coins >= ACCOUNT.refillCoins, 'energi penuh', '', 'Isi penuh ')}</div>`
  }
  const cat = (k: ShopTab, art: string, l: string): string => `<button role="tab" aria-selected="${v.tab === k}" data-act="shop-tab" data-v="${k}">${art}<span>${l}</span></button>`
  const place = (k: Slot): string => { const id = c.equipped[k], l = SLOTS.find((x) => x[0] === k)![1], g = GEAR.find((x) => x.id === id); return `<button class="slot ${g ? 'full' : ''} ${v.slot === k && (v.bag || v.tab === 'gear') ? 'pick' : ''}" data-act="shop-slot" data-v="${k}" aria-label="${l}: ${g ? `${[g.name, `${ATTR_NAME[g.attr as Attr]} +${g.bonus}`, ...perkText(g.perk)].join(', ')}` : 'standar'}">${g ? gearArt(g.id) : gearShape(k)}${g ? `<em class="at-${g.attr}">+${g.bonus}</em>` : ''}<small>${l}</small></button>` }
  return `<section class="market shop-page"><div class="shop-bg" style="background-image:url(${asset(`stadiums/${clubById(c.profile.clubId).stadium}`)})"></div><div class="stall"><div class="tabs2" role="tablist"><button role="tab" aria-selected="${!v.bag}" data-act="shop-bag" data-v="0">Toko</button><button role="tab" aria-selected="${v.bag}" data-act="shop-bag" data-v="1">Inventori</button><button class="purse" data-act="coins" aria-label="${c.coins} koin, cara menambah">${coin}<b>${num(c.coins)}</b><i>+</i></button>${close('Tutup toko')}</div><div class="awning" aria-hidden="true"></div>
    ${v.bag ? '' : `<div class="cats" role="tablist">${cat('gear', gearArt('helm-timnas'), 'Gear')}${cat('deck', im('packs/heroes'), 'Deck')}${cat('pilihan', im(faceArt(7)), 'Pemain')}${cat('kostum', im('heroes/garuda'), 'Kostum')}${cat('energi', bolt, 'Energi')}</div>`}
    <div class="sheet-body">${body}</div></div>
  <aside class="fitting"><div class="skill"><header><b>Poin latihan</b><span>${c.points} tersisa</span><button class="btn" data-act="attr-reset" ${spent && !locked ? '' : 'disabled'}>Reset</button></header><strong class="ball">${overall(eff)}</strong><ul>${ATTRS.map((k) => `<li><i class="at-${k}">${ATTR_NAME[k][0]}</i><span class="bar2" style="--b:${base[k]}%;--v:${eff[k]}%"></span><b>${eff[k]}</b><button data-act="train" data-v="${k}" aria-label="Naikkan ${ATTR_NAME[k]} sebesar ${CAREER.attrPerPoint}" ${c.points && c.attrs[k] < CAREER.attrMax && !locked ? '' : 'disabled'}>+</button></li>`).join('')}</ul></div>
    <div class="mirror"><div>${place('helmet')}${place('goggles')}${place('belt')}</div><div class="stand"><img src="${figure(c.profile.hero)}" alt="Avatar ${esc(c.profile.name)}"></div><div>${place('bat')}${place('gloves')}${place('shoes')}</div></div></aside></section>`
}
