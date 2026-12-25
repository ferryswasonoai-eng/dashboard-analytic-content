// Data mockup (ILUSTRASI) + mesin rekomendasi. Tanpa dependensi.
(function (g) {
  const TITLES = {
    youtube: ['5 Kado Akhir Tahun di Bawah 100 Ribu', 'Unboxing Hampers Kantor', 'Kado Wisuda Anti Mainstream', 'Rekomendasi Hadiah untuk Ayah',
      'Gift Guide untuk Gamer', 'Kado Anniversary Simpel', 'DIY Buket Snack 10 Menit', 'Hadiah untuk Teman WFH', 'Kado Bayi yang Terpakai', 'Tukar Kado: Budget 50 Ribu'],
    tiktok: ['Racun Kado Lucu Under 50K', 'Isi Hampers Estetik', 'Kado untuk Pacar Cowok', 'Gift Box Skincare', 'Hadiah Guru yang Berkesan',
      'Kado Pindah Rumah', 'Surprise Ulang Tahun Ibu', 'Barang Unik buat Kado', 'Packing Kado Tanpa Selotip', 'Wishlist Tahun Baru'],
  };
  const DUR = [21, 34, 18, 47, 29, 58, 24, 31, 72, 26];

  function rnd(seed) { const x = Math.sin(seed) * 10000; return x - Math.floor(x); }

  // Deterministik per jam: angka berubah tiap pergantian jam.
  function mock(platform, hour) {
    const p = platform === 'tiktok' ? 500 : 0;
    return TITLES[platform].map((title, i) => {
      const base = 180000 - i * 14000 + Math.floor(rnd(i + p + 1) * 9000);
      const rate = 300 + rnd(i + p + 7) * 1500;
      const history = Array.from({ length: 24 }, (_, h) =>
        Math.round(base + rate * (((hour - 23 + h) % 720) + rnd(hour - 23 + h + i + p) * 0.8)));
      const views = history[23];
      return { id: platform + i, title, channel: 'Kreator contoh ' + (i + 1), durationSec: DUR[(i + (p ? 3 : 0)) % 10],
        views, likes: Math.round(views * (0.03 + rnd(i + p) * 0.05)), comments: Math.round(views * 0.004), history,
        ctr: 3 + rnd(i + p + 3) * 6, retention: 55 + rnd(i + p + 5) * 35 };
    }).sort((a, b) => b.views - a.views);
  }

  const STOP = new Set('yang untuk dan di ke dari the a to for of in on with your buat ini itu shorts short'.split(' '));
  const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  function recommend(rows) {
    if (rows.length < 3) return [];
    const out = [];
    const d = rows.map(r => r.durationSec);
    out.push({ title: 'Durasi', text: `Median top ${rows.length}: ${Math.round(median(d))} detik (rentang ${Math.min(...d)}–${Math.max(...d)}). Uji 2 versi di sekitar median.` });
    const count = {};
    for (const r of rows) for (const w of new Set(r.title.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []))
      if (!STOP.has(w)) count[w] = (count[w] || 0) + 1;
    const words = Object.entries(count).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 4);
    if (words.length) out.push({ title: 'Kata di judul', text: words.map(([w, n]) => `${w} (${n}×)`).join(', ') });
    const grow = r => r.history && r.history.length > 1 ? r.history[r.history.length - 1] - r.history[0] : 0;
    const fast = [...rows].sort((a, b) => grow(b) - grow(a))[0];
    if (grow(fast) > 0) out.push({ title: 'Tema naik tercepat', text: `"${fast.title}" bertambah ${grow(fast).toLocaleString('id-ID')} view dalam riwayat tersimpan (maks. 24 jam).` });
    return out;
  }

  g.Pulse = { mock, recommend };
})(typeof window === 'undefined' ? globalThis : window);
