import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mediaFit } from './mediaFit.ts';

window.THREE ??= THREE;
window.AugmentrMedia = {
  loadTexture(address) {
    return new THREE.TextureLoader().loadAsync(address);
  },
  async loadModel(address) {
    const gltf = await new GLTFLoader().loadAsync(address);
    const box = new THREE.Box3().setFromObject(gltf.scene);
    if (box.isEmpty()) return gltf.scene;
    const fit = mediaFit(box.min.toArray(), box.max.toArray());
    const group = new THREE.Group();
    const centre = new THREE.Group();
    centre.position.fromArray(fit.offset);
    centre.add(gltf.scene);
    group.add(centre);
    group.scale.setScalar(fit.scale);
    return group;
  }
};
