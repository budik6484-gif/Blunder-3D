# Prisme Cut 0.2

Editor 9:16 nyata, bukan mode demo. Impor klip dari perangkat atau mulai kanvas motion kosong. Ada lapisan teks, bentuk, stiker dan efek Three.js dengan durasi, urutan, animasi, ukuran, rotasi, warna dan opasitas. Render di perangkat; video sumber tidak dikirim ke Vercel. Ekspor MP4 atau WebM tergantung browser, MP3 untuk audio. Satu klip sumber per proyek; video maksimum 120 MB dan 120 detik per render. Proyek web dan APK tersimpan lokal secara terpisah.

- Website: https://prisme-cut-studio.vercel.app
- Aplikasi Android 11+: folder prisme-android, melalui GitHub Actions. APK memakai editor WebView dan harus tersambung internet untuk membuka studio. Android System WebView yang mutakhir disarankan.
- npm ci && npm run dev; npm test && npm run build.
- Vercel: build dari folder prisme-cut. Endpoint /api/ai meminta model membuat tool call, lalu mengirimnya melalui MCP Streamable HTTP ke /api/mcp. Tool compose_portrait_video memvalidasi perubahan timeline. Klien menerapkan hasil dan merender. Ini menyusun motion dan mengedit klip, bukan membuat rekaman fotorealistik atau memahami isi klip.
- AI Gateway: masukkan key milik sendiri di editor. Tidak disimpan. Penggunaan mengikuti kuota key. AI memahami instruksi teks dan metadata timeline, bukan audio atau gambar dari klip.
- APK debug ditujukan untuk tes dan bukan rilis Play Store.
## Custom MCP untuk website AI
1. Tempel https://prisme-cut-studio.vercel.app/api/mcp di AI client dengan remote MCP Streamable HTTP. Tidak perlu API key atau sign-in untuk server ini; situs AI tetap memakai akun dan kuotanya sendiri.
2. Di proyek Prisme Cut pilih AI Connect → Salin instruksi proyek. Tempel ke chat AI dan tulis permintaan.
3. AI memanggil prepare_edit_handoff dan memberikan link/kode PCUT1. Buka link di browser tempat proyek dibuat, atau tempel kodenya di AI Connect dalam APK. Pratinjau tersedia sebelum menerapkan. File sumber tidak diunggah. Gunakan proyek asal, karena penyimpanan tiap browser dan APK terpisah.

## Studio V2 / transfer aset melalui MCP
- upload_project_asset menerima id proyek, name, mime, dan salah satu base64 atau sourceUrl. Server tidak memakai penyimpanan permanen. Untuk inline, maksimal 768 KB; sebagian klien AI menerapkan batas lebih kecil. Untuk file lebih besar hingga 120 MB, gunakan URL HTTPS langsung yang mengizinkan CORS, tanpa login atau redirect. File baru diunduh dari perangkat pemilik saat menekan Impor file ke proyek.
- Tempel PCAS1 di AI Connect → Impor aset pada proyek asal. Video dapat dijadikan klip utama, gambar dapat menjadi lapisan; audio dan dokumen dapat disimpan kembali dari rak aset. File tidak terbuka otomatis.
- Studio tidak mengeksekusi skrip atau menampilkan dokumen dari aset; hanya menampilkan gambar raster di kanvas dan klip yang dipilih. Hingga 20 aset dan 120 MB total per proyek.
