import type { Meta, StoryObj } from '@storybook/react-vite';
import { Tile } from '@carbon/react';

const tokens = ['background','layer-01','layer-02','text-primary','text-secondary','link-primary','border-subtle','support-success','support-error','focus'];
function Foundations() {
  return <div className="ds-foundations">
    <section><h2>Cor · Carbon</h2><div className="ds-foundation-grid">
      {tokens.map(token => <Tile className="ds-sample" key={token}>
        <div className="ds-swatch" style={{ background: 'var(--cds-'+token+')' }}/>
        <code>--cds-{token}</code>
      </Tile>)}
    </div></section>
    <section><h2>Forma · Workout</h2><div className="ds-foundation-grid">
      <div className="ds-sample"><div className="ds-shape-sample" style={{borderRadius:0}}>Carbon · 0 px</div><small>Referência original</small></div>
      <div className="ds-sample"><div className="ds-shape-sample" style={{borderRadius:'var(--workout-radius)'}}>Workout · 8 px</div><code>--workout-radius</code></div>
    </div></section>
    <section><h2>Tipografia · IBM Plex Sans</h2><div className="ds-stack">
      <h1 className="ds-heading-05">Bora treinar!</h1>
      <h2 className="ds-heading-03">O que vamos treinar hoje?</h2>
      <p>Escolha sua ficha e comece o treino.</p><small className="muted">6 exercícios · Peito · Ombros</small>
    </div></section>
  </div>;
}
const meta = {title:'Foundations/Tokens e forma',component:Foundations} satisfies Meta<typeof Foundations>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Tokens: Story = {};
