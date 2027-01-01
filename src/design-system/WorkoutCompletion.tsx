import {useEffect,useRef} from 'react';
import {Button,Tile} from '@carbon/react';
import {ArrowRight,Calendar} from '@carbon/react/icons';
import {sessionSummary,durationLabel} from '../session-summary.ts';
import type {Session} from '../model.ts';
import {cardioRebukeForSession,quoteForSession} from '../anime-quotes.ts';

export function WorkoutCompletion({session,displayName,onHome,onHistory}:{session:Session;displayName?:string;onHome:()=>void;onHistory:()=>void}){
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{heading.current?.focus({preventScroll:true});},[]);
  const {done,total,durationMinutes}=sessionSummary(session);
  const quote=quoteForSession(session.id);
  const rebuke=cardioRebukeForSession(session);
  const checked=new Set(session.checked);
  return <section className="workout-completion" aria-labelledby="completion-title">
    <div className="completion-visual" aria-hidden="true">
      <div className="completion-burst">{Array.from({length:8},(_,i)=><span key={i}/>)}</div>
      <div className="completion-check-circle">
        <svg className="completion-check" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <path d="M16 33 L27 44 L49 21" pathLength="1" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
    </div>
    <div className="completion-heading">
      <h1 id="completion-title" ref={heading} tabIndex={-1}>Treino concluído!</h1>
      <p className="completion-congrats">Mandou bem{displayName?', '+displayName:''}!</p>
    </div>
    <div className="completion-summary">
      <h2>{session.name}</h2>
      <div className="completion-metrics">
        <Tile className="completion-metric"><strong>{done}/{total}</strong><span>Exercícios realizados</span></Tile>
        <Tile className="completion-metric"><strong>{durationLabel(durationMinutes)}</strong><span>Duração</span></Tile>
      </div>
      <ul className="completion-groups" aria-label="Grupos de exercícios">
        {session.groups.map(group=><li key={group.id}><span>{group.name}</span><span>{group.exercises.filter(ex=>checked.has(ex.id)).length}/{group.exercises.length}</span></li>)}
      </ul>
    </div>
    {rebuke?<figure className="completion-quote completion-cardio-rebuke">
      <p className="completion-cardio-label">Cardio pendente · {rebuke.pending}/{rebuke.total}</p>
      <blockquote>“{rebuke.text}”</blockquote>
      <figcaption><strong>Fiscal do cardio</strong><span>Workout</span></figcaption>
    </figure>:<figure className="completion-quote">
      <blockquote>“{quote.text}”</blockquote>
      <figcaption><strong>{quote.character}</strong><span>{quote.anime}</span></figcaption>
    </figure>}
    <div className="completion-actions">
      <Button renderIcon={ArrowRight} onClick={onHome}>Voltar para o início</Button>
      <Button kind="secondary" renderIcon={Calendar} onClick={onHistory}>Ver histórico</Button>
    </div>
  </section>;
}

