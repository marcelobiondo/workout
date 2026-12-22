import type { Meta, StoryObj } from '@storybook/react-vite';
import { WorkoutHero } from '../patterns.tsx';
import { activeSession } from './fixtures.ts';
import { fn } from 'storybook/test';

const meta = {
  title:'Patterns/Hero de treino',
  component:WorkoutHero,
  args:{session:activeSession,back:fn()},
  decorators:[Story=><div className="ds-hero-wrap ds-pattern-wide app-shell" style={{minHeight:0}}><Story/></div>],
} satisfies Meta<typeof WorkoutHero>;
export default meta;
type Story = StoryObj<typeof meta>;
export const TreinoAtivo: Story = {};
