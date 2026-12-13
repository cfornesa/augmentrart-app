const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

export const pngBytes = (size = pngSignature.length) => Buffer.concat([pngSignature, Buffer.alloc(Math.max(0, size - pngSignature.length))]);
export const jpegBytes = () => Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
export const gltfBytes = (model: unknown = { asset: { version: '2.0' } }) => Buffer.from(JSON.stringify(model));
export const textBytes = () => Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');

export function glbBytes(model: unknown = { asset: { version: '2.0' } }): Buffer {
  const json = Buffer.from(JSON.stringify(model));
  const paddedLength = Math.ceil(json.length / 4) * 4;
  const paddedJson = Buffer.concat([json, Buffer.alloc(paddedLength - json.length, 0x20)]);
  const bytes = Buffer.alloc(20 + paddedLength);
  bytes.write('glTF', 0, 'ascii');
  bytes.writeUInt32LE(2, 4);
  bytes.writeUInt32LE(bytes.length, 8);
  bytes.writeUInt32LE(paddedLength, 12);
  bytes.writeUInt32LE(0x4e4f534a, 16);
  paddedJson.copy(bytes, 20);
  return bytes;
}
