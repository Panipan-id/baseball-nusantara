# Menyiapkan akun Google dan duel online

Fitur online memakai Firebase: Authentication untuk login Google dan Realtime Database untuk simpanan serta duel. Paket gratis (Spark) sudah cukup untuk mulai. Proyeknya `baseball-95525`, dengan basis data di Singapura. Bila `FIREBASE` di `src/data/online.ts` diisi `null`, tombol **Masuk** dan **Duel Online** tidak tampil dan game tetap berjalan seperti biasa.

## Mencoba di komputer sendiri

Tidak perlu proyek Firebase. Dibutuhkan Firebase CLI (`npm install -g firebase-tools`) dan Java 21 atau lebih baru; Java bawaan Android Studio ditemukan otomatis.

```bash
npm run online
```

Buka `http://localhost:5201` di dua browser berbeda (misalnya Chrome dan Safari, atau satu jendela samaran) untuk bermain melawan diri sendiri. Jendela login yang muncul adalah tiruan, dan datanya hilang saat perintah dihentikan.

## Memasang untuk pemain sungguhan

Untuk `baseball-95525`, langkah 1–6 sudah dikerjakan. Game belum diterbitkan di mana pun; Firebase hanya dipakai untuk login dan basis data. Daftar lengkap ini berguna bila nanti pindah proyek.

Bila Firebase CLI menyimpan beberapa akun, pilih akun pemilik proyek untuk folder ini dengan `firebase login:use EMAIL_PEMILIK`.

1. Buka [Firebase Console](https://console.firebase.google.com), lalu buat proyek baru. Google Analytics boleh dimatikan.
2. **Build → Authentication → Get started → Sign-in method → Google**: aktifkan, pilih email dukungan, simpan.
3. **Build → Realtime Database → Create Database**: pilih lokasi Singapura (`asia-southeast1`) dan **Start in locked mode**.
4. **Project settings → General → Your apps → Web (`</>`)**: daftarkan aplikasi, lalu salin `firebaseConfig`.
5. Isi `FIREBASE` di `src/data/online.ts` dengan `apiKey`, `authDomain`, `databaseURL`, `projectId`, dan `appId`. Nilai ini memang terlihat umum dan boleh masuk Git; yang menjaga data adalah aturan di langkah berikutnya.
6. Pasang aturan basis data. **Jangan dilewati**, karena tanpa ini login berhasil tetapi simpanan dan duel ditolak.

```bash
firebase deploy --only database --project ID_PROYEK
```

7. Terbitkan isi folder `dist` di hosting mana pun, lalu daftarkan domainnya (lihat di bawah). Firebase Hosting tidak wajib; bila ingin memakainya:

```bash
npm run build && firebase deploy --only hosting --project ID_PROYEK
```

Bila game dipasang di domain lain, tambahkan domain itu di **Authentication → Settings → Authorized domains**. Untuk mencoba proyek sungguhan lewat `npm run dev`, tambahkan juga `localhost`; proyek baru tidak selalu memuatnya.

## Cara kerjanya

- **Simpanan:** game selalu menyimpan ke perangkat dulu, lalu ke akun sekitar 6 detik setelah perubahan terakhir. Tiap kiriman bernomor urut. Bila dua perangkat sama-sama berubah, pemain memilih mana yang dipakai. Pengaturan suara dan tombol tetap milik tiap perangkat.
- **Duel:** kedua pemain menerima sepuluh lemparan dari seed yang sama dengan atribut 50/85/50. Yang dikirim hanya waktu ayunan, dan tiap perangkat menghitung hasilnya sendiri. Urutan penentu: home run, bola masuk lapangan, jarak terjauh, lalu seri. Keluar atau terputus lebih dari 25 detik berarti kalah.
- **Peringkat:** diurutkan menurut jumlah kemenangan dari **Cari lawan**; duel dengan kode tidak dihitung. Setelah duel, tiap perangkat menyatakan pemenangnya. Kemenangan disahkan bila lawan mengakuinya, lawan tidak menyelesaikan sepuluh bola, atau lawan diam sampai batas waktu. Aturan basis data memeriksa semua syarat itu, menolak angka karangan, dan memberi jeda 30 detik antar-kemenangan. Pemenang yang menutup halaman sebelum pengesahan tidak mendapat hitungan.
- **Privasi:** lawan dan papan peringkat menampilkan nama panggilan, kostum, klub, dan ID acak; warna seragam hanya dilihat lawan. Pengaturan → **Hapus akun** menghapus simpanan awan, baris peringkat, dan akunnya.

## Batasan

- Belum ada server penilai, jadi program otomatis yang mengayun tepat waktu tidak terdeteksi. Karena itu duel tidak memberi koin atau XP. Pencegahannya memerlukan Cloud Functions dan paket berbayar Blaze.
- Paket gratis membatasi 100 sambungan bersamaan. Game hanya tersambung saat menyimpan dan selama berada di duel.
- Dua akun yang bekerja sama tetap bisa menaikkan peringkat salah satunya.
- Nama panggilan belum disaring dari kata kasar, padahal tampil di papan peringkat.
- Ruang duel lama tidak dihapus otomatis. Ukurannya kecil dan kodenya bisa dipakai ulang setelah satu jam.

## Letak kode

`src/data/online.ts` konfigurasi dan durasi, `src/online/firebase.ts` satu-satunya berkas yang memakai SDK, `src/online/sync.ts` sinkronisasi, `src/online/session.ts` alur duel, `src/core/duel.ts` penilaian, `database.rules.json` aturan keamanan. Batas 180 dan 25 detik tertulis di `src/data/online.ts` dan di aturan; ubah keduanya bersamaan. Tes: `npm run test:online`.
