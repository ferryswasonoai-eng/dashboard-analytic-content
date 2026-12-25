const API = 'https://www.googleapis.com/youtube/v3';
const SHORT_MAX_SEC = 180;
const KEEP_DAYS = 30; // YouTube API Services: data non-authorized disegarkan/dihapus <= 30 hari

export function parseDuration(iso) {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(iso || '');
  if (!m) return 0;
  const [, d = 0, h = 0, min = 0, s = 0] = m;
  return +d * 86400 + +h * 3600 + +min * 60 + +s;
}

async function yt(path, params, key) {
  const url = `${API}/${path}?${new URLSearchParams(params)}`;
  // Key dikirim lewat header agar tidak tercatat di log URL.
  const res = await fetch(url, { headers: { 'x-goog-api-key': key } });
  if (!res.ok) throw new Error(`YouTube ${path} ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

export async function collect(env, now = new Date()) {
  if (!env.YOUTUBE_API_KEY) return { skipped: 'YOUTUBE_API_KEY belum diisi' };
  const publishedAfter = new Date(now - 7 * 864e5).toISOString();
  const keywords = env.KEYWORDS.split(',').map(s => s.trim()).filter(Boolean).slice(0, 4);
  const ids = new Set();
  for (const q of keywords) {
    const found = await yt('search', {
      part: 'id', type: 'video', q, order: 'viewCount', videoDuration: 'short',
      regionCode: env.REGION, publishedAfter, maxResults: '25',
    }, env.YOUTUBE_API_KEY);
    for (const item of found.items || []) ids.add(item.id.videoId);
  }

  const all = [...ids];
  const videos = [];
  for (let i = 0; i < all.length; i += 50) {
    const page = await yt('videos', { part: 'snippet,contentDetails,statistics', id: all.slice(i, i + 50).join(',') }, env.YOUTUBE_API_KEY);
    videos.push(...(page.items || []));
  }

  const takenAt = now.toISOString();
  const statements = [];
  for (const v of videos) {
    const duration = parseDuration(v.contentDetails.duration);
    if (!duration || duration > SHORT_MAX_SEC || v.statistics.viewCount === undefined) continue;
    statements.push(
      env.DB.prepare('INSERT OR REPLACE INTO videos VALUES (?,?,?,?,?,?,?)').bind(
        v.id, v.snippet.title, v.snippet.channelTitle, v.snippet.thumbnails?.medium?.url ?? null,
        duration, v.snippet.publishedAt, takenAt),
      env.DB.prepare('INSERT OR REPLACE INTO snapshots VALUES (?,?,?,?,?)').bind(
        v.id, takenAt, +v.statistics.viewCount,
        v.statistics.likeCount === undefined ? null : +v.statistics.likeCount,
        v.statistics.commentCount === undefined ? null : +v.statistics.commentCount),
    );
  }
  const cutoff = new Date(now - KEEP_DAYS * 864e5).toISOString();
  statements.push(
    env.DB.prepare('DELETE FROM snapshots WHERE taken_at < ?').bind(cutoff),
    env.DB.prepare('DELETE FROM videos WHERE refreshed_at < ?').bind(cutoff),
  );
  await env.DB.batch(statements);
  return { saved: (statements.length - 2) / 2 };
}

export async function dashboard(env) {
  const top = await env.DB.prepare(
    `SELECT v.id, v.title, v.channel, v.thumb, v.duration_sec AS durationSec, v.published_at AS publishedAt,
            s.views, s.likes, s.comments, s.taken_at AS takenAt
     FROM snapshots s JOIN videos v ON v.id = s.video_id
     WHERE s.taken_at = (SELECT MAX(taken_at) FROM snapshots)
     ORDER BY s.views DESC LIMIT 10`).all();
  const rows = top.results;
  if (!rows.length) return { updatedAt: null, youtube: null };
  const marks = rows.map(() => '?').join(',');
  const history = await env.DB.prepare(
    `SELECT video_id AS id, views FROM snapshots
     WHERE video_id IN (${marks}) AND taken_at >= ? ORDER BY taken_at`)
    .bind(...rows.map(r => r.id), new Date(Date.parse(rows[0].takenAt) - 864e5).toISOString()).all();
  return {
    updatedAt: rows[0].takenAt,
    youtube: rows.map(r => ({
      ...r,
      url: `https://www.youtube.com/shorts/${r.id}`,
      history: history.results.filter(h => h.id === r.id).map(h => h.views),
    })),
  };
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(collect(env));
  },
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/dashboard') return env.ASSETS.fetch(request);
    return Response.json(await dashboard(env), { headers: { 'cache-control': 'max-age=300' } });
  },
};
