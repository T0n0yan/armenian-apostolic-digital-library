// Գիրքը. փակ կազմ → ցանկ → գլուխներ → տեքստ, թերթել մատով, մոմեր
import {createStage} from './gl.js';import {createCandles,listen} from './candles.js';import * as P from './pages.js';import {BOOKS,JOHN1} from './data.js';import {spring,ease,createTurner} from './turn.js';
const $=s=>document.getElementById(s),canvas=$('c'),hits=$('hits'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const img=async n=>{const i=new Image;i.src=`img/${n}.webp`;await i.decode();return i};
const [scene,...A]=await Promise.all([fetch('img/scene.json').then(r=>r.json()),...['khA','khB','khC'].map(img),...['S','SR','G','I'].map(f=>document.fonts.load('40px '+f,'ԱԻաի12'))]);P.setArt({khA:A[0],khB:A[1],khC:A[2]});
const stage=await createStage(canvas,scene);if(!stage)$('tip').textContent='Այս սարքում գիրքը չի բացվում',$('tip').classList.add('on');
const wide=()=>innerWidth>innerHeight*1.02;let day=matchMedia('(prefers-color-scheme:light)').matches;try{const s=localStorage.bibleDay;if(s)day=s=='1'}catch{}
// ───── էջերը. ինչ կա ամեն էջին, և հերթականությունը
const book=id=>BOOKS.find(b=>b[0]==id),list=t=>BOOKS.filter(b=>b[4]==t).map(b=>[b[1],b[3],b[0]]),cuts={1:[7,10,10],0:[7,11,10,10,10]};
const groups=t=>{let i=0;return cuts[t].map(n=>list(t).slice(i,i+=n))};let john;const text=()=>john??=P.textPages('Հովհաննես',1,JOHN1.map(v=>v[0]),'Ի');
const parts=n=>n<=50?[[1,n]]:Array.from({length:Math.ceil(n/50)},(_,i)=>[i*50+1,Math.min(n,i*50+50)]);
function make(k){const [a,b,c]=k.split(':');if(a=='i'){const g=groups(+b);return P.indexPage(+b?'Նոր Կտակարան':'Հին Կտակարան',g[c],+c?null:+b?'khA':'khB','JHN',`${+c+1} / ${g.length}`)}
  if(a=='b'){const q=book(b),s=parts(q[3]);return P.chaptersPage(q[1],...s[c],b=='JHN'?1:0,s.length>1?`${+c+1} / ${s.length}`:'')}if(a=='t')return text()[c];return P.blank()}
const seq=r=>r.k=='i'?groups(r.t).map((_,i)=>`i:${r.t}:${i}`):r.k=='b'?parts(book(r.id)[3]).map((_,i)=>`b:${r.id}:${i}`):r.k=='t'?text().map((_,i)=>`t:1:${i}`):['blank'];
const cache=new Map(),tex=k=>{if(k=='fill')k='t:1:'+Math.min(3,text().length-1);let e=cache.get(k);if(e)cache.delete(k);else{const p=make(k);e={t:stage.page(p),hits:p.hits}}cache.set(k,e);if(cache.size>16)for(const [q,v] of cache)if(q!='blank'&&q!='t:1:3'&&!T.used().has(q)&&q!=k){stage.free(v.t);cache.delete(q);break}return e};
// Հաջորդ էջերը պատրաստում ենք նախապես, հանգիստ պահին, որ թերթելը չկանգնի
let wq=[],wt=0;const idle=window.requestIdleCallback||(f=>setTimeout(f,60)),warm=ks=>{wq=ks.filter(k=>k&&!cache.has(k));if(!wt&&wq.length)wt=idle(function go(){wt=0;if(T.busy){wt=setTimeout(go,200);return}const k=wq.shift();if(k)tex(k);if(wq.length)wt=idle(go)})};
let R={k:'c'},n=0;const T=createTurner({still,done:()=>after(),wake:()=>wake()});
const single=()=>stage.kind=='p',pad=a=>a??'blank',spread=(r,n)=>{const s=seq(r);return single()?['blank',pad(s[n])]:r.k=='b'&&s.length==1?['blank',s[0]]:[pad(s[n]),pad(s[n+1])]},stepN=()=>single()?1:2;
const depth=r=>'cibt'.indexOf(r.k);
function go(r,m=0){const s=seq(r);m=Math.max(0,Math.min(s.length-1,m));if(!single())m-=m%2;const same=JSON.stringify(r)==JSON.stringify(R);if(same&&m==n)return;clear();
  if(r.k=='c'||R.k=='c'){const to=r.k=='c'?null:spread(r,m);R=r;n=m;ui();T.cover(to,r.k!='c');return}
  const dir=same?Math.sign(m-n):r.k=='i'&&R.k=='i'?(r.t?1:-1):depth(r)>depth(R)?1:-1;R=r;n=m;ui();T.turn(spread(R,n),dir,same||r.k=='t'?1:3)}
const can=d=>{const m=n+d*stepN(),L=seq(R).length;return m>=0&&m<L},up=()=>R.k=='t'?go({k:'b',id:'JHN'}):R.k=='b'?go({k:'i',t:book(R.id)[4]},R.page||0):go({k:'c'});
const next=d=>{if(R.k=='c'){if(d>0)go({k:'i',t:1})}else if(can(d))go(R,n+d*stepN());else if(d<0)up()};
function ui(){const c=R.k=='c';$('back').hidden=c;$('back').ariaLabel=R.k=='i'?'Փակել գիրքը':'Հետ գնալ';const t=R.k=='i'?R.t:R.k=='b'?book(R.id)[4]:1;for(const b of document.querySelectorAll('[data-t]'))b.setAttribute('aria-pressed',+b.dataset.t==t);$('seg').hidden=c;$('open').hidden=!c;$('mark').hidden=R.k=='t'}
// ───── սեղմվող տեղեր
const clear=()=>hits.replaceChildren(),spot=(l,t,w,h,label,f,cls='')=>{const e=document.createElement('button');Object.assign(e.style,{left:l+'px',top:t+'px',width:w+'px',height:h+'px'});e.className=cls;e.ariaLabel=label;e.onclick=()=>{if(!moved)f()};hits.append(e);return e};
function after(){clear();const now=T.now;
  if(!now){const a=stage.px(-.008,.19,.038),b=stage.px(.309,-.19,.038);spot(a[0],a[1],b[0]-a[0],b[1]-a[1],'Բացել Աստվածաշունչը',()=>next(1),'cover')}
  else now.forEach((k,j)=>{const s=j?1:-1,at=(x,y)=>stage.pagePx(s,s>0?x/P.PW:1-x/P.PW,1-y/P.PH);for(const h of tex(k).hits){const a=at(h.x,h.y),b=at(h.x+h.w,h.y+h.h),e=spot(Math.min(a[0],b[0]),a[1],Math.abs(b[0]-a[0]),b[1]-a[1],h.label,()=>h.ch?h.ch==1&&R.id=='JHN'?go({k:'t'}):tip('Նմուշում միայն Հովհաննես 1 գլուխն է'):go({k:'b',id:h.id,page:n}));if(h.id)e.onpointerdown=()=>warm([`b:${h.id}:0`])}});
  for(let i=0;i<3;i++){const [a,b]=stage.candle(i);spot(Math.min(a[0],b[0])-14,a[1]-14,Math.abs(a[0]-b[0])+28,Math.max(56,b[1]-a[1]),'Մոմ',()=>day?tip('Մոմը վառվում է մութ տեսքում'):candles.c[i].to?candles.snuff(i):candles.light(i),'wick')}
  warm(R.k=='c'?['fill','i:1:0','i:1:1','b:JHN:0']:[...[n+stepN(),n+stepN()+1,n-stepN(),n-stepN()+1].map(i=>seq(R)[i]),...(R.k=='i'?[`i:${1-R.t}:0`,`i:${1-R.t}:1`]:R.k=='b'?['t:1:0','t:1:1']:['b:JHN:0'])]);wake()}
// ───── մատով թերթել
let moved=false,hold=null;hits.addEventListener('pointerdown',e=>{moved=false;if(e.button)return;T.finish();hold={x:e.clientX,y:e.clientY,id:e.pointerId,v:0,lx:e.clientX,lt:e.timeStamp}});
addEventListener('pointermove',e=>{if(!hold||e.pointerId!=hold.id)return;const dx=e.clientX-hold.x;hold.v=.6*hold.v+.4*(e.clientX-hold.lx)/Math.max(1,e.timeStamp-hold.lt);hold.lx=e.clientX;hold.lt=e.timeStamp;
  const w=(stage.pagePx(1,1,.5)[0]-stage.pagePx(1,0,.5)[0])*(single()?1.05:1.75);
  if(!hold.on){if(Math.abs(dx)<8)return;moved=true;const d=dx<0?1:-1;if(still||R.k=='c'||!can(d)){hold=null;next(d);return}hold.d=d;hold.on=true;hold.m=n+d*stepN();hold.x=e.clientX;hits.classList.add('drag');clear();T.grab(spread(R,hold.m),d);return}
  T.drag(-hold.d*(e.clientX-hold.x)/w)});
const drop=e=>{if(!hold||e.pointerId!=hold.id)return;const h=hold;hold=null;hits.classList.remove('drag');if(!h.on)return;const w=stage.pagePx(1,1,.5)[0]-stage.pagePx(1,0,.5)[0];if(T.release(-h.d*h.v,-h.d*h.v*1000/w,e.type=='pointercancel'))n=h.m;ui()};
addEventListener('pointerup',drop);addEventListener('pointercancel',drop);addEventListener('keydown',e=>{if(e.key=='ArrowRight')next(1);if(e.key=='ArrowLeft')next(-1);if(e.key=='Escape'&&R.k!='c')up()});
// ───── լույս և շարժում
const candles=createCandles(()=>wake()),D=spring(day?1:0,3.4),out=spring(0,2.2),pan=spring(0,3.6);let raf=0,last=0,time=0,slow=0,ratio=Math.min(devicePixelRatio||1,2.2);const wake=()=>{raf||=requestAnimationFrame(frame)};
function frame(ms){raf=0;const gap=ms-last,dt=Math.min(.034,gap>250?.016:gap/1000);last=ms;time+=dt;const turning=T.busy;T.step(dt);const busy=candles.step(time,dt,still),fire=Math.max(...candles.c.map(c=>c.a));
  let go=D.to(day?1:0,dt)|out.to(1-Math.min(1,fire),dt)|pan.to(R.k=='c'?0:1,dt,still);stage.pan=ease(Math.min(1,Math.max(0,pan.v)));
  const d=D.v,S=T.state(),L={day:d*.80,moon:(1-d)*(.62+out.v*1.9),c:candles.c.map(c=>(c.w||0)*(1-d)*1.0),exp:1.1-.16*d},t=k=>k&&tex(k).t;
  if(canvas.width){stage.draw({L,right:t(S.under[1]),left:t(S.under[0]),leaves:S.leaves.map(l=>({t:l.t,a:t(l.ka),b:t(l.kb)})),cover:S.cover,shut:S.shut,fx:busy?candles.fx():null,time});canvas.classList.add('on')}
  if(turning){slow=gap>30?slow+1:Math.max(0,slow-1);if(slow>8&&ratio>1.2){ratio*=.82;slow=0;stage.layout(innerWidth,innerHeight,ratio)}}
  if(pan.moved&&!T.busy&&pan.v==(R.k=='c'?0:1)){pan.moved=false;after()}if(!document.hidden&&(T.busy||go||busy))wake()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMic?.();else wake()});
async function size(){const k=wide()?'d':'p';if(stage.kind!=k){await stage.view(k);if(R.k!='c'){if(k=='d')n-=n%2;T.set(spread(R,n))}}stage.layout(innerWidth,innerHeight,ratio);T.finish();after()}
let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(size,60)});
let tt;function tip(s,ms=3200){$('tip').textContent=s;$('tip').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('tip').classList.remove('on'),ms)}
function setDay(v){day=v;document.body.classList.toggle('day',v);$('theme').ariaLabel=v?'Միացնել մութ տեսքը':'Միացնել լույս տեսքը';try{localStorage.bibleDay=+v}catch{}if(v){stopMic?.();candles.snuff(null,true)}else candles.light();wake()}
$('theme').onclick=()=>setDay(!day);$('back').onclick=up;$('open').onclick=()=>next(1);$('mark').onclick=()=>go({k:'t'});for(const b of document.querySelectorAll('[data-t]'))b.onclick=()=>go({k:'i',t:+b.dataset.t});
let stopMic=null;const micOff=()=>{stopMic=null;$('mic').setAttribute('aria-pressed',false);$('mic').style.removeProperty('--v')};
$('mic').onclick=async()=>{if(stopMic)return stopMic();if(!candles.lit)return candles.light();try{stopMic=await listen((s,dt)=>{$('mic').style.setProperty('--v',Math.max(0,s).toFixed(2));candles.blow(s,dt);if(!candles.lit&&stopMic){stopMic();tip('Մոմերը հանգան։ Սեղմիր մոմին, որ նորից վառվի։')}},micOff);$('mic').setAttribute('aria-pressed',true);tip('Թեթև փչիր հեռախոսի ներքևի կողմին',5000)}catch{micOff();tip('Միկրոֆոնը չբացվեց։ Claude հավելվածում այն չի աշխատում, էջը բացիր Chrome-ով կամ Safari-ով։ Մոմին սեղմելով էլ է հանգում։',7000)}};
await size();document.body.classList.toggle('day',day);ui();if(!day)setTimeout(()=>candles.light(),350);wake();
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();setTimeout(()=>location.reload(),400)});
window.__b={pan,candles,go,next,stage,T,get s(){return{R,n,now:T.now,busy:T.busy,ratio,D:D.v}},setDay};

// Ինչ է անում այս ֆայլը. կապում է գիրքը, մատի շարժումը, մոմերը և կոճակները։ Բացվում է index.html-ից։
