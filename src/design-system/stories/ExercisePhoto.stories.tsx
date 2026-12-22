import type {Meta,StoryObj} from '@storybook/react-vite';
import {expect} from 'storybook/test';
import {Photo} from '../ExercisePhoto.tsx';
import {CATALOG,newExercise} from '../../model.ts';

const meta={
  title:'Patterns/Ilustração de exercício',
  component:Photo,
  args:{exercise:{id:'example',name:'Supino reto',weight:20,sets:3,reps:'10'}},
} satisfies Meta<typeof Photo>;
export default meta;
type Story=StoryObj<typeof meta>;
export const Miniatura:Story={};
export const Ampliacao:Story={
  play:async({canvas,userEvent})=>{
    await userEvent.click(canvas.getByRole('button',{name:'Ampliar imagem de Supino reto'}));
    await expect(canvas.getByRole('dialog',{name:'Supino reto'})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Fechar imagem'}));
    await expect(canvas.queryByRole('dialog')).not.toBeInTheDocument();
  },
};
export const Catalogo:Story={
  render:()=> <div className="exercise-illustration-catalog">{Object.entries(CATALOG).filter(([,exercises])=>exercises.length>0).map(([group,exercises])=><section key={group}><h2>{group}</h2><div className="exercise-illustration-grid">{exercises.map(name=><div className="exercise-illustration-sample" key={name}><Photo exercise={{...newExercise(name,group),id:name}}/><span>{name}</span></div>)}</div></section>)}</div>,
};
