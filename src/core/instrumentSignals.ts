import { rangeSettings } from './instrumentRange.js';
import { instrumentLabel, resolveSonic, type SonicMode } from './sonicPresets.js';
import { explicitSetting, readSetting, type SettingKey } from './pieceRegistry.js';

export type InstrumentBinding = { range?: { startOctave: number; count: number }; instrument: string; soundInstrument?: string; slug?: string; scale?: string; mode?: SonicMode; camera: boolean; placement: 'overlay' | 'background'; hand: boolean; effects?: string[]; mic?: boolean };
export function instrumentBinding(html: string, immersive = false): InstrumentBinding | null {
  function setting(key: SettingKey, alternate: SettingKey): string {
    const value = immersive ? readSetting(html, alternate) : 'same';
    return value === 'same' ? readSetting(html, key) : value;
  }
  function explicit(key: SettingKey, alternate?: SettingKey) {
    const alt = immersive && alternate ? explicitSetting(html, alternate) : undefined;
    return alt !== undefined && alt !== 'same' ? alt : explicitSetting(html, key);
  }
  const voice = explicit('instrument', 'immersive-instrument');
  const effectsValue = explicit('effects', 'immersive-effects');
  const sonic = resolveSonic({ voice, scale: explicit('scale'), genre: explicit('genre'),
    effects: effectsValue === undefined ? undefined : effectsValue.split(',').filter(Boolean), mode: explicit('sonic-mode') });
  const instrument = voice ?? (explicit('genre') && explicit('genre') !== 'none' ? sonic.voice : 'none');
  const camera = setting('camera-overlay', 'immersive-camera-overlay') === 'on';
  const hand = setting('hand-motion', 'immersive-hand-motion') === 'on';
  const effects = sonic.effects;
  const mic = setting('mic', 'immersive-mic') === 'on';
  const soundInstrument = readSetting(html, 'sound-instrument');
  if (instrument === 'none' && soundInstrument === 'muted' && !camera && !hand && !mic) return null;
  const range = rangeSettings(Number(readSetting(html, 'start-octave')), Number(readSetting(html, 'octave-count')));
  return { instrument, ...(soundInstrument !== 'muted' ? { soundInstrument: instrumentLabel(soundInstrument) } : {}), ...(range.startOctave !== 4 || range.count !== 1 ? { range } : {}), ...(sonic.scale !== 'chromatic' ? { scale: sonic.scale } : {}), ...(sonic.mode !== 'manual' ? { mode: sonic.mode } : {}), camera, hand, ...(effects.length ? { effects } : {}), ...(mic ? { mic } : {}), placement: setting('camera-placement', 'immersive-camera-placement') === 'background' ? 'background' : 'overlay' };
}

export type InstrumentSignal =
  | { type: 'augmentrart:hand'; x: number; y: number; present: boolean; palmScale?: number; pinch?: boolean; pose?: 'open' | 'pinch'; wrist?: { x: number; y: number } }
  | { type: 'augmentrart:note'; midi: number; on: boolean };

export function isInstrumentSignal(value: unknown): value is InstrumentSignal {
  if (!value || typeof value !== 'object' || !('type' in value)) return false;
  const v = value as Record<string, unknown>;
  const unit = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1;
  return v.type === 'augmentrart:hand' ? unit(v.x) && unit(v.y) && typeof v.present === 'boolean' && (v.pinch === undefined || typeof v.pinch === 'boolean') && (v.palmScale === undefined || (typeof v.palmScale === 'number' && Number.isFinite(v.palmScale) && v.palmScale > 0)) && (v.pose === undefined || v.pose === 'open' || v.pose === 'pinch')
    : v.type === 'augmentrart:note' && Number.isInteger(v.midi) && Number(v.midi) >= 0 && Number(v.midi) <= 127 && typeof v.on === 'boolean';
}

export type InstrumentAssets = { wasm: string; model: string; loader?: string; binary?: string };

export type PortableInstrumentAssets = { script: string; loader: string; binary: string; model: string };

// The portable page owns its assets and camera. Blob URLs keep the engine offline.
export function portableInstrumentScript(binding: InstrumentBinding, assets: PortableInstrumentAssets, shared = false): string {
  const json = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');
  const script = assets.script.replace(/<\/script/gi, '<\\/script');
  return `${shared ? '<script src="../assets/instruments.js"></script>' : `<script>${script}</script>`}<script>
(function(){
var data=${shared ? "AugmentrPortableData" : json({ loader: assets.loader, binary: assets.binary, model: assets.model })};
function blob(value,type){var raw=atob(value),bytes=new Uint8Array(raw.length);for(var i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return URL.createObjectURL(new Blob([bytes],{type:type}))}
var urls={loader:data.loader?blob(data.loader,'text/javascript'):'',binary:data.binary?blob(data.binary,'application/wasm'):'',model:data.model?blob(data.model,'application/octet-stream'):'',wasm:''};
var host=document.createElement('div');document.querySelector('#viewer nav').append(host);
var stop=AugmentrInstruments.mountInstrument(host,document.getElementById('viewer'),${json({ ...binding, mic: false })},urls,true);
window.addEventListener('pagehide',function(){stop();URL.revokeObjectURL(urls.loader);URL.revokeObjectURL(urls.binary);URL.revokeObjectURL(urls.model)},{once:true});
})();
</script>`;
}

export function portableInstrumentSharedAsset(assets: PortableInstrumentAssets): string {
  return assets.script + '\nvar AugmentrPortableData=' + JSON.stringify({
    loader: assets.loader, binary: assets.binary, model: assets.model
  }).replace(/</g, '\\u003c') + ';';
}
