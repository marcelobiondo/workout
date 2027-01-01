import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sessionSummary,durationLabel,sessionElapsedSeconds,elapsedClock} from '../src/session-summary.ts';
import type {Session} from '../src/model.ts';
const session:Session={id:'1',templateId:'template',name:'Treino A',color:'#4589ff',groups:[{id:'group',name:'Peito',exercises:[{id:'a',name:'Supino reto',weight:20,reps:'10',sets:3},{id:'b',name:'Peck deck',weight:25,reps:'12',sets:3}]}],day:'2026-12-22',startedAt:'2026-12-22T23:50:00Z',finishedAt:'2026-12-23T00:38:59Z',status:'completed',checked:['a']};
test('summary uses actual marked exercise count and elapsed time across midnight',()=>{
  assert.deepEqual(sessionSummary(session),{done:1,total:2,durationMinutes:48});
  assert.deepEqual(sessionSummary({...session,checked:['a','a','b','unknown']}),{done:2,total:2,durationMinutes:48});
});
test('duration supports short and long sessions and does not fabricate missing data',()=>{
  assert.equal(durationLabel(0),'<1 min');assert.equal(durationLabel(53),'53 min');assert.equal(durationLabel(60),'1 h');assert.equal(durationLabel(90),'1 h 30 min');assert.equal(durationLabel(null),'—');
  assert.equal(sessionSummary({...session,finishedAt:null}).durationMinutes,null);
  assert.equal(sessionSummary({...session,finishedAt:'2026-12-21T00:00:00Z'}).durationMinutes,null);
  assert.equal(sessionSummary({...session,finishedAt:'invalid'}).durationMinutes,null);
});



test('active clock derives from start time, resumes after suspension and stops at recorded finish',()=>{
  const active:Session={...session,status:'active',finishedAt:null};
  assert.equal(sessionElapsedSeconds(active,Date.parse(active.startedAt)),0);
  assert.equal(sessionElapsedSeconds(active,Date.parse('2026-12-23T01:02:03Z')),4323);
  assert.equal(elapsedClock(4323),'01:12:03');
  assert.equal(elapsedClock(0),'00:00:00');
  assert.equal(elapsedClock(59),'00:00:59');
  assert.equal(elapsedClock(360000),'100:00:00');
  assert.equal(sessionElapsedSeconds(session,Date.parse('2027-01-01T00:00:00Z')),2939);
  assert.equal(sessionElapsedSeconds({...session,finishedAt:null}),null);
  assert.equal(sessionElapsedSeconds({...active,startedAt:'invalid'},0),null);
  assert.equal(elapsedClock(null),'—');
});
