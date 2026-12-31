import test from 'node:test';
import assert from 'node:assert/strict';
import { addThreeFolder, changeThree, copyThree, deleteThree, editThreeFolder, folderOpacity, historyThree, insert, pasteThree, placeThree, removeThreeFolder, selectThree, threeSession, transformThree } from '../src/core/threeSession.js';
import { validAdditions } from '../src/core/pieceAdditions.js';

test('each primitive supports transforms and equal dimensions where required', () => {
  for (const kind of ['sphere','cube','box'] as const) {
    let s=insert(threeSession(),kind,[0,0,2]);
    assert.ok(validAdditions(s.record)); assert.equal(s.past.length,1);
    s=transformThree(s,'size',1,2);
    assert.deepEqual(s.record.objects[0]!.size,kind==='box'?[1.5,2,.75]:[2,2,2]);
    s=transformThree(s,'rotation',2,45);
    s=transformThree(s,'position',0,3,true);
    s=changeThree(s,o=>({...o,colour:'#ff0000',opacity:40,name:'Named',hidden:true}));
    assert.ok(validAdditions(s.record));
    const old=s.record; s=historyThree(s); s=historyThree(s,true); assert.deepEqual(s.record,old);
  }
});
test('selection toggles, copy paste delete and history remain consistent',()=>{
  let s=insert(threeSession(),'sphere',[0,0,0]); const a=s.selected[0]!;
  s=insert(s,'cube',[1,0,0]); const b=s.selected[0]!;
  s=selectThree(s,[a,b],true); assert.deepEqual(s.selected,[a]);
  s=selectThree(s,[b],true); s=pasteThree(copyThree(s));
  assert.equal(s.record.objects.length,4); assert.equal(s.selected.length,2);
  s=deleteThree(s); assert.equal(s.record.objects.length,2);
  s=historyThree(s); assert.equal(s.record.objects.length,4); assert.ok(validAdditions(s.record));
});
test('folder opacity multiplies and folder removal preserves members and order',()=>{
  let s=insert(threeSession(),'box',[0,0,0]); const id=s.selected[0]!;
  s=changeThree(s,o=>({...o,opacity:50})); s=addThreeFolder(s);
  const folder=s.record.folders[0]!.id;
  s=editThreeFolder(s,folder,{opacity:40}); s=placeThree(s,id,folder);
  assert.equal(folderOpacity(s.record,s.record.objects[0]!),20); assert.ok(validAdditions(s.record));
  s=removeThreeFolder(s,folder); assert.deepEqual(s.record.rootOrder,[id]); assert.ok(validAdditions(s.record));
});
