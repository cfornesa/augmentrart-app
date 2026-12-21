import { instrumentBinding } from './instrumentSignals.js';
import { readSetting } from './pieceRegistry.js';

export function exhibitControls(settings: string, kind: 'interactive' | 'preview') {
  const binding = instrumentBinding(settings, true);
  const show = (key: 'camera' | 'piano' | 'theremin' | 'hand') => readSetting(settings, `exhibit-${key}`) !== 'hide';
  const instrument = Boolean(binding && (binding.instrument !== 'none' || binding.soundInstrument));
  return {
    camera: Boolean(binding?.camera && show('camera')),
    piano: instrument && show('piano'),
    theremin: instrument && show('theremin'),
    hand: Boolean(kind === 'interactive' && binding?.hand && show('hand')),
    sound: instrument && (show('piano') || show('theremin'))
  };
}

export type ExhibitControls = ReturnType<typeof exhibitControls>;
