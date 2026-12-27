// Mengolah lembar gambar di art-source/ menjadi sprite siap pakai di public/assets/.
// Jalankan: npm run assets
import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'
import { rosterHeads } from './roster-heads.mjs'
import { heroBacks } from './hero-back.mjs'
import { loadSheet, keyOut, splitByCenters } from './sheet.mjs'

const OUT = 'public/assets'
const grid = (xs, ys) => ys.flatMap((y) => xs.map((x) => [x, y]))
const near = (R, G, B, tol) => (r, g, b) => Math.hypot(r - R, g - G, b - B) < tol
const manifest = {}

async function save(dir, name, buf, w, h, scale = 1) {
  await mkdir(`${OUT}/${dir}`, { recursive: true })
  let s = sharp(buf, { raw: { width: w, height: h, channels: 4 } })
  if (scale !== 1) s = s.resize({ width: Math.round(w * scale), kernel: 'lanczos3' })
  await s.webp({ quality: 88, alphaQuality: 95 }).toFile(`${OUT}/${dir}/${name}.webp`)
  ;(manifest[dir] ??= {})[name] = [w, h]
}

async function sheet({ file, bg, tol, dir, names, centers, extra, pocket, scale }) {
  const img = await loadSheet(`art-source/${file}.webp`)
  const [R, G, B] = bg
  const base = near(R, G, B, tol)
  const keyed = keyOut(img, extra ? (r, g, b, y, x) => base(r, g, b) || extra(r, g, b, y, x) : base, (r, g, b, y, x) => near(R, G, B, 9)(r, g, b) || !!pocket?.(r, g, b, y, x))
  const parts = splitByCenters(keyed, centers, 20)
  await Promise.all(parts.map((p, i) => p && names[i] && save(dir, names[i], p.buf, p.w, p.h, scale)))
  return parts
}

const HEROES = ['garuda', 'maung', 'batik', 'barong', 'komodo', 'betawi', 'gatotkaca', 'pocong', 'timnas', 'dayak', 'papua', 'silat']
const BATS = ['bat-garuda', 'bat-batik', 'bat-maung', 'bat-komodo', 'bat-megamendung', 'bat-bromo', 'bat-nusantara']

// Bayangan kaki dan celah di antara badan memakai biru latar yang lebih gelap.
// Kostum Betawi memang bermata dan bersarung biru, jadi hanya bagian kakinya yang dibersihkan.
const heroShade = (r, g, b, y, x) => !(x > 215 && x < 415 && y > 560 && y < 775) && r < 20 && b > 42 && b < 124 && b - r > 34 && g > b * 0.36 && g < b * 0.7
async function heroes() {
  await sheet({
    file: 2, bg: [0, 58, 104], tol: 26, dir: 'heroes', names: [...BATS, ...HEROES], scale: 1.6, extra: heroShade, pocket: heroShade,
    centers: [...[107, 211, 314, 417, 521, 624, 727].map((x) => [x, 150]), ...grid([125, 315, 510, 700], [410, 700, 1000])],
  })
  await heroBacks(`${OUT}/heroes`)
}

async function roster() {
  const names = Array.from({ length: 32 }, (_, i) => `p${String(i).padStart(2, '0')}`)
  const xs = [88, 240, 400, 552], ys = [115, 305, 500, 695, 885, 1085, 1285, 1475]
  await sheet({ file: 9, bg: [15, 37, 68], tol: 24,
    // Motif awan di latar baris atas dan bawah sedikit lebih terang dari biru dasarnya.
    extra: (r, g, b, y) => (y < 400 || y > 1150) && r < 62 && g < 92 && b < 125 && b - r > 20 && b >= g + 8, dir: 'roster', names, centers: grid(xs, ys), scale: 1.6 })
  manifest.heads = await rosterHeads(OUT)
}

const CITIES = ['jakarta', 'bandung', 'surabaya', 'bali', 'medan', 'yogyakarta', 'papua', 'semarang', 'makassar', 'palembang', 'aceh', 'samarinda', 'bogor', 'malang', 'banjarmasin', 'lombok', 'manado', 'labuanbajo', 'padang', 'solo', 'madura', 'pontianak', 'ambon', 'cirebon', 'bekasi', 'tangerang', 'jayapura', 'palu', 'pekanbaru', 'denpasar']

async function logos() {
  await sheet({ file: 14, bg: [15, 39, 71], tol: 20, dir: 'logos', names: CITIES, scale: 1.6, centers: grid([106, 266, 427, 588, 748, 909], [110, 300, 500, 695, 890]) })
}
async function badges() {
  const parts = await sheet({
    file: 12, bg: [15, 36, 64], tol: 20, dir: 'badges', scale: 1.3,
    names: ['pemula', 'divisi-a', null, 'divisi-aaa', 'liga-utama', 'pembukaan', 'rival', 'pascamusim', 'all-star', 'spesial', null, 'derbi'],
    centers: [[158, 150], [405, 150], [655, 155], [912, 150], [1172, 155], [168, 400], [415, 405], [665, 400], [920, 400], [1178, 400], [340, 650], [985, 640]],
  })
  // Dua regu All Star memakai lencana yang sama; regu Timur diberi rona biru agar mudah dibedakan.
  const a = parts[8], raw = { raw: { width: a.w, height: a.h, channels: 4 } }
  await save('logos', 'all-star-barat', a.buf, a.w, a.h, 1.2)
  await save('logos', 'all-star-timur', await sharp(a.buf, raw).modulate({ hue: 215 }).raw().toBuffer(), a.w, a.h, 1.2)
}
async function people() {
  await sheet({
    file: 11, bg: [0, 58, 104], tol: 24, dir: 'people', scale: 1.5,
    names: ['angkot', 'bus', null, null, null, 'sari-tunjuk', 'sari-senang', 'sari-sedih', 'sari-kaget', 'pelatih', null, 'pencatat', 'fan', null],
    centers: [[128, 115], [328, 125], [545, 135], [775, 110], [1015, 125], [165, 400], [430, 400], [705, 400], [1025, 400], [150, 715], [380, 715], [600, 715], [835, 730], [1045, 705]],
  })
}

/** Bersihkan benda/tulisan merek dari stadion dengan interpolasi antar tepi kiri-kanan. */
function patchRow(img, x0, y0, x1, y1) {
  const { data, w } = img
  const avg = (x, y) => { const o = [0, 0, 0]; let n = 0; for (let dx = -4; dx <= 4; dx++) for (let dy = -1; dy <= 1; dy++) { const i = ((y + dy) * w + x + dx) * 4; for (let c = 0; c < 3; c++) o[c] += data[i + c]; n++ } return o.map((v) => v / n) }
  for (let y = y0; y < y1; y++) {
    let L = avg(x0 - 6, y), R = avg(x1 + 6, y)
    // Jangan menyeret garis foul putih ke tengah tambalan; garisnya digambar ulang terpisah.
    const lum = (c) => c[0] + c[1] + c[2]
    if (lum(L) - lum(R) > 90 && L[2] > 150) L = R; else if (lum(R) - lum(L) > 90 && R[2] > 150) R = L
    for (let x = x0; x < x1; x++) { const t = (x - x0) / (x1 - x0), i = (y * w + x) * 4; for (let c = 0; c < 3; c++) data[i + c] = L[c] + (R[c] - L[c]) * t + (((x * 7 + y * 13) % 5) - 2) * 0.6 }
  }
}
function fillRect(img, x0, y0, x1, y1, rgb) { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * img.w + x) * 4; for (let c = 0; c < 3; c++) img.data[i + c] = rgb[c] } }

const STADIUMS = { 3: 'festival', 4: 'candi', 5: 'pelabuhan', 6: 'nasional-malam', 7: 'nasional-siang', 8: 'gelora' }
async function stadiums() {
  await mkdir(`${OUT}/stadiums`, { recursive: true })
  await Promise.all(Object.entries(STADIUMS).map(async ([f, name]) => {
    const img = await loadSheet(`art-source/${f}.webp`)
    if (name === 'festival') for (const r of [[318, 570, 418, 652], [440, 544, 530, 604], [572, 590, 640, 660], [670, 556, 762, 602], [758, 568, 828, 648]]) { patchRow(img, ...r) }
    if (name === 'festival') for (let x = 306; x < 416; x++) for (const X of [x, 1199 - x]) { const mid = 569 + x * 0.2115, t = 3 + x * 0.0045; for (let y = Math.floor(mid - t - 1); y <= mid + t + 1; y++) { const a = Math.max(0, Math.min(1, t + 0.5 - Math.abs(y - mid))), i = (y * img.w + X) * 4; for (let c = 0; c < 3; c++) img.data[i + c] = img.data[i + c] * (1 - a) + [246, 240, 228][c] * a } }
    if (name === 'nasional-siang') { fillRect(img, 655, 208, 699, 224, [235, 235, 235]); fillRect(img, 655, 237, 699, 254, [176, 30, 36]); fillRect(img, 655, 266, 699, 283, [235, 235, 235]); fillRect(img, 650, 297, 699, 313, [176, 30, 36]) }
    await sharp(img.data, { raw: { width: img.w, height: img.h, channels: 4 } }).removeAlpha().resize({ width: 1600, kernel: 'lanczos3' }).sharpen({ sigma: 0.7 }).webp({ quality: 84 }).toFile(`${OUT}/stadiums/${name}.webp`)
  }))
  // Lambang di rumput dipisahkan dari ilustrasi untuk kamera lapangan: [x, y, lebar, tinggi, gelap/terang, warna].
  await Promise.all(Object.entries({ candi: [440, 606, 720, 190, -1, [44, 104, 58]], festival: [296, 612, 1008, 172, 1, [178, 194, 104]], 'nasional-malam': [250, 616, 1100, 182, 1, [40, 184, 104]] }).map(async ([id, [left, top, width, height, sign, tint]]) => {
    const { data } = await sharp(`${OUT}/stadiums/${id}.webp`).extract({ left, top, width, height }).removeAlpha().raw().toBuffer({ resolveWithObject: true }), out = Buffer.alloc(width * height * 4)
    for (let y = 0; y < height; y++) {
      const lum = (x) => { const i = (y * width + x) * 3; return data[i] * 0.3 + data[i + 1] * 0.6 + data[i + 2] * 0.1 }, row = Array.from({ length: width }, (_, x) => lum(x)).sort((a, b) => a - b), base = row[Math.floor(width * (sign < 0 ? 0.72 : id === 'festival' ? 0.1 : 0.3))]
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 3, o = (y * width + x) * 4, dx = (x + left - 800) / 158, dy = (y + top - 692) / 38, soil = data[i] > data[i + 1] * 0.98 || dx * dx + dy * dy < 1
        const a = soil ? 0 : Math.max(0, Math.min(1, ((lum(x) - base) * sign - (id === 'festival' ? 19 : 7)) / 12)); out.set([...tint, Math.round(a * 235)], o)
      }
    }
    await sharp(out, { raw: { width, height, channels: 4 } }).resize(900, 360, { fit: 'fill' }).blur(0.6).webp({ quality: 88 }).toFile(`${OUT}/stadiums/rumput-${id}.webp`)
  }))
  await sharp('art-source/10.webp').webp({ quality: 82 }).toFile(`${OUT}/stadiums/ruang-latihan.webp`)
  // Gambar kecil untuk pemilih stadion.
  await mkdir(`${OUT}/thumbs`, { recursive: true })
  await Promise.all(Object.values(STADIUMS).map((n) => sharp(`${OUT}/stadiums/${n}.webp`).extract({ left: 170, top: 20, width: 1260, height: 630 }).resize(320).webp({ quality: 80 }).toFile(`${OUT}/thumbs/${n}.webp`)))
}

async function panels() {
  const img = await loadSheet('art-source/1.webp')
  const list = [['piala', 34, 142, 291], ['tos', 349, 349, 498], ['lari', 536, 556, 705], ['angkat', 736, 762, 911], ['suporter', 935, 968, 1118], ['juara', 1360, 1384, 1532]]
  await Promise.all(list.map(async ([name, top, frame, bottom]) => {
    const x0 = 99, w = 442, h = bottom - top, buf = Buffer.alloc(w * h * 4), bg = near(13, 36, 68, 34)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = ((y + top) * img.w + x + x0) * 4, o = (y * w + x) * 4
      img.data.copy(buf, o, i, i + 4)
      if (y + top < frame && bg(buf[o], buf[o + 1], buf[o + 2])) buf[o + 3] = 0
    }
    await save('panels', name, buf, w, h, 1.6)
  }))
}
/** Potret staf dari ilustrasi ruang latihan, dipotong persegi karena latarnya tidak polos. */
async function staff() {
  await mkdir(`${OUT}/people`, { recursive: true })
  await Promise.all([['staf-speed', 62, 322, 150], ['staf-power', 488, 312, 168], ['staf-contact', 1004, 370, 146], ['staf-gear', 768, 328, 160]].map(([n, left, top, size]) =>
    sharp('art-source/10.webp').extract({ left, top, width: size, height: size }).resize(240).webp({ quality: 86 }).toFile(`${OUT}/people/${n}.webp`)))
}
async function packs() {
  await mkdir(`${OUT}/packs`, { recursive: true })
  const k = keyOut(await loadSheet('art-source/13.webp'), near(0, 58, 104, 26))
  // Stiker bermerek di sudut kanan bawah ditutup gambar bola bisbol buatan sendiri.
  const seal = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="84" height="84"><circle cx="42" cy="42" r="37" fill="#fff8ea" stroke="#1d1526" stroke-width="5"/><g fill="none" stroke="#c8202c" stroke-width="3.4" stroke-linecap="round"><path d="M17 17q17 25 0 50M67 17q-17 25 0 50"/><path d="M19 27l9-3M24 38l9-1M24 49l9 2M19 59l8 4M65 27l-9-3M60 38l-9-1M60 49l-9 2M65 59l-8 4"/></g></svg>')
  await Promise.all([['daerah', 55, 54], ['provinsi', 329, 54], ['nasional', 602, 54], ['utama', 876, 54], ['heroes', 876, 458]].map(([n, x, y]) =>
    sharp(k.data, { raw: { width: k.w, height: k.h, channels: 4 } }).extract({ left: x, top: y, width: 232, height: 364 }).composite([{ input: seal, left: 146, top: 260 }]).webp({ quality: 86 }).toFile(`${OUT}/packs/${n}.webp`)))
}

/** Pelatih dipotong dari ilustrasi ruang latihan. Latar diisi dari tepi kotak sampai bertemu garis hitam tokoh. */
const COACHES = { lari: [52, 318, 164, 358], pukul: [264, 330, 166, 346], beban: [440, 310, 230, 366], lentur: [690, 324, 288, 352], taktik: [972, 375, 174, 305] }
/** Ambang gelap garis tepi per tokoh; kaus putih pelatih lari berbatas garis yang lebih tipis. */
const EDGE = { lari: 100 }
async function coaches() {
  const img = await loadSheet(`${OUT}/stadiums/ruang-latihan.webp`)
  await Promise.all(Object.entries(COACHES).map(async ([name, [x0, y0, w, h]]) => {
    const px = (x, y) => ((y + y0) * img.w + x + x0) * 4, bg = new Uint8Array(w * h), st = []
    const push = (x, y) => { if (x < 0 || y < 0 || x >= w || y >= h || bg[y * w + x]) return; const i = px(x, y), [r, g, b] = [img.data[i], img.data[i + 1], img.data[i + 2]]; if (Math.max(r, g, b) < (EDGE[name] ?? 62)) return; bg[y * w + x] = 1; st.push(x, y) }
    for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1) }
    for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y) }
    while (st.length) { const y = st.pop(), x = st.pop(); push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1) }
    // Buang garis latar yang tersisa: komponen terbesar adalah tokohnya.
    const lab = new Int32Array(w * h), size = [0]
    for (let s = 0; s < w * h; s++) { if (bg[s] || lab[s]) continue; const id = size.length; size.push(0); const q = [s]; lab[s] = id; while (q.length) { const i = q.pop(), x = i % w; size[id]++; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && !bg[j] && !lab[j]) { lab[j] = id; q.push(j) } } }
    const main = size.indexOf(Math.max(...size)), buf = Buffer.alloc(w * h * 4)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (lab[y * w + x] === main) { const k = px(x, y); if (name !== 'lentur' && img.data[k + 1] > img.data[k] + 45 && img.data[k + 1] > img.data[k + 2] + 30) continue; const o = (y * w + x) * 4; img.data.copy(buf, o, px(x, y), px(x, y) + 3); buf[o + 3] = 255 }
    await save('people', `coach-${name}`, buf, w, h)
  }))
}

await Promise.all([heroes(), roster(), logos(), badges(), people(), stadiums(), panels(), packs(), staff()])
await coaches()
await writeFile('src/data/asset-manifest.json', JSON.stringify({ heads: manifest.heads }, null, 0) + '\n')
console.log('Aset selesai:', Object.entries(manifest).map(([k, v]) => `${k} ${Object.keys(v).length}`).join(', '))
