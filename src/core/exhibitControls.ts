import { capabilities } from './pieceCapabilities.js';

export function exhibitControls(settings: string, kind: 'interactive' | 'preview') {
  return capabilities({ htmlCode: settings, generatedCode: '' }, kind).controls;
}

export type ExhibitControls = ReturnType<typeof exhibitControls>;
