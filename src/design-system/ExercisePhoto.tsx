import {useEffect,useId,useRef,useState} from 'react';
import {Close,Image as ImageIcon,ZoomIn} from '@carbon/react/icons';
import {type Exercise} from '../model.ts';
import {exerciseIllustration,type ExerciseIllustration} from '../exercise-illustrations.ts';

function Illustration({asset,alt,onError,thumbnail=false}:{asset:ExerciseIllustration;alt:string;onError:()=>void;thumbnail?:boolean}){
  return <span className="exercise-image-frame">
    <img className="exercise-atlas" src={asset.src} alt={alt} loading={thumbnail?'lazy':'eager'} onError={onError} style={{width:(asset.columns*100)+'%',height:(asset.rows*100)+'%',left:(-asset.column*100)+'%',top:(-asset.row*100)+'%'}}/>
  </span>;
}
export function Photo({exercise}:{exercise:Exercise}){
  const [failedPhoto,setFailedPhoto]=useState<string|null>(null);
  const [failedIllustration,setFailedIllustration]=useState<string|null>(null);
  const [open,setOpen]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null);
  const titleId=useId();
  const custom=exercise.photoId&&exercise.photoId!==failedPhoto?'/api/photos/'+exercise.photoId:null;
  const asset=exerciseIllustration(exercise.name);
  const illustration=asset&&asset.src!==failedIllustration?asset:null;
  const available=!!custom||!!illustration;
  const failPhoto=()=>setFailedPhoto(exercise.photoId??null);
  const failIllustration=()=>setFailedIllustration(asset?.src??null);
  useEffect(()=>{
    const el=dialog.current;
    if(!el||!open||!available)return;
    el.showModal();
    const previous=document.documentElement.style.overflow;
    document.documentElement.style.overflow='hidden';
    return ()=>{
      if(el.open)el.close();
      document.documentElement.style.overflow=previous;
    };
  },[open,available]);
  useEffect(()=>{if(!available)setOpen(false);},[available]);
  const close=()=>{dialog.current?.close();setOpen(false);trigger.current?.focus();};
  if(!available)return <div className="exercise-photo" aria-hidden="true"><ImageIcon size={24}/></div>;
  return <>
    <button ref={trigger} type="button" className="exercise-photo" aria-label={'Ampliar imagem de '+exercise.name} aria-haspopup="dialog" onClick={()=>setOpen(true)}>
      {custom?<img src={custom} alt="" loading="lazy" onError={failPhoto}/>:illustration&&<Illustration asset={illustration} alt="" thumbnail onError={failIllustration}/>}
      <span className="exercise-photo-zoom" aria-hidden="true"><ZoomIn size={14}/></span>
    </button>
    {open&&<dialog ref={dialog} className="exercise-image-dialog" aria-labelledby={titleId} onCancel={e=>{e.preventDefault();close();}} onClick={e=>{
      if(e.target!==e.currentTarget)return;
      const box=e.currentTarget.getBoundingClientRect();
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)close();
    }}>
      <div className="exercise-image-dialog-header"><h2 id={titleId}>{exercise.name}</h2><button className="icon-button" type="button" aria-label="Fechar imagem" onClick={close} autoFocus><Close size={24}/></button></div>
      <div className="exercise-image-dialog-body">
        {custom?<img className="exercise-custom-image" src={custom} alt={exercise.name} onError={failPhoto}/>:illustration&&<><Illustration asset={illustration} alt={'Ilustração de '+exercise.name} onError={failIllustration}/><p className="muted">Ilustração de referência gerada por IA.</p></>}
      </div>
    </dialog>}
  </>;
}
