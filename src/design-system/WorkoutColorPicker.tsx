import {useId} from 'react';
import {Checkmark,Shuffle} from '@carbon/react/icons';
import {COLORS,randomWorkoutColor} from '../model.ts';

const COLOR_NAMES=['Azul','Verde','Roxo','Laranja','Rosa','Turquesa','Amarelo'] as const;
function checkColor(hex:string){
  const channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4);
  return .2126*channels[0]+.7152*channels[1]+.0722*channels[2]>.179?'#000':'#fff';
}
export function WorkoutColorPicker({value,onChange}:{value:string;onChange:(color:string)=>void}){
  const labelId=useId(),randomSelected=!COLORS.includes(value as typeof COLORS[number]);
  return <div className="color-picker">
    <span className="field-label" id={labelId}>Cor no calendário</span>
    <div className="swatches" role="group" aria-labelledby={labelId}>
      {COLORS.map((color,i)=><button key={color} type="button" aria-label={COLOR_NAMES[i]} aria-pressed={value===color} className={'swatch '+(value===color?'selected':'')} style={{background:color}} onClick={()=>onChange(color)}>{value===color&&<Checkmark size={18} aria-hidden="true"/>}</button>)}
      <button type="button" aria-label="Aleatório" title="Sortear uma cor" aria-pressed={randomSelected} className={'swatch swatch-random '+(randomSelected?'selected':'')} onClick={()=>onChange(randomWorkoutColor(value))}>
        <span className="swatch-random-inner" style={randomSelected?{background:value,color:checkColor(value)}:undefined}>{randomSelected?<Checkmark size={18} aria-hidden="true"/>:<Shuffle size={18} aria-hidden="true"/>}</span>
      </button>
    </div>
    <span role="status" className="cds--visually-hidden">Cor selecionada: {COLOR_NAMES[COLORS.findIndex(color=>color===value)]??value}</span>
  </div>;
}
