import type {Meta,StoryObj} from '@storybook/react-vite';
import {useState} from 'react';
import {Button} from '@carbon/react';
import {fn,expect,within} from 'storybook/test';
import {DeleteSessionDialog} from '../DeleteSessionDialog.tsx';
import {completedSession} from './fixtures.ts';

const meta={title:'Patterns/Excluir treino',component:DeleteSessionDialog,args:{session:completedSession,onClose:fn(),onDelete:fn(async()=>{})},tags:['!autodocs']} satisfies Meta<typeof DeleteSessionDialog>;
export default meta;
type Story=StoryObj<typeof meta>;
export const Confirmacao:Story={
  render:function Render(args){
    const [open,setOpen]=useState(false);
    return <><Button kind="danger--ghost" onClick={()=>setOpen(true)}>Excluir treino</Button>{open&&<DeleteSessionDialog {...args} onClose={()=>{setOpen(false);args.onClose();}}/>}</>;
  },
  play:async({canvas,args,userEvent})=>{
    await userEvent.click(canvas.getByRole('button',{name:'Excluir treino'}));
    const dialog=canvas.getByRole('alertdialog',{name:'Excluir treino?'});
    await expect(dialog).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Cancelar'}));
    await expect(args.onDelete).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button',{name:'Excluir treino'}));
    await userEvent.click(within(dialog).getByRole('button',{name:'Excluir treino'}));
    await expect(args.onDelete).toHaveBeenCalledTimes(1);
  }
};
