// 32 rekan setim. Badan memakai lapisan Timnas yang diwarnai ulang; kepala, rambut, dan ikat kepala digambar vektor di sini.
// Koordinat sama dengan scripts/wardrobe.mjs: kanvas 864x1152, sumbu kepala x=388, dagu y=632.
import { PATTERN, INK, P, F, L, E, G, both, range, clip, u, bat, tape, backHair, wrap } from './wardrobe.mjs'
import { dress, dye, poly, stack, svg } from './layers.mjs'

const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')
const dark = (c, k = 0.25) => mix(c, '#1a0818', k), light = (c, k = 0.25) => mix(c, '#ffffff', k)

// ---------- Kain tambahan ----------
const kawung = (id, bg, a, b) => (PATTERN[id] = `<pattern id="${id}" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="${bg}"/><g fill="${a}"><ellipse cx="15" cy="15" rx="13" ry="7" transform="rotate(45 15 15)"/><ellipse cx="45" cy="15" rx="13" ry="7" transform="rotate(-45 45 15)"/><ellipse cx="15" cy="45" rx="13" ry="7" transform="rotate(-45 15 45)"/><ellipse cx="45" cy="45" rx="13" ry="7" transform="rotate(45 45 45)"/></g><circle cx="30" cy="30" r="5" fill="${b}"/><circle cx="0" cy="0" r="5" fill="${b}"/><circle cx="60" cy="0" r="5" fill="${b}"/><circle cx="0" cy="60" r="5" fill="${b}"/><circle cx="60" cy="60" r="5" fill="${b}"/></pattern>`)
const sulur = (id, bg, a) => (PATTERN[id] = `<pattern id="${id}" width="66" height="66" patternUnits="userSpaceOnUse"><rect width="66" height="66" fill="${bg}"/><path d="M6 30c0-20 26-20 24-3-2 11-17 9-15 0M60 38c0 20-26 20-24 3 2-11 17-9 15 0M40 8q12 2 12 14M14 50q0 10 12 10" fill="none" stroke="${a}" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="12" r="4" fill="${a}"/><circle cx="10" cy="56" r="4" fill="${a}"/></pattern>`)
const garis = (id, bg, a, w = 26) => (PATTERN[id] = `<pattern id="${id}" width="${w}" height="40" patternUnits="userSpaceOnUse"><rect width="${w}" height="40" fill="${bg}"/><rect x="${w / 2 - 2}" width="4" height="40" fill="${a}"/></pattern>`)
kawung('kmerah', '#a82a34', '#f3d9cf', '#f0b63c'); kawung('kemas', '#d99a2b', '#f6d477', '#7a4720'); kawung('ktoska', '#1c7fb0', '#bfe6f2', '#ffffff'); kawung('kcokelat', '#4a2812', '#b9783c', '#e8b866'); kawung('kbiru', '#2a3f78', '#8fa6d8', '#e8c48a')
sulur('sjingga', '#ee8420', '#ffc27a'); sulur('sbiru', '#2f7fd0', '#cfe9ff'); sulur('skuning', '#f2efe6', '#e8b52c'); sulur('smerah', '#f6efe8', '#c8242b'); sulur('siket', '#8a4f28', '#e8b98a'); sulur('sukir', '#a8683a', '#5f3618')
garis('gmerah', '#f8f4ef', '#d8505a'); garis('gbiru', '#3f86d8', '#dcecff', 22)
PATTERN.anyam = `<pattern id="anyam" width="40" height="28" patternUnits="userSpaceOnUse"><rect width="40" height="28" fill="#d9a860"/><path d="M0 14l10-10 10 10 10-10 10 10M0 26l10-10 10 10 10-10 10 10" fill="none" stroke="#8a3a24" stroke-width="4"/><circle cx="10" cy="14" r="2.500" fill="#fff3d0"/><circle cx="30" cy="14" r="2.500" fill="#fff3d0"/></pattern>`

// ---------- Wajah ----------
const FACE_D = 'M252 400 C246 470 250 530 270 566 C296 612 344 634 388 634 C432 634 480 612 506 566 C526 530 530 470 524 400 C500 300 276 300 252 400 Z'
const ear = (s) => both(P('M262 484 C240 468 214 482 214 514 C214 544 236 566 264 562 Z', s, 11) + F('M250 498 C236 494 228 504 230 520 C232 536 242 546 252 548 Z', dark(s, 0.24)) + L('M252 512 C242 508 238 520 246 532', INK, 5))
const head = (s) => ear(s) + clip(FACE_D, s, F('M250 300 H526 V404 C480 376 296 376 250 404 Z M524 400 C522 520 500 596 388 624 C300 610 262 560 254 470 L240 660 H540 V400 Z', dark(s, 0.2)) + E(334, 604, 0, 0, s, 0), 12)
/** Bentuk mata kiri; sudut luar di x negatif: [y luar, y dalam, atas luar, atas dalam, bawah, tinggi iris]. */
const EYE = { buka: [0, 4, -48, -40, 42, 26], galak: [-14, 14, -46, -16, 42, 26], kantuk: [-2, 0, -14, -14, 40, 24], sipit: [-10, 10, -34, -14, 24, 19], bulat: [0, 0, -62, -62, 58, 20], tajam: [-6, 12, -32, -6, 34, 23] }
let n = 0
function eyes(kind, iris, o = {}) {
  const [a, b, t1, t2, bt, ir] = EYE[kind], look = o.look ?? 0
  return [-1, 1].map((s) => {
    const id = `m${n++}`, d = `M-40 ${a} C-30 ${t1} 18 ${t2} 38 ${b} C30 ${bt} -26 ${bt} -40 ${a} Z`, x = 388 + s * 66
    const inner = G(`translate(${x} 508) scale(${s === -1 ? 1 : -1} 1)`, `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="#fff"/><g clip-path="url(#${id})">${E(4 + look * (s === -1 ? 1 : -1), kind === 'kantuk' ? 8 : 2, ir * 0.82, ir, iris, 5)}${E(4 + look * (s === -1 ? 1 : -1), kind === 'kantuk' ? 8 : 2, ir * 0.4, ir * 0.48, '#120a0c', 0)}${F('M-44-60 H44 V-6 C20-26 -20-26 -44 -4 Z', '#1a0818', 0.16)}</g>${kind === 'bulat' ? `<path d="${d}" fill="none" stroke="${INK}" stroke-width="7"/>` : L(`M-40 ${a} C-30 ${t1} 18 ${t2} 38 ${b}`, INK, 13) + L(`M-40 ${a} C-38 ${a + 12} -34 ${a + 18} -32 ${a + 22}`, INK, 6)}${o.bulu ? L(`M-38 ${a - 4} l-18-10 M-30 ${a - 18} l-14-14`, INK, 7) : ''}${o.kantung ? L(`M-26 ${bt - 2} Q0 ${bt + 12} 26 ${bt - 4}`, '#1a0818', 5, 0.55) : ''}`)
    return inner + E(x - 6 + look, (kind === 'kantuk' ? 510 : 499), 6.5, 7, '#fff', 0)
  }).join('')
}
/** [y luar, y tengah, y dalam, tebal]. */
const BROW = { galak: [452, 436, 474, 17], datar: [452, 442, 452, 15], naik: [446, 420, 440, 13], sedih: [462, 438, 434, 12], tebal: [450, 430, 468, 27], tipis: [452, 432, 456, 8] }
const brows = (k, c) => { const [a, m, b, w] = BROW[k]; return both(P(`M276 ${a} C296 ${m - w / 3} 330 ${m} 362 ${b - w / 2} L358 ${b + w / 2} C330 ${m + w} 300 ${m + w * 0.9} 276 ${a} Z`, c, 5)) }
const NOSE = { kecil: () => L('M384 540 q-9 10 2 16', INK, 5), lebar: (s) => L('M368 552 C362 570 382 572 388 566 C394 572 414 570 408 552', INK, 6) + F('M372 556 q16 14 32 0 l-4 8 q-12 6-24 0z', dark(s, 0.3), 0.7), titik: () => E(380, 556, 3, 4, INK, 0) + E(396, 556, 3, 4, INK, 0) }
const MOUTH = {
  cemberut: () => L('M360 596 Q388 580 416 596', INK, 7), datar: () => L('M362 592 H414', INK, 7), senyum: () => L('M354 584 Q388 608 422 584', INK, 7) + L('M350 580 l8 6 M426 580 l-8 6', INK, 5), miring: () => L('M362 596 Q396 600 422 582', INK, 7) + L('M420 576 q8 4 6 12', INK, 5),
  gigi: () => P('M340 578 C370 590 406 590 436 578 C432 612 412 620 388 620 C364 620 344 612 340 578 Z', '#fffdf6', 7) + L('M348 598 H428 M366 588 V614 M388 590 V618 M410 588 V614', '#b9aeb0', 3), geram: () => P('M352 584 H424 Q432 600 424 608 H352 Q344 600 352 584 Z', '#fffdf6', 7) + L('M352 596 H424 M370 586 V606 M388 586 V606 M406 586 V606', '#a89ca0', 3),
  tawa: () => P('M346 578 C372 588 404 588 430 578 C428 610 410 622 388 622 C366 622 348 610 346 578 Z', '#7a1f26', 7) + F('M356 584 C376 591 400 591 420 584 L416 594 C400 600 376 600 360 594 Z', '#fff') + F('M366 612 q22-16 44 0 q-22 12-44 0z', '#e8707a'),
  bibir: () => P('M362 592 C374 580 384 586 388 588 C392 586 402 580 414 592 C402 610 374 610 362 592 Z', '#b5604a', 5) + L('M366 592 Q388 596 410 592', INK, 4), manis: () => P('M366 588 C378 580 384 584 388 586 C392 584 398 580 410 588 C402 602 374 602 366 588 Z', '#d8505f', 5),
}
const BEARD = {
  kumis: (c) => P('M388 566 C362 550 334 560 322 590 C340 602 370 598 388 584 C406 598 436 602 454 590 C442 560 414 550 388 566 Z', c, 6),
  tipis: () => F('M262 548 C286 600 336 628 388 628 C440 628 490 600 514 548 C500 566 470 574 446 566 C420 556 356 556 330 566 C306 574 276 566 262 548 Z', '#1a1016', 0.28),
  janggut: (c) => P('M364 612 C372 604 404 604 412 612 C414 630 402 640 388 640 C374 640 362 630 364 612 Z', c, 6),
  lebat: (c) => P('M262 540 C274 604 330 638 388 640 C446 638 502 604 514 540 C492 566 462 574 436 566 C420 556 404 560 388 566 C372 560 356 556 340 566 C314 574 284 566 262 540 Z', c, 7) + F('M356 580 Q388 572 420 580 Q418 606 388 608 Q358 606 356 580 Z', '#7a4636'),
}
const EXTRA = { coreng: both(F('M268 552 l50 8-48 10zM274 578 l44 4-38 14z', '#5a1f1a', 0.75)), bintik: both(range(3, (i) => E(296 + i * 15, 562 + (i % 2) * 9, 3.5, 3.5, '#8a4a30', 0))), rona: both(E(296, 564, 21, 12, '#f0706a', 0).replace('/>', ' opacity=".45"/>')), luka: L('M470 440 L484 560 M464 480 l28-6 M468 520 l28-6', '#7a3a30', 6) }

// ---------- Rambut dan penutup kepala: tiap fungsi mengembalikan [di belakang wajah, di depan wajah] ----------
const sides = (c) => both(P('M206 380 C204 430 214 470 230 486 L258 500 C254 466 258 446 270 428 L274 380 Z', c, 9))
const lights = (c, y = 0) => L(`M250 ${270 + y} C276 ${232 + y} 316 ${212 + y} 352 ${206 + y}`, light(c, 0.32), 10, 0.75) + L(`M238 ${306 + y} l14-20`, light(c, 0.32), 10, 0.6)
const TOP = 'M204 412 C172 262 262 178 388 178 C514 178 604 262 572 412 C510 372 266 372 204 412 Z'
const dome = (c, inner = '') => clip(TOP, c, F('M480 170 C590 240 610 340 570 430 L530 390 C560 300 530 220 480 170 Z', '#1a0818', 0.3) + inner)
const spikes = (c, k = 1) => P(`M206 400 C190 350 186 320 196 280 L172 262 212 240 206 196 252 204 262 ${150 / k} 306 176 336 ${112 / k} 366 156 412 ${98 / k} 430 152 482 ${118 / k} 486 172 540 164 534 214 584 226 566 262 600 290 580 316 C586 350 582 376 570 400 C510 364 266 364 206 400 Z`, c, 12) + L('M262 262 L300 208 M330 234 L352 176 M408 226 L420 166 M476 240 L492 194 M526 276 L548 236', light(c, 0.3), 8, 0.7)
const ball = (cx, cy, rx, ry, r, k, c) => { const pts = Array.from({ length: k }, (_, i) => { const a = (i / k) * Math.PI * 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] }); return pts.map(([x, y]) => E(x, y, r, r, c, 24)).join('') + pts.map(([x, y]) => E(x, y, r, r, c, 0)).join('') + E(cx, cy, rx, ry, c, 0) }
const curls = (c, pts) => pts.map(([x, y, r]) => L(`M${x - r} ${y} a${r} ${r} 0 1 1 ${r * 1.5} ${r * 0.7}`, light(c, 0.24), 7, 0.75)).join('')
const BAND = 'M196 350 C256 308 520 308 580 350 L576 428 C516 384 260 384 200 428 Z'
const band = (fill, back, inner = '', tail = '') => (tail ? (back ? both(P('M396 392 C420 400 440 440 446 500 L424 486 410 510 C404 470 392 430 380 404 Z', tail, 9)) : P('M570 372 C610 356 650 360 684 384 L662 400 680 424 C640 424 600 412 572 398 Z', tail, 10) + P('M572 388 C604 404 632 440 640 486 L616 474 600 498 C590 456 578 424 564 406 Z', dark(tail, 0.18), 10)) : '') + clip(BAND, fill, inner + F('M500 310 C560 320 600 350 580 430 L530 400 C550 370 540 330 500 310 Z', '#1a0818', 0.2)) + (tail && back ? E(388, 380, 24, 20, tail, 9) : tail ? E(572, 384, 17, 20, tail, 9) : '')
const merahPutih = (back) => band('#f7f4ef', back, F('M190 290 H590 V396 C520 346 256 346 190 396 Z', '#d2222c'), '#d2222c')
const garuda = (x, y, k = 1) => { const w = (t) => G(t, P('M6-10 L18-34 26-20 40-46 46-28 62-50 64-22 C62 0 40 16 8 18 Z', 'url(#emas)', 5) + L('M22-14 L24 8 M42-24 L38 4', '#8a5210', 4)); return G(`translate(${x} ${y}) scale(${k})`, w('') + w('scale(-1 1)') + P('M-14 14 L-20 42 0 50 20 42 14 14 Z', 'url(#emas)', 5) + P('M-15-14 C-15-26 -12-34 -2-42 C8-46 16-40 20-34 L10-32 C14-26 15-20 15-14 V8 C15 18 8 24 0 28 C-8 24 -15 18 -15 8 Z', 'url(#emas)', 5) + P('M-9-8 H9 V6 C9 13 4 17 0 19 C-4 17 -9 13 -9 6 Z', '#c8242b', 4)) }
const IDN = L('M322 262 V326 M350 262 V326 M350 262 C392 260 392 328 350 326 M408 326 V262 L446 326 V262', '#c8242b', 15)
const topi = (front, side, brim, mark) => (hair, back) => ['', (back ? backHair(hair, light(hair), 380) : sides(hair)) + E(388, 164, 20, 12, brim, 9)
  + clip('M202 420 C176 250 268 166 388 166 C508 166 600 250 574 420 C510 384 266 384 202 420 Z', back ? side : front, (back ? L('M388 166 V400', dark(side, 0.3), 6) : both(F('M190 160 H292 C256 230 246 320 252 440 H180 Z', side) + L('M292 166 C256 232 246 320 252 420', INK, 6))) + F('M490 166 C590 230 610 330 580 430 L536 400 C556 320 540 230 490 166 Z', '#1a0818', 0.2) + F('M300 196 C330 180 370 178 396 180 C350 190 318 204 296 232 Z', '#fff', back || front !== '#f7f4ef' ? 0.4 : 0))
  + (back ? P('M318 416 C318 350 458 350 458 416 C440 404 336 404 318 416 Z', hair, 10) + P('M206 392 C266 366 310 372 322 380 L322 418 C290 404 250 408 204 426 Z M570 392 C510 366 466 372 454 380 L454 418 C486 404 526 408 572 426 Z', brim, 9) + L('M322 404 Q388 392 454 404', brim, 14)
    : mark + P('M206 402 C250 344 526 344 570 402 C592 432 578 448 548 440 C480 410 296 410 228 440 C198 448 184 432 206 402 Z', brim, 12) + L('M240 402 C296 370 420 366 480 376', light(brim, 0.35), 8, 0.8))]
const peci = (hair, back) => ['', (back ? backHair(hair, light(hair), 370) : sides(hair)) + clip('M206 404 L230 214 C286 190 490 190 546 214 L570 404 C506 372 270 372 206 404 Z', '#2c2a31', F('M388 140 H600 V420 H388 Z', '#17151b', 0.6) + L('M388 190 V376', '#0f0d12', 7) + L('M250 236 L236 350', '#6d6873', 9, 0.7) + F('M230 214 C286 238 490 238 546 214 L546 180 H230 Z', '#46424d'), 13)]
const blangkon = (cloth, strap) => (hair, back) => ['', (back ? backHair(hair, light(hair), 380) : sides(hair)) + clip(TOP, u(cloth), F('M480 170 C590 240 610 340 570 430 L530 390 C560 300 530 220 480 170 Z', '#1a0818', 0.32)) + P('M212 286 C300 296 440 350 548 408 L574 408 C578 390 580 372 578 352 C470 300 340 246 240 236 Z', strap, 9) + P('M564 286 C476 296 336 350 228 408 L202 408 C198 390 196 372 198 352 C306 300 436 246 536 236 Z', strap, 9) + (back ? E(388, 400, 42, 26, u(cloth), 10) : P('M362 384 L388 430 414 384 Q388 372 362 384 Z', strap, 8))]
const iket = (cloth) => (hair, back) => [back ? '' : '', (back ? backHair(hair, light(hair), 380) : sides(hair)) + dome(hair, lights(hair, 10)) + P('M206 330 L228 52 C262 96 330 170 420 262 L360 340 Z', u(cloth), 12) + L('M236 100 C250 180 246 250 232 320', INK, 6, 0.6) + clip('M196 332 C300 262 420 300 580 330 L576 430 C516 386 260 386 200 430 Z', u(cloth), F('M500 300 H600 V440 H530 Z', '#1a0818', 0.24)) + P('M214 300 C330 280 470 340 584 398 L576 432 C460 390 330 350 200 372 Z', u(cloth), 9) + (back ? both(P('M388 400 C420 396 440 430 452 470 L420 462 C404 440 392 420 380 410 Z', u(cloth), 9)) + E(388, 398, 26, 22, u(cloth), 9) : P('M362 372 L388 422 414 376 Z', u(cloth), 8))]
const udeng = (fill, knot) => (hair, back) => ['', (back ? backHair(hair, light(hair), 380) : sides(hair)) + dome(hair) + clip('M196 424 C176 300 214 206 300 190 C340 184 366 214 388 262 C410 214 436 184 476 190 C562 206 600 300 580 424 C516 384 260 384 196 424 Z', fill, F('M480 190 C590 230 610 340 580 430 L530 396 C556 320 530 240 480 190 Z', '#1a0818', 0.22) + L('M386 340 C330 300 270 280 214 290 M386 350 C330 330 260 330 204 350 M390 340 C446 300 506 280 562 290 M390 350 C446 330 516 330 572 350 M388 330 C350 280 320 240 296 214 M388 330 C426 280 456 240 480 214', INK, 5, 0.55), 12) + (back ? both(P('M390 366 C430 356 462 384 470 430 L432 420 C416 400 400 388 384 384 Z', fill, 9)) : '') + E(388, 350, 30, 28, knot, 10) + L('M374 344 q14-12 28 0 M376 358 q12 8 24 0', INK, 5, 0.6)]
const peciBatik = (cloth) => (hair, back) => ['', (back ? backHair(hair, light(hair), 380) : sides(hair)) + clip('M204 416 L216 232 C260 160 516 160 560 232 L572 416 C510 376 266 376 204 416 Z', u(cloth), F('M490 170 H600 V430 H530 Z', '#1a0818', 0.28) + L('M216 250 C280 220 496 220 560 250', INK, 7, 0.7), 13) + (back ? '' : P('M362 378 C362 350 414 350 414 378 L388 412 Z', '#c8302c', 8))]
const capit = (cloth) => (hair, back) => ['', (back ? backHair(hair, light(hair), 380) : sides(hair)) + dome(hair, lights(hair)) + P('M198 420 L206 226 C270 246 340 290 388 330 C436 290 506 246 570 226 L578 420 C516 384 260 384 198 420 Z', u(cloth), 12) + L('M204 400 C300 340 360 340 388 346 M572 400 C476 340 416 340 388 346', INK, 6, 0.6) + (back ? E(388, 380, 30, 24, u(cloth), 9) : '')]
const cropBand = (mk) => (hair, back) => ['', (back ? backHair(hair, light(hair), 370) : sides(hair)) + dome(hair, lights(hair)) + mk(back)]
const spikeBand = (mk, k = 1) => (hair, back) => ['', (back ? backHair(hair, light(hair), 370) : sides(hair)) + spikes(hair, k) + mk(back)]
const HAT = {
  peci, idn: topi('#f7f4ef', '#d2222c', '#d2222c', IDN), putih: topi('#f7f4ef', '#d2222c', '#d2222c', garuda(388, 278, 1.05)), biru: topi('#2166cf', '#1b55b0', '#d2222c', garuda(388, 278, 1.05)),
  merahputih: cropBand(merahPutih), merah: cropBand((b) => band('#d2222c', b, L('M206 392 C300 350 460 350 560 380 M220 366 C300 336 420 336 520 350', '#8f151d', 6), '#d2222c')), anyam: cropBand((b) => band(u('anyam'), b)), elang: spikeBand((b) => band('#27345e', b) + (b ? '' : garuda(388, 362, 0.8)), 1.1),
  jabrik: spikeBand(merahPutih, 1.15), blangkon: blangkon('batik', '#e0ad5c'), iketCokelat: iket('siket'), iketBiru: iket('kbiru'), udengMerah: udeng(u('kmerah'), u('kmerah')), udengPutih: udeng('#f6f1e2', '#ece4cd'), batikMerah: capit('kmerah'), batikCokelat: peciBatik('kcokelat'),
  afro: (c, back) => [ball(388, 310, 176, 160, 66, 15, c), back ? ball(388, 330, 150, 200, 58, 14, c) + curls(c, [[300, 250, 22], [420, 220, 24], [480, 330, 22], [330, 380, 24], [420, 440, 22]]) : both(E(240, 420, 40, 48, c, 11)) + ball(388, 318, 140, 44, 40, 14, c) + F('M220 200 H556 V340 H220 Z', c) + curls(c, [[290, 220, 22], [400, 180, 26], [500, 250, 22], [340, 300, 20], [460, 320, 20]])],
  ikal: (c, back) => [ball(388, 330, 184, 170, 50, 20, c), back ? ball(388, 360, 160, 200, 48, 18, c) + curls(c, range8()) : both(ball(232, 440, 20, 50, 34, 8, c)) + ball(388, 330, 150, 46, 34, 16, c) + F('M230 190 H546 V350 H230 Z', c) + curls(c, [[270, 240, 18], [340, 200, 20], [420, 210, 20], [500, 250, 18], [300, 310, 18], [380, 290, 20], [460, 320, 18]])],
  poni: (c, back) => [P('M520 210 C590 120 690 170 676 280 C672 350 690 392 720 420 C660 430 600 390 584 320 C570 270 548 250 520 240 Z', c, 13) + L('M600 190 C640 210 650 270 648 330', light(c, 0.35), 10, 0.7), back ? P('M196 420 C160 250 270 170 388 170 C506 170 616 250 580 420 C584 520 560 600 520 626 C460 650 316 650 256 626 C216 600 192 520 196 420 Z', c, 12) + L('M260 300 C240 400 246 500 280 590 M340 240 C316 380 326 500 350 610 M440 240 C462 380 452 500 428 610 M520 300 C538 400 530 500 498 590', light(c, 0.25), 8, 0.6) + E(540, 226, 20, 26, '#f7f4ef', 9)
    : P('M204 520 C160 330 230 170 400 172 C520 174 600 260 574 430 C566 480 550 500 536 506 C540 440 526 380 480 330 C450 420 370 480 280 500 C262 520 262 560 276 590 C234 586 212 560 204 520 Z', c, 12) + L('M244 420 C236 330 280 240 380 214 M300 440 C360 410 410 370 440 300', light(c, 0.35), 10, 0.75) + E(536, 224, 20, 26, '#f7f4ef', 9)],
  gondrong: (c, back) => [P('M196 330 C150 420 170 500 130 560 C190 590 240 580 266 540 L510 540 C536 580 586 590 646 560 C606 500 626 420 580 330 Z', c, 12), back ? P('M196 420 C160 250 270 150 388 150 C506 150 616 250 580 420 C590 500 600 540 620 570 C560 600 520 620 388 624 C256 620 216 600 156 570 C176 540 186 500 196 420 Z', c, 12) + L('M280 260 C250 380 256 480 230 570 M350 220 C330 380 340 500 330 610 M430 220 C450 380 440 500 450 610 M500 260 C526 380 520 480 546 570', light(c, 0.25), 8, 0.6) + merahPutih(true)
    : dome(c) + merahPutih(false) + both(P('M392 172 C280 150 180 230 190 400 C186 460 196 500 214 524 C250 500 262 450 266 410 C274 350 320 290 392 236 Z', c, 12)) + F('M376 180 H400 V232 L388 238 376 232 Z', c) + L('M388 178 V228', dark(c, 0.4), 6) + L('M236 330 C250 260 300 214 350 200 M540 330 C526 260 476 214 426 200', light(c, 0.3), 10, 0.7)],
  keriting: (c, back) => [ball(388, 350, 168, 130, 40, 20, c) + both(ball(228, 500, 14, 70, 32, 10, c)), back ? ball(388, 380, 148, 190, 44, 20, c) + curls(c, range8()) : ball(388, 306, 150, 74, 38, 20, c) + both(E(232, 440, 24, 30, c, 11)) + curls(c, [[260, 300, 18], [310, 250, 18], [370, 224, 18], [440, 230, 18], [500, 270, 18], [340, 320, 18], [420, 310, 18], [480, 340, 16], [290, 350, 16]])],
  api: (c, back) => ['', (back ? backHair(c, light(c), 370) : sides(c)) + P('M206 400 L150 200 C190 214 214 220 232 226 L226 120 C262 150 290 160 312 176 L348 96 C366 120 378 140 388 164 C398 140 410 120 428 96 L464 176 C486 160 514 150 550 120 L544 226 C562 220 586 214 626 200 L570 400 C510 364 266 364 206 400 Z', c, 13) + L('M200 250 L236 340 M262 190 L290 320 M350 160 L366 310 M426 160 L410 310 M514 190 L486 320 M576 250 L540 340', dark(c, 0.3), 8, 0.7) + merahPutih(back)],
}
function range8() { return [[270, 280, 20], [350, 240, 22], [440, 250, 22], [510, 310, 20], [300, 380, 22], [390, 350, 22], [470, 420, 22], [280, 490, 20], [370, 480, 22], [450, 540, 20]] }

// ---------- Pakaian ----------
const sq = (c) => `<rect width="864" height="1152" fill="${c}"/>`
const HEM = 'M270 790 C330 804 400 804 456 789 L453 838 C400 850 330 850 274 838 Z'
/** kain, warna manset, sabuk, celana, kaus kaki. */
const wear = (top, o = {}) => ({ cloth: sq(top) + (o.bahu ? F('M230 620 H570 V728 H230 Z', o.bahu) : '') + F('M246 672 L276 664 304 742 274 752 Z M440 752 L530 716 534 762 446 776 Z', o.manset ?? top) + F('M260 800 H470 V840 H260 Z', o.sabuk ?? '#2b2831') + F('M250 836 H480 V946 H250 Z', o.celana ?? '#f3f1ee') + F('M200 940 H560 V1110 H200 Z', o.kaus ?? '#f3f1ee'), arm: o.lengan && sq(o.lengan), text: o.teks, over: o.over ?? '' })
const lis = (c) => L('M334 654 C342 690 356 706 370 716 L364 794 M438 650 C414 690 386 700 370 716', c, 7)
const lencana = garuda(424, 706, 0.42)
const ritsleting = (c) => L('M378 690 C374 730 372 770 372 800', INK, 9) + L('M378 690 C374 730 372 770 372 800', c, 4)
const kerah = (c) => P('M330 652 C344 684 366 696 378 706 C394 692 424 674 440 648 L424 640 C404 664 360 664 348 642 Z', c, 8)
const keliman = (c) => P(HEM, c, 9)
const buka = (inner) => P('M344 650 C334 700 330 750 328 806 L412 806 C410 750 414 700 430 646 C404 676 370 676 344 650 Z', inner, 9)

// ---------- Barang di tangan ----------
const kayu = (fill, cap = '#c98f4c') => bat(u(fill), '', cap, '#8a5426', tape('#6b3f1a', '#3f230c'))
const ITEM = {
  polos: () => [kayu('kayu', '#d9a45c'), ''], ukir: () => [kayu('sukir'), ''], batikmerah: () => [bat(u('smerah'), '', '#c98f4c', '#8a5426', tape('#6b3f1a', '#3f230c')), ''],
  bola: () => [E(196, 540, 50, 50, '#fbf8f2', 11) + L('M164 506 C184 526 184 556 166 576 M228 506 C208 526 208 556 226 576', '#d2222c', 5) + F('M160 560 C180 590 220 590 240 556 C232 580 214 590 196 590 C180 590 166 578 160 560 Z', '#1a0818', 0.2), ''],
  botol: () => [G('rotate(-14 200 560)', P('M176 446 H222 V418 H176 Z', '#2f4a63', 9) + clip('M170 446 H228 C238 462 240 476 240 492 V610 H158 V492 C158 476 160 462 170 446 Z', '#bfe6f2', F('M150 494 H250 V620 H150 Z', '#6fdc3a') + F('M150 494 H250 V510 H150 Z', '#a8f26a') + F('M172 456 h12 v150 h-12z', '#fff', 0.6), 10)), ''],
}
const mitt = P('M462 838 C440 850 432 880 444 906 L452 930 C440 960 456 996 492 1000 C536 1006 566 976 566 930 C568 880 552 846 520 834 C500 828 478 830 462 838 Z', '#9a5f30', 11) + L('M484 850 C478 880 482 910 494 932 M512 846 C510 880 514 910 520 930 M540 862 C540 890 542 912 542 930', '#5a3114', 7) + L('M456 934 C486 956 526 958 560 936', '#5a3114', 8) + L('M452 900 C462 890 470 890 478 900', '#5a3114', 7) + F('M536 850 C566 880 574 950 530 992 C556 950 554 890 536 850 Z', '#1a0818', 0.25)

// ---------- Daftar pemain (urutan sama dengan LOOK_SKIN di src/data/players.ts) ----------
const HITAM = '#26232a', JAKET = '#2f2d34'
const p = (hat, hair, eye, iris, brow, nose, mouth, fit, item = null, o = {}) => ({ hat, hair, eye, iris, brow, nose, mouth, fit, item, ...o })
export const SQUAD = [
  p('peci', HITAM, 'kantuk', '#3a2018', 'tebal', 'lebar', 'datar', wear(JAKET, { lengan: JAKET, celana: '#2a272e', kaus: '#2a272e', over: buka(u('smerah')) + keliman(JAKET) }), null, { beard: ['tipis', 'janggut'] }),
  p('merahputih', '#1d1a1f', 'buka', '#5f9a34', 'naik', 'kecil', 'geram', wear('#1f8a4a', { manset: '#8fd0e8', over: P('M282 752 C330 764 400 764 450 750 L464 798 C400 812 330 812 268 798 Z', u('ktoska'), 8) + ritsleting('#f3f1ee') }), 'botol'),
  p('blangkon', '#2a2024', 'tajam', '#3a2a2a', 'tebal', 'lebar', 'datar', wear(u('kemas'), { lengan: u('kemas'), celana: '#4a3226', kaus: '#4a3226', over: kerah('#7a4720') + ritsleting('#7a4720') + keliman(u('kemas')) })),
  p('merah', '#211d22', 'galak', '#3a2018', 'galak', 'lebar', 'datar', wear('#d2222c', { manset: '#f3f1ee', teks: '#ffffff', over: '' }), 'ukir', { extra: 'coreng' }),
  p('idn', '#241a1b', 'tajam', '#2a1c18', 'tipis', 'kecil', 'cemberut', wear('#f3f1ee', { manset: '#27345e', over: lis('#27345e') }), 'polos'),
  p('batikMerah', '#26232a', 'kantuk', '#4a4038', 'tebal', 'lebar', 'geram', wear(JAKET, { lengan: JAKET, celana: '#2a272e', kaus: '#2a272e', over: ritsleting('#8a8590') + L('M288 744 C340 756 400 756 446 742', INK, 6) + keliman(JAKET) }), null, { kantung: 1 }),
  p('iketCokelat', '#241a18', 'buka', '#8a6a34', 'tebal', 'titik', 'cemberut', wear('#2f9a48', { manset: '#f3f1ee', over: lis('#ffffff') + lencana }), 'bola', { beard: ['janggut'] }),
  p('ikal', '#8f1d20', 'kantuk', '#3f68b8', 'sedih', 'kecil', 'datar', wear(JAKET, { bahu: '#ee7a22', lengan: JAKET, over: ritsleting('#f3f1ee') + keliman(JAKET) }), 'ukir', { kantung: 1 }),
  p('elang', '#25222a', 'tajam', '#4a2c1c', 'tebal', 'kecil', 'gigi', wear(u('sjingga'), { manset: '#ffd9a8', over: lis('#fff1dc') }), 'bola', { mitt: 1, beard: ['tipis'] }),
  p('putih', '#2a1c1a', 'galak', '#2a1c1a', 'tebal', 'lebar', 'geram', wear('#f3f1ee', { manset: '#d2222c', over: lis('#d2222c') + lencana }), 'bola', { extra: 'rona' }),
  p('anyam', '#1d1614', 'bulat', '#6a4a2a', 'naik', 'titik', 'bibir', wear('#2166cf', { lengan: '#2166cf', celana: '#f3f1ee', kaus: '#26232a', over: buka('#f3f1ee') }), 'bola', { look: 10 }),
  p('poni', '#c0272f', 'buka', '#8a3a2a', 'naik', 'kecil', 'manis', wear('#f3f1ee', { manset: '#d2222c', over: lis('#d2222c') + lencana }), 'botol', { bulu: 1, extra: 'rona', look: 6 }),
  p('biru', '#3a2418', 'kantuk', '#3f68b8', 'sedih', 'titik', 'tawa', wear('#2166cf', { lengan: '#2166cf', celana: '#ee7a22', kaus: '#ee7a22', over: L('M322 662 C306 700 300 740 288 790 M440 660 C448 700 450 740 456 780', '#ee9a5a', 7) + ritsleting('#f3f1ee') + keliman('#2166cf') }), 'botol'),
  p('jabrik', '#25222a', 'galak', '#2f62c0', 'galak', 'kecil', 'cemberut', wear('#2456b0', { lengan: '#2456b0', kaus: '#2456b0', over: kerah('#f3f1ee') }), null, { alis: '#b8862a', kantung: 1 }),
  p('afro', '#211e22', 'kantuk', '#5a3a26', 'sedih', 'lebar', 'senyum', wear(u('gbiru'), { manset: '#d2222c', celana: u('gbiru'), kaus: '#2456b0', over: lis('#ffffff') }), null, { kantung: 1 }),
  p('batikCokelat', '#2c1e19', 'kantuk', '#4a3a2a', 'galak', 'lebar', 'datar', wear('#1f6a92', { lengan: '#1f6a92', over: kerah('#d9a860') })),
  p('putih', '#2a1c1a', 'sipit', '#2a1c18', 'tipis', 'kecil', 'senyum', wear('#c8242b', { lengan: '#c8242b', celana: '#2f62b8', kaus: '#2f62b8', over: buka('#f7f4ef') }), 'ukir', { beard: ['tipis'] }),
  p('iketBiru', '#201c20', 'galak', '#3a2018', 'tebal', 'titik', 'datar', wear('#2166cf', { manset: '#f3f1ee', teks: '#ff8f8f', over: '' }), null, { beard: ['kumis'] }),
  p('gondrong', '#2b282d', 'buka', '#2f7fd8', 'tebal', 'titik', 'datar', wear('#2166cf', { manset: '#f3f1ee', over: lis('#f3f1ee') }), null, { mitt: 1 }),
  p('putih', '#4a2f20', 'sipit', '#5a7fb0', 'datar', 'kecil', 'cemberut', wear('#8f1d2c', { manset: '#f3f1ee', over: lis('#f3f1ee') + lencana }), 'botol'),
  p('blangkon', '#2a1c18', 'kantuk', '#4a5fc0', 'naik', 'kecil', 'senyum', wear('#22305c', { lengan: '#22305c', celana: '#2a272e', kaus: '#2a272e', over: ritsleting('#8fa6d8') + L('M288 744 C340 756 400 756 446 742', INK, 6) + keliman('#22305c') })),
  p('merahputih', '#25222a', 'buka', '#3f9aa8', 'tebal', 'kecil', 'senyum', wear('#ee7a22', { manset: '#26232a', kaus: '#26232a', over: lis('#fff1dc') + lencana }), 'bola'),
  p('keriting', '#5a3422', 'tajam', '#4a2c1c', 'tipis', 'lebar', 'miring', wear(u('skuning'), { manset: '#e8b52c', over: lis('#7a9a34') }), 'ukir', { extra: 'bintik' }),
  p('putih', '#33221c', 'bulat', '#4f9a4a', 'datar', 'kecil', 'miring', wear('#c8242b', { lengan: '#c8242b', kaus: '#26232a', over: buka('#f7f4ef') }), 'bola'),
  p('merahputih', '#2b2226', 'galak', '#8a5a34', 'galak', 'kecil', 'datar', wear(u('gmerah'), { manset: '#c8242b', lengan: '#a81f2a', over: kerah('#c8242b') }), 'batikmerah', { extra: 'rona' }),
  p('api', '#eeaa28', 'sipit', '#5a6a8a', 'galak', 'lebar', 'miring', wear(u('sbiru'), { lengan: u('sbiru'), over: ritsleting('#f3f1ee') }), 'botol', { alis: '#a8701a' }),
  p('putih', '#241a1b', 'tajam', '#241a18', 'tipis', 'kecil', 'cemberut', wear('#f3f1ee', { manset: '#8fc0e8', over: lis('#8fc0e8') + lencana }), null, { mitt: 1, beard: ['tipis'] }),
  p('anyam', '#1d1614', 'buka', '#5a3a26', 'tebal', 'lebar', 'gigi', wear('#1f8a4a', { manset: '#f3f1ee', kaus: '#26232a', over: lis('#ffffff') }), 'ukir'),
  p('peci', '#201c20', 'galak', '#3a2a22', 'tebal', 'lebar', 'datar', wear('#f3f1ee', { manset: '#8f1d2c', over: lis('#d2222c') + lencana }), null, { beard: ['kumis'] }),
  p('jabrik', '#25222a', 'kantuk', '#4a2c1c', 'naik', 'titik', 'tawa', wear(JAKET, { bahu: '#ee7a22', lengan: JAKET, over: ritsleting('#f3f1ee') + keliman(JAKET) }), 'bola', { beard: ['janggut'] }),
  p('udengMerah', '#2a1f20', 'bulat', '#5a9ab8', 'tebal', 'titik', 'senyum', wear(u('gmerah'), { manset: '#c8242b', lengan: '#a81f2a', over: kerah('#c8242b') }), null, { look: -6 }),
  p('udengPutih', '#1d1614', 'galak', '#3a2018', 'galak', 'lebar', 'datar', wear('#e8a922', { manset: '#2456b0', over: lis('#2456b0') }), 'polos'),
]
const face = (q, skin) => head(skin) + (q.beard ?? []).filter((b) => b === 'tipis').map((b) => BEARD[b]()).join('') + (q.extra ? EXTRA[q.extra] : '') + eyes(q.eye, q.iris, q) + brows(q.brow, q.alis ?? dark(q.hair, 0.35)) + NOSE[q.nose](skin) + (q.beard?.includes('kumis') ? '' : MOUTH[q.mouth]()) + (q.beard ?? []).filter((b) => b !== 'tipis').map((b) => BEARD[b](dark(q.hair, 0.2))).join('')
/** Kepala depan dan belakang sebagai lapisan kanvas acuan. */
export async function squadHeads(q, skin) {
  const [rear, front] = HAT[q.hat](q.hair, false), [r2, f2] = HAT[q.hat](q.hair, true)
  return { depan: await svg(rear + face(q, skin) + front), belakang: await svg(r2 + ear(skin) + P(FACE_D, dark(skin, 0.12), 12) + f2) }
}
/** Badan Timnas tanpa kepala, kepalan tangan dipertahankan. */
export const headless = (base) => poly(base, 'M0 0 H864 V637 H258 V560 H0 Z', false)
export async function squadFigure(L0, body, q, skin, heads, i) {
  const [behind] = q.item ? ITEM[q.item]() : [''], shoes = dye(L0.sepatu[i % 3 === 1 ? 'maung' : 'timnas'], i % 5 === 3 ? '#8f1d2c' : '#35323a', '#f3f1ee')
  return stack(...(await Promise.all([svg(behind || '<g/>'), dress(body, { ...q.fit, skin }), shoes, q.mitt ? svg(mitt) : null, heads.depan])))
}
