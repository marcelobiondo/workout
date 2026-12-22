import type { Template, Session } from '../../model.ts';

export const today = '2026-12-22';
export const template: Template = {
  id:'a1234567-1234-4234-8234-123456789abc',
  name:'Treino A',
  color:'#4589ff',
  createdAt:'2026-12-20T12:00:00Z',
  updatedAt:'2026-12-20T12:00:00Z',
  groups:[
    {id:'peito',name:'Peito',exercises:[
      {id:'supino',name:'Supino reto',weight:20,sets:3,reps:'10'},
      {id:'inclinado',name:'Supino inclinado',weight:20,sets:3,reps:'10'},
    ]},
    {id:'cardio',name:'Cardio',exercises:[
      {id:'esteira',name:'Esteira',weight:null,sets:1,reps:'20 min',durationMinutes:20},
    ]},
  ],
};
export const activeSession: Session = {
  id:'example-session',templateId:template.id,name:template.name,color:template.color,
  groups:template.groups,day:today,startedAt:today+'T12:00:00Z',finishedAt:null,
  status:'active',checked:['supino'],
};
export const completedSession: Session = {
  ...activeSession,id:'previous-session',day:'2026-12-21',status:'completed',
  startedAt:'2026-12-21T12:00:00Z',finishedAt:'2026-12-21T13:00:00Z',checked:['supino','inclinado','esteira'],
};
