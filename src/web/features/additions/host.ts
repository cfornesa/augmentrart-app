// Bundled with the platform's three.js. Runs inside the existing opaque-origin frame.
import * as THREE from 'three';
import type { AdditionRecord } from '../../../core/pieceAdditions.js';

declare global {
  interface Window { THREE?: typeof THREE; AFRAME?: { THREE: typeof THREE }; augmentrartAdditions?: AdditionRecord }
}
const record = window.augmentrartAdditions;
if (record) install(record);
function install(data: AdditionRecord) {
  const meshes = new Map<THREE.Object3D, THREE.Group>();
  let layer: THREE.WebGLRenderer | null = null;
  let layerScene: THREE.Scene | null = null;
  let layerCamera: THREE.PerspectiveCamera | null = null;
  let active: THREE.Object3D | null = null;
  const populate = (scene: THREE.Object3D, lib: typeof THREE) => {
    if (meshes.has(scene)) return;
    const group = new lib.Group();
    group.userData.augmentrartAdditions = true;
    for (const o of data.objects) {
      if (o.hidden || !['sphere','cube','box'].includes(o.kind)) continue;
      const folder = data.folders.find(f => f.id === o.folderId);
      const opacity = o.opacity / 100 * (folder?.opacity ?? 100) / 100;
      const geometry = o.kind === 'sphere' ? new lib.SphereGeometry(0.5,32,24) : new lib.BoxGeometry(1,1,1);
      const material = new lib.MeshBasicMaterial({ color: o.colour, opacity, transparent: opacity < 1 });
      const mesh = new lib.Mesh(geometry, material);
      mesh.position.set(...o.position);
      mesh.rotation.set(...o.rotation.map(n => n * Math.PI / 180) as [number,number,number]);
      mesh.scale.set(...o.size);
      group.add(mesh);
    }
    scene.add(group); meshes.set(scene, group); active = scene;
    if (layer && scene !== layerScene) { layer.domElement.remove(); layer.dispose(); layer = null; }
  };
  function watch(lib: typeof THREE) {
    if (!lib?.Scene) return;
    const proto = lib.Scene.prototype;
    const previous = proto.onBeforeRender;
    if ((previous as unknown as { additionsHook?: boolean }).additionsHook) return;
    const hook = function(this: THREE.Scene, ...args: Parameters<typeof previous>) {
      if (!active || active === this) populate(this, lib);
      return previous.apply(this,args);
    };
    Object.assign(hook, { additionsHook: true });
    proto.onBeforeRender = hook;
  }
  let globalThree = window.THREE;
  if (globalThree) watch(globalThree);
  else {
    try {
      Object.defineProperty(window,'THREE',{ configurable:true, enumerable:true,
        get: () => globalThree, set: (v: typeof THREE) => { globalThree = v; watch(v); } });
    } catch { /* A non-configurable global can still be checked below. */ }
  }
  function frame() {
    const af = document.querySelector('a-scene') as (Element & { object3D?: THREE.Object3D }) | null;
    if (af?.object3D && window.AFRAME?.THREE && (!active || active === af.object3D)) populate(af.object3D, window.AFRAME.THREE);
    if (!active && document.body) {
      if (!layer) {
        try {
          layer = new THREE.WebGLRenderer({ alpha:true, antialias:true, preserveDrawingBuffer:true });
          layer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
          layer.setClearColor(0,0);
          const canvas = layer.domElement;
          canvas.dataset.augmentrartAdditions = 'layer';
          Object.assign(canvas.style,{ position:'fixed', inset:'0', width:'100%', height:'100%', pointerEvents:'none', zIndex:'2147483647' });
          document.documentElement.append(canvas);
          layerScene = new THREE.Scene();
          layerCamera = new THREE.PerspectiveCamera(50,1,0.01,100000);
          layerCamera.position.z = 5;
          layerScene.add(new THREE.AmbientLight(0xffffff,2));
          layerScene.add(new THREE.DirectionalLight(0xffffff,2));
          populateLayer(layerScene);
        } catch { return; }
      }
      if (layer && layerScene && layerCamera) {
        const w = innerWidth, h = innerHeight;
        if (layer.domElement.width !== Math.floor(w * layer.getPixelRatio()) || layer.domElement.height !== Math.floor(h * layer.getPixelRatio())) layer.setSize(w,h,false);
        layerCamera.aspect = w / Math.max(h,1); layerCamera.updateProjectionMatrix();
        const model = document.querySelector('model-viewer') as (Element & { getCameraOrbit?(): {theta:number; phi:number; radius:number} }) | null;
        const orbit = model?.getCameraOrbit?.();
        if (orbit) {
          layerCamera.position.set(orbit.radius*Math.sin(orbit.phi)*Math.sin(orbit.theta),
            orbit.radius*Math.cos(orbit.phi), orbit.radius*Math.sin(orbit.phi)*Math.cos(orbit.theta));
          layerCamera.lookAt(0,0,0);
        }
        layer.render(layerScene,layerCamera);
      }
    }
    requestAnimationFrame(frame);
  }
  function populateLayer(scene: THREE.Scene) {
    // Layer is independent of the piece scene and remains above its canvas.
    populate(scene, THREE);
    active = null;
  }
  requestAnimationFrame(frame);
}
