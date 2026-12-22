import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { instrumentBundle } from '../src/server/instrumentAssets.ts';

const server = await createServer({
  optimizeDeps: { include: ['react', 'react-dom/client', 'react/jsx-runtime'], exclude: ['@clerk/react'] },
  server: { host: '127.0.0.1', port: 0 },
  plugins: [{
    name: 'gyroscope-proof', enforce: 'pre',
    resolveId(id) { if (id === '@clerk/react') return '\0gyro-clerk'; },
    load(id) {
      if (id === '\0gyro-clerk') return 'export const useAuth=()=>({isLoaded:true,isSignedIn:false,getToken:async()=>null}); export const useUser=()=>({isLoaded:true,isSignedIn:false,user:null}); export const useClerk=()=>({}); export const Show=()=>null,UserProfile=()=>null,SignUp=()=>null,SignIn=()=>null,ClerkProvider=()=>null;';
    },
    configureServer(vite) {
      vite.middlewares.use(async (req, res, next) => {
        if (req.url === '/vendor/instruments/engine.js') {
          res.setHeader('Content-Type', 'text/javascript'); res.end(await instrumentBundle()); return;
        }
        if (req.url === '/gyro-piece') {
          res.setHeader('Content-Type', 'text/html');
          res.end(await vite.transformIndexHtml('/gyro-piece', '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/web/styles.css"></head><body><div id="root"></div><script type="module" src="/tests/gyroscope.browser.tsx"></script></body></html>')); return;
        }
        next();
      });
    }
  }]
});
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', headless: false });
const chromeSession = await browser.newBrowserCDPSession();
const { processInfo } = await chromeSession.send('SystemInfo.getProcessInfo');
const chromePid = processInfo.find(process => process.type === 'browser').id;
function activateChrome() {
  execFileSync('osascript', ['-e', `tell application "System Events" to set frontmost of first application process whose unix id is ${chromePid} to true`]);
}
const base = 'http://127.0.0.1:' + server.httpServer.address().port;
const piece = { slug: 'sample', title: 'Sample', description: '', artist: { slug: 'artist', name: 'Artist' }, updatedAt: '', thumbnailUrl: null };
try {
  for (const width of [375, 1280]) {
    for (const surface of ['room', 'piece']) {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      await page.route('**/api/**', route => {
        const path = new URL(route.request().url()).pathname;
        return route.fulfill({ json: path === '/api/pieces' ? { pieces: [piece], total: 1, limit: 100, offset: 0 } :
          path === '/api/pieces/sample' ? { piece: { ...piece, version: { versionNumber: 1, htmlCode: '<a-scene></a-scene>', cssCode: '', generatedCode: '' } } } : { look: null } });
      });
      await page.addInitScript(() => {
        window.permissionResult = 'granted';
        Object.defineProperty(window, 'DeviceOrientationEvent', { configurable: true, value: class extends Event {
          static async requestPermission() { return window.permissionResult; }
        } });
        navigator.mediaDevices.getUserMedia = async () => {
          const canvas = document.createElement('canvas'); canvas.width = 320; canvas.height = 240;
          return canvas.captureStream(10);
        };
      });
      await page.goto(base + (surface === 'room' ? '/room' : '/gyro-piece'));
      if (surface === 'room') {
        await page.locator('.room-world').waitFor();
        await page.evaluate(async () => {
          const path = '/src/web/sharedTracking.ts';
          const { sharedTracking } = await import(path);
          sharedTracking.subscribe = async () => () => {};
        });
      }
      const gyro = page.getByRole('button', { name: 'Gyroscope', exact: true });
      // Desktop may expose requestPermission without an orientation sensor.
      await page.waitForTimeout(150);
      assert.equal(await gyro.count(), 0, 'no control before a sensor reports');
      await page.evaluate(() => {
        const event = new Event('deviceorientation');
        Object.assign(event, { alpha: null, beta: null, gamma: null }); window.dispatchEvent(event);
      });
      assert.equal(await gyro.count(), 0, 'empty readings do not establish support');
      await page.waitForFunction(() => {
        const event = new Event('deviceorientation');
        Object.assign(event, { alpha: 0, beta: 90, gamma: 0 }); window.dispatchEvent(event);
        return Boolean(document.querySelector('[aria-label="Gyroscope"], .world-gyro button'));
      });
      await gyro.waitFor();
      assert.equal(await gyro.getAttribute('aria-pressed'), 'false');
      const orient = (alpha, beta, gamma = 0) => page.evaluate(values => {
        const event = new Event('deviceorientation'); Object.assign(event, values); window.dispatchEvent(event);
      }, { alpha, beta, gamma });
      const measure = async () => surface === 'room'
        ? page.locator('.room-world').evaluate(el => {
          const t = el.style.transform;
          return [Number(t.match(/rotateY\(([-\d.]+)deg\)/)[1]), Number(t.match(/rotateX\(([-\d.]+)deg\)/)[1]), 0];
        })
        : (await (await page.locator('iframe').first().elementHandle()).contentFrame()).evaluate(() =>
          [window.controls.yawObject.rotation.y * 180 / Math.PI, window.controls.pitchObject.rotation.x * 180 / Math.PI, window.controls.pitchObject.rotation.z * 180 / Math.PI]);
      const position = async () => surface === 'room'
        ? page.locator('.room-world').evaluate(el => el.style.transform.match(/translate3d\([^)]*\)/)?.[0])
        : (await (await page.locator('iframe').first().elementHandle()).contentFrame()).evaluate(() => ({ ...window.position }));
      const initialPosition = await position();
      await gyro.click(); assert.equal(await gyro.getAttribute('aria-pressed'), 'true');
      await orient(0, 90); await page.waitForTimeout(60);
      const upright = await measure();
      await orient(30, 110); await page.waitForTimeout(60);
      const turned = await measure();
      await orient(30, 180); await page.waitForTimeout(60);
      const limited = await measure();
      assert.ok(Math.abs(upright[0]) < .01 && Math.abs(upright[1]) < .01);
      assert.ok(Math.abs(turned[0] + 30) < .01 && Math.abs(turned[1] - 20) < .01 && Math.abs(turned[2]) < .01);
      assert.ok(Math.abs(limited[1] - (surface === 'room' ? 28 : 83)) < .1);
      assert.deepEqual(await position(), initialPosition, 'motion must not walk');
      if (surface === 'room') assert.doesNotMatch(await page.locator('.room-world').getAttribute('style'), /rotateZ/);
      await gyro.click();
      const stopped = await measure();
      await orient(60, 100); await page.waitForTimeout(60); assert.deepEqual(await measure(), stopped);
      if (surface === 'room') {
        const scene = page.locator('.room-scene'); const box = await scene.boundingBox();
        await page.mouse.move(box.x + box.width * .5, box.y + box.height * .28);
        await page.mouse.down(); await page.mouse.move(box.x + box.width * .5 + 20, box.y + box.height * .28); await page.mouse.up();
        const dragged = await measure(); assert.ok(Math.abs(dragged[0] - stopped[0] - 3.6) < .1);
        await page.getByRole('button', { name: 'Camera controls' }).click();
        await page.getByRole('button', { name: 'Start camera', exact: true }).click();
      } else {
        const child = await (await page.locator('iframe').first().elementHandle()).contentFrame();
        await child.locator('body').evaluate(() => {
          window.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, clientX: 10, clientY: 10 }));
          window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 20, clientY: 10 }));
          window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }));
        });
        const dragged = await measure(); assert.ok(Math.abs(dragged[0] - stopped[0] + 10*.004*180/Math.PI) < .1);
      }
      const afterDrag = await measure();
      await gyro.click(); await orient(0, 90); await page.waitForTimeout(60);
      assert.deepEqual(await measure(), afterDrag, 're-enable keeps current pose');
      await gyro.click();
      if (surface === 'room') {
        await gyro.click(); await orient(0, 90);
        await page.getByRole('button', { name: 'Start hand navigation' }).click();
        await page.waitForFunction(() => document.querySelector('[aria-label="Gyroscope"], .world-gyro button')?.getAttribute('aria-pressed') === 'false');
        assert.equal(await gyro.getAttribute('aria-pressed'), 'false');
        await page.keyboard.press('Escape');
        await page.keyboard.press('Escape');
        await gyro.click();
        await page.getByRole('button', { name: 'Camera controls' }).click();
        await page.getByRole('button', { name: 'Start hand navigation' }).waitFor();
        await page.keyboard.press('Escape');
        await page.keyboard.press('Escape');
        assert.equal(await gyro.getAttribute('aria-pressed'), 'true');
        await gyro.click();
      } else {
        await page.getByRole('button', { name: 'Start hand navigation' }).waitFor();
        await gyro.click();
        await page.getByRole('button', { name: 'Start hand navigation' }).click();
        await page.waitForFunction(() => document.querySelector('[aria-label="Gyroscope"], .world-gyro button')?.getAttribute('aria-pressed') === 'false');
        assert.equal(await gyro.getAttribute('aria-pressed'), 'false');
        await gyro.click();
        await page.getByRole('button', { name: 'Start hand navigation' }).waitFor();
        await gyro.click();
      }
      await page.evaluate(() => { window.permissionResult = 'denied'; });
      await gyro.click(); assert.equal(await gyro.getAttribute('aria-pressed'), 'false');
      await page.getByText('Gyroscope permission unavailable.').waitFor();
      console.log(JSON.stringify({ width, surface, upright, turned, limited, stopped, handExclusion: 'pass', drag: 'pass', refusal: 'pass' }));
      await page.close();
    }
  }
  // Read the macOS display capture, which includes Chrome's composited paint.
  // A temporary marker maps CSS viewport coordinates onto display pixels.
  const pixelReader = `from PIL import Image, ImageChops
import json, sys
im=Image.open(sys.argv[1]).convert('RGB')
if sys.argv[2]=='marker':
 r,g,b=im.split()
 mask=ImageChops.multiply(ImageChops.multiply(r.point(lambda x:255 if x<80 else 0),g.point(lambda x:255 if x>220 else 0)),b.point(lambda x:255 if x<90 else 0))
 print(json.dumps(mask.getbbox()))
else:
 print(json.dumps([im.getpixel(tuple(p)) for p in json.loads(sys.argv[2])]))`;
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 800 }, acceptDownloads: true });
    await page.route('**/api/**', route => {
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({ json: path === '/api/pieces' ? { pieces: [piece], total: 1, limit: 100, offset: 0 } :
        path === '/api/pieces/sample' ? { piece: { ...piece, version: { versionNumber: 1,
          htmlCode: '<canvas width="320" height="200"></canvas><script>const c=document.querySelector("canvas").getContext("2d");c.fillStyle="#ef7b22";c.fillRect(0,0,320,200);requestAnimationFrame(function frame(){requestAnimationFrame(frame)});</script>', cssCode: '', generatedCode: '' } } } :
        path === '/api/platform-room-look' ? { look: { wall: '#2e4a62', floor: '#564954', ceiling: '#403a4d', frame: 'classic' } } : { look: null } });
    });
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = async () => {
        const canvas = document.createElement('canvas'); canvas.width = 320; canvas.height = 240;
        const ctx = canvas.getContext('2d');
        const paint = () => { ctx.fillStyle = '#e81cbe'; ctx.fillRect(0, 0, 320, 240); };
        paint(); const stream = canvas.captureStream(10); setInterval(paint, 80); return stream;
      };
    });
    await page.goto(base + '/room'); await page.bringToFront();
    await page.waitForFunction(() => {
      const world = document.querySelector('.room-world');
      return world && getComputedStyle(world).getPropertyValue('--room-wall').trim() === '#2e4a62';
    });
    assert.equal(await page.getByRole('button', { name: 'Gyroscope', exact: true }).count(), 0);
    await page.evaluate(() => {
      const marker = document.createElement('div'); marker.id = 'paint-marker';
      marker.style.cssText = 'position:fixed;top:0;left:0;width:12px;height:12px;background:#01fe11;z-index:2147483647;pointer-events:none';
      document.body.append(marker);
    });
    const shot = `/private/tmp/s13-20-f7-${Date.now()}-${width}`;
    const captureDisplay = async label => {
      for (let attempt = 0; attempt < 5; attempt++) {
        await page.bringToFront(); activateChrome(); await page.waitForTimeout(500);
        const path = `${shot}-${label}-${attempt}.png`;
        execFileSync('screencapture', ['-x', path]);
        const bounds = JSON.parse(execFileSync('python3', ['-c', pixelReader, path, 'marker'], { encoding: 'utf8' }));
        if (bounds && bounds[2] - bounds[0] >= 12) return { path, bounds };
      }
      throw new Error('Chrome display marker was not visible');
    };
    const { bounds: marker } = await captureDisplay('marker');
    assert.ok(marker && marker[2] - marker[0] >= 12, 'display marker must be visible');
    const scale = (marker[2] - marker[0]) / 12;
    const scene = await page.locator('.room-scene').boundingBox();
    const point = [Math.round(marker[0] + (scene.x + scene.width * .5) * scale),
      Math.round(marker[1] + (scene.y + scene.height * .28) * scale)];
    const read = async label => {
      const { path, bounds } = await captureDisplay(label);
      assert.deepEqual(bounds, marker, 'Chrome must remain visible at the calibrated position');
      return JSON.parse(execFileSync('python3', ['-c', pixelReader, path, JSON.stringify([point])], { encoding: 'utf8' }))[0];
    };
    const wall = await read('wall');
    // Display colour management shifts the captured RGB values slightly.
    assert.ok(wall.every((v, i) => Math.abs(v - [46, 74, 98][i]) < 16), `wall paint ${wall}`);
    await page.getByRole('button', { name: 'Camera controls' }).click();
    await page.getByRole('button', { name: 'Start camera', exact: true }).click();
    await page.locator('.room-camera-wall video').evaluate(video => new Promise(resolve => {
      if (video.videoWidth) resolve(); else video.addEventListener('loadeddata', resolve, { once: true });
    }));
    await page.getByRole('button', { name: 'Close Camera' }).click();
    const feed = await read('feed');
    assert.ok(feed[0] > 175 && feed[1] < 75 && feed[2] > 140, `camera paint ${feed}`);
    await page.getByRole('button', { name: 'Camera controls' }).click();
    await page.getByRole('button', { name: 'Stop camera', exact: true }).click();
    await page.getByRole('button', { name: 'Close Camera' }).click();
    await page.getByRole('button', { name: 'Close Piece controls' }).click();
    await page.frameLocator('.room-slot iframe').locator('canvas').waitFor();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Take screenshot' }).click();
    const download = await downloadPromise; await download.saveAs(shot + '-room-view.png');
    const dimensions = JSON.parse(execFileSync('python3', ['-c',
      'from PIL import Image; import json,sys; im=Image.open(sys.argv[1]).convert("RGB"); print(json.dumps([*im.size,sum(1 for r,g,b in im.getdata() if r>180 and 75<g<160 and b<75)]))', shot + '-room-view.png'], { encoding: 'utf8' }));
    assert.ok(dimensions[0] > 0 && dimensions[1] > 0 && dimensions[2] > 100, `piece pixels in download: ${dimensions}`);
    const headings = [];
    for (let turn = 0; turn < 4; turn++) {
      for (let drag = 0; drag < 2; drag++) {
        const x = scene.x + scene.width * .5 - 125, y = scene.y + scene.height * .28;
        await page.mouse.move(x, y); await page.mouse.down();
        await page.mouse.move(x + 250, y); await page.mouse.up();
      }
      const yaw = await page.locator('.room-world').evaluate(el => Number(el.style.transform.match(/rotateY\(([-\d.]+)deg\)/)[1]));
      assert.ok(Math.abs(yaw - (turn + 1) * 90) < .1, `expected full turn headings, got ${yaw}`);
      const color = await read('turn-' + (turn + 1));
      headings.push(color);
      assert.ok(!color.every((v, i) => Math.abs(v - [53, 48, 68][i]) < 8), `gap at turn ${turn}: ${color}`);
    }
    console.log(JSON.stringify({ width, paintedWall: wall, paintedFeed: feed, headings, screenshot: dimensions, method: 'macOS screencapture display pixels via Pillow' }));
    await page.close();
  }
} finally { await browser.close(); await server.close(); }
