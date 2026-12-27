// Membuat tampak belakang tiap karakter dari sprite tampak depan: kepala yang dicerminkan pada sumbunya, dan ubin kain kostum.
// Koordinat memakai piksel sprite di public/assets/heroes. Bagian wajah ditutup saat digambar, lihat src/game/art/kits.ts.
import sharp from 'sharp'
import { rename } from 'node:fs/promises'

/** cx: sumbu kepala, by: batas bawah, cut: [y, x] membuang tangan di kiri bawah. */
const HEAD = {
  timnas: { cx: 114, by: 200, cut: [178, 74] }, garuda: { cx: 114, by: 198, cut: [180, 56] }, maung: { cx: 113, by: 192, cut: [170, 66] }, batik: { cx: 116, by: 176, cut: [156, 74] },
  barong: { cx: 113, by: 206, cut: [192, 62] }, komodo: { cx: 114, by: 196, cut: [168, 66] }, betawi: { cx: 131, by: 214, cut: [196, 84] }, gatotkaca: { cx: 115, by: 222, cut: [208, 64] },
  pocong: { cx: 117, by: 238, cut: [206, 72] }, dayak: { cx: 113, by: 238, cut: [226, 76] }, papua: { cx: 118, by: 218, cut: [204, 78] }, silat: { cx: 118, by: 176, cut: [146, 66] },
}
/** Dagu pada tampak depan. */
const CHIN = { timnas: 209, garuda: 207, maung: 204, batik: 188, barong: 212, komodo: 206, betawi: 230, gatotkaca: 238, pocong: 242, dayak: 262, papua: 232, silat: 184 }
const CLOTH = { maung: [114, 224, 23, 38], batik: [107, 208, 26, 40], komodo: [86, 58, 54, 20], betawi: [141, 242, 11, 40], dayak: [121, 278, 19, 54], papua: [82, 266, 54, 44], silat: [74, 274, 54, 22] }

/** Kontur dihaluskan: gerigi sisa pemotongan diganti tepi tinta yang rata. `open`: sisi bawah menyambung ke gambar lain. */
export function smooth(px, W, H, open = false) {
  const a = Float32Array.from({ length: W * H }, (_, i) => px[i * 4 + 3] / 255), R = 5, g = Array.from({ length: R * 2 + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * 1.9 ** 2))), t = new Float32Array(W * H), sum = g.reduce((x, y) => x + y)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let i = -R; i <= R; i++) if (x + i >= 0 && x + i < W) s += g[i + R] * a[y * W + x + i]; t[y * W + x] = s / sum }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0; for (let i = -R; i <= R; i++) { const Y = open ? Math.min(H - 1, y + i) : y + i; if (Y >= 0 && Y < H) s += g[i + R] * t[Y * W + x] }
    const o = (y * W + x) * 4, k = Math.max(0, Math.min(1, (s / sum - 0.4) * 5)), was = a[y * W + x]
    px[o + 3] = Math.round(255 * k)
    if (was < 0.95) for (const [c, v] of [[0, 24], [1, 18], [2, 26]]) px[o + c] = Math.round(px[o + c] * was + v * (1 - was))
  }
}
const BATS = ['garuda', 'batik', 'maung', 'komodo', 'megamendung', 'bromo', 'nusantara']
/** Bat: isi celah transparan di dalam motif, lalu ratakan konturnya. */
async function cleanBats(dir) {
  await Promise.all(BATS.map(async (n) => {
    const f = `${dir}/bat-${n}.webp`, { data, info: { width: W, height: H } } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    const L = [], Q = []
    for (let y = 0; y < H; y++) { const on = []; for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 200) on.push(x); L.push(on[0] ?? W / 2); Q.push(on.at(-1) ?? W / 2) }
    // Sisi bat diratakan sepanjang sumbunya; jendelanya mengecil di kedua ujung supaya lengkungnya tetap.
    const even = (v) => v.map((_, y) => { const r = Math.min(13, y, H - 1 - y), w = v.slice(y - r, y + r + 1).sort((a, b) => a - b), t = w.slice(Math.floor(w.length * 0.25), Math.ceil(w.length * 0.75)); return t.reduce((a, b) => a + b) / t.length })
    const l = even(even(L)), q = even(even(Q))
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4, k = data[o + 3] / 255, cover = Math.max(0, Math.min(1, x - l[y] + 1, q[y] - x + 1)), rim = Math.min(x - l[y], q[y] - x) < 4, fill = rim ? [24, 18, 26] : [28, 98, 168]
      if (cover > 0 && k < 1) for (let c = 0; c < 3; c++) data[o + c] = Math.round(data[o + c] * k + fill[c] * (1 - k))
      if (rim && cover > 0) for (let c = 0; c < 3; c++) data[o + c] = Math.round(data[o + c] * 0.25 + fill[c] * 0.75)
      data[o + 3] = Math.round(cover * 255)
    }
    await sharp(data, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 92, alphaQuality: 95 }).toFile(f + '.tmp'); await rename(f + '.tmp', f)
  }))
}
export async function heroBacks(dir) {
  await cleanBats(dir)
  await Promise.all(Object.entries(HEAD).map(async ([id, h]) => {
    const { data, info } = await sharp(`${dir}/${id}.webp`).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), W = h.cx * 2, H = h.by, out = Buffer.alloc(W * H * 4), a = new Float32Array(W * H)
    for (let y = 0; y < H; y++) for (let x = 0; x < h.cx; x++) {
      if (y >= h.cut[0] && x < h.cut[1]) continue
      for (const X of [x, W - 1 - x]) { data.copy(out, (y * W + X) * 4, (y * info.width + x) * 4, (y * info.width + x) * 4 + 4); a[y * W + X] = data[(y * info.width + x) * 4 + 3] / 255 }
    }
    smooth(out, W, H, true)
    await sharp(out, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 92, alphaQuality: 95 }).toFile(`${dir}/back-${id}.webp`)
    // Tampak depan tanpa tangan dan bat: wajah asli di tengah, tepi kanan dicerminkan dari sisi kiri yang bersih.
    const C = CHIN[id], face = Buffer.alloc(W * (C + 4) * 4), wide = id === 'barong' || id === 'komodo' ? 62 : 54, round = (y, d) => { const k = (y - (C - 42)) / 42; return k > 0 && d > wide * (1 - k ** 2.3) ** (1 / 2.3) }
    for (let y = 0; y < C; y++) for (let x = 0; x < W; x++) { const d = x - h.cx, X = d > 34 ? W - 1 - x : x; if ((y >= h.cut[0] && X < h.cut[1]) || round(y, Math.abs(d))) continue; const s = (y * info.width + X) * 4; data.copy(face, (y * W + x) * 4, s, s + 4) }
    smooth(face, W, C + 4)
    await sharp(face, { raw: { width: W, height: C + 4, channels: 4 } }).webp({ quality: 92, alphaQuality: 95 }).toFile(`${dir}/face-${id}.webp`)
  }))
  // Ubin dicerminkan dua arah supaya sambungannya tidak terlihat.
  await Promise.all(Object.entries(CLOTH).map(async ([id, [left, top, width, height]]) => {
    const t = await sharp(`${dir}/${id}.webp`).extract({ left, top, width, height }).flatten({ background: '#2a2526' }).png().toBuffer(), f = await sharp(t).flop().png().toBuffer(), v = await sharp(t).flip().png().toBuffer(), b = await sharp(t).flip().flop().png().toBuffer()
    await sharp({ create: { width: width * 2, height: height * 2, channels: 3, background: '#000' } }).composite([{ input: t, left: 0, top: 0 }, { input: f, left: width, top: 0 }, { input: v, left: 0, top: height }, { input: b, left: width, top: height }]).webp({ quality: 92 }).toFile(`${dir}/kain-${id}.webp`)
  }))
  await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><path fill="#f4f1ea" d="M0 0h16v16H0z"/><path fill="#26222a" d="M0 0h8v8H0zM8 8h8v8H8z"/></svg>')).webp({ lossless: true }).toFile(`${dir}/kain-barong.webp`)
}
