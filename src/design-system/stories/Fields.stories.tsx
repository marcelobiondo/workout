import type { Meta, StoryObj } from '@storybook/react-vite';
import { Checkbox, Select, SelectItem, TextInput, InlineNotification, Tile } from '@carbon/react';
import { useState } from 'react';

function Fields() {
  const [done,setDone]=useState(false);
  return <div className="ds-stack app-shell" style={{minHeight:0}}>
    <TextInput id="name" labelText="Nome da ficha" placeholder="Treino A"/>
    <TextInput id="weight" labelText="Carga (kg)" defaultValue="20" inputMode="decimal"/>
    <TextInput id="invalid" labelText="Repetições" invalid invalidText="Informe as repetições" placeholder="Ex.: 12"/>
    <TextInput id="disabled" labelText="Campo desabilitado" disabled placeholder="Sem carga"/>
    <Select id="group" labelText="Grupo de exercícios" defaultValue="peito">
      <SelectItem value="peito" text="Peito"/><SelectItem value="cardio" text="Cardio"/>
    </Select>
    <Checkbox id="completed" labelText="Exercício concluído" checked={done} onChange={(_,data)=>setDone(data.checked)}/>
    <InlineNotification kind="success" title="Ficha salva" subtitle="Seu treino está pronto." hideCloseButton/>
    <Tile>Superfície Carbon com cantos Workout.</Tile>
  </div>;
}
const meta = {title:'Componentes/Campos e superfícies',component:Fields} satisfies Meta<typeof Fields>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Formulario: Story = {};
