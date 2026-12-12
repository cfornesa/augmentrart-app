import type { PieceTemplate } from './index.js';

export const svgTemplate: PieceTemplate = {
  id: 'svg', label: 'SVG', library: 'svg', version: '1.1',
  htmlCode: '<svg viewBox="0 0 240 180" role="img" aria-label="Animated flower" style="width:100%;height:100vh;background:#101827"><g id="flower" transform="translate(120 90)"><circle r="27" fill="#ffd166"/><g fill="#ef476f"><ellipse cy="-44" rx="18" ry="32"/><ellipse cy="44" rx="18" ry="32"/><ellipse cx="-44" rx="32" ry="18"/><ellipse cx="44" rx="32" ry="18"/></g><circle r="13" fill="#ffd166"/></g></svg>',
  cssCode: 'body{margin:0}',
  generatedCode: `const petals=document.querySelectorAll('#flower ellipse');let hue=0;setInterval(()=>{hue=(hue+28)%360;petals.forEach(p=>p.setAttribute('fill','hsl('+hue+' 82% 62%)'))},500)`,
};
