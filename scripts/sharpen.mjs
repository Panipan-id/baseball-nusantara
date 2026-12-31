// Menajamkan ilustrasi kecil: diperbesar, garisnya dihaluskan searah goresan, lalu tepinya dipertegas.
// Filter kejut koheren (Weickert): arah garis dibaca dari tensor struktur, sehingga gerigi hilang tanpa mengubah gambarnya.
import sharp from 'sharp'
import { Worker, isMainThread, parentPort } from 'node:worker_threads'
import { availableParallelism } from 'node:os'

const kernel = (s) => { const r = Math.ceil(s * 2.5), k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * s * s))), t = k.reduce((a, b) => a + b); return k.map((v) => v / t) }
function blur(a, w, h, s) {
  const k = kernel(s), r = k.length >> 1, t = new Float32Array(a.length), o = new Float32Array(a.length)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let i = -r; i <= r; i++) v += k[i + r] * a[y * w + Math.max(0, Math.min(w - 1, x + i))]; t[y * w + x] = v }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let i = -r; i <= r; i++) v += k[i + r] * t[Math.max(0, Math.min(h - 1, y + i)) * w + x]; o[y * w + x] = v }
  return o
}
const minmod = (a, b) => (a * b <= 0 ? 0 : Math.abs(a) < Math.abs(b) ? a : b)
export function shock(ch, w, h, { steps = 12, dt = 0.4, sigma = 1.6, rho = 3 } = {}) {
  let u = ch.map((c) => Float32Array.from(c))
  for (let n = 0; n < steps; n++) {
    const v = u.map((c) => blur(c, w, h, sigma)), N = w * h, xx = new Float32Array(N), xy = new Float32Array(N), yy = new Float32Array(N)
    for (const c of v) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, gx = (c[i + 1] - c[i - 1]) / 2, gy = (c[i + w] - c[i - w]) / 2; xx[i] += gx * gx; xy[i] += gx * gy; yy[i] += gy * gy }
    const [a, b, d] = [xx, xy, yy].map((m) => blur(m, w, h, rho)), next = u.map((c) => Float32Array.from(c))
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, th = 0.5 * Math.atan2(2 * b[i], a[i] - d[i]), c = Math.cos(th), s = Math.sin(th)
      for (let k = 0; k < u.length; k++) {
        const q = v[k], p = u[k], ww = c * c * (q[i + 1] - 2 * q[i] + q[i - 1]) + s * s * (q[i + w] - 2 * q[i] + q[i - w]) + (c * s * (q[i + w + 1] - q[i + w - 1] - q[i - w + 1] + q[i - w - 1])) / 2
        const gx = minmod(p[i + 1] - p[i], p[i] - p[i - 1]), gy = minmod(p[i + w] - p[i], p[i] - p[i - w])
        next[k][i] = p[i] - dt * Math.max(-1, Math.min(1, ww / 0.35)) * Math.hypot(gx, gy)
      }
    }
    u = next
  }
  return u
}
/** Tutup lubang kecil di dalam gambar yang ikut terbuang saat latarnya dihapus. */
function fill(al, w, h, max) {
  const seen = new Uint8Array(w * h)
  for (let s = 0; s < w * h; s++) { if (seen[s] || al[s] >= 128) continue; const q = [s], got = []; seen[s] = 1; let edge = false; while (q.length) { const i = q.pop(), x = i % w; got.push(i); if (!x || x === w - 1 || i < w || i >= w * h - w) edge = true; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && !seen[j] && al[j] < 128) { seen[j] = 1; q.push(j) } } if (!edge && got.length <= max) for (const i of got) al[i] = 255 }
}
/**
 * `buf` RGBA sumber. Diolah pada `up` kali ukuran asal, lalu disimpan pada `out` kali.
 * Warna di luar gambar diisi tinta terdekat supaya tepinya tidak tercampur warna latar.
 */
export async function sharpen(buf, w0, h0, { up = 5, out = 3.5, hole = 40, trim = 0.56, opaque = false, asli = null, ...opt } = {}) {
  const pad = 3, w1 = w0 + pad * 2, h1 = h0 + pad * 2, N1 = w1 * h1, al = new Uint8Array(N1), rgb = Buffer.alloc(N1 * 3), known = new Uint8Array(N1)
  for (let y = 0; y < h0; y++) for (let x = 0; x < w0; x++) { const i = (y + pad) * w1 + x + pad, k = (y * w0 + x) * 4; al[i] = opaque ? 255 : buf[k + 3]; if (al[i] >= 128) { known[i] = 1; buf.copy(rgb, i * 3, k, k + 3) } }
  if (!opaque) fill(al, w1, h1, hole)
  // Bagian dalam memakai warna lembar asli; penggelapan tepi hasil penghapusan latar hanya berlaku di garis luar.
  if (asli) for (let y = 0; y < h0; y++) for (let x = 0; x < w0; x++) { const i = (y + pad) * w1 + x + pad; if ([0, 1, -1, w1, -w1].every((d) => al[i + d] >= 128)) { known[i] = 1; for (let c = 0; c < 3; c++) rgb[i * 3 + c] = asli[(y * w0 + x) * 4 + c] } }
  for (let pass = 0; pass < 24; pass++) { const add = []; for (let i = 0; i < N1; i++) { if (known[i]) continue; const x = i % w1; let n = 0, r = 0, g = 0, b = 0; for (const j of [x ? i - 1 : -1, x < w1 - 1 ? i + 1 : -1, i - w1, i + w1]) if (j >= 0 && j < N1 && known[j]) { n++; r += rgb[j * 3]; g += rgb[j * 3 + 1]; b += rgb[j * 3 + 2] } if (n) add.push([i, r / n, g / n, b / n]) } for (const [i, r, g, b] of add) { known[i] = 1; rgb[i * 3] = r; rgb[i * 3 + 1] = g; rgb[i * 3 + 2] = b } if (!add.length) break }
  const W = w1 * up, H = h1 * up, big = await sharp(rgb, { raw: { width: w1, height: h1, channels: 3 } }).resize(W, H, { kernel: 'mitchell' }).raw().toBuffer(), N = W * H
  const ch = [0, 1, 2].map((c) => { const a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = big[i * 3 + c]; return a }), u = shock(ch, W, H, opt)
  const soft = await sharp(Buffer.from(al), { raw: { width: w1, height: h1, channels: 1 } }).resize(W, H, { kernel: 'cubic' }).toColourspace('b-w').raw().toBuffer(), m = blur(Float32Array.from(soft), W, H, up * 0.95)
  const px = Buffer.alloc(N * 4)
  for (let i = 0; i < N; i++) { for (let c = 0; c < 3; c++) px[i * 4 + c] = Math.max(0, Math.min(255, u[c][i])); px[i * 4 + 3] = opaque ? 255 : Math.max(0, Math.min(255, (m[i] - 255 * trim) * 3 + 128)) }
  const cut = Math.round(pad * out), im = await sharp(px, { raw: { width: W, height: H, channels: 4 } }).resize(Math.round(w1 * out), Math.round(h1 * out), { kernel: 'lanczos3' }).png().toBuffer(), meta = { w: Math.round(w1 * out), h: Math.round(h1 * out) }
  return opaque ? (await sharp(im).extract({ left: cut, top: cut, width: meta.w - cut * 2, height: meta.h - cut * 2 }).png().toBuffer()) : (await sharp(im).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 }).png().toBuffer())
}

/** Tiap tugas `{ buf, w, h, opt, file, quality, overlay }` dikerjakan di inti prosesor lain lalu disimpan sebagai webp. */
export async function sharpenAll(jobs) {
  const list = [...jobs], n = Math.min(list.length, Math.max(1, availableParallelism() - 2))
  await Promise.all(Array.from({ length: n }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url)), next = () => { const j = list.shift(); if (j) w.postMessage(j); else w.terminate().then(ok) }
    w.on('message', next); w.on('error', no); next()
  })))
}
if (!isMainThread) parentPort.on('message', async (j) => { const opt = { ...j.opt, asli: j.opt?.asli && Buffer.from(j.opt.asli) }; await sharp(await sharpen(Buffer.from(j.buf), j.w, j.h, opt)).composite(j.overlay ? [{ input: Buffer.from(j.overlay) }] : []).webp({ quality: j.quality ?? 88, alphaQuality: 95 }).toFile(j.file); parentPort.postMessage('ok') })
