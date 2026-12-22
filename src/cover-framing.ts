// A normalized focal point and magnification; independent of any screen size.
export type CoverFraming = {x:number;y:number;zoom:number};
export const DEFAULT_COVER_FRAMING:CoverFraming={x:50,y:42,zoom:1};
export const MAX_COVER_ZOOM=3;
export function isCoverFraming(value:unknown):value is CoverFraming {
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const {x,y,zoom}=value as Partial<CoverFraming>;
  return typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=100
    &&typeof y==='number'&&Number.isFinite(y)&&y>=0&&y<=100
    &&typeof zoom==='number'&&Number.isFinite(zoom)&&zoom>=1&&zoom<=MAX_COVER_ZOOM;
}
export function coverFramingStyle(framing=DEFAULT_COVER_FRAMING) {
  const position=framing.x+'% '+framing.y+'%';
  return {objectPosition:position,transformOrigin:position,transform:'scale('+framing.zoom+')'};
}
export function coverOverflow(width:number,height:number,imageWidth:number,imageHeight:number,zoom:number) {
  const scale=Math.max(width/imageWidth,height/imageHeight)*zoom;
  return {x:Math.max(0,imageWidth*scale-width),y:Math.max(0,imageHeight*scale-height)};
}
export function dragCover(framing:CoverFraming,dx:number,dy:number,overflow:{x:number;y:number}):CoverFraming {
  const clamp=(n:number)=>Math.round(Math.max(0,Math.min(100,n))*100)/100;
  return {...framing,x:overflow.x>0.5?clamp(framing.x-dx/overflow.x*100):framing.x,y:overflow.y>0.5?clamp(framing.y-dy/overflow.y*100):framing.y};
}
