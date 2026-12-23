import {PushPreferences} from './PushPreferences.tsx';
import {useEffect,useId,useRef,useState} from 'react';
import {Button,InlineNotification} from '@carbon/react';
import {Close,Image as ImageIcon,Crop} from '@carbon/react/icons';
import {WorkoutCoverImage} from './patterns.tsx';
import {CoverFramingDialog} from './CoverFramingDialog.tsx';
import {prepareWorkoutCover} from '../client.ts';
import {DEFAULT_COVER_FRAMING,type CoverFraming} from '../cover-framing.ts';

export const DEFAULT_HOME_COVER='/gym-cover.jpg';
export const homeCoverUrl=(version:string|null)=>version?'/api/cover?v='+encodeURIComponent(version):DEFAULT_HOME_COVER;

type Theme='g10'|'g100';
type Props={
  open:boolean;
  onClose:()=>void;
  theme:Theme;
  onTheme:(theme:Theme)=>void;
  coverVersion:string|null;
  coverAvailable:boolean;
  coverBusy:boolean;
  coverError?:string;
  coverFraming?:CoverFraming;
  onUpload:(encoded:string,framing:CoverFraming)=>void|Promise<void>;
  onReposition:(framing:CoverFraming)=>void|Promise<void>;
  onRestore:()=>void;
  // Optional static source for the isolated Storybook preview.
  previewSrc?:string;
};

export function SettingsDrawer({open,onClose,theme,onTheme,coverVersion,coverAvailable,coverBusy,coverError,coverFraming,onUpload,onReposition,onRestore,previewSrc}:Props){
  const dialog=useRef<HTMLDialogElement>(null);
  const [adjust,setAdjust]=useState<{src:string;encoded?:string;initial?:CoverFraming}|null>(null);
  const [processing,setProcessing]=useState(false),[imageError,setImageError]=useState('');
  const source=previewSrc??homeCoverUrl(coverVersion);
  const disabled=!coverAvailable||coverBusy||processing;
  useEffect(()=>{if(!open)setAdjust(null);},[open]);
  const choose=async(file:File)=>{
    setProcessing(true);setImageError('');
    try{const encoded=await prepareWorkoutCover(file);setAdjust({src:'data:image/jpeg;base64,'+encoded,encoded,initial:DEFAULT_COVER_FRAMING});}
    catch(err){setImageError(err instanceof Error?err.message:'Não foi possível ler a imagem.');}
    finally{setProcessing(false);}
  };
  const input=useRef<HTMLInputElement>(null);
  const titleId=useId();
  const imageLabelId=useId();
  useEffect(()=>{
    const el=dialog.current;
    if(!el)return;
    if(open&&!el.open)el.showModal();
    if(!open&&el.open)el.close();
    if(!open)return;
    const root=document.documentElement;
    const previous=root.style.overflow;
    root.style.overflow='hidden';
    return ()=>{
      root.style.overflow=previous;
      if(el.open)el.close();
    };
  },[open]);

  return <dialog id="workout-settings" ref={dialog} className="settings-drawer" aria-modal="true" aria-labelledby={titleId}
    onCancel={event=>{event.preventDefault();if(!adjust&&!coverBusy&&!processing)onClose();}}
    onClick={event=>{
      if(event.target!==event.currentTarget)return;
      const bounds=event.currentTarget.getBoundingClientRect();
      if(!adjust&&!coverBusy&&!processing&&(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom))onClose();
    }}>
    <div className="settings-drawer-header">
      <h2 id={titleId}>Preferências</h2>
      <button type="button" className="icon-button" aria-label="Fechar menu" disabled={coverBusy||processing} onClick={onClose}><Close size={24} aria-hidden="true"/></button>
    </div>
    <div className="settings-drawer-body">
      <section className="settings-section" aria-label="Tema">
        <h3>Tema</h3>
        <div className="settings-theme-options" role="group" aria-label="Escolher tema">
          <Button kind={theme==='g10'?'primary':'secondary'} aria-pressed={theme==='g10'} onClick={()=>onTheme('g10')}>Claro</Button>
          <Button kind={theme==='g100'?'primary':'secondary'} aria-pressed={theme==='g100'} onClick={()=>onTheme('g100')}>Escuro</Button>
        </div>
      </section>
      <section className="settings-section" aria-label="Notificações">
        <h3>Notificações</h3>
        <PushPreferences app="workout" active={open} enabledForUser={coverAvailable} preview={!!previewSrc}/>
      </section>
      <section className="settings-section" aria-labelledby={imageLabelId} aria-busy={coverBusy}>
        <h3 id={imageLabelId}>Imagem da tela inicial</h3>
        <p className="muted">Personalize a foto de capa da sua Home.</p>
        <div className="settings-cover-preview">
          <WorkoutCoverImage src={source} fallback={DEFAULT_HOME_COVER} className="settings-cover-image" framing={coverFraming}/>
        </div>
        <input ref={input} type="file" accept="image/*" hidden disabled={disabled} onChange={event=>{
          const file=event.currentTarget.files?.[0];
          event.currentTarget.value='';
          if(file&&!disabled)void choose(file);
        }}/>
        <Button className="settings-cover-action" kind="secondary" renderIcon={ImageIcon} disabled={disabled} onClick={()=>input.current?.click()}>{processing?'Processando…':coverBusy?'Salvando…':'Trocar imagem'}</Button>
        {coverVersion&&<Button className="settings-cover-action" kind="secondary" renderIcon={Crop} disabled={disabled} onClick={()=>setAdjust({src:source,initial:coverFraming})}>Reposicionar imagem</Button>}
        {coverVersion&&<Button className="settings-cover-action" kind="ghost" disabled={disabled} onClick={onRestore}>Restaurar imagem padrão</Button>}
        {imageError&&<InlineNotification kind="error" title={imageError} hideCloseButton lowContrast/>}
        {coverError&&<InlineNotification kind="error" title="Não foi possível alterar a imagem" subtitle={coverError} hideCloseButton lowContrast/>}
      </section>
    </div>
    {adjust&&<CoverFramingDialog src={adjust.src} variant="home" initial={adjust.initial} onClose={()=>setAdjust(null)} onApply={framing=>adjust.encoded?onUpload(adjust.encoded,framing):onReposition(framing)}/>}
  </dialog>;
}
