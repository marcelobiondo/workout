import {useEffect,useRef,useState,type CSSProperties,type FormEvent,type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {Button,Checkbox,Column,GlobalTheme,Grid,InlineNotification,Loading,Select,SelectItem,TextInput,Tile} from '@carbon/react';
import {Add,ArrowLeft,ArrowRight,Calendar,Checkmark,ChevronLeft,ChevronRight,Edit,Home,Image as ImageIcon,List, Menu,TrashCan,Copy,ArrowUp,ArrowDown,Crop} from '@carbon/react/icons';
import {api,uploadPhoto,prepareWorkoutCover} from './client.ts';
import {addDays,CATALOG,COLORS,dateKey,DEFAULT_REST_SECONDS,MAX_REST_SECONDS,dayDiff,defaultWorkoutCover,exerciseCount,formatDay,labelDays,MUSCLES,newExercise,uid,weightLabel,type Bootstrap,type Draft,type Exercise,type Group,type Session,type Template} from './model.ts';
import './styles.scss';
import {DEFAULT_COVER_FRAMING,type CoverFraming} from './cover-framing.ts';
import {CoverFramingDialog} from './design-system/CoverFramingDialog.tsx';
import {WorkoutColorPicker} from './design-system/WorkoutColorPicker.tsx';
import {clearRestTimer} from './design-system/RestTimer.tsx';
import {SettingsDrawer,homeCoverUrl,DEFAULT_HOME_COVER} from './design-system/SettingsDrawer.tsx';
import {useLaunchMotion} from './design-system/useLaunchMotion.ts';
import {WorkoutCompletion} from './design-system/WorkoutCompletion.tsx';
import {durationLabel,sessionSummary} from './session-summary.ts';
import {DeleteSessionDialog} from './design-system/DeleteSessionDialog.tsx';

import {Active,ExerciseList,History,IconButton,lastCompleted,NAV,Navigation,Photo,SectionHeading,StatusLabel,templateCoverUrl,WeekStrip,WorkoutCard,WorkoutCoverImage,WorkoutHero,type Page} from './design-system/patterns.tsx';

type EditorCover={id:string;version:string;framing?:CoverFraming}|null;
const emptyDraft=(index:number):Draft=>({newId:uid(),name:'',color:COLORS[index%COLORS.length],groups:[],restSeconds:DEFAULT_REST_SECONDS});

function DraftEditor({initial,initialCover,templates,editId,busy,onSave,onBack}:{initial:Draft;initialCover:EditorCover;templates:Template[];editId:string|null;busy:boolean;onSave:(d:Draft)=>void;onBack:()=>void}){
  const [draft,setDraft]=useState<Draft>(()=>structuredClone(initial));
  const [restInput,setRestInput]=useState(String(initial.restSeconds??DEFAULT_REST_SECONDS));
  const [groupChoice,setGroupChoice]=useState('');
  const [picking,setPicking]=useState<string|null>(null);
  const [error,setError]=useState('');
  const [upload,setUpload]=useState<string|null>(null);
  const coverInput=useRef<HTMLInputElement>(null);
  const [coverAdjust,setCoverAdjust]=useState<{src:string;encoded?:string;initial?:CoverFraming}|null>(null);
  const chooseCover=async(file:File)=>{
    setUpload('cover');setError('');
    try{const encoded=await prepareWorkoutCover(file);setCoverAdjust({src:'data:image/jpeg;base64,'+encoded,encoded,initial:DEFAULT_COVER_FRAMING});}
    catch(err){setError((err as Error).message);}
    finally{setUpload(null);}
  };
  const fallback=defaultWorkoutCover(editId??draft.newId??'');
  const customCover=typeof draft.coverChange==='string'||(draft.coverChange===undefined&&!!initialCover);
  const coverSrc=typeof draft.coverChange==='string'?'data:image/jpeg;base64,'+draft.coverChange:customCover&&initialCover?templateCoverUrl(initialCover.id,initialCover.version):fallback;
  const coverFraming=customCover?(draft.coverFraming??initialCover?.framing??DEFAULT_COVER_FRAMING):DEFAULT_COVER_FRAMING;
  const dirty=JSON.stringify(draft)!==JSON.stringify(initial)||restInput!==String(initial.restSeconds??DEFAULT_REST_SECONDS);
  const patchGroup=(id:string,fn:(g:Group)=>Group)=>setDraft(d=>({...d,groups:d.groups.map(g=>g.id===id?fn(g):g)}));
  const patchExercise=(gid:string,eid:string,patch:Partial<Exercise>)=>patchGroup(gid,g=>({...g,exercises:g.exercises.map(e=>e.id===eid?{...e,...patch}:e)}));
  const move=<T,>(items:T[],i:number,delta:number)=>{const result=[...items],j=i+delta;if(j<0||j>=result.length)return result;[result[i],result[j]]=[result[j],result[i]];return result;};
  const addExercise=(gid:string,name:string)=> {
    const saved=templates.flatMap(t=>t.groups.flatMap(g=>g.exercises)).find(e=>e.name.toLowerCase()===name.toLowerCase());
    patchGroup(gid,g=>({...g,exercises:[...g.exercises,{...newExercise(name,g.name),...(saved?.photoId?{photoId:saved.photoId}:{})}]}));setPicking(null);
  };
  const save=(e:FormEvent)=>{e.preventDefault();setError('');if(!draft.name.trim()||!draft.groups.length||draft.groups.some(g=>!g.exercises.length||g.exercises.some(e=>!e.name.trim()||(g.name==='Cardio'?(!Number.isInteger(e.durationMinutes)||(e.durationMinutes??0)<1||(e.durationMinutes??0)>1440):(!e.reps.trim()||!Number.isInteger(e.sets)||e.sets<1))))){setError('Informe o nome, adicione exercícios a todos os grupos e preencha séries e repetições ou a duração do cardio.');return;}onSave({...draft,restSeconds:Number(restInput)});};
  return <form onSubmit={save}>
    <div className="subnav"><IconButton label="Voltar" onClick={()=>{if(!dirty||window.confirm('Descartar alterações não salvas?'))onBack();}}><ArrowLeft/></IconButton></div>
    <div className="page-heading"><h1>{editId?'Editar ficha':'Nova ficha'}</h1><p className="muted">Monte seu treino do seu jeito.</p></div>
    {error&&<InlineNotification kind="error" title={error} lowContrast onCloseButtonClick={()=>setError('')}/>}
    <TextInput id="workout-name" labelText="Nome da ficha" placeholder="Ex.: Treino A" maxLength={80} required value={draft.name} onChange={e=>setDraft(d=>({...d,name:e.target.value}))}/>
    <div className="editor-cover">
      <span className="field-label">Foto de capa</span>
      <div className="editor-cover-preview">
        <WorkoutCoverImage src={coverSrc} fallback={fallback} className="editor-cover-image" framing={coverFraming}/>
      </div>
      <div className="editor-cover-controls">
        <input ref={coverInput} type="file" accept="image/*" hidden onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void chooseCover(file);}}/>
        <Button size="md" kind="secondary" type="button" renderIcon={ImageIcon} disabled={busy||!!upload} onClick={()=>coverInput.current?.click()}>{upload==='cover'?'Processando…':customCover?'Trocar foto':'Adicionar foto'}</Button>
        {customCover&&<Button size="md" kind="secondary" type="button" renderIcon={Crop} disabled={busy||!!upload} onClick={()=>setCoverAdjust({src:coverSrc,initial:coverFraming})}>Reposicionar</Button>}
        {customCover&&<Button size="md" kind="ghost" type="button" disabled={busy||!!upload} onClick={()=>setDraft(d=>({...d,coverChange:null,coverFraming:undefined}))}>Restaurar padrão</Button>}
      </div>
      {coverAdjust&&<CoverFramingDialog src={coverAdjust.src} initial={coverAdjust.initial} variant="workout" onClose={()=>setCoverAdjust(null)} onApply={framing=>setDraft(d=>({...d,coverFraming:framing,...(coverAdjust.encoded?{coverChange:coverAdjust.encoded}:{})}))}/>}
    </div>
    <WorkoutColorPicker value={draft.color} onChange={color=>setDraft(d=>({...d,color}))}/>
    <div className="rest-setting"><TextInput id="rest-seconds" labelText="Descanso entre séries (segundos)" helperText="Use 0 para desativar o timer." type="number" inputMode="numeric" min="0" max={MAX_REST_SECONDS} step="1" required value={restInput} onChange={e=>setRestInput(e.target.value)}/></div>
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
function TodayHero({today,user,version,framing,onLogout}:{today:string;user:Bootstrap['user'];version:string|null;framing?:CoverFraming;onLogout:()=>void}){
  return <section className="today-hero" aria-label="Saudação e foto de capa">
    <WorkoutCoverImage src={homeCoverUrl(version)} fallback={DEFAULT_HOME_COVER} className="hero-photo" framing={framing}/>
    <div className="hero-inner">
      <div className="page-heading today-heading">
        <p className="eyebrow">{formatDay(today,{weekday:'long',day:'numeric',month:'long'})}</p>
        <h1>Bora treinar{user?.displayName?", "+user.displayName:""}!</h1>
        {user&&<p className="muted account-line">{user.email} · <button type="button" className="text-action" onClick={onLogout}>Sair</button></p>}
      </div>
    </div>
  </section>;
}
function App(){
  const [theme,setTheme]=useState<'g100'|'g10'>(()=>localStorage.getItem('workout-theme')==='g10'?'g10':'g100');
  const [settingsOpen,setSettingsOpen]=useState(false);
  const [coverBusy,setCoverBusy]=useState(false);
  const [coverError,setCoverError]=useState('');
  const [data,setData]=useState<Bootstrap|null>(null),[initialLoading,setInitialLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [page,setPage]=useState<Page>('today');
  const [atTop,setAtTop]=useState(()=>window.scrollY<=2);
  useEffect(()=>{
    const onScroll=()=>setAtTop(window.scrollY<=2);
    onScroll();window.addEventListener('scroll',onScroll,{passive:true});
    return()=>window.removeEventListener('scroll',onScroll);
  },[]);
  const [day,setDay]=useState(dateKey()),[detailId,setDetailId]=useState<string|null>(null);
  const [deleteTarget,setDeleteTarget]=useState<Session|null>(null);
  const [editId,setEditId]=useState<string|null>(null),[initialDraft,setInitialDraft]=useState<Draft>(emptyDraft(0));
  const [editorKey,setEditorKey]=useState(0);
  const [initialCover,setInitialCover]=useState<EditorCover>(null);
  const [localToday,setLocalToday]=useState(dateKey());
  useEffect(()=>{localStorage.setItem('workout-theme',theme);document.documentElement.dataset.theme=theme;},[theme]);
  const load=async()=>{const result=await api.load();setData(result);setLocalToday(result.today);return result;};
  const retry=()=>{setInitialLoading(true);setError('');load().catch(e=>setError(e.message)).finally(()=>setInitialLoading(false));};
  useEffect(()=>{const restore=(event:PageTransitionEvent)=>{if(event.persisted)window.location.reload();};window.addEventListener('pageshow',restore);return()=>window.removeEventListener('pageshow',restore);},[]);
  useEffect(()=>{retry();const tick=()=>setLocalToday(dateKey());const timer=window.setInterval(tick,30000);document.addEventListener('visibilitychange',tick);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick);};},[]);
  const changeHomeCover=async(encoded:string,framing:CoverFraming)=>{
    if(!data||coverBusy)throw new Error('Aguarde o término da operação.');
    setCoverBusy(true);setCoverError('');
    try{const result=await api.cover(encoded,framing);setData(d=>d?{...d,coverVersion:result.version,coverFraming:result.framing}:d);}
    finally{setCoverBusy(false);}
  };
  const repositionHomeCover=async(framing:CoverFraming)=>{
    if(!data?.coverVersion||coverBusy)throw new Error('A imagem não está disponível.');
    setCoverBusy(true);setCoverError('');
    try{const result=await api.reframeCover(data.coverVersion,framing);setData(d=>d?{...d,coverFraming:result.framing}:d);}
    finally{setCoverBusy(false);}
  };
  const restoreHomeCover=async()=>{
    if(!data||coverBusy)return;
    setCoverBusy(true);setCoverError('');
    try{await api.resetCover();setData(d=>d?{...d,coverVersion:null,coverFraming:DEFAULT_COVER_FRAMING}:d);}
    catch(err){setCoverError((err as Error).message);}
    finally{setCoverBusy(false);}
  };
  const today=localToday;
  const showTodayHero=page==='today'&&!!data&&!initialLoading;
  const {homeIntro}=useLaunchMotion(initialLoading,showTodayHero);
  const showWorkoutHero=page==='active'&&!!data?.active&&!initialLoading;
  const showHero=showTodayHero||showWorkoutHero;
  const overHero=showHero&&atTop;
  useEffect(()=>{
    document.querySelector('meta[name=theme-color]')?.setAttribute('content',overHero||theme==='g100'?'#161616':'#f4f4f4');
  },[theme,overHero]);
  const perform=async(fn:()=>Promise<void>)=>{if(busy)return;setBusy(true);setError('');try{await fn();}catch(err){setError((err as Error).message);}finally{setBusy(false);}};
  const go=(next:Page)=>{setError('');setPage(next);window.scrollTo({top:0,behavior:'auto'});setAtTop(window.scrollY<=2);};
  const edit=(template?:Template,copy=false)=>{
    setInitialDraft(template?{name:copy?template.name+' (cópia)':template.name,color:template.color,groups:structuredClone(template.groups),restSeconds:template.restSeconds??DEFAULT_REST_SECONDS,...(copy?{newId:uid(),...(template.coverVersion?{copyCoverFrom:template.id}:{})}:{})}:emptyDraft(data?.templates.length||0));
    setInitialCover(template?.coverVersion?{id:template.id,version:template.coverVersion,framing:template.coverFraming}:null);
    setEditId(copy?null:template?.id||null);setEditorKey(k=>k+1);go('editor');
  };
  const open=(session:Session)=>{if(session.status==='active'){go('active');}else{setDetailId(session.id);go('detail');}};
  const chooseDay=(d:string)=>{setDay(d);go('history');};
  const start=(template:Template)=>perform(async()=>{if(data?.active){go('active');return;}const active=await api.start(template.id);setData(d=>d?{...d,active,sessions:[active,...d.sessions]}:d);go('active');});
  const updateSession=(s:Session)=>setData(d=>d?{...d,active:s.status==='active'?s:null,sessions:s.status==='cancelled'?d.sessions.filter(x=>x.id!==s.id):d.sessions.map(x=>x.id===s.id?s:x)}:d);
  const onCheck=async(ex:Exercise,val:boolean,setNumber?:number)=>{
    if(busy||!data?.active)return null;
    setBusy(true);setError('');
    try{const next=await api.check(data.active.id,ex.id,val,setNumber);updateSession(next);return next;}
    catch(err){setError((err as Error).message);return null;}
    finally{setBusy(false);}
  };
  const finish=()=>perform(async()=>{if(!data?.active)return;const s=await api.finish(data.active.id);clearRestTimer(s.id);updateSession(s);setDay(s.day);setDetailId(s.id);go('completed');});
  const cancel=()=>perform(async()=>{if(!data?.active)return;const s=await api.cancel(data.active.id);clearRestTimer(s.id);updateSession(s);go('today');});
  const removeCompleted=async(session:Session)=>{
    if(busy||session.status!=='completed')throw new Error('Não foi possível excluir este treino agora.');
    setBusy(true);
    try{
      await api.deleteSession(session.id);
      setData(d=>d?{...d,sessions:d.sessions.filter(s=>s.id!==session.id)}:d);
      setDetailId(null);setDay(session.day);go('history');
    }finally{setBusy(false);}
  };
  const active=data?.active;
  const detail=data?.sessions.find(s=>s.id===detailId);
  const last=data?lastCompleted(data.sessions):undefined;
  const activePage=page==='editor'||page==='detail'||page==='active'||page==='completed';
  const navigate=(id:(typeof NAV)[number]['id'])=>{if(id==='history')setDay(today);go(id);};
  const header=<header className={'app-header'+(overHero?' header-over-hero':'')}><div className="header-inner"><button className="wordmark" onClick={()=>{if(page!=='editor'||window.confirm('Sair da edição?'))go('today');}} aria-label="Workout, início"><span className="brand-mark"><span/><span/><span/></span>workout<span className="brand-period">.</span></button>{!activePage&&<Navigation page={page} onNavigate={navigate} className="desktop-nav"/>}<button type="button" className="icon-button settings-menu-trigger" aria-label="Abrir menu" aria-haspopup="dialog" aria-expanded={settingsOpen} aria-controls="workout-settings" onClick={()=>setSettingsOpen(true)}><Menu size={24} aria-hidden="true"/></button></div></header>;
  return <GlobalTheme theme={theme}><div className="app-shell">
    {header}
    <SettingsDrawer open={settingsOpen} onClose={()=>setSettingsOpen(false)} theme={theme} onTheme={setTheme} coverVersion={data?.coverVersion??null} coverAvailable={!!data&&!initialLoading} coverBusy={coverBusy} coverError={coverError} coverFraming={data?.coverFraming} onUpload={changeHomeCover} onReposition={repositionHomeCover} onRestore={()=>void restoreHomeCover()} />
    <main className={'main-content page-'+page+(activePage?' without-bottom-nav':'')+(showTodayHero?' today-with-hero':showWorkoutHero?' active-with-hero':'')+(showTodayHero&&homeIntro?' home-enter':'')} aria-busy={busy||initialLoading}>
      {showTodayHero&&data&&<TodayHero key={data.user?.email} today={today} user={data.user} version={data.coverVersion??null} framing={data.coverFraming} onLogout={()=>{if(window.confirm('Sair do Workout?')){setData(null);window.location.assign('/cdn-cgi/access/logout');}}}/>}
      {showWorkoutHero&&active&&<WorkoutHero session={active} back={()=>go('today')}/>}
      <div className={showTodayHero?'main-content today-body':showWorkoutHero?'main-content without-bottom-nav active-body':undefined}>
      {!settingsOpen&&coverError&&<div className="message"><InlineNotification kind="error" title="Não foi possível alterar a imagem da tela inicial" subtitle={coverError} lowContrast onCloseButtonClick={()=>setCoverError('')}/></div>}
      {error&&<div className="message"><InlineNotification kind="error" title={error} lowContrast onCloseButtonClick={()=>setError('')}/></div>}
      {initialLoading?<div className="loading-state"><Loading withOverlay={false} description="Carregando treinos"/></div>:!data?<Tile className="empty-state"><h2>Não foi possível carregar o Workout</h2><p>Verifique a autenticação e sua conexão.</p><Button onClick={retry}>Tentar novamente</Button></Tile>:<>
        {page==='today'&&<>
          <Grid fullWidth className="workspace-grid today-grid">
          <Column sm={4} md={8} lg={6} className="workspace-column today-overview">
          <WeekStrip today={today} sessions={data.sessions} onDay={chooseDay}/>
          <Tile className="resume-tile"><div><h3>Nutrition</h3><p>Planeje as refeições da semana de acordo com sua rotina, sem compensar calorias de treino.</p></div><Button kind="tertiary" href="https://nutrition.marcelobiondo.com.br/" target="_blank" rel="noopener noreferrer">Abrir Nutrition</Button></Tile>{last&&<div className="last-session"><span className="dot" style={{background:last.color}}/> <span>Último treino: <strong>{last.name}</strong> · {labelDays(today,last.day)}</span></div>}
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
        {page==='active'&&active&&<Active key={active.id} session={active} busy={busy} onCheck={onCheck} onFinish={finish} onCancel={cancel}/>}
        {page==='active'&&!active&&<Tile className="empty-state"><h3>Nenhum treino em andamento</h3><Button onClick={()=>go('today')}>Voltar para hoje</Button></Tile>}
        {page==='completed'&&detail&&<WorkoutCompletion key={detail.id} session={detail} displayName={data.user.displayName} onHome={()=>go('today')} onHistory={()=>{setDay(detail.day);go('history');}}/>}
        {page==='detail'&&detail&&<><div className="subnav"><IconButton label="Voltar ao histórico" onClick={()=>go('history')}><ArrowLeft/></IconButton><StatusLabel session={detail}/></div><div className="page-heading"><p className="eyebrow">{formatDay(detail.day)}</p><h1>{detail.name}</h1><p className="muted">{detail.checked.length} de {exerciseCount(detail.groups)} exercícios marcados</p>{detail.status==='completed'&&<p className="history-duration">Duração: <strong>{durationLabel(sessionSummary(detail).durationMinutes)}</strong></p>}</div><ExerciseList session={detail} interactive={false} busy={false}/>{detail.status==='completed'&&<div className="history-delete-action"><Button kind="danger--ghost" renderIcon={TrashCan} disabled={busy} onClick={()=>setDeleteTarget(detail)}>Excluir treino</Button></div>}</>}
      </>}
      </div>
    </main>
    {!activePage&&<Navigation page={page} onNavigate={navigate} className="bottom-nav"/>}
    {deleteTarget&&<DeleteSessionDialog key={deleteTarget.id} session={deleteTarget} onClose={()=>setDeleteTarget(null)} onDelete={()=>removeCompleted(deleteTarget)}/>}
  </div></GlobalTheme>;
}
createRoot(document.getElementById('root')!).render(<App/>);
if('serviceWorker'in navigator&&import.meta.env.PROD)window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));


