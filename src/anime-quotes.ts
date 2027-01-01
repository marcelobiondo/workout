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
export function quoteForSession(sessionId:string):AnimeQuote{
  let hash=2166136261;
  for(const c of sessionId){hash=Math.imul(hash^c.charCodeAt(0),16777619);}
  return ANIME_QUOTES[(hash>>>0)%ANIME_QUOTES.length];
}
