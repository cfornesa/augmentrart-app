import { START_OCTAVES, OCTAVE_COUNTS } from './instrumentRange.js';
import { SCALES, GENRES, PIECE_INSTRUMENT_VALUES } from './sonicPresets.js';
export const PIECE_SETTINGS = [
  { key: 'click-placement', name: 'Where new things appear when you click', part: 'settings', attribute: 'data-click-placement', values: ['exact', 'top', 'middle', 'bottom'], default: 'exact' },
  { key: 'piece-type', name: 'Piece type', part: 'settings', attribute: 'data-piece-type', values: ['code', 'photo'], default: 'code' },
  { key: 'drawing', name: 'Who can draw', part: 'settings', attribute: 'data-drawing', values: ['off', 'owner', 'signed-in', 'anyone'], default: 'off' },
  { key: 'visitor-download', name: 'Visitor downloads', part: 'settings', attribute: 'data-visitor-download', values: ['off', 'on'], default: 'off' },
  { key: 'forking', name: 'Visitor forking', part: 'settings', attribute: 'data-forking', values: ['off', 'on'], default: 'off' },
  { key: 'visitor-editing', name: 'Visitor editing', part: 'settings', attribute: 'data-visitor-editing', values: ['off', 'on'], default: 'off' },
  { key: 'camera-overlay', name: 'Camera', part: 'settings', attribute: 'data-camera-overlay', values: ['off', 'on'], default: 'off' },
  { key: 'camera-placement', name: 'Where the camera shows', part: 'settings', attribute: 'data-camera-placement', values: ['overlay', 'background'], default: 'overlay' },
  { key: 'instrument', name: 'Instrument', part: 'settings', attribute: 'data-instrument', values: ['none', 'synth', 'amsynth', 'fmsynth', 'membranesynth', 'metalsynth', 'plucksynth', 'duosynth'], default: 'none' },
  { key: 'sound-instrument', name: 'Sound instrument', part: 'settings', attribute: 'data-sound-instrument', values: PIECE_INSTRUMENT_VALUES, default: 'muted' },
  { key: 'start-octave', name: 'Starting octave', part: 'settings', attribute: 'data-start-octave', values: START_OCTAVES.map(String), default: '4' },
  { key: 'octave-count', name: 'Octave count', part: 'settings', attribute: 'data-octave-count', values: OCTAVE_COUNTS.map(String), default: '1' },
  { key: 'scale', name: 'Scale', part: 'settings', attribute: 'data-scale', values: Object.keys(SCALES), default: 'chromatic' },
  { key: 'genre', name: 'Genre', part: 'settings', attribute: 'data-genre', values: ['none', ...Object.keys(GENRES)], default: 'none' },
  { key: 'sonic-mode', name: 'Sonic mode', part: 'settings', attribute: 'data-sonic-mode', values: ['manual', 'ambient', 'step'], default: 'manual' },
  { key: 'hand-motion', name: 'Move with your hand', part: 'settings', attribute: 'data-hand-motion', values: ['off', 'on'], default: 'off' },
  { key: 'immersive-camera-overlay', name: 'Camera', part: 'settings', attribute: 'data-immersive-camera-overlay', values: ['same', 'off', 'on'], default: 'same', immersive: true },
  { key: 'immersive-camera-placement', name: 'Where the camera shows', part: 'settings', attribute: 'data-immersive-camera-placement', values: ['same', 'overlay', 'background'], default: 'same', immersive: true },
  { key: 'immersive-instrument', name: 'Instrument', part: 'settings', attribute: 'data-immersive-instrument', values: ['same', 'none', 'synth', 'amsynth', 'fmsynth', 'membranesynth', 'metalsynth', 'plucksynth', 'duosynth'], default: 'same', immersive: true },
  { key: 'immersive-hand-motion', name: 'Move with your hand', part: 'settings', attribute: 'data-immersive-hand-motion', values: ['same', 'off', 'on'], default: 'same', immersive: true },
  { key: 'effects', name: 'Sound effects', part: 'settings', attribute: 'data-effects', values: ["", "bitcrusher", "flanger", "ringmodulator", "bitcrusher,flanger", "bitcrusher,ringmodulator", "flanger,bitcrusher", "flanger,ringmodulator", "ringmodulator,bitcrusher", "ringmodulator,flanger", "bitcrusher,flanger,ringmodulator", "bitcrusher,ringmodulator,flanger", "flanger,bitcrusher,ringmodulator", "flanger,ringmodulator,bitcrusher", "ringmodulator,bitcrusher,flanger", "ringmodulator,flanger,bitcrusher"], default: '' },
  { key: 'recurring-audio', name: 'Recurring audio', part: 'settings', attribute: 'data-recurring-audio', values: [''], default: '' },
  { key: 'mic', name: 'Microphone', part: 'settings', attribute: 'data-mic', values: ['off', 'on'], default: 'off' },
  { key: 'immersive-effects', name: 'Sound effects', part: 'settings', attribute: 'data-immersive-effects', values: ['same', ...["", "bitcrusher", "flanger", "ringmodulator", "bitcrusher,flanger", "bitcrusher,ringmodulator", "flanger,bitcrusher", "flanger,ringmodulator", "ringmodulator,bitcrusher", "ringmodulator,flanger", "bitcrusher,flanger,ringmodulator", "bitcrusher,ringmodulator,flanger", "flanger,bitcrusher,ringmodulator", "flanger,ringmodulator,bitcrusher", "ringmodulator,bitcrusher,flanger", "ringmodulator,flanger,bitcrusher"]], default: 'same', immersive: true },
  { key: 'immersive-mic', name: 'Microphone', part: 'settings', attribute: 'data-immersive-mic', values: ['same', 'off', 'on'], default: 'same', immersive: true },
  { key: 'exhibit-camera', name: 'Show camera in exhibit', part: 'settings', attribute: 'data-exhibit-camera', values: ['show', 'hide'], default: 'show' },
  { key: 'exhibit-piano', name: 'Show piano in exhibit', part: 'settings', attribute: 'data-exhibit-piano', values: ['show', 'hide'], default: 'show' },
  { key: 'exhibit-theremin', name: 'Show theremin in exhibit', part: 'settings', attribute: 'data-exhibit-theremin', values: ['show', 'hide'], default: 'show' },
  { key: 'exhibit-hand', name: 'Show hand in exhibit', part: 'settings', attribute: 'data-exhibit-hand', values: ['show', 'hide'], default: 'show' },
  { key: 'piece-kind', name: 'Piece kind', part: 'settings', attribute: 'data-piece-kind', values: ['auto', '2d', '3d'], default: 'auto' },
  { key: 'download', name: 'Allow downloads', part: 'settings', attribute: 'data-download', values: ['on', 'off'], default: 'on', publishedOnly: true },
  { key: 'public-creative-prompt', name: 'Show Creative Prompt publicly', part: 'settings', attribute: 'data-public-creative-prompt', values: ['off', 'on'], default: 'off', publishedOnly: true },
  { key: 'platform-room', name: 'Show in the platform room', part: 'settings', attribute: 'data-platform-room', values: ['on', 'off'], default: 'on' },
] as const;

export type ClickPlacement = typeof PIECE_SETTINGS[0]['values'][number];
export type SettingKey = typeof PIECE_SETTINGS[number]['key'];
const settingElement = /<div\b(?=[^>]*\bid\s*=\s*(["'])augmentrart-settings\1)[^>]*>(?:[\s\S]*?)<\/div\s*>/i;
const elements = () => new RegExp(settingElement.source, 'gi');
const definition = (key: SettingKey) => PIECE_SETTINGS.find(item => item.key === key)!;
function rawValue(element: string, attribute: string): string | undefined {
  return element.match(new RegExp('\\s' + attribute + '\\s*=\\s*(["\'])(.*?)\\1', 'i'))?.[2];
}
function valid(key: SettingKey, value: string | undefined): boolean {
  if (key === 'recurring-audio') return value !== undefined && (value === '' || /^\/files\/[a-f0-9]{32}$/.test(value));
  return value !== undefined && (definition(key).values as readonly string[]).includes(value);
}
export function hasValidSetting(html: string): boolean {
  return valid('click-placement', rawValue(html.match(settingElement)?.[0] ?? '', 'data-click-placement'));
}
export function sameSettingValues(before: string, after: string): boolean {
  const values = (html: string) => Array.from(html.matchAll(elements()), match =>
    PIECE_SETTINGS.map(item => rawValue(match[0], item.attribute)));
  return JSON.stringify(values(before)) === JSON.stringify(values(after));
}
export function readSetting(html: string): ClickPlacement;
export function readSetting(html: string, key: SettingKey): string;
export function readSetting(html: string, key: SettingKey = 'click-placement'): string {
  const item = definition(key);
  const value = rawValue(html.match(settingElement)?.[0] ?? '', item.attribute);
  return valid(key, value) ? value! : item.default;
}
export function writeSetting(html: string, value: string, key: SettingKey = 'click-placement'): string {
  const element = html.match(settingElement)?.[0];
  const item = definition(key);
  const safe = valid(key, value) ? value : item.default;
  const pattern = new RegExp('(\\s' + item.attribute + '\\s*=\\s*)(["\'])(.*?)\\2', 'i');
  let updated = element ?? '<div id="augmentrart-settings"></div>';
  if (pattern.test(updated)) updated = updated.replace(pattern, (_, prefix: string, quote: string) => prefix + quote + safe + quote);
  else updated = updated.replace(/>/, ` ${item.attribute}="${safe}">`);
  if (!element) return html + updated.replace('>', ' hidden>');
  return html.replace(element, () => updated);
}
export function hasClickHelper(js: string): boolean {
  return /(?:window\.)?augmentrartPoint\s*\(/.test(js);
}
export function isSettingOnlyChange(before: string, after: string): boolean {
  const original = before.match(settingElement)?.[0];
  const next = after.match(settingElement)?.[0];
  if (!original || !next || before.replace(original, '') !== after.replace(next, '')) return false;
  for (const item of PIECE_SETTINGS) {
    const oldValue = rawValue(original, item.attribute);
    const newValue = rawValue(next, item.attribute);
    if (oldValue !== newValue && !valid(item.key, newValue)) return false;
  }
  const strip = (element: string) => {
    for (const item of PIECE_SETTINGS) element = element.replace(new RegExp('\\s' + item.attribute + '\\s*=\\s*(["\'])(.*?)\\1', 'gi'), '');
    return element;
  };
  return strip(original) === strip(next) && !sameSettingValues(before, after);
}

export function explicitSetting(html: string, key: SettingKey): string | undefined {
  const value = rawValue(html.match(settingElement)?.[0] ?? '', definition(key).attribute);
  return valid(key, value) ? value : undefined;
}

export function isAiSettingChangeAllowed(before: string, after: string): boolean {
  const values = (html: string) => {
    const matches = Array.from(html.matchAll(elements()));
    return matches.flatMap(match => ['piece-type', 'drawing', 'visitor-editing', 'visitor-download', 'forking'].map(key => rawValue(match[0], 'data-' + key) ?? null));
  };
  return JSON.stringify(values(before)) === JSON.stringify(values(after));
}
