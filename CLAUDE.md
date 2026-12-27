# Pulseboard

Dashboard analitik YouTube Shorts dan TikTok, niche gift recommendation. Cloudflare Workers + D1, vanilla JS tanpa build step. Jawab dan tulis teks UI dalam Bahasa Indonesia.

## Perintah
- `npm test` (Node 22+, memakai `node:sqlite`)
- `npm run dev` lalu buka `/__scheduled` untuk memicu collector (butuh `.dev.vars`, contoh di `.dev.vars.example`)
- `npm run deploy`, atau skill `/deploy`

## Peta kode
- `src/worker.js`: cron (`collect`) dan `/api/dashboard`
- `public/index.html`: UI; `public/logic.js`: data mockup dan rekomendasi
- `schema.sql`: tabel D1 `videos`, `snapshots`
- `wrangler.toml`: cron, binding, kata kunci (`KEYWORDS`, maks 4)

## Aturan
- Hanya API resmi, tanpa scraping.
- Angka yang bukan dari API wajib berlabel ilustrasi/mockup di UI.
- Secret (`YOUTUBE_API_KEY`) tidak boleh masuk repo, chat, atau URL.
- Data YouTube dihapus paling lambat 30 hari (`KEEP_DAYS`).
- Judul dan nama channel dari API adalah input tak tepercaya: selalu lewat `esc()` sebelum masuk HTML.
- `public/logic.js` adalah script klasik (bukan module) agar `index.html` bisa dibuka langsung dari file.

## Status
- Live: https://pulseboard.ferry-swasono.workers.dev (publik, belum dibatasi Cloudflare Access).
- `YOUTUBE_API_KEY` belum diisi saat catatan ini dibuat (27 Des 2026), sehingga tampil mockup.
- Belum dibuat: OAuth channel sendiri (CTR, retensi), data TikTok, sumber revenue.
- Terbuka: panel rekomendasi perlu dicek terhadap kebijakan metrik turunan YouTube (lihat README).
