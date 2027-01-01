import type {Meta,StoryObj} from '@storybook/react-vite';
import {fn,expect,waitFor} from 'storybook/test';
import {WorkoutCompletion} from '../WorkoutCompletion.tsx';
import {quoteForSession} from '../../anime-quotes.ts';
import {completedSession,today} from './fixtures.ts';

const session={...completedSession,day:today,startedAt:today+'T12:00:00Z',finishedAt:today+'T12:48:00Z'};
const meta={title:'Patterns/Conclusão de treino',component:WorkoutCompletion,args:{session,displayName:'Marcelo',onHome:fn(),onHistory:fn()}} satisfies Meta<typeof WorkoutCompletion>;
export default meta;
type Story=StoryObj<typeof meta>;
export const Concluido:Story={
  play:async({canvas,args,userEvent})=>{
    // Wait for the deliberate reveal delays, not just the initial DOM mount.
    await waitFor(async()=>{
      await expect(canvas.getByRole('heading',{name:'Treino concluído!'})).toBeVisible();
      await expect(canvas.getByText('3/3')).toBeVisible();
      await expect(canvas.getByText('48 min')).toBeVisible();
      await expect(canvas.getByText(quoteForSession(session.id).character)).toBeVisible();
      await expect(canvas.getByRole('list',{name:'Grupos de exercícios'})).toBeVisible();
      await expect(canvas.getByRole('button',{name:'Voltar para o início'})).toBeVisible();
    });
    await userEvent.click(canvas.getByRole('button',{name:'Voltar para o início'}));
    await expect(args.onHome).toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button',{name:'Ver histórico'}));
    await expect(args.onHistory).toHaveBeenCalled();
  }
};
export const Parcial:Story={args:{session:{...session,checked:['supino']},displayName:'Gabriele'}};

