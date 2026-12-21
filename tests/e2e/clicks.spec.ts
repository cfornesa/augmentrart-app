import { expect, test, type Frame } from '@playwright/test';
import { clerk } from '@clerk/testing/playwright';
import { pathToFileURL } from 'node:url';
import { writeFile } from 'node:fs/promises';
import pg from 'pg';
import { blueHourGarden } from '../fixtures/blueHourGarden.js';

function local(value: string) {
  try {
    const host = new URL(value).hostname.replace(/^\[|\]$/g, '');
    return host === 'localhost' || host === '::1' || /^127(?:\.\d{1,3}){3}$/.test(host);
  } catch { return false; }
}

type Finding = { kind: string; distance: number };
async function measure(frame: Frame) {
  // Freeze decorative motion so the initial fireflies can be compared exactly.
  await frame.addStyleTag({ content: '.firefly { animation-play-state: paused !important; }' });
  const area = frame.locator('.interaction-area');
  const bounds = await area.boundingBox();
  if (!bounds) throw new Error('Missing interaction area');
  const results = [];
  for (const fraction of [.25, .5, .75]) {
    const before = await frame.locator('.firefly').evaluateAll(nodes => nodes.slice(0, 5).map(n => {
      const r = n.getBoundingClientRect(); return [r.x, r.y];
    }));
    await frame.evaluate(() => {
      const w = window as unknown as { clickFindings: Finding[]; observer: MutationObserver };
      w.clickFindings = [];
      let click: { x: number; y: number } | undefined;
      document.addEventListener('click', e => { click = { x: e.clientX, y: e.clientY }; }, { capture: true, once: true });
      w.observer = new MutationObserver(records => {
        if (!click) return;
        for (const record of records) for (const node of record.addedNodes) {
          if (!(node instanceof HTMLElement) || !node.matches('.firefly, .ripple')) continue;
          const r = node.getBoundingClientRect();
          // Compare the corner the placement sets: left/bottom for ripples, left/top for fireflies.
          const ripple = node.classList.contains('ripple');
          w.clickFindings.push({ kind: ripple ? 'ripple' : 'firefly',
            distance: Math.hypot(r.left - click.x, (ripple ? r.bottom : r.top) - click.y) });
        }
      });
      w.observer.observe(document, { childList: true, subtree: true });
    });
    await area.click({ position: { x: bounds.width / 2, y: bounds.height * fraction } });
    const findings = await frame.evaluate(() => {
      const w = window as unknown as { clickFindings: Finding[]; observer: MutationObserver };
      w.observer.disconnect(); return w.clickFindings;
    });
    const after = await frame.locator('.firefly').evaluateAll(nodes => nodes.slice(0, 5).map(n => {
      const r = n.getBoundingClientRect(); return [r.x, r.y];
    }));
    expect(after, 'First fireflies must stay in place').toEqual(before);
    results.push({ height: fraction * 100, findings, measured: findings.length > 0 });
  }
  return results;
}

let database: pg.Pool | undefined;
let lastRunId: number | undefined;
test.afterEach(async () => {
  if (database && lastRunId !== undefined) await database.query('DELETE FROM ai_runs WHERE id > $1', [lastRunId]);
});
test.afterAll(async () => { await database?.end(); });

test('Blue Hour Garden clicks before and after repair in preview and download', async ({ page }, info) => {
  const missing = ['VITE_CLERK_PUBLISHABLE_KEY', 'CLERK_SECRET_KEY', 'E2E_CLERK_USER_EMAIL', 'DATABASE_URL'].filter(k => !process.env[k]);
  const reason = missing.length ? 'Missing ' + missing.join(', ')
    : !local(process.env.DATABASE_URL!) || (process.env.E2E_BASE_URL && !local(process.env.E2E_BASE_URL))
      ? 'Signed-in tests require a local app and database.' : undefined;
  test.skip(Boolean(reason), reason ?? '');
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const pending = page.waitForRequest(r => r.url().endsWith('/api/me') && Boolean(r.headers().authorization));
  await page.goto('/account');
  const headers = { Authorization: (await pending).headers().authorization! };
  const status = await (await page.request.get('/api/ai/status', { headers })).json() as { stub?: boolean };
  test.skip(status.stub !== true, 'Requires AI stub.');
  database = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  lastRunId = (await database.query<{ id: number }>('SELECT COALESCE(max(id), 0)::int AS id FROM ai_runs')).rows[0]!.id;
  const created = await page.request.post('/api/workspace/pieces', { headers, data: { title: 'Click parity test' } });
  expect(created.ok()).toBeTruthy();
  const { piece } = await created.json() as { piece: { slug: string } };
  try {
    const endpoint = '/api/editor/pieces/' + encodeURIComponent(piece.slug);
    const initial = await (await page.request.get(endpoint, { headers })).json() as { version: { id: number } };
    const saved = await page.request.post(endpoint + '/versions', { headers, data: {
      baseVersionId: initial.version.id, ...blueHourGarden,
    } });
    expect(saved.ok()).toBeTruthy();
    const { version } = await saved.json() as { version: { id: number } };
    await page.goto('/workspace/piece/' + piece.slug);
    const preview = await page.locator('iframe[title$=" preview"]').elementHandle();
    const previewFrame = await preview?.contentFrame();
    if (!previewFrame) throw new Error('Missing preview frame');
    await previewFrame.locator('.interaction-area').waitFor();
    const before = await measure(previewFrame);
    const repair = await page.request.post('/api/ai/pieces/' + piece.slug + '/repairs/click-placement', {
      headers, data: { baseVersionId: version.id },
    });
    expect(repair.ok(), 'Repair route must succeed').toBeTruthy();
    const repairedView = await repair.json() as { piece: { title: string }; version: typeof blueHourGarden };
    await page.reload();
    const repaired = await (await page.locator('iframe[title$=" preview"]').elementHandle())?.contentFrame();
    if (!repaired) throw new Error('Missing repaired preview');
    await repaired.locator('.interaction-area').waitFor();
    const after = await measure(repaired);
    const published = await page.request.post('/api/publishing/pieces/' + piece.slug + '/status', { headers, data: { to: 'active' } });
    expect(published.ok()).toBeTruthy();
    const download = await page.request.get('/api/download/pieces/' + piece.slug, { headers });
    expect(download.ok()).toBeTruthy();
    const file = info.outputPath('piece.html');
    const { unzipSync } = await import('fflate');
    const downloadedCode = Buffer.from(unzipSync(await download.body())[piece.slug + '.html']!);
    expect(downloadedCode.toString()).toContain('sandbox="allow-scripts"');
    await writeFile(file, downloadedCode);
    const downloaded = await page.context().newPage();
    await downloaded.goto(pathToFileURL(file).href);
    const downloadedFrame = await (await downloaded.locator('iframe#piece').elementHandle())?.contentFrame();
    if (!downloadedFrame) throw new Error('Missing downloaded piece frame');
    const fileAfter = await measure(downloadedFrame);
    await downloaded.close();
    const canvasPage = await page.context().newPage();
    await canvasPage.setContent('<canvas class="interaction-area" width="300" height="300"></canvas><script>document.querySelector("canvas").onclick = e => e.currentTarget.getContext("2d").fillRect(e.offsetX,e.offsetY,5,5)</script>');
    const canvasResults = await measure(canvasPage.mainFrame());
    expect(canvasResults.every(row => !row.measured), 'Canvas-only clicks are not measured').toBeTruthy();
    await canvasPage.close();
    const report = { before, after, fileAfter };
    console.log('Click distances (pixels): ' + JSON.stringify(report));
    await info.attach('click-distances', { body: JSON.stringify(report, null, 2), contentType: 'application/json' });
    for (const row of before.slice(1)) {
      expect(row.findings.some(f => f.distance > 8), 'Expected diagnosed lower-height finding').toBeTruthy();
    }
    for (const [surface, rows] of [['preview', after], ['download', fileAfter]] as const) {
      for (const row of rows) {
        expect.soft(row.measured, surface + ' ' + row.height + '% not measured').toBeTruthy();
        for (const finding of row.findings) {
          expect.soft(finding.distance, surface + ' ' + row.height + '% ' + finding.kind + ' outside 8px').toBeLessThanOrEqual(8);
        }
      }
    }
  } finally {
    await page.request.delete('/api/workspace/pieces/' + piece.slug, { headers });
  }
});
