import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@carbon/react';
import { WorkoutCard } from '../patterns.tsx';
import { template, today, completedSession } from './fixtures.ts';
import { fn } from 'storybook/test';

const meta = {
  title:'Patterns/Workout card',
  component:WorkoutCard,
  args:{template,today,sessions:[completedSession],onStart:fn()},
  decorators:[Story=><div className="ds-pattern"><Story/></div>],
} satisfies Meta<typeof WorkoutCard>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Inicio: Story = {};
export const NovaFicha: Story = {args:{sessions:[]}};
export const Fichas: Story = {
  args:{onStart:undefined,onEdit:fn(),extra:<><Button kind="ghost" size="sm">Duplicar</Button><Button kind="danger--ghost" size="sm">Arquivar</Button></>},
};
