// Brinco's small anonymous leaderboard. No account, no IP or fingerprint stored.
const json = (body, status = 200) => Response.json(body, { status, headers: {
  'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'
}});
const validId = id => typeof id === 'string' && /^[a-f0-9]{32}$/.test(id);
const nickname = s => typeof s === 'string' ? s.normalize('NFKC').trim().replace(/\s+/gu, ' ') : '';
async function smallJson(request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new Error('invalid');
  const reader = request.body?.getReader();
  if (!reader) throw new Error('invalid');
  const chunks = []; let size = 0;
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 1024) { await reader.cancel(); throw new Error('invalid'); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes));
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      if (request.method === 'GET' && url.pathname === '/api/ranking') {
        const {results} = await env.DB.prepare(
          'SELECT nickname, best_ms, yarn FROM players ORDER BY best_ms IS NULL, best_ms, best_at, nickname LIMIT 100'
        ).all();
        const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM players').first('n');
        return json({players: count, ranking: results});
      }
      if (request.method !== 'POST' || !['/api/player', '/api/finish'].includes(url.pathname)) return json({error: 'No encontrado'}, 404);
      if (request.headers.get('origin') && request.headers.get('origin') !== url.origin) return json({error:'Origen no permitido'}, 403);
      let body;
      try { body = await smallJson(request); } catch { return json({error:'Datos no válidos'}, 400); }
      if (!body || !validId(body.id)) return json({error:'ID no válido'}, 400);
      // The anonymous browser ID is never returned by public reads.
      const now = Date.now();
      if (url.pathname === '/api/player') {
        const name = nickname(body.nickname);
        if (!name || [...name].length > 24 || !/^[\p{L}\p{M}\p{N} _.'’\-]+$/u.test(name)) return json({error:'Usa un apodo de 1–24 caracteres (letras, números o espacios).'}, 400);
        const exists = await env.DB.prepare('SELECT nickname FROM players WHERE id=?').bind(body.id).first();
        if (!exists) {
          const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM players').first('n');
          if (n >= 1000) return json({error:'Ranking lleno'}, 429);
        }
        await env.DB.prepare('INSERT INTO players (id,nickname,created_at,last_seen) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET nickname=excluded.nickname,last_seen=excluded.last_seen').bind(body.id,name,now,now).run();
        return json({ok:true});
      }
      const {clockMs, yarn} = body;
      // The same formula as marca.js, calculated on the server. Casual, client-trusted competition.
      if (!Number.isInteger(clockMs) || clockMs < 1000 || clockMs > 7200000 || !Number.isInteger(yarn) || yarn < 0 || yarn > 1000) return json({error:'Marca no válida'}, 400);
      const best = Math.max(0, clockMs - yarn * 100);
      if (best < 1000) return json({error:'Marca no válida'}, 400);
      const result = await env.DB.prepare(
        'UPDATE players SET last_seen=?, best_ms=CASE WHEN best_ms IS NULL OR ? < best_ms THEN ? ELSE best_ms END, clock_ms=CASE WHEN best_ms IS NULL OR ? < best_ms THEN ? ELSE clock_ms END, yarn=CASE WHEN best_ms IS NULL OR ? < best_ms THEN ? ELSE yarn END, best_at=CASE WHEN best_ms IS NULL OR ? < best_ms THEN ? ELSE best_at END WHERE id=?'
      ).bind(now,best,best,best,clockMs,best,yarn,best,now,body.id).run();
      if (!result.meta.changes) return json({error:'Guarda tu apodo primero'}, 404);
      return json({ok:true,bestMs:await env.DB.prepare('SELECT best_ms FROM players WHERE id=?').bind(body.id).first('best_ms')});
    } catch (e) { console.error('Leaderboard request failed:', e?.name); return json({error:'Ranking temporalmente no disponible'}, 503); }
  }
};
