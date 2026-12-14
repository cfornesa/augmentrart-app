import test from 'node:test';
import assert from 'node:assert/strict';
import { insertModel, insertPicture } from '../src/core/pieceInsert.js';

const id = '0123456789abcdef0123456789abcdef';
const style = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);max-width:60%;max-height:60%;z-index:10';

test('a picture is one img with its file address, its name and a centring style', () => {
  const result = insertPicture({ htmlCode: '', cssCode: '', generatedCode: '' }, { id, name: 'sky.png' });
  assert.equal(result.htmlCode, `<img src="/files/${id}" alt="sky.png" style="${style}">`);
});

test('a hostile file name is escaped', () => {
  const name = `"><script>alert('x')</script>&.png`;
  const { htmlCode } = insertPicture({ htmlCode: '', cssCode: '', generatedCode: '' }, { id, name });
  assert.ok(htmlCode.includes('alt="&quot;&gt;&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;&amp;.png"'));
  assert.equal(htmlCode.match(/</g)?.length, 1);
});

test('only htmlCode changes: the picture is appended and the given state is left alone', () => {
  const state = { htmlCode: '<main>Hello</main>', cssCode: 'main { color: red; }', generatedCode: 'const a = 1;' };
  const before = { ...state };
  const result = insertPicture(state, { id, name: '$& $1.png' });
  assert.deepEqual(state, before);
  assert.deepEqual(result, { ...before, htmlCode: `<main>Hello</main>\n<img src="/files/${id}" alt="$&amp; $1.png" style="${style}">` });
});

const script = '<script src="/vendor/model-viewer.min.js"></script>';
const modelStyle = 'position:fixed;top:0;left:0;width:100%;height:100%;z-index:9';

test('a model is the script and one element with its file address and escaped name', () => {
  const result = insertModel({ htmlCode: '<main>Hello</main>', cssCode: 'a', generatedCode: 'b' }, { id, name: '"cube".glb' });
  assert.deepEqual(result, {
    htmlCode: `<main>Hello</main>\n${script}\n<model-viewer src="/files/${id}" alt="&quot;cube&quot;.glb" camera-controls auto-rotate style="${modelStyle}"></model-viewer>`,
    cssCode: 'a',
    generatedCode: 'b',
  });
});

test('the model script is added once for two models in one piece', () => {
  const first = insertModel({ htmlCode: '', cssCode: '', generatedCode: '' }, { id, name: 'one.glb' });
  const second = insertModel(first, { id: 'f'.repeat(32), name: 'two.gltf' });
  assert.equal(second.htmlCode.split(script).length, 2);
  assert.equal(second.htmlCode.match(/<model-viewer /g)?.length, 2);
});
