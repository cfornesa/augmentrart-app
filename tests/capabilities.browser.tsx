import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { capabilities } from '../src/core/pieceCapabilities.js';
import { HandGuideDialog } from '../src/web/components/HandGuide.js';

const params = new URLSearchParams(location.search);
const code = params.get('kind') === 'aframe' ? '<a-scene></a-scene>' :
  params.get('kind') === 'three' ? 'THREE.Scene' : '<p>Art</p>';
const cap = capabilities({
  htmlCode: '<div id="augmentrart-settings" data-instrument="synth" data-sonic-mode="step" data-hand-motion="on" data-camera-overlay="on"></div>' + code,
  generatedCode: ''
}, 'interactive', params.get('surface') !== 'regular');
function Fixture() {
  const [guide, setGuide] = useState(false);
  return <><div>{Object.entries(cap.controls).filter(([, enabled]) => enabled).map(([name]) => <button key={name}>{name}</button>)}</div>
    <button onClick={() => setGuide(true)}>Guide</button>
    {guide && <HandGuideDialog close={() => setGuide(false)} steps={cap.guideSteps} />}</>;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
