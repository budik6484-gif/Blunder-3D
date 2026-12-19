# Prisme Cut

Editor web 9:16 dalam folder prisme-cut. Video ditambahkan dari perangkat dan disimpan di IndexedDB pada browser yang sama; tidak dikirim ke Vercel. Ekspor video adalah MP4 jika encoder browser mendukung, WebM jika tidak. Ekspor MP3 hanya berisi audio dari potongan yang dipilih. Motion memakai Three.js, dengan cadangan 2D kalau WebGL tidak tersedia.

## Menjalankan

- npm ci && npm run dev untuk editor lokal. npm test && npm run build untuk memeriksa build.
- Di Vercel: pilih root directory prisme-cut dan framework Vite. Deploy branch prisme/video-editor. Untuk mencoba fungsi lokal gunakan Vercel CLI, bukan server Vite murni.
- MCP Streamable HTTP: /api/mcp. Tool validate_portrait_edit hanya memvalidasi data timeline, tidak membaca atau menulis file.
- /api/ai mengirim perintah teks, durasi, dan pengaturan edit ke Vercel AI Gateway. Masukkan API key sendiri pada antarmuka; key tidak ditulis ke disk atau disimpan di browser. Model bawaan openai/gpt-4.1-mini. Operator bisa mengganti model lewat PRISME_AI_MODEL. Kuota ditanggung pemilik key.
- Video: satu klip sumber per proyek, sampai 120 MB. Render maksimal 120 detik per ekspor, di tab aktif; file MP3 memerlukan sumber dengan trek audio dan ukuran maksimal 65 MB.
- Pilih Coba demo untuk melihat motion tanpa video sumber. Demo sengaja tidak punya audio.