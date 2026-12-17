import { readSetting } from './pieceRegistry.js';
import type { PieceVersion } from './piece.js';

export function pieceKind(version: Pick<PieceVersion, 'htmlCode' | 'generatedCode'>): '2d' | '3d' {
  const override = readSetting(version.htmlCode, 'piece-kind');
  if (override === '2d' || override === '3d') return override;
  const code = version.htmlCode + '\n' + version.generatedCode;
  return /<a-scene\b|<model-viewer\b|\bTHREE\s*\.|(?:from\s*|import\s*\(\s*)['"][^'"]*\bthree(?:@[^/'"]+)?(?:\/[^'"]*)?['"]|\bthree(?:@[^/\s"']+)?\/build\/three/i.test(code) ? '3d' : '2d';
}
