# Luma OS 2.0 · Fahri

[Unduh APK rilis untuk Android 11 ke atas](https://raw.githubusercontent.com/budik6484-gif/Blunder-3D/luma-updates/Luma-3.apk) · [Semua berkas rilis](https://github.com/budik6484-gif/Blunder-3D/tree/luma-updates)

Luma adalah aplikasi beranda yang bisa dihapus seperti aplikasi Android biasa. Luma membutuhkan Android System WebView terbaru. Paket `studio.luma` bisa dipasang bersama editor Blunder 3D.

<p>
  <img src="preview/home-390.png" width="30%" alt="Beranda bertema Pesisir">
  <img src="preview/panel.png" width="30%" alt="Pusat kontrol Luma">
  <img src="preview/wifi.png" width="30%" alt="Panel kecil Wi-Fi">
</p>
<p>
  <img src="preview/settings.png" width="30%" alt="Pengaturan Luma">
  <img src="preview/lock.png" width="30%" alt="Posisi jam layar kunci">
  <img src="preview/update.png" width="30%" alt="Simulasi pemberitahuan versi baru">
</p>

Pratinjau diambil dari pengujian Chromium dengan daftar aplikasi dan status perangkat simulasi.

## Instalasi dan pembaruan

1. Pasang APK rilis di atas. Jika Android meminta konfirmasi sumber unduhan atau pemeriksaan Play Protect, ikuti petunjuk Android dan biarkan perlindungan tetap aktif.
2. Ketuk jam atau logo Luma untuk masuk ke **Personalisasi**. Pilih **Launcher default** dan konfirmasi di Android. Luma bisa dicoba tanpa dijadikan default.
3. Di bagian bawah **Personalisasi**, aktifkan **Notifikasi versi baru**. Pada Android 13 ke atas izinkan notifikasi jika diminta. Pemeriksaan otomatis saat membuka Luma dibatasi sekitar dua kali sehari setelah pemeriksaan berhasil. Android juga dapat menjadwalkan pemeriksaan harian saat notifikasi diaktifkan. Waktu pemeriksaan bergantung pada koneksi dan penghematan daya.
4. Ketuk **Periksa pembaruan** untuk mengecek langsung. Saat versi baru terdeteksi, ketuk pemberitahuan atau **Unduh versi terbaru**. Peramban mengunduh APK dari GitHub. Buka berkas tersebut dan konfirmasikan pembaruan di Android.

Versi 1.0 belum memiliki pemeriksa pembaruan. Pengguna dapat langsung memasang 2.0 tanpa melalui 1.1. Rilis memakai riwayat penandatanganan v3 yang mencakup kunci awal dengan sidik jari SHA-256 `2e622c82e2f2ef289bda956f260f6bafea7159135a9257c8838a19d8081f9d71`. Versi debug lama dari GitHub Actions bisa memiliki kunci lain sehingga Android akan menolak pembaruan di tempat. Jangan menghapus instalasi lama jika masih membutuhkan pengaturan di dalamnya. Build debug baru menggunakan ID berbeda, `studio.luma.dev`.

## Beranda dan pusat kontrol

1. Usap ke atas untuk membuka daftar aplikasi atau ketuk **Cari aplikasi**. Tekan lama aplikasi dalam daftar untuk menyematkannya. Di **Atur aplikasi favorit**, ketuk posisi untuk mengganti aplikasi atau tekan lama untuk mengosongkan posisi.
2. Pilih tema Pesisir, Senja, Aurora, atau Sutra. Ikon SVG dipakai untuk kategori yang dikenali. Aplikasi lain memakai ikon asli. Animasi pembukaan berawal dari ikon aplikasi jika didukung Android. Pilih **Animasi buka aplikasi** untuk mengubahnya.
3. Usap ke bawah di beranda atau ketuk indikator di kanan atas untuk membuka pusat kontrol. Ketuk **Wi-Fi** lalu **Pilih jaringan Wi-Fi** untuk membuka pemilih Android. Penggeser matahari mengatur kecerahan jendela Luma saja. Ketuk **A** untuk mengikuti sistem. Penggeser suara mengubah volume media. Kontrol lainnya membuka panel atau setelan Android. Panel notifikasi asli tetap tersedia dari tepi atas layar.
4. Untuk **Jam mengambang**, aktifkan sakelar dan berikan izin **Tampil di atas aplikasi lain** untuk Luma. Geser jam untuk memindahkannya. Ketuk × untuk menutupnya. Cabut izin lewat **Kelola izin tampilan**.

## Layar kunci

Di **Personalisasi → Layar kunci**, pilih posisi atas, tengah, atau bawah. Gaya dan format 12 atau 24 jam mengikuti beranda. Ketuk **Lihat pratinjau** untuk melihat jam layar penuh.

- **Jam layar penuh** bersifat opsional. Jika Luma adalah beranda default dan terlihat saat layar dimatikan, Luma mencoba menampilkan jam di depan layar kunci Android. Beberapa perangkat membatasi pembukaan tampilan ini. Ketuk atau usap ke atas untuk kembali ke Android. Luma tidak meminta PIN atau mengelola biometrik.
- **Wallpaper hidup** dapat diterapkan di pemilih sistem jika perangkat mendukung tujuan layar kunci. Aktifkan **Jam pada wallpaper hidup** untuk menggambar jam di wallpaper. Jika jam bawaan bertumpuk, pindah posisi atau matikan jam wallpaper.
- **Pasang gambar saja** mengubah latar statis layar kunci setelah konfirmasi.

## Privasi dan tanda tangan

Luma membaca daftar aplikasi yang dapat dibuka, status koneksi, dan volume perangkat secara lokal. Pemeriksaan versi meminta `latest.json` melalui HTTPS dari GitHub. GitHub menerima informasi koneksi seperti alamat IP. Luma tidak mengirim daftar aplikasi, kredensial Wi-Fi, atau pengaturan pribadi. WebView hanya memuat aset lokal. Android mengelola akses jaringan dan pemasangan APK.

Nama pada sertifikat rilis adalah Fahri. Sidik jari SHA-256 sertifikat adalah `9f551d98c4aa2a55605576f2d4a551799befecfb60424a3c40bae68aa43e4df7`. Ini sertifikat yang ditandatangani sendiri. [Verifikasi pengembang Android](https://developer.android.com/developer-verification) memerlukan proses resmi pemilik akun. Play Protect menentukan penilaian keamanan secara independen.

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

## Menerbitkan versi berikutnya

Naikkan `versionCode` dan `versionName` di `launcher/build.gradle`. Gunakan kunci pengembang yang sama dan berkas riwayat sertifikat. Simpan cadangan pribadi di luar repo. Contoh di bawah mengasumsikan Android Build Tools 35 ada di PATH, modul Python `cryptography` terpasang dan `KEY_DIR` berisi berkas penandatanganan pribadi.

```sh
gradle :launcher:assembleRelease
zipalign -p 4 launcher/build/outputs/apk/release/launcher-release-unsigned.apk aligned.apk
apksigner sign --ks "$KEY_DIR/fahri.p12" --ks-pass "file:$KEY_DIR/password" \
  --lineage "$KEY_DIR/lineage" --rotation-min-sdk-version 28 \
  --v1-signing-enabled false --v2-signing-enabled false --debuggable-apk-permitted false \
  --out release.apk aligned.apk
git worktree add ../luma-feed luma-updates
python launcher/publish.py release.apk ../luma-feed "$KEY_DIR/fahri.p12" "$KEY_DIR/password"
```

Uji APK dan periksa isi checkout rilis. Commit APK baru dan `latest.json` bersamaan, lalu push ke branch `luma-updates`. Nama berkas memakai kode versi. Skrip menolak APK debug dan kunci yang berbeda dari sertifikat APK. Aplikasi memeriksa tanda tangan metadata dengan sertifikat instalasi dan hanya menawarkan kode versi yang lebih tinggi. Android memeriksa tanda tangan APK saat pemasangan.
