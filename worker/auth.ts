import {reject,type Env} from './api.ts';
type Verify=(token:string,team:string,aud:string)=>Promise<{email?:unknown}>;
export async function authorize(req:Request,env:Env,verify:Verify):Promise<Response|null> {
  const team=env.ACCESS_TEAM_DOMAIN?.trim().replace(/\/$/,'');
  const audience=env.ACCESS_AUD?.trim(),owner=env.OWNER_EMAIL?.trim().toLowerCase();
  if(!team||!audience||!owner||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(team))return reject(503,'A autenticação do Workout ainda precisa ser configurada.');
  const token=req.headers.get('Cf-Access-Jwt-Assertion');
  if(!token)return reject(401,'Sessão não autenticada. Abra o endereço protegido do Workout novamente.');
  try{
    const claims=await verify(token,team,audience);
    if(typeof claims.email!=='string'||claims.email.toLowerCase()!==owner)return reject(403,'Esta conta não tem acesso ao Workout.');
    return null;
  }catch{return reject(401,'Sessão inválida ou expirada. Entre novamente.');}
}
