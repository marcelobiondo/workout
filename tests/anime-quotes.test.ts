import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ANIME_QUOTES,CARDIO_REBUKES,cardioRebukeForSession,quoteForSession} from '../src/anime-quotes.ts';
test('quotes are attributed, varied across sessions, and stable on the same session',()=>{
  assert.ok(ANIME_QUOTES.length>=10);
  assert.equal(new Set(ANIME_QUOTES.map(q=>q.id)).size,ANIME_QUOTES.length);
  for(const q of ANIME_QUOTES)assert.ok(q.text&&q.character&&q.anime);
  const ids=Array.from({length:100},(_,i)=>'training-'+i);
  assert.equal(new Set(ids.map(id=>quoteForSession(id).id)).size,ANIME_QUOTES.length);
  for(const id of ids)assert.deepEqual(quoteForSession(id),quoteForSession(id));
});

const strength={id:'strength',name:'Peito',exercises:[{id:'press',name:'Supino',weight:20,sets:3,reps:'10'}]};
const cardio={id:'cardio',name:'Cardio',exercises:[{id:'run',name:'Esteira',weight:null,sets:1,reps:'',durationMinutes:20},{id:'bike',name:'Bicicleta',weight:null,sets:1,reps:'',durationMinutes:10}]};
const session={id:'training-123',status:'completed' as const,groups:[strength,cardio],checked:['press']};

test('cardio rebuke appears when scheduled cardio is all or partly unmarked',()=>{
  const skipped=cardioRebukeForSession(session);
  assert.ok(skipped&&CARDIO_REBUKES.includes(skipped.text));
  assert.equal(skipped.pending,2);assert.equal(skipped.total,2);
  const partial=cardioRebukeForSession({...session,checked:['press','run','run']});
  assert.equal(partial?.pending,1);assert.equal(partial?.total,2);
  assert.equal(partial?.text,skipped.text);
  assert.deepEqual(cardioRebukeForSession(session),skipped);
});
test('no cardio rebuke if all scheduled cardio is checked, no cardio is scheduled, or session is not completed',()=>{
  assert.equal(cardioRebukeForSession({...session,checked:['run','bike']}),null);
  assert.equal(cardioRebukeForSession({...session,groups:[strength]}),null);
  assert.equal(cardioRebukeForSession({...session,groups:[{...cardio,exercises:[]}]}),null);
  assert.equal(cardioRebukeForSession({...session,status:'active'}),null);
  assert.equal(cardioRebukeForSession({...session,status:'cancelled'}),null);
});
test('cardio rebukes vary between sessions',()=>{
  assert.equal(new Set(Array.from({length:100},(_,i)=>cardioRebukeForSession({...session,id:'training-'+i})?.text)).size,CARDIO_REBUKES.length);
});
