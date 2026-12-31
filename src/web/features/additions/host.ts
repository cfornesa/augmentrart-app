// Runs inside the opaque-origin frame, using the scene camera where available.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { AdditionRecord, Vector3 } from '../../../core/pieceAdditions.js';
import { folderOpacity } from '../../../core/threeSession.js';
declare global {
  interface Window { THREE?: typeof THREE; AFRAME?: { THREE: typeof THREE }; augmentrartAssetAccess?: Record<string,string>; augmentrartAdditions?: AdditionRecord }
}
if (window.augmentrartAdditions) install(window.augmentrartAdditions);
function install(initial: AdditionRecord) {
  let data = initial, editing = false, marquee = false, selected: string[] = [];
  let scene: THREE.Object3D | null = null, camera: THREE.Camera | null = null, lib = THREE;
  let viewport: Element | null = null;
  let group: THREE.Group | null = null, layer: THREE.WebGLRenderer | null = null;
  let layerScene: THREE.Scene | null = null, layerCamera: THREE.PerspectiveCamera | null = null;
  const meshes = new Map<string, THREE.Object3D>();
  let access: Record<string,string> = window.augmentrartAssetAccess ?? {};
  const models = new Map<string,Promise<THREE.Object3D>>();
  const images = new Map<string,Promise<HTMLCanvasElement>>();
  const draco = new DRACOLoader().setDecoderPath(new URL('/vendor/three-decoders/draco/',document.baseURI).href);
  const basis = new KTX2Loader().setTranscoderPath(new URL('/vendor/three-decoders/basis/',document.baseURI).href);
  const loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(basis);
  const url = (id:string) => access[id]?.startsWith('data:') ? access[id]! : new URL('/files/'+id+(access[id] ? '?access='+encodeURIComponent(access[id]) : ''),document.baseURI).href;
  let renderer: THREE.WebGLRenderer | null = null;
  function materials(root: THREE.Object3D, fn: (m: THREE.MeshStandardMaterial) => void) {
    root.traverse(o => {
      if (!(o as THREE.Mesh).isMesh) return;
      const mesh=o as THREE.Mesh;
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) fn(m as THREE.MeshStandardMaterial);
    });
  }
  function assetAppearance(root: THREE.Object3D, colour:string, opacity:number) {
    materials(root,m => {
      const original = m.userData.additionsColour as number | undefined;
      if (m.color) {
        if (original === undefined) m.userData.additionsColour = m.color.getHex();
        m.color.setHex(m.userData.additionsColour as number).multiply(new lib.Color(colour));
      }
      if (m.userData.additionsOpacity === undefined) m.userData.additionsOpacity=m.opacity;
      m.opacity=opacity*Number(m.userData.additionsOpacity); m.transparent=m.opacity<1 || Boolean(m.userData.additionsTransparent);
      m.needsUpdate=true;
    });
  }
  const send = (type: string, payload: object = {}) => parent.postMessage({ type: 'augmentrart:three-' + type, ...payload }, '*');
  function rebuild() {
    if (!scene) return;
    if (group) {
      group.removeFromParent();
      group.traverse(o => { if ((o as THREE.Mesh).isMesh) { const mesh=o as THREE.Mesh;
        // Model geometry and textures are shared with the cached source.
        if (!mesh.userData.sharedGeometry) mesh.geometry.dispose();
        for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          if (!mesh.userData.sharedGeometry) (m as THREE.MeshBasicMaterial).map?.dispose();
          m.dispose();
        } } });
    }
    group = new lib.Group(); group.userData.augmentrartAdditions = true;
    meshes.clear();
    for (const o of data.objects) {
      if (o.hidden) continue;
      const opacity = folderOpacity(data,o) / 100;
      const root = new lib.Group();
      root.userData.id=o.id;
      root.position.set(...o.position); root.rotation.set(...o.rotation.map(n => n*Math.PI/180) as Vector3);
      root.scale.set(...o.size); group.add(root); meshes.set(o.id,root);
      if (o.kind === 'model' && o.fileId) {
        if (renderer) basis.detectSupport(renderer);
        const current = group;
        const address=url(o.fileId);
        let promise=models.get(address);
        if (!promise) {
          promise=loader.loadAsync(address).then(g=>g.scene);
          models.set(address,promise);
          void promise.catch(()=>models.delete(address));
        }
        void promise.then(source => {
          if (group !== current) return;
          const model=source.clone(true);
          model.traverse(n => { if ((n as THREE.Mesh).isMesh) {
            const mesh=n as THREE.Mesh; mesh.userData.sharedGeometry=true;
            mesh.material=Array.isArray(mesh.material) ? mesh.material.map(m=>m.clone()) : mesh.material.clone();
            for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) m.userData.additionsTransparent=m.transparent;
          }});
          const bounds=new lib.Box3().setFromObject(model), size=bounds.getSize(new lib.Vector3());
          const center=bounds.getCenter(new lib.Vector3());
          const scale=1/Math.max(size.x,size.y,size.z,0.000001);
          const centered=new lib.Group(); centered.position.copy(center).multiplyScalar(-1); centered.add(model);
          const normalized=new lib.Group(); normalized.scale.setScalar(scale); normalized.add(centered);
          root.add(normalized); assetAppearance(root,o.colour,opacity); highlight();
        }).catch(() => send('asset-error',{message:'Could not load model '+o.name+'.'}));
      } else if (o.kind === 'image' && o.fileId) {
        const current=group, address=url(o.fileId);
        let promise=images.get(address);
        if (!promise) {
          promise=fetch(address).then(r=>{if(!r.ok) throw new Error('Image unavailable'); return r.blob();})
            .then(blob=>createImageBitmap(blob)).then(bitmap=>{
              const canvas=document.createElement('canvas'); canvas.width=bitmap.width; canvas.height=bitmap.height;
              canvas.getContext('2d')?.drawImage(bitmap,0,0); bitmap.close(); return canvas;
            });
          images.set(address,promise); void promise.catch(()=>images.delete(address));
        }
        void promise.then(canvas=>{
          if (group !== current) return;
          const texture=new lib.CanvasTexture(canvas); texture.colorSpace=lib.SRGBColorSpace;
          const material=new lib.MeshBasicMaterial({map:texture,color:o.colour,opacity,transparent:true,side:lib.DoubleSide});
          root.add(new lib.Mesh(new lib.PlaneGeometry(1,1),material)); highlight();
        }).catch(()=>send('asset-error',{message:'Could not load image '+o.name+'.'}));
      } else {
        const geometry = o.kind === 'sphere' ? new lib.SphereGeometry(.5,32,24) : new lib.BoxGeometry(1,1,1);
        root.add(new lib.Mesh(geometry,new lib.MeshBasicMaterial({color:o.colour,opacity,transparent:opacity<1})));
      }
    }
    scene.add(group); highlight();
  }
  function highlight() {
    for (const [id,root] of meshes) {
      const o=data.objects.find(v=>v.id===id);
      if (!o) continue;
      if (o.kind==='model') {
        assetAppearance(root,o.colour,folderOpacity(data,o)/100);
        if (selected.includes(id)) materials(root,m=>{ if(m.color) m.color.lerp(new lib.Color(0xffffff),.25); });
      } else materials(root,m=>{ if(m.color) { m.color.set(o.colour); if(selected.includes(id)) m.color.lerp(new lib.Color(0xffffff),.25); } });
    }
  }
  function attach(s: THREE.Object3D, l: typeof THREE, c?: THREE.Camera, surface?: Element) {
    if (surface) viewport = surface;
    if (c) camera = c;
    if (scene === s) return;
    if (layer && s !== layerScene) { layer.domElement.remove(); layer.dispose(); layer = null; }
    scene = s; lib = l; rebuild();
  }
  function watch(l: typeof THREE) {
    if (!l?.Scene) return;
    const proto = l.Scene.prototype, previous = proto.onBeforeRender;
    if ((previous as unknown as { additionsHook?: boolean }).additionsHook) return;
    const hook = function(this: THREE.Scene, ...args: Parameters<typeof previous>) {
      renderer=args[0];
      if (!scene || scene === this || scene === layerScene) attach(this,l,args[2],args[0].domElement);
      return previous.apply(this,args);
    };
    Object.assign(hook,{ additionsHook:true }); proto.onBeforeRender = hook;
  }
  let globalThree = window.THREE;
  if (globalThree) watch(globalThree);
  else try {
    Object.defineProperty(window,'THREE',{ configurable:true, enumerable:true, get:() => globalThree,
      set:(v: typeof THREE) => { globalThree = v; watch(v); } });
  } catch { /* Non-configurable globals are checked by the frame loop. */ }
  function frame() {
    const af = document.querySelector('a-scene') as (Element & { object3D?: THREE.Object3D; camera?: THREE.Camera; renderer?: THREE.WebGLRenderer }) | null;
    if (af?.object3D && window.AFRAME) { if (af.renderer) renderer=af.renderer; attach(af.object3D,window.AFRAME.THREE,af.camera,af); }
    if (!scene && document.body) {
      try {
        layer = new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
        renderer=layer;
        layer.setPixelRatio(Math.min(devicePixelRatio || 1,2)); layer.setClearColor(0,0);
        const canvas = layer.domElement; canvas.dataset.augmentrartAdditions = 'layer';
        Object.assign(canvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'2147483647'});
        document.documentElement.append(canvas);
        layerScene = new THREE.Scene();
        layerScene.add(new THREE.HemisphereLight(0xffffff,0x888888,2));
        const light=new THREE.DirectionalLight(0xffffff,2); light.position.set(3,5,4); layerScene.add(light);
        layerCamera = new THREE.PerspectiveCamera(50,1,.01,100000);
        layerCamera.position.z = 5; attach(layerScene,THREE,layerCamera);
      } catch { /* WebGL may be unavailable. */ }
    }
    if (layer && layerScene && layerCamera) {
      const w = innerWidth, h = innerHeight;
      if (layer.domElement.width !== Math.floor(w*layer.getPixelRatio()) || layer.domElement.height !== Math.floor(h*layer.getPixelRatio())) layer.setSize(w,h,false);
      layerCamera.aspect = w/Math.max(h,1); layerCamera.updateProjectionMatrix();
      const model = document.querySelector('model-viewer') as (Element & {getCameraOrbit?(): {theta:number;phi:number;radius:number}}) | null;
      const orbit = model?.getCameraOrbit?.();
      if (orbit) {
        layerCamera.position.set(orbit.radius*Math.sin(orbit.phi)*Math.sin(orbit.theta),orbit.radius*Math.cos(orbit.phi),orbit.radius*Math.sin(orbit.phi)*Math.cos(orbit.theta));
        layerCamera.lookAt(0,0,0);
      }
      layer.render(layerScene,layerCamera);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  function screen() {
    const rect = viewport?.getBoundingClientRect();
    return rect && rect.width && rect.height ? rect : {left:0,top:0,width:innerWidth,height:innerHeight};
  }
  function ray(x: number,y: number) {
    if (!camera) return null;
    const r = new lib.Raycaster();
    const rect=screen();
    r.setFromCamera(new lib.Vector2((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2),camera);
    return r;
  }
  function pick(x: number,y: number) {
    return ray(x,y)?.intersectObjects([...meshes.values()],true).map(hit => { let o: THREE.Object3D | null = hit.object; while(o && !o.userData.id) o=o.parent; return o?.userData.id as string | undefined; }).find(Boolean);
  }
  function rectangle(x1:number,y1:number,x2:number,y2:number) {
    if (!camera) return [];
    camera.updateMatrixWorld();
    const rect=screen();
    const left=Math.min(x1,x2), right=Math.max(x1,x2), top=Math.min(y1,y2), bottom=Math.max(y1,y2);
    return [...meshes].filter(([,m]) => {
      m.updateWorldMatrix(true,false);
      const box = new lib.Box3().setFromObject(m);
      const points: THREE.Vector3[] = [];
      for (const x of [box.min.x,box.max.x]) for (const y of [box.min.y,box.max.y]) for (const z of [box.min.z,box.max.z])
        points.push(new lib.Vector3(x,y,z).project(camera!));
      const xs=points.map(p => rect.left+(p.x+1)*rect.width/2), ys=points.map(p => rect.top+(1-p.y)*rect.height/2);
      return Math.max(...xs)>=left && Math.min(...xs)<=right && Math.max(...ys)>=top && Math.min(...ys)<=bottom;
    }).map(([id]) => id);
  }
  let look: {id:number;x:number;y:number;startX:number;startY:number} | null = null;
  window.addEventListener('pointerdown',e => {
    if ((!editing && scene !== layerScene) || marquee || (editing && pick(e.clientX,e.clientY))) return;
    look = {id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};
  },true);
  window.addEventListener('pointermove',e => {
    if (!look || look.id !== e.pointerId) return;
    if (scene === layerScene && layerCamera) {
      e.stopImmediatePropagation();
      layerCamera.rotateOnWorldAxis(new lib.Vector3(0,1,0),-(e.clientX-look.x)*.004);
      layerCamera.rotateX(-(e.clientY-look.y)*.004);
    }
    look.x=e.clientX; look.y=e.clientY;
  },true);
  window.addEventListener('pointerup',e => {
    if (!look || look.id !== e.pointerId) return;
    if (editing && Math.hypot(e.clientX-look.startX,e.clientY-look.startY)<3 && !e.shiftKey && !e.ctrlKey && !e.metaKey) send('select',{ids:[],toggle:false});
    look=null;
  },true);
  window.addEventListener('pointercancel',() => { look=null; });
  window.addEventListener('keydown',e => {
    if (!editing) return;
    if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','PageUp','PageDown','Delete','Backspace','z','y','c','v'].includes(e.key) && (selected.length || e.ctrlKey || e.metaKey)) {
      e.preventDefault(); e.stopImmediatePropagation();
      send('key',{key:e.key,ctrlKey:e.ctrlKey,metaKey:e.metaKey,shiftKey:e.shiftKey});
    }
  },true);
  window.addEventListener('message',e => {
    if (e.source !== parent || !e.data || scene !== layerScene || !layerCamera) return;
    if (e.data.type === 'augmentrart:steer' && e.data.key) {
      const key=e.data.key;
      if (key==='ArrowUp'||key==='ArrowDown') layerCamera.translateZ(key==='ArrowUp'?-.1:.1);
      if (key==='ArrowLeft'||key==='ArrowRight') layerCamera.translateX(key==='ArrowLeft'?-.1:.1);
    }
    if (e.data.type === 'augmentrart:view-motion') {
      if (e.data.motion==='float') layerCamera.position.y+=Number(e.data.amount)||0;
      if (e.data.motion==='turn-left'||e.data.motion==='turn-right') layerCamera.rotateY(e.data.motion==='turn-left'?.04:-.04);
    }
    if (e.data.type === 'augmentrart:reset-view') { layerCamera.position.set(0,0,5); layerCamera.rotation.set(0,0,0); }
  },true);
  let drag: {id:number;x:number;y:number;start:THREE.Vector3;ids:string[];positions:THREE.Vector3[];normal:THREE.Vector3;box:boolean;moved:boolean} | null = null;
  let marker: HTMLDivElement | null = null;
  function point(x:number,y:number,start:THREE.Vector3,normal:THREE.Vector3) {
    return ray(x,y)?.ray.intersectPlane(new lib.Plane().setFromNormalAndCoplanarPoint(normal,start),new lib.Vector3()) ?? null;
  }
  window.addEventListener('pointerdown',e => {
    if (!editing || !camera || e.button !== 0) return;
    const id = pick(e.clientX,e.clientY);
    if (!marquee && !id) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (e.target instanceof Element) try { e.target.setPointerCapture(e.pointerId); } catch { /* Pointer may already have ended. */ }
    const ids = id && selected.includes(id) ? selected.filter(k => meshes.has(k)) : id ? [id] : [];
    const normal = camera.getWorldDirection(new lib.Vector3());
    const origin = id ? meshes.get(id)!.getWorldPosition(new lib.Vector3()) : new lib.Vector3();
    drag = { id:e.pointerId,x:e.clientX,y:e.clientY,start:point(e.clientX,e.clientY,origin,normal) ?? origin,
      ids,positions:ids.map(k => meshes.get(k)!.position.clone()),normal,box:marquee,moved:false };
    if (marquee) {
      marker = document.createElement('div');
      Object.assign(marker.style,{position:'fixed',border:'1px solid #82aaff',background:'#82aaff33',pointerEvents:'none',zIndex:'2147483647'});
      document.documentElement.append(marker);
    } else if (id && (!selected.includes(id) || e.shiftKey || e.ctrlKey || e.metaKey)) {
      send('select',{ids:[id],toggle:e.shiftKey||e.ctrlKey||e.metaKey});
      if (e.shiftKey||e.ctrlKey||e.metaKey) drag.ids = [];
    }
  },true);
  window.addEventListener('pointermove',e => {
    if (!drag || drag.id !== e.pointerId) return;
    e.stopImmediatePropagation();
    drag.moved ||= Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>3;
    if (drag.box && marker) {
      Object.assign(marker.style,{left:Math.min(e.clientX,drag.x)+'px',top:Math.min(e.clientY,drag.y)+'px',width:Math.abs(e.clientX-drag.x)+'px',height:Math.abs(e.clientY-drag.y)+'px'});
    } else if (drag.moved && drag.ids.length) {
      const p = point(e.clientX,e.clientY,drag.start,drag.normal);
      if (p) drag.ids.forEach((id,i) => meshes.get(id)?.position.copy(drag!.positions[i]!).add(p.clone().sub(drag!.start)));
    }
  },true);
  function end(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return;
    e.stopImmediatePropagation();
    if (drag.box) send('select',{ids:rectangle(drag.x,drag.y,e.clientX,e.clientY),toggle:e.shiftKey||e.ctrlKey||e.metaKey});
    else if (drag.moved && drag.ids.length) {
      const p = meshes.get(drag.ids[0]!)?.position;
      if (p) send('move',{ids:drag.ids,delta:p.clone().sub(drag.positions[0]!).toArray()});
    }
    marker?.remove(); marker = null; drag = null;
  }
  window.addEventListener('pointerup',end,true); window.addEventListener('pointercancel',end,true);
  window.addEventListener('message',e => {
    if (e.source !== parent || !e.data) return;
    if (e.data.type === 'augmentrart:three-access') {
      if (JSON.stringify(access)!==JSON.stringify(e.data.access)) { access=e.data.access ?? {}; rebuild(); }
    }
    if (e.data.type === 'augmentrart:three-state') {
      editing = e.data.editing === true; marquee = e.data.marquee === true;
      selected = Array.isArray(e.data.selected) ? e.data.selected : [];
      if (e.data.record && JSON.stringify(data) !== JSON.stringify(e.data.record)) { data = e.data.record; rebuild(); }
      else highlight();
    }
  });
  function insertPosition() {
    if (!camera) return [0,0,0];
    const p = camera.getWorldPosition(new lib.Vector3()).add(camera.getWorldDirection(new lib.Vector3()).multiplyScalar(3));
    return p.toArray();
  }
  window.addEventListener('message',e => {
    if (e.source === parent && e.data?.type === 'augmentrart:three-position') send('position',{position:insertPosition()});
  });
}
