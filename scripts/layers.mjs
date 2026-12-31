// Lapisan kostum dari pemilik proyek (art-source/lapis) diseragamkan ke satu kanvas 864x1152,
// sehingga badan, helm, bat, sarung tangan, dan sepatu dari kostum berbeda selalu pas satu sama lain.
import sharp from 'sharp'
import { BACK_COVER, BATS, EYES, FACE, GLOVES, SHOES, SHOE_OVER, WEAR, helm, wrap } from './wardrobe.mjs'
export const CW = 864, CH = 1152
const SRC = 'art-source/lapis'
export const raw = async (s) => { const { data, info } = await s.ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height } }
export const toSharp = ({ d, w, h }) => sharp(d, { raw: { width: w, height: h, channels: 4 } })
export const blank = () => sharp({ create: { width: CW, height: CH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
/** Latar gelap (15,15,15) dihapus dari tepi ke dalam; garis luar gambar hitam pekat sehingga isian berhenti di sana. */
async function cutDark(file, keep) {
  // Diperbesar lebih dulu supaya tepinya mengikuti lengkung garis tinta, bukan anak tangga piksel.
  const im = await raw(sharp(`${SRC}/${file}.png`).removeAlpha().resize({ width: (await sharp(`${SRC}/${file}.png`).metadata()).width * 2, kernel: 'cubic' })), { d, w, h } = im, out = new Uint8Array(w * h), st = []
  const v = (i) => Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]), bg = (i) => v(i) >= 8 && v(i) <= 21
  const push = (i) => { if (!out[i] && bg(i)) { out[i] = 1; st.push(i) } }
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x) } for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1) }
  while (st.length) { const i = st.pop(), x = i % w; if (x) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < w * (h - 1)) push(i + w) }
  const [x0, y0, x1, y1] = (keep ?? [0, 0, w / 2, h / 2]).map((n) => n * 2), m = Buffer.alloc(w * h)
  for (let i = 0; i < w * h; i++) { const x = i % w, y = (i / w) | 0; m[i] = out[i] || x < x0 || x > x1 || y < y0 || y > y1 ? 0 : 255 }
  const a = await sharp(m, { raw: { width: w, height: h, channels: 1 } }).blur(2.2).extractChannel(0).raw().toBuffer()
  for (let i = 0; i < w * h; i++) { d[i * 4 + 3] = Math.max(0, Math.min(255, (a[i] - 128) * 2.6 + 110)); if (!m[i]) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 0 }
  return im
}
/** Skala lalu geser ke kanvas bersama. */
export async function place(im, k, ox, oy) {
  const { d, w, h } = await raw(toSharp(im).resize({ width: Math.round(im.w * k), kernel: 'lanczos3' }))
  const o = Buffer.alloc(CW * CH * 4), X = Math.round(ox), Y = Math.round(oy)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const tx = x + X, ty = y + Y; if (tx < 0 || ty < 0 || tx >= CW || ty >= CH) continue; d.copy(o, (ty * CW + tx) * 4, (y * w + x) * 4, (y * w + x) * 4 + 4) }
  return { d: o, w: CW, h: CH }
}
export const file = (n) => raw(sharp(`${SRC}/${n}.png`))
export async function timnasLayers() {
  const [b, he, ba, se, sa] = await Promise.all([cutDark('timnas-badan'), cutDark('timnas-helm', [100, 55, 580, 530]), cutDark('timnas-bat'), cutDark('timnas-sepatu'), cutDark('timnas-sarung')])
  return { badan: await place(b, 1.0745 / 2, 35, 112), helm: await place(he, 0.555, -4, -8), bat: await place(ba, 0.575, -3, 127), sepatu: await place(se, 0.61, 49, 881), sarung: await place(sa, 0.58, -2, 374) }
}

// ---------- Mewarnai ulang ----------
export const svg = (body) => raw(sharp(wrap(body)))
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const copy = (im) => ({ ...im, d: Buffer.from(im.d) })
export const stack = async (...l) => raw(sharp(await blank().composite(await Promise.all(l.filter(Boolean).map(async (i) => ({ input: await toSharp(i).png().toBuffer() })))).png().toBuffer()))
/** Kain asli diganti motif baru; garis tinta dan bayangannya dipertahankan karena hanya kecerahan yang dipakai. */
export async function dress(base, w, face = '', iris) {
  const [cloth, over] = await Promise.all([svg(w.cloth), svg(w.over + face)]), arm = w.arm && (await svg(w.arm)).d, ink = w.text && hex(w.text), o = copy(base), d = o.d, c = cloth.d, skin = hex(w.skin), eye = iris && hex(iris)
  for (let i = 0; i < CW * CH; i++) {
    const k = i * 4; if (!d[k + 3]) continue
    const x = i % CW, y = (i / CW) | 0, R = d[k], g = d[k + 1], b = d[k + 2], m = Math.max(R, g, b), sat = m ? 1 - Math.min(R, g, b) / m : 0, head = y < 636
    const isSkin = R > g && g > b && g / R > 0.5 && g / R < 0.88 && sat > 0.12 && m > 30 && (g - b) / R > 0.05
    const badge = x > 466 && y > 686 && y < 734 && x < 491 + (y - 690) * 0.42, text = x > 298 && x < 436 && y > 704 && y < 748
    // Lengan panjang menutup kulit dari ujung kaus sampai pergelangan.
    if (arm && isSkin && ((x < 285 && y > 662) || (x > 462 && y > 745 && y < 846))) { for (let j = 0; j < 3; j++) d[k + j] = arm[k + j] * Math.min(1, m / 245); continue }
    if (ink && text && m > 150 && sat < 0.35) { for (let j = 0; j < 3; j++) d[k + j] = ink[j]; continue }
    if (isSkin && !badge && !text) { for (let j = 0; j < 3; j++) d[k + j] = Math.min(255, (skin[j] * d[k + j]) / [255, 194, 168][j]); continue }
    if (head && (x > 262 || y < 500)) { if (eye && y > 480 && y < 545 && sat > 0.4 && m > 45) for (let j = 0; j < 3; j++) d[k + j] = Math.min(255, eye[j] * (0.45 + m / 150)); continue }
    // Lambang di lengan dan tulisan di dada rata dengan kainnya.
    const t = badge || (text && m > 70) ? 1 : Math.min(1, m / (sat < 0.3 ? 240 : 208))
    for (let j = 0; j < 3; j++) d[k + j] = c[k + j] * t
  }
  return stack(o, over)
}
/** Merah atau oranye menjadi warna `a`, putih menjadi `b`. Hitam tetap menjadi garis tinta. */
export async function dye(base, a, b, over) {
  const [A, B] = await Promise.all([svg(`<rect width="864" height="1152" fill="${a}"/>`), svg(`<rect width="864" height="1152" fill="${b}"/>`)]), o = copy(base), d = o.d
  for (let k = 0; k < d.length; k += 4) {
    if (!d[k + 3]) continue
    const m = Math.max(d[k], d[k + 1], d[k + 2]), sat = m ? 1 - Math.min(d[k], d[k + 1], d[k + 2]) / m : 0, s = sat > 0.32 ? A.d : B.d, t = Math.min(1.08, m / (sat > 0.32 ? 205 : 238))
    if (m < 62 && sat < 0.32) continue
    for (let j = 0; j < 3; j++) d[k + j] = Math.min(255, s[k + j] * t)
  }
  return over ? stack(o, await svg(over)) : o
}
export const poly = async (im, d, keep = true) => { const m = await svg(`<path d="${d}" fill="#fff"/>`), o = copy(im); for (let k = 3; k < o.d.length; k += 4) o.d[k] = (o.d[k] * (keep ? m.d[k] : 255 - m.d[k])) / 255; return o }
const GRIP = 'M124 560 L126 546 145 536 158 524 178 520 186 510 206 508 224 518 229 532 232 558 245 558 252 572 262 574 296 570 296 628 245 622 215 634 190 646 165 644 146 627 146 606 158 597 146 590 134 574 Z'
export const HEROES = ['garuda', 'maung', 'batik', 'barong', 'komodo', 'betawi', 'gatotkaca', 'pocong', 'timnas', 'dayak', 'papua', 'silat']
export const BAT_IDS = [...HEROES, 'megamendung', 'bromo']
/** Badan Maung sedikit lebih pendek; bagian dari kostum lain digeser ke titik pasangnya. Dipakai juga oleh game lewat manifest. */
export const ANCHOR = { maung: { helm: [0.945, 17.3, 7.8], kiri: [1, -14, -34], kanan: [1, 4, -6], bat: [1, -14, -34], sepatu: [1, 0, 0] } }
const inv = ([k, x, y]) => [1 / k, -x / k, -y / k]
/** Semua lapisan pada kanvas acuan (badan Timnas). */
export async function buildLayers() {
  const [t, mb, mh, mt, ms] = await Promise.all([timnasLayers(), file('maung-badan'), file('maung-helm'), file('maung-bat'), file('maung-sepatu')]), A = ANCHOR.maung
  const out = { badan: { timnas: t.badan, maung: mb }, helm: {}, belakang: {}, bat: {}, kiri: {}, kanan: {}, sepatu: { timnas: t.sepatu, maung: ms } }
  out.helm.timnas = t.helm; out.helm.maung = await place(mh, ...inv(A.helm))
  const R = 'M430 780 H620 V1000 H430 Z', left = await place(await poly(mt, GRIP), ...inv(A.kiri)), right = await poly(mt, R)
  const tl = await poly(t.sarung, R, false)
  // Geser sarung Timnas ke kepalan badannya sendiri.
  out.kiri = { timnas: await place(tl, 1, 16, 32), maung: left }; out.kanan = { timnas: await poly(t.sarung, R), maung: await place(right, ...inv(A.kanan)) }
  out.bat.timnas = await place(t.bat, 1, 14, 34)
  // Bat Maung: tangan dilepas dan gagang di bawahnya digambar lagi.
  const bare = await poly(await poly(mt, R, false), GRIP, false), handle = await svg(`<path d="M150 566 L246 526 258 566 160 604 Z" fill="#ef8a1e"/><path d="M156 590 L254 552 258 566 160 604 Z" fill="#b35212"/><path d="M146 568 L250 526 M158 606 L262 568" stroke="#050305" stroke-width="13" stroke-linecap="round"/><path d="M176 562 l12 28 M206 550 l12 28" stroke="#1a1012" stroke-width="7"/>`)
  out.bat.maung = await place(await stack(handle, bare), 1, 14, 34)
  await Promise.all(HEROES.map(async (h) => {
    if (h === 'timnas' || h === 'maung') { out.belakang[h] = await stack(out.helm[h], await svg(BACK_COVER[h])); return }
    out.badan[h] = await dress(t.badan, WEAR[h], FACE[h], EYES[h]); out.helm[h] = await svg(helm(h)); out.belakang[h] = await svg(helm(h, true)); out.bat[h] = await svg(BATS[h]())
    const [ga, gb] = GLOVES[h], [sb, sa, sw] = SHOES[h]
    out.kiri[h] = await dye(out.kiri.timnas, ga, gb); out.kanan[h] = await dye(out.kanan.timnas, ga, gb); out.sepatu[h] = await dye(sb === 'maung' ? ms : t.sepatu, sa, sw, SHOE_OVER[h])
  }))
  for (const b of ['megamendung', 'bromo']) out.bat[b] = await svg(BATS[b]())
  for (const part of Object.values(out)) for (const [id, im] of Object.entries(part)) part[id] = tidy(im, 60)
  return out
}
/** Susun satu karakter penuh dari bagian mana pun. */
export async function dressUp(L, body, set = {}) {
  const s = { helm: body, bat: body, kiri: set.sarung ?? body, kanan: set.sarung ?? body, sepatu: body, ...set }, at = async (k) => (body === 'maung' ? place(L[k][s[k]], ...ANCHOR.maung[k]) : L[k][s[k]])
  return stack(await at('bat'), L.badan[body], await at('sepatu'), await at('kiri'), await at('kanan'), await at('helm'))
}
/** Buang serpihan yang terpisah: komponen lebih kecil dari `min` piksel, atau semua selain yang terbesar. */
export function tidy(im, min = 0) {
  const o = copy(im), { w, h } = im, lab = new Int32Array(w * h), size = [0]
  for (let s = 0; s < w * h; s++) {
    if (lab[s] || o.d[s * 4 + 3] < 9) continue
    const id = size.length, q = [s]; size.push(0); lab[s] = id
    while (q.length) { const i = q.pop(), x = i % w; size[id]++; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && !lab[j] && o.d[j * 4 + 3] >= 9) { lab[j] = id; q.push(j) } }
  }
  const top = Math.max(...size)
  for (let i = 0; i < w * h; i++) if (size[lab[i]] < (min || top)) o.d[i * 4 + 3] = 0
  return o
}
/** Kepala dan leher saja, pada letak acuan. */
export async function headOnly(L, h) { const im = h === 'maung' ? await place(L.badan.maung, ...inv(ANCHOR.maung.helm)) : L.badan[h]; return tidy(await poly(im, 'M150 180 H640 V560 C600 610 540 634 430 650 L424 672 H352 L346 650 C290 640 262 610 250 570 L180 560 Z')) }
