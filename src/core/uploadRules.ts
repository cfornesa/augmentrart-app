export const LIBRARY_PAGE_SIZE = 24;
export const FILE_ID_BATCH_SIZE = 100;
export const FILE_SEARCH_LIMIT = 120;
export const FILE_TITLE_LIMIT = 120;
export const FILE_DESCRIPTION_LIMIT = 2000;
export const FILE_ALT_LIMIT = 500;
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const UPLOAD_SIZE_LABEL = `${MAX_UPLOAD_BYTES / (1024 * 1024)} MB`;

export type UploadRole = 'image' | 'model' | 'audio';
export type UploadContentType = 'image/png' | 'image/jpeg' | 'image/gif' | 'image/webp' | 'model/gltf-binary' | 'model/gltf+json' | 'audio/mpeg' | 'audio/wav' | 'audio/ogg';
export type UploadFileType = { contentType: UploadContentType; extension: 'png' | 'jpg' | 'gif' | 'webp' | 'glb' | 'gltf' | 'mp3' | 'wav' | 'ogg'; role: UploadRole };

function isModelJson(json: unknown): json is { asset: { version: string }; buffers?: unknown; images?: unknown } {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return false;
  const model = json as { asset?: { version?: unknown }; buffers?: unknown; images?: unknown };
  return typeof model.asset?.version === 'string' && model.asset.version.startsWith('2');
}

function isSingleModel(json: unknown): boolean {
  if (!isModelJson(json)) return false;
  const model = json;
  for (const entries of [model.buffers, model.images]) {
    if (entries === undefined) continue;
    if (!Array.isArray(entries)) return false;
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
      const uri = (entry as { uri?: unknown }).uri;
      if (uri !== undefined && (typeof uri !== 'string' || !uri.startsWith('data:'))) return false;
    }
  }
  return true;
}

function parseJson(bytes: Buffer): unknown {
  try { return JSON.parse(bytes.toString('utf8').trimEnd()); }
  catch { return null; }
}

export type UploadInspection = { file: UploadFileType } | { error: 'wrong_type' | 'model_not_single_file' };

export function inspectUploadBytes(bytes: Buffer): UploadInspection {
  if (bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WAVE')
    return { file: { contentType: 'audio/wav', extension: 'wav', role: 'audio' } };
  if (bytes.length >= 27 && bytes.toString('ascii', 0, 4) === 'OggS')
    return { file: { contentType: 'audio/ogg', extension: 'ogg', role: 'audio' } };
  if (bytes.length >= 10 && (bytes.toString('ascii', 0, 3) === 'ID3' || (bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0 && (bytes[1]! & 0x06) === 0x02)))
    return { file: { contentType: 'audio/mpeg', extension: 'mp3', role: 'audio' } };
  if (bytes.length >= 6 && ['GIF87a', 'GIF89a'].includes(bytes.toString('ascii', 0, 6)))
    return { file: { contentType: 'image/gif', extension: 'gif', role: 'image' } };
  if (bytes.length >= 16 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP' &&
      ['VP8 ', 'VP8L', 'VP8X'].includes(bytes.toString('ascii', 12, 16)))
    return { file: { contentType: 'image/webp', extension: 'webp', role: 'image' } };
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return { file: { contentType: 'image/png', extension: 'png', role: 'image' } };
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { file: { contentType: 'image/jpeg', extension: 'jpg', role: 'image' } };
  }
  if (bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'glTF') {
    if (bytes.readUInt32LE(4) !== 2 || bytes.readUInt32LE(8) !== bytes.length || bytes.length < 20) return { error: 'wrong_type' };
    const chunkLength = bytes.readUInt32LE(12);
    if (bytes.readUInt32LE(16) !== 0x4e4f534a || chunkLength < 2 || 20 + chunkLength > bytes.length) return { error: 'wrong_type' };
    const json = parseJson(bytes.subarray(20, 20 + chunkLength));
    if (!json || typeof json !== 'object' || Array.isArray(json)) return { error: 'wrong_type' };
    if (!isModelJson(json)) return { error: 'wrong_type' };
    if (!isSingleModel(json)) return { error: 'model_not_single_file' };
    return { file: { contentType: 'model/gltf-binary', extension: 'glb', role: 'model' } };
  }
  const json = parseJson(bytes);
  if (json && typeof json === 'object' && !Array.isArray(json) && 'asset' in json) {
    if (!isModelJson(json)) return { error: 'wrong_type' };
    if (!isSingleModel(json)) return { error: 'model_not_single_file' };
    return { file: { contentType: 'model/gltf+json', extension: 'gltf', role: 'model' } };
  }
  return { error: 'wrong_type' };
}

export function trimUploadName(value: unknown): string {
  const name = (typeof value === 'string' ? value : '').trim();
  return Array.from(name).slice(0, 120).join('');
}

export function uploadDeleteWarning(usedIn: readonly { title: string; status: string }[]): string {
  if (usedIn.length === 0) return 'Delete this file? Any piece that uses it will show a gap where it was. You cannot undo this yet.';
  const titles = usedIn.map(piece => piece.title).join(', ');
  const visitors = usedIn.some(piece => piece.status === 'active') ? ' Visitors will see the gap at once.' : '';
  return `Delete this file? Pieces that use it will show a gap where it was. Used now in: ${titles}. You cannot undo this yet.${visitors}`;
}

export function uploadReplaceWarning(usedIn: readonly { title: string; status: string }[]): string {
  const pieces = usedIn.length ? ` Pieces using this file: ${usedIn.map(piece => piece.title).join(', ')}.` : '';
  const visitors = usedIn.some(piece => piece.status === 'active') ? ' Visitors will see the change at once.' : '';
  return `Replace this file?${visitors}${pieces} Thumbnails do not change.`;
}
