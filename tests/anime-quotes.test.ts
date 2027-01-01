import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ANIME_QUOTES,quoteForSession} from '../src/anime-quotes.ts';
test('quotes are attributed, varied across sessions, and stable on the same session',()=>{
  assert.ok(ANIME_QUOTES.length>=10);
  assert.equal(new Set(ANIME_QUOTES.map(q=>q.id)).size,ANIME_QUOTES.length);
  for(const q of ANIME_QUOTES)assert.ok(q.text&&q.character&&q.anime);
  const ids=Array.from({length:100},(_,i)=>'training-'+i);
  assert.equal(new Set(ids.map(id=>quoteForSession(id).id)).size,ANIME_QUOTES.length);
  for(const id of ids)assert.deepEqual(quoteForSession(id),quoteForSession(id));
});
