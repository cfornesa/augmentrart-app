import type { PieceVersion } from './piece.js';
import { pieceKind } from './pieceKind.js';
import { instrumentBinding } from './instrumentSignals.js';
import { explicitSetting, readSetting } from './pieceRegistry.js';

export const handSteps = [
  { title: 'Look', text: 'Hold your hand open and move smoothly to turn the view. Small tracking movements are filtered.' },
  { title: 'Move', text: 'Point, pinch and hold until Move appears. Move up or down to travel and sideways to strafe.' },
  { title: 'Orbit', text: 'With a closed hand, pinch and hold, then sweep sideways to circle the focused piece in the room. In 3D pieces, this turns the view.' },
  { title: 'Zoom', text: 'While pinched and locked, move your hand toward or away from the camera. Your palm size controls zoom.' },
  { title: 'Stop safely', text: 'Release the pinch or lower your hand out of view to stop.' },
];
const ownershipSteps = [
  { title: 'Interaction ownership', text: 'Choose whether the piece or the room owns the interaction.' },
  { title: 'Return to interact', text: 'Return to the piece to interact with its controls.' },
];
type Version = Pick<PieceVersion, 'htmlCode' | 'generatedCode'>;
export type PieceMode = 'p5' | 'c2' | 'c2_interactive' | 'three' | 'svg' | 'aframe' | 'unknown';
const profiles = {
  three: { placement: 'background', known: true },
  aframe: { placement: 'background', known: true },
  p5: { placement: 'overlay', known: false },
  svg: { placement: 'overlay', known: false },
  c2: { placement: 'overlay', known: false },
  c2_interactive: { placement: 'overlay', known: false },
  unknown: { placement: 'overlay', known: false },
} as const;

export function modeOf(version: Version): PieceMode {
  const code = version.htmlCode + '\n' + version.generatedCode;
  if (pieceKind(version) === '3d') {
    if (/<a-scene\b/i.test(code)) return 'aframe';
    if (/\bTHREE\s*\.|<model-viewer\b|(?:from\s*|import\s*\(\s*)['"][^'"]*\bthree\b|\bthree(?:@[^/\s"']+)?\/build\/three/i.test(code)) return 'three';
    return 'unknown';
  }
  if (/<canvas\b/i.test(code) && /getContext\s*\(\s*['"]2d['"]/i.test(code) && /(?:addEventListener\s*\(\s*['"](?:pointer|mouse|touch|click)|\bon(?:pointer|mouse|touch|click)\w*\s*=)/i.test(code)) return 'c2_interactive';
  if (/\bp5\b|\b(?:createCanvas|setup|draw)\s*\(/i.test(code)) return 'p5';
  if (/<svg\b/i.test(code)) return 'svg';
  return 'unknown';
}

export function capabilities(version: Version, kind: 'interactive' | 'preview' = 'interactive', immersive = true, deviceOrientation = false) {
  const profile = profiles[modeOf(version)];
  const html = version.htmlCode;
  const binding = instrumentBinding(html, immersive);
  const show = (key: 'camera' | 'piano' | 'theremin' | 'hand') => readSetting(html, `exhibit-${key}`) !== 'hide';
  const voice = Boolean(binding && (binding.instrument !== 'none' || binding.soundInstrument));
  const trackingVoice = Boolean(binding?.mode && binding.hand);
  const explicit = (key: 'camera-overlay' | 'hand-motion' | 'camera-placement') => {
    const alternate = immersive ? explicitSetting(html, `immersive-${key}`) : undefined;
    return alternate && alternate !== 'same' ? alternate : explicitSetting(html, key);
  };
  const camera = profile.known ? explicit('camera-overlay') !== 'off' : Boolean(binding?.camera);
  const hand = profile.known ? explicit('hand-motion') !== 'off' : Boolean(binding?.hand);
  const placement = explicit('camera-placement');
  const piano = voice;
  const theremin = profile.known ? trackingVoice : voice;
  const sound = profile.known ? voice : voice && (show('piano') || show('theremin'));
  const controls = {
    camera: camera && show('camera'),
    piano: piano && show('piano'),
    theremin: voice && theremin && show('theremin'),
    hand: kind === 'interactive' && hand && show('hand'),
    sound: sound && (show('piano') || show('theremin')),
  };
  const cameraPlacement = placement === 'overlay' || placement === 'background' ? placement : profile.placement;
  const effectiveBinding = binding ? { ...binding, camera, hand, placement: cameraPlacement } :
    profile.known && (camera || hand) ? { instrument: 'none', camera, hand, placement: cameraPlacement } : null;
  return {
    sound, piano, theremin, hand, camera,
    cameraPlacement: placement === 'background' || placement === 'overlay' ? placement : profile.placement,
    gyroscope: immersive && (profile.known || pieceKind(version) === '2d') && deviceOrientation,
    guideSteps: !immersive && pieceKind(version) === '2d' && kind === 'interactive' ? [...handSteps, ...ownershipSteps] : handSteps,
    binding: effectiveBinding,
    controls,
  };
}
