import type {Meta,StoryObj} from '@storybook/react-vite';
import {useState} from 'react';
import {Button} from '@carbon/react';
import {CoverFramingDialog} from '../CoverFramingDialog.tsx';
import {WorkoutCoverImage} from '../patterns.tsx';
import {DEFAULT_COVER_FRAMING,type CoverFraming} from '../../cover-framing.ts';

const meta={title:'Patterns/Enquadramento de capa',component:CoverFramingDialog,args:{src:'/gym-cover.jpg',variant:'home',onClose:()=>{},onApply:()=>{}},tags:['!autodocs']} satisfies Meta<typeof CoverFramingDialog>;
export default meta;
type Story=StoryObj<typeof meta>;
export const Ajustar:Story={
  render:function Render(args){
    const [open,setOpen]=useState(false);
    const [framing,setFraming]=useState<CoverFraming>(DEFAULT_COVER_FRAMING);
    return <div style={{maxWidth:600}}>
      <div className="settings-cover-preview"><WorkoutCoverImage src={args.src} fallback="/gym-cover.jpg" className="settings-cover-image" framing={framing}/></div>
      <Button style={{marginTop:12}} onClick={()=>setOpen(true)}>Reposicionar imagem</Button>
      {open&&<CoverFramingDialog {...args} initial={framing} onClose={()=>setOpen(false)} onApply={setFraming}/>}
    </div>;
  }
};
