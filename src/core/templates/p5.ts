import type { PieceTemplate } from './index.js';

export const p5Template: PieceTemplate = {
  id: 'p5', label: 'p5.js', library: 'p5', version: '1.11.11',
  htmlCode: '<div id="p5-holder"></div><script src="https://cdn.jsdelivr.net/npm/p5@1.11.11/lib/p5.min.js"></script>',
  cssCode: 'html,body{overflow:hidden;background:#101827}canvas{display:block}',
  generatedCode: `new p5(p=>{let x=40,y=60,vx=2.4,vy=1.8;p.setup=()=>{p.createCanvas(p.windowWidth,p.windowHeight);p.noStroke()};p.draw=()=>{p.background('#101827');x+=vx;y+=vy;if(x<18||x>p.width-18)vx*=-1;if(y<18||y>p.height-18)vy*=-1;p.fill('#55d6be');p.circle(x,y,36);p.fill('#ffd166');p.circle(p.width-x,p.height-y,22)};p.windowResized=()=>p.resizeCanvas(p.windowWidth,p.windowHeight)},document.getElementById('p5-holder'))`,
};
