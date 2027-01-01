import type { Meta, StoryObj } from '@storybook/react-vite';
import { WorkoutHero } from '../patterns.tsx';
import { activeSession } from './fixtures.ts';
import { fn, expect, waitFor } from 'storybook/test';

const meta = {
  title:'Patterns/Hero de treino',
  component:WorkoutHero,
  args:{session:{...activeSession,startedAt:new Date(Date.now()-12*60*1000).toISOString()},back:fn()},
  decorators:[Story=><div className="ds-hero-wrap ds-pattern-wide app-shell" style={{minHeight:0}}><Story/></div>],
} satisfies Meta<typeof WorkoutHero>;
export default meta;
type Story = StoryObj<typeof meta>;
export const TreinoAtivo: Story = {
  play:async({canvas})=>{
    const timer=canvas.getByRole('timer',{name:'Tempo de treino'});
    await expect(timer).toBeVisible();
    const before=timer.textContent;
    await waitFor(()=>expect(timer.textContent).not.toBe(before),{timeout:2500});
  },
};

