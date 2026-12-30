// Գրքի էջերը՝ ցանկ, գլուխներ, տեքստ։ Ամեն էջ՝ թանաքի և ոսկու կտավ + սեղմվող տեղեր
import {C,ink,gold,headpiece,margin,rule,cross} from './ornament.js';
export const PW=1200,PH=1800;
const L=118,R=1090,X=(L+R)/2;            // լուսանցքները՝ կռնակի կողմը լայն
const f=(s,n='S',w='')=>`${w} ${s}px ${n}`;
export function sheet(){const mk=()=>{const c=document.createElement('canvas');c.width=PW;c.height=PH;return c.getContext('2d',{willReadFrequently:false})};const p={i:mk(),g:mk(),W:PW,hits:[]};p.i.fillStyle='#fff';p.i.fillRect(0,0,PW,PH);p.g.fillStyle='#000';p.g.fillRect(0,0,PW,PH);return p}
const say=(p,t,x,y,font,col=C.ink,al='left')=>ink(p,col,c=>{c.font=font;c.textAlign=al;c.fillText(t,x,y)});
const sayG=(p,t,x,y,font,al='center')=>gold(p,c=>{c.font=font;c.textAlign=al;c.fillText(t,x,y)});
const width=(p,t,font)=>{p.i.font=font;return p.i.measureText(t).width};
function fit(p,t,s,max){while(width(p,t,f(s))>max)s-=1;return s}
/** Ցանկի էջ. rows՝ [անուն, գլուխներ, id], first՝ զարդարված առաջին էջ */
export function indexPage(title,rows,first,mark,no){
  const p=sheet();let y0,h;
  if(first){headpiece(p,L+6,250,R-L-12,300);const s=fit(p,title,86,R-L-60);say(p,title,X,672,f(s),C.red,'center');rule(p,X,722,560);y0=768;h=(1655-y0)/rows.length}
  else{say(p,title,X,150,f(44),C.red,'center');rule(p,X,192,420);y0=236;h=Math.min(126,(1655-y0)/rows.length)}
  rows.forEach(([name,n,id],i)=>{const y=y0+h*i,b=y+h*.5+18,on=id==mark,s=fit(p,name,54,R-L-190),w=width(p,name,f(s));
    say(p,name,L+8,b,f(s),on?C.red:C.ink);const nw=width(p,n,f(42,'S'));say(p,n,R-8,b,f(42),on?C.red:'#6d4a22','right');
    ink(p,'#a98650',c=>{for(let x=R-30-nw;x>L+w+34;x-=19){c.beginPath();c.arc(x,b-5,2.7,0,7);c.fill()}});
    p.hits.push({x:L-30,y,w:R-L+60,h,id,label:`${name}, ${n} գլուխ`})});
  say(p,no,X,1735,f(32,'SR'),'#8a683a','center');return p}
/** Գրքի առաջին էջը՝ անուն և գլուխների թվերը */
export function chaptersPage(name,n,read){
  const p=sheet();headpiece(p,L+90,190,R-L-180,215);const s=fit(p,name,92,R-L-40);say(p,name,X,528,f(s),C.red,'center');rule(p,X,580,520);
  const k=n<=30?5:n<=66?7:10,w=(R-L)/k,rows=Math.ceil(n/k),h=Math.min(w*.98,(1665-640)/rows),fs=Math.min(62,h*.5,w*.42);
  for(let i=1;i<=n;i++){const x=L+w*((i-1)%k),y=640+h*Math.floor((i-1)/k),on=i==read;
    if(k<10)gold(p,c=>{c.lineWidth=on?7:2.6;c.beginPath();const a=Math.min(w,h)*.40;c.arc(x+w/2,y+h/2,a,0,7);c.stroke()});
    say(p,i,x+w/2,y+h/2+fs*.35,f(fs),on?C.red:C.ink,'center');p.hits.push({x,y,w,h,ch:i,label:`Գլուխ ${i}`})}
  return p}
/** Գլխի տեքստը՝ բաժանված էջերի */
export function textPages(name,ch,verses,initial){
  const out=[],font=f(53,'G'),nf=f(30),lh=84;let p,x,y,ind=0,rest=0;
  const open=()=>{p=sheet();out.push(p);x=L;ind=0;
    if(out.length==1){say(p,name,X,196,f(80),C.red,'center');say(p,`Գլուխ ${ch}`,X,268,f(44,'SR'),'#6d4a22','center');rule(p,X,318,520);y=430}else{say(p,`${name} ${ch}`,X,110,f(34,'SR'),'#8a683a','center');y=218}};
  open();
  const nl=()=>{x=L;y+=lh;if(rest>0)rest--;ind=rest>0?ind:0;if(y>1690){open();rest=0;ind=0}x+=ind};
  verses.forEach((v,i)=>{let ws=v.replace(/\{\*\}/g,'').split(/\s+/);
    if(!i&&initial){ink(p,'#000',()=>{});p.i.font=f(330,'I');p.i.fillStyle='#000';p.i.fillText(initial,L-12,y+218);ind=150;rest=3;x=L+ind;if(ws[0]==initial)ws=ws.slice(1);else ws[0]=ws[0].slice(1)}
    else{const nw=width(p,i+1,nf);if(x+nw+9+width(p,ws[0],font)>R)nl();say(p,i+1,x,y-16,nf,C.red);x+=nw+9}
    for(const w of ws){const ww=width(p,w,font);if(x+ww>R)nl();say(p,w,x,y,font);x+=ww+15}x+=8});
  if(y<1500)rule(p,X,Math.max(y+110,900),420);
  out.forEach((q,i)=>say(q,`${i+1} / ${out.length}`,X,1750,f(30,'SR'),'#8a683a','center'));return out}
/** Շարված էջ՝ միայն թերթելու պահին երևալու համար */
export function filler(seed=1){const p=sheet();ink(p,'#6a5136',c=>{for(let y=190;y<1690;y+=74){let x=L;while(x<R-40){seed=(seed*16807)%2147483647;const w=30+seed%120;c.globalAlpha=.62;c.fillRect(x,y,Math.min(w,R-x),15);x+=w+22}}});p.g.fillStyle='#000';p.g.fillRect(0,0,PW,PH);return p}
export const blank=sheet;

// Ինչ է անում այս ֆայլը. նկարում է գրքի էջերը (ցանկ, գլուխներ, տեքստ)։ Կանչում է main.js-ը։
