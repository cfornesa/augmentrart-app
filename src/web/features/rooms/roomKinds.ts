import { pieceKind } from '../../../core/pieceKind.js';
import type { PieceDetail } from '../../api.js';

export function overlayKind(version: PieceDetail['version']): 'interactive' | 'preview' {
  if (pieceKind(version) === '3d') return 'interactive';
  const code = version.htmlCode + '\n' + version.generatedCode;
  if (/<a-scene\b|\bTHREE\s*\./i.test(code)) return 'interactive';
  if (/\bp5\b|\b(?:createCanvas|setup\s*\(|draw\s*\()|<svg\b/i.test(code)) return 'preview';
  return 'interactive';
}
