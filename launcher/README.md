# Luma Launcher

Luma adalah aplikasi beranda untuk Android 11 ke atas dengan Android System WebView terbaru. Paket `studio.luma` bisa dipasang bersama editor Blunder 3D. Luma bekerja lokal tanpa akun atau izin internet.

<p>
  <img src="preview/home-390.png" width="29%" alt="Beranda Luma bertema Senja">
  <img src="preview/settings.png" width="29%" alt="Dasbor Luma">
  <img src="preview/lock.png" width="29%" alt="Pratinjau wallpaper hidup Aurora">
</p>

Pratinjau diambil dari pengujian Chromium dengan daftar aplikasi dan status perangkat simulasi.

## Instalasi dan pemakaian

1. Pilih hasil build yang berhasil di [GitHub Actions Luma APK](https://github.com/budik6484-gif/Blunder-3D/actions/workflows/luma.yml). Masuk ke GitHub untuk mengunduh artefak **Luma-Android-11**. Ekstrak ZIP, lalu pasang APK debug. Tanda tangan debug dapat berbeda antarbuild.
2. Buka Luma. Ketuk jam atau ikon Luma untuk masuk ke **Atur Luma**. Pilih **Launcher default** lalu konfirmasi di Android. Luma juga bisa dicoba tanpa dijadikan default.
3. Usap ke atas untuk membuka daftar aplikasi di profil aktif, atau ketuk **Cari aplikasi**. Tekan lama aplikasi dalam daftar untuk menyematkannya. Di **Atur aplikasi favorit**, ketuk posisi untuk mengganti aplikasi, atau tekan lama untuk mengosongkan posisi.
4. Pilih tema Senja, Aurora, atau Sutra dan gaya jam. Ikon SVG dipakai untuk kategori yang dikenali dari nama paket, seperti kamera, jam, dan telepon. Aplikasi lain memakai ikon asli. Matikan **Ikon SVG Luma** untuk melihat ikon asli semuanya.
5. Untuk **Jam mengambang**, aktifkan sakelarnya dan berikan izin **Tampil di atas aplikasi lain** untuk Luma. Kembali ke Luma. Geser jam untuk memindahkannya. Ketuk × atau matikan dari dasbor untuk menghentikan layanan. Cabut izin lewat **Kelola izin tampilan**. Izin ini opsional.

## Layar kunci

Di **Atur Luma → Layar kunci**, pilih wallpaper hidup lalu pilih tujuan yang mencakup layar kunci di pemilih Android. Pada sebagian perangkat hanya ada opsi gabungan beranda dan layar kunci. Tema dan gaya jam mengikuti pengaturan Luma. Matikan **Jam tambahan Luma** jika jam sistem atau notifikasi bertumpuk dengan jam Luma.

Jika wallpaper hidup tidak didukung pada layar kunci, pilih **Pasang gambar saja**. Ini menerapkan salinan statis tema saat ini setelah konfirmasi. Android tetap menangani jam sistem, notifikasi, PIN dan biometrik. Luma tidak mengganti mekanisme penguncian.

## Kembali ke tampilan semula

Pilih **Ganti launcher di pengaturan Android** dari dasbor, atau buka **Pengaturan → Aplikasi → Aplikasi default → Aplikasi beranda**. Pilih launcher bawaan. Matikan jam mengambang jika aktif. Jika wallpaper telah diganti, pilih ulang wallpaper sebelumnya di pengaturan Android. Android tidak menyediakan pemulihan otomatis gambar lama untuk Luma. Aplikasi dapat dihapus seperti biasa.

## Build dan uji

Jalankan dari akar repo dengan JDK 17, Gradle 8.9 dan SDK Android 35. Modul ini tidak memerlukan Rust atau Node.

```sh
gradle :launcher:assembleDebug
adb install -r launcher/build/outputs/apk/debug/launcher-debug.apk
```

Untuk menguji UI di Chromium dengan jembatan Android simulasi, gunakan lingkungan Python terpisah.

```sh
python -m pip install playwright
python -m playwright install chromium
python launcher/test_ui.py
```

Di perangkat Android, periksa tombol Home, pembukaan aplikasi, penolakan dan pencabutan izin, perpindahan launcher, serta opsi wallpaper saat perangkat dikunci dan dibuka. Pengujian Chromium hanya mencakup lapisan UI.

Font [Manrope](src/main/assets/OFL.txt) menggunakan SIL Open Font License. Gambar tema dibuat untuk Luma dengan bantuan AI.
