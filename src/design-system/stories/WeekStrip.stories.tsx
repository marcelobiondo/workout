import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { WeekStrip } from '../patterns.tsx';
import { today, completedSession } from './fixtures.ts';
import { formatDay } from '../../model.ts';

const meta = {title:'Patterns/Calendário semanal',component:WeekStrip,args:{today,sessions:[completedSession],onDay:()=>{}}} satisfies Meta<typeof WeekStrip>;
export default meta;
type Story = StoryObj<typeof meta>;
function Week(args:React.ComponentProps<typeof WeekStrip>){
  const [selected,setSelected]=useState(args.today);
  return <div className="ds-pattern"><WeekStrip {...args} onDay={setSelected}/><p className="muted" style={{marginTop:16}}>Data selecionada: {formatDay(selected)}</p></div>;
}
export const UltimosSeteDias: Story = {render:args=><Week {...args}/>};
