import type { PieceTemplate } from './index.js';

export const aframeTemplate: PieceTemplate = {
  id: 'aframe', label: 'A-Frame', library: 'aframe', version: '1.7.1',
  htmlCode: '<script src="https://cdn.jsdelivr.net/npm/aframe@1.7.1/dist/aframe-v1.7.1.min.js"></script><a-scene embedded style="width:100vw;height:100vh"><a-box position="0 1.2 -3" rotation="0 35 0" color="#4CC3D9" animation="property: rotation; to: 0 395 0; loop: true; dur: 5000"></a-box><a-sky color="#182238"></a-sky></a-scene>',
  cssCode: 'body{overflow:hidden;background:#182238}', generatedCode: '',
};
