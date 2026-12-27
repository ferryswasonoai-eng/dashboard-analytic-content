---
name: deploy
description: Deploy Pulseboard ke Cloudflare Workers dan verifikasi situs live. Pakai hanya saat diminta deploy.
---

1. Jalankan `npm test`; berhenti bila gagal.
2. Bila `schema.sql` berubah, terapkan ke D1: `npx wrangler d1 execute pulseboard --remote --file=schema.sql`.
3. Jalankan `npm run deploy`.
   - Di sesi cloud, wrangler bisa gagal karena tidak ada token atau `api.cloudflare.com` diblokir. Gunakan connector Cloudflare: assets upload session, PUT script (binding sama dengan `wrangler.toml`, termasuk `ASSETS`), schedules, subdomain. Cocokkan SHA-256 isi yang diunggah dengan file repo.
4. Verifikasi `/`, `/logic.js`, `/api/dashboard` di https://pulseboard.ferry-swasono.workers.dev (host harus diizinkan di environment).
5. Laporkan hasil, termasuk apakah data LIVE atau MOCKUP.
