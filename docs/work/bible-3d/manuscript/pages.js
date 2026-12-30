// Գրքի էջերը՝ ցանկ, գլուխներ, տեքստ։ Ամեն էջ՝ թանաքի կտավ + սեղմվող տեղեր
export const PW=1200,PH=1488;
const L=118,R=1090,X=604,INK='#24150c',RED='#a82a18',SOFT='#6a4522';
const f=(s,n='S')=>`${s}px ${n}`;let art={};
export const setArt=a=>{art=a};
export function sheet(){const c=document.createElement('canvas');c.width=PW;c.height=PH;const i=c.getContext('2d');i.fillStyle='#fff';i.fillRect(0,0,PW,PH);return{i,hits:[]}}
const say=(p,t,x,y,font,col=INK,al='left')=>{const c=p.i;c.font=font;c.textAlign=al;c.fillStyle=col;c.fillText(t,x,y)};
const width=(p,t,font)=>{p.i.font=font;return p.i.measureText(t).width};
const fit=(p,t,s,max)=>{while(width(p,t,f(s))>max)s-=1;return s};
const line=(p,y,w)=>{const c=p.i;c.strokeStyle=RED;c.lineWidth=2.6;c.beginPath();c.moveTo(X-w/2,y);c.lineTo(X+w/2,y);c.stroke()};
const row=(p,[name,n,id],l,r,y,h,on)=>{const b=y+h*.5+18,s=fit(p,name,55,r-l-96),w=width(p,name,f(s)),nw=width(p,n,f(42)),c=p.i;
  say(p,name,l,b,f(s),on?RED:INK);say(p,n,r,b,f(42),on?RED:SOFT,'right');c.fillStyle='#a98650';for(let x=r-24-nw;x>l+w+22;x-=19){c.beginPath();c.arc(x,b-5,2.6,0,7);c.fill()}
  p.hits.push({x:l-20,y,w:r-l+40,h,id,label:`${name}, ${n} գլուխ`})};
/** Ցանկի էջ. rows՝ [անուն, գլուխներ, id]։ Առաջին էջը խորանի մեջ է (frame) */
export function indexPage(title,rows,frame,mark,no){
  const p=sheet();
  if(frame){p.i.drawImage(art[frame],0,0);const top=frame=='khB'?444:470;say(p,title,X,top+98,f(fit(p,title,76,740)),RED,'center');const y0=top+134,h=(1388-y0)/rows.length;rows.forEach((r,i)=>row(p,r,222,986,y0+h*i,h,r[2]==mark))}
  else{say(p,title,X,118,f(46),RED,'center');line(p,150,300);const y0=184,h=Math.min(126,(1384-y0)/rows.length);rows.forEach((r,i)=>row(p,r,L+8,R-8,y0+h*i,h,r[2]==mark))}
  say(p,no,X,1466,f(30,'SR'),'#8a683a','center');return p}
/** Գրքի գլուխները. a..b թվերը */
export function chaptersPage(name,a,b,read,no){
  const p=sheet(),n=b-a+1,col=n<=30;p.i.drawImage(art[col?'khA':'khC'],0,0);const s=fit(p,name,80,col?740:950);say(p,name,X,568,f(s),RED,'center');
  const l=col?206:L-10,r=col?1002:R+20,k=col?5:7,w=(r-l)/k,y0=604,rows=Math.max(col?5:7,Math.ceil(n/k)),h=Math.min(w*.98,(1396-y0)/rows),fs=Math.min(58,h*.46);
  for(let i=a;i<=b;i++){const q=i-a,x=l+w*(q%k),y=y0+h*Math.floor(q/k),on=i==read,c=p.i;c.strokeStyle=on?RED:'#b98a4e';c.lineWidth=on?5:2.2;c.beginPath();c.arc(x+w/2,y+h/2,Math.min(w,h)*.40,0,7);c.stroke();
    say(p,i,x+w/2,y+h/2+fs*.35,f(fs),on?RED:INK,'center');p.hits.push({x,y,w,h,ch:i,label:`Գլուխ ${i}`})}
  if(no)say(p,no,X,1466,f(30,'SR'),'#8a683a','center');return p}
/** Գլխի տեքստը՝ բաժանված էջերի */
export function textPages(name,ch,verses,initial){
  const out=[],font=f(54,'G'),nf=f(30),lh=84;let p,x,y,ind=0,rest=0;
  const open=()=>{p=sheet();out.push(p);x=L;ind=0;
    if(out.length==1){say(p,name,X,138,f(78),RED,'center');say(p,`Գլուխ ${ch}`,X,204,f(42,'SR'),SOFT,'center');line(p,242,360);y=342}else{say(p,`${name} ${ch}`,X,84,f(34,'SR'),'#8a683a','center');y=174}};
  open();
  const nl=()=>{x=L;y+=lh;if(rest>0)rest--;ind=rest>0?ind:0;if(y>1398){open();rest=0;ind=0}x+=ind};
  verses.forEach((v,i)=>{let ws=v.replace(/\{\*\}/g,'').split(/\s+/);
    if(!i&&initial){say(p,initial,L-12,y+218,f(330,'I'),'#000');ind=150;rest=3;x=L+ind;if(ws[0]==initial)ws=ws.slice(1);else ws[0]=ws[0].slice(1)}
    else{const nw=width(p,i+1,nf);if(x+nw+9+width(p,ws[0],font)>R)nl();say(p,i+1,x,y-16,nf,RED);x+=nw+9}
    for(const w of ws){const ww=width(p,w,font);if(x+ww>R)nl();say(p,w,x,y,font);x+=ww+15}x+=8});
  out.forEach((q,i)=>say(q,`${i+1} / ${out.length}`,X,1466,f(30,'SR'),'#8a683a','center'));return out}
export const blank=sheet;

// Ինչ է անում այս ֆայլը. նկարում է գրքի էջերը (ցանկ, գլուխներ, տեքստ)։ Կանչում է main.js-ը։
