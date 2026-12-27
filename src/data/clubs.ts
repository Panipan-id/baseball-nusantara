export interface Club { id: string; city: string; name: string; short: string; primary: string; secondary: string; stadium: string; logo: string }
/** Klub fiktif. Logo berasal dari lembar logo kota di art-source/14.webp. */
export const CLUBS: Club[] = [
  { id: 'jkt', city: 'Jakarta', name: 'Jakarta Garuda', short: 'JKT', primary: '#c8202c', secondary: '#ffffff', stadium: 'gelora', logo: 'jakarta' },
  { id: 'bdg', city: 'Bandung', name: 'Bandung Maung', short: 'BDG', primary: '#e07a18', secondary: '#23305e', stadium: 'festival', logo: 'bandung' },
  { id: 'sby', city: 'Surabaya', name: 'Surabaya Suro', short: 'SBY', primary: '#1f78b8', secondary: '#7ec850', stadium: 'pelabuhan', logo: 'surabaya' },
  { id: 'bali', city: 'Bali', name: 'Bali Barong', short: 'BAL', primary: '#8e1f4f', secondary: '#f2b632', stadium: 'candi', logo: 'bali' },
  { id: 'pap', city: 'Papua', name: 'Papua Cenderawasih', short: 'PAP', primary: '#e3ac1c', secondary: '#5b2d16', stadium: 'nasional-siang', logo: 'papua' },
  { id: 'mks', city: 'Makassar', name: 'Makassar Jago', short: 'MKS', primary: '#a32a1c', secondary: '#ffd166', stadium: 'pelabuhan', logo: 'makassar' },
  { id: 'plb', city: 'Palembang', name: 'Palembang Belida', short: 'PLB', primary: '#3e5f8a', secondary: '#e05a4e', stadium: 'nasional-malam', logo: 'palembang' },
  { id: 'ach', city: 'Aceh', name: 'Aceh Gajah Putih', short: 'ACH', primary: '#1d7a5a', secondary: '#f0d58a', stadium: 'candi', logo: 'aceh' },
]
const city = (id: string, name: string, short: string, primary: string, secondary: string, stadium: string, logo = name.split(' ')[0]!.toLowerCase()): Club => ({ id, city: name.split(' ')[0]!, name, short, primary, secondary, stadium, logo })
/** Kota lain dari lembar logo. Mereka ikut Piala Nusantara dan bisa dipilih sebagai lawan Laga Cepat. */
export const GUESTS: Club[] = [
  city('mdn', 'Medan Harimau', 'MDN', '#d9691a', '#2b2430', 'nasional-siang'), city('yog', 'Yogyakarta Pandawa', 'YOG', '#7a4a1e', '#f2c25a', 'candi'),
  city('smg', 'Semarang Warak', 'SMG', '#b8281e', '#f2b632', 'festival'), city('smd', 'Samarinda Pesut', 'SMD', '#3f8fc4', '#ffffff', 'pelabuhan'),
  city('bgr', 'Bogor Kijang', 'BGR', '#3f7d3a', '#f0d9a8', 'festival'), city('mlg', 'Malang Singo', 'MLG', '#1f4fa0', '#e8452f', 'nasional-siang'),
  city('bjm', 'Banjarmasin Bekantan', 'BJM', '#c07a2c', '#4a2a18', 'pelabuhan'), city('lbk', 'Lombok Kuda', 'LBK', '#a8452a', '#f0c27a', 'festival'),
  city('mnd', 'Manado Tarsius', 'MND', '#2f8fae', '#f4e3c0', 'pelabuhan'), { ...city('lbj', 'Labuan Bajo Komodo', 'LBJ', '#5c7d34', '#c8202c', 'pelabuhan', 'labuanbajo'), city: 'Labuan Bajo' },
  city('pdg', 'Padang Kerbau', 'PDG', '#7c2320', '#e0a93a', 'candi'), city('slo', 'Solo Ksatria', 'SLO', '#5a3417', '#f0b93a', 'candi'),
  city('mdr', 'Madura Karapan', 'MDR', '#c22a2a', '#ffffff', 'nasional-siang'), city('ptk', 'Pontianak Enggang', 'PTK', '#c99a1a', '#26222c', 'festival'),
  city('amb', 'Ambon Nuri', 'AMB', '#d2352c', '#2f8a4a', 'pelabuhan'), city('crb', 'Cirebon Paksi', 'CRB', '#2d6fa8', '#f0a63a', 'candi'),
  city('bks', 'Bekasi Lele', 'BKS', '#41617d', '#7fc4e8', 'nasional-malam'), city('tng', 'Tangerang Jawara', 'TNG', '#8a5a2a', '#f3dfb8', 'nasional-malam'),
  city('jyp', 'Jayapura Kasuari', 'JYP', '#23578f', '#f2b632', 'nasional-siang'), city('plu', 'Palu Buaya', 'PLU', '#3c8a3f', '#e0862a', 'pelabuhan'),
  city('pku', 'Pekanbaru Tapir', 'PKU', '#4a4a55', '#c8202c', 'gelora'), city('dps', 'Denpasar Elang', 'DPS', '#b5651d', '#f5d06a', 'candi'),
]
export const CITIES: Club[] = [...CLUBS, ...GUESTS]
/** Stiker Album Kota: kota yang sudah dikalahkan, ditambah klub sendiri karena tidak pernah menjadi lawan. */
export const albumCities = (beaten: string[], own: string): Club[] => CITIES.filter((k) => k.id === own || beaten.includes(k.id))
/** Regu gabungan untuk laga All Star, bukan peserta liga. */
export const ALL_STARS = {
  barat: { club: { id: 'barat', city: 'Barat', name: 'All Star Barat', short: 'BRT', primary: '#c8202c', secondary: '#ffffff', stadium: 'nasional-malam', logo: 'all-star-barat' }, from: ['jkt', 'bdg', 'plb', 'ach'] },
  timur: { club: { id: 'timur', city: 'Timur', name: 'All Star Timur', short: 'TMR', primary: '#1f6fb8', secondary: '#ffffff', stadium: 'nasional-malam', logo: 'all-star-timur' }, from: ['sby', 'bali', 'mks', 'pap'] },
} satisfies Record<string, { club: Club; from: string[] }>
const EVERY: Club[] = [...CITIES, ALL_STARS.barat.club, ALL_STARS.timur.club]
/** Pasangan rival di liga. Hanya memengaruhi lencana laga. */
const RIVALS = [['jkt', 'bdg'], ['sby', 'mks'], ['bali', 'pap'], ['plb', 'ach']]
export const areRivals = (a: string, b: string): boolean => RIVALS.some((r) => r.includes(a) && r.includes(b) && a !== b)
export const clubById = (id: string): Club => { const c = EVERY.find((k) => k.id === id); if (!c) throw new Error(`Klub ${id} tidak dikenal`); return c }
export const STADIUM_NAME: Record<string, string> = {
  festival: 'Lapangan Festival Senja', candi: 'Stadion Candi', pelabuhan: 'Stadion Pelabuhan', 'nasional-malam': 'Stadion Nasional (malam)', 'nasional-siang': 'Stadion Nasional (siang)', gelora: 'Gelora Nusantara',
}
