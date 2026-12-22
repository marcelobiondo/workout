import type {Session} from './model.ts';

export function sessionSummary(session:Session){
  const exercises=session.groups.flatMap(group=>group.exercises);
  const checked=new Set(session.checked);
  const done=exercises.filter(ex=>checked.has(ex.id)).length;
  const start=Date.parse(session.startedAt);
  const end=session.finishedAt?Date.parse(session.finishedAt):NaN;
  const durationMinutes=Number.isFinite(start)&&Number.isFinite(end)&&end>=start?Math.floor((end-start)/60000):null;
  return {done,total:exercises.length,durationMinutes};
}
export function durationLabel(minutes:number|null){
  if(minutes===null)return '—';
  if(minutes<1)return '<1 min';
  if(minutes<60)return minutes+' min';
  const hours=Math.floor(minutes/60),rest=minutes%60;
  return hours+' h'+(rest?' '+rest+' min':'');
}
