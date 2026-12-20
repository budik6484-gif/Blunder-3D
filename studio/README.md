# Rakit Studio

[Unduh dari Rakit Market](https://rakit-market.vercel.app/app/827FC82D78) · [Portal pengembang](https://rakit-market.vercel.app/developer)

<p><img width="30%" src="preview/load.png" alt="Pembuka Rakit"><img width="30%" src="preview/studio.png" alt="Proyek Rakit"><img width="30%" src="preview/editor.png" alt="Editor dan pratinjau"></p>

Rakit Studio adalah IDE seluler untuk Android 11+ dengan Android System WebView terbaru. Anda bisa menggabungkan komponen visual dengan HTML, CSS, dan JavaScript. Hasilnya dikemas menjadi aplikasi Android dengan aktivitas WebView sendiri. Versi ini belum mengompilasi proyek Kotlin, Java, Compose, atau dependensi Gradle milik pengguna.

## Memulai

1. Pilih **Proyek baru** atau templat. Masukkan nama, ID paket unik, versi tampilan, kode versi dan ikon PNG atau foto. Ketuk nama proyek di editor untuk mengubahnya.
2. Di tab Visual, tambahkan judul, teks, kolom isian, atau tombol. Ketuk blok untuk mengubah isi atau pesan saat tombol diketuk. Panah mengubah urutan.
3. Di tab Kode, tulis isi body HTML, CSS, dan JS. Ketuk ikon mata untuk membagi tampilan atau pilih Live untuk mencoba hasilnya. Pratinjau memakai iframe terisolasi sehingga akses penyimpanan dan jaringan berbeda dari APK hasil ekspor.
4. Perubahan disimpan otomatis di penyimpanan WebView lokal. Tombol Simpan menyimpan perubahan segera. Jika ruang penyimpanan habis, ekspor ZIP. ZIP berisi kode sumber, ikon, HTML gabungan dan project.json. Versi ini belum mendukung impor ZIP.
5. Tombol putar membangun APK lokal dan membuka pemasang Android. Android dapat meminta izin pemasangan dan konfirmasi. Menu Ekspor menyediakan APK, AAB, dan ZIP melalui pemilih berkas Android.
6. Di tab AI, ketuk ikon kunci untuk menyimpan API key OpenRouter. Saat diminta, Studio mengirim perintah, blok dan kode proyek ke `meta/muse-ember`. Kredit dibebankan oleh OpenRouter. Tinjau dahulu hasilnya. Tekan Terapkan kode untuk mengganti ketiga sumber, atau kembali tanpa menerapkan. Jangan sertakan rahasia di dalam proyek. Kunci AI dienkripsi dengan Android Keystore dan tidak disertakan dalam proyek atau hasil ekspor.

## Pembaruan aplikasi

Studio menghasilkan satu kunci penandatanganan di Android Keystore per instalasi. Simpan instalasi dan data Studio untuk menerbitkan pembaruan. Kunci ini tidak ikut diekspor. Untuk distribusi jangka panjang, siapkan proses penandatanganan dan pencadangan sendiri sebelum merilis ke publik. AAB perlu memenuhi syarat distribusi toko tujuan, termasuk persyaratan target SDK yang berlaku.

Unggah APK melalui [portal](https://rakit-market.vercel.app/developer). Cadangkan kunci pengembang portal secara privat. Kunci tersebut mengelola daftar di situs dan berbeda dari kunci penandatanganan Android maupun kunci OpenRouter. Untuk memperbarui aplikasi, pertahankan ID paket dan tanda tangan lalu naikkan kode versi.

## Build

Jalankan dari akar repo dengan JDK 17, Gradle 8.9, Android SDK 35, Build Tools 35.0.0 dan bundletool 1.18.2. Workflow `.github/workflows/studio.yml` memuat langkah build dan uji emulator lengkap.

```sh
export PATH="$ANDROID_HOME/build-tools/35.0.0:$PATH"
export PLATFORM="$ANDROID_HOME/platforms/android-35/android.jar"
export BUNDLETOOL="$PWD/bundletool.jar"
bash studio/runtime/prepare.sh
gradle :studio:assembleDebug
```

Skrip prepare menghasilkan dua template biner dari runtime Java dan manifest di repo. Mesin Builder mengganti metadata, ikon, resource paket dan HTML lalu menandatangani hasil memakai apksig. Bangun ulang template jika runtime berubah. Jangan memasang APK debug di atas APK rilis karena sertifikatnya berbeda.

Pengujian UI memerlukan Python Playwright dan Chromium. Jalankan `python studio/tests/ui.py`. Variabel CHROMIUM dapat diisi lokasi Chromium lokal. Uji ini memakai proyek sementara di profil terisolasi.

Manrope memakai [SIL Open Font License](src/main/assets/OFL.txt).
