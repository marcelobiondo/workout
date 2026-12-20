import {reject,type Env,type Identity} from './api.ts';
type Verify=(token:string,team:string,aud:string)=>Promise<{email?:unknown}>;

export async function authorize(req:Request,env:Env,verify:Verify):Promise<Response|Identity> {
  const team=env.ACCESS_TEAM_DOMAIN?.trim().replace(/\/$/,'');
  const audience=env.ACCESS_AUD?.trim(),owner=env.OWNER_EMAIL?.trim().toLowerCase();
  if(!team||!audience||!owner||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(team))return reject(503,'A autenticação do Workout ainda precisa ser configurada.');
  const token=req.headers.get('Cf-Access-Jwt-Assertion');
  if(!token)return reject(401,'Sessão não autenticada. Abra o endereço protegido do Workout novamente.');
  try{
    const claims=await verify(token,team,audience);
    const email=typeof claims.email==='string'?claims.email.trim().toLowerCase():'';
    const allowed=new Set((env.ADDITIONAL_EMAILS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean));
    if(!email||!/^\S+@\S+\.\S+$/.test(email)||(email!==owner&&!allowed.has(email)))return reject(403,'Esta conta não tem acesso ao Workout.');
    // The original owner keeps all pre-migration rows. Never derive this key from client input.
    const first=email.split('@')[0].split(/[._+-]/)[0];
    const displayName=email===owner?'Marcelo':first.charAt(0).toUpperCase()+first.slice(1);
    return {key:email===owner?'legacy-owner':'email:'+email,email,displayName};
  }catch{return reject(401,'Sessão inválida ou expirada. Entre novamente.');}
}
