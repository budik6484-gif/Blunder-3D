# Blunder 3D

> **[Luma Launcher](launcher/README.md)** adalah aplikasi beranda Android terpisah di repo ini. Lihat panduan instalasi, tampilan, dan cara kembali ke launcher bawaan.

Editor objek 3D dan animasi sederhana untuk Android 11+ dengan WebView terbaru dan WebGL 2. Rust menghitung transformasi dan interpolasi melalui WebAssembly. Three.js menggambar adegan. Aplikasi bekerja offline tanpa akun. Format proyek JSON khusus aplikasi, belum mendukung berkas Blender atau ekspor video.

## Memulai

1. Unduh artefak Blunder-3D-Android-11 dari [workflow Android APK](https://github.com/budik6484-gif/Blunder-3D/actions/workflows/android.yml). Ekstrak ZIP lalu instal APK debug. Unduhan artefak GitHub memerlukan akun GitHub.
2. Ketuk objek untuk memilihnya. Gunakan alat orbit lalu cubit untuk zoom. Alat lain menggeser, memutar, atau mengubah skala. Buka panel kanan untuk angka XYZ dan warna.
3. Untuk membuat animasi, pilih Proyek baru. Pasang keyframe pada frame 0, pindah ke frame 120 lalu ubah rotasi Y ke 360. Setelah ada keyframe pertama, perubahan transformasi otomatis membuat keyframe di posisi waktu aktif. Putar untuk meninjau animasi pada 24 fps.
4. Editor menyimpan satu adegan otomatis. Salin JSON melalui menu Proyek sebelum mengganti proyek atau menghapus aplikasi.

## MCP

Hubungkan klien Streamable HTTP ke https://blunder-3d-mcp.vercel.app/api/mcp tanpa autentikasi. Gunakan animation_demo atau create_scene. Salin JSON hasilnya ke Proyek > Impor JSON / MCP. Server tidak menyimpan proyek atau mengendalikan ponsel. Fungsi Vercel berada di api/mcp.js dan dideploy terpisah dari workflow Android.

## Build

Gunakan JDK 17, Gradle 8.9, Android SDK 35, Rust stabil dan Node 22.

```sh
rustup target add wasm32-unknown-unknown
cargo test --locked
npm ci
npm test
npm run build
gradle :app:assembleDebug
```

Hasil build ada di app/build/outputs/apk/debug/app-debug.apk. APK debug dari runner berbeda dapat memiliki tanda tangan berbeda. Cadangkan JSON sebelum menghapus versi lama.
