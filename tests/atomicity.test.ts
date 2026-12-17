import test from 'node:test';
import assert from 'node:assert/strict';
import { Pool } from 'pg';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresWorkspaceStore } from '../src/server/db/workspaceStore.js';
import { PostgresEditorStore } from '../src/server/db/editorStore.js';
import { PostgresPublishingStore } from '../src/server/db/publishingStore.js';
import { PostgresPostStore } from '../src/server/db/postStore.js';
import { PostgresReactionStore } from '../src/server/db/reactionStore.js';

const url = process.env.DATABASE_URL;
test('save and publish rolls back on publication failure, stale and ownership checks', { skip: !url }, async () => {
  const root = new Pool({ connectionString: url });
  const schema = 'atomic_test_' + process.pid + '_' + Date.now();
  await root.query('CREATE SCHEMA ' + schema);
  const scoped = new URL(url!); scoped.searchParams.set('options', '-c search_path=' + schema);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await migrateDatabase(scoped.toString());
    await pool.query("INSERT INTO artists(slug,name) VALUES ('one','One'),('two','Two')");
    const workspace = new PostgresWorkspaceStore(pool);
    const { slug } = await workspace.createDraft(1, 'Atomic piece');
    const editor = new PostgresEditorStore(pool);
    const publish = new PostgresPublishingStore(pool);
    const initial = await editor.read(1, slug); assert.ok(initial);
    const code = { htmlCode: '<main>new</main>', cssCode: '', generatedCode: '' };
    await pool.query(`CREATE FUNCTION reject_publish() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN IF NEW.status = 'active' THEN RAISE EXCEPTION 'injected'; END IF; RETURN NEW; END $$;
      CREATE TRIGGER reject_publish BEFORE UPDATE ON pieces FOR EACH ROW EXECUTE FUNCTION reject_publish()`);
    await assert.rejects(publish.saveAndPublish(1, slug, initial.version.id, code), /injected/);
    assert.deepEqual(await editor.read(1, slug), initial);
    assert.equal((await publish.read(1, slug))?.status, 'draft');
    await pool.query('DROP TRIGGER reject_publish ON pieces');
    assert.equal(await publish.saveAndPublish(2, slug, initial.version.id, code), 'not_found');
    const live = await publish.saveAndPublish(1, slug, initial.version.id, code);
    assert.ok(typeof live !== 'string'); assert.equal(live.status, 'active');
    const after = await editor.read(1, slug); assert.ok(after);
    assert.equal(await publish.saveAndPublish(1, slug, initial.version.id, code), 'stale');
    assert.deepEqual(await editor.read(1, slug), after);
    const again = await publish.saveAndPublish(1, slug, after.version.id, code);
    assert.ok(typeof again !== 'string'); assert.equal(again.status, 'active');
    const latest = await editor.read(1, slug); assert.ok(latest);
    await publish.changeStatus(1, slug, 'archived');
    assert.equal(await publish.saveAndPublish(1, slug, latest.version.id, code), 'not_allowed');
    assert.equal((await editor.read(1, slug))?.version.id, latest.version.id);
  } finally { await pool.end(); await root.query('DROP SCHEMA ' + schema + ' CASCADE'); await root.end(); }
});

test('create save restore and post save roll back version writes on pointer failure', { skip: !url }, async () => {
  const root = new Pool({ connectionString: url });
  const schema = 'version_test_' + process.pid + '_' + Date.now();
  await root.query('CREATE SCHEMA ' + schema);
  const scoped = new URL(url!); scoped.searchParams.set('options', '-c search_path=' + schema);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await migrateDatabase(scoped.toString());
    await pool.query("INSERT INTO artists(slug,name) VALUES ('one','One')");
    const workspace = new PostgresWorkspaceStore(pool);
    const editor = new PostgresEditorStore(pool);
    const posts = new PostgresPostStore(pool);
    const { slug } = await workspace.createDraft(1, 'Existing');
    const initial = await editor.read(1, slug); assert.ok(initial);
    const post = await posts.create(1, { title: 'Post', body: 'Body' }); assert.ok(typeof post !== 'string');
    await pool.query(`CREATE FUNCTION reject_pointer() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN RAISE EXCEPTION 'injected'; END $$;
      CREATE TRIGGER reject_piece BEFORE UPDATE OF current_version_id ON pieces FOR EACH ROW EXECUTE FUNCTION reject_pointer();
      CREATE TRIGGER reject_post BEFORE UPDATE OF current_version_id ON posts FOR EACH ROW EXECUTE FUNCTION reject_pointer()`);
    await assert.rejects(workspace.createDraft(1, 'New'), /injected/);
    await assert.rejects(editor.save(1, slug, initial.version.id, { htmlCode: 'x', cssCode: '', generatedCode: '' }), /injected/);
    await assert.rejects(editor.restore(1, slug, initial.version.id), /injected/);
    await assert.rejects(posts.change(1, post.slug, post.versionId, { title: 'Changed', body: 'Changed' }), /injected/);
    assert.deepEqual(await editor.read(1, slug), initial);
    assert.equal((await pool.query('SELECT count(*)::int n FROM pieces')).rows[0].n, 1);
    assert.equal((await pool.query('SELECT count(*)::int n FROM piece_versions')).rows[0].n, 1);
    assert.equal((await pool.query('SELECT count(*)::int n FROM post_versions')).rows[0].n, 1);
  } finally { await pool.end(); await root.query('DROP SCHEMA ' + schema + ' CASCADE'); await root.end(); }
});

test('concurrent repeated love and un-love keep one row and the true count', { skip: !url }, async () => {
  const root = new Pool({ connectionString: url });
  const schema = 'love_test_' + process.pid + '_' + Date.now();
  await root.query('CREATE SCHEMA ' + schema);
  const scoped = new URL(url!); scoped.searchParams.set('options', '-c search_path=' + schema);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await migrateDatabase(scoped.toString());
    await pool.query("INSERT INTO artists(slug,name) VALUES ('one','One'),('two','Two')");
    await pool.query("INSERT INTO pieces(slug,artist_id,title,status) VALUES ('piece',1,'Piece','active')");
    await pool.query("INSERT INTO piece_versions(piece_id,version_number) VALUES (1,1)");
    await pool.query('UPDATE pieces SET current_version_id=1 WHERE id=1');
    const store = new PostgresReactionStore(pool);
    assert.deepEqual(await Promise.all([store.setLove(2,'piece','piece',true), store.setLove(2,'piece','piece',true)]), [1,1]);
    assert.deepEqual(await store.readLove(2,'piece','piece'), { loved: true, loveCount: 1 });
    assert.deepEqual(await Promise.all([store.setLove(2,'piece','piece',false), store.setLove(2,'piece','piece',false)]), [0,0]);
    assert.deepEqual(await store.readLove(2,'piece','piece'), { loved: false, loveCount: 0 });
    assert.equal((await pool.query('SELECT count(*)::int n FROM reactions')).rows[0].n, 1);
  } finally { await pool.end(); await root.query('DROP SCHEMA ' + schema + ' CASCADE'); await root.end(); }
});
