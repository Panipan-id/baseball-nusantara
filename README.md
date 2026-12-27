# Liga Senja

Game baseball arcade 2D untuk browser. Satu tombol: baca lemparannya, tunggu, ayun. Berjalan lokal tanpa akun atau server.

```bash
npm install
npm run dev
```

| Perintah | Kegunaan |
| --- | --- |
| `npm test` | Tes logika (timing, aturan laga, lapangan, musim, simpanan) |
| `npm run test:e2e` | Tes alur browser pada 1366×768 dan 844×390. Sekali saja sebelumnya: `npx playwright install chromium` |
| `npm run typecheck`, `npm run build` | Pemeriksaan tipe dan build produksi ke `dist/` |
| `npm run assets` | Potong ulang sprite dari `art-source/` ke `public/assets/` |

**Kontrol:** Spasi, klik kiri di arena, atau tombol Ayun. `Esc`/`P` jeda, `R` ulangi bola di latihan. `1` `2` `3` memasang bantuan Fokus, Kuat, Lari, dan `E` memasang jurus pamungkas.

**Adegan pembuka (bawah ke-9, 3–4):** tombol **Adegan 3–4** di menu. Tahan slider pertama, ayun changeup kedua tepat waktu.

**Mode:** Latihan, Karier, Laga Cepat (30 kota, enam stadion), Piala Nusantara (16 kota, sistem gugur), Home Run Derbi (10 bola), dan All Star (Barat lawan Timur). Lemari piala menyimpan gelar, rekor derbi, dan Album Kota. 

**Level, energi, koin, toko:** Karier, Piala, dan All Star memakai 4 energi dan memberi XP serta koin. Laga Cepat, derbi, dan Latihan bebas energi tanpa hadiah. Energi terisi satu tiap 6 menit, penuh saat naik level, atau diisi dengan koin. Toko menjual bungkus kartu pemain, pemain pilihan, dan gear. Semua memakai koin permainan, tanpa uang nyata. Angkanya ada di `ACCOUNT` dan `DECK` pada `src/data/balance.ts`; peluang kartu yang ditampilkan di toko dibaca dari angka yang sama. Batas energi dan isi kartu acak ditambahkan atas permintaan pemilik proyek dan berbeda dari `CLAUDE.md` bagian 8.

**Menyetel rasa permainan:** semua angka ada di `src/data/balance.ts`. `TIMING` untuk jendela ayun, `PITCH` untuk lemparan, `FIELD` untuk bola dan penjaga, `CPU` untuk lawan, `DERBY` dan `CUP` untuk mode tambahan. Setelah mengubahnya jalankan `npm test`; bila `FIELD` berubah, `OPENING_SEED` mungkin perlu dicari ulang.

**Panel debug (hanya `npm run dev`):** buka `/?debug` atau tekan `` ` ``.

## Struktur

`core/` logika murni, `career/` musim dan skuad, `storage/` simpanan, `game/` Phaser, jam, input dan suara, `ui/` menu dan HUD, `app.ts` alur antar mode.

**Skuad dan Klasemen:** Ketuk dua kartu untuk menukar pemain; selisih nilai tampil saat cadangan akan masuk lineup. Kartu yang dipilih tampil besar di samping, dan cadangan bisa dilepas dari sana. Klasemen memuat lima hasil terakhir, laga berikutnya, 14 jadwal, dan bagan playoff. Kodenya di `src/ui/club.ts`.

**Animasi pemukul:** `batterFrame` di `src/game/art/rig.ts` menghitung pose dari waktu sejak tombol ditekan. Kontak selalu di 80 ms dan ujung bat tepat di titik bola. Lama lanjutan ayunan ada di awal berkas itu; jeda sebelum kamera pindah ada di `PHASE.followMs` pada `src/data/balance.ts`.

**Tenaga dan jurus:** meter terisi dari Perfect, Good, foul, dan bola luar yang ditahan (`src/core/power.ts`). Bantuan memakai 35 tenaga, jurus memakai 100, dan keduanya hanya bisa dipasang sebelum bola dilepas. Bantuan bertahan sampai bola masuk permainan atau ayunan meleset. Jenis jurus tiap karakter ada di `src/data/ultimates.ts`, angkanya di `POWER` pada `src/data/balance.ts`. Meter latihan selalu penuh. Tutorial, derbi, dan adegan pembuka tidak memakai jurus.

**Suara dan efek jurus:** `src/game/audio.ts` mensintesis gong, saron, dan kendang; keras tiap bunyi ada di `LEVEL`. `src/game/art/fx.ts` melukis lima keluarga efek (api, mata, petir, asap, pita) untuk aura, jejak bola, dan ledakan kontak. Mode kurangi gerak mematikan guncangan kamera dan membekukan aura.

**Musik dan suara stadion:** `src/game/soundtrack.ts` berisi delapan lagu asli sebagai pola not (menu, enam stadion, dan lagu tegang untuk inning ke-9 yang ketat) serta suasana tiap stadion. Alat musiknya disintesis di `src/game/synth.ts`, jadi tidak ada berkas audio. Musik mereda selama ancang-ancang dan bola terbang. Penonton mendukung Anda di kandang dan mendukung lawan di tandang; keramaiannya diatur di `src/game/mood.ts`. Volume musik dan penonton ada di Pengaturan. Keras dasarnya: `TRACK_DB`, `BED_DB`, dan `LEVEL`.

**Pengaturan dan Profil:** disusun di `src/ui/screens.ts`, dengan ikon dan gambar bantuan di `src/ui/settingArt.ts`. Profil memperlihatkan stadion klub, tokoh, dan jurusnya selagi dipilih. Klub terkunci setelah musim karier dimulai.

**Jeda dan Tutorial:** jendela jeda dan hitung mundur ada di `src/ui/pause.ts`, petunjuk dan ringkasan tutorial di `src/ui/drill.ts`, gambar peraganya di `lessonArt` (`src/ui/settingArt.ts`). "Kurangi gerak" juga menghentikan animasi antarmuka.

**Karier dan Musim:** satu layar bertab (Karier, Jadwal, Klasemen) di `src/ui/season.ts`. Riwayat tiap musim disimpan di `career.history` saat musim baru dimulai.

**Piala Nusantara dan All Star:** `src/ui/trophies.ts` dan `src/ui/allstar.ts`. Susunan All Star yang terlihat memakai seed yang sama dengan laganya.

**Laga Cepat:** `src/ui/quick.ts`, dengan tab Lawan dan Stadion. Kartu laga, tingkat, dan sisi main selalu terlihat.

**Beranda:** `src/ui/home.ts`. Skor di jadwal ditulis dari sisi klub sendiri; "vs" berarti kandang, "di" berarti tandang.

**Toko:** `src/ui/shop.ts`, gambar gear di `src/ui/gearArt.ts`. Harga dan isi bungkus tetap di `src/data/balance.ts` dan `src/career/roster.ts`.

**Skuad dan klasemen:** `src/ui/club.ts` untuk skuad, `src/ui/season.ts` untuk jadwal, klasemen, dan bagan playoff.

**Piala Nusantara:** bagan dan podium di `cup()` dalam `src/ui/trophies.ts`, undian dan hasil di `src/career/cup.ts`.

**All Star:** tampilan di `src/ui/allstar.ts`, pemilihan pemain di `allStarMatch()` dalam `src/career/cup.ts`.

**Lemari piala:** `src/ui/trophies.ts`. Rak, rekor, koleksi bat, dan Album Kota dibaca dari simpanan.

**Gym:** `src/ui/gym.ts`, gambar sesi lari di `src/ui/drillArt.ts`. Durasi, biaya, dan hasil ada di `GYM` dalam `src/data/balance.ts`.

**Pilih permainan:** `src/ui/play.ts`. Laga yang belum selesai muncul di atas poster mode.

**Jurus lawan:** `src/core/rival.ts`, angkanya di `RIVAL`. Meter pitcher (bilah di papan skor lawan) terisi dari kesalahan avatar dan di setiap akhir giliran. Saat penuh, lemparan berikutnya menjadi Bola Api, Bola Gaib, atau Bola Liuk sesuai klub, dan selalu diumumkan sebelum ancang-ancang. Memukulnya Good atau Perfect memberi tambahan Tenaga. Pemukul keempat lawan (★) memakai aturan meter yang sama dengan avatar. Laga antar-CPU tidak memakai jurus. Coba lewat Latihan → Atur lemparan → Jurus lawan.

**Stadion:** `src/game/art/stadium.ts` berisi warna, motif rumput, lampu, dan penonton keenam stadion (`THEMES`). Kamera lapangan melengkungkan tribun dari ilustrasi yang sama dengan kamera pemukul lewat `bend` dan `paintStands`. Lambang rumput `stadiums/rumput-*` dibuat oleh `npm run assets`.

**Pelari dan penjaga:** `src/game/art/mini.ts` menggambar semua karakter kecil. `miniPose` berisi pose lari, tangkap, lempar, luncur, dan sorak, sedangkan `Motion` menyambung pergantian gerak. Wajah kostum (`heroes/face-*`) dan kepala tampak belakang (`heads/b*`) dibuat dari sprite asli oleh `npm run assets`.

**Pitcher dan pemain bertahan:** pose kunci pitcher ada di `PK` pada `src/game/art/rig.ts` (0..1 ancang-ancang, 1 release) dan dihaluskan oleh `pitcherFrame`. Tangan pada release harus tetap di titik `HAND` pada `src/core/pitch.ts`; ada tesnya. Kepala dipotong dari sprite roster oleh `scripts/roster-heads.mjs`.

**Karakter pemukul:** `npm run assets` memotong kepala tampak belakang (`back-*`) dan ubin kain (`kain-*`) dari sprite karakter lewat `scripts/hero-back.mjs`. Warna dan bagian kostum ada di `src/game/art/kits.ts`, penutup wajah di `src/game/art/backs.ts`. Kostum Timnas, Garuda, dan Betawi mengikuti warna seragam profil; sembilan kostum lain memakai warna aslinya.

**Lemari Piala dan Piala Nusantara:** Lemari berisi gelar piala, gelar tiap liga, home run karier, rekor derbi, kota yang dikalahkan, dan bat yang dimiliki. Album Kota memuat 30 stiker; klub sendiri otomatis tertempel karena tidak pernah menjadi lawan. Bagan piala dua sisi menandai jalur pemain. Kodenya di `src/ui/trophies.ts`.

**Gym, inventori, target musim:** Sesi gym dibayar koin, tidak memakai energi, dan berjalan memakai jam nyata, juga saat browser ditutup. Tiap pelatih bisa menjalankan satu sesi. Lari punya enam sesi (1–48 jam), pelatih lain punya tiga durasi (15 menit, 1 jam, 8 jam). Hasil diambil sekali setelah selesai: XP dan poin kemahiran. Tiap bintang (Pemula, Mahir, Pro, masing-masing lima) memberi satu kenaikan. Sesi yang dibatalkan mengembalikan koin penuh. Simpanan lama diubah otomatis tanpa mengurangi hasil gym. Lari, Pukulan, dan Angkat beban menaikkan atribut avatar; Peregangan menambah batas energi; Taktik menambah koin per laga. Pelatih terbuka sesuai level. Inventori berisi gear yang sudah dibeli untuk enam slot. Reset mengembalikan poin latihan tanpa biaya. Target musim Hit dan HR dibayar sekali per musim. Angkanya ada di `GYM` dan `GOALS` pada `src/data/balance.ts`, daftar gear di `src/career/roster.ts`.

**Tampilan laga:** laga dibuka dengan layar VS (`versusMs`). Papan skor diapit maskot klub, bilah bawah berisi pemukul dan pitcher. Kata "Keren", "Bagus", dan "Tipis" menilai kontak (`contactWordMs`), terpisah dari hasil permainan. Double, triple, dan home run menutup tayangan lapangan dengan layar penuh (`bigHitTailMs`, `hrTailMs`). Semua durasi ada di `PHASE` pada `src/data/balance.ts` dan hanya memengaruhi tayangan.

**Hasil akhir laga:** `src/ui/result.ts`. Layar menang memakai sinar merah putih dan konfeti, layar kalah memakai stadion laga yang diredupkan. Pemain terbaik dipilih dari statistik pukulan tim pemenang, dan komentar Sari hanya menyebut angka yang tercatat di laga.

**Latihan dan derbi:** `src/ui/drill.ts` berisi papan latihan, panel pilihan lemparan, dan saran pelatih. `src/ui/derby.ts` berisi lobi, papan, dan hasil derbi. Penggaris jaraknya memakai jarak pagar dari `FIELD` di `src/data/balance.ts`. Statistik latihan hanya untuk sesi itu dan tidak disimpan.
