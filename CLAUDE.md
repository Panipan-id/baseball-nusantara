# Liga Senja · Panduan implementasi untuk Claude Code

> **Tugasmu** adalah membuat game baseball arcade 2D yang langsung bisa dimainkan di browser. Pemain mengendalikan satu pemukul dalam tim berisi sembilan orang. Setiap lemparan menguji dua keputusan. Apakah bola layak dipukul? Jika ya, kapan harus mengayun?

Mulai dari mode **Latihan**. Lanjutkan ke **Laga Cepat** sembilan inning, lalu **Karier**. Kerjakan kode, mainkan hasilnya, dan perbaiki masalah yang ditemukan. Jangan berhenti setelah membuat rencana, halaman depan, atau komponen UI. Bila pengguna meminta satu tahap saja, ikuti batas itu.

## 1. Pengalaman yang harus terasa saat dimainkan

Bayangkan inning ke-9 bagian bawah. Tim kita tertinggal 3–4. Ada dua out, dua strike, dan satu pelari di base kedua. Pitcher mengangkat kaki. Lemparan pertama melengkung keluar. Pemain menahan diri, terdengar sarung tangan menangkap bola, dan hitungan ball bertambah. Pitcher mengulang gerakan awal yang sama. Kali ini bolanya lebih lambat. Pemain menunggu sampai cincin tepat bertemu sasaran, lalu menekan Spasi.

Bat mengenai bola. Gerakan tertahan sesaat, kemudian kamera berpindah ke lapangan. Bola melesat ke celah dua penjaga. Pelari dari base kedua mencapai home dan skor menjadi 4–4. Pemukul meluncur ke base kedua sebelum lemparan balik tiba. Papan skor dan posisi pelari tetap terlihat saat simulasi rekan berikutnya dimulai.

**Jadikan adegan ini skenario uji yang bisa diulang.** Pemain juga harus bisa gagal karena mengejar lemparan pertama atau mengayun terlalu dini pada lemparan kedua. Jangan memaksa hasil sukses dengan skrip.

### Prinsip desain

- Satu tombol untuk memukul. Tidak perlu mengarahkan kursor, menggeser bat, menahan untuk mengisi daya, atau mengetuk berulang.
- Pemain melihat pitcher, bola dan sasaran dalam satu pandangan. Beri petunjuk visual yang mengajarkan ritme tanpa mewajibkan membaca angka.
- Giliran tim lain berjalan cepat. Tepat sebelum avatar maju, tampilkan skor, posisi pelari dan jumlah out. Pertahankan situasi itu sampai pemain melihat akibat pukulannya.
- Bedakan **kualitas kontak** dan **hasil permainan**. Pukulan yang pas bisa ditangkap penjaga. Pukulan lemah bisa lolos di antara mereka. Perlihatkan alasannya.
- Gunakan nama kerja Liga Senja, karakter, klub fiktif, stadion, animasi, ilustrasi, dan antarmuka orisinal. Gunakan aset buatan sendiri atau berlisensi sesuai penggunaan. Jangan mengambil sprite, logo, audio, kode, atau susunan layar dari game rujukan.

## 2. Cara memulai proyek

Baca instruksi repo, manifest, lockfile dan kode yang sudah ada. Pertahankan pilihan teknologi proyek jika memadai. Hindari menimpa perubahan pengguna.

Untuk repo kosong gunakan **Vite + TypeScript strict + Phaser 3**. Pakai Phaser untuk lapangan, karakter, kamera dan efek. Gunakan HTML/CSS untuk menu serta tombol aksesibel. Gunakan Vitest untuk logika dan Playwright untuk alur browser. Sediakan skrip `dev`, `test`, `test:e2e`, `typecheck` dan `build`. Bila repo memakai Next.js, pasang game hanya pada client, muat modul setelah mount dan hancurkan instance ketika halaman ditinggalkan.

Versi pertama berjalan lokal tanpa akun, server, layanan berbayar, atau koneksi ke situs rujukan. Sediakan tombol **Latihan** yang langsung membuka arena dan tombol **Laga Cepat** yang memakai profil bawaan. Gunakan bahasa Indonesia dengan istilah baseball singkat yang lazim.

| Tahap | Hasil yang wajib bisa dicoba | Syarat untuk lanjut |
| --- | --- | --- |
| A · Latihan | Pitcher melempar, pemain memukul atau menunggu, bola bereaksi, ada umpan balik dan ulang lemparan | Uji timing, sentuhan dan animasi kontak lulus |
| B · Laga Cepat | Sembilan inning, dua lineup, simulasi, pergantian kamera, rekap, tanding ulang | Satu laga selesai tanpa tombol debug atau manipulasi skor |
| C · Karier | Pilih klub, atur lineup, main satu musim, playoff, peningkatan pemain dan simpan progres | Bisa menutup browser lalu melanjutkan musim dengan hasil konsisten |
| D · Pengembangan berikutnya | Duel teman, sinkronisasi akun, dekorasi stadion dan liga daring | Kerjakan hanya jika diminta terpisah |

Prioritaskan A–C berurutan. Bila waktu terbatas, tinggalkan versi terakhir yang dapat dijalankan dan catat tes serta pekerjaan yang tersisa. Jangan menaruh tombol yang belum berfungsi.

## 3. Kamera, lapangan dan gerakan

### Saat memukul

Gunakan kanvas logis 1280 × 720, skala seragam dan area aman untuk layar lebar. Kamera berada sedikit di belakang pemukul dan menghadap mound. Stadion tepi pelabuhan pada sore hari memberi ciri visual. Gunakan garis gelap, warna rumput yang tenang, seragam dua warna, lampu tribun yang menyala saat inning akhir, dan bola putih dengan garis luar kontras.

| Elemen | Posisi awal pada kanvas | Perilaku |
| --- | --- | --- |
| Pitcher | Kaki sekitar (640, 300) | Bola muncul dari tangan saat release, bukan dari tengah badan |
| Pemukul kanan | Kaki sekitar (370, 665) | Badan di kiri layar, wajah ke pitcher, bat melintasi zona ketika kontak |
| Zona strike | Pusat (640, 480), lebar 204, tinggi 230 | Empat sudut tipis, bagian tengah bening. Home plate terlihat di bawah |
| Informasi laga | Bagian atas | Skor dua klub, ▲/▼ dan inning, B/S/O serta diagram tiga base. Isi base aktif dengan bentuk dan warna |
| Tombol Ayun | Kanan bawah, jauh dari bola | Minimal 72 × 72 CSS px di ponsel. Sediakan opsi kidal untuk memindahkan tombol |
| Hasil singkat | Samping zona setelah pitch | Misalnya “Cepat 51 ms” pada latihan dan “Terlalu cepat” pada laga |

Gunakan pose berurutan. Pitcher bersiap, mengangkat lutut, melangkah, memutar bahu, melepas bola lalu menumpukan berat badan ke depan. Pemukul menggeser berat ke kaki belakang, melangkah, memutar pinggul, menarik tangan dan meneruskan ayunan melewati bahu. Kedua tangan tetap pada gagang. Kaki depan menapak saat kontak. Sesuaikan tinggi bat dengan titik datang bola. Untuk pemukul kidal, cerminkan badan dan arah pukulan. Jangan mencerminkan tulisan.

Jika ilustrasi belum tersedia, gunakan karakter vektor berlapis dengan sendi bahu, siku, pinggul dan lutut. Tambahkan bayangan kaki dan bola. Pisahkan tribun, pagar, rumput, infield dan karakter agar kamera bisa bergerak dengan kedalaman. Hindari menampilkan halaman statistik besar di samping arena.

### Sesudah bola dipukul

1. Saat kontak, bunyikan efek bat dan tahan gerak 35 ms untuk kontak biasa atau 65 ms untuk kontak sempurna. Jeda efek berlangsung setelah penilaian input.
2. Potong ke kamera tinggi di belakang home plate. Base pertama di kanan, kedua di atas, ketiga di kiri. Pertahankan arah bola dari adegan sebelumnya. Bayangan di tanah membantu membaca tinggi bola.
3. Ikuti bola dan penjaga terdekat. Saat terjadi adu cepat ke base, bingkai kaki pelari dan sarung tangan penerima bersamaan. Pertahankan diagram pelari selama kamera mengikuti bola.
4. Tunjukkan tangkapan, pantulan, bola melewati pagar, atau kaki menyentuh base **sebelum** memasang label hasil. Jika ada run, nyalakan angka pada papan skor tepat saat pelari menyentuh home.
5. Target durasi tayangan 1,2–2,4 detik. Untuk home run, gunakan 2,5–4 detik. Buat perayaan khas berupa lampu dermaga yang menyala per run dan sorotan empat warna untuk grand slam. Tombol Lewati memajukan tayangan ke hasil akhir yang sama.

## 4. Lemparan dan keputusan pemain

### Urutan satu pitch

| Fase | Durasi awal | Yang terjadi |
| --- | --- | --- |
| Siap | 550 ms | Tampilkan konteks. Beri 1.100 ms untuk pitch awal setiap giliran |
| Ancang-ancang | 680–920 ms | Gerakan badan pitcher mendahului bola. Abaikan input ayun di fase ini |
| Release → plate | Sesuai jenis pitch | Mulai jam lemparan, lintasan dan cincin pada frame release yang sama |
| Penilaian | Sampai batas input akhir | Terima satu ayunan. Jika tidak ada input, tentukan ball atau called strike |
| Resolusi | 450–700 ms untuk bola mati | Perbarui count, jelaskan hasil, atau lanjutkan ke adegan lapangan |

Jangan jalankan setiap fase dengan rangkaian `setTimeout`. Gunakan satu jam permainan monoton yang berhenti saat pause. Timestamp input, posisi bola, animasi, dan warna cincin harus mengikuti jam yang sama. Resolusi ditentukan oleh waktu input meskipun gambar berikutnya baru muncul beberapa milidetik kemudian.

### Variasi yang harus bisa dikenali

| Pitch | Waktu terbang dasar | Bentuk lintasan dilihat pemukul | Bobot pemula / lanjut |
| --- | ---: | --- | ---: |
| Fastball | 640 ms | Hampir lurus, ukuran bola cepat membesar di akhir | 60 / 35 |
| Changeup | 860 ms | Gerakan awal menyerupai fastball, tiba lebih lambat | 25 / 20 |
| Curveball | 930 ms | Sedikit naik lalu jatuh tajam menuju plate | 15 / 25 |
| Slider | 735 ms | Bergeser ke samping terutama pada sepertiga akhir | 0 / 20 |

Angka adalah parameter awal rancangan. Gunakan variasi waktu ±25 ms dari seed per pitch, kecuali tutorial. Mode latihan bebas memilih jenis lemparan, lokasi dan kecepatan. Sediakan pilihan acak yang bisa direproduksi.

- Tetapkan titik akhir dalam koordinat zona. Pusat (0,0), kanan dan bawah positif. Jika `abs(x) <= 1 && abs(y) <= 1`, lemparan masuk zona. Titik tepat di garis termasuk strike. Untuk awal, ambil 68% di dalam zona dan sisanya sedikit di luar salah satu sisi. Saat 3 ball, naikkan peluang masuk menjadi 80%. Hindari lebih dari tiga pitch dengan jenis yang sama berturut-turut dalam mode acak.
- Hitung `u = clamp((now - releaseAt) / flightMs, 0, 1)`. Interpolasi posisi tangan ke titik akhir dengan `p = 0.42*u + 0.58*u*u`. Tambahkan lengkungan yang nol di kedua ujung. Contoh kurva memakai offset Y `-78 * sin(π*u)` dan slider memakai offset X `±88 * u**3 * (1-u) * 6`. Radius bola bertambah dari 5 menjadi 18 px sesuai perspektif. Jangan memindahkan titik tujuan saat bola mendekat.
- Saat release, tampilkan target transparan dan cincin putih beradius 112 px yang menyusut menuju 26 px pada waktu ideal menekan tombol. Setelah itu cincin melewati batas target dan memudar. Bentuk tetap terbaca saat bola menutupi pusat.
- Dalam panduan pemula, ring menjadi hijau saat Good dan emas saat Perfect. Gunakan pula dua takik yang bertemu saat Perfect. Sasaran di luar zona berupa garis biru putus-putus dengan simbol tahan, tanpa kilat emas. Pada tingkat lanjut, hilangkan label bantu dan warna prediksi luar zona. Pertahankan kotak, lintasan dan petunjuk waktu. Sediakan pengaturan bantuan mandiri.
- Pada pitch di luar zona, menahan ayunan menghasilkan ball. Mengejar bola luar selalu menjadi swinging strike dalam aturan arcade awal ini. Jelaskan aturan ini di latihan.

## 5. Kontrak timing yang bisa diuji

Pasang input `keydown` Spasi, `pointerdown` klik kiri di lapangan desktop, dan `pointerdown` pada tombol Ayun di layar sentuh. Gunakan satu jalur input. Abaikan `event.repeat`, pointer sekunder, klik sintetis, input pada kontrol UI dan semua input setelah ayunan pertama untuk pitch yang sama. Menahan Spasi tidak boleh mengayun pada pitch selanjutnya.

Pakai fungsi berikut sebagai acuan logika murni. Semua waktu memakai milidetik di jam permainan. `contact` berkisar 0–100 dengan nilai awal 50. Gunakan nilai bulat untuk jendela timing. `swingAt` adalah waktu tombol ditekan. Waktu ideal menekan mendahului kedatangan bola sebesar durasi awal animasi bat.

```js
function windowsFor(contact) {
  const c = Math.max(0, Math.min(100, contact))
  return {
    perfect: 18 + Math.round(0.14 * c),
    good: 52 + Math.round(0.32 * c),
    edge: 86 + Math.round(0.40 * c)
  }
}

function judge({releaseAt, flightMs, swingAt, inZone, contact = 50}) {
  const w = windowsFor(contact)
  const ideal = releaseAt + flightMs - 80
  const deadline = ideal + w.edge
  // Panggil untuk input pertama yang sah atau saat deadline sudah lewat.
  if (swingAt == null || swingAt < releaseAt || swingAt > deadline) {
    return {grade: inZone ? 'CALLED_STRIKE' : 'BALL', delta: null}
  }
  const delta = swingAt - ideal
  const d = Math.abs(delta)
  if (!inZone || d > w.edge) return {grade: 'MISS', delta}
  if (d <= w.perfect) return {grade: 'PERFECT', delta}
  if (d <= w.good) return {grade: 'GOOD', delta}
  return {grade: 'FOUL', delta}
}
```

- Input sebelum release diabaikan oleh pengendali dan tidak mengunci pitch. Proses antrean input bertimestamp sampai dan termasuk deadline sebelum menyimpulkan tidak ada ayunan. Input terlambat setelah deadline tidak dibawa ke pitch berikutnya.
- Dengan Contact 50, jendela Perfect ±25 ms, Good sampai ±68 ms, dan Foul sampai ±106 ms. Ayunan sesudah release yang lebih dini dari jendela Foul berarti miss. Input melewati batas akhir berarti pitch sudah selesai. Tampilkan keterangan “Terlambat” untuk percobaan yang baru masuk setelah penutupan tanpa mengubah hasil.
- Contoh fastball dari t=0 sampai t=640. Ring bertemu tepat pada t=560, bat mencapai plate pada t=640 jika ditekan tepat waktu. Tekan pada 509 menghasilkan Good dengan delta −51 ms. Tekan pada 610 menghasilkan Good dengan delta +50 ms.
- Untuk kontak sah, sesuaikan pose akhir dan kedalaman bidang kontak agar ujung bat dan bola bertemu di satu titik layar. Geser posisi kontak sedikit di depan atau belakang plate sesuai delta. Untuk swing terlambat, teruskan lintasan pendek ke arah catcher. Jangan munculkan efek kontak sebelum bat tiba. Jika swing terlalu dini, biarkan bola lewat setelah follow-through.
- Pada latihan, tampilkan garis waktu dengan penanda “tekan” dan “ideal” beserta selisih bertanda. Tombol **Ulangi bola** memakai jenis, titik akhir, durasi dan seed yang sama. Pemain dapat langsung mengoreksi kesalahan.

## 6. Dari kontak sampai hasil di lapangan

Buat satu fungsi simulasi `resolvePlay(context, contact, seed)` untuk avatar dan CPU. Hasilnya berisi urutan kejadian bertimestamp, lintasan bola, lintasan pemain, keputusan wasit dan perubahan statistik. Kamera hanya memutar urutan itu. Hindari mengacak label hasil lalu menampilkan animasi yang tidak sesuai.

### Model awal untuk disetel lewat playtest

1. **Arah.** Pakai sudut 0° ke tengah, negatif ke kiri. Bagi delta dengan batas Good. Kalikan dengan 26°, tambahkan pengaruh lokasi pitch sebesar 12° dikali x zona dan variasi maksimum ±6°. Untuk pemukul kanan, ayunan lebih dini menarik bola ke kiri. Balik tanda komponen timing untuk pemukul kiri. Untuk Foul, arahkan keluar garis ±45° dan matikan bola.
2. **Kecepatan.** Ambil Power 0–100. Kecepatan awal Good adalah `24 + 0.08 * power + jitter` m/s dan Perfect adalah `31 + 0.09 * power + jitter` m/s. Jitter berkisar −2 sampai +2 m/s. Kuatkan bunyi dan jejak bola sesuai kecepatan aktual.
3. **Sudut vertikal.** Untuk Good, pilih grounder 45%, line drive 40%, fly ball 15%. Untuk Perfect, pilih 10%, 45%, 45%. Rentang sudut masing-masing −6° hingga 6°, 8° hingga 18°, dan 23° hingga 42°. Simpan parameter hasil di replay.
4. **Lintasan.** Pakai satuan meter dan detik. Dengan h awal 1 m, hitung jarak datar `v*cos(a)*t` dan tinggi `1 + v*sin(a)*t - 4.905*t*t`. Konversi derajat ke radian. Pagar awal berjarak `100 + 15*cos(2*arah)` meter dan tinggi 3 m. Bola fair yang melewati pagar di udara di atas dinding adalah HR. Jika mengenai dinding, pantulkan kembali ke lapangan. Setelah menyentuh tanah, terapkan pantulan yang melemah dan gesekan sampai berhenti.
5. **Penjaga.** Tempatkan sembilan posisi pertahanan. Hitung waktu reaksi dan waktu berlari ke titik potong yang masih mungkin dicapai. Mulai dari reaksi 0,25 detik, lari 6,5 m/s dan jangkauan sarung tangan 2,3 m vertikal. Tangkap sebelum pantulan berarti fly out atau line out. Jika tidak terkejar, ambil bola di tanah dan lempar ke base. Penjaga tak boleh menembus pagar atau berpindah seketika.
6. **Balapan.** Jarak antarbasis 27,4 m. Gunakan kecepatan lari `6.1 + 0.025 * speed` m/s dan waktu lempar `0.25 + distance / 30` detik. Bandingkan waktu hingga kaki dan bola tiba. Seri dimenangkan pelari. Coba base tambahan jika proyeksi pelari setidaknya 0,25 detik lebih cepat dan jalur di depannya kosong. Di versi awal, utamakan force out di base pertama pada grounder. Untuk bola jauh, batasi pelari dengan waktu lempar balik ke base berikutnya. Jangan memberikan out non-force tanpa simulasi tag.
7. **Hasil.** Tampilkan Single, Double, Triple, Home Run, Fly Out, Line Out atau Ground Out. Untuk versi awal cukup satu out per play. Abaikan steal, bunt, error, tag-up dan double play sampai aturan inti stabil. Untuk bola tertangkap, seluruh pelari tetap di base awal.

Semua parameter di atas adalah usulan. Sesuaikan setelah menguji distribusi hasil. Jangan gunakan hadiah, level musuh, skor atau status pembelian untuk mengubah lemparan yang sudah dilepas.

## 7. Aturan laga, simulasi dan papan skor

### Mesin pertandingan

- Setiap tim mempunyai sembilan slot unik, dengan indeks pemukul berikutnya yang dipertahankan antar-inning. Avatar pengguna menempati slot ketiga secara default. Mulai sebagai tim tamu di bagian atas inning jika bermain tandang. Tuan rumah memukul di bagian bawah.
- Simulasikan CPU satu plate appearance per langkah. Bila giliran avatar tiba, hentikan simulasi **sebelum** membuat aksi pukulan. Tunjukkan pengantar singkat berisi nama pemukul, skor, pelari dan out. Setelah ball, strike atau foul yang belum menyelesaikan giliran, pemain yang sama kembali memukul.
- Tiga strike mengakhiri giliran dengan strikeout. Foul menambah strike hanya jika strike masih kurang dari dua. Empat ball menghasilkan walk. Geser hanya pelari yang terpaksa maju berantai dari base pertama. Walk dengan base penuh menambah satu run.
- Sesudah giliran berakhir, reset ball dan strike, majukan indeks pemukul tim itu sekali. Setelah tiga out, kosongkan base, reset out dan ganti sisi. Jangan mengulang lineup dari awal setiap inning.
- Pada hit, proses pelari terdepan terlebih dahulu. Simpan identitas masing-masing pelari. Dua pelari tak boleh menempati base yang sama. Pada HR semua pelari dan pemukul mencetak run. Pada out ketiga karena force atau pemukul gagal mencapai base pertama, batalkan seluruh run dari play tersebut.
- Jika tuan rumah unggul setelah bagian atas inning ke-9 atau berikutnya, langsung selesai. Jika tuan rumah mengambil keunggulan pada bagian bawah inning ke-9 atau berikutnya, akhiri dengan walk-off. Untuk walk-off HR hitung seluruh run. Untuk hit biasa, berhenti ketika run penentu sah. Jika seri setelah inning lengkap ke-9, lanjutkan extra inning hingga ada pemenang.
- Papan skor menampilkan run per inning dan total R/H. Tampilkan tanda kosong untuk bagian yang belum dimainkan. Di hasil akhir tampilkan W/L, PA, AB, H, 2B, 3B, HR, RBI, BB, K dan AVG avatar. Walk termasuk PA, tidak termasuk AB. Hitung AVG dari total H dibagi total AB. Jika AB nol, tampilkan tanda pisah.

### Cara membuat simulasi terasa hidup

Tampilkan lapangan kecil dengan titik pelari, kartu pemukul aktif, hasil terakhir dan skor per inning. Sediakan ×1, ×3 dan **Ke giliran saya**. Pada ×1 gunakan sekitar 450 ms per giliran CPU. Percepatan hanya menyingkat presentasi. Kembalikan jam ke normal saat pemukul manusia maju. Lewati simulasi hingga pertandingan berakhir jika avatar tidak mendapat giliran lagi.

CPU memakai generator pitch yang sama. Untuk setiap pitch, buat keputusan ayun dan kesalahan timing dari atribut pemain. Sebagai titik awal, ambil peluang ayun di zona 76% dan di luar zona 24%. Jika mengayun, gunakan delta acak berpusat di nol dengan simpangan baku 105 ms pada Contact 50. Terapkan fungsi penilaian dan penyelesaian lapangan yang sama. Ukur apakah CPU terlalu sering out atau mencetak run. Pisahkan seed untuk simulasi, variasi visual dan hadiah agar melewati animasi tidak mengubah hasil.

## 8. Latihan, karier dan alasan untuk kembali bermain

**Latihan pertama** selesai dalam tiga situasi. Beri satu baris petunjuk per langkah. Izinkan mengulang tanpa biaya dan keluar kapan saja.

1. Fastball tengah berdurasi 1.100 ms. “Ayun saat dua garis bertemu.” Ulangi sampai ada kontak atau pemain memilih lanjut.
2. Lemparan di luar kotak. “Biarkan lewat.” Tunjukkan perubahan B dari 0 ke 1 saat benar.
3. Changeup lalu fastball dalam urutan acak. Sembunyikan instruksi. Setelah lima bola tampilkan berapa keputusan zona yang benar serta median delta ayunan di zona. Untuk sampel kosong, tampilkan “Belum ada ayunan di zona”.

**Baca Ulang** menjadi fitur khas Liga Senja. Setelah pertandingan, simpan satu giliran paling menentukan, misalnya saat tertinggal satu run dengan pelari di posisi mencetak angka. Pemain dapat mengulang dari situasi yang sama di latihan, melihat perbandingan waktu tekan lama dan baru, serta mencoba menahan swing. Gunakan salinan state. Hasil asli, klasemen, XP dan koin tetap utuh.

### Karier lokal

| Bagian | Perilaku minimum |
| --- | --- |
| Profil | Nama panggilan, tangan dominan, warna seragam dan satu dari delapan klub fiktif. Gunakan pratinjau karakter yang sama dengan di arena |
| Markas | Karakter di lapangan latihan saat senja, lawan berikutnya, rekor menang–kalah, tombol Main, Skuad, Latihan dan Musim |
| Skuad | Sembilan starter termasuk avatar dan tiga cadangan. Bisa menukar urutan atau mengganti rekan. Cegah duplikat dan pencopotan avatar. Kunci lineup selama laga |
| Musim | Delapan klub, dua pertemuan per pasangan dengan kandang dan tandang dibalik. Total 14 laga per klub, 56 laga reguler. Simulasikan tiga pertandingan lain per putaran |
| Playoff | Empat teratas. Semifinal 1 vs 4 dan 2 vs 3, lalu final satu laga. Urutkan klasemen berdasarkan kemenangan, selisih run, run dicetak, lalu ID klub. Simulasikan sisa bracket jika pengguna tersingkir |
| Liga | Tiga tingkat orisinal, Pesisir → Antarkota → Nasional. Finalis naik satu tingkat pada musim berikutnya. Di tingkat tertinggi, pertahankan liga dan catat gelar |
| Peningkatan | Contact memperlebar jendela waktu, Power menambah kecepatan bola, Speed mempercepat lari. Mulai avatar dari 50 tiap atribut, maksimum 100. Satu poin menaikkan satu atribut sebesar 2 sampai batas |
| Hadiah | Laga karier selesai memberi 40 XP dan 60 koin, ditambah 10 XP per hit avatar dan 30 koin jika menang. Tiap 100 XP beri 1 poin latihan dan bawa sisa XP. Laga Cepat, Latihan dan replay bebas biaya dan tanpa hadiah karier |
| Koleksi | Belanjakan koin untuk merekrut kartu pemain yang statistiknya terlihat atau membeli gear. Misalnya 180 koin untuk bat +2 Power. Satu item per slot. Hitung bonus dari atribut dasar setiap kali agar tidak menumpuk ketika reload |

Mulai liga pertama dengan fastball, changeup dan curveball. Kenalkan slider di liga kedua, kemudian gunakan campuran lanjut di liga ketiga. Tambahkan misi yang mengajarkan keputusan, misalnya menahan tiga bola luar dalam satu laga. Jangan memasang batas energi, transaksi uang nyata atau login wajib pada versi lokal.

## 9. Arsitektur dan penyimpanan

Pisahkan logika murni dari Phaser. Susunan berikut boleh disesuaikan dengan konvensi repo.

| Modul | Tanggung jawab |
| --- | --- |
| `core/pitch.ts`, `timing.ts` | Seed, pitch plan, lokasi, jendela input, grade |
| `core/field.ts`, `runners.ts` | Lintasan, intersepsi, lari, event dan hasil sah |
| `core/match.ts`, `cpu.ts` | Count, giliran, CPU, statistik, akhir laga |
| `career/season.ts`, `roster.ts` | Jadwal, klasemen, pemain, item, XP dan hadiah |
| `game/scenes/`, `game/input.ts` | Presentasi, kamera, jam, keyboard dan pointer |
| `data/balance.ts` | Seluruh angka tuning, termasuk durasi animasi, seed uji dan profil kesulitan |
| `storage/save.ts` | Validasi, migrasi, pemulihan dan penyimpanan lokal |
| `tests/` | Unit, integrasi, simulasi massal dan alur browser |

Alur utama memakai status eksplisit. Dari `SIMULATE`, masuk `INTRO` hanya saat avatar maju. Lanjutkan ke `SET`, `WINDUP`, `FLIGHT`, `RESOLVE`, lalu `FIELD` bila bola fair. Di `COMMIT` terapkan hasil tepat sekali. Kembali ke `SET` jika giliran masih aktif, ke `SIMULATE` jika berganti pemukul, atau ke `FINAL` jika selesai. Latihan menggunakan jalur pitch yang sama dengan transisi kembali ke latihan.

- Satu state pertandingan menyimpan ID laga, seed, kedua lineup, indeks berikutnya, inning, sisi, B/S/O, ID pelari pada tiap base, skor per inning, statistik, nomor giliran dan pitch. Setiap play mendapat ID unik. Gunakan hasil proyeksi untuk animasi skor dan hindari penambahan ulang di akhir tayangan.
- Simpan snapshot lokal berversi setelah setiap pitch selesai dan sesudah transaksi skuad, hadiah atau laga. Gunakan IndexedDB atau satu dokumen JSON kecil di localStorage dengan salinan valid terakhir. Simpan hasil laga, hadiah, dan penanda klaim dalam pembaruan yang sama. Muat ulang di tengah pitch mengembalikan awal pitch yang sama dengan seed yang sama.
- Saat tab tersembunyi, fokus hilang atau orientasi berubah, pause dan bekukan waktu. Lanjutkan melalui hitung mundur pendek. Jika ponsel tegak, tawarkan putar layar tanpa menghapus permainan. Hormati safe area, mode kurangi gerak dan mute. Mulai audio setelah interaksi pertama. Sediakan efek asli untuk lemparan, tangkapan, ayunan kosong, kontak tipis, kontak kuat dan sorak penonton.
- Target 60 fps pada perangkat menengah. Pisahkan langkah simulasi dari render. Hindari pembaruan komponen UI setiap frame. Uji pada 30, 60 dan 120 fps. Jika memakai timestep tetap, interpolasikan posisi visual dan nilai input dari timestamp sebenarnya.

## 10. Pengujian wajib sebelum menyebut game selesai

### Data uji timing

Gunakan release 0 ms, fastball 640 ms, Contact 50, dan satu input per kasus. Uji keyboard dan pointer dengan data serupa.

| Input (ms) | Zona | Hasil | Dampak |
| ---: | --- | --- | --- |
| Tidak ada | Dalam | CALLED_STRIKE | Strike +1 |
| Tidak ada | Luar | BALL | Ball +1 |
| 560 | Luar | MISS | Strike +1 |
| 453 | Dalam | MISS | Terlalu cepat 107 ms |
| 454 | Dalam | FOUL | Tepat batas awal foul |
| 492 | Dalam | GOOD | Kontak awal, arah cenderung kiri untuk tangan kanan |
| 535 | Dalam | PERFECT | Batas awal Perfect |
| 560 | Dalam | PERFECT | Delta 0 ms |
| 585 | Dalam | PERFECT | Batas akhir Perfect |
| 628 | Dalam | GOOD | Kontak akhir, arah cenderung kanan untuk tangan kanan |
| 666 | Dalam | FOUL | Input di deadline masih sah |
| 667 | Dalam | CALLED_STRIKE | Deadline lewat, tanpa ayunan sah |

### Skenario pertandingan

| Kondisi awal dan aksi | Hasil wajib |
| --- | --- |
| Dua strike, foul, lalu miss | Setelah foul tetap dua strike. Miss menghasilkan tepat satu out dan pemukul berganti |
| Tiga ball, base kedua saja terisi, lalu ball | Pemukul di base pertama dan pelari lama tetap di base kedua |
| Tiga ball, base penuh, lalu ball | Satu run, base tetap penuh, satu BB dan nol AB untuk giliran itu |
| Dua out, base penuh, ground out di pertama | Nol run, base kosong, ganti sisi atau akhiri laga sesuai skor |
| Base penuh, HR | Empat run, empat RBI, satu hit dan satu HR untuk pemukul |
| Tuan rumah unggul setelah atas ke-9 | Tak ada giliran bawah ke-9 |
| Seri setelah sembilan, tuan rumah memukul HR dengan dua pelari pada bawah ke-10 saat seri | Walk-off, seluruh tiga run dihitung, pertandingan berhenti |
| CPU ×1 dibanding Lewati dengan seed dan input sama | Skor, susunan pelari dan hasil akhir identik |
| Refresh di rekap, kemudian buka ulang hasil | XP, koin dan kemenangan masuk sekali |
| Tekan Spasi lalu tap pada pitch sama | Hanya satu swing. Menahan tombol tak memicu pitch baru |

### Uji adegan pembuka dan kualitas permainan

- Buat fixture latihan untuk bagian bawah inning ke-9, skor tuan rumah 3–4, B/S/O 1/2/2, pelari di base kedua, avatar tangan kanan. Pitch pertama slider di luar zona, pitch kedua changeup di dalam zona pada x = 0,95 dan y = 0 dengan sasaran di sisi kanan. Untuk fixture ini posisikan center fielder 92 m di sudut −6° dan right fielder 89 m di +36°. Cari dan simpan seed pengujian yang menghasilkan double ke celah penjaga pada timing ideal lewat mesin normal. Cabang menahan bola pertama lalu double membuat skor 4–4, dua out, avatar di base kedua. Cabang mengejar slider mengakhiri laga dengan kekalahan 3–4.
- Jalankan setidaknya 1.000 pitch simulasi per jenis untuk memeriksa sebaran grade dan hasil. Bandingkan input tepat, terlalu awal dan terlambat memakai kumpulan pitch sama. Contact lebih tinggi tidak boleh mempersempit jendela. Power lebih tinggi harus meningkatkan kecepatan pada sampel identik. Pastikan ada Perfect yang tertangkap dan ada Good yang berhasil mencapai base.
- Jalankan 100 laga CPU penuh dan satu musim. Periksa total run terhadap skor tiap inning, pergantian lineup, 56 pertandingan reguler unik, semifinal dan final. Gunakan batas langkah pada pengujian agar loop macet terlihat sebagai tes gagal. Jangan menentukan pemenang acak bila ada bug.
- Uji browser pada 1366 × 768 dan 844 × 390. Rekam satu ayunan berhasil, satu bola yang dibiarkan serta satu fielding play. Pastikan bola keluar dari tangan, tidak tertutup HUD, kontak terjadi di ujung bat, dan pelari berakhir pada base yang ditunjukkan. Periksa pause, orientasi, mute dan reload.
- Buat panel debug khusus development untuk memilih seed, pitch, posisi awal, kecepatan dan menampilkan delta. Nonaktifkan dalam build produksi. Pakai angka hanya di latihan atau debug agar layar laga tetap bersih.

**Saat menyerahkan pekerjaan**, berikan perintah menjalankan proyek, cara mencoba adegan pembuka, hasil typecheck, tes, build dan pengecekan browser, serta fitur yang belum berjalan. Nyatakan dengan jelas jika ada tes yang belum dijalankan. Sertakan lokasi konfigurasi timing agar mudah disetel setelah dicoba pengguna.

## 11. Referensi dan batas kepastian

Dokumen ini dapat diimplementasikan tanpa mengunjungi tautan. Gunakan rujukan berikut untuk memahami mekanik umum. Angka timing, persamaan fisika, kamera, ekonomi dan skenario uji di atas adalah rancangan awal Liga Senja. Nilai tersebut belum dikalibrasi melalui pengukuran frame game rujukan.

- [Garuda Slugger](https://garudaslugger.bizaweb.id/) · Panduan batting, keputusan menahan bola, ring, giliran avatar, aturan B/S/O dan permainan layar mendatar.
- [Baseball Heroes versi Facebook, pengenalan Syntasia](https://d21buns5ku92am.cloudfront.net/26496/documents/16099-1324368348-BaseballHeroes_%EA%B2%8C%EC%9E%84%EC%86%8C%EA%B0%9C%EC%84%9C_ENG.pdf) · Pengembangan pemukul, kartu rekan, tim dan liga.
- [Panduan kontrol Facebook tahun 2013](https://writerparty.com/party/baseball-heroes-facebook-tips-and-tricks-guide-cheats-help-hints-and-strategies/) dan [rekaman komunitas tahun 2012](https://www.youtube.com/watch?v=xhWZj_tOWjA) · Konteks permainan era Facebook. Samakan respons mouse dan Spasi pada implementasi baru.
- [Baseball Heroes 2026 oleh SamKingzt](https://samkingzt.itch.io/baseball-heroes-2026) dan [catatan pengembang v125](https://samkingzt.itch.io/baseball-heroes-2026/devlog/1848918/baseball-heroes-v125-online-matches-friends-missions-and-the-road-to-the-majors) · Karier browser, pengelolaan lineup dan hubungan simulasi dengan aksi di lapangan.
