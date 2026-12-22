import {test} from 'node:test';
import assert from 'node:assert/strict';
import {coverFramingStyle,coverOverflow,DEFAULT_COVER_FRAMING,dragCover,isCoverFraming} from '../src/cover-framing.ts';
test('cover focal point is normalized and zoom is constrained',()=>{
  assert.ok(isCoverFraming(DEFAULT_COVER_FRAMING));
  for(const value of [null,{}, {x:Infinity,y:42,zoom:1},{x:101,y:0,zoom:2},{x:50,y:42,zoom:0},{x:50,y:42,zoom:4}])assert.equal(isCoverFraming(value),false);
  assert.deepEqual(coverFramingStyle({x:10,y:85,zoom:2}),{objectPosition:'10% 85%',transformOrigin:'10% 85%',transform:'scale(2)'});
});
test('dragging respects scaled cover overflow, clamps edges and cannot reveal blank space',()=>{
  const overflow=coverOverflow(300,300,600,300,1);
  assert.deepEqual(overflow,{x:300,y:0});
  assert.deepEqual(dragCover(DEFAULT_COVER_FRAMING,30,60,overflow),{x:40,y:42,zoom:1});
  assert.deepEqual(dragCover(DEFAULT_COVER_FRAMING,800,-900,overflow),{x:0,y:42,zoom:1});
  const zoomed=coverOverflow(300,300,600,300,2);
  assert.deepEqual(zoomed,{x:900,y:300});
  assert.deepEqual(dragCover({...DEFAULT_COVER_FRAMING,zoom:2},-900,900,zoomed),{x:100,y:0,zoom:2});
});
