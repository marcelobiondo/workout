import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { ExerciseList,Active } from '../patterns.tsx';
import {changeExerciseCheck,type Session} from '../../model.ts';
import {clearRestTimer} from '../RestTimer.tsx';
import { activeSession, completedSession } from './fixtures.ts';

const meta = {
  title:'Patterns/Exercícios',
  component:ExerciseList,
  args:{session:activeSession,interactive:true,busy:false},
  decorators:[Story=><div className="ds-pattern"><Story/></div>],
} satisfies Meta<typeof ExerciseList>;
export default meta;
type Story = StoryObj<typeof meta>;
function Interactive(args:React.ComponentProps<typeof ExerciseList>) {
  const [session,setSession]=useState(args.session);
  return <ExerciseList {...args} session={session} onCheck={(exercise,value,n)=>setSession(previous=>changeExerciseCheck(previous,exercise,value,n))}/>;
}
export const Checklist: Story = {render:args=><Interactive {...args}/>};
export const Historico: Story = {args:{session:completedSession,interactive:false}};

function ActivePreview(){
  const [session,setSession]=useState<Session>(()=>({...activeSession,id:'storybook-rest-preview',checked:[],restSeconds:15}));
  const [version,setVersion]=useState(0);
  const reset=()=>{clearRestTimer(session.id);setSession({...session,checked:[],checkedSets:{}});setVersion(v=>v+1);};
  return <Active key={version} session={session} busy={false} onCheck={async(ex,val,n)=>{const next=changeExerciseCheck(session,ex,val,n);setSession(next);return next;}} onFinish={reset} onCancel={reset}/>;
}
export const TreinoComDescanso:Story={render:()=> <ActivePreview/>};
