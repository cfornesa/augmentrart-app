import type { PieceTemplate } from './index.js';

export const c2Template: PieceTemplate = {
  id: 'c2', label: 'c2.js', library: 'c2', version: '1.0.10',
  htmlCode: '<canvas id="c2"></canvas><script src="https://cdn.jsdelivr.net/npm/c2.js@1.0.10/dist/c2.js"></script>',
  cssCode: 'body{overflow:hidden;background:#101827}canvas{display:block;width:100vw;height:100vh}',
  generatedCode: `const renderer=new c2.Renderer(document.getElementById('c2'));renderer.size(innerWidth,innerHeight);renderer.background('#101827');const dots=[{x:80,y:80,vx:2,vy:1.5,r:28,color:'#55d6be'},{x:190,y:140,vx:-1.5,vy:2,r:18,color:'#ffd166'}];renderer.draw(()=>{renderer.clear();for(const d of dots){d.x+=d.vx;d.y+=d.vy;if(d.x<d.r||d.x>renderer.width-d.r)d.vx*=-1;if(d.y<d.r||d.y>renderer.height-d.r)d.vy*=-1;renderer.stroke(false);renderer.fill(d.color);renderer.circle(d.x,d.y,d.r)}});addEventListener('resize',()=>renderer.size(innerWidth,innerHeight))`,
};
