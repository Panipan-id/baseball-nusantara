// Tulisan kecil pada papan stadion yang di gambar asalnya tidak terbaca, digambar ulang. Koordinat memakai lebar 2400 piksel.
const T = (x, y, w, h, bg, fg, size, text, extra = '') => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" fill="${bg}"/><text x="${x}" y="${y + size * 0.36}" font-family="Arial Narrow, Arial, sans-serif" font-weight="700" font-size="${size}" text-anchor="middle" fill="${fg}" ${extra}>${text}</text>`
const BOLA = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff8ea"/><g fill="none" stroke="#c8202c" stroke-width="${r * 0.11}" stroke-linecap="round"><path d="M${x - r * 0.68} ${y - r * 0.68}q${r * 0.5} ${r * 0.68} 0 ${r * 1.36}M${x + r * 0.68} ${y - r * 0.68}q${-r * 0.5} ${r * 0.68} 0 ${r * 1.36}"/></g>`
const wrap = (s) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1665">${s}</svg>`)
export const SIGNS = {
  gelora: wrap(T(1201, 573, 200, 18, '#16202e', '#f4f1ea', 14, 'STADION BISBOL NUSANTARA') + T(1371, 667, 82, 44, '#be1f28', '#f7eee6', 17, '') + `<g font-family="Arial Narrow, Arial, sans-serif" font-weight="700" text-anchor="middle" fill="#f7eee6"><text x="1371" y="664" font-size="19">PESONA</text><text x="1371" y="683" font-size="16">INDONESIA</text></g>`),
  'nasional-siang': wrap(T(1145, 443, 204, 24, '#b3202a', '#f7eee6', 19, 'LIGA BISBOL INDONESIA', 'font-style="italic"')),
  candi: wrap(T(1197, 643, 166, 18, '#59544a', '#cdb88e', 14.5, 'LIGA BISBOL INDONESIA')),
  festival: wrap(T(1200, 535, 160, 17, '#8f1f26', '#f6dcc0', 14, 'LIGA BISBOL INDONESIA')),
  'nasional-malam': wrap(`<rect x="1345" y="571" width="101" height="65" fill="#17365f"/>` + BOLA(1395, 603, 25) + T(1395, 538, 98, 38, '#17365f', '#f4f1ea', 16, 'NUSANTARA')),
}
