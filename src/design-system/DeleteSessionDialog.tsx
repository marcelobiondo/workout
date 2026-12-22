import {useEffect,useId,useRef,useState} from 'react';
import {Button,InlineNotification} from '@carbon/react';
import {TrashCan} from '@carbon/react/icons';
import {formatDay,type Session} from '../model.ts';

export function DeleteSessionDialog({session,onClose,onDelete}:{session:Session;onClose:()=>void;onDelete:()=>Promise<void>}){
  const dialog=useRef<HTMLDialogElement>(null);
  const title=useId(),description=useId();
  const [pending,setPending]=useState(false),[error,setError]=useState('');
  const inFlight=useRef(false);
  useEffect(()=>{
    const el=dialog.current;
    if(!el)return;
    el.showModal();
    const root=document.documentElement,previous=root.style.overflow;root.style.overflow='hidden';
    return()=>{if(el.open)el.close();root.style.overflow=previous;};
  },[]);
  const confirm=async()=>{
    if(inFlight.current)return;
    inFlight.current=true;setPending(true);setError('');
    try{await onDelete();onClose();}
    catch(err){setError(err instanceof Error?err.message:'Não foi possível excluir o treino.');}
    finally{inFlight.current=false;setPending(false);}
  };
  return <dialog ref={dialog} role="alertdialog" className="delete-session-dialog" aria-labelledby={title} aria-describedby={description}
    onCancel={e=>{e.preventDefault();if(!pending)onClose();}}>
    <div className="delete-session-body">
      <h2 id={title}>Excluir treino?</h2>
      <p id={description}>O registro de <strong>{session.name}</strong> em {formatDay(session.day)} será removido do histórico. A ficha original será mantida. Esta ação não pode ser desfeita.</p>
      {error&&<InlineNotification kind="error" title={error} hideCloseButton lowContrast/>}
    </div>
    <div className="delete-session-actions">
      <Button kind="secondary" type="button" autoFocus disabled={pending} onClick={onClose}>Cancelar</Button>
      <Button kind="danger" type="button" renderIcon={TrashCan} disabled={pending} onClick={()=>void confirm()}>{pending?'Excluindo…':'Excluir treino'}</Button>
    </div>
  </dialog>;
}
