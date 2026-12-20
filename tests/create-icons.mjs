// Original, deterministic bitmap app icons. Three diagonal bars from the wordmark.
import {writeFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
const crcTable=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function crc(b){let c=0xffffffff;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return(c^0xffffffff)>>>0}
function chunk(name,d){const t=Buffer.from(name),h=Buffer.alloc(4),c=Buffer.alloc(4);h.writeUInt32BE(d.length);c.writeUInt32BE(crc(Buffer.concat([t,d])));return Buffer.concat([h,t,d,c]);}
for(const n of [192,512]){
  const b=Buffer.alloc(n*(1+3*n));for(let y=0;y<n;y++){for(let x=0;x<n;x++){const px=x/n,py=y/n,u=px-(.5-py)*.17;const marks=(u>.24&&u<.36&&py>.22&&py<.76)||(u>.43&&u<.55&&py>.32&&py<.76)||(u>.62&&u<.74&&py>.43&&py<.76);const pos=y*(1+3*n)+1+3*x;const color=marks?[120,169,255]:[22,22,22];b[pos]=color[0];b[pos+1]=color[1];b[pos+2]=color[2];}}
  const h=Buffer.alloc(13);h.writeUInt32BE(n,0);h.writeUInt32BE(n,4);h[8]=8;h[9]=2;
  const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(b)),chunk('IEND',Buffer.alloc(0))]);
  writeFileSync(new URL('../public/icon-'+n+'.png',import.meta.url),png);
}
