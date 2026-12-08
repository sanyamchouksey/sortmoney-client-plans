/* Online saving: each client's plan, as edited on the page, kept in Cloudflare's D1 database (bound as env.PLANS in
   wrangler.toml). It is reached only through the password gate (server/access.js), at /<client>/data:
     GET  → { version, savedAt, data }   (version 0 and data null if nothing has been saved online yet)
     PUT  ← { version, data }            saves, if `version` is still the latest; otherwise 409 with the latest copy,
                                          so a stale tab never overwrites newer changes made on another device.
   Before a change replaces a copy that had sat unchanged for an hour or more, that copy is kept in plan_history
   (the last 200 per plan), so an earlier version can always be recovered. */

const MAX = 1_000_000;            // characters: a plan is usually well under 100,000
const QUIET = 60 * 60 * 1000;     // a copy unchanged this long is kept in history before it is replaced
const KEEP = 200;

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });

let ready = false;
async function setup(db) {
  if (ready) return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS plans (id TEXT PRIMARY KEY, data TEXT NOT NULL, version INTEGER NOT NULL, updated_at TEXT NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS plan_history (id TEXT NOT NULL, version INTEGER NOT NULL, data TEXT NOT NULL, saved_at TEXT NOT NULL, PRIMARY KEY (id, version))')
  ]);
  ready = true;
}

const latest = (db, id) => db.prepare('SELECT data, version, updated_at FROM plans WHERE id = ?').bind(id).first();
const copy = row => ({ version: row.version, savedAt: row.updated_at, data: JSON.parse(row.data) });

/* Copies of a plan in the newer design: the first time a copy is opened, its online version starts as the
   original's latest saved version; after that the two are saved separately. */
const COPY_OF = { yashkarwa1: 'yashkarwa', drgauravsorted1: 'drgauravsorted' };

export async function planData(request, env, id) {
  const db = env.PLANS;
  if (!db) return json({ error: 'Online saving is not set up.' }, 503);
  await setup(db);

  if (request.method === 'GET') {
    if (COPY_OF[id] && !(await latest(db, id)))
      await db.prepare('INSERT INTO plans (id, data, version, updated_at) SELECT ?, data, 1, ? FROM plans WHERE id = ? ON CONFLICT (id) DO NOTHING')
        .bind(id, new Date().toISOString(), COPY_OF[id]).run();
    const row = await latest(db, id);
    return json(row ? copy(row) : { version: 0, savedAt: null, data: null });
  }

  if (request.method === 'PUT') {
    // only the plan page itself may save (a page on another site cannot)
    if (request.headers.get('Origin') !== new URL(request.url).origin) return json({ error: 'Not allowed.' }, 403);
    if (!(request.headers.get('Content-Type') || '').startsWith('application/json')) return json({ error: 'Expected JSON.' }, 415);
    const text = await request.text();
    if (text.length > MAX) return json({ error: 'This plan is too large to save online.' }, 413);
    let body;
    try { body = JSON.parse(text); } catch { return json({ error: 'Could not read the plan.' }, 400); }
    const base = body?.version, data = body?.data;
    if (!Number.isInteger(base) || base < 0 || !data || typeof data !== 'object' || Array.isArray(data)) return json({ error: 'Could not read the plan.' }, 400);

    const now = new Date().toISOString(), str = JSON.stringify(data), next = base + 1;
    const write = base === 0
      ? db.prepare('INSERT INTO plans (id, data, version, updated_at) VALUES (?, ?, 1, ?) ON CONFLICT (id) DO NOTHING').bind(id, str, now)
      : db.prepare('UPDATE plans SET data = ?, version = ?, updated_at = ? WHERE id = ? AND version = ?').bind(str, next, now, id, base);
    const results = await db.batch([
      db.prepare('INSERT OR IGNORE INTO plan_history (id, version, data, saved_at) SELECT id, version, data, updated_at FROM plans WHERE id = ? AND version = ? AND updated_at < ?')
        .bind(id, base, new Date(Date.now() - QUIET).toISOString()),
      write,
      db.prepare('DELETE FROM plan_history WHERE id = ? AND version NOT IN (SELECT version FROM plan_history WHERE id = ? ORDER BY version DESC LIMIT ?)').bind(id, id, KEEP)
    ]);
    if (!results[1].meta.changes) {   // someone saved a newer version first
      const row = await latest(db, id);
      return json({ conflict: true, ...(row ? copy(row) : { version: 0, savedAt: null, data: null }) }, 409);
    }
    return json({ version: next, savedAt: now });
  }

  return json({ error: 'Not allowed.' }, 405);
}
