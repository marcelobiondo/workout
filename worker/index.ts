import {createRemoteJWKSet,jwtVerify} from 'jose';
import {handleApi,type Env} from './api.ts';
import {authorize} from './auth.ts';
const jwks = new Map<string,ReturnType<typeof createRemoteJWKSet>>();
export default {
  async fetch(req:Request,env:Env):Promise<Response> {
    const url=new URL(req.url);
    if(!url.pathname.startsWith('/api/')) return env.ASSETS?.fetch(req) ?? new Response('Not found',{status:404});
    // Reject API requests until the Access policy and all three settings are installed.
    const identity=await authorize(req,env,async(token,team,audience)=>{
      let keys=jwks.get(team);
      if(!keys){keys=createRemoteJWKSet(new URL(team+'/cdn-cgi/access/certs'));jwks.set(team,keys);}
      const {payload}=await jwtVerify(token,keys,{issuer:team,audience,algorithms:['RS256'],requiredClaims:['exp','iat','sub','email']});
      return {email:payload.email};
    });
    if(identity instanceof Response)return identity;
    return handleApi(req,env,identity);
  }
};
