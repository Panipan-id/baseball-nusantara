import { GYM } from '../data/balance'
import { PROGRAMS, canStart, drillsOf, mastery, maxEnergy, running, trainedAttrs, unlocked, type Drill, type ProgramId } from '../career/gym'
import type { Career } from '../career/career'
import type { SaveData } from '../storage/save'
import { asset, close } from './dom'
import { ATTR_NAME, coin, num, wallet } from './home'

/** Titik tengah pelatih dalam persen lebar ilustrasi ruang latihan. */
const AT: Record<ProgramId, number> = { lari: 10.9, pukul: 28, beban: 45.4, lentur: 67.4, taktik: 87 }
/** Letak gambar pelatih di ilustrasi (kiri, atas, lebar dalam persen), untuk siluet yang menutupnya sebelum terbuka. */
const SHADE: Partial<Record<ProgramId, [number, number, number]>> = { beban: [35.74, 38.75, 18.68], lentur: [56.05, 40.5, 23.4], taktik: [78.96, 46.88, 14.13] }
const LOCK = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke-width="3" d="M7 11V8a5 5 0 0 1 10 0v3"/><rect x="4" y="10.500" width="16" height="11" rx="2.500"/><path fill="none" stroke-width="2.400" d="M12 14.500v3"/></svg>'
/** Nilai yang sudah didapat dari pelatih ini, ditulis pada papan namanya. */
const nowText = (c: Career, id: ProgramId): string => { const a = PROGRAMS.find((p) => p.id === id)!.attr; return a ? `${ATTR_NAME[a]} ${trainedAttrs(c)[a]}` : id === 'lentur' ? `Energi maks ${maxEnergy(c)}` : `+${mastery(c, id).stars * GYM.coinsPerStar} koin per laga` }
/** Sisa waktu singkat: jam dan menit, atau menit dan detik pada satu jam terakhir. */
export const leftText = (ms: number): string => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h} j ${m} m` : `${m}:${String(s % 60).padStart(2, '0')}` }
const span = (min: number): string => (min < 60 ? `${min} menit` : `${min / 60} jam`)
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.6 7.1.8-5.3 4.9 1.5 7.1L12 17.8 5.700 21.400l1.500-7.100L1.900 9.400 9 8.600z"/></svg>'
const five = (n: number): string => `<span class="five">${Array.from({ length: GYM.starsPerTier }, (_, i) => STAR.replace('<svg', `<svg class="${i < n ? 'on' : ''}"`)).join('')}</span>`
const inTier = (stars: number, tier: number): number => Math.max(0, Math.min(GYM.starsPerTier, stars - tier * GYM.starsPerTier))
const X = '<button class="close" data-act="dismiss" aria-label="Tutup"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button>'
const xp = (n: number): string => `<span class="xp-tag">XP</span>${n}`

export function gym(s: SaveData, last: ProgramId | null, now = Date.now()): string {
  const c = s.career!
  return `<section class="gym"><header>${wallet(s)}<nav class="gym-nav"><h1>Gym</h1><button class="btn" data-act="practice">Latihan memukul</button>${close('Tutup gym')}</nav></header>
  <div class="gym-scroll"><div class="gym-stage" style="background-image:url(${asset('stadiums/ruang-latihan')})">${PROGRAMS.filter((p) => SHADE[p.id] && !unlocked(c, p.id)).map((p) => { const [x, y, w] = SHADE[p.id]!; return `<img class="shade" src="${asset(`people/coach-${p.id}`)}" alt="" style="left:${x}%;top:${y}%;width:${w}%">` }).join('')}${PROGRAMS.map((p) => {
    const m = mastery(c, p.id), open = unlocked(c, p.id), r = running(c, p.id, now)
    const foot = r?.ready ? 'Ambil hasil' : r ? `Sisa <span data-left="${p.id}">${leftText(r.left)}</span>` : m.max ? 'Tuntas' : `${p.gain}<i> per bintang</i>`
    return `<div class="coach-col ${open ? '' : 'locked'} ${last === p.id ? 'pulse' : ''} ${r?.ready ? 'ready' : ''}" style="--x:${AT[p.id]}%"><img class="col-art" src="${asset(`people/coach-${p.id}`)}" alt=""><div class="step">${open ? `<b>${GYM.tiers[m.tier]!.name}</b>${five(inTier(m.stars, m.tier))}<span class="prog" role="img" aria-label="${m.max ? 'Selesai' : `${m.into} dari ${m.need} poin`}" style="--v:${(m.into / m.need) * 100}%"><i>${m.max ? 'Tuntas' : `${m.into}/${m.need}`}</i></span><small>${nowText(c, p.id)}</small>` : `${LOCK}<b>Buka di level ${GYM.unlock[p.id]}</b>`}</div>
    <button class="btn ${!open ? '' : r?.ready ? 'go-claim' : r ? 'busy' : 'gold'}" data-act="${r?.ready ? 'gym-claim' : 'gym-open'}" data-v="${p.id}" ${r && !r.ready ? `data-bar="${p.id}" style="--v:${r.ratio * 100}%"` : ''} ${open ? '' : 'disabled'}><span>${p.name}</span><small>${foot}</small></button></div>`
  }).join('')}</div></div></section>`
}

const quote = (c: Career, id: ProgramId, busy: boolean): string => {
  const m = mastery(c, id)
  return m.max ? 'Semua bintang sudah Anda kumpulkan. Luar biasa!' : busy ? 'Sesi tetap berjalan walau game ditutup.' : m.need - m.into <= 14 ? 'Sedikit lagi bintang baru!' : m.stars ? `Tiap bintang memberi ${PROGRAMS.find((p) => p.id === id)!.gain}. Terus jaga ritmenya!` : `Kumpulkan bintang. Tiap bintang memberi ${PROGRAMS.find((p) => p.id === id)!.gain}.`
}
const startBtn = (c: Career, id: ProgramId, d: Drill, cls: string): string => { const ok = canStart(c, id, d); return `<button class="btn ${cls} ${ok ? 'gold' : ''}" data-act="gym-start" data-v="${id}" data-k="${d.id}" ${ok ? '' : 'disabled'} aria-label="Mulai ${d.name}">${mastery(c, id).max ? 'Tuntas' : c.sessions?.[id] ? 'Tunggu' : c.coins < d.cost ? 'Koin kurang' : 'Mulai'}</button>` }
const live = (c: Career, id: ProgramId, now: number): string => {
  const r = running(c, id, now)!
  return `<div class="live"><span class="live-bar" data-bar="${id}" style="--v:${r.ratio * 100}%"><b data-left="${id}">${r.ready ? 'Selesai' : leftText(r.left)}</b></span>${r.ready ? `<button class="btn go-claim" data-act="gym-claim" data-v="${id}">Ambil hasil</button>` : `<button class="btn ghost" data-act="gym-cancel" data-v="${id}">Batalkan, ${r.drill.cost} koin kembali</button>`}</div>`
}
const tiers = (c: Career, id: ProgramId): string => {
  const m = mastery(c, id)
  return `<div class="tiers"><ol>${GYM.tiers.map((t, i) => `<li class="${i === m.tier ? 'now' : ''}"><b>${t.name}</b>${five(inTier(m.stars, i))}</li>`).join('')}</ol><span class="live-bar mast" role="img" aria-label="Kemahiran" style="--v:${(m.into / m.need) * 100}%"><b>${m.max ? 'Tuntas' : `${m.into}/${m.need} ke bintang berikutnya`}</b></span></div>`
}
/** Jendela pilihan sesi. Lari punya enam sesi bergambar, pelatih lain memilih durasi. */
export function gymWindow(s: SaveData, id: ProgramId, pick: string, now = Date.now()): string {
  const c = s.career!, p = PROGRAMS.find((x) => x.id === id)!, r = running(c, id, now), list = drillsOf(id), d = list.find((x) => x.id === pick) ?? list[1]!
  const coach = `<img class="coach-pop" src="${asset(`people/coach-${id}`)}" alt="">`
  if (id === 'lari') return `<div class="regimen"><header><h2>${p.name}</h2>${X}</header><div class="reg-top">${tiers(c, id)}<div class="reg-say">${coach}<p>${quote(c, id, !!r)}</p></div></div>
  <ul class="runs">${list.map((x) => { const on = r?.drill.id === x.id; return `<li class="${on ? 'on' : ''}"><canvas data-drill="${x.id}" width="440" height="130" aria-hidden="true"></canvas><h3>${x.name}<small>${span(x.min)}</small></h3>${on ? live(c, id, now) : `<dl><div><dt>Biaya</dt><dd>${coin}${num(x.cost)}</dd></div><div><dt>Hasil</dt><dd>${xp(x.xp)}</dd><dd class="pts-tag">${STAR}${x.pts}</dd></div></dl>${startBtn(c, id, x, '')}`}</li>` }).join('')}</ul></div>`
  return `<div class="duration"><div class="gym-scene">${coach}<p>${quote(c, id, !!r)}</p></div><div class="gym-plan">${X}<h2>${p.name}</h2><p class="now-tag">${nowText(c, id)}</p>${tiers(c, id)}${r ? `<p class="gain">Sesi ${r.drill.name}, hasilnya ${xp(r.drill.xp)} <span class="pts-tag">${STAR}${r.drill.pts}</span></p>${live(c, id, now)}` : `<div class="lengths" role="group" aria-label="Lama sesi">${list.map((x) => `<button data-act="gym-pick" data-v="${id}" data-k="${x.id}" aria-pressed="${x === d}" aria-label="${x.name}"><b>${x.name}</b><span>${xp(x.xp)}</span><span class="pts-tag">${STAR}${x.pts}</span></button>`).join('')}</div><div class="gym-pay"><p class="big-score">${coin}${num(d.cost)}</p>${startBtn(c, id, d, 'big')}</div>`}</div></div>`
}
