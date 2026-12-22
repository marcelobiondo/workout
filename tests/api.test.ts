import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handleApi,validateDraft,type Database,type Statement} from '../worker/api.ts';
import {dateKey,addDays,dayDiff,exerciseCount,COLORS,RANDOM_COLORS,isWorkoutColor,randomWorkoutColor,type Draft} from '../src/model.ts';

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
    async batch(stmts){
      sqlite.exec('BEGIN');
      try{const results=[];for(const stmt of stmts)results.push(await stmt.run());sqlite.exec('COMMIT');return results;}
      catch(err){sqlite.exec('ROLLBACK');throw err;}
    }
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

test('cardio and strength can coexist and cardio duration remains in the session snapshot',async()=>{
  const {db,sqlite}=makeDb(),f=fixture();
  const cardio={id:crypto.randomUUID(),name:'Cardio',exercises:[{id:crypto.randomUUID(),name:'Esteira',weight:null,sets:1,reps:'',durationMinutes:20}]};
  f.groups.push(cardio,{id:crypto.randomUUID(),name:'Adutores',exercises:[{id:crypto.randomUUID(),name:'Cadeira adutora',weight:25,sets:3,reps:'12'}]});
  const invalid=structuredClone(f);invalid.groups[2].exercises[0].durationMinutes=0;
  assert.equal((await call(db,'/api/templates','POST',invalid)).status,400);
  const created=await call(db,'/api/templates','POST',f);
  assert.equal(created.status,201);
  const session=await call(db,'/api/sessions','POST',{templateId:created.data.id});
  assert.equal(session.status,201);
  assert.equal(session.data.groups[2].exercises[0].durationMinutes,20);
  const checked=await call(db,'/api/sessions/'+session.data.id+'/check','POST',{exerciseId:cardio.exercises[0].id,checked:true});
  assert.deepEqual(checked.data.checked,[cardio.exercises[0].id]);
  cardio.exercises[0].durationMinutes=30;
  await call(db,'/api/templates/'+created.data.id,'PUT',f);
  const bootstrap=await call(db,'/api/bootstrap');
  assert.equal(bootstrap.data.templates[0].groups[2].exercises[0].durationMinutes,30);
  assert.equal(bootstrap.data.active.groups[2].exercises[0].durationMinutes,20);
  sqlite.close();
});
test('workout covers are saved with the template, account-scoped, and independently replaceable and resettable',async()=>{
  const {db,sqlite}=makeDb(),f=fixture(),id=crypto.randomUUID(),a='/9j/2Q==',b='/9j/AA==';
  const asSecond=(path:string,method='GET',data?:unknown)=>call(db,path,method,data,base,second);
  assert.equal((await call(db,'/api/templates','POST',{...f,newId:id,coverChange:'YWJj'})).status,400);
  assert.equal((await call(db,'/api/bootstrap')).data.templates.length,0);
  const created=await call(db,'/api/templates','POST',{...f,newId:id,coverChange:a});
  assert.equal(created.status,201);assert.equal(created.data.id,id);
  const path='/api/templates/'+id+'/cover';
  const image=async(identity=owner,pathOverride=path)=>handleApi(new Request(base+pathOverride),{DB:db},identity);
  assert.equal((await call(db,'/api/bootstrap')).data.templates[0].coverVersion!==null,true);
  assert.equal((await image(second)).status,404);
  assert.equal((await image()).headers.get('cache-control'),'private, no-store');
  assert.deepEqual(Buffer.from(await (await image()).arrayBuffer()),Buffer.from(a,'base64'));
  assert.equal((await call(db,'/api/templates','POST',{...f,newId:id,coverChange:b})).status,409);
  assert.equal((await asSecond('/api/templates/'+id,'PUT',{...f,coverChange:b})).status,404);
  assert.equal((await asSecond('/api/templates','POST',{...f,copyCoverFrom:id})).status,201);
  assert.equal((await asSecond('/api/bootstrap')).data.templates[0].coverVersion,null);
  const duplicate=await call(db,'/api/templates','POST',{...f,copyCoverFrom:id});
  assert.equal(duplicate.status,201);
  assert.deepEqual(Buffer.from(await (await image(owner,'/api/templates/'+duplicate.data.id+'/cover')).arrayBuffer()),Buffer.from(a,'base64'));
  const session=await call(db,'/api/sessions','POST',{templateId:id});
  assert.ok(session.data.coverVersion);
  assert.equal((await call(db,'/api/templates/'+id,'PUT',{...f,coverChange:b})).status,200);
  assert.deepEqual(Buffer.from(await (await image()).arrayBuffer()),Buffer.from(b,'base64'));
  assert.equal((await call(db,'/api/templates/'+id,'PUT',f)).status,200);
  assert.equal((await image()).status,200); // ordinary edit preserves cover
  assert.equal((await call(db,'/api/templates/'+id,'PUT',{...f,coverChange:null})).status,200);
  assert.equal((await image()).status,404);
  assert.equal((await image(owner,'/api/templates/'+duplicate.data.id+'/cover')).status,200);
  assert.equal((await call(db,'/api/cover')).status,404); // home cover remains independent
  sqlite.close();
});
import {defaultWorkoutCover,CATALOG} from '../src/model.ts';
test('default workout covers consistently select one of five local images and catalog includes both adductor and cardio',()=>{
  const ids=Array.from({length:5},(_,i)=>i.toString(16).padStart(8,'0')+'-0000-0000-0000-000000000000');
  assert.deepEqual(ids.map(defaultWorkoutCover),[1,2,3,4,5].map(n=>'/workout-cover-'+n+'.jpg'));
  assert.deepEqual(ids.map(defaultWorkoutCover),ids.map(defaultWorkoutCover));
  assert.ok(CATALOG.Adutores.includes('Cadeira adutora'));
  assert.ok(CATALOG.Glúteos.includes('Cadeira abdutora'));
  assert.ok(CATALOG.Cardio.includes('Esteira'));
});

test('series progress survives reload, auto-completes and supports the original full-exercise check',async()=>{
  const {db,sqlite}=makeDb(),f={...fixture(),restSeconds:90};
  const tid=(await call(db,'/api/templates','POST',f)).data.id;
  const s=(await call(db,'/api/sessions','POST',{templateId:tid})).data;
  const ex=f.groups[0].exercises[0].id,path='/api/sessions/'+s.id+'/check';
  assert.equal(s.restSeconds,90);
  const check=(checked:boolean,setNumber?:number)=>call(db,path,'POST',{exerciseId:ex,checked,setNumber});
  for(const n of [0,4,1.5,'1',null])assert.equal((await call(db,path,'POST',{exerciseId:ex,checked:true,setNumber:n})).status,400);
  assert.equal((await call(db,path,'POST',{exerciseId:ex,checked:true,setNumber:1},base,second)).status,404);
  assert.deepEqual((await check(true,1)).data.checkedSets[ex],[1]);
  assert.deepEqual((await check(true,1)).data.checkedSets[ex],[1]); // idempotence
  const reloaded=(await call(db,'/api/bootstrap')).data.active;
  assert.deepEqual(reloaded.checked,[]);assert.deepEqual(reloaded.checkedSets[ex],[1]);
  await check(true,2);
  const complete=await check(true,3);
  assert.deepEqual(complete.data.checked,[ex]);assert.deepEqual(complete.data.checkedSets[ex],[1,2,3]);
  assert.deepEqual((await check(false,2)).data.checked,[]);
  assert.deepEqual((await check(true)).data.checkedSets[ex],[1,2,3]);
  assert.deepEqual((await check(false)).data.checkedSets[ex],[]);
  await check(true,2);
  await call(db,'/api/templates/'+tid,'PUT',{...f,restSeconds:0});
  await call(db,'/api/sessions/'+s.id+'/finish','POST',{});
  const history=(await call(db,'/api/bootstrap')).data;
  assert.equal(history.templates[0].restSeconds,0);assert.equal(history.sessions[0].restSeconds,90);
  assert.deepEqual(history.sessions[0].checkedSets[ex],[2]);
  assert.equal((await check(true,3)).status,409);
  sqlite.close();
});
test('old sessions with legacy exercise checks can be edited by series and retain other marks',async()=>{
  const {db,sqlite}=makeDb(),f=fixture(),tid=crypto.randomUUID(),sid=crypto.randomUUID(),now=new Date().toISOString();
  const [ex,other]=f.groups.map(g=>g.exercises[0].id);
  sqlite.prepare('INSERT INTO templates(id,name,color,groups_json,created_at,updated_at,owner_key) VALUES(?,?,?,?,?,?,?)').run(tid,f.name,f.color,JSON.stringify(f.groups),now,now,owner.key);
  sqlite.prepare('INSERT INTO sessions(id,template_id,name,color,groups_json,day,started_at,status,owner_key) VALUES(?,?,?,?,?,?,?,?,?)').run(sid,tid,f.name,f.color,JSON.stringify(f.groups),dateKey(),now,'active',owner.key);
  for(const id of [ex,other])sqlite.prepare('INSERT INTO session_checks VALUES(?,?)').run(sid,id);
  assert.equal((await call(db,'/api/bootstrap')).data.active.restSeconds,60);
  const result=await call(db,'/api/sessions/'+sid+'/check','POST',{exerciseId:ex,checked:false,setNumber:2});
  assert.equal(result.status,200);assert.deepEqual(result.data.checked,[other]);assert.deepEqual(result.data.checkedSets[ex],[1,3]);
  assert.deepEqual((await call(db,'/api/bootstrap')).data.active.checked,[other]);
  sqlite.close();
});
test('rest settings reject invalid values and cardio rejects series checks',async()=>{
  const {db,sqlite}=makeDb(),f=fixture();
  for(const restSeconds of [-1,601,1.5,'60',null])assert.throws(()=>validateDraft({...f,restSeconds}));
  const ex={id:crypto.randomUUID(),name:'Esteira',weight:null,sets:1,reps:'',durationMinutes:20};
  f.groups.push({id:crypto.randomUUID(),name:'Cardio',exercises:[ex]});
  const t=await call(db,'/api/templates','POST',{...f,restSeconds:0});
  const s=await call(db,'/api/sessions','POST',{templateId:t.data.id});
  const path='/api/sessions/'+s.data.id+'/check';
  assert.equal(s.data.restSeconds,0);
  assert.equal((await call(db,path,'POST',{exerciseId:ex.id,checked:true,setNumber:1})).status,400);
  assert.deepEqual((await call(db,path,'POST',{exerciseId:ex.id,checked:true})).data.checked,[ex.id]);
  sqlite.close();
});
test('concurrent series checks from two devices are merged without lost progress',async()=>{
  const {db,sqlite}=makeDb(),f=fixture(),ex=f.groups[0].exercises[0].id;
  const t=await call(db,'/api/templates','POST',f);
  const s=await call(db,'/api/sessions','POST',{templateId:t.data.id});
  const path='/api/sessions/'+s.data.id+'/check';
  const results=await Promise.all([1,2,3].map(setNumber=>call(db,path,'POST',{exerciseId:ex,checked:true,setNumber})));
  assert.ok(results.every(r=>r.status===200));
  const active=(await call(db,'/api/bootstrap')).data.active;
  assert.deepEqual(active.checkedSets[ex],[1,2,3]);assert.deepEqual(active.checked,[ex]);sqlite.close();
});

test('random color selects every alternative in the palette and preserves session history after editing',async()=>{
  assert.equal(RANDOM_COLORS.length,250);
  assert.equal(new Set(RANDOM_COLORS).size,250);
  assert.ok(RANDOM_COLORS.every(c=>/^#[0-9a-f]{6}$/.test(c)&&isWorkoutColor(c)&&!COLORS.includes(c as typeof COLORS[number])));
  for(const current of [COLORS[0],RANDOM_COLORS[0]]){
    const options=RANDOM_COLORS.filter(color=>color!==current);
    assert.deepEqual(options.map((_,i)=>randomWorkoutColor(current,()=>(i+0.5)/options.length)),options);
  }
  assert.equal(isWorkoutColor('red; background:url()'),false);
  const {db,sqlite}=makeDb(),f=fixture(),original=f.color;
  const created=await call(db,'/api/templates','POST',f);
  const id=created.data.id;
  const started=await call(db,'/api/sessions','POST',{templateId:id});
  assert.equal(started.data.color,original);
  const randomColor=randomWorkoutColor(original,()=>0.45);
  assert.notEqual(randomColor,original);
  assert.equal((await call(db,'/api/templates/'+id,'PUT',{...f,color:randomColor})).status,200);
  const loaded=(await call(db,'/api/bootstrap')).data;
  assert.equal(loaded.templates[0].color,randomColor);
  assert.equal(loaded.active.color,original);
  sqlite.close();
});

test('home photo framing is account-scoped, backwards-compatible and preserves bytes',async()=>{
  const {db,sqlite}=makeDb(),data='/9j/2Q==',framing={x:21,y:75,zoom:1.8};
  const old=await call(db,'/api/cover','PUT',{mime:'image/jpeg',data});
  const version=old.data.version;
  assert.deepEqual((await call(db,'/api/bootstrap')).data.coverFraming,{x:50,y:42,zoom:1});
  assert.equal((await call(db,'/api/cover','PATCH',{version,framing:{...framing,zoom:9}})).status,400);
  assert.equal((await call(db,'/api/cover','PATCH',{version,framing},base,second)).status,409);
  assert.equal((await call(db,'/api/cover','PATCH',{version:'wrong',framing})).status,409);
  assert.equal((await call(db,'/api/cover','PATCH',{version,framing},'https://other.test')).status,403);
  assert.equal((await call(db,'/api/cover','PATCH',{version,framing})).status,200);
  assert.deepEqual((await call(db,'/api/bootstrap')).data.coverFraming,framing);
  const picture=await handleApi(new Request(base+'/api/cover'),{DB:db},owner);
  assert.deepEqual(Buffer.from(await picture.arrayBuffer()),Buffer.from(data,'base64'));
  const replacement={x:85,y:20,zoom:2};
  assert.equal((await call(db,'/api/cover','PUT',{mime:'image/jpeg',data,framing:replacement})).status,200);
  assert.deepEqual((await call(db,'/api/bootstrap')).data.coverFraming,replacement);
  await call(db,'/api/cover','DELETE');
  assert.deepEqual((await call(db,'/api/bootstrap')).data.coverFraming,{x:50,y:42,zoom:1});
  sqlite.close();
});

test('ficha framing follows the current custom cover, supports copy and never changes image bytes',async()=>{
  const {db,sqlite}=makeDb(),f=fixture(),data='/9j/2Q==',first={x:10,y:80,zoom:2},next={x:30,y:50,zoom:1.2};
  const id=(await call(db,'/api/templates','POST',{...f,coverChange:data})).data.id;
  const path='/api/templates/'+id;
  assert.equal((await call(db,path,'PUT',{...f,coverFraming:{x:-1,y:20,zoom:1}})).status,400);
  assert.equal((await call(db,path,'PUT',{...f,coverFraming:first},base,second)).status,404);
  assert.equal((await call(db,path,'PUT',{...f,coverFraming:first})).status,200);
  let state=(await call(db,'/api/bootstrap')).data;
  assert.deepEqual(state.templates[0].coverFraming,first);
  const session=(await call(db,'/api/sessions','POST',{templateId:id})).data;
  assert.deepEqual(session.coverFraming,first);
  const check=await call(db,'/api/sessions/'+session.id+'/check','POST',{exerciseId:f.groups[0].exercises[0].id,checked:true});
  assert.deepEqual(check.data.coverFraming,first);
  assert.equal((await call(db,path,'PUT',{...f,coverFraming:next})).status,200);
  state=(await call(db,'/api/bootstrap')).data;
  assert.deepEqual(state.active.coverFraming,next);
  assert.deepEqual(state.active.checked,[f.groups[0].exercises[0].id]);
  const duplicate=(await call(db,'/api/templates','POST',{...f,copyCoverFrom:id})).data.id;
  const adjusted=(await call(db,'/api/templates','POST',{...f,copyCoverFrom:id,coverFraming:first})).data.id;
  state=(await call(db,'/api/bootstrap')).data;
  assert.deepEqual(state.templates.find((t:{id:string})=>t.id===duplicate).coverFraming,next);
  assert.deepEqual(state.templates.find((t:{id:string})=>t.id===adjusted).coverFraming,first);
  for(const tid of [id,duplicate,adjusted]){
    const pic=await handleApi(new Request(base+'/api/templates/'+tid+'/cover'),{DB:db},owner);
    assert.deepEqual(Buffer.from(await pic.arrayBuffer()),Buffer.from(data,'base64'));
  }
  const replacement=(await call(db,'/api/templates','POST',{...f,coverChange:data,coverFraming:next})).data.id;
  state=(await call(db,'/api/bootstrap')).data;
  assert.deepEqual(state.templates.find((t:{id:string})=>t.id===replacement).coverFraming,next);
  await call(db,path,'PUT',{...f,coverChange:null});
  state=(await call(db,'/api/bootstrap')).data;
  assert.equal(state.templates.find((t:{id:string})=>t.id===id).coverVersion,null);
  sqlite.close();
});

test('deleting a completed workout removes only that account’s session and its legacy check rows',async()=>{
  const {db,sqlite}=makeDb(),f=fixture();
  const id=(await call(db,'/api/templates','POST',f)).data.id;
  const ex=f.groups[0].exercises[0].id;
  const create=async()=>{const r=await call(db,'/api/sessions','POST',{templateId:id});assert.equal(r.status,201);return r.data.id;};
  const first=await create();
  assert.equal((await call(db,'/api/sessions/'+first,'DELETE')).status,409);
  // A legacy check must not be deleted when the session is still active.
  sqlite.prepare('INSERT INTO session_checks VALUES(?,?)').run(first,ex);
  assert.equal((await call(db,'/api/sessions/'+first,'DELETE')).status,409);
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM session_checks WHERE session_id=?').get(first)?.n,1);
  await call(db,'/api/sessions/'+first+'/finish','POST',{});
  const latest=await create();
  await call(db,'/api/sessions/'+latest+'/check','POST',{exerciseId:ex,checked:true});
  await call(db,'/api/sessions/'+latest+'/finish','POST',{});
  sqlite.prepare('INSERT INTO session_checks VALUES(?,?)').run(latest,ex);
  const active=await create();
  const secondTemplate=(await call(db,'/api/templates','POST',fixture(),base,second)).data.id;
  const secondSession=(await call(db,'/api/sessions','POST',{templateId:secondTemplate},base,second)).data.id;
  await call(db,'/api/sessions/'+secondSession+'/finish','POST',{},base,second);
  assert.equal((await call(db,'/api/sessions/'+latest,'DELETE',undefined,base,second)).status,404);
  assert.equal((await call(db,'/api/sessions/'+secondSession,'DELETE')).status,404);
  assert.equal((await call(db,'/api/sessions/'+latest,'DELETE',undefined,'https://evil.test')).status,403);
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM session_checks WHERE session_id=?').get(latest)?.n,1);
  const deleted=await call(db,'/api/sessions/'+latest,'DELETE');
  assert.equal(deleted.status,200);assert.equal(deleted.data.id,latest);
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM sessions WHERE id=?').get(latest)?.n,0);
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM session_checks WHERE session_id=?').get(latest)?.n,0);
  const state=(await call(db,'/api/bootstrap')).data;
  assert.deepEqual(new Set(state.sessions.map((s:{id:string})=>s.id)),new Set([first,active]));
  assert.equal(state.active.id,active);assert.equal(state.templates[0].id,id);
  assert.deepEqual(state.templates[0].groups,f.groups);
  assert.equal((await call(db,'/api/sessions/'+latest,'DELETE')).status,404);
  assert.equal((await call(db,'/api/bootstrap','GET',undefined,base,second)).data.sessions[0].id,secondSession);
  sqlite.close();
});

test('a failed session delete rolls back its legacy check deletion',async()=>{
  const {db,sqlite}=makeDb(),f=fixture();
  const template=(await call(db,'/api/templates','POST',f)).data.id;
  const id=(await call(db,'/api/sessions','POST',{templateId:template})).data.id;
  sqlite.prepare('INSERT INTO session_checks VALUES(?,?)').run(id,f.groups[0].exercises[0].id);
  await call(db,'/api/sessions/'+id+'/finish','POST',{});
  sqlite.exec("CREATE TRIGGER reject_session_delete BEFORE DELETE ON sessions BEGIN SELECT RAISE(ABORT,'simulated failure'); END;");
  assert.equal((await call(db,'/api/sessions/'+id,'DELETE')).status,500);
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM session_checks WHERE session_id=?').get(id)?.n,1);
  assert.equal((await call(db,'/api/bootstrap')).data.sessions[0].id,id);
  sqlite.close();
});
