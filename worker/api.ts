import {handlePush} from './push.ts';
import {DEFAULT_COVER_FRAMING,isCoverFraming,type CoverFraming} from '../src/cover-framing.ts';
import { COLORS, isWorkoutColor, MUSCLES, dateKey, DEFAULT_REST_SECONDS, MAX_REST_SECONDS, changeExerciseCheck, type Group, type Draft, type Template, type Session, type Exercise } from '../src/model.ts';

export interface Statement {
  bind(...values:unknown[]):Statement;
  first<T=Record<string,unknown>>():Promise<T|null>;
  all<T=Record<string,unknown>>():Promise<{results:T[]}>;
  run():Promise<{meta:{changes?:number}}>;
}
export interface Database {prepare(sql:string):Statement; batch(statements:Statement[]):Promise<unknown[]>}
export type Env = {DB:Database; ACCESS_TEAM_DOMAIN?:string; ACCESS_AUD?:string; OWNER_EMAIL?:string; ADDITIONAL_EMAILS?:string; ASSETS?:{fetch(req:Request):Promise<Response>}};

export type Identity = {key:string;email:string;displayName:string};

class HttpError extends Error { status:number; constructor(status:number,message:string){super(message);this.status=status;} }
export const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
export const reject=(status:number,message:string)=>json({error:message},status);
const invalid=(message:string):never=>{throw new HttpError(400,message);};
const str=(value:unknown,max:number,label:string)=> {if(typeof value!=='string'||!value.trim()||value.trim().length>max) return invalid(label);return value.trim();};
const isId=(x:unknown):x is string=>typeof x==='string'&&/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(x);
const ensureId=(value:unknown)=>isId(value)?value:invalid('Identificador inválido.');
function obj(value:unknown):Record<string,unknown> {if(!value||typeof value!=='object'||Array.isArray(value))return invalid('Dados inválidos.');return value as Record<string,unknown>;}
async function body(req:Request,max=150_000) {
  if(!req.headers.get('content-type')?.startsWith('application/json')) throw new HttpError(415,'Formato inválido.');
  if(Number(req.headers.get('content-length')||0)>max) throw new HttpError(413,'Arquivo ou dados muito grandes.');
  const reader=req.body?.getReader();
  if(!reader) return invalid('Dados ausentes.');
  const chunks:Uint8Array[]=[];let length=0;
  while(true){const {value,done}=await reader.read();if(done)break;length+=value.byteLength;if(length>max){await reader.cancel();throw new HttpError(413,'Arquivo ou dados muito grandes.');}chunks.push(value);}
  const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  try{return obj(JSON.parse(new TextDecoder().decode(bytes)));}catch{return invalid('JSON inválido.');}
}
export function validateDraft(v:unknown):Draft {
  const data=obj(v);
  const name=str(data.name,80,'Informe um nome para a ficha.');
  const color=isWorkoutColor(data.color)?data.color:COLORS[0];
  if(!Array.isArray(data.groups)||!data.groups.length||data.groups.length>MUSCLES.length)return invalid('Adicione ao menos um grupo de exercícios válido.');
  const ids=new Set<string>();let count=0;
  const groups:Group[]=data.groups.map(raw=>{
    const g=obj(raw), id=ensureId(g.id);
    if(ids.has(id))return invalid('Grupos duplicados.');ids.add(id);
    const groupName=str(g.name,60,'Nome do grupo inválido.');
    if(!MUSCLES.includes(groupName as typeof MUSCLES[number])) return invalid('Grupo de exercícios inválido.');
    if(!Array.isArray(g.exercises)||!g.exercises.length) return invalid('Cada grupo precisa de pelo menos um exercício.');
    const exercises:Exercise[]=g.exercises.map(rawExercise=>{
      count++;if(count>80)return invalid('Máximo de 80 exercícios por ficha.');
      const e=obj(rawExercise),eid=ensureId(e.id);if(ids.has(eid))return invalid('Exercício duplicado.');ids.add(eid);
      if(groupName==='Cardio'){
        const durationMinutes=Number(e.durationMinutes);
        if(!Number.isInteger(durationMinutes)||durationMinutes<1||durationMinutes>1440)return invalid('Informe a duração do cardio em minutos (1 a 1440).');
        return {id:eid,name:str(e.name,100,'Informe o exercício.'),weight:null,sets:1,reps:String(durationMinutes)+' min',durationMinutes,...(e.photoId?{photoId:ensureId(e.photoId)}:{})};
      }
      const weight=e.weight===null?null:Number(e.weight);
      if(weight!==null&&(!Number.isFinite(weight)||weight<0||weight>10000))return invalid('Carga inválida.');
      const sets=Number(e.sets);
      if(!Number.isInteger(sets)||sets<1||sets>100)return invalid('Quantidade de séries inválida.');
      const reps=str(e.reps,24,'Informe as repetições.');
      return {id:eid,name:str(e.name,100,'Informe o exercício.'),weight,sets,reps,...(e.photoId?{photoId:ensureId(e.photoId)}:{})};
    });
    return {id,name:groupName,exercises};
  });
  if(new Set(groups.map(g=>g.name)).size!==groups.length)return invalid('Use cada grupo de exercícios apenas uma vez.');
  const restSeconds=data.restSeconds===undefined?DEFAULT_REST_SECONDS:data.restSeconds;
  if(typeof restSeconds!=='number'||!Number.isInteger(restSeconds)||restSeconds<0||restSeconds>MAX_REST_SECONDS)return invalid('Informe um descanso de 0 a 600 segundos.');
  return {name,color,groups,restSeconds};
}
type Row={id:string;name:string;color:string;groups_json:string;created_at:string;updated_at:string;template_id:string;day:string;started_at:string;finished_at:string|null;status:Session['status'];cover_version?:string|null;cover_framing?:string|null};
type CheckRow={session_id:string;exercise_id:string};
// Versioned JSON payloads keep existing D1 records and legacy check rows readable.
type WorkoutPayload={groups:Group[];restSeconds:number;checked?:string[];checkedSets?:Record<string,number[]>};
function readWorkout(raw:string):WorkoutPayload {
  const value=JSON.parse(raw) as Group[]|WorkoutPayload;
  return Array.isArray(value)?{groups:value,restSeconds:DEFAULT_REST_SECONDS}:value;
}
const writeTemplate=(draft:Draft)=>JSON.stringify({groups:draft.groups,restSeconds:draft.restSeconds??DEFAULT_REST_SECONDS});
// Cover records may contain legacy raw base64 or a versioned JSON envelope.
const coverFramingColumn=(alias:string)=>`CASE WHEN json_valid(${alias}.data) THEN json_extract(${alias}.data,'$.framing') ELSE NULL END AS cover_framing`;
function readFraming(raw?:string|null):CoverFraming {
  if(raw)try{const value=JSON.parse(raw);if(isCoverFraming(value))return value;}catch{/* legacy fallback */}
  return DEFAULT_COVER_FRAMING;
}
function validateFraming(value:unknown):CoverFraming {
  if(!isCoverFraming(value))return invalid('Enquadramento da imagem inválido.');
  return {x:value.x,y:value.y,zoom:value.zoom};
}
const encodeCover=(data:string,framing:CoverFraming)=>JSON.stringify({version:1,image:data,framing});
// Update only metadata, leaving the stored image bytes intact, including legacy records.
const reframeSql="CASE WHEN json_valid(data) THEN json_set(data,'$.framing',json(?)) ELSE json_object('version',1,'image',data,'framing',json(?)) END";
const toTemplate=(r:Row):Template=>{const {groups,restSeconds}=readWorkout(r.groups_json);return {id:r.id,name:r.name,color:r.color,groups,restSeconds,createdAt:r.created_at,updatedAt:r.updated_at,coverVersion:r.cover_version??null,coverFraming:readFraming(r.cover_framing)};};
const toSession=(r:Row,checks:CheckRow[]):Session=>{const {groups,restSeconds,checked,checkedSets}=readWorkout(r.groups_json);return {id:r.id,templateId:r.template_id,name:r.name,color:r.color,groups,restSeconds,day:r.day,startedAt:r.started_at,finishedAt:r.finished_at,status:r.status,checked:checked??checks.filter(c=>c.session_id===r.id).map(c=>c.exercise_id),checkedSets:checkedSets??{},coverVersion:r.cover_version??null,coverFraming:readFraming(r.cover_framing)};};
async function getSessionRecord(db:Database,id:string,owner:string) {const row=await db.prepare(`SELECT s.*,p.created_at AS cover_version,${coverFramingColumn("p")} FROM sessions s LEFT JOIN photos p ON p.id='template-cover:'||s.template_id AND p.owner_key=s.owner_key WHERE s.id = ? AND s.owner_key = ?`).bind(id,owner).first<Row>();if(!row)throw new HttpError(404,'Treino não encontrado.');const checks=await db.prepare('SELECT c.session_id,c.exercise_id FROM session_checks c JOIN sessions s ON s.id=c.session_id WHERE c.session_id = ? AND s.owner_key = ?').bind(id,owner).all<CheckRow>();return {row,workout:toSession(row,checks.results)};}
async function getSession(db:Database,id:string,owner:string){return (await getSessionRecord(db,id,owner)).workout;}
async function checkPhotoIds(db:Database,draft:Draft,owner:string) {for(const id of new Set(draft.groups.flatMap(g=>g.exercises.map(e=>e.photoId).filter(Boolean)))){if(!await db.prepare('SELECT id FROM photos WHERE id = ? AND owner_key = ?').bind(id,owner).first())throw new HttpError(400,'Imagem não encontrada.');}}
const PATH_ID='([0-9a-f-]{36})';
const templatePath=new RegExp('^/api/templates/'+PATH_ID+'$','i');
const sessionRecordPath=new RegExp('^/api/sessions/'+PATH_ID+'$','i');
const sessionPath=new RegExp('^/api/sessions/'+PATH_ID+'/(check|finish|cancel)$','i');
const templateCoverPath=new RegExp('^/api/templates/'+PATH_ID+'/cover$','i');
const templateCoverKey=(id:string)=>'template-cover:'+id;
const photoPath=new RegExp('^/api/photos/'+PATH_ID+'$','i');
const coverKey=(owner:string)=>'cover:'+owner;
async function imageBody(req:Request) {return validateImage(await body(req,350_000));}
function validateImage(b:Record<string,unknown>) {
  const mime=b.mime,data=b.data;
  if(typeof mime!=='string'||!['image/jpeg','image/png','image/webp'].includes(mime)||typeof data!=='string'||data.length>320_000||!data.length||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))return invalid('Envie uma imagem JPEG, PNG ou WebP de até 240 KB.');
  let bytes:string;try{bytes=atob(data);}catch{return invalid('Imagem inválida.');}
  const valid=(mime==='image/jpeg'&&bytes.charCodeAt(0)===255&&bytes.charCodeAt(1)===216)||(mime==='image/png'&&bytes.startsWith('\x89PNG\r\n\x1a\n'))||(mime==='image/webp'&&bytes.startsWith('RIFF')&&bytes.slice(8,12)==='WEBP');
  if(!valid)return invalid('Formato de imagem inválido.');
  return {mime,data};
}
// Save covers atomically with the template. Cover keys cannot be exercise photo UUIDs.
function templateCoverMutation(db:Database,id:string,owner:string,raw:Record<string,unknown>,now:string,creating:boolean):Statement|null {
  const key=templateCoverKey(id);
  const framing=raw.coverFraming===undefined?undefined:validateFraming(raw.coverFraming);
  if(raw.coverChange===null){
    if(creating)return null;
    return db.prepare('DELETE FROM photos WHERE id=? AND owner_key=? AND EXISTS(SELECT 1 FROM templates WHERE id=? AND owner_key=? AND archived_at IS NULL)').bind(key,owner,id,owner);
  }
  if(raw.coverChange!==undefined){
    const {mime,data}=validateImage({mime:'image/jpeg',data:raw.coverChange});
    return db.prepare('INSERT INTO photos(id,mime,data,created_at,owner_key) SELECT ?,?,?,?,owner_key FROM templates WHERE id=? AND owner_key=? AND archived_at IS NULL ON CONFLICT(id) DO UPDATE SET mime=excluded.mime,data=excluded.data,created_at=excluded.created_at WHERE photos.owner_key=excluded.owner_key').bind(key,mime,framing?encodeCover(data,framing):data,now,id,owner);
  }
  if(creating&&raw.copyCoverFrom!==undefined){
    const source=ensureId(raw.copyCoverFrom);
    // Duplicate the original including framing; an explicitly edited framing overrides it.
    const data=framing?"CASE WHEN json_valid(p.data) THEN json_set(p.data,'$.framing',json(?)) ELSE json_object('version',1,'image',p.data,'framing',json(?)) END":"p.data";
    const args=framing?[JSON.stringify(framing),JSON.stringify(framing)]:[];
    return db.prepare(`INSERT INTO photos(id,mime,data,created_at,owner_key) SELECT ?,p.mime,${data},?,p.owner_key FROM photos p JOIN templates t ON t.id=? AND t.owner_key=p.owner_key AND t.archived_at IS NULL WHERE p.id=? AND p.owner_key=?`).bind(key,...args,now,source,templateCoverKey(source),owner);
  }
  if(!creating&&framing){
    const encoded=JSON.stringify(framing);
    return db.prepare(`UPDATE photos SET data=${reframeSql} WHERE id=? AND owner_key=? AND EXISTS(SELECT 1 FROM templates WHERE id=? AND owner_key=? AND archived_at IS NULL)`).bind(encoded,encoded,key,owner,id,owner);
  }
  return null;
}
async function saveTemplate(db:Database,statement:Statement,cover:Statement|null) {
  if(!cover)return statement.run();
  const [result]=await db.batch([statement,cover]);
  return result as {meta:{changes?:number}};
}
function photoResponse(row:{mime:string;data:string}|null) {
  if(!row)throw new HttpError(404,'Imagem não encontrada.');
  const data=row.data.startsWith('{')?JSON.parse(row.data).image:row.data;
  return new Response(Uint8Array.from(atob(data),c=>c.charCodeAt(0)),{headers:{'content-type':row.mime,'cache-control':'private, no-store','x-content-type-options':'nosniff'}});
}
export async function handleApi(req:Request,env:Env,identity:Identity):Promise<Response> {
  const owner=identity.key,db=env.DB,url=new URL(req.url), path=url.pathname,method=req.method;
  try {
    if(!['GET','HEAD'].includes(method)&&req.headers.get('origin')!==url.origin)throw new HttpError(403,'Origem não autorizada.');
    if(path.startsWith('/api/push/'))return await handlePush(req,db,owner,{title:'Workout',origin:'https://workout.marcelobiondo.com.br'},r=>body(r,8192));
    if(path==='/api/bootstrap'&&method==='GET') {
      // Only return the authenticated account’s own records.
      const [templates,sessions,checks,cover]=await Promise.all([
        db.prepare(`SELECT t.*,p.created_at AS cover_version,${coverFramingColumn('p')} FROM templates t LEFT JOIN photos p ON p.id='template-cover:'||t.id AND p.owner_key=t.owner_key WHERE t.owner_key = ? AND t.archived_at IS NULL ORDER BY t.created_at, t.id`).bind(owner).all<Row>(),
        db.prepare(`SELECT s.*,p.created_at AS cover_version,${coverFramingColumn('p')} FROM sessions s LEFT JOIN photos p ON p.id='template-cover:'||s.template_id AND p.owner_key=s.owner_key WHERE s.owner_key = ? AND s.status != 'cancelled' ORDER BY s.started_at DESC`).bind(owner).all<Row>(),
        db.prepare("SELECT c.session_id,c.exercise_id FROM session_checks c JOIN sessions s ON s.id=c.session_id WHERE s.owner_key = ? AND s.status!='cancelled'").bind(owner).all<CheckRow>(),
        db.prepare(`SELECT p.created_at,${coverFramingColumn('p')} FROM photos p WHERE p.id=? AND p.owner_key=?`).bind(coverKey(owner),owner).first<{created_at:string;cover_framing:string|null}>()
      ]);
      const mapped=sessions.results.map(r=>toSession(r,checks.results));
      return json({user:{email:identity.email,displayName:identity.displayName},coverVersion:cover?.created_at??null,coverFraming:readFraming(cover?.cover_framing),templates:templates.results.map(toTemplate),sessions:mapped,today:dateKey(),active:mapped.find(s=>s.status==='active')??null});
    }
    if(path==='/api/templates'&&method==='POST') {
      const raw=await body(req,500_000),draft=validateDraft(raw);await checkPhotoIds(db,draft,owner);
      const id=raw.newId===undefined?crypto.randomUUID():ensureId(raw.newId),now=new Date().toISOString();
      if(await db.prepare('SELECT id FROM templates WHERE id=?').bind(id).first())throw new HttpError(409,'Não foi possível criar esta ficha. Abra uma nova ficha.');
      const statement=db.prepare('INSERT INTO templates(id,name,color,groups_json,created_at,updated_at,owner_key) VALUES(?,?,?,?,?,?,?)')
        .bind(id,draft.name,draft.color,writeTemplate(draft),now,now,owner);
      await saveTemplate(db,statement,templateCoverMutation(db,id,owner,raw,now,true));
      return json({id},201);
    }
    const templateCover=path.match(templateCoverPath);
    if(templateCover&&method==='GET'){
      return photoResponse(await db.prepare('SELECT mime,data FROM photos WHERE id=? AND owner_key=?').bind(templateCoverKey(ensureId(templateCover[1])),owner).first<{mime:string;data:string}>());
    }
    const tpl=path.match(templatePath);
    if(tpl&&method==='PUT') {
      const id=ensureId(tpl[1]),raw=await body(req,500_000),draft=validateDraft(raw);await checkPhotoIds(db,draft,owner);
      const now=new Date().toISOString();
      const statement=db.prepare('UPDATE templates SET name=?, color=?, groups_json=?, updated_at=? WHERE id=? AND owner_key=? AND archived_at IS NULL')
        .bind(draft.name,draft.color,writeTemplate(draft),now,id,owner);
      const result=await saveTemplate(db,statement,templateCoverMutation(db,id,owner,raw,now,false));
      if(!result.meta.changes)throw new HttpError(404,'Ficha não encontrada.');
      return json({id});
    }
    if(tpl&&method==='DELETE') {
      const id=ensureId(tpl[1]);
      const result=await db.prepare('UPDATE templates SET archived_at=? WHERE id=? AND owner_key=? AND archived_at IS NULL').bind(new Date().toISOString(),id,owner).run();
      if(!result.meta.changes)throw new HttpError(404,'Ficha não encontrada.');
      return json({id});
    }
    if(path==='/api/sessions'&&method==='POST') {
      const {templateId}=await body(req),id=crypto.randomUUID(),now=new Date().toISOString();
      const tid=ensureId(templateId);
      // Insert from template atomically; the unique partial index guarantees only one active workout per account.
      const result=await db.prepare("INSERT OR IGNORE INTO sessions(id,template_id,name,color,groups_json,day,started_at,status,owner_key) SELECT ?,id,name,color,groups_json,?,?,'active',owner_key FROM templates WHERE id=? AND owner_key=? AND archived_at IS NULL")
        .bind(id,dateKey(),now,tid,owner).run();
      if(!result.meta.changes) {
        const active=await db.prepare("SELECT id FROM sessions WHERE owner_key=? AND status='active'").bind(owner).first<{id:string}>();
        if(active)throw new HttpError(409,'Já existe um treino em andamento. Retome ou finalize antes de começar outro.');
        throw new HttpError(404,'Ficha não encontrada.');
      }
      return json(await getSession(db,id,owner),201);
    }
    const record=path.match(sessionRecordPath);
    if(record&&method==='DELETE'){
      const id=ensureId(record[1]);
      // Delete legacy check rows and the completed session in one D1 transaction.
      // Both statements independently scope the deletion to the authenticated owner.
      const [,deleted]=await db.batch([
        db.prepare("DELETE FROM session_checks WHERE session_id IN (SELECT id FROM sessions WHERE id=? AND owner_key=? AND status='completed')").bind(id,owner),
        db.prepare("DELETE FROM sessions WHERE id=? AND owner_key=? AND status='completed'").bind(id,owner)
      ]);
      if(!(deleted as {meta:{changes?:number}}).meta.changes){
        const existing=await db.prepare('SELECT status FROM sessions WHERE id=? AND owner_key=?').bind(id,owner).first<{status:Session['status']}>();
        if(existing?.status==='active')throw new HttpError(409,'Finalize ou cancele o treino em andamento.');
        throw new HttpError(404,'Treino concluído não encontrado.');
      }
      return json({id});
    }
    const session=path.match(sessionPath);
    if(session&&method==='POST') {
      const id=ensureId(session[1]),action=session[2];
      const {workout,row}=await getSessionRecord(db,id,owner);
      if(workout.status!=='active')throw new HttpError(409,'Esse treino já foi encerrado.');
      if(action==='check') {
        const {exerciseId,checked,setNumber}=await body(req);
        const eid=ensureId(exerciseId);
        const group=workout.groups.find(g=>g.exercises.some(e=>e.id===eid)),exercise=group?.exercises.find(e=>e.id===eid);
        if(typeof checked!=='boolean'||!exercise)return invalid('Exercício inválido.');
        if(setNumber!==undefined&&(group?.name==='Cardio'||typeof setNumber!=='number'||!Number.isInteger(setNumber)||setNumber<1||setNumber>exercise.sets))return invalid('Série inválida.');
        // Compare-and-swap prevents concurrent devices from silently overwriting each other's checks.
        let current=workout,raw=row.groups_json;
        for(let attempt=0;attempt<5;attempt++){
          if(current.status!=='active')throw new HttpError(409,'Esse treino já foi encerrado.');
          const next=changeExerciseCheck(current,exercise,checked,setNumber as number|undefined);
          const payload=JSON.stringify({groups:next.groups,restSeconds:next.restSeconds,checked:next.checked,checkedSets:next.checkedSets});
          const result=await db.prepare("UPDATE sessions SET groups_json=? WHERE id=? AND owner_key=? AND status='active' AND groups_json=?").bind(payload,id,owner,raw).run();
          if(result.meta.changes)return json(next);
          const fresh=await getSessionRecord(db,id,owner);current=fresh.workout;raw=fresh.row.groups_json;
        }
        throw new HttpError(409,'O treino foi atualizado em outro dispositivo. Tente novamente.');
      } else {
        const result=await db.prepare("UPDATE sessions SET status=?,finished_at=? WHERE id=? AND owner_key=? AND status='active'").bind(action==='finish'?'completed':'cancelled',new Date().toISOString(),id,owner).run();
        if(!result.meta.changes)throw new HttpError(409,'Esse treino já foi encerrado.');
      }
      return json(await getSession(db,id,owner));
    }
    if(path==='/api/cover'&&method==='PUT') {
      const raw=await body(req,350_000),{mime,data}=validateImage(raw);
      const framing=raw.framing===undefined?DEFAULT_COVER_FRAMING:validateFraming(raw.framing);
      const version=new Date().toISOString();
      // A reserved non-UUID photo key separates cover images from exercise photos.
      // Identity comes exclusively from the authenticated session.
      await db.prepare('INSERT INTO photos(id,mime,data,created_at,owner_key) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET mime=excluded.mime,data=excluded.data,created_at=excluded.created_at WHERE photos.owner_key=excluded.owner_key')
        .bind(coverKey(owner),mime,raw.framing===undefined?data:encodeCover(data,framing),version,owner).run();
      return json({version,framing});
    }
    if(path==='/api/cover'&&method==='PATCH') {
      const raw=await body(req,2048),framing=validateFraming(raw.framing),encoded=JSON.stringify(framing);
      const version=str(raw.version,100,'Versão da imagem inválida.');
      const result=await db.prepare(`UPDATE photos SET data=${reframeSql} WHERE id=? AND owner_key=? AND created_at=?`).bind(encoded,encoded,coverKey(owner),owner,version).run();
      if(!result.meta.changes)throw new HttpError(409,'A imagem foi alterada. Recarregue o app e tente novamente.');
      return json({version,framing});
    }
    if(path==='/api/cover'&&method==='DELETE') {
      await db.prepare('DELETE FROM photos WHERE id=? AND owner_key=?').bind(coverKey(owner),owner).run();
      return json({version:null});
    }
    if(path==='/api/cover'&&method==='GET') {
      return photoResponse(await db.prepare('SELECT mime,data FROM photos WHERE id=? AND owner_key=?').bind(coverKey(owner),owner).first<{mime:string;data:string}>());
    }
    if(path==='/api/photos'&&method==='POST') {
      const {mime,data}=await imageBody(req);
      const id=crypto.randomUUID();await db.prepare('INSERT INTO photos(id,mime,data,created_at,owner_key) VALUES(?,?,?,?,?)').bind(id,mime,data,new Date().toISOString(),owner).run();return json({id},201);
    }
    const photo=path.match(photoPath);
    if(photo&&method==='GET') {
      const row=await db.prepare('SELECT mime,data FROM photos WHERE id=? AND owner_key=?').bind(ensureId(photo[1]),owner).first<{mime:string;data:string}>();
      return photoResponse(row);
    }
    return reject(404,'Operação não encontrada.');
  } catch(err) {
    if(err instanceof HttpError)return reject(err.status,err.message);
    console.error('Workout API failure',err instanceof Error?err.message:'unknown');
    return reject(500,'Não foi possível acessar os dados. Tente novamente ou confira a configuração do banco.');
  }
}
