import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handleApi,validateDraft,type Database,type Statement} from '../worker/api.ts';
import {dateKey,addDays,dayDiff,exerciseCount,type Draft} from '../src/model.ts';

function makeDb(){
  const sqlite=new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('../migrations/0001_initial.sql',import.meta.url),'utf8'));
  const db:Database={
    prepare(sql:string):Statement {
      let values:unknown[]=[];
      return {bind(...params:unknown[]){values=params;return this;},async first<T>(){return (sqlite.prepare(sql).get(...values as never[])??null) as T|null;},async all<T>(){return {results:sqlite.prepare(sql).all(...values as never[]) as T[]};},async run(){return {meta:{changes:Number(sqlite.prepare(sql).run(...values as never[]).changes)}};}};
    },
    async batch(stmts){return Promise.all(stmts.map(s=>s.run()));}
  };
  return {db,sqlite};
}
function fixture():Draft{
  return {name:'Treino A',color:'#4589ff',groups:[{id:crypto.randomUUID(),name:'Peito',exercises:[{id:crypto.randomUUID(),name:'Supino',weight:40,sets:3,reps:'12'}]},{id:crypto.randomUUID(),name:'Tríceps',exercises:[{id:crypto.randomUUID(),name:'Tríceps corda',weight:null,sets:3,reps:'8–12'}]}]};
}
const base='https://workout.test';
async function call(db:Database,path:string,method='GET',body?:unknown,origin=base) {
  const response=await handleApi(new Request(base+path,{method,headers:{origin,'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}),{DB:db});
  return {status:response.status,data:await response.json(),cache:response.headers.get('cache-control')};
}

test('Brazilian day and seven-day calendar',()=>{
  assert.equal(dateKey(new Date('2026-12-20T02:55:00Z')),'2026-12-19');
  assert.equal(addDays('2026-12-20',-6),'2026-12-14');
  assert.equal(addDays('2027-01-01',-1),'2026-12-31');
  assert.equal(dayDiff('2026-12-20','2026-12-14'),6);
});
test('template validator accepts multiple groups and rejects malformed values',()=>{
  const f=fixture(); assert.equal(exerciseCount(validateDraft(f).groups),2);
  assert.throws(()=>validateDraft({...f,name:' '}));
  assert.throws(()=>validateDraft({...f,groups:[]}));
  assert.throws(()=>validateDraft({...f,groups:[...f.groups,f.groups[0]]}));
  assert.throws(()=>validateDraft({...f,groups:[{...f.groups[0],exercises:[{...f.groups[0].exercises[0],weight:-1}]}]}));
});
test('end-to-end workflow: template -> start -> check -> finish -> edit and archive without rewriting history',async()=>{
  const {db,sqlite}=makeDb(),f=fixture();
  const created=await call(db,'/api/templates','POST',f);assert.equal(created.status,201);
  const id=created.data.id;
  const started=await call(db,'/api/sessions','POST',{templateId:id});assert.equal(started.status,201);
  const activeId=started.data.id,ex=f.groups[0].exercises[0].id;
  assert.equal(started.data.status,'active');
  assert.equal((await call(db,'/api/sessions','POST',{templateId:id})).status,409);
  assert.equal((await call(db,'/api/sessions/'+activeId+'/check','POST',{exerciseId:crypto.randomUUID(),checked:true})).status,400);
  const checked=await call(db,'/api/sessions/'+activeId+'/check','POST',{exerciseId:ex,checked:true});
  assert.deepEqual(checked.data.checked,[ex]);assert.equal(checked.cache,'no-store');
  assert.deepEqual((await call(db,'/api/sessions/'+activeId+'/check','POST',{exerciseId:ex,checked:false})).data.checked,[]);
  await call(db,'/api/sessions/'+activeId+'/check','POST',{exerciseId:ex,checked:true});
  const complete=await call(db,'/api/sessions/'+activeId+'/finish','POST',{});
  assert.equal(complete.data.status,'completed');assert.equal(complete.data.checked.length,1);assert.ok(complete.data.finishedAt);
  assert.equal((await call(db,'/api/sessions/'+activeId+'/check','POST',{exerciseId:ex,checked:false})).status,409);
  f.groups[0].exercises[0].weight=45;
  assert.equal((await call(db,'/api/templates/'+id,'PUT',f)).status,200);
  let snapshot=await call(db,'/api/bootstrap');
  assert.equal(snapshot.data.templates[0].groups[0].exercises[0].weight,45);
  assert.equal(snapshot.data.sessions[0].groups[0].exercises[0].weight,40);
  assert.equal(snapshot.data.active,null);
  assert.equal((await call(db,'/api/templates/'+id,'DELETE')).status,200);
  snapshot=await call(db,'/api/bootstrap');
  assert.equal(snapshot.data.templates.length,0);assert.equal(snapshot.data.sessions.length,1);
  assert.equal((await call(db,'/api/sessions','POST',{templateId:id})).status,404);
  sqlite.close();
});
test('cancel excludes session from visible history and frees active slot',async()=>{
  const {db,sqlite}=makeDb(),f=fixture();
  const id=(await call(db,'/api/templates','POST',f)).data.id;
  const first=(await call(db,'/api/sessions','POST',{templateId:id})).data.id;
  assert.equal((await call(db,'/api/sessions/'+first+'/cancel','POST',{})).data.status,'cancelled');
  assert.equal((await call(db,'/api/bootstrap')).data.sessions.length,0);
  assert.equal((await call(db,'/api/sessions','POST',{templateId:id})).status,201);sqlite.close();
});
test('cross-origin mutations rejected, invalid image rejected',async()=>{
  const {db,sqlite}=makeDb();
  assert.equal((await call(db,'/api/templates','POST',fixture(),'https://example.com')).status,403);
  assert.equal((await call(db,'/api/photos','POST',{mime:'image/svg+xml',data:'YWJj'})).status,400);
  assert.equal((await call(db,'/api/photos','POST',{mime:'image/jpeg',data:'YWJj'})).status,400);
  sqlite.close();
});

import {authorize} from '../worker/auth.ts';
test('authentication guard fails closed for missing configuration, missing token, invalid signature or wrong account',async()=>{
  const {db,sqlite}=makeDb();
  const env={DB:db,ACCESS_TEAM_DOMAIN:'https://test.cloudflareaccess.com',ACCESS_AUD:'audience',OWNER_EMAIL:'owner@example.com'};
  const noToken=new Request(base+'/api/bootstrap'),req=new Request(base+'/api/bootstrap',{headers:{'Cf-Access-Jwt-Assertion':'test-token'}});
  const verify=async()=>({email:'owner@example.com'});
  assert.equal((await authorize(req,{DB:db},verify))?.status,503);
  assert.equal((await authorize(noToken,env,verify))?.status,401);
  assert.equal((await authorize(req,env,async()=>{throw new Error('bad signature')}))?.status,401);
  assert.equal((await authorize(req,env,async()=>({email:'other@example.com'})))?.status,403);
  assert.equal(await authorize(req,env,verify),null);
  sqlite.close();
});
