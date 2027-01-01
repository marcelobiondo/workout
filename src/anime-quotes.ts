import type {Session} from './model.ts';

// Short, attributed lines; Portuguese renderings are free translations unless
// the original catchphrase is retained. Source links: docs/anime-quotes.md.
export type AnimeQuote={id:string;text:string;character:string;anime:string};
export const ANIME_QUOTES:readonly AnimeQuote[]=[
  {id:'saitama-ok',text:'Ok.',character:'Saitama',anime:'One Punch Man'},
  {id:'zoro-nothing',text:'Nada aconteceu.',character:'Roronoa Zoro',anime:'One Piece'},
  {id:'all-might',text:'Vá além! Plus Ultra!',character:'All Might',anime:'My Hero Academia'},
  {id:'vegeta',text:'É mais de oito mil!',character:'Vegeta',anime:'Dragon Ball Z'},
  {id:'naruto',text:'Dattebayo!',character:'Naruto Uzumaki',anime:'Naruto'},
  {id:'jotaro',text:'Yare yare daze.',character:'Jotaro Kujo',anime:"JoJo’s Bizarre Adventure"},
  {id:'thorfinn',text:'Eu não tenho inimigos.',character:'Thorfinn',anime:'Vinland Saga'},
  {id:'kenshiro',text:'Você já está morto.',character:'Kenshiro',anime:'Hokuto no Ken'},
  {id:'kamina',text:'Acredite no Kamina que acredita em você!',character:'Kamina',anime:'Tengen Toppa Gurren Lagann'},
  {id:'luffy',text:'Eu faço isso porque quero.',character:'Monkey D. Luffy',anime:'One Piece'},
  {id:'hinata',text:'Precisa de motivo para não querer perder?',character:'Shouyou Hinata',anime:'Haikyu!!'},
  {id:'eren',text:'Vou destruí-los!',character:'Eren Yeager',anime:'Attack on Titan'},
  {id:'spike',text:'Bang.',character:'Spike Spiegel',anime:'Cowboy Bebop'},
];
// The session ID is randomly generated once when starting a workout. Hash it
// for variety without rerolling the line on render, refresh or theme change.
function sessionIndex(sessionId:string,length:number):number{
  let hash=2166136261;
  for(const c of sessionId){hash=Math.imul(hash^c.charCodeAt(0),16777619);}
  return (hash>>>0)%length;
}

export function quoteForSession(sessionId:string):AnimeQuote{
  return ANIME_QUOTES[sessionIndex(sessionId,ANIME_QUOTES.length)];
}

// Original, playful lines written for Workout, not attributed to anime characters.
export const CARDIO_REBUKES:readonly string[]=[
  'O arco de treinamento termina depois do cardio, protagonista!',
  'Derrotou os pesos e deixou o chefão final na esteira? Aí não!',
  'Cardio não é episódio filler, viu? Na próxima, sem pular!',
  'A ficha não tem botão de pular abertura quando o assunto é cardio!',
  'A academia ligou: o cardio ainda está esperando o seu arco de redenção.',
  'Seu rival de anime estaria decepcionado. Cadê o cardio?',
  'Pular o cardio não desbloqueia transformação secreta, tá?',
  'O cardio ficou de figurante no treino de hoje? Na próxima, dá um papel principal pra ele!',
];
export function cardioRebukeForSession(session:Pick<Session,'id'|'groups'|'checked'|'status'>){
  if(session.status!=='completed')return null;
  const cardio=session.groups.filter(group=>group.name==='Cardio').flatMap(group=>group.exercises);
  const checked=new Set(session.checked);
  const pending=cardio.filter(ex=>!checked.has(ex.id)).length;
  if(!pending)return null;
  return {text:CARDIO_REBUKES[sessionIndex(session.id,CARDIO_REBUKES.length)],pending,total:cardio.length};
}
