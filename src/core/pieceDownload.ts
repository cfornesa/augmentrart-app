import type { PublicSurface } from './pieceSurface.js';
import type { AdditionRecord } from './pieceAdditions.js';
import { FILE_ADDRESS } from './fileAccess.js';
import { instrumentBinding, portableInstrumentScript, type PortableInstrumentAssets } from './instrumentSignals.js';

// Plain function that puts a piece's media inside its code, for the downloaded copy only.
type PieceCode = { htmlCode: string; cssCode: string; generatedCode: string };
export type InlineFile = { contentType: string; base64: string };

const MODEL_SCRIPT_TAG = /<script\b[^>]*?\ssrc\s*=\s*(["'])\/vendor\/model-viewer\.min\.js\1[^>]*>\s*<\/script>/gi;

const MEDIA_SCRIPT_TAG = /<script\b[^>]*?\ssrc\s*=\s*(["'])\/vendor\/media-helper\.js\1[^>]*>\s*<\/script>/gi;
export function usesMediaScript(code: PieceCode): boolean {
  return code.htmlCode.search(MEDIA_SCRIPT_TAG) !== -1;
}

export function referencedFileIds(code: PieceCode): Set<string> {
  const all = [code.htmlCode, code.cssCode, code.generatedCode].join('\n');
  return new Set(Array.from(all.matchAll(FILE_ADDRESS), (match) => match[1]!));
}

export function usesModelScript(code: PieceCode): boolean {
  return code.htmlCode.search(MODEL_SCRIPT_TAG) !== -1;
}

// `files` must hold only the owner's own live files; any other address stays as written.
export function inlinePieceMedia<T extends PieceCode>(code: T, files: ReadonlyMap<string, InlineFile>, modelScript?: string, sharedModel = false, mediaScript?: string): T {
  const fill = (text: string) => text.replace(FILE_ADDRESS, (address, id: string) => {
    const file = files.get(id);
    if (!file) return address;
    const identity = file.contentType === 'model/gltf-binary' || file.contentType === 'model/gltf+json' ? '#augmentrart-file=' + id : '';
    return `data:${file.contentType};base64,${file.base64}${identity}`;
  });
  let htmlCode = fill(code.htmlCode);
  if (modelScript !== undefined) {
    const inline = sharedModel ? '<script src="../assets/model-viewer.js"></script>' : `<script>${modelScript.replace(/<\/script/gi, '<\\/script')}</script>`;
    htmlCode = htmlCode.replace(MODEL_SCRIPT_TAG, () => inline);
  }
  if (mediaScript !== undefined) {
    const inline = sharedModel ? '<script src="../assets/media-helper.js"></script>' : `<script>${mediaScript.replace(/<\/script/gi, '<\\/script')}</script>`;
    htmlCode = htmlCode.replace(MEDIA_SCRIPT_TAG, () => inline);
  }
  return { ...code, htmlCode, cssCode: fill(code.cssCode), generatedCode: fill(code.generatedCode) };
}

// The same list drives the site bar and the portable page.
export type PieceControl = 'back' | 'open' | 'vr' | 'reset' | 'download' | 'fullscreen' | 'love' | 'capture';
export type PieceView = 'regular' | 'standalone' | 'gallery' | 'world';
export function pieceControls(view: PieceView): PieceControl[] {
  return [
    ...(view === 'regular' ? ['open', 'vr'] as const : view === 'standalone' ? ['back'] as const : ['back', 'reset'] as const),
    'download', 'fullscreen', 'love', 'capture',
  ];
}

export function downloadControls(view: PieceView): PieceControl[] {
  return pieceControls(view).filter(control => !['open', 'vr', 'download', 'love'].includes(control));
}

import type { DownloadFeature } from './downloadBundle.js';
import { buildPieceDocument, escapeHtml } from './pieceDocument.js';

export function externalReferences(code: PieceCode): string[] {
  const text = [code.htmlCode, code.cssCode, code.generatedCode].join('\n');
  const matches = text.matchAll(/(?:\b(?:src|href)\s*=\s*["']|\b(?:from\s*|import\s*\(\s*)["']|url\(\s*["']?|(?:fetch|importScripts)\(\s*["'])(https?:\/\/[^\s"'<>\u0029]+)/gi);
  return [...new Set(Array.from(matches, match => match[1]!))];
}

export function downloadContents(code: PieceCode, instruments = false, features?: readonly DownloadFeature[]): string {
  const addresses = externalReferences(code);
  const model = usesModelScript(code);
  return 'This file contains the piece’s HTML, styles and JavaScript' +
    (model ? ', the model viewer' : '') + (instruments ? (features ? ', the selected interactive engine' : ', the instrument and camera engine') : '') +
    ' and any included media. ' +
    (features ? ['instruments', 'camera', 'hand movements'].map((feature) =>
      `${feature[0]!.toUpperCase() + feature.slice(1)}: ${features.includes(feature as DownloadFeature) ? 'included when declared by the piece' : 'excluded'}.`).join(' ') : '') + 'Sound effects travel with instruments when included. Microphone access is excluded. ' +
    (addresses.length ? 'These addresses remain on the internet: ' + addresses.join(', ') + '. ' : 'No external library addresses were found in the piece code. ') +
    'There is no Love or immersive room inside this file. Visit the piece page on AugmentrART for them, and for Download and Open on its own.';
}

export function buildPieceDownload(input: { title: string; version: PieceCode; view: PieceView; pieceUrl: string; contentsCode?: PieceCode; instrumentAssets?: PortableInstrumentAssets; binding?: import('./instrumentSignals.js').InstrumentBinding | null; shared?: boolean; singleZip?: boolean; portableFiles?: string[]; additions?: AdditionRecord | null; surface?: PublicSurface | null; additionsAccess?: Record<string,string>; features?: readonly DownloadFeature[] }): string {
  const { title, version, view, pieceUrl } = input;
  const binding = input.binding === undefined ? instrumentBinding(version.htmlCode, view === 'gallery' || view === 'world') : input.binding;
  const engine = binding && input.instrumentAssets ? portableInstrumentScript(binding, input.instrumentAssets, input.shared)
    .replace(input.singleZip ? '../assets/instruments.js' : '___unused___', 'assets/instruments.js') : '';
  const controls = downloadControls(view);
  const frame = buildPieceDocument({ title, version, additions: input.additions, surface: input.surface, additionsAccess: input.additionsAccess, thumbnailCapture: true, worldSteering: view === 'world' });
  const buttons = controls.map(control => {
    if (control === 'back') return `<a href="${escapeHtml(pieceUrl)}">Back to piece</a>`;
    if (control === 'reset') return '<button id="reset">Reset view</button>';
    if (control === 'fullscreen') return '<button id="fullscreen">Fullscreen</button>';
    if (control === 'capture') return '<button id="capture">Take screenshot</button>';
    return '';
  }).join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>body{margin:0;background:#171722;color:#fff;font:16px system-ui}main{display:flex;flex-direction:column;min-height:80vh}.piece-frame-wrap{position:relative;flex:1;min-height:65vh}iframe{position:absolute;inset:0;border:0;width:100%;height:100%;background:white}nav{display:flex;gap:.6rem;flex-wrap:wrap;padding:.75rem}button,nav a{font:inherit;color:inherit;background:transparent;border:1px solid #aaa;border-radius:.4rem;padding:.5rem;cursor:pointer}aside{padding:1rem;overflow-wrap:anywhere}a{color:inherit}.full{position:fixed;inset:0;z-index:10;background:#171722}</style>
</head><body><main id="viewer"><div class="piece-frame-wrap"><iframe id="piece" title="${escapeHtml(title)}" sandbox="allow-scripts" ${input.singleZip ? 'data-document' : 'srcdoc'}="${escapeHtml(frame)}"></iframe></div><nav>${buttons}</nav><span id="notice" role="status"></span></main>
<aside><h1>${escapeHtml(title)}</h1><p>${escapeHtml(downloadContents(input.contentsCode ?? version, Boolean(engine), input.features))}</p><a href="${escapeHtml(pieceUrl)}">Visit the piece page on AugmentrART</a></aside>
${input.singleZip ? '<script src="assets/portable-data.js"></script>' : ''}
<script>
${input.singleZip ? `(async function(){
var frame=document.getElementById('piece'), source=frame.getAttribute('data-document');
var paths=${JSON.stringify(input.portableFiles ?? []).replace(/</g, '\\u003c')};
function dataUrl(blob){return new Promise(function(resolve,reject){
 var reader=new FileReader();reader.onload=function(){resolve(reader.result)};reader.onerror=reject;reader.readAsDataURL(blob);
})}
for(var path of paths){
 var type=path.endsWith('.js')?'text/javascript':path.endsWith('.png')?'image/png':path.endsWith('.jpg')?'image/jpeg':path.endsWith('.gif')?'image/gif':path.endsWith('.webp')?'image/webp':path.endsWith('.glb')?'model/gltf-binary':path.endsWith('.gltf')?'model/gltf+json':path.endsWith('.mp3')?'audio/mpeg':path.endsWith('.wav')?'audio/wav':path.endsWith('.ogg')?'audio/ogg':'application/octet-stream';
 var url;
 try {
  if(location.protocol==='file:')throw Error('Local file');
  var response=await fetch(path);if(!response.ok)throw Error('Unavailable');
  url=await dataUrl(new Blob([await response.arrayBuffer()],{type:type}));
 } catch(e){url='data:'+type+';base64,'+AugmentrFileData[path]}
 var modelId=path.startsWith('assets/media/')?path.match(/([a-f0-9]{32})[.](?:glb|gltf)$/):null;
 source=source.split(path).join(url+(modelId?'#augmentrart-file='+modelId[1]:''));
}
frame.srcdoc=source;
})();` : ''}
(function(){
var viewer=document.getElementById('viewer'), frame=document.getElementById('piece'), full=document.getElementById('fullscreen'), notice=document.getElementById('notice'), pending=null;
function setFull(on){viewer.classList.toggle('full',on);full.textContent=on?'Exit fullscreen':'Fullscreen'}
full.onclick=function(){
 if(viewer.classList.contains('full')){if(document.fullscreenElement && document.exitFullscreen)document.exitFullscreen().catch(function(){});setFull(false)}
 else{setFull(true);if(viewer.requestFullscreen)viewer.requestFullscreen().catch(function(){})}
};
document.addEventListener('fullscreenchange',function(){if(!document.fullscreenElement)setFull(false)});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!document.fullscreenElement)setFull(false)});
var reset=document.getElementById('reset');
if(reset)reset.onclick=function(){if(${view === 'world'})frame.contentWindow.postMessage({type:'augmentrart:reset-view'},'*');else frame.srcdoc=frame.srcdoc};
document.getElementById('capture').onclick=function(){
 pending=String(Date.now());notice.textContent='Taking picture…';
 frame.contentWindow.postMessage({type:'augmentrart:capture',request:pending},'*');
 setTimeout(function(){if(pending){pending=null;notice.textContent='No picture could be taken.'}},12000);
};
async function captureImageData(url){
 try{
  var address=new URL(url,location.href);
  if(!['http:','https:'].includes(address.protocol)||address.username||address.password)return null;
  var response=await fetch(address.href,{credentials:'omit'});
  if(!response.ok)return null;
  var blob=await response.blob();
  if(!blob.type.startsWith('image/')||blob.size>10000000)return null;
  return await new Promise(function(resolve,reject){
   var reader=new FileReader();reader.onload=function(){resolve(String(reader.result))};reader.onerror=reject;reader.readAsDataURL(blob);
  });
 }catch(e){return null}
}
window.addEventListener('message',async function(e){
 if(e.source!==frame.contentWindow||!pending)return;
 if(e.data?.type==='augmentrart:thumbnail-image'){
  var request=pending,id=e.data.id,url=e.data.url;
  if(!Number.isSafeInteger(id)||typeof url!=='string')return;
  var data=await captureImageData(url);
  if(pending===request&&e.source===frame.contentWindow)
   frame.contentWindow.postMessage({type:'augmentrart:thumbnail-image-result',id:id,data:data},'*');
  return;
 }
 if(e.data?.type!=='augmentrart:thumbnail'||e.data.request!==pending)return;
 pending=null;var image=e.data.image;
 if(typeof image!=='string'||!image.startsWith('data:image/png;base64,')||image.length>2800000){notice.textContent='No picture could be taken.';return}
 var a=document.createElement('a');a.href=image;a.download='piece.png';a.click();notice.textContent='';
});
})();
</script>${engine}</body></html>`;
}
