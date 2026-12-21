import { zipSync, strToU8 } from 'fflate';
import { readSetting } from '../../../core/pieceRegistry.js';
import type { DownloadCandidate } from '../../db/downloadStore.js';
import type { EditorView } from '../../db/editorStore.js';

export function downloadExclusion(candidate: DownloadCandidate, view: EditorView | null): string | null {
  if (candidate.deleted) return 'Deleted';
  if (candidate.status !== 'active' || view?.piece.status !== 'active') return 'Not published';
  if (readSetting(view.version.htmlCode, 'download') !== 'on') return 'Download disabled';
  return null;
}

export function bundleZip(entries: ReadonlyMap<string, string | Uint8Array>, omitted: { title: string; reason: string }[], note?: string): Buffer {
  const readme = ['AugmentrART download', 'Extract the entire ZIP before opening the HTML files.',
    ...(note ? [note, ''] : []), '', 'Included files:', ...entries.keys(), '', 'Omitted pieces:',
    ...(omitted.length ? omitted.map(item => `- ${item.title.replace(/[\r\n]/g, ' ')} — ${item.reason}`) : ['None'])].join('\n');
  const files: Record<string, Uint8Array> = Object.create(null);
  for (const [name, contents] of entries) files[name] = typeof contents === 'string' ? strToU8(contents) : contents;
  files.README = strToU8(readme);
  return Buffer.from(zipSync(files, { level: 6 }));
}
