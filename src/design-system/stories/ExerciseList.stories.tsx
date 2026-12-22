import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { ExerciseList } from '../patterns.tsx';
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
  const [checked,setChecked]=useState(args.session.checked);
  return <ExerciseList {...args} session={{...args.session,checked}} onCheck={(exercise,value)=>setChecked(previous=>value?[...new Set([...previous,exercise.id])]:previous.filter(id=>id!==exercise.id))}/>;
}
export const Checklist: Story = {render:args=><Interactive {...args}/>};
export const Historico: Story = {args:{session:completedSession,interactive:false}};
