import {useEffect,useState} from 'react';
import {Button,Tile} from '@carbon/react';
import {Pause,Play,Time} from '@carbon/react/icons';

import {remainingRest,formatRest,type RestState} from '../rest.ts';
const key=(sessionId:string)=>'workout-rest:'+sessionId;
function read(sessionId:string):RestState|null{
  try{
    const state=JSON.parse(localStorage.getItem(key(sessionId))??'null') as RestState|null;
    return state&&typeof state.exerciseId==='string'&&Number.isFinite(state.durationMs)&&state.durationMs>0&&Number.isFinite(state.remainingMs)&&(state.endsAt===null||Number.isFinite(state.endsAt))?state:null;
  }catch{return null;}
}
export function clearRestTimer(sessionId:string){try{localStorage.removeItem(key(sessionId));}catch{/* Storage can be unavailable in private browsing. */}}
export function useRestTimer(sessionId:string){
  const [state,setState]=useState(()=>read(sessionId));
  const [now,setNow]=useState(Date.now);
  const update=(next:RestState|null)=>{
    setNow(Date.now());setState(next);
    try{if(next)localStorage.setItem(key(sessionId),JSON.stringify(next));else clearRestTimer(sessionId);}catch{/* Timer remains usable in memory. */}
  };
  const running=!!state&&state.endsAt!==null&&remainingRest(state,now)>0;
  useEffect(()=>{
    if(!running)return;
    const tick=()=>setNow(Date.now());
    const id=window.setInterval(tick,200);
    document.addEventListener('visibilitychange',tick);
    return()=>{window.clearInterval(id);document.removeEventListener('visibilitychange',tick);};
  },[running,state]);
  const remaining=state?remainingRest(state,now):0;
  return {
    state,remaining,
    start:(exerciseId:string,setNumber:number,seconds:number)=>{if(seconds>0){const ms=seconds*1000;update({exerciseId,setNumber,durationMs:ms,endsAt:Date.now()+ms,remainingMs:ms});}},
    clear:()=>update(null),
    toggle:()=>{if(!state)return;const t=Date.now(),ms=remainingRest(state,t);if(ms>0)update({...state,endsAt:state.endsAt===null?t+ms:null,remainingMs:ms});},
    extend:()=>{if(!state)return;const t=Date.now(),ms=remainingRest(state,t)+15000;update({...state,durationMs:Math.max(ms,state.durationMs+15000),endsAt:state.endsAt===null?null:t+ms,remainingMs:ms});},
  };
}
export function RestTimer({state,remaining,onToggle,onExtend,onSkip}:{state:RestState;remaining:number;onToggle:()=>void;onExtend:()=>void;onSkip:()=>void}){
  const done=remaining<=0,paused=state.endsAt===null&&!done;
  return <Tile className={'rest-timer '+(done?'rest-done':'')} aria-label="Timer de descanso">
    <div className="rest-timer-heading"><span className="rest-timer-label"><Time size={20}/><span role="status">{done?'Descanso concluído':paused?'Descanso pausado':'Descanso entre séries'}</span></span><strong className="rest-timer-time" role="timer" aria-label="Tempo restante">{formatRest(remaining)}</strong></div>
    <div className="progress-track" aria-hidden="true"><span style={{width:Math.min(100,100*remaining/state.durationMs)+'%'}}/></div>
    <div className="rest-timer-controls">
      {!done&&<><Button kind="ghost" size="sm" onClick={onToggle} renderIcon={paused?Play:Pause}>{paused?'Retomar':'Pausar'}</Button><Button kind="ghost" size="sm" onClick={onExtend}>+15 s</Button></>}
      <Button kind="ghost" size="sm" onClick={onSkip}>{done?'Fechar':'Pular'}</Button>
    </div>
  </Tile>;
}
