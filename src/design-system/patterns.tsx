import {coverFramingStyle,type CoverFraming} from '../cover-framing.ts';
import {useEffect,useState,type CSSProperties,type ReactNode} from 'react';
import {Button,Checkbox,Column,Grid,Tile} from '@carbon/react';
import {ArrowLeft,ArrowRight,Calendar,Checkmark,ChevronDown,ChevronUp,ChevronLeft,ChevronRight,Edit,Home,List,Time} from '@carbon/react/icons';
import {addDays,completedSets,DEFAULT_REST_SECONDS,defaultWorkoutCover,exerciseCount,formatDay,labelDays,weightLabel,type Exercise,type Group,type Session,type Template} from '../model.ts';

import {Photo} from './ExercisePhoto.tsx';
import {durationLabel,elapsedClock,sessionElapsedSeconds,sessionSummary} from '../session-summary.ts';
import {RestTimer,useRestTimer} from './RestTimer.tsx';

export type Page='today'|'templates'|'history'|'active'|'editor'|'detail'|'completed';
export const NAV=[{id:'today',title:'Hoje',Icon:Home},{id:'templates',title:'Fichas',Icon:List},{id:'history',title:'Histórico',Icon:Calendar}] as const;
const compactDay=(day:string)=>formatDay(day,{weekday:'short'}).replace('.','').replace('-feira','');
const groupsLabel=(groups:Group[])=>groups.map(g=>g.name).join(' · ');
export const lastCompleted=(sessions:Session[],id?:string)=>sessions.find(s=>s.status==='completed'&&(!id||s.templateId===id));
export {Photo};
export function IconButton({label,children,onClick,disabled=false,className=''}:{label:string;children:ReactNode;onClick:()=>void;disabled?:boolean;className?:string}){
  return <button type="button" title={label} aria-label={label} className={'icon-button '+className} disabled={disabled} onClick={onClick}>{children}</button>;
}
export function Navigation({page,onNavigate,className}:{page:Page;onNavigate:(id:(typeof NAV)[number]['id'])=>void;className:string}){
  return <nav className={'app-nav '+className} aria-label="Navegação principal">{NAV.map(({id,title,Icon})=><button type="button" className={page===id?'nav-selected':''} key={id} aria-current={page===id?'page':undefined} onClick={()=>onNavigate(id)}><Icon size={24}/><span>{title}</span></button>)}</nav>;
}
export function SectionHeading({children,action}:{children:ReactNode;action?:ReactNode}){
  return <div className="section-heading"><h2>{children}</h2>{action}</div>;
}
export function StatusLabel({session}:{session:Session}){return <span className={'status '+session.status}>{session.status==='active'?'Em andamento':session.status==='completed'?'Concluído':'Cancelado'}</span>;}
export function WorkoutCard({template,sessions,today,onStart,onEdit,extra,disabled}:{template:Template;sessions:Session[];today:string;onStart?:()=>void;onEdit?:()=>void;extra?:ReactNode;disabled?:boolean}){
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
export function WeekStrip({today,sessions,onDay}:{today:string;sessions:Session[];onDay:(day:string)=>void}){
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
  const duration=session.status==='completed'?sessionSummary(session).durationMinutes:null;
  return <button className="session-row" onClick={open}>
    <span className="session-color" style={{background:session.color}}/>
    <div className="session-info"><strong>{session.name}</strong><span>{groupsLabel(session.groups)}</span>{session.status==='completed'&&<span className="session-duration"><Time size={14} aria-hidden="true"/><span>Duração: {durationLabel(duration)}</span></span>}</div>
    <StatusLabel session={session}/><ChevronRight size={18}/>
  </button>;
}
export function History({today,sessions,chosen,onChoose,onOpen}:{today:string;sessions:Session[];chosen:string;onChoose:(d:string)=>void;onOpen:(s:Session)=>void}){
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
type ExerciseCheck=(ex:Exercise,val:boolean,setNumber?:number)=>void;
export function ExerciseList({session,interactive,busy,onCheck}:{session:Session;interactive:boolean;busy:boolean;onCheck?:ExerciseCheck}){
  const [expanded,setExpanded]=useState<Set<string>>(()=>new Set());
  const toggle=(id:string)=>setExpanded(prev=>{const next=new Set(prev);if(next.has(id))next.delete(id);else next.add(id);return next;});
  return <>{session.groups.map(group=><section className="exercise-group" key={group.id}><SectionHeading>{group.name}<span className="count-label"> {group.exercises.length}</span></SectionHeading>
    {group.exercises.map(ex=>{
      const cardio=group.name==='Cardio',checked=session.checked.includes(ex.id),sets=cardio?[]:completedSets(session,ex),open=!cardio&&expanded.has(ex.id);
      const content=<><div className="exercise-info"><strong>{ex.name}</strong>{cardio?<span className="muted">Duração</span>:<span className="muted">{sets.length>0?sets.length+'/':''}{ex.sets} {ex.sets===1?'série':'séries'} · {ex.reps} reps</span>}</div></>;
      return <Tile key={ex.id} className={'exercise-row '+(checked?'is-done':'')+(open?' is-expanded':'')}>
        <div className="exercise-row-summary">
          <Photo exercise={ex}/>
          {cardio?<div className="exercise-summary-content">{content}</div>:<button type="button" className="exercise-expand-trigger" aria-expanded={open} aria-controls={'sets-'+ex.id} onClick={()=>toggle(ex.id)}>{content}{open?<ChevronUp size={20}/>:<ChevronDown size={20}/>}</button>}
          <div className="exercise-target"><strong>{cardio?`${ex.durationMinutes??0} min`:weightLabel(ex.weight)}</strong>{interactive?<Checkbox id={'check-'+ex.id} labelText={'Concluir '+ex.name} hideLabel checked={checked} indeterminate={!cardio&&sets.length>0&&!checked} disabled={busy} onChange={(_,data)=>onCheck?.(ex,data.checked)}/>:<span title={checked?'Marcado como realizado':'Não marcado'} className={'read-check '+(checked?'complete':'')}>{checked?<Checkmark size={20}/>:<span className="unchecked-circle"/>}</span>}</div>
        </div>
        {open&&<div id={'sets-'+ex.id} className="exercise-sets" role="group" aria-label={'Séries de '+ex.name}>
          {Array.from({length:ex.sets},(_,i)=>i+1).map(n=><div className="exercise-set-row" key={n}>
            {interactive?<Checkbox id={'check-'+ex.id+'-set-'+n} labelText={'Série '+n} checked={sets.includes(n)} disabled={busy} onChange={(_,data)=>onCheck?.(ex,data.checked,n)}/>:<span className="set-read-label">{sets.includes(n)?<Checkmark size={18}/>:<span className="unchecked-circle"/>} Série {n}</span>}
            <span className="muted">{ex.reps} reps</span>
          </div>)}
        </div>}
      </Tile>;
    })}</section>)}</>;
}
export function Active({session,busy,onCheck,onFinish,onCancel}:{session:Session;busy:boolean;onCheck:(ex:Exercise,val:boolean,setNumber?:number)=>Promise<Session|null>;onFinish:()=>void;onCancel:()=>void}){
  const total=exerciseCount(session.groups),done=session.checked.length,percent=total?100*done/total:0;
  const timer=useRestTimer(session.id);
  const check=async(ex:Exercise,val:boolean,setNumber?:number)=>{
    const next=await onCheck(ex,val,setNumber);
    if(!next)return;
    if(setNumber!==undefined&&val&&setNumber<ex.sets&&!next.checked.includes(ex.id)){
      timer.start(ex.id,setNumber,next.restSeconds??DEFAULT_REST_SECONDS);
    }else if(timer.state?.exerciseId===ex.id&&(setNumber===undefined||next.checked.includes(ex.id)||(!val&&timer.state.setNumber===setNumber))){
      timer.clear();
    }
  };
  return <>
    <div className="active-layout">
    <Tile className="progress-tile"><div className="progress-heading"><span>Exercícios realizados</span><strong>{done}/{total}</strong></div><div className="progress-track" role="progressbar" aria-label="Exercícios realizados" aria-valuenow={done} aria-valuemax={total} aria-valuemin={0}><span style={{width:percent+'%'}}/></div></Tile>
    <div className="active-exercises"><ExerciseList session={session} interactive busy={busy} onCheck={(ex,val,n)=>void check(ex,val,n)}/></div>
    <div className="finish-actions">{timer.state&&<RestTimer state={timer.state} remaining={timer.remaining} onToggle={timer.toggle} onExtend={timer.extend} onSkip={timer.clear}/>}<Button className="wide-button" disabled={busy} renderIcon={Checkmark} onClick={()=>{if(done===total||window.confirm(`Você marcou ${done} de ${total} exercícios. Concluir mesmo assim?`))onFinish();}}>Concluir treino</Button><Button kind="secondary" className="wide-button" disabled={busy} onClick={()=>{if(window.confirm('Cancelar este treino? Ele não aparecerá no histórico.'))onCancel();}}>Cancelar treino</Button></div>
    </div>
  </>;
}
export const templateCoverUrl=(id:string,version:string)=>'/api/templates/'+id+'/cover?v='+encodeURIComponent(version);
export function WorkoutCoverImage({src,fallback,className,framing}:{src:string;fallback:string;className:string;framing?:CoverFraming}){
  return <img key={src} className={className} src={src} alt="" style={coverFramingStyle(framing)} onError={e=>{if(!e.currentTarget.src.endsWith(fallback))e.currentTarget.src=fallback;}}/>;
}
export function WorkoutElapsed({session}:{session:Session}){
  const [now,setNow]=useState(()=>Date.now());
  useEffect(()=>{
    const update=()=>setNow(Date.now());
    update();
    if(session.status!=='active')return;
    const interval=window.setInterval(update,1000);
    document.addEventListener('visibilitychange',update);
    window.addEventListener('pageshow',update);
    window.addEventListener('focus',update);
    return()=>{window.clearInterval(interval);document.removeEventListener('visibilitychange',update);window.removeEventListener('pageshow',update);window.removeEventListener('focus',update);};
  },[session.id,session.status]);
  return <div className="workout-elapsed" role="timer" aria-label="Tempo de treino" aria-live="off">
    <Time size={20} aria-hidden="true"/>
    <div><span>Tempo de treino</span><strong>{elapsedClock(sessionElapsedSeconds(session,now))}</strong></div>
  </div>;
}
export function WorkoutHero({session,back}:{session:Session;back:()=>void}){
  const fallback=defaultWorkoutCover(session.templateId);
  return <section className="today-hero workout-hero" aria-label="Treino em andamento">
    <WorkoutCoverImage className="hero-photo" src={session.coverVersion?templateCoverUrl(session.templateId,session.coverVersion):fallback} fallback={fallback} framing={session.coverFraming}/>
    <div className="hero-inner">
      <div className="workout-hero-controls"><IconButton label="Voltar" onClick={back}><ArrowLeft size={22}/></IconButton><div className="workout-hero-state"><StatusLabel session={session}/><WorkoutElapsed session={session}/></div></div>
      <div className="page-heading today-heading"><h1>{session.name}</h1><p className="muted">{groupsLabel(session.groups)}</p></div>
    </div>
  </section>;
}

