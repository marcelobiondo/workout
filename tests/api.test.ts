import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handleApi,validateDraft,type Database,type Statement} from '../worker/api.ts';
import {dateKey,addDays,dayDiff,exerciseCount,type Draft} from '../src/model.ts';

function makeDb(migrate=true){
  const sqlite=new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('../migrations/0001_initial.sql',import.meta.url),'utf8'));
  if(migrate)sqlite.exec(readFileSync(new URL('../migrations/0002_multiuser.sql',import.meta.url),'utf8'));
  sqlite.exec('PRAGMA foreign_keys=ON');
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
const owner={key:'legacy-owner',email:'owner@example.com',displayName:'Marcelo'};
const second={key:'email:second@example.com',email:'second@example.com',displayName:'Second'};
async function call(db:Database,path:string,method='GET',body?:unknown,origin=base,identity=owner) {
  const response=await handleApi(new Request(base+path,{method,headers:{origin,'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}),{DB:db},identity);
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
  const env={DB:db,ACCESS_TEAM_DOMAIN:'https://test.cloudflareaccess.com',ACCESS_AUD:'audience',OWNER_EMAIL:'owner@example.com',ADDITIONAL_EMAILS:'second@example.com'};
  const noToken=new Request(base+'/api/bootstrap'),req=new Request(base+'/api/bootstrap',{headers:{'Cf-Access-Jwt-Assertion':'test-token'}});
  const verify=async()=>({email:'owner@example.com'});
  assert.equal((await authorize(req,{DB:db},verify) as Response).status,503);
  assert.equal((await authorize(noToken,env,verify) as Response).status,401);
  assert.equal((await authorize(req,env,async()=>{throw new Error('bad signature')}) as Response).status,401);
  assert.equal((await authorize(req,env,async()=>({email:'other@example.com'})) as Response).status,403);
  assert.deepEqual(await authorize(req,env,verify),owner);
  assert.deepEqual(await authorize(req,env,async()=>({email:'SECOND@example.com'})),second);
  assert.equal((await authorize(req,{...env,ADDITIONAL_EMAILS:''},async()=>({email:'second@example.com'})) as Response).status,403);
  sqlite.close();
});

// Existing rows and checks survive the schema upgrade and remain private.
test('migration preserves previous owner data and isolates every account resource',async()=>{
  const {db,sqlite}=makeDb(false), f=fixture();
  const tpl=crypto.randomUUID(),session=crypto.randomUUID(),photo=crypto.randomUUID(),ex=f.groups[0].exercises[0].id;
  f.groups[0].exercises[0].photoId=photo;
  const now=new Date().toISOString();
  sqlite.prepare('INSERT INTO photos VALUES(?,?,?,?)').run(photo,'image/png','iVBORw0KGgo=',now);
  sqlite.prepare('INSERT INTO templates VALUES(?,?,?,?,?,?,NULL)').run(tpl,f.name,f.color,JSON.stringify(f.groups),now,now);
  sqlite.prepare('INSERT INTO sessions VALUES(?,?,?,?,?,?,?,?,?)').run(session,tpl,f.name,f.color,JSON.stringify(f.groups),dateKey(),now,null,'active');
  sqlite.prepare('INSERT INTO session_checks VALUES(?,?)').run(session,ex);
  sqlite.exec(readFileSync(new URL('../migrations/0002_multiuser.sql',import.meta.url),'utf8'));
  const asSecond=(path:string,method='GET',body?:unknown)=>call(db,path,method,body,base,second);
  const own=await call(db,'/api/bootstrap');
  assert.equal(own.data.user.email,owner.email);
  assert.equal(own.data.templates[0].id,tpl);
  assert.equal(own.data.active.id,session);
  assert.deepEqual(own.data.active.checked,[ex]);
  const empty=await asSecond('/api/bootstrap');
  assert.equal(empty.data.user.email,second.email);
  assert.deepEqual(empty.data.templates,[]);
  assert.deepEqual(empty.data.sessions,[]);
  assert.equal(empty.data.active,null);
  assert.equal((await asSecond('/api/templates/'+tpl,'PUT',fixture())).status,404);
  assert.equal((await asSecond('/api/templates/'+tpl,'DELETE')).status,404);
  assert.equal((await asSecond('/api/templates','POST',f)).status,400); // borrowed photo denied
  assert.equal((await asSecond('/api/sessions','POST',{templateId:tpl})).status,404);
  for(const action of ['check','finish','cancel'])assert.equal((await asSecond('/api/sessions/'+session+'/'+action,'POST',{exerciseId:ex,checked:false})).status,404);
  assert.equal((await asSecond('/api/photos/'+photo)).status,404);
  const validPhoto=await handleApi(new Request(base+'/api/photos/'+photo),{DB:db},owner);
  assert.equal(validPhoto.status,200);assert.equal(validPhoto.headers.get('cache-control'),'private, no-store');
  const secondPhoto=await asSecond('/api/photos','POST',{mime:'image/png',data:'iVBORw0KGgo='});
  assert.equal(secondPhoto.status,201);
  assert.equal((await call(db,'/api/photos/'+secondPhoto.data.id)).status,404);
  const f2=fixture();f2.groups[0].exercises[0].photoId=secondPhoto.data.id;
  // A malicious client cannot choose the owner in JSON.
  const t2=await asSecond('/api/templates','POST',{...f2,owner_key:owner.key});
  assert.equal(t2.status,201);
  assert.equal((await call(db,'/api/templates/'+t2.data.id,'PUT',fixture())).status,404);
  const s2=await asSecond('/api/sessions','POST',{templateId:t2.data.id});
  assert.equal(s2.status,201);
  assert.equal((await asSecond('/api/sessions','POST',{templateId:t2.data.id})).status,409);
  assert.equal((await call(db,'/api/bootstrap')).data.active.id,session);
  assert.equal((await asSecond('/api/bootstrap')).data.active.id,s2.data.id);
  assert.equal((await call(db,'/api/sessions/'+s2.data.id+'/finish','POST',{})).status,404);
  assert.equal((await asSecond('/api/sessions/'+s2.data.id+'/finish','POST',{})).status,200);
  assert.equal((await call(db,'/api/bootstrap')).data.active.id,session);
  assert.equal((await asSecond('/api/bootstrap')).data.sessions.length,1);
  assert.equal((await call(db,'/api/bootstrap')).data.sessions.length,1);
  sqlite.close();
});

test('each account can upload, replace and reset its own cover without touching exercise photos',async()=>{
  const {db,sqlite}=makeDb();
  const a={mime:'image/png',data:'iVBORw0KGgo='},b={mime:'image/jpeg',data:'/9j/2Q=='};
  const asSecond=(path:string,method='GET',data?:unknown)=>call(db,path,method,data,base,second);
  assert.equal((await call(db,'/api/bootstrap')).data.coverVersion,null);
  assert.equal((await call(db,'/api/cover')).status,404);
  assert.equal((await call(db,'/api/cover','PUT',a,'https://example.com')).status,403);
  assert.equal((await call(db,'/api/cover','PUT',{mime:'image/jpeg',data:'YWJj'})).status,400);
  const exercisePhoto=await call(db,'/api/photos','POST',a);
  const cover=await call(db,'/api/cover','PUT',a);
  assert.equal(cover.status,200);
  assert.equal((await call(db,'/api/bootstrap')).data.coverVersion,cover.data.version);
  assert.equal((await asSecond('/api/bootstrap')).data.coverVersion,null);
  assert.equal((await asSecond('/api/cover')).status,404);
  assert.equal((await asSecond('/api/cover','PUT',{...b,owner_key:owner.key})).status,200);
  const getCover=(identity=owner)=>handleApi(new Request(base+'/api/cover'),{DB:db},identity);
  const first=await getCover(),other=await getCover(second);
  assert.equal(first.headers.get('content-type'),'image/png');
  assert.equal(first.headers.get('cache-control'),'private, no-store');
  assert.equal(other.headers.get('content-type'),'image/jpeg');
  assert.deepEqual(Buffer.from(await first.arrayBuffer()),Buffer.from(a.data,'base64'));
  assert.deepEqual(Buffer.from(await other.arrayBuffer()),Buffer.from(b.data,'base64'));
  assert.equal((await call(db,'/api/cover','PUT',b)).status,200);
  assert.equal((await getCover()).headers.get('content-type'),'image/jpeg');
  assert.equal(sqlite.prepare("SELECT count(*) AS count FROM photos WHERE id LIKE 'cover:%'").get()?.count,2);
  assert.equal((await call(db,'/api/cover','DELETE')).status,200);
  assert.equal((await call(db,'/api/bootstrap')).data.coverVersion,null);
  assert.equal((await getCover()).status,404);
  assert.equal((await getCover(second)).status,200);
  assert.equal((await handleApi(new Request(base+'/api/photos/'+exercisePhoto.data.id),{DB:db},owner)).status,200);
  sqlite.close();
});
