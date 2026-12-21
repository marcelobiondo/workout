import {useEffect,useRef,useState,type CSSProperties,type FormEvent,type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {Button,Checkbox,Column,GlobalTheme,Grid,InlineNotification,Loading,Select,SelectItem,TextInput,Tile} from '@carbon/react';
import {Add,ArrowLeft,ArrowRight,Calendar,Checkmark,ChevronLeft,ChevronRight,Edit,Home,Image as ImageIcon,List, Moon,Sun,TrashCan,Copy,ArrowUp,ArrowDown} from '@carbon/react/icons';
import {api,uploadPhoto,uploadCover,prepareWorkoutCover} from './client.ts';
import {addDays,CATALOG,COLORS,dateKey,dayDiff,defaultWorkoutCover,exerciseCount,formatDay,labelDays,MUSCLES,newExercise,uid,weightLabel,type Bootstrap,type Draft,type Exercise,type Group,type Session,type Template} from './model.ts';
import './styles.scss';

type Page='today'|'templates'|'history'|'active'|'editor'|'detail';
const NAV=[{id:'today',title:'Hoje',Icon:Home},{id:'templates',title:'Fichas',Icon:List},{id:'history',title:'Histórico',Icon:Calendar}] as const;
const compactDay=(day:string)=>formatDay(day,{weekday:'short'}).replace('.','').replace('-feira','');
const groupsLabel=(groups:Group[])=>groups.map(g=>g.name).join(' · ');
const lastCompleted=(sessions:Session[],id?:string)=>sessions.find(s=>s.status==='completed'&&(!id||s.templateId===id));
const colorName=(i:number)=>['Azul','Verde','Roxo','Laranja','Rosa','Turquesa','Amarelo'][i];
const emptyDraft=(index:number):Draft=>({newId:uid(),name:'',color:COLORS[index%COLORS.length],groups:[]});

function Photo({exercise}:{exercise:Exercise}){
  const [broken,setBroken]=useState(false);
  useEffect(()=>setBroken(false),[exercise.photoId]);
  return <div className="exercise-photo">{exercise.photoId&&!broken?<img src={'/api/photos/'+exercise.photoId} alt={exercise.name} loading="lazy" onError={()=>setBroken(true)}/>:<ImageIcon size={24} aria-hidden="true"/>}</div>;
}
function IconButton({label,children,onClick,disabled=false,className=''}:{label:string;children:ReactNode;onClick:()=>void;disabled?:boolean;className?:string}){
  return <button type="button" title={label} aria-label={label} className={'icon-button '+className} disabled={disabled} onClick={onClick}>{children}</button>;
}
function Navigation({page,onNavigate,className}:{page:Page;onNavigate:(id:(typeof NAV)[number]['id'])=>void;className:string}){
  return <nav className={'app-nav '+className} aria-label="Navegação principal">{NAV.map(({id,title,Icon})=><button type="button" className={page===id?'nav-selected':''} key={id} aria-current={page===id?'page':undefined} onClick={()=>onNavigate(id)}><Icon size={24}/><span>{title}</span></button>)}</nav>;
}
function SectionHeading({children,action}:{children:ReactNode;action?:ReactNode}){
  return <div className="section-heading"><h2>{children}</h2>{action}</div>;
}
function StatusLabel({session}:{session:Session}){return <span className={'status '+session.status}>{session.status==='active'?'Em andamento':session.status==='completed'?'Concluído':'Cancelado'}</span>;}
function WorkoutCard({template,sessions,today,onStart,onEdit,extra,disabled}:{template:Template;sessions:Session[];today:string;onStart?:()=>void;onEdit?:()=>void;extra?:ReactNode;disabled?:boolean}){
  const last=lastCompleted(sessions,template.id);
  const count=exerciseCount(template.groups);
  return <Tile className="workout-card" style={{'--workout-color':template.color} as CSSProperties}>
    <div className="card-main">
      <div className="color-band"/>
      <div className="card-body">
        <div className="card-meta"><span className="muted">{labelDays(today,last?.day)}</span><span className="muted">{count} {count===1?'exercício':'exercícios'}</span></div>
        <h3>{template.name}</h3>
        <p className="muscle-label">{groupsLabel(template.groups)}</p>
      </div>
      {onStart&&<IconButton label={'Iniciar '+template.name} disabled={disabled} className="start-icon" onClick={onStart}><ArrowRight size={24}/></IconButton>}
      {onEdit&&<IconButton label={'Editar '+template.name} onClick={onEdit}><Edit size={22}/></IconButton>}
    </div>
    {extra&&<div className="card-actions">{extra}</div>}
  </Tile>;
}
function WeekStrip({today,sessions,onDay}:{today:string;sessions:Session[];onDay:(day:string)=>void}){
  const [offset,setOffset]=useState(0);
  const lastDay=addDays(today,-offset*7);
  const days=Array.from({length:7},(_,i)=>addDays(lastDay,i-6));
  return <section className="week">
    <SectionHeading action={<div className="inline-controls"><IconButton label="Sete dias anteriores" onClick={()=>setOffset(o=>o+1)}><ChevronLeft size={20}/></IconButton><IconButton label="Sete dias seguintes" disabled={offset===0} onClick={()=>setOffset(o=>Math.max(0,o-1))}><ChevronRight size={20}/></IconButton></div>}>{offset===0?'Últimos 7 dias':formatDay(days[0],{day:'numeric',month:'short'})+' – '+formatDay(lastDay,{day:'numeric',month:'short'})}</SectionHeading>
    <div className="week-grid">
      {days.map(day=>{
        const rows=sessions.filter(s=>s.day===day);
        const isToday=day===today;
        return <button key={day} className={'day-tile '+(isToday?'is-today':'')} onClick={()=>onDay(day)} aria-label={formatDay(day)+', '+rows.length+' treino(s)'} aria-current={isToday?'date':undefined}>
          <span className="week-day">{compactDay(day)}</span>
          <strong>{Number(day.slice(8))}</strong>
          <span className="dots" aria-hidden="true">{rows.length?rows.slice(0,3).map(s=><span key={s.id} className={'dot '+(s.status==='active'?'active-dot':'')} style={{background:s.color}}/>):<span className="empty-dot"/>}</span>
        </button>;
      })}
    </div>
    {offset>0&&<button className="text-action" onClick={()=>setOffset(0)}>Voltar para hoje</button>}
  </section>;
}
function SessionRow({session,open}:{session:Session;open:()=>void}){
  return <button className="session-row" onClick={open}>
    <span className="session-color" style={{background:session.color}}/>
    <div className="session-info"><strong>{session.name}</strong><span>{groupsLabel(session.groups)}</span></div>
    <StatusLabel session={session}/><ChevronRight size={18}/>
  </button>;
}
function History({today,sessions,chosen,onChoose,onOpen}:{today:string;sessions:Session[];chosen:string;onChoose:(d:string)=>void;onOpen:(s:Session)=>void}){
  const [month,setMonth]=useState(chosen.slice(0,7));
  useEffect(()=>setMonth(chosen.slice(0,7)),[chosen]);
  const first=month+'-01', start=new Date(first+'T12:00:00Z').getUTCDay();
  const currentDate=new Date(first+'T12:00:00Z');
  const days=new Date(Date.UTC(currentDate.getUTCFullYear(),currentDate.getUTCMonth()+1,0)).getUTCDate();
  const shift=(delta:number)=>{const d=new Date(first+'T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+delta);setMonth(d.toISOString().slice(0,7));};
  const monthCount=sessions.filter(s=>s.day.startsWith(month)&&s.status==='completed').length;
  return <>
    <div className="page-heading"><h1>Histórico</h1><p className="muted">Consulte as fichas executadas em cada dia.</p></div>
    <Grid fullWidth className="workspace-grid history-grid"><Column sm={4} md={8} lg={8} className="workspace-column">
    <section className="month">
      <div className="section-heading"><IconButton label="Mês anterior" onClick={()=>shift(-1)}><ChevronLeft/></IconButton><h2 className="month-title">{formatDay(first,{month:'long',year:'numeric'})}</h2><IconButton label="Próximo mês" onClick={()=>shift(1)} disabled={month>=today.slice(0,7)}><ChevronRight/></IconButton></div>
      <div className="month-grid">{['D','S','T','Q','Q','S','S'].map((d,i)=><span className="month-weekday" key={i}>{d}</span>)}
        {Array.from({length:start},(_,i)=><span key={'blank'+i}/>)}
        {Array.from({length:days},(_,i)=>{const day=addDays(first,i),rows=sessions.filter(s=>s.day===day);return <button className={'month-day '+(chosen===day?'selected':'')+(day===today?' today':'')} key={day} onClick={()=>onChoose(day)} disabled={day>today} aria-label={formatDay(day)+', '+rows.length+' treino(s)'} aria-pressed={chosen===day}><strong>{i+1}</strong><span className="dots">{rows.slice(0,4).map(r=><span key={r.id} className="dot" style={{background:r.color}}/>)}</span></button>;})}
      </div>
      <div className="month-footer"><span>{monthCount} {monthCount===1?'treino concluído':'treinos concluídos'}</span><button className="text-action" onClick={()=>onChoose(today)}>Hoje</button></div>
    </section>
    </Column><Column sm={4} md={8} lg={8} className="workspace-column history-detail">
    <SectionHeading>{formatDay(chosen,{weekday:'long',day:'numeric',month:'long'})}</SectionHeading>
    {sessions.filter(s=>s.day===chosen).length?sessions.filter(s=>s.day===chosen).map(s=><SessionRow key={s.id} session={s} open={()=>onOpen(s)}/>):<Tile className="empty-state"><Calendar size={24}/><h3>Nenhum treino registrado</h3><p>Os treinos iniciados neste dia aparecerão aqui.</p></Tile>}
    </Column></Grid>
  </>;
}
function ExerciseList({session,interactive,busy,onCheck}:{session:Session;interactive:boolean;busy:boolean;onCheck?:(ex:Exercise,val:boolean)=>void}){
  return <>{session.groups.map(group=><section className="exercise-group" key={group.id}><SectionHeading>{group.name}<span className="count-label"> {group.exercises.length}</span></SectionHeading>
    {group.exercises.map(ex=>{const checked=session.checked.includes(ex.id);return <Tile key={ex.id} className={'exercise-row '+(checked?'is-done':'')}><Photo exercise={ex}/><div className="exercise-info"><strong>{ex.name}</strong>{group.name==='Cardio'?<span className="muted">Duração</span>:<span className="muted">{ex.sets} {ex.sets===1?'série':'séries'} · {ex.reps} reps</span>}</div><div className="exercise-target"><strong>{group.name==='Cardio'?`${ex.durationMinutes??0} min`:weightLabel(ex.weight)}</strong>{interactive?<Checkbox id={'check-'+ex.id} labelText={'Concluir '+ex.name} hideLabel checked={checked} disabled={busy} onChange={(_,data)=>onCheck?.(ex,data.checked)}/>:<span title={checked?'Marcado como realizado':'Não marcado'} className={'read-check '+(checked?'complete':'')}>{checked?<Checkmark size={20}/>:<span className="unchecked-circle"/>}</span>}</div></Tile>;})}</section>)}</>;
}
function Active({session,busy,onCheck,onFinish,onCancel}:{session:Session;busy:boolean;onCheck:(ex:Exercise,val:boolean)=>void;onFinish:()=>void;onCancel:()=>void}){
  const total=exerciseCount(session.groups),done=session.checked.length,percent=total?100*done/total:0;
  return <>
    <div className="active-layout">
    <Tile className="progress-tile"><div className="progress-heading"><span>Exercícios realizados</span><strong>{done}/{total}</strong></div><div className="progress-track" role="progressbar" aria-label="Exercícios realizados" aria-valuenow={done} aria-valuemax={total} aria-valuemin={0}><span style={{width:percent+'%'}}/></div></Tile>
    <div className="active-exercises"><ExerciseList session={session} interactive busy={busy} onCheck={onCheck}/></div>
    <div className="finish-actions"><Button className="wide-button" disabled={busy} renderIcon={Checkmark} onClick={()=>{if(done===total||window.confirm(`Você marcou ${done} de ${total} exercícios. Concluir mesmo assim?`))onFinish();}}>Concluir treino</Button><Button kind="secondary" className="wide-button" disabled={busy} onClick={()=>{if(window.confirm('Cancelar este treino? Ele não aparecerá no histórico.'))onCancel();}}>Cancelar treino</Button></div>
    </div>
  </>;
}
type EditorCover={id:string;version:string}|null;
const templateCoverUrl=(id:string,version:string)=>'/api/templates/'+id+'/cover?v='+encodeURIComponent(version);
function WorkoutCoverImage({src,fallback,className}:{src:string;fallback:string;className:string}){
  return <img key={src} className={className} src={src} alt="" onError={e=>{if(!e.currentTarget.src.endsWith(fallback))e.currentTarget.src=fallback;}}/>;
}
function WorkoutHero({session,back}:{session:Session;back:()=>void}){
  const fallback=defaultWorkoutCover(session.templateId);
  return <section className="today-hero workout-hero" aria-label="Treino em andamento">
    <WorkoutCoverImage className="hero-photo" src={session.coverVersion?templateCoverUrl(session.templateId,session.coverVersion):fallback} fallback={fallback}/>
    <div className="hero-inner">
      <div className="workout-hero-controls"><IconButton label="Voltar" onClick={back}><ArrowLeft size={22}/></IconButton><StatusLabel session={session}/></div>
      <div className="page-heading today-heading"><h1>{session.name}</h1><p className="muted">{groupsLabel(session.groups)}</p></div>
    </div>
  </section>;
}
function DraftEditor({initial,initialCover,templates,editId,busy,onSave,onBack}:{initial:Draft;initialCover:EditorCover;templates:Template[];editId:string|null;busy:boolean;onSave:(d:Draft)=>void;onBack:()=>void}){
  const [draft,setDraft]=useState<Draft>(()=>structuredClone(initial));
  const [groupChoice,setGroupChoice]=useState('');
  const [picking,setPicking]=useState<string|null>(null);
  const [error,setError]=useState('');
  const [upload,setUpload]=useState<string|null>(null);
  const coverInput=useRef<HTMLInputElement>(null);
  const fallback=defaultWorkoutCover(editId??draft.newId??'');
  const customCover=typeof draft.coverChange==='string'||(draft.coverChange===undefined&&!!initialCover);
  const coverSrc=typeof draft.coverChange==='string'?'data:image/jpeg;base64,'+draft.coverChange:customCover&&initialCover?templateCoverUrl(initialCover.id,initialCover.version):fallback;
  const dirty=JSON.stringify(draft)!==JSON.stringify(initial);
  const patchGroup=(id:string,fn:(g:Group)=>Group)=>setDraft(d=>({...d,groups:d.groups.map(g=>g.id===id?fn(g):g)}));
  const patchExercise=(gid:string,eid:string,patch:Partial<Exercise>)=>patchGroup(gid,g=>({...g,exercises:g.exercises.map(e=>e.id===eid?{...e,...patch}:e)}));
  const move=<T,>(items:T[],i:number,delta:number)=>{const result=[...items],j=i+delta;if(j<0||j>=result.length)return result;[result[i],result[j]]=[result[j],result[i]];return result;};
  const addExercise=(gid:string,name:string)=> {
    const saved=templates.flatMap(t=>t.groups.flatMap(g=>g.exercises)).find(e=>e.name.toLowerCase()===name.toLowerCase());
    patchGroup(gid,g=>({...g,exercises:[...g.exercises,{...newExercise(name,g.name),...(saved?.photoId?{photoId:saved.photoId}:{})}]}));setPicking(null);
  };
  const save=(e:FormEvent)=>{e.preventDefault();setError('');if(!draft.name.trim()||!draft.groups.length||draft.groups.some(g=>!g.exercises.length||g.exercises.some(e=>!e.name.trim()||(g.name==='Cardio'?(!Number.isInteger(e.durationMinutes)||(e.durationMinutes??0)<1||(e.durationMinutes??0)>1440):(!e.reps.trim()||!Number.isInteger(e.sets)||e.sets<1))))){setError('Informe o nome, adicione exercícios a todos os grupos e preencha séries e repetições ou a duração do cardio.');return;}onSave(draft);};
  return <form onSubmit={save}>
    <div className="subnav"><IconButton label="Voltar" onClick={()=>{if(!dirty||window.confirm('Descartar alterações não salvas?'))onBack();}}><ArrowLeft/></IconButton></div>
    <div className="page-heading"><h1>{editId?'Editar ficha':'Nova ficha'}</h1><p className="muted">Monte seu treino do seu jeito.</p></div>
    {error&&<InlineNotification kind="error" title={error} lowContrast onCloseButtonClick={()=>setError('')}/>}
    <TextInput id="workout-name" labelText="Nome da ficha" placeholder="Ex.: Treino A" maxLength={80} required value={draft.name} onChange={e=>setDraft(d=>({...d,name:e.target.value}))}/>
    <div className="editor-cover">
      <span className="field-label">Foto de capa</span>
      <div className="editor-cover-preview">
        <WorkoutCoverImage src={coverSrc} fallback={fallback} className="editor-cover-image"/>
        <div className="editor-cover-actions">
          <input ref={coverInput} type="file" accept="image/*" hidden onChange={async e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(!file)return;setUpload('cover');setError('');try{const encoded=await prepareWorkoutCover(file);setDraft(d=>({...d,coverChange:encoded}));}catch(err){setError((err as Error).message);}finally{setUpload(null);}}}/>
          {customCover&&<button type="button" className="hero-photo-button" disabled={busy||!!upload} onClick={()=>setDraft(d=>({...d,coverChange:null}))}>Restaurar padrão</button>}
          <button type="button" className="hero-photo-button" disabled={busy||!!upload} onClick={()=>coverInput.current?.click()}><ImageIcon size={18}/>{upload==='cover'?'Processando…':customCover?'Trocar foto':'Adicionar foto'}</button>
        </div>
      </div>
    </div>
    <div className="color-picker"><span className="field-label">Cor no calendário</span><div className="swatches">{COLORS.map((color,i)=><button type="button" key={color} aria-label={colorName(i)} aria-pressed={draft.color===color} className={'swatch '+(draft.color===color?'selected':'')} style={{background:color}} onClick={()=>setDraft(d=>({...d,color}))}>{draft.color===color&&<Checkmark size={18}/>}</button>)}</div></div>
    {draft.groups.map((group,gi)=><section key={group.id} className="editor-group">
      <SectionHeading action={<div className="inline-controls"><IconButton label={'Mover '+group.name+' para cima'} onClick={()=>setDraft(d=>({...d,groups:move(d.groups,gi,-1)}))} disabled={gi===0}><ArrowUp/></IconButton><IconButton label={'Mover '+group.name+' para baixo'} onClick={()=>setDraft(d=>({...d,groups:move(d.groups,gi,1)}))} disabled={gi===draft.groups.length-1}><ArrowDown/></IconButton><IconButton label={'Remover '+group.name} onClick={()=>{if(!group.exercises.length||window.confirm('Remover este grupo e seus exercícios da ficha?'))setDraft(d=>({...d,groups:d.groups.filter(g=>g.id!==group.id)}));}}><TrashCan/></IconButton></div>}>{group.name}</SectionHeading>
      <div className="editor-exercises">{group.exercises.map((ex,ei)=><Tile className="editor-exercise" key={ex.id}>
        <div className="editor-exercise-top"><Photo exercise={ex}/><TextInput id={'exercise-'+ex.id} labelText="Exercício" maxLength={100} required value={ex.name} placeholder="Nome do exercício" onChange={e=>patchExercise(group.id,ex.id,{name:e.target.value})}/><IconButton label={'Remover '+(ex.name||'exercício')} onClick={()=>patchGroup(group.id,g=>({...g,exercises:g.exercises.filter(x=>x.id!==ex.id)}))}><TrashCan/></IconButton></div>
        {group.name==='Cardio'?<div className="editor-fields cardio-fields"><TextInput id={'duration-'+ex.id} labelText="Duração (min)" type="number" inputMode="numeric" min="1" max="1440" step="1" required value={ex.durationMinutes||''} placeholder="Ex.: 20" onChange={e=>patchExercise(group.id,ex.id,{durationMinutes:Number(e.target.value)})}/></div>:<div className="editor-fields">
          <TextInput id={'weight-'+ex.id} labelText="Carga (kg)" type="number" min="0" max="10000" step="0.25" placeholder="Sem carga" value={ex.weight??''} onChange={e=>patchExercise(group.id,ex.id,{weight:e.target.value===''?null:Number(e.target.value)})}/>
          <TextInput id={'sets-'+ex.id} labelText="Séries" type="number" min="1" max="100" required value={ex.sets||''} onChange={e=>patchExercise(group.id,ex.id,{sets:Number(e.target.value)})}/>
          <TextInput id={'reps-'+ex.id} labelText="Repetições" maxLength={24} placeholder="Ex.: 12 ou 8–12" required value={ex.reps} onChange={e=>patchExercise(group.id,ex.id,{reps:e.target.value})}/>
        </div>}
        <div className="editor-tools"><label className="upload-label"><ImageIcon size={17}/>{upload===ex.id?'Enviando…':ex.photoId?'Trocar imagem':'Adicionar imagem'}<input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" disabled={!!upload||busy} onChange={async e=>{const file=e.target.files?.[0];if(!file)return;setUpload(ex.id);setError('');try{patchExercise(group.id,ex.id,{photoId:await uploadPhoto(file)});}catch(err){setError((err as Error).message);}finally{setUpload(null);}}}/></label>
          {ex.photoId&&<button type="button" className="text-action" onClick={()=>patchExercise(group.id,ex.id,{photoId:undefined})}>Remover imagem</button>}
          <div className="inline-controls"><IconButton label="Mover exercício para cima" disabled={ei===0} onClick={()=>patchGroup(group.id,g=>({...g,exercises:move(g.exercises,ei,-1)}))}><ArrowUp/></IconButton><IconButton label="Mover exercício para baixo" disabled={ei===group.exercises.length-1} onClick={()=>patchGroup(group.id,g=>({...g,exercises:move(g.exercises,ei,1)}))}><ArrowDown/></IconButton></div>
        </div>
      </Tile>)}</div>
      {picking===group.id?<div className="picker"><Select id={'catalog-'+group.id} labelText="Escolha um exercício" value="" onChange={e=>{if(e.target.value)addExercise(group.id,e.target.value==='__custom'?'':e.target.value);}}><SelectItem value="" text="Selecione"/>{[...new Set([...(CATALOG[group.name]||[]),...templates.flatMap(t=>t.groups.filter(g=>g.name===group.name).flatMap(g=>g.exercises.map(e=>e.name)))])].map(name=><SelectItem key={name} value={name} text={name}/>)}<SelectItem value="__custom" text="+ Outro exercício"/></Select><Button type="button" kind="ghost" size="sm" onClick={()=>setPicking(null)}>Cancelar</Button></div>:<Button type="button" kind="ghost" size="sm" renderIcon={Add} onClick={()=>setPicking(group.id)}>Adicionar exercício</Button>}
    </section>)}
    <div className="add-group">
      <Select id="add-group" labelText="Grupo de exercícios" value={groupChoice} onChange={e=>setGroupChoice(e.target.value)}><SelectItem value="" text="Selecione um grupo"/>{MUSCLES.filter(g=>!draft.groups.some(x=>x.name===g)).map(g=><SelectItem key={g} value={g} text={g}/>)}</Select>
      <Button type="button" kind="tertiary" renderIcon={Add} disabled={!groupChoice} onClick={()=>{setDraft(d=>({...d,groups:[...d.groups,{id:uid(),name:groupChoice,exercises:[]}]}));setGroupChoice('');}}>Adicionar</Button>
    </div>
    <Button className="wide-button" type="submit" renderIcon={Checkmark} disabled={busy||!!upload}>{busy?'Salvando…':'Salvar ficha'}</Button>
  </form>;
}
const DEFAULT_COVER='/gym-cover.jpg';
function TodayHero({today,user,version,onVersion,onLogout}:{today:string;user:Bootstrap['user'];version:string|null;onVersion:(version:string|null)=>void;onLogout:()=>void}){
  const input=useRef<HTMLInputElement>(null);
  const [uploading,setUploading]=useState(false);
  const [error,setError]=useState('');
  const [failedVersion,setFailedVersion]=useState<string|null>(null);
  const custom=!!version&&failedVersion!==version;
  const change=async(file:File)=>{
    setUploading(true);setError('');
    try{const result=await uploadCover(file);setFailedVersion(null);onVersion(result.version);}
    catch(err){setError((err as Error).message);}
    finally{setUploading(false);}
  };
  const restore=async()=>{
    setUploading(true);setError('');
    try{await api.resetCover();onVersion(null);setFailedVersion(null);}
    catch(err){setError((err as Error).message);}
    finally{setUploading(false);}
  };
  return <section className="today-hero" aria-label="Saudação e foto de capa">
    <img className="hero-photo" src={custom?'/api/cover?v='+encodeURIComponent(version!):DEFAULT_COVER} alt="" onError={()=>{if(custom)setFailedVersion(version);}}/>
    <div className="hero-inner">
      <div className="hero-photo-actions" aria-busy={uploading}>
        <input ref={input} type="file" accept="image/*" hidden onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file&&!uploading)void change(file);}}/>
        {version&&<button type="button" className="hero-photo-button" disabled={uploading} onClick={()=>void restore()}>Restaurar padrão</button>}
        <button type="button" className="hero-photo-button" disabled={uploading} onClick={()=>input.current?.click()}><ImageIcon size={18}/>{uploading?'Salvando…':'Trocar foto'}</button>
      </div>
      <div className="page-heading today-heading">
        <p className="eyebrow">{formatDay(today,{weekday:'long',day:'numeric',month:'long'})}</p>
        <h1>Bora treinar{user?.displayName?", "+user.displayName:""}!</h1>
        {user&&<p className="muted account-line">{user.email} · <button type="button" className="text-action" onClick={onLogout}>Sair</button></p>}
        {error&&<p className="hero-error" role="alert">{error}</p>}
      </div>
    </div>
  </section>;
}
function App(){
  const [theme,setTheme]=useState<'g100'|'g10'>(()=>localStorage.getItem('workout-theme')==='g10'?'g10':'g100');
  const [data,setData]=useState<Bootstrap|null>(null),[initialLoading,setInitialLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [page,setPage]=useState<Page>('today');
  const [atTop,setAtTop]=useState(()=>window.scrollY<=2);
  useEffect(()=>{
    const onScroll=()=>setAtTop(window.scrollY<=2);
    onScroll();window.addEventListener('scroll',onScroll,{passive:true});
    return()=>window.removeEventListener('scroll',onScroll);
  },[]);
  const [day,setDay]=useState(dateKey()),[detailId,setDetailId]=useState<string|null>(null);
  const [editId,setEditId]=useState<string|null>(null),[initialDraft,setInitialDraft]=useState<Draft>(emptyDraft(0));
  const [editorKey,setEditorKey]=useState(0);
  const [initialCover,setInitialCover]=useState<EditorCover>(null);
  const [localToday,setLocalToday]=useState(dateKey());
  useEffect(()=>{localStorage.setItem('workout-theme',theme);document.documentElement.dataset.theme=theme;},[theme]);
  const load=async()=>{const result=await api.load();setData(result);setLocalToday(result.today);return result;};
  const retry=()=>{setInitialLoading(true);setError('');load().catch(e=>setError(e.message)).finally(()=>setInitialLoading(false));};
  useEffect(()=>{const restore=(event:PageTransitionEvent)=>{if(event.persisted)window.location.reload();};window.addEventListener('pageshow',restore);return()=>window.removeEventListener('pageshow',restore);},[]);
  useEffect(()=>{retry();const tick=()=>setLocalToday(dateKey());const timer=window.setInterval(tick,30000);document.addEventListener('visibilitychange',tick);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick);};},[]);
  const today=localToday;
  const showTodayHero=page==='today'&&!!data&&!initialLoading;
  const showWorkoutHero=page==='active'&&!!data?.active&&!initialLoading;
  const showHero=showTodayHero||showWorkoutHero;
  const overHero=showHero&&atTop;
  useEffect(()=>{
    document.querySelector('meta[name=theme-color]')?.setAttribute('content',overHero||theme==='g100'?'#161616':'#f4f4f4');
  },[theme,overHero]);
  const perform=async(fn:()=>Promise<void>)=>{if(busy)return;setBusy(true);setError('');try{await fn();}catch(err){setError((err as Error).message);}finally{setBusy(false);}};
  const go=(next:Page)=>{setError('');setPage(next);window.scrollTo({top:0,behavior:'auto'});setAtTop(window.scrollY<=2);};
  const edit=(template?:Template,copy=false)=>{
    setInitialDraft(template?{name:copy?template.name+' (cópia)':template.name,color:template.color,groups:structuredClone(template.groups),...(copy?{newId:uid(),...(template.coverVersion?{copyCoverFrom:template.id}:{})}:{})}:emptyDraft(data?.templates.length||0));
    setInitialCover(template?.coverVersion?{id:template.id,version:template.coverVersion}:null);
    setEditId(copy?null:template?.id||null);setEditorKey(k=>k+1);go('editor');
  };
  const open=(session:Session)=>{if(session.status==='active'){go('active');}else{setDetailId(session.id);go('detail');}};
  const chooseDay=(d:string)=>{setDay(d);go('history');};
  const start=(template:Template)=>perform(async()=>{if(data?.active){go('active');return;}const active=await api.start(template.id);setData(d=>d?{...d,active,sessions:[active,...d.sessions]}:d);go('active');});
  const updateSession=(s:Session)=>setData(d=>d?{...d,active:s.status==='active'?s:null,sessions:s.status==='cancelled'?d.sessions.filter(x=>x.id!==s.id):d.sessions.map(x=>x.id===s.id?s:x)}:d);
  const onCheck=(ex:Exercise,val:boolean)=>perform(async()=>{if(data?.active)updateSession(await api.check(data.active.id,ex.id,val));});
  const finish=()=>perform(async()=>{if(!data?.active)return;const s=await api.finish(data.active.id);updateSession(s);setDay(s.day);go('history');});
  const cancel=()=>perform(async()=>{if(!data?.active)return;updateSession(await api.cancel(data.active.id));go('today');});
  const active=data?.active;
  const detail=data?.sessions.find(s=>s.id===detailId);
  const last=data?lastCompleted(data.sessions):undefined;
  const activePage=page==='editor'||page==='detail'||page==='active';
  const navigate=(id:(typeof NAV)[number]['id'])=>{if(id==='history')setDay(today);go(id);};
  const header=<header className={'app-header'+(overHero?' header-over-hero':'')}><div className="header-inner"><button className="wordmark" onClick={()=>{if(page!=='editor'||window.confirm('Sair da edição?'))go('today');}} aria-label="Workout, início"><span className="brand-mark"><span/><span/><span/></span>workout<span className="brand-period">.</span></button>{!activePage&&<Navigation page={page} onNavigate={navigate} className="desktop-nav"/>}<IconButton label={theme==='g100'?'Ativar modo claro':'Ativar modo escuro'} onClick={()=>setTheme(t=>t==='g100'?'g10':'g100')}>{theme==='g100'?<Sun size={22}/>:<Moon size={22}/>}</IconButton></div></header>;
  return <GlobalTheme theme={theme}><div className="app-shell">
    {header}
    <main className={'main-content page-'+page+(activePage?' without-bottom-nav':'')+(showTodayHero?' today-with-hero':showWorkoutHero?' active-with-hero':'')} aria-busy={busy||initialLoading}>
      {showTodayHero&&data&&<TodayHero key={data.user?.email} today={today} user={data.user} version={data.coverVersion??null} onVersion={version=>setData(d=>d?{...d,coverVersion:version}:d)} onLogout={()=>{if(window.confirm('Sair do Workout?')){setData(null);window.location.assign('/cdn-cgi/access/logout');}}}/>}
      {showWorkoutHero&&active&&<WorkoutHero session={active} back={()=>go('today')}/>}
      <div className={showTodayHero?'main-content today-body':showWorkoutHero?'main-content without-bottom-nav active-body':undefined}>
      {error&&<div className="message"><InlineNotification kind="error" title={error} lowContrast onCloseButtonClick={()=>setError('')}/></div>}
      {initialLoading?<div className="loading-state"><Loading withOverlay={false} description="Carregando treinos"/></div>:!data?<Tile className="empty-state"><h2>Não foi possível carregar o Workout</h2><p>Verifique a autenticação e sua conexão.</p><Button onClick={retry}>Tentar novamente</Button></Tile>:<>
        {page==='today'&&<>
          <Grid fullWidth className="workspace-grid today-grid">
          <Column sm={4} md={8} lg={6} className="workspace-column today-overview">
          <WeekStrip today={today} sessions={data.sessions} onDay={chooseDay}/>
          {last&&<div className="last-session"><span className="dot" style={{background:last.color}}/> <span>Último treino: <strong>{last.name}</strong> · {labelDays(today,last.day)}</span></div>}
          {active&&<Tile className="resume-tile"><div><StatusLabel session={active}/><h3>{active.name}</h3><p>{active.checked.length} de {exerciseCount(active.groups)} exercícios</p></div><Button kind="primary" size="md" renderIcon={ArrowRight} onClick={()=>go('active')}>Retomar</Button></Tile>}
          </Column><Column sm={4} md={8} lg={10} className="workspace-column today-workouts">
          <SectionHeading action={<IconButton label="Nova ficha" onClick={()=>edit()}><Add size={24}/></IconButton>}>O que vamos treinar hoje?</SectionHeading>
          {data.templates.length?<div className="workout-grid today-cards">{data.templates.map(t=><WorkoutCard key={t.id} template={t} sessions={data.sessions} today={today} onStart={()=>start(t)} disabled={busy||!!active}/>)}</div>:<Tile className="empty-state"><List size={32}/><h3>Crie sua primeira ficha</h3><p>Escolha os grupos, exercícios, cargas, repetições ou duração.</p><Button renderIcon={Add} onClick={()=>edit()}>Criar ficha</Button></Tile>}
          </Column></Grid>
        </>}
        {page==='templates'&&<>
          <div className="page-heading heading-with-button"><div><h1>Minhas fichas</h1><p className="muted">{data.templates.length} {data.templates.length===1?'ficha':'fichas'}</p></div><Button size="md" renderIcon={Add} onClick={()=>edit()}>Nova ficha</Button></div>
          {data.templates.length?<div className="workout-grid template-cards">{data.templates.map(t=><WorkoutCard key={t.id} template={t} sessions={data.sessions} today={today} onEdit={()=>edit(t)} extra={<><Button kind="ghost" size="sm" renderIcon={Copy} onClick={()=>edit(t,true)}>Duplicar</Button><Button kind="danger--ghost" size="sm" renderIcon={TrashCan} disabled={busy} onClick={()=>{if(window.confirm('Arquivar esta ficha? Seus treinos anteriores serão mantidos.'))perform(async()=>{await api.remove(t.id);await load();});}}>Arquivar</Button></>}/>)}</div>:<Tile className="empty-state"><h3>Nenhuma ficha cadastrada</h3><Button renderIcon={Add} onClick={()=>edit()}>Criar ficha</Button></Tile>}
        </>}
        {page==='editor'&&<DraftEditor key={editorKey} initial={initialDraft} initialCover={initialCover} templates={data.templates} editId={editId} busy={busy} onBack={()=>go('templates')} onSave={draft=>perform(async()=>{await api.save(draft,editId||undefined);await load();go('templates');})}/>}
        {page==='history'&&<History today={today} sessions={data.sessions} chosen={day} onChoose={setDay} onOpen={open}/>}
        {page==='active'&&active&&<Active session={active} busy={busy} onCheck={onCheck} onFinish={finish} onCancel={cancel}/>}
        {page==='active'&&!active&&<Tile className="empty-state"><h3>Nenhum treino em andamento</h3><Button onClick={()=>go('today')}>Voltar para hoje</Button></Tile>}
        {page==='detail'&&detail&&<><div className="subnav"><IconButton label="Voltar ao histórico" onClick={()=>go('history')}><ArrowLeft/></IconButton><StatusLabel session={detail}/></div><div className="page-heading"><p className="eyebrow">{formatDay(detail.day)}</p><h1>{detail.name}</h1><p className="muted">{detail.checked.length} de {exerciseCount(detail.groups)} exercícios marcados</p></div><ExerciseList session={detail} interactive={false} busy={false}/></>}
      </>}
      </div>
    </main>
    {!activePage&&<Navigation page={page} onNavigate={navigate} className="bottom-nav"/>}
  </div></GlobalTheme>;
}
createRoot(document.getElementById('root')!).render(<App/>);
if('serviceWorker'in navigator&&import.meta.env.PROD)window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
