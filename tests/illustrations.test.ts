import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CATALOG} from '../src/model.ts';
import {exerciseIllustration,ILLUSTRATION_ATLASES} from '../src/exercise-illustrations.ts';

test('every built-in exercise has a unique illustration cell',()=>{
  const names=Object.values(CATALOG).flat();
  assert.equal(names.length,62);
  assert.deepEqual(new Set(ILLUSTRATION_ATLASES.flat()),new Set(names));
  const cells=names.map(name=>{
    const asset=exerciseIllustration(name);
    assert.ok(asset,name);
    assert.ok(asset.column>=0&&asset.column<asset.columns);
    assert.ok(asset.row>=0&&asset.row<asset.rows);
    return [asset.src,asset.column,asset.row].join(':');
  });
  assert.equal(new Set(cells).size,names.length);
  assert.deepEqual(exerciseIllustration('  SUPINO INCLINADO '),exerciseIllustration('Supino inclinado'));
  assert.deepEqual(exerciseIllustration('elevação pelvica'),exerciseIllustration('Elevação pélvica'));
  assert.deepEqual(exerciseIllustration('hip thrust'),exerciseIllustration('Elevação pélvica'));
  assert.equal(exerciseIllustration('Exercício personalizado sem referência'),undefined);
});
test('every illustration atlas is bundled as a nonempty JPEG asset',()=>{
  for(const [index,names] of ILLUSTRATION_ATLASES.entries()){
    assert.ok(names.length);
    const data=readFileSync(new URL('../public/exercises/atlas-'+String(index+1).padStart(2,'0')+'.jpg',import.meta.url));
    assert.ok(data.length>5000&&data[0]===0xff&&data[1]===0xd8);
  }
});
