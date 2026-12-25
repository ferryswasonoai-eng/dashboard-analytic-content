import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { collect, dashboard, parseDuration } from '../src/worker.js';
import '../public/logic.js';

function d1() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const prepare = sql => {
    const make = args => ({
      bind: (...a) => make(a),
      run: async () => db.prepare(sql).run(...args),
      all: async () => ({ results: db.prepare(sql).all(...args) }),
    });
    return make([]);
  };
  return { prepare, batch: async list => { for (const s of list) await s.run(); } };
}

const video = (id, duration, views) => ({ id, contentDetails: { duration }, statistics: { viewCount: String(views) },
  snippet: { title: 'Kado ' + id, channelTitle: 'c', publishedAt: '2026-12-20T00:00:00Z', thumbnails: {} } });

test('parseDuration', () => {
  assert.equal(parseDuration('PT2M5S'), 125);
  assert.equal(parseDuration('P0D'), 0);
});

test('collect menyaring >180 dtk, mengurutkan, dan menyimpan riwayat', async t => {
  let views = 100;
  t.mock.method(globalThis, 'fetch', async url => Response.json(String(url).includes('/search?')
    ? { items: [{ id: { videoId: 'a' } }, { id: { videoId: 'b' } }, { id: { videoId: 'long' } }] }
    : { items: [video('a', 'PT20S', views), video('b', 'PT40S', views * 2), video('long', 'PT3M30S', 9999)] }));
  const env = { DB: d1(), YOUTUBE_API_KEY: 'k', KEYWORDS: 'kado', REGION: 'ID' };
  assert.deepEqual(await collect(env, new Date('2026-12-25T01:17:00Z')), { saved: 2 });
  views = 300;
  await collect(env, new Date('2026-12-25T02:17:00Z'));
  const out = await dashboard(env);
  assert.deepEqual(out.youtube.map(r => r.id), ['b', 'a']);
  assert.deepEqual(out.youtube[0].history, [200, 600]);
});

test('tanpa API key tidak memanggil YouTube', async () => {
  assert.ok((await collect({})).skipped);
});

test('mockup 10 baris dan rekomendasi', () => {
  const rows = globalThis.Pulse.mock('tiktok', 500000);
  assert.equal(rows.length, 10);
  assert.ok(globalThis.Pulse.recommend(rows).length >= 2);
});
