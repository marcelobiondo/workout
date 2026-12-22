import type {Meta,StoryObj} from '@storybook/react-vite';
import {useState} from 'react';
import {expect,fn} from 'storybook/test';
import {WorkoutColorPicker} from '../WorkoutColorPicker.tsx';
import {COLORS} from '../../model.ts';

const meta={
  title:'Patterns/Cor da ficha',
  component:WorkoutColorPicker,
  args:{value:COLORS[0],onChange:fn()},
  decorators:[Story=><div className="ds-pattern"><Story/></div>],
} satisfies Meta<typeof WorkoutColorPicker>;
export default meta;
type Story=StoryObj<typeof meta>;

export const Seletor:Story={
  render:function Render(args){
    const [color,setColor]=useState(args.value);
    return <WorkoutColorPicker value={color} onChange={next=>{setColor(next);args.onChange(next);}}/>;
  },
  play:async({canvas,userEvent})=>{
    await userEvent.click(canvas.getByRole('button',{name:'Verde'}));
    await expect(canvas.getByRole('button',{name:'Verde'})).toHaveAttribute('aria-pressed','true');
    await userEvent.click(canvas.getByRole('button',{name:'Aleatório'}));
    await expect(canvas.getByRole('button',{name:'Verde'})).toHaveAttribute('aria-pressed','false');
    await expect(canvas.getAllByRole('button',{pressed:true})).toHaveLength(1);
  },
};
