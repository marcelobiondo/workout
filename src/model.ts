export const TZ = 'America/Sao_Paulo';
export const MUSCLES = ['Peito','Costas','Bíceps','Tríceps','Ombros','Quadríceps','Posterior de coxa','Glúteos','Adutores','Panturrilhas','Abdômen','Antebraços','Cardio','Outros'] as const;
export const COLORS = ['#4589ff','#42be65','#be95ff','#ff832b','#ee5396','#3ddbd9','#f1c21b'] as const;
export const CATALOG: Record<string,string[]> = {
  Peito: ['Supino reto','Supino inclinado','Supino com halteres','Crucifixo','Peck deck','Crossover','Flexão de braço'],
  Costas: ['Puxada alta','Puxada neutra','Remada baixa','Remada curvada','Remada unilateral','Barra fixa','Pullover na polia'],
  Bíceps: ['Rosca direta','Rosca alternada','Rosca martelo','Rosca Scott','Rosca na polia'],
  Tríceps: ['Tríceps corda','Tríceps barra','Tríceps francês','Tríceps testa','Mergulho'],
  Ombros: ['Elevação lateral','Desenvolvimento','Elevação frontal','Crucifixo inverso','Face pull'],
  Quadríceps: ['Agachamento','Leg press','Cadeira extensora','Hack squat','Afundo','Agachamento búlgaro'],
  'Posterior de coxa': ['Mesa flexora','Cadeira flexora','Stiff','Levantamento terra romeno'],
  Glúteos: ['Elevação pélvica','Cadeira abdutora','Coice na polia','Agachamento sumô'],
  Adutores: ['Cadeira adutora','Adução de quadril na polia'],
  Cardio: ['Esteira','Bicicleta ergométrica','Elíptico','Escada','Remo ergométrico','Caminhada','Corrida','Pular corda'],
  Panturrilhas: ['Panturrilha em pé','Panturrilha sentada','Panturrilha no leg press'],
  Abdômen: ['Abdominal','Prancha','Elevação de pernas','Abdominal na polia'],
  Antebraços: ['Rosca de punho','Rosca inversa'],
  Outros: []
};

export type Exercise = { id: string; name: string; weight: number | null; sets: number; reps: string; durationMinutes?:number; photoId?: string };
export type Group = { id:string; name:string; exercises:Exercise[] };
export type Template = { id:string; name:string; color:string; groups:Group[]; createdAt:string; updatedAt:string; coverVersion?:string|null };
export type Session = { id:string; templateId:string; name:string; color:string; groups:Group[]; day:string; startedAt:string; finishedAt:string|null; status:'active'|'completed'|'cancelled'; checked:string[]; coverVersion?:string|null };
export type Bootstrap = { coverVersion?:string|null; user:{email:string;displayName:string}; templates:Template[]; sessions:Session[]; today:string; active:Session|null };
export type Draft = Pick<Template,'name'|'color'|'groups'> & {newId?:string; coverChange?:string|null; copyCoverFrom?:string};
export const uid = () => crypto.randomUUID();
export function dateKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
}
export function addDays(day:string, delta:number) {
  const date = new Date(day+'T12:00:00Z');
  date.setUTCDate(date.getUTCDate()+delta);
  return date.toISOString().slice(0,10);
}
export function dayDiff(a:string,b:string) {
  return Math.round((Date.parse(a+'T12:00:00Z')-Date.parse(b+'T12:00:00Z'))/86400000);
}
export function exerciseCount(groups:Group[]) { return groups.reduce((n,g)=>n+g.exercises.length,0); }
export function newExercise(name='',group=''):Exercise {return {id:uid(),name,weight:null,sets:group==='Cardio'?1:3,reps:'',...(group==='Cardio'?{durationMinutes:0}:{})};}
// UUIDs are random; the same UUID always selects the same fallback cover.
export function defaultWorkoutCover(id:string) {const n=Number.parseInt(id.slice(0,8),16);return '/workout-cover-'+(Number.isFinite(n)?n%5+1:1)+'.jpg';}
export function labelDays(today:string, last?:string) {
  if(!last) return 'Ainda não realizado';
  const diff = dayDiff(today,last);
  return diff===0?'Hoje':diff===1?'Ontem':`Há ${diff} dias`;
}
export function formatDay(day:string, options:Intl.DateTimeFormatOptions={day:'numeric',month:'long',year:'numeric'}) {
  return new Intl.DateTimeFormat('pt-BR',{...options,timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));
}
export function weightLabel(weight:number|null) {return weight===null?'Sem carga':`${weight.toLocaleString('pt-BR')} kg`;}
