import type { PieceTemplate } from './index.js';

export const threejsTemplate: PieceTemplate = {
  id: 'threejs', label: 'Three.js', library: 'threejs', version: '0.160.1',
  htmlCode: '<div id="three-stage" style="width:100vw;height:100vh"></div><script src="https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.min.js"></script>',
  cssCode: 'body{overflow:hidden;background:#101827}',
  generatedCode: `const stage=document.getElementById('three-stage');const scene=new THREE.Scene();scene.background=new THREE.Color('#101827');const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,100);camera.position.z=4;const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);stage.appendChild(renderer.domElement);const cube=new THREE.Mesh(new THREE.BoxGeometry(1.5,1.5,1.5),new THREE.MeshNormalMaterial());scene.add(cube);function frame(){cube.rotation.x+=.009;cube.rotation.y+=.014;renderer.render(scene,camera);requestAnimationFrame(frame)}frame();addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)})`,
};
