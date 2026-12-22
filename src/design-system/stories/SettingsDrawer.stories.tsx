import type { Meta, StoryObj } from '@storybook/react-vite';
import {useState} from 'react';
import {useGlobals} from 'storybook/preview-api';
import {Button} from '@carbon/react';
import {DEFAULT_COVER_FRAMING,type CoverFraming} from '../../cover-framing.ts';
import {Menu} from '@carbon/react/icons';
import {SettingsDrawer,DEFAULT_HOME_COVER} from '../SettingsDrawer.tsx';

const meta={
  title:'Patterns/Menu de preferências',
  component:SettingsDrawer,
  args:{open:true,theme:'g100',onClose:()=>{},onTheme:()=>{},coverVersion:null,coverAvailable:true,coverBusy:false,onUpload:()=>{},onReposition:()=>{},onRestore:()=>{}},
  parameters:{layout:'fullscreen'},
  tags:['!autodocs'],
} satisfies Meta<typeof SettingsDrawer>;
export default meta;
type Story=StoryObj<typeof meta>;

export const Drawer:Story={
  render:function Render(args){
    const [globals,updateGlobals]=useGlobals();
    const [open,setOpen]=useState(args.open);
    const [custom,setCustom]=useState<string|null>(null);
    const [framing,setFraming]=useState<CoverFraming>(DEFAULT_COVER_FRAMING);
    const theme=globals.theme==='g10'?'g10':'g100';
    return <div style={{padding:20,minHeight:340}}>
      <Button renderIcon={Menu} onClick={()=>setOpen(true)}>Abrir menu</Button>
      <SettingsDrawer {...args} open={open} onClose={()=>setOpen(false)} theme={theme} onTheme={value=>updateGlobals({theme:value})}
        coverVersion={custom?'storybook-preview':null}
        previewSrc={custom??DEFAULT_HOME_COVER}
        coverFraming={framing} onUpload={(encoded,value)=>{setCustom('data:image/jpeg;base64,'+encoded);setFraming(value);}}
        onReposition={setFraming} onRestore={()=>{setCustom(null);setFraming(DEFAULT_COVER_FRAMING);}}/>
    </div>;
  }
};

