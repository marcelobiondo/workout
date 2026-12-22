import {useId} from 'react';
import {Button} from '@carbon/react';
import {Checkmark,Shuffle} from '@carbon/react/icons';
import {COLORS,randomWorkoutColor} from '../model.ts';

const COLOR_NAMES=['Azul','Verde','Roxo','Laranja','Rosa','Turquesa','Amarelo'] as const;
export function WorkoutColorPicker({value,onChange}:{value:string;onChange:(color:string)=>void}){
  const labelId=useId();
  return <div className="color-picker">
    <span className="field-label" id={labelId}>Cor no calendário</span>
    <div className="swatches" role="group" aria-labelledby={labelId}>
      {COLORS.map((color,i)=><button key={color} type="button" aria-label={COLOR_NAMES[i]} aria-pressed={value===color} className={'swatch '+(value===color?'selected':'')} style={{background:color}} onClick={()=>onChange(color)}>{value===color&&<Checkmark size={18} aria-hidden="true"/>}</button>)}
      <Button kind="tertiary" size="sm" renderIcon={Shuffle} type="button" onClick={()=>onChange(randomWorkoutColor(value))}>Aleatório</Button>
    </div>
    <span role="status" className="cds--visually-hidden">Cor selecionada: {COLOR_NAMES[COLORS.findIndex(color=>color===value)]??value}</span>
  </div>;
}
