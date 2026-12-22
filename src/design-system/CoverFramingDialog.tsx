import {useEffect,useId,useRef,useState,type PointerEvent} from 'react';
import {Button,InlineNotification,Slider} from '@carbon/react';
import {Checkmark,Close,Reset} from '@carbon/react/icons';
import {coverFramingStyle,coverOverflow,DEFAULT_COVER_FRAMING,dragCover,MAX_COVER_ZOOM,type CoverFraming} from '../cover-framing.ts';

type Props={
  src:string; initial?:CoverFraming; variant:'home'|'workout';
  onClose:()=>void; onApply:(framing:CoverFraming)=>void|Promise<void>;
};
function heroRatio(variant:Props['variant']){
  const width=window.innerWidth;
  const height=width>=1056?(variant==='home'?410:350):width>=672?(variant==='home'?380:320):(variant==='home'?348:290);
  return width/height;
}
export function CoverFramingDialog({src,initial=DEFAULT_COVER_FRAMING,variant,onClose,onApply}:Props){
  const dialog=useRef<HTMLDialogElement>(null);
  const title=useId(),description=useId();
  const [framing,setFraming]=useState<CoverFraming>(()=>({...initial}));
  const [size,setSize]=useState<{width:number;height:number}|null>(null);
  const [ratio,setRatio]=useState(()=>heroRatio(variant));
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const [dragging,setDragging]=useState(false);
  const drag=useRef<{id:number;x:number;y:number;initial:CoverFraming;overflow:{x:number;y:number}}|null>(null);
  useEffect(()=>{
    const el=dialog.current;
    if(!el)return;
    el.showModal();const root=document.documentElement,previous=root.style.overflow;root.style.overflow='hidden';
    return ()=>{if(el.open)el.close();root.style.overflow=previous;};
  },[]);
  useEffect(()=>{const resize=()=>setRatio(heroRatio(variant));window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize);},[variant]);
  const pointerDown=(e:PointerEvent<HTMLDivElement>)=>{
    if(busy||!size||!e.isPrimary||e.button!==0)return;
    const box=e.currentTarget.getBoundingClientRect();
    drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,initial:framing,overflow:coverOverflow(box.width,box.height,size.width,size.height,framing.zoom)};
    e.currentTarget.setPointerCapture(e.pointerId);setDragging(true);
  };
  const pointerMove=(e:PointerEvent<HTMLDivElement>)=>{
    const d=drag.current;if(!d||d.id!==e.pointerId)return;
    setFraming(dragCover(d.initial,e.clientX-d.x,e.clientY-d.y,d.overflow));
  };
  const pointerEnd=(e:PointerEvent<HTMLDivElement>)=>{if(drag.current?.id!==e.pointerId)return;drag.current=null;setDragging(false);};
  const apply=async()=>{
    if(!size||busy)return;
    setBusy(true);setError('');
    try{await onApply(framing);onClose();}catch(err){setError(err instanceof Error?err.message:'Não foi possível salvar o enquadramento.');}finally{setBusy(false);}
  };
  return <dialog ref={dialog} className="cover-framing-dialog" aria-labelledby={title} aria-describedby={description}
    onCancel={e=>{e.preventDefault();e.stopPropagation();if(!busy)onClose();}}>
    <div className="cover-framing-header"><h2 id={title}>Ajustar enquadramento</h2><button type="button" className="icon-button" aria-label="Fechar ajuste" disabled={busy} onClick={onClose}><Close size={24}/></button></div>
    <div className="cover-framing-body">
      <p id={description} className="muted">Arraste a foto para escolher a área visível e ajuste a aproximação.</p>
      <div className={'cover-framing-preview'+(dragging?' is-dragging':'')} style={{aspectRatio:ratio}}
        onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}>
        <img src={src} alt="Prévia do enquadramento" draggable={false} style={coverFramingStyle(framing)}
          onLoad={e=>{setSize({width:e.currentTarget.naturalWidth,height:e.currentTarget.naturalHeight});setError('');}}
          onError={()=>{setSize(null);setError('Não foi possível carregar a foto. Tente novamente.');}}/>
        <div aria-hidden="true" className="cover-framing-gradient"/>
      </div>
      <div className="cover-framing-fields">
        <Slider labelText="Zoom" min={100} max={MAX_COVER_ZOOM*100} step={5} value={Math.round(framing.zoom*100)} hideTextInput formatLabel={n=>n+'%'} disabled={busy||!size} onChange={({value})=>{if(typeof value==='number')setFraming(f=>f.zoom===value/100?f:{...f,zoom:value/100});}}/>
        <div className="cover-framing-axis">
          <Slider labelText="Horizontal" min={0} max={100} step={1} value={Math.round(framing.x)} hideTextInput disabled={busy||!size} onChange={({value})=>{if(typeof value==='number')setFraming(f=>Math.round(f.x)===value?f:{...f,x:value});}}/>
          <Slider labelText="Vertical" min={0} max={100} step={1} value={Math.round(framing.y)} hideTextInput disabled={busy||!size} onChange={({value})=>{if(typeof value==='number')setFraming(f=>Math.round(f.y)===value?f:{...f,y:value});}}/>
        </div>
      </div>
      {error&&<InlineNotification kind="error" title={error} hideCloseButton lowContrast/>}
      <Button kind="ghost" size="md" type="button" renderIcon={Reset} disabled={busy} onClick={()=>setFraming({...DEFAULT_COVER_FRAMING})}>Restaurar enquadramento</Button>
    </div>
    <div className="cover-framing-actions"><Button kind="secondary" type="button" disabled={busy} onClick={onClose}>Cancelar</Button><Button type="button" renderIcon={Checkmark} disabled={busy||!size} onClick={()=>void apply()}>{busy?'Salvando…':'Aplicar'}</Button></div>
  </dialog>;
}
