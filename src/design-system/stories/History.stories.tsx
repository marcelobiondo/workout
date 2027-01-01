import type {Meta,StoryObj} from '@storybook/react-vite';
import {expect,fn} from 'storybook/test';
import {History} from '../patterns.tsx';
import {completedSession,today} from './fixtures.ts';
const meta={title:'Patterns/Histórico',component:History,args:{today,sessions:[completedSession],chosen:completedSession.day,onChoose:fn(),onOpen:fn()}} satisfies Meta<typeof History>;
export default meta;
type Story=StoryObj<typeof meta>;
export const ComDuracao:Story={
  play:async({canvas,args,userEvent})=>{
    await expect(canvas.getByText('Duração: 1 h')).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:/Treino A/}));
    await expect(args.onOpen).toHaveBeenCalledWith(completedSession);
  },
};
