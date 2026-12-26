import { crc32, inflateSync } from 'node:zlib';

export const drawingByteLimit = 2 * 1024 * 1024;
export function canSaveDrawing(setting: string, signedIn: boolean, owner: boolean, publicPiece: boolean) {
  return signedIn && setting !== 'off' && (owner || (publicPiece && (setting === 'signed-in' || setting === 'anyone')));
}

// Browser canvas PNGs use 8-bit, non-interlaced RGB or RGBA.
export function validDrawingPng(bytes: Buffer): boolean {
  if (bytes.length > drawingByteLimit || bytes.length < 45 ||
      !bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return false;
  let offset = 8, width = 0, height = 0, channels = 0, ended = false;
  const data: Buffer[] = [];
  try {
    while (offset + 12 <= bytes.length) {
      const size = bytes.readUInt32BE(offset);
      if (size > bytes.length - offset - 12) return false;
      const type = bytes.toString('ascii', offset + 4, offset + 8);
      const body = bytes.subarray(offset + 8, offset + 8 + size);
      if (crc32(bytes.subarray(offset + 4, offset + 8 + size)) !== bytes.readUInt32BE(offset + 8 + size)) return false;
      if (offset === 8 && type !== 'IHDR') return false;
      if (type === 'IHDR') {
        if (width || size !== 13) return false;
        width = body.readUInt32BE(0); height = body.readUInt32BE(4);
        channels = body[9] === 6 ? 4 : body[9] === 2 ? 3 : 0;
        if (!width || !height || Math.max(width, height) > 1600 || body[8] !== 8 || !channels || body[10] || body[11] || body[12]) return false;
      } else if (type === 'IDAT') data.push(body);
      else if (type === 'IEND') { if (size) return false; ended = true; offset += 12; break; }
      else if (type[0] === type[0]?.toUpperCase()) return false;
      offset += size + 12;
    }
    if (!ended || offset !== bytes.length || !data.length) return false;
    const stride = width * channels + 1;
    const raw = inflateSync(Buffer.concat(data), { maxOutputLength: stride * height });
    if (raw.length !== stride * height) return false;
    for (let i = 0; i < raw.length; i += stride) if (raw[i]! > 4) return false;
    return true;
  } catch { return false; }
}

export function photoFileId(html: string): string | null {
  return html.match(/<img\b(?=[^>]*\bid="photo-piece")[^>]*\bsrc="\/files\/([a-f0-9]{32})"/)?.[1] ?? null;
}
