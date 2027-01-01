import type {Meta,StoryObj} from '@storybook/react-vite';
import {fn,expect,waitFor} from 'storybook/test';
import {WorkoutCompletion} from '../WorkoutCompletion.tsx';
import {cardioRebukeForSession,quoteForSession} from '../../anime-quotes.ts';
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
      await expect(canvas.queryByText('Fiscal do cardio')).not.toBeInTheDocument();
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


export const CardioPendente:Story={
  args:{session:{...session,checked:['supino','inclinado']},displayName:'Gabriele'},
  play:async({canvas,args})=>{
    const rebuke=cardioRebukeForSession(args.session)!;
    await waitFor(async()=>{
      await expect(canvas.getByText('Fiscal do cardio')).toBeVisible();
      await expect(canvas.getByText('Cardio pendente · 1/1')).toBeVisible();
      await expect(canvas.getByText('“'+rebuke.text+'”')).toBeVisible();
      await expect(canvas.queryByText(quoteForSession(args.session.id).character)).not.toBeInTheDocument();
    });
  }
};
