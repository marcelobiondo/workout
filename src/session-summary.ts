import type {Session} from './model.ts';

/** Use server timestamps, not time spent on a particular screen. */
export function sessionElapsedSeconds(session:Pick<Session,'startedAt'|'finishedAt'|'status'>,now=Date.now()):number|null{
  const start=Date.parse(session.startedAt);
  const end=session.finishedAt?Date.parse(session.finishedAt):session.status==='active'?now:NaN;
  return Number.isFinite(start)&&Number.isFinite(end)&&end>=start?Math.floor((end-start)/1000):null;
}
export function elapsedClock(seconds:number|null):string{
  if(seconds===null||!Number.isFinite(seconds)||seconds<0)return '—';
  const whole=Math.floor(seconds);
  return [Math.floor(whole/3600),Math.floor(whole/60)%60,whole%60].map(n=>String(n).padStart(2,'0')).join(':');
}
export function sessionSummary(session:Session){
  const exercises=session.groups.flatMap(group=>group.exercises);
  const checked=new Set(session.checked);
  const done=exercises.filter(ex=>checked.has(ex.id)).length;
  const seconds=session.finishedAt?sessionElapsedSeconds(session):null;
  const durationMinutes=seconds===null?null:Math.floor(seconds/60);
  return {done,total:exercises.length,durationMinutes};
}
export function durationLabel(minutes:number|null){
  if(minutes===null)return '—';
  if(minutes<1)return '<1 min';
  if(minutes<60)return minutes+' min';
  const hours=Math.floor(minutes/60),rest=minutes%60;
  return hours+' h'+(rest?' '+rest+' min':'');
}

