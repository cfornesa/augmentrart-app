import { createHandGrammar, createHandActivity, LOOK_YAW, LOOK_PITCH, HAND_GAP_MS, filterHandSample, WRIST_ALPHA, WRIST_DEAD_ZONE, PINCH_ENTER, PINCH_EXIT, PINCH_DWELL_MS } from './handGrammar.js';
import type { PieceVersion } from './piece.js';
import type { PublicSurface } from './pieceSurface.js';
import type { AdditionRecord } from './pieceAdditions.js';
import { CLICK_HELPER_SCRIPT } from './clickHelper.js';
import { THUMBNAIL_CAPTURE_SCRIPT } from './thumbnailCapture.js';

export interface PieceDocumentInput {
  title: string;
  additions?: AdditionRecord | null;
  surface?: PublicSurface | null;
  pageSurface?: boolean;
  additionsAccess?: Record<string,string>;
  thumbnailCapture?: boolean;
  worldSteering?: boolean;
  escapeToParent?: boolean;
  approachAnimation?: boolean;
  version: Pick<PieceVersion, 'htmlCode' | 'cssCode' | 'generatedCode'>;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function neutralizeClosingTag(code: string, tagName: 'script' | 'style'): string {
  return code.replace(new RegExp(`</${tagName}`, 'gi'), `<\\/${tagName}`);
}

const errorReporter = `
<script>
  window.addEventListener('error', function () {
    window.parent.postMessage({ type: 'augmentrart:piece-error' }, '*');
  });
  window.addEventListener('unhandledrejection', function () {
    window.parent.postMessage({ type: 'augmentrart:piece-error' }, '*');
  });
</script>`;

export function buildPieceDocument({ title, version, additions, additionsAccess, surface, pageSurface, thumbnailCapture, worldSteering, escapeToParent, approachAnimation }: PieceDocumentInput): string {
  const cssCode = neutralizeClosingTag(version.cssCode, 'style');
  const generatedCode = neutralizeClosingTag(version.generatedCode, 'script');

  return `<!doctype html>
<html lang="en">
<head>${additions ? `<script>window.augmentrartAssetAccess=${JSON.stringify(additionsAccess ?? {}).replaceAll('<', '\\u003c')};window.augmentrartAdditions=${JSON.stringify(additions).replaceAll('<', '\\u003c')};</script><script src="/vendor/additions-host.js"></script>` : ''}${approachAnimation ? `<script>${APPROACH_SCRIPT}</script>` : ''}${escapeToParent ? `<script>window.addEventListener('keydown',function(e){if(e.key==='Escape')parent.postMessage({type:'augmentrart:overlay-escape'},'*')});</script>` : ''}${worldSteering ? `
  <style>html,body{touch-action:none;overscroll-behavior:none;}</style>
  <script>${WORLD_STEERING_SCRIPT}</script>` : ''}${thumbnailCapture ? `
  <script>${THUMBNAIL_CAPTURE_SCRIPT}</script>` : ''}
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>html,body{margin:0;min-height:100%;}*{box-sizing:border-box;}${cssCode}</style>
</head>
<body>
${version.htmlCode}
${errorReporter}<script>${CLICK_HELPER_SCRIPT}</script>
<script>${generatedCode}</script>${surface ? '\n' + surfaceScript(surface, Boolean(pageSurface)) : ''}
</body>
</html>`;
}

// Pause animation callbacks and CSS animations while a live room slot is distant.
const APPROACH_SCRIPT = `(function(){
  var running=false, pending=new Map(), next=0;
  var raf=window.requestAnimationFrame.bind(window), cancel=window.cancelAnimationFrame.bind(window);
  function schedule(id){
    var entry=pending.get(id);
    if(!entry || !running || entry.native!==null) return;
    entry.native=raf(function(time){
      entry.native=null;
      if(!running) return;
      pending.delete(id); entry.callback(time);
    });
  }
  window.requestAnimationFrame=function(callback){
    var id=++next; pending.set(id,{callback:callback,native:null}); schedule(id); return id;
  };
  window.cancelAnimationFrame=function(id){
    var entry=pending.get(id); if(entry && entry.native!==null) cancel(entry.native); pending.delete(id);
  };
  var style=document.createElement('style');
  style.textContent='html.augmentrart-paused *,html.augmentrart-paused *::before,html.augmentrart-paused *::after{animation-play-state:paused!important}';
  document.documentElement.appendChild(style);
  document.documentElement.classList.add('augmentrart-paused');
  window.addEventListener('message',function(e){
    if(e.source!==parent || !e.data || e.data.type!=='augmentrart:approach') return;
    running=e.data.play===true;
    document.documentElement.classList.toggle('augmentrart-paused',!running);
    pending.forEach(function(entry,id){
      if(!running && entry.native!==null){cancel(entry.native);entry.native=null}
      if(running) schedule(id);
    });
    document.querySelectorAll('video,audio').forEach(function(media){
      if(!running && !media.paused){media.dataset.augmentrartPlaying='yes';media.pause()}
      else if(running && media.dataset.augmentrartPlaying==='yes'){delete media.dataset.augmentrartPlaying;media.play().catch(function(){})}
    });
    parent.postMessage({type:'augmentrart:approach-ack',play:running},'*');
  });
  parent.postMessage({type:'augmentrart:approach-ready'},'*');
})();`;

// Installed before piece scripts in the world form only.
const WORLD_STEERING_SCRIPT = `(function(){
  var yaw=0,pitch=0,forward=0,side=0,drag=null,initial=null,target=null;
  function __name(value){return value}
  const WRIST_ALPHA=${WRIST_ALPHA}, WRIST_DEAD_ZONE=${WRIST_DEAD_ZONE}, PINCH_ENTER=${PINCH_ENTER}, PINCH_EXIT=${PINCH_EXIT}, PINCH_DWELL_MS=${PINCH_DWELL_MS};
  const filterHandSample=(${filterHandSample.toString()});
  var grammar=(${createHandGrammar.toString()})(filterHandSample, WRIST_DEAD_ZONE, PINCH_ENTER, PINCH_EXIT, PINCH_DWELL_MS, WRIST_ALPHA), hand={x:0,y:0,zoom:0,state:'idle'}, lookX=0,lookY=0, radius=null, lastHand=0;
  var activity=(${createHandActivity.toString()})(${HAND_GAP_MS}), shownGesture=null;
  var keys=new Set(), buttonKey=null, taps=new Set(), vertical=0;
  var ThreeCamera=null;
  function watchThree(lib){
    if(!lib || !lib.Camera || lib.__augmentrartSteering) return;
    try {
      var proto=lib.Camera.prototype;
      var update=proto.updateMatrixWorld;
      proto.updateMatrixWorld=function(){
        if(this.isPerspectiveCamera && !ThreeCamera) ThreeCamera=this;
        return update.apply(this,arguments);
      };
      lib.__augmentrartSteering=true;
    } catch(e){}
  }
  var existing=window.THREE;
  if(existing) watchThree(existing);
  else {
    try {
      var descriptor=Object.getOwnPropertyDescriptor(window,'THREE');
      Object.defineProperty(window,'THREE',{configurable:true,get:function(){return descriptor && descriptor.get ? descriptor.get.call(window) : existing},set:function(v){
        existing=v; if(descriptor && descriptor.set) descriptor.set.call(window,v); watchThree(v);
      }});
    } catch(e){}
  }
  function find(){
    if(target) return target;
    var model=document.querySelector('model-viewer');
    var scene=document.querySelector('a-scene');
    var cam=scene && scene.camera;
    if(model && typeof model.getCameraOrbit==='function'){
      var orbit=model.getCameraOrbit();
      initial={theta:orbit.theta,phi:orbit.phi,radius:orbit.radius};
      target={kind:'model',item:model};
    } else if(cam){
      var controls=cam.el && cam.el.components && cam.el.components['look-controls'];
      var obj=cam.el && cam.el.object3D;
      if(!obj) return;
      if(cam.el.hasAttribute('look-controls')) cam.el.setAttribute('look-controls','magicWindowTrackingEnabled',false);
      if(cam.el.hasAttribute('wasd-controls')) cam.el.setAttribute('wasd-controls','enabled',false);
      initial={x:obj.position.x,y:obj.position.y,z:obj.position.z,ry:obj.rotation.y,rx:obj.rotation.x,
        cy:controls && controls.yawObject ? controls.yawObject.rotation.y : 0,
        cx:controls && controls.pitchObject ? controls.pitchObject.rotation.x : 0};
      target={kind:'aframe',item:obj,controls:controls};
    } else if(ThreeCamera){
      var c=ThreeCamera;
      initial={x:c.position.x,y:c.position.y,z:c.position.z,rx:c.rotation.x,ry:c.rotation.y,rz:c.rotation.z};
      target={kind:'three',item:c};
    }
    if(target) parent.postMessage({type:'augmentrart:camera-ready'},'*');
    return target;
  }
  function reset(){
    yaw=pitch=forward=side=0; grammar=(${createHandGrammar.toString()})(filterHandSample, WRIST_DEAD_ZONE, PINCH_ENTER, PINCH_EXIT, PINCH_DWELL_MS, WRIST_ALPHA); hand={x:0,y:0,zoom:0,state:'idle'};lookX=lookY=0;radius=null; keys.clear(); buttonKey=null; taps.clear();
    if(!target || !initial) return;
    var o=target.item;
    if(target.kind==='model') o.cameraOrbit=initial.theta+'rad '+initial.phi+'rad '+initial.radius+'m';
    else {
      o.position.set(initial.x,initial.y,initial.z);
      if(target.kind==='aframe' && target.controls && target.controls.yawObject && target.controls.pitchObject){
        target.controls.yawObject.rotation.y=initial.cy;
        target.controls.pitchObject.rotation.x=initial.cx;
      } else { o.rotation.x=initial.rx; o.rotation.y=initial.ry; if(initial.rz!==undefined) o.rotation.z=initial.rz; }
    }
  }
  function move(dx,dy){
    if(!find()) return;
    yaw-=dx*.004; pitch=Math.max(-1.45,Math.min(1.45,pitch-dy*.004));
    var o=target.item;
    if(target.kind==='model'){
      o.cameraOrbit=(initial.theta+yaw)+'rad '+Math.max(.05,Math.min(Math.PI-.05,initial.phi-pitch))+'rad '+(radius===null?initial.radius:radius)+'m';
    } else if(target.kind==='aframe' && target.controls && target.controls.yawObject && target.controls.pitchObject){
      target.controls.yawObject.rotation.y=initial.cy+yaw;
      target.controls.pitchObject.rotation.x=initial.cx+pitch;
    } else {o.rotation.y=initial.ry+yaw;o.rotation.x=initial.rx+pitch;}
  }
  window.addEventListener('wheel',function(e){
    if(find() && target.kind==='three'){e.preventDefault();zoomView(Math.max(-.08,Math.min(.08,-e.deltaY*.001)))}
  },{passive:false});
  window.addEventListener('pointerdown',function(e){drag={id:e.pointerId,x:e.clientX,y:e.clientY}});
  window.addEventListener('pointermove',function(e){
    if(!drag || drag.id!==e.pointerId) return;
    move(e.clientX-drag.x,e.clientY-drag.y); drag.x=e.clientX;drag.y=e.clientY;
  });
  function end(){drag=null}
  window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
  window.addEventListener('keydown',function(e){
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
      keys.add(e.key.toLowerCase());e.preventDefault();
    }
  });
  window.addEventListener('keyup',function(e){keys.delete(e.key.toLowerCase())});
  window.addEventListener('blur',function(){keys.clear();buttonKey=null;taps.clear();end()});
  window.addEventListener('message',function(e){
    if(e.source!==parent || !e.data) return;
    if(e.data.type==='augmentrart:orientation' && Number.isFinite(e.data.yaw) && Number.isFinite(e.data.pitch)){
      move(e.data.yaw*Math.PI/180/.004,-e.data.pitch*Math.PI/180/.004);
    }
    if(e.data.type==='augmentrart:hand'){
      lastHand=performance.now();
      var w=e.data.wrist || e.data;
      hand=grammar({present:e.data.present===true,x:w.x,y:w.y,pinch:e.data.pinch===true,pinchRatio:e.data.pinchRatio,pointing:e.data.pointing,palmScale:e.data.palmScale || 0},performance.now());
      lookX+=hand.state==='look'?hand.x:0; lookY+=hand.state==='look'?hand.y:0;
      if(hand.gesture==='Zoom'){ zoomView(hand.zoom); hand.zoom=0; }
      activity.update(hand,e.data.present===true,performance.now());
    }
    if(e.data.type==='augmentrart:view-motion'){
      if(e.data.motion==='turn-left') move(-5/0.18,0);
      if(e.data.motion==='turn-right') move(5/0.18,0);
      if(e.data.motion==='float' && find() && target.kind!=='model'){
        target.item.position.y+=e.data.amount;
      }
    }
    if(e.data.type==='augmentrart:get-view' && find()){
      var o=target.item, pose={kind:target.kind,yaw:yaw,pitch:pitch,forward:forward,side:side,radius:radius};
      if(target.kind==='model'){
        var orbit=o.getCameraOrbit(); pose.theta=orbit.theta;pose.phi=orbit.phi;pose.distance=orbit.radius;
      } else {
        pose.x=o.position.x;pose.y=o.position.y;pose.z=o.position.z;
        pose.rx=o.rotation.x;pose.ry=o.rotation.y;pose.rz=o.rotation.z;
        if(target.controls && target.controls.yawObject && target.controls.pitchObject){
          pose.cy=target.controls.yawObject.rotation.y;pose.cx=target.controls.pitchObject.rotation.x;
        }
        var camera=target.kind==='three'?o:(document.querySelector('a-scene')||{}).camera;
        if(camera && Number.isFinite(camera.fov)) pose.fov=camera.fov;
      }
      parent.postMessage({type:'augmentrart:view',request:e.data.request,pose:pose},'*');
    }
    if(e.data.type==='augmentrart:set-view' && find()){
      var p=e.data.pose, o=target.item;
      var numbers=function(names){return names.every(function(k){return Number.isFinite(p[k])})};
      if(p && p.kind===target.kind && numbers(['yaw','pitch','forward','side'])){
        if(target.kind==='model' && numbers(['theta','phi','distance'])){
          o.cameraOrbit=p.theta+'rad '+p.phi+'rad '+p.distance+'m';
        } else if(target.kind!=='model' && numbers(['x','y','z','rx','ry','rz'])){
          o.position.set(p.x,p.y,p.z);o.rotation.set(p.rx,p.ry,p.rz);
          if(target.controls && target.controls.yawObject && target.controls.pitchObject && numbers(['cy','cx'])){
            target.controls.yawObject.rotation.y=p.cy;target.controls.pitchObject.rotation.x=p.cx;
          }
          var camera=target.kind==='three'?o:(document.querySelector('a-scene')||{}).camera;
          if(camera && Number.isFinite(p.fov)){camera.fov=p.fov;camera.updateProjectionMatrix()}
        } else return;
        yaw=p.yaw;pitch=p.pitch;forward=p.forward;side=p.side;radius=Number.isFinite(p.radius)?p.radius:null;
      }
    }
    if(e.data.type==='augmentrart:reset-view') reset();
    if(e.data.type==='augmentrart:steer'){
      var key=e.data.key;
      if(key===null) buttonKey=null;
      else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key)){
        buttonKey=key.toLowerCase(); taps.add(buttonKey);
      }
    }
  });
  function zoomView(amount){
    if(!amount || !find()) return;
    if(target.kind==='model'){ travel(0,0,amount,1); return; }
    var camera=target.kind==='three' ? target.item : (document.querySelector('a-scene') || {}).camera;
    if(camera && Number.isFinite(camera.fov)){
      camera.fov=Math.max(15,Math.min(110,camera.fov*(1-amount)));
      camera.updateProjectionMatrix();
    }
  }
  function travel(f,s,zoom,dt){
    dt=dt===undefined?1:dt;
    if(!find()) return;
    if(target.kind==='model'){
      move(s*3,-f*3);
      if(zoom){
        var m=target.item, orbit=m.getCameraOrbit();
        radius=Math.max(.05,Math.min(initial.radius*20,(radius===null?orbit.radius:radius)*(1-zoom)));
        m.cameraOrbit=orbit.theta+'rad '+orbit.phi+'rad '+radius+'m';
      }
    } else {
      var o=target.item, angle=target.kind==='aframe' && target.controls && target.controls.yawObject ? target.controls.yawObject.rotation.y : o.rotation.y;
      o.position.x+=(-Math.sin(angle)*f+Math.cos(angle)*s)*.045*dt;
      o.position.z+=(-Math.cos(angle)*f-Math.sin(angle)*s)*.045*dt;
    }
  }
  var lastTick=null;
  function tick(now){
    var dt=lastTick===null?0:Math.min(.1,Math.max(0,(now-lastTick)/1000)); lastTick=now;
    watchThree(window.THREE);
    if(!target) find();
    if((keys.size || buttonKey || taps.size) && find()){
      var held=function(key){return keys.has(key)||buttonKey===key||taps.has(key)};
      var f=(keys.has('w')||held('arrowup')?1:0)-(keys.has('s')||held('arrowdown')?1:0);
      var s=(keys.has('d')||held('arrowright')?1:0)-(keys.has('a')||held('arrowleft')?1:0);
      travel(f,s,0);
    }
    if(performance.now()-lastHand>250){hand={x:0,y:0,zoom:0,state:'idle'};lookX=lookY=0;grammar=(${createHandGrammar.toString()})(filterHandSample, WRIST_DEAD_ZONE, PINCH_ENTER, PINCH_EXIT, PINCH_DWELL_MS, WRIST_ALPHA); }
    var label=find()?activity.value(performance.now()):null;
    if(label!==shownGesture){shownGesture=label;parent.postMessage({type:'augmentrart:gesture',gesture:label},'*');}
    if(lookX || lookY){move(lookX*${LOOK_YAW * Math.PI / 180 / .004},lookY*${LOOK_PITCH * Math.PI / 180 / .004});lookX=lookY=0;}
    if(hand.state==='locked'){
      if(hand.gesture==='Zoom') travel(0,0,hand.zoom,dt*60);
      else if(hand.gesture==='Orbit') move(hand.x*180*dt,hand.y*180*dt);
      else travel(-hand.y,hand.x,0,dt*60);
    }
    taps.clear();
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();`;

function surfaceScript(surface: PublicSurface, page: boolean): string {
  const png = surface.png;
  const data = JSON.stringify('data:image/png;base64,' + png).replaceAll('<', '\\u003c');
  return `<script>
    window.augmentrartSurfaceImage=${data};
    window.augmentrartSurfaceWash=${JSON.stringify(surface.record.background).replaceAll('<', '\\u003c')};
    ${page ? '' : `(function(){
      var canvas=document.createElement('canvas'); canvas.width=1600; canvas.height=1200;
      canvas.dataset.augmentrartSurface='layer';
      Object.assign(canvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%',objectFit:'contain',pointerEvents:'none',zIndex:'2147483647'});
      document.body.appendChild(canvas);
      var ctx=canvas.getContext('2d'), wash=window.augmentrartSurfaceWash; ctx.globalAlpha=wash.opacity/100;ctx.fillStyle=wash.colour;ctx.fillRect(0,0,1600,1200);ctx.globalAlpha=1;
      var image=new Image(); image.onload=function(){ctx.drawImage(image,0,0,1600,1200)}; image.src=window.augmentrartSurfaceImage;
    })();`}
  </script>`;
}
