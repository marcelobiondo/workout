import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@carbon/react';
import { Add, Checkmark } from '@carbon/react/icons';
import { fn } from 'storybook/test';

const meta = {
  title: 'Componentes/Button',
  component: Button,
  args: { children: 'Concluir treino', kind: 'primary', size: 'lg', disabled: false, onClick: fn() },
  argTypes: {
    kind: { control: 'select', options: ['primary','secondary','tertiary','ghost','danger','danger--ghost','danger--tertiary'] },
    size: { control: 'select', options: ['sm','md','lg','xl','2xl'] },
    renderIcon: { control: false },
  },
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Primary: Story = { args: {renderIcon: Checkmark} };
export const Secondary: Story = {args:{kind:'secondary',children:'Cancelar treino'}};
export const Disabled: Story = {args:{disabled:true}};
export const Variantes: Story = {
  render: args => <div className="ds-row">
    <Button {...args} kind="primary" renderIcon={Add}>Nova ficha</Button>
    <Button {...args} kind="secondary">Cancelar</Button>
    <Button {...args} kind="tertiary">Adicionar grupo</Button>
    <Button {...args} kind="ghost">Editar</Button>
    <Button {...args} kind="danger">Arquivar</Button>
    <Button {...args} disabled>Indisponível</Button>
  </div>,
};
