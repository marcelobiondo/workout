import {test} from 'node:test';
import assert from 'node:assert/strict';
import {formatRest,remainingRest,type RestState} from '../src/rest.ts';
test('rest countdown uses absolute time, including a suspended browser tab',()=>{
  const state:RestState={exerciseId:'ex',setNumber:1,durationMs:60000,endsAt:61000,remainingMs:60000};
  assert.equal(remainingRest(state,1000),60000);
  assert.equal(remainingRest(state,31500),29500);
  assert.equal(remainingRest(state,120000),0);
  assert.equal(remainingRest({...state,endsAt:null,remainingMs:25000},120000),25000);
  assert.equal(formatRest(29500),'00:30');
  assert.equal(formatRest(60000),'01:00');
  assert.equal(formatRest(0),'00:00');
});
