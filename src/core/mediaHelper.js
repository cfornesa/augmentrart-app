import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mediaFit } from './mediaFit.ts';
import { modelFileId, modelPlacement } from './mediaPlacement.ts';

function placementFor(address) {
  const id = modelFileId(address);
  if (!id) return null;
  try {
    const items = JSON.parse(document.getElementById('augmentrart-placement')?.dataset.items ?? '[]');
    if (!Array.isArray(items)) return null;
    return modelPlacement(items.find(item => item && item.fileId === id)?.placement);
  } catch {
    return null;
  }
}

window.THREE ??= THREE;
window.AugmentrMedia = {
  loadTexture(address) {
    return new THREE.TextureLoader().loadAsync(address);
  },
  async loadModel(address) {
    const gltf = await new GLTFLoader().loadAsync(address);
    const box = new THREE.Box3().setFromObject(gltf.scene);
    let fitted = gltf.scene;
    if (!box.isEmpty()) {
      const fit = mediaFit(box.min.toArray(), box.max.toArray());
      const group = new THREE.Group();
      const centre = new THREE.Group();
      centre.position.fromArray(fit.offset);
      centre.add(gltf.scene);
      group.add(centre);
      group.scale.setScalar(fit.scale);
      fitted = group;
    }
    const position = placementFor(address);
    if (!position) return fitted;
    const outer = new THREE.Group();
    const placement = new THREE.Group();
    placement.position.fromArray(position);
    placement.add(fitted);
    outer.add(placement);
    return outer;
  }
};
