import { createRoot } from 'react-dom/client';
import PieceViewer from '../src/web/features/viewer/PieceViewer.js';
import { sharedTracking } from '../src/web/sharedTracking.js';
import type { ViewerProps } from '../src/web/screens/PiecePage.js';

document.body.style.height = '100vh';
document.getElementById('root')!.style.height = '100%';
history.replaceState(null, '', '?form=immersive');
sharedTracking.subscribe = async () => () => {};
const code = `<a-scene></a-scene><script>
const obj={position:{x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}},rotation:{x:0,y:0,z:0}};
const controls={yawObject:{rotation:{y:0}},pitchObject:{rotation:{x:0,z:0}}};
document.querySelector('a-scene').camera={el:{hasAttribute:()=>false,object3D:obj,components:{'look-controls':controls}}};
window.controls=controls; window.position=obj.position;
</script>`;
const piece = { slug: 'sample', title: 'Sample', description: '', artist: { slug: 'artist', name: 'Artist' },
  version: { versionNumber: 1, htmlCode: code, cssCode: '', generatedCode: '' } };
const Controls: ViewerProps['Controls'] = props => (props as unknown as { instrumentControls: React.ReactNode }).instrumentControls;
createRoot(document.getElementById('root')!).render(<PieceViewer piece={piece} Controls={Controls} standalone />);
