import assert from 'node:assert/strict';
import { once } from 'node:events';
import { resolve } from 'node:path';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { Pool } from 'pg';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresAiStore } from '../src/server/db/aiStore.js';
import { createAiRoutes } from '../src/server/features/ai/routes.js';
import type { WorkspaceStore } from '../src/server/db/workspaceStore.js';
import type { AiGenerator } from '../src/server/ai/generate.js';

const url = process.env.DATABASE_URL;
assert.ok(url);
await migrateDatabase(url);
const pool = new Pool({ connectionString: url });
const artist = (await pool.query<{ id: number }>("INSERT INTO artists (slug,name) VALUES ('browser-history','Browser') RETURNING id")).rows[0]!;
const store = new PostgresAiStore(pool);
const reservation = await store.reserve(artist.id, 'create', 'test', {
  prompt: 'A moving picture', image: { contentType: 'image/gif', base64: 'R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==' },
});
assert.ok(reservation.ok);
await store.finish(reservation.id, 'failed', 'ai_unavailable');
const app = express();
app.use(express.json());
app.use('/api', createAiRoutes({
  readers: { configured: true, readUserId: req => (req as { headers: Record<string, string> }).headers.authorization === 'Bearer owner' ? 'owner' : null,
    lookup: { async findArtistByClerkUserId() { return { id: artist.id, deleted: false }; } } },
  aiStore: store, workspaceStore: {} as WorkspaceStore, generator: {} as AiGenerator, provider: 'test', model: 'test', configured: true, stub: true,
}));
const vite = await createServer({
  configFile: false, plugins: [react(), {
    name: 'history-browser-entry',
    resolveId(id) { if (id === 'virtual:history-entry') return '\0history-entry'; },
    load(id) { if (id === '\0history-entry') return `import React from 'react';
      import {createRoot} from 'react-dom/client'; import {BrowserRouter} from 'react-router';
      import Page from '/src/web/features/aiHistory/RunHistoryPage.tsx';
      import '/src/web/styles.css';
      createRoot(document.getElementById('root')).render(React.createElement(BrowserRouter, null, React.createElement(Page)));`; },
  }],
  resolve: { alias: { '@clerk/react': resolve('tests/walkFixesAuth.ts') } },
  server: { middlewareMode: true },
  appType: 'custom',
});
app.get('/workspace/ai-pictures', async (_req, res) => {
  const html = await vite.transformIndexHtml('/workspace/ai-pictures', '<html><head></head><body><div id="root"></div><script type="module" src="/@id/virtual:history-entry"></script></body></html>');
  res.type('html').send(html);
});
app.use(vite.middlewares);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
const browser = await chromium.launch();
try {
  for (const width of [375, 1280]) {
    // Restore a distinct run for each viewport without reusing a database.
    if (width === 1280) {
      const next = await store.reserve(artist.id, 'create', 'test', {
        prompt: 'A moving picture', image: { contentType: 'image/gif', base64: 'R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==' },
      });
      assert.ok(next.ok);
      await store.finish(next.id, 'failed', 'ai_unavailable');
    }
    const page = await browser.newPage({ viewport: { width, height: 812 } });
    await page.goto(base + '/workspace/ai-pictures');
    const picture = page.getByRole('img', { name: /Reference picture for/ });
    await picture.waitFor();
    assert.ok(await picture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0));
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const button = page.getByRole('button', { name: /Delete / });
    assert.equal(await button.evaluate(el => el === document.activeElement), true);
    page.once('dialog', dialog => void dialog.accept());
    await page.keyboard.press('Enter');
    await button.waitFor({ state: 'detached' });
    assert.equal(await page.getByRole('heading', { name: 'AI pictures you sent' }).evaluate(el => el === document.activeElement), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    console.log(`${width}: picture loaded, keyboard delete, focus restored, no horizontal overflow`);
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
  await once(server, 'close');
  await vite.close();
  await pool.end();
}
