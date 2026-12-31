// Alat bantu: hapus latar biru lembar aset lalu kelompokkan komponen ke sprite terdekat.
import sharp from 'sharp'
export async function loadSheet(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { data, w: info.width, h: info.height }
}
/** Flood fill latar dari tepi. `isBg` memutuskan piksel latar berdasarkan r,g,b. */
export function keyOut(img, isBg, pocketBg, grow) {
  const { data, w, h } = img
  const bg = new Uint8Array(w * h)
  const stack = []
  const push = (i) => { if (!bg[i] && isBg(data[i * 4], data[i * 4 + 1], data[i * 4 + 2], (i / w) | 0, i % w)) { bg[i] = 1; stack.push(i) } }
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x) }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1) }
  while (stack.length) {
    const i = stack.pop(), x = i % w
    if (x > 0) push(i - 1)
    if (x < w - 1) push(i + 1)
    if (i >= w) push(i - w)
    if (i < w * (h - 1)) push(i + w)
  }
  if (pocketBg) for (let i = 0; i < w * h; i++) if (pocketBg(data[i * 4], data[i * 4 + 1], data[i * 4 + 2], (i / w) | 0, i % w)) { bg[i] = 1; if (grow?.((i / w) | 0)) stack.push(i) }
  // `grow`: celah latar di dalam gambar ikut dibersihkan sampai bertemu garis tokoh.
  while (stack.length) { const i = stack.pop(), x = i % w; if (x > 0) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < w * (h - 1)) push(i + w) }
  const out = Buffer.from(data)
  for (let i = 0; i < w * h; i++) {
    if (bg[i]) { out[i * 4 + 3] = 0; continue }
    // Haluskan tepi: piksel yang bersebelahan dengan latar dibuat setengah tembus dan digelapkan.
    const x = i % w
    let n = 0
    if (x > 0 && bg[i - 1]) n++
    if (x < w - 1 && bg[i + 1]) n++
    if (i >= w && bg[i - w]) n++
    if (i < w * (h - 1) && bg[i + w]) n++
    if (n) {
      out[i * 4 + 3] = n >= 3 ? 40 : n === 2 ? 130 : 190
      for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.round(out[i * 4 + c] * 0.35)
    }
  }
  return { data: out, w, h, bg }
}
/** Kelompokkan komponen terhubung ke pusat terdekat, hasilkan crop RGBA untuk tiap pusat. */
export function splitByCenters(keyed, centers, minArea = 12) {
  const { data, w, h, bg } = keyed
  const label = new Int32Array(w * h).fill(-1)
  const comps = []
  const st = []
  for (let s = 0; s < w * h; s++) {
    if (bg[s] || label[s] >= 0) continue
    const id = comps.length
    const c = { n: 0, sx: 0, sy: 0 }
    st.push(s); label[s] = id
    while (st.length) {
      const i = st.pop(), x = i % w, y = (i / w) | 0
      c.n++; c.sx += x; c.sy += y
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const X = x + dx, Y = y + dy
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue
        const j = Y * w + X
        if (!bg[j] && label[j] < 0) { label[j] = id; st.push(j) }
      }
    }
    comps.push(c)
  }
  const owner = comps.map((c) => {
    if (c.n < minArea) return -1
    let best = -1, bd = 1e9
    centers.forEach(([cx, cy], k) => { const d = Math.hypot(c.sx / c.n - cx, c.sy / c.n - cy); if (d < bd) { bd = d; best = k } })
    return best
  })
  return centers.map((_, k) => {
    let x0 = w, y0 = h, x1 = 0, y1 = 0
    for (let i = 0; i < w * h; i++) if (label[i] >= 0 && owner[label[i]] === k) {
      const x = i % w, y = (i / w) | 0
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y
    }
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1
    if (cw <= 0) return null
    const buf = Buffer.alloc(cw * ch * 4)
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const i = (y + y0) * w + x + x0
      if (label[i] >= 0 && owner[label[i]] === k) data.copy(buf, (y * cw + x) * 4, i * 4, i * 4 + 4)
    }
    return { buf, w: cw, h: ch, x0, y0 }
  })
}
