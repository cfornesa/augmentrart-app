import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
const vision = root + 'node_modules/@mediapipe/tasks-vision/wasm/';
const model = root + 'src/web/features/instruments/hand_landmarker.task';
const bundles = new Map<string, Promise<string>>();
export function instrumentBundle(tracking = true, portable = false): Promise<string> {
  const key = `${tracking}:${portable}`;
  const existing = bundles.get(key);
  if (existing) return existing;
  const bundle = build({ entryPoints: [root + 'src/web/features/instruments/InstrumentControls.tsx'], bundle: true,
    inject: [root + 'src/web/features/instruments/runtime.ts'], platform: 'browser', format: 'iife', globalName: 'AugmentrInstruments', minify: true, write: false,
    define: portable ? { __DOWNLOAD_BUILD__: 'true' } : {},
    plugins: [{ name: 'download-privacy', setup(builder) {
      if (portable) {
        builder.onResolve({ filter: /^\.\/microphone\.js$/ }, () => ({ path: 'microphone', namespace: 'download-privacy' }));
        builder.onLoad({ filter: /.*/, namespace: 'download-privacy' }, () => ({
          contents: 'export function createMicrophone(){return {start:async()=>false,stop(){},unmute(){}}}', loader: 'js'
        }));
      }
    } }, ...(tracking ? [] : [{ name: 'omit-tracking', setup(builder: import('esbuild').PluginBuild) {
      builder.onResolve({ filter: /^@mediapipe\/tasks-vision$/ }, () => ({ path: 'tracking', namespace: 'omit-tracking' }));
      builder.onLoad({ filter: /.*/, namespace: 'omit-tracking' }, () => ({
        contents: 'export const FilesetResolver = {}; export const HandLandmarker = {};', loader: 'js'
      }));
    } }])] }).then(result => result.outputFiles![0]!.text);
  bundles.set(key, bundle);
  return bundle;
}
export async function portableAssets(tracking = true) {
  const [script, loader, binary, modelBytes] = await Promise.all([
    instrumentBundle(tracking, true), readFile(vision + 'vision_wasm_internal.js'),
    readFile(vision + 'vision_wasm_internal.wasm'), readFile(model)
  ]);
  return { script, loader: tracking ? loader.toString('base64') : '', binary: tracking ? binary.toString('base64') : '', model: tracking ? modelBytes.toString('base64') : '' };
}
export { vision, model };

export async function portableSizes() {
  const { stat } = await import('node:fs/promises');
  const [plain, tracking, loader, wasm, hand] = await Promise.all([
    instrumentBundle(false, true), instrumentBundle(true, true),
    stat(vision + 'vision_wasm_internal.js'), stat(vision + 'vision_wasm_internal.wasm'), stat(model)
  ]);
  return { engine: Buffer.byteLength(plain), trackingEngine: Buffer.byteLength(tracking),
    loader: loader.size, wasm: wasm.size, handModel: hand.size };
}
