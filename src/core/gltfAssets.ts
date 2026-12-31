// Extensions supported by the bundled Three.js GLTFLoader and its decoders.
const supported = new Set([
  'KHR_draco_mesh_compression','EXT_meshopt_compression','KHR_meshopt_compression','KHR_texture_basisu',
  'KHR_lights_punctual','KHR_materials_clearcoat','KHR_materials_dispersion','KHR_materials_ior',
  'KHR_materials_sheen','KHR_materials_specular','KHR_materials_transmission','KHR_materials_unlit',
  'KHR_materials_volume','KHR_materials_iridescence','KHR_materials_anisotropy','KHR_materials_emissive_strength',
  'KHR_mesh_quantization','KHR_texture_transform','EXT_texture_webp','EXT_texture_avif',
  'EXT_mesh_gpu_instancing','EXT_materials_bump',
]);
export function modelProblem(bytes: ArrayBuffer): string | null {
  try {
    const view = new DataView(bytes);
    let json: string;
    if (bytes.byteLength >= 20 && view.getUint32(0,true) === 0x46546c67) {
      const length = view.getUint32(12,true);
      if (view.getUint32(16,true) !== 0x4e4f534a || length > bytes.byteLength-20) return 'Invalid GLB JSON.';
      json = new TextDecoder().decode(bytes.slice(20,20+length));
    } else json = new TextDecoder().decode(bytes);
    const model = JSON.parse(json) as { extensionsRequired?: unknown; extensionsUsed?: unknown };
    if (model.extensionsRequired !== undefined && (!Array.isArray(model.extensionsRequired) ||
        model.extensionsRequired.some(v => typeof v !== 'string'))) return 'Invalid model extensions.';
    const unsupported = (model.extensionsRequired as string[] | undefined)?.find(e => !supported.has(e));
    const compression = Array.isArray(model.extensionsUsed) ? model.extensionsUsed.find((e:unknown) =>
      typeof e === 'string' && /compress|draco|meshopt|basisu/i.test(e) && !supported.has(e)) as string | undefined : undefined;
    const problem = unsupported ?? compression;
    return problem ? 'Unsupported model extension or compression: ' + problem + '.' : null;
  } catch { return 'Could not read the model.'; }
}
