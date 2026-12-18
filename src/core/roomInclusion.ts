import { readSetting } from './pieceRegistry.js';

export function roomIncluded(html: string): boolean {
  return readSetting(html, 'platform-room') !== 'off';
}
