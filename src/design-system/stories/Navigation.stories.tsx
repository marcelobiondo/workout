import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Navigation } from '../patterns.tsx';

const meta = {title:'Patterns/Navegação',component:Navigation,args:{page:'today',className:'bottom-nav',onNavigate:()=>{}}} satisfies Meta<typeof Navigation>;
export default meta;
type Story = StoryObj<typeof meta>;
function MobileNav(){
  const [page,setPage]=useState<'today'|'templates'|'history'>('today');
  return <div className="ds-pattern ds-nav-wrap"><Navigation page={page} className="bottom-nav" onNavigate={setPage}/></div>;
}
export const Mobile: Story = {render:()=> <MobileNav/>};
