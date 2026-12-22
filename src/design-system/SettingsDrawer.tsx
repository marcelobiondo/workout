import {useEffect,useId,useRef} from 'react';
import {Button,InlineNotification} from '@carbon/react';
import {Close,Image as ImageIcon} from '@carbon/react/icons';
import {WorkoutCoverImage} from './patterns.tsx';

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
  onUpload:(file:File)=>void;
  onRestore:()=>void;
  // Optional static source for the isolated Storybook preview.
  previewSrc?:string;
};

export function SettingsDrawer({open,onClose,theme,onTheme,coverVersion,coverAvailable,coverBusy,coverError,onUpload,onRestore,previewSrc}:Props){
  const dialog=useRef<HTMLDialogElement>(null);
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
    onCancel={event=>{event.preventDefault();onClose();}}
    onClick={event=>{
      if(event.target!==event.currentTarget)return;
      const bounds=event.currentTarget.getBoundingClientRect();
      if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)onClose();
    }}>
    <div className="settings-drawer-header">
      <h2 id={titleId}>Preferências</h2>
      <button type="button" className="icon-button" aria-label="Fechar menu" onClick={onClose}><Close size={24} aria-hidden="true"/></button>
    </div>
    <div className="settings-drawer-body">
      <section className="settings-section" aria-label="Tema">
        <h3>Tema</h3>
        <div className="settings-theme-options" role="group" aria-label="Escolher tema">
          <Button kind={theme==='g10'?'primary':'secondary'} aria-pressed={theme==='g10'} onClick={()=>onTheme('g10')}>Claro</Button>
          <Button kind={theme==='g100'?'primary':'secondary'} aria-pressed={theme==='g100'} onClick={()=>onTheme('g100')}>Escuro</Button>
        </div>
      </section>
      <section className="settings-section" aria-labelledby={imageLabelId} aria-busy={coverBusy}>
        <h3 id={imageLabelId}>Imagem da tela inicial</h3>
        <p className="muted">Personalize a foto de capa da sua Home.</p>
        <div className="settings-cover-preview">
          <WorkoutCoverImage src={previewSrc??homeCoverUrl(coverVersion)} fallback={DEFAULT_HOME_COVER} className="settings-cover-image"/>
        </div>
        <input ref={input} type="file" accept="image/*" hidden disabled={!coverAvailable||coverBusy} onChange={event=>{
          const file=event.currentTarget.files?.[0];
          event.currentTarget.value='';
          if(file&&coverAvailable&&!coverBusy)onUpload(file);
        }}/>
        <Button className="settings-cover-action" kind="secondary" renderIcon={ImageIcon} disabled={!coverAvailable||coverBusy} onClick={()=>input.current?.click()}>{coverBusy?'Salvando…':'Trocar imagem'}</Button>
        {coverVersion&&<Button className="settings-cover-action" kind="ghost" disabled={!coverAvailable||coverBusy} onClick={onRestore}>Restaurar imagem padrão</Button>}
        {coverError&&<InlineNotification kind="error" title="Não foi possível alterar a imagem" subtitle={coverError} hideCloseButton lowContrast/>}
      </section>
    </div>
  </dialog>;
}
