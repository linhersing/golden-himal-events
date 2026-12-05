import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { handleLocalDemoMedia, discardLocalDemoMedia } from '../backend/demo-media-local.js';

// Run the real route SQL against SQLite; only the D1 transport and private R2
// transport are adapted here. No browser server or shared local port is used.
function fixture(t, beforeDraftMigration) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(`
    CREATE TABLE e2e_accounts(id TEXT PRIMARY KEY);
    CREATE TABLE e2e_applications(id TEXT PRIMARY KEY,account_id TEXT,round_code TEXT,phase TEXT,status TEXT,payment_status TEXT,updated_at INTEGER);
    CREATE TABLE e2e_admin_registrations(id TEXT PRIMARY KEY,state TEXT,protected INTEGER);
    CREATE TABLE e2e_test_application_approvals(application_id TEXT);
    CREATE TABLE e2e_staff_audit(target_id TEXT,actor_role TEXT,result TEXT,diff TEXT);
    CREATE TABLE e2e_demo_2027_videos(application_id TEXT,position INTEGER,song_title TEXT,original_artist TEXT,song_language TEXT,demo_url TEXT,updated_at INTEGER,PRIMARY KEY(application_id,position));
    INSERT INTO e2e_accounts VALUES('owner');
    INSERT INTO e2e_applications VALUES('app','owner','2027-01','demo','submitted','unpaid',1);
    INSERT INTO e2e_admin_registrations VALUES('app','active',0);
    INSERT INTO e2e_demo_2027_videos VALUES('app',1,'TEST Song','TEST Artist','English','https://example.invalid/video',1);
  `);
  for (const migration of ['1023_demo_media_LOCAL_ONLY.sql', '1024_demo_media_drafts_LOCAL_ONLY.sql']) {
    if (migration.startsWith('1024')) beforeDraftMigration?.(sqlite);
    sqlite.exec(readFileSync(new URL('../backend/migrations/' + migration, import.meta.url), 'utf8'));
  }
  const DB = {
    prepare(sql) {
      let parameters = [];
      return {
        bind(...values) { parameters = values; return this; },
        async first() { return sqlite.prepare(sql).get(...parameters) || null; },
        async all() { return { results: sqlite.prepare(sql).all(...parameters) }; },
        execute() { return { meta: { changes: Number(sqlite.prepare(sql).run(...parameters).changes) } }; },
        async run() { return this.execute(); },
      };
    },
    async batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const results = statements.map(statement => statement.execute());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  };
  const objects = new Map();
  const bucket = {
    beforeFinalPut: null,
    beforeDelete: null,
    async put(key, source) {
      const bytes = await new Response(source).arrayBuffer();
      if (!key.includes('/chunks/')) await this.beforeFinalPut?.(key);
      objects.set(key, bytes);
    },
    async get(key) {
      const bytes = objects.get(key);
      return bytes ? { size: bytes.byteLength, body: new Response(bytes).body } : null;
    },
    async delete(keys) {
      await this.beforeDelete?.();
      for (const key of Array.isArray(keys) ? keys : [keys]) objects.delete(key);
    },
    async list({ prefix, limit }) {
      return { objects: [...objects.keys()].filter(key => key.startsWith(prefix)).slice(0, limit).map(key => ({ key })), truncated: false };
    },
  };
  const inspector = {
    async fetch(request) {
      const bytes = (await request.arrayBuffer()).byteLength;
      return Response.json({ ok: true, bytes, contentType: 'video/mp4', durationSeconds: 75, playable: true, scanPassed: true });
    },
  };
  const env = { DB, LOCAL_DEMO_MEDIA_ENABLED: 'true', DEMO_MEDIA: bucket, DEMO_MEDIA_INSPECTOR: inspector };
  const actor = { id: 'owner', role: 'member' };
  async function call(route, data, contentType = 'application/json') {
    return handleLocalDemoMedia(new Request('http://localhost/api/e2e/demo-media/' + route, {
      method: 'POST', headers: { Origin: 'http://localhost', 'Content-Type': contentType },
      body: contentType === 'application/json' ? JSON.stringify(data) : data,
    }), env, actor);
  }
  async function intent(bytes = 3) {
    const response = await call('intents', { application_id: 'app', slot: 1, expectedVersion: 1, bytes, contentType: 'video/mp4' });
    assert.equal(response.status, 201, await response.clone().text());
    return response.json();
  }
  async function chunk(id) {
    const response = await call('chunk?id=' + id + '&index=0', new Uint8Array([1, 2, 3]), 'application/octet-stream');
    assert.equal(response.status, 200, await response.text());
  }
  return { sqlite, env, objects, bucket, inspector, call, intent, chunk };
}

test('local draft migration retains existing media attachments, links and scores', t => {
  const { sqlite } = fixture(t, db => {
    db.exec(`
      INSERT INTO e2e_demo_media_intents VALUES('old-intent','owner','app',1,1,1,'private/old',3,'video/mp4',9999,'ready',NULL,NULL,0,1);
      INSERT INTO e2e_demo_media_chunks VALUES('old-intent',0,3,'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa','private/chunk');
      INSERT INTO e2e_demo_media_attachments VALUES('app',1,'old-intent',1,75,1);
      CREATE TABLE e2e_demo_2027_scores(application_id TEXT, position INTEGER, points INTEGER,
        FOREIGN KEY(application_id,position) REFERENCES e2e_demo_2027_videos(application_id,position));
      INSERT INTO e2e_demo_2027_scores VALUES('app',1,93);
    `);
  });
  assert.equal(sqlite.prepare('SELECT object_key FROM e2e_demo_media_intents').get().object_key, 'private/old');
  assert.equal(sqlite.prepare('SELECT object_key FROM e2e_demo_media_chunks').get().object_key, 'private/chunk');
  assert.equal(sqlite.prepare('SELECT intent_id FROM e2e_demo_media_attachments').get().intent_id, 'old-intent');
  assert.equal(sqlite.prepare('SELECT demo_url FROM e2e_demo_2027_videos').get().demo_url, 'https://example.invalid/video');
  assert.equal(sqlite.prepare('SELECT points FROM e2e_demo_2027_scores').get().points, 93);
  assert.deepEqual(sqlite.prepare('PRAGMA foreign_key_check').all(), []);
});

function streamShim(t) {
  const original = globalThis.FixedLengthStream;
  globalThis.FixedLengthStream = class extends TransformStream { constructor() { super(); } };
  t.after(() => {
    if (original === undefined) delete globalThis.FixedLengthStream;
    else globalThis.FixedLengthStream = original;
  });
}

test('lost browser receipts do not make expired intents permanently exhaust owner quota', async t => {
  const f = fixture(t);
  // Discard every returned ID as a disconnected client would. The next intent
  // must reclaim old reservations without requiring the client to know them.
  for (let attempt = 0; attempt < 8; attempt++) {
    await f.intent(100_000_000);
    f.sqlite.exec("UPDATE e2e_demo_media_intents SET expires_at=0 WHERE status='pending'");
  }
  const fresh = await f.intent(100_000_000);
  const charged = f.sqlite.prepare('SELECT COUNT(*) AS n,SUM(bytes) AS bytes FROM e2e_demo_media_intents WHERE storage_cleared=0').get();
  assert.equal(charged.n, 1);
  assert.equal(charged.bytes, 100_000_000);
  assert.equal(f.sqlite.prepare('SELECT status FROM e2e_demo_media_intents WHERE id=?').get(fresh.id).status, 'pending');
  assert.equal(f.sqlite.prepare("SELECT COUNT(*) AS n FROM e2e_demo_media_intents WHERE status='cancelled' AND storage_cleared=1").get().n, 8);
});

test('expired cleanup deletes actual stored parts and does not release quota when deletion fails', async t => {
  const f = fixture(t), first = await f.intent();
  await f.chunk(first.id);
  const key = f.sqlite.prepare('SELECT object_key FROM e2e_demo_media_intents WHERE id=?').get(first.id).object_key;
  f.objects.set(key, new Uint8Array([1, 2, 3]).buffer);
  f.sqlite.prepare('UPDATE e2e_demo_media_intents SET expires_at=0 WHERE id=?').run(first.id);
  f.bucket.beforeDelete = () => { throw Error('storage unavailable'); };
  const blocked = await f.call('intents', { application_id: 'app', slot: 1, expectedVersion: 1, bytes: 3, contentType: 'video/mp4' });
  assert.equal(blocked.status, 503);
  assert.equal(f.sqlite.prepare('SELECT storage_cleared FROM e2e_demo_media_intents WHERE id=?').get(first.id).storage_cleared, 0);
  f.bucket.beforeDelete = null;
  await f.intent();
  assert.equal(f.objects.size, 0);
  assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS n FROM e2e_demo_media_chunks WHERE intent_id=?').get(first.id).n, 0);
  assert.equal(f.sqlite.prepare('SELECT storage_cleared FROM e2e_demo_media_intents WHERE id=?').get(first.id).storage_cleared, 1);
});

test('cancellation after lease expiry removes an assembly PUT that finishes late', { timeout: 5000 }, async t => {
  const f = fixture(t); streamShim(t);
  const upload = await f.intent(); await f.chunk(upload.id);
  let entered, release;
  const waiting = new Promise(resolve => { entered = resolve; });
  const gate = new Promise(resolve => { release = resolve; });
  f.bucket.beforeFinalPut = async () => { entered(); await gate; };
  const completion = f.call('complete', { id: upload.id });
  await waiting;
  // Move only the stored lease to the past; no wall-clock/global Date override.
  f.sqlite.prepare('UPDATE e2e_demo_media_intents SET lease_until=0 WHERE id=?').run(upload.id);
  try {
    const cancelled = await f.call('cancel', { id: upload.id });
    assert.equal(cancelled.status, 200, await cancelled.text());
  } finally { release(); }
  const result = await completion;
  assert.equal(result.status, 409, await result.text());
  assert.equal(f.objects.size, 0);
  assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS n FROM e2e_demo_media_chunks').get().n, 0);
  const row = f.sqlite.prepare('SELECT status,storage_cleared FROM e2e_demo_media_intents WHERE id=?').get(upload.id);
  assert.equal(row.status, 'cancelled'); assert.equal(row.storage_cleared, 1);
});

test('stale inspection rejection never cleans a successor ready attachment', async t => {
  const f = fixture(t); streamShim(t);
  const upload = await f.intent(); await f.chunk(upload.id);
  f.inspector.fetch = async request => {
    await request.arrayBuffer();
    // Another lease has already committed while this older inspection returns.
    f.sqlite.prepare("UPDATE e2e_demo_media_intents SET status='ready',lease_token='successor' WHERE id=?").run(upload.id);
    f.sqlite.prepare('INSERT INTO e2e_demo_media_attachments VALUES(?,?,?,?,?,?)').run('app', 1, upload.id, 1, 75, Date.now());
    return new Response(null, { status: 422 });
  };
  const result = await f.call('complete', { id: upload.id });
  assert.equal(result.status, 422, await result.text());
  const row = f.sqlite.prepare('SELECT status,storage_cleared,object_key FROM e2e_demo_media_intents WHERE id=?').get(upload.id);
  assert.equal(row.status, 'ready'); assert.equal(row.storage_cleared, 0);
  assert.equal(await discardLocalDemoMedia(f.env, upload.id), false);
  assert.equal(f.objects.get(row.object_key).byteLength, 3);
  const playback = await handleLocalDemoMedia(new Request('http://localhost/api/e2e/demo-media/play?id=' + upload.id), f.env, { id: 'organizer', role: 'organizer' });
  assert.equal(playback.status, 200);
  assert.deepEqual(new Uint8Array(await playback.arrayBuffer()), new Uint8Array([1, 2, 3]));
});
