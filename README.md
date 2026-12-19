# Velarift Game Deck

Launcher landscape untuk HP Android 11+ dari berbagai merek, termasuk yang tidak punya Game Mode bawaan. Orientasi game tetap mengikuti aplikasi masing-masing.

Launcher Android 11+ dari cabang Velarift di Blunder-3D. Proyek editor 3D lama tetap ada di `main`.

- Tambahkan game dari aplikasi yang bisa dibuka; ketuk untuk main, tahan untuk menghapus dari daftar.
- Splash peluncuran biru dan audio opsional. Menu layar mengambang bisa ditarik turun atau diketuk.
- Seimbang dan Laju menjaga notifikasi normal; Laju memakai handle lebih ringkas. Boost menyaring notifikasi prioritas, Super Boost memakai Jangan Ganggu. Ketika sesi dihentikan, aplikasi melepaskan pengaturan DND miliknya. Izin perlu diaktifkan jika ingin menggunakannya.
- Crosshair opsional tidak menangkap sentuhan. Periksa aturan game sebelum menyalakannya.
- YouTube menggunakan permintaan multi-window Android. Hasil freeform/split/PiP bergantung pada Android, OEM dan aplikasi. Tidak memakai root, ADB di perangkat pengguna, Accessibility Service, ataupun bypass.
- Pembaruan: aktifkan pengecekan di Pengaturan. Rilis publik bertag `velarift-vMAJOR.MINOR.PATCH` akan memunculkan notifikasi untuk versi lebih baru. Tidak menginstal otomatis. Untuk pembaruan APK produksi, tanda tangani semua rilis dengan **key rilis yang sama**, pertahankan ID `io.github.budik6484.velarift`, dan naikkan versionCode. Jangan menimpa instalasi debug dengan rilis bertanda tangan berbeda.
- Tidak menjanjikan FPS atau overclock: aplikasi umum tidak dapat menaikkan clock atau mengubah pengaturan internal game. Perangkat mengontrol sendiri kapan panel boleh ditampilkan.

Build dengan JDK 17, Android SDK 35 dan Gradle 8.9:
`gradle :app:assembleDebug :app:lintDebug`.
APK debug: `app/build/outputs/apk/debug/app-debug.apk`. GitHub Actions mengunggah APK sebagai artefak setelah build dan lint berhasil.
