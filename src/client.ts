import type {CoverFraming} from './cover-framing.ts';
import type {Bootstrap, Draft, Session} from './model.ts';

async function request<T>(path:string,options:RequestInit={}):Promise<T>{
  const headers=new Headers(options.headers);
  if(options.body)headers.set('content-type','application/json');
  const r=await fetch(path,{...options,headers,credentials:'same-origin',cache:'no-store'});
  const type=r.headers.get('content-type')||'';
  if(!type.includes('application/json'))throw new Error('Sua sessão pode ter expirado. Recarregue o aplicativo e entre novamente.');
  const data=await r.json();
  if(!r.ok)throw new Error(data.error||'Não foi possível concluir a ação.');
  return data as T;
}
const post=<T>(path:string,body:unknown={})=>request<T>(path,{method:'POST',body:JSON.stringify(body)});
export const api={
  load:()=>request<Bootstrap>('/api/bootstrap'),
  save:(draft:Draft,id?:string)=>id?request<{id:string}>('/api/templates/'+id,{method:'PUT',body:JSON.stringify(draft)}):post<{id:string}>('/api/templates',draft),
  remove:(id:string)=>request<{id:string}>('/api/templates/'+id,{method:'DELETE'}),
  start:(templateId:string)=>post<Session>('/api/sessions',{templateId}),
  check:(id:string,exerciseId:string,checked:boolean,setNumber?:number)=>post<Session>('/api/sessions/'+id+'/check',{exerciseId,checked,setNumber}),
  finish:(id:string)=>post<Session>('/api/sessions/'+id+'/finish'),
  cancel:(id:string)=>post<Session>('/api/sessions/'+id+'/cancel'),
  deleteSession:(id:string)=>request<{id:string}>('/api/sessions/'+id,{method:'DELETE'}),
  photo:(mime:string,data:string)=>post<{id:string}>('/api/photos',{mime,data}),
  cover:(data:string,framing?:CoverFraming)=>request<{version:string;framing:CoverFraming}>('/api/cover',{method:'PUT',body:JSON.stringify({mime:'image/jpeg',data,framing})}),
  reframeCover:(version:string,framing:CoverFraming)=>request<{version:string;framing:CoverFraming}>('/api/cover',{method:'PATCH',body:JSON.stringify({version,framing})}),
  resetCover:()=>request<{version:null}>('/api/cover',{method:'DELETE'})
};
async function jpegData(file:File,maxEdge:number) {
  if((file.type&&!file.type.startsWith('image/'))||file.size>15_000_000)throw new Error('Escolha uma imagem com até 15 MB.');
  const local=URL.createObjectURL(file);
  try {
    const img=await new Promise<HTMLImageElement>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error('Não foi possível ler a imagem.'));image.src=local;});
    const ratio=Math.min(1,maxEdge/Math.max(img.naturalWidth,img.naturalHeight)), c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(img.naturalWidth*ratio));c.height=Math.max(1,Math.round(img.naturalHeight*ratio));
    const ctx=c.getContext('2d');if(!ctx)throw new Error('Não foi possível processar a imagem.');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
    for(const quality of [0.84,0.75,0.65,0.5]){
      const data=c.toDataURL('image/jpeg',quality).split(',')[1];
      if(data&&data.length<=320_000)return data;
    }
    // Very detailed photos may still exceed the server limit: downsample instead of rejecting.
    for(let i=0;i<4;i++){
      c.width=Math.max(1,Math.round(c.width*0.8));c.height=Math.max(1,Math.round(c.height*0.8));
      ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
      const data=c.toDataURL('image/jpeg',0.65).split(',')[1];
      if(data&&data.length<=320_000)return data;
    }
    throw new Error('Não foi possível reduzir a imagem. Escolha outra foto.');
  } finally {URL.revokeObjectURL(local);}
}
export async function uploadPhoto(file:File) {
  const result=await api.photo('image/jpeg',await jpegData(file,384));return result.id;
}
export async function uploadCover(file:File) {
  return api.cover(await jpegData(file,1600));
}

export const prepareWorkoutCover=(file:File)=>jpegData(file,1600);
