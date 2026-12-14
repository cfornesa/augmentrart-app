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

// A small visible cube: one metre, flat orange, lit from its own face normals.
function cube(): { model: Record<string, unknown>; data: Buffer } {
  const faces = [
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
  ];
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  faces.forEach(([normal, u, v], face) => {
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      positions.push(...normal!.map((value, axis) => (value + a! * u![axis]! + b! * v![axis]!) / 2));
      normals.push(...normal!);
    }
    indices.push(...[0, 1, 2, 0, 2, 3].map((corner) => corner + face * 4));
  });
  const data = Buffer.concat([new Float32Array(positions), new Float32Array(normals), new Uint16Array(indices)].map((array) => Buffer.from(array.buffer)));
  const model = {
    asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [1, 0.45, 0.1, 1], metallicFactor: 0, roughnessFactor: 0.6 } }],
    buffers: [{ byteLength: data.length }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 288 }, { buffer: 0, byteOffset: 288, byteLength: 288 }, { buffer: 0, byteOffset: 576, byteLength: 72 }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 24, type: 'VEC3', min: [-0.5, -0.5, -0.5], max: [0.5, 0.5, 0.5] },
      { bufferView: 1, componentType: 5126, count: 24, type: 'VEC3' },
      { bufferView: 2, componentType: 5123, count: 36, type: 'SCALAR' },
    ],
  };
  return { model, data };
}

export function cubeGlbBytes(): Buffer {
  const { model, data } = cube();
  const header = glbBytes(model);
  const chunk = Buffer.alloc(8);
  chunk.writeUInt32LE(data.length, 0);
  chunk.writeUInt32LE(0x004e4942, 4);
  const bytes = Buffer.concat([header, chunk, data]);
  bytes.writeUInt32LE(bytes.length, 8);
  return bytes;
}

export function cubeGltfBytes(): Buffer {
  const { model, data } = cube();
  return gltfBytes({ ...model, buffers: [{ byteLength: data.length, uri: `data:application/octet-stream;base64,${data.toString('base64')}` }] });
}
