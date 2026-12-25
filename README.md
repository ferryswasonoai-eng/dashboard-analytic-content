# Pulseboard: analitik konten YouTube Shorts dan TikTok

Niche awal: **gift recommendation**. Stack: Cloudflare Workers (cron + API + file statis) dan D1.

## Workflow

```mermaid
flowchart LR
  C[Cron tiap jam] --> S[search.list: 3 kata kunci, 7 hari, order viewCount]
  S --> V[videos.list: durasi, view, like, komentar]
  V --> F[Filter <= 180 detik]
  F --> D[(D1: snapshot per jam, hapus > 30 hari)]
  D --> A[/api/dashboard: top 10 + riwayat 24 jam/]
  A --> U[Dashboard: KPI, tabel, tren, rekomendasi]
  M[Data mockup] -.tanpa live.-> U
```

## Status data

| Data | YouTube Shorts | TikTok |
|---|---|---|
| Top 10 tren, view, like, durasi | Live (API key) | Mockup: tidak ada API publik gratis untuk penggunaan komersial |
| CTR thumbnail | Mockup. Hanya channel sendiri (Reporting API, OAuth), belum diimplementasi | Mockup |
| Retensi | Mockup. Hanya channel sendiri (Analytics API, OAuth), belum diimplementasi | Mockup |

Tidak ada scraping: integrasi hanya lewat API resmi.

## Menjalankan

Tanpa akun apa pun: buka `public/index.html` (mockup). Tes: `npm test` (Node 22+).

URL: https://pulseboard.ferry-swasono.workers.dev (D1 `pulseboard` sudah dibuat dan berisi skema).

Mengaktifkan data live:
1. Google Cloud Console: buat project, aktifkan *YouTube Data API v3*, buat API key.
2. Cloudflare Dashboard: Workers & Pages > pulseboard > Settings > Variables and Secrets, tambah **Secret** `YOUTUBE_API_KEY`.

Deploy ulang: `npx wrangler deploy`.

Data live muncul setelah cron pertama. Lokal: isi `.dev.vars`, jalankan `npx wrangler dev --test-scheduled`, panggil `/__scheduled`.

## Batasan

- Kuota: `search.list` 100 panggilan/hari (bucket terpisah). 3 kata kunci x 24 run = 72. Maksimal 4 kata kunci.
- "Trend" di sini = view terbanyak untuk video yang terbit 7 hari terakhir pada kata kunci tersebut. `chart=mostPopular` tidak dipakai karena sejak 21 Juli 2025 hanya memuat Music, Movies, Gaming.
- Filter Shorts memakai durasi <= 180 detik; API tidak menandai Shorts, jadi video pendek non-Shorts bisa ikut.
- TikTok Display API hanya untuk video akun yang memberi izin; Research API untuk peneliti non-komersial.
- **Kepatuhan:** kebijakan YouTube API membatasi metrik turunan dan agregasi. Panel rekomendasi (median durasi, frekuensi kata, pertambahan view) perlu dicek terhadap kebijakan tersebut sebelum dipakai di luar prototipe.
- URL hasil deploy bersifat publik; batasi dengan Cloudflare Access bila hanya untuk internal.

## Referensi

- https://developers.google.com/youtube/v3/determine_quota_cost
- https://developers.google.com/youtube/data/revision_history
- https://developers.google.com/youtube/analytics/revision_history
- https://developers.google.com/youtube/terms/developer-policies
- https://developers.tiktok.com/docs/en/tiktok-api-v1-video-list
- https://developers.cloudflare.com/workers/platform/limits/
