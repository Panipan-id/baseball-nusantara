// Memotong kepala pemain dari sprite roster: rahang bulat, garis tepi utuh, tanpa tangan atau benda di sekitarnya.
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import { smooth } from './hero-back.mjs'

/** [sumbu wajah, dagu] dalam piksel public/assets/roster/pNN.webp. */
const FACE = [[94, 120], [80, 111], [92, 107], [100, 113], [70, 147], [59, 115], [61, 129], [89, 132], [63, 124], [85, 123], [77, 118], [82, 132], [93, 129], [60, 120], [65, 138], [84, 117], [87, 156], [59, 129], [76, 117], [82, 125], [55, 116], [77, 122], [84, 116], [75, 120], [82, 118], [93, 118], [76, 118], [132, 108], [57, 112], [77, 128], [95, 118], [70, 144]]
/** Kepala yang tertempel bat: sisi yang bersih dicerminkan. 1 = bat di kanan, -1 = di kiri. */
const BAT = { 4: 1, 7: 1, 16: 1, 22: 1, 24: 1, 27: -1, 31: 1 }
/** Di atas baris ini bat menutupi puncak kepala, jadi pencerminan mulai dari tengah. */
const TOP = { 4: 38, 16: 50, 31: 64 }
/** Tampak belakang: [batas bawah penutup kepala, warna rambut, warna topi bila bertopi]. */
const BACK = [[52, '#211d22'], [54, '#1b1517'], [50, '#2a1c18'], [57, '#1b1719'], [97, '#241a1b', '#f3f1ee'], [48, '#1f1c20'], [62, '#241a18'], [70, '#7d1a1e'], [60, '#1f1c22'], [71, '#2a1c1a', '#f3f1ee'], [46, '#1d1614'], [58, '#b5232c'], [65, '#3a2418', '#1f5fc0'], [62, '#201d22'], [68, '#1c1a1e'], [52, '#2c1e19'], [101, '#2a1c1a', '#f3f1ee'], [68, '#1c1a1e'], [60, '#1f1c20'], [70, '#4a2f20', '#f3f1ee'], [52, '#2a1c18'], [67, '#1e1b20'], [40, '#4a2f22'], [70, '#33221c', '#f3f1ee'], [62, '#1e1b20'], [62, '#dc9f26'], [70, '#241a1b', '#f3f1ee'], [50, '#1d1614'], [50, '#1c1a1e'], [66, '#1c1a1e'], [66, '#241a1b'], [88, '#1d1614']]
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
/** Menutup wajah dengan rambut (dan panel belakang topi) sehingga kepala bisa dipakai saat pemain membelakangi kamera. */
function backOf(px, W, H, chin, n) {
  const [line, hair, cap] = BACK[n], at = ((chin - 24) * W + LEFT - 20) * 4, skin = [px[at], px[at + 1], px[at + 2]]
  const o = Buffer.from(px), h = rgb(hair), c = cap && rgb(cap), red = [196, 32, 44]
  const put = (i, col, k) => { for (let j = 0; j < 3; j++) o[i + j] = Math.max(0, Math.min(255, col[j] * k)) }, ink = [24, 18, 26]
  const inner = (x, y) => { for (let a = 0; a < 8; a++) { const X = Math.round(x + Math.cos(a * 0.785) * 3.4), Y = Math.round(y + Math.sin(a * 0.785) * 3.4); if (X < 0 || Y < 0 || X >= W || Y >= H || px[(Y * W + X) * 4 + 3] < 128) return false } return true }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, d = x - LEFT, e = Math.abs(d); if (px[i + 3] < 128 || !inner(x, y)) continue
    const edge = line - (cap ? -3 : 8) * (1 - (d / 46) ** 2), light = 1.12 - (d + 40) / 190, wide = 44 - Math.max(0, y - chin + 45) * 0.12
    if (c) {
      // Topi: tutup lambang, lidah topi menjadi pita, lalu bukaan penyetel di bawahnya.
      const hole = Math.hypot(d / 17, (y - edge) / 13)
      if (y <= edge && hole < 1.18) { put(i, hole > 1 ? ink : h, 1); continue }
      if (y <= edge && y > edge - 9) { put(i, y > edge - 1.6 || y < edge - 7.8 ? ink : red, light); continue }
      if (y <= edge && e < 40 && y > edge - 60) { put(i, e < 1.3 ? [168, 160, 160] : c, light); continue }
    }
    if (y <= edge || e > wide) continue
    // Tengkuk terlihat di bawah rambut pendek.
    const nape = chin - 15 - (e / 40) * 7 - (Math.abs((x * 0.31) % 2 - 1)) * 3
    if (n !== 11 && n !== 18 && y > nape) { put(i, y < nape + 1.8 ? ink : skin, 0.9); continue }
    if (y < edge + 2.2 || e > wide - 2) { put(i, ink, 1); continue }
    put(i, h, light * (1 + 0.09 * Math.sin(d * 0.9 + 3 * Math.sin(d * 0.23) + (y - line) * 0.03 * d * 0.1)) + (y - edge < 10 ? -0.14 : Math.abs(y - edge - 20 + d * d * 0.008) < 4 ? 0.22 : 0.04))
  }
  return o
}
const LEFT = 64, RIGHT = 78, JAW = 40, WIDE = 41
export async function rosterHeads(out) {
  await mkdir(`${out}/heads`, { recursive: true })
  const sizes = {}
  await Promise.all(FACE.map(async ([cx, chin], n) => {
    const name = `p${String(n).padStart(2, '0')}`, { data, info } = await sharp(`${out}/roster/${name}.webp`).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    const W = LEFT + RIGHT, H = chin + 4, px = Buffer.alloc(W * H * 4), jaw = (y) => { const k = (y - (chin - JAW)) / JAW; return k <= -0.36 ? (n === 0 ? 51 : Infinity) : k <= 0 ? WIDE - k * 34 : k >= 1 ? -1 : WIDE * (1 - k ** 2.2) ** (1 / 2.2) }
    for (let y = 0; y < chin; y++) for (let x = 0; x < W; x++) {
      const X = x + cx - LEFT, lim = jaw(y), d = Math.abs(x - LEFT)
      if (X < 0 || X >= info.width || d > lim) continue
      const s = (y * info.width + X) * 4, o = (y * W + x) * 4; data.copy(px, o, s, s + 4)
      // Garis rahang ditebalkan di sepanjang potongan.
      if (px[o + 3] > 0 && ((y > chin - JAW - 6 && lim - d < 3.4) || chin - y < 3.2)) { px[o] = 24; px[o + 1] = 18; px[o + 2] = 26; px[o + 3] = 255 }
    }
    const bat = BAT[n]; if (bat) for (let y = 0; y < chin; y++) for (let d = y < (TOP[n] ?? 0) ? 5 : 34; d < 78; d++) { const to = (y * W + LEFT + bat * d) * 4, X = LEFT - bat * d; if (LEFT + bat * d < 0 || LEFT + bat * d >= W) continue; if (X < 0 || X >= W) px[to + 3] = 0; else px.copy(px, to, (y * W + X) * 4, (y * W + X) * 4 + 4) }
    // Simpan hanya gugus terbesar supaya serpihan tangan dan benda hilang.
    const seen = new Int32Array(W * H), size = [0]
    for (let i = 0; i < W * H; i++) { if (seen[i] || px[i * 4 + 3] < 128) continue; const id = size.length, st = [i]; let c = 0; seen[i] = id; while (st.length) { const p = st.pop(), x = p % W; c++; for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) if (q >= 0 && q < W * H && !seen[q] && px[q * 4 + 3] >= 128) { seen[q] = id; st.push(q) } } size.push(c) }
    const best = size.indexOf(Math.max(...size)); for (let i = 0; i < W * H; i++) if (seen[i] !== best) px[i * 4 + 3] = 0
    smooth(px, W, H)
    await sharp(px, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 92, alphaQuality: 95 }).toFile(`${out}/heads/${name}.webp`)
    await sharp(backOf(px, W, H, chin, n), { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 90, alphaQuality: 95 }).toFile(`${out}/heads/b${name.slice(1)}.webp`)
    sizes[name] = [W, H, LEFT]
  }))
  return Object.fromEntries(Object.entries(sizes).sort())
}
