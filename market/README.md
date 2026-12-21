# Rakit Market

[Etalase](https://rakit-market.vercel.app) · [Portal pengembang](https://rakit-market.vercel.app/developer)

Satu proyek Vercel melayani toko dan portal dengan rute terpisah. Pengembang dapat mengunggah APK v2/v3 hingga 24 MiB. Nama paket dan versi dibaca dari manifest Android. Setiap aplikasi mendapat kode 10 karakter dan tautan stabil. Gunakan kode, nama pengembang atau nama aplikasi untuk mencari.

- Di portal, pilih Kunci saya dan cadangkan kunci acak ke pengelola sandi. Pemilik kunci dapat memperbarui semua entri terkait. Menghapus data peramban tanpa cadangan menyebabkan hilangnya akses. Nama pengembang ditulis pengguna dan belum diverifikasi.
- Unggah versi baru dengan ID paket sama dan kode versi lebih besar. Pengguna yang pernah mengunduh versi lama lewat peramban yang sama melihat tombol Update. Situs tidak membaca aplikasi yang terpasang di ponsel.
- Pengunjung dapat mengirim satu ulasan per kunci peramban per aplikasi. Kiriman berikutnya memperbarui ulasan sebelumnya. Lihat rating dan komentar di halaman aplikasi. Peringkat menghitung permintaan unduh, termasuk unduhan pengujian. Tidak ada pengukuran pemasangan berhasil.
- Katalog membaca struktur ZIP, penanda blok tanda tangan, dan manifest. Pemeriksaan ini belum menggantikan validasi kriptografis Android atau pemindaian malware. Hanya pasang APK dari pengembang yang Anda percayai.

## Operasi

Gunakan direktori market sebagai root proyek Vercel tanpa framework, Node 22 atau 24, dan Vercel Blob privat yang terhubung dengan BLOB_READ_WRITE_TOKEN. Jalankan npm ci di direktori ini. Pengujian lokal memakai Node 24, penyimpanan simulasi, dan contoh APK bertanda tangan berukuran di bawah 2 MiB.

```sh
node --experimental-test-module-mocks tests/api.mjs /lokasi/contoh.apk
```

Potongan sementara disimpan hingga sehari. Versi APK lama tetap berada di penyimpanan privat untuk pemulihan. Indeks tunggal dengan penulisan kondisional ditujukan bagi katalog kecil. Sebelum promosi luas, tambahkan moderasi, pemindaian, autentikasi terverifikasi, kuota dan pembatasan trafik di sisi layanan. Manrope memakai [SIL Open Font License](public/OFL.txt).
