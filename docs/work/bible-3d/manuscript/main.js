// Գիրքը. ցանկ → գլուխներ → տեքստ, թերթել մատով, մոմեր
import {createStage} from './gl.js';import {createCandles,listen} from './candles.js';import * as P from './pages.js';import {BOOKS,JOHN1} from './data.js';
const $=s=>document.getElementById(s),canvas=$('c'),hits=$('hits'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const scene=await(await fetch('img/scene.json')).json();await Promise.all(['S','SR','G','I'].map(f=>document.fonts.load('40px '+f,'ԱԻաի12')));
const stage=await createStage(canvas,scene);if(!stage)$('tip').textContent='Այս սարքում գիրքը չի բացվում',$('tip').classList.add('on');
const wide=()=>innerWidth>innerHeight*1.02;let day=matchMedia('(prefers-color-scheme:light)').matches,D=day?1:0,out=0,raf=0,last=0,T=0;try{const s=localStorage.bibleDay;if(s)day=s=='1',D=+day}catch{}
// ───── էջերի հաջորդականությունը
const cache=new Map(),tex=k=>{let e=cache.get(k);if(!e){const p=make(k);e={...stage.page(p),hits:p.hits};cache.set(k,e);if(cache.size>14)for(const [q,v] of cache)if(q!='blank'&&q!='fill'&&!used().has(q)){stage.free(v);cache.delete(q);break}}else{cache.delete(k);cache.set(k,e)}return e};
const list=t=>BOOKS.filter(b=>b[4]==t).map(b=>[b[1],b[3],b[0]]),cuts={1:[9,9,9],0:[9,13,13,13]};let john;
const groups=t=>{let i=0;return cuts[t].map(n=>list(t).slice(i,i+=n))};
function make(k){const [a,b,c]=k.split(':');if(a=='i'){const g=groups(+b);return P.indexPage(+b?'Նոր Կտակարան':'Հին Կտակարան',g[c],c==0,'JHN',`${+c+1} / ${g.length}`)}
  if(a=='b'){const q=BOOKS.find(x=>x[0]==b);return P.chaptersPage(q[1],q[3],b=='JHN'?1:0)}
  if(a=='t'){john??=P.textPages('Հովհաննես',1,JOHN1.map(v=>v[0]),'Ի');return john[c]}return a=='fill'?P.filler(7):P.blank()}
const seq=r=>r.k=='i'?groups(r.t).map((_,i)=>`i:${r.t}:${i}`):r.k=='b'?['b:'+r.id]:(john??=P.textPages('Հովհաննես',1,JOHN1.map(v=>v[0]),'Ի')).map((_,i)=>`t:1:${i}`);
let R={k:'i',t:1},n=0;const pad=a=>a??'blank',spread=(r,n)=>{const s=seq(r);return stage.kind=='p'?['blank',pad(s[n])]:r.k=='b'?['blank',s[0]]:[pad(s[n]),pad(s[n+1])]},stepN=()=>stage.kind=='p'?1:2;
let now=null,leaves=[],hold=null;const used=()=>new Set([...(now||[]),...leaves.flatMap(l=>[l.ka,l.kb]),...(leaves.under||[])]);
// ───── թերթել. dir 1՝ առաջ, −1՝ հետ
const ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;
function turn(to,dir,many=1){finish();const from=now,L=[];many=still?0:many;if(!many){now=to;after();return}
  for(let i=0;i<many;i++){const f=dir>0?i==0:i==many-1,e=dir>0?i==many-1:i==0;L.push({ka:dir>0?(f?from[1]:'fill'):(e&&many==1||i==many-1?to[1]:'fill'),kb:dir>0?(e?to[0]:'fill'):(i==0?from[0]:'fill'),t:dir>0?0:1,d:i*(many>1?95:0),dir})}
  if(dir<0&&many==1)L[0].ka=to[1],L[0].kb=from[0];leaves=L;leaves.under=dir>0?[from[0],to[1]]:[to[0],from[1]];leaves.to=to;leaves.dur=many>1?620:760;leaves.t0=performance.now();clear();wake()}
function finish(){if(leaves.length){now=leaves.to;leaves=[];after()}}
const depth=r=>r.k=='i'?0:r.k=='b'?1:2;
function go(r,m=0){const s=seq(r);m=Math.max(0,Math.min(s.length-1,m));if(stage.kind!='p')m-=m%2;const same=JSON.stringify(r)==JSON.stringify(R);if(same&&m==n)return;const dir=same?Math.sign(m-n):r.k=='i'&&R.k=='i'?(r.t?1:-1):depth(r)>depth(R)?1:-1;const far=!same&&(r.k=='b'||R.k!='t'&&r.k!='t'||r.k=='i')?4:1;
  R=r;n=m;ui();turn(spread(R,n),dir,far)}
const can=d=>{const m=n+d*stepN(),L=seq(R).length;return m>=0&&m<L};
const next=d=>{if(can(d))go(R,n+d*stepN());else if(d<0&&R.k!='i')up()};const up=()=>R.k=='t'?go({k:'b',id:'JHN'}):go({k:'i',t:BOOKS.find(b=>b[0]==R.id)[4]},R.page||0);
function ui(){$('back').hidden=R.k=='i';const t=R.k=='i'?R.t:R.k=='b'?BOOKS.find(b=>b[0]==R.id)[4]:1;for(const b of document.querySelectorAll('[data-t]'))b.setAttribute('aria-pressed',+b.dataset.t==t);$('mark').hidden=R.k=='t'}
// ───── սեղմվող տեղեր
const clear=()=>hits.replaceChildren();
function after(){clear();if(!now)return;now.forEach((k,j)=>{const s=j?1:-1;for(const h of tex(k).hits){const u=x=>s>0?x/P.PW:1-x/P.PW,a=stage.pagePx(s,u(s>0?h.x:h.x+0),1-h.y/P.PH),b=stage.pagePx(s,u(h.x+h.w),1-(h.y+h.h)/P.PH),e=document.createElement('button');
    Object.assign(e.style,{left:Math.min(a[0],b[0])+'px',top:a[1]+'px',width:Math.abs(b[0]-a[0])+'px',height:b[1]-a[1]+'px'});e.ariaLabel=h.label;e.onclick=()=>{if(moved)return;h.ch?h.ch==1&&R.id=='JHN'?go({k:'t'}):tip('Նմուշում միայն Հովհաննես 1 գլուխն է'):go({k:'b',id:h.id,page:n})};hits.append(e)}});
  for(let i=0;i<3;i++){const [a,b]=stage.candle(i),e=document.createElement('button');e.className='wick';Object.assign(e.style,{left:a[0]-22+'px',top:a[1]-26+'px',width:'44px',height:Math.max(60,b[1]-a[1]+20)+'px'});e.ariaLabel='Մոմ';e.onclick=()=>{if(moved)return;if(day)return tip('Մոմը վառվում է մութ տեսքում');candles.c[i].to?candles.snuff(i):candles.light(i)};hits.append(e)}wake()}
// ───── մատով թերթել
let moved=false;hits.addEventListener('pointerdown',e=>{moved=false;if(e.button)return;finish();const q=stage.toPage(e.clientX,e.clientY);hold={x:e.clientX,y:e.clientY,id:e.pointerId,v:0,lx:e.clientX,lt:e.timeStamp,q}});
addEventListener('pointermove',e=>{if(!hold||e.pointerId!=hold.id)return;const dx=e.clientX-hold.x;hold.v=.6*hold.v+.4*(e.clientX-hold.lx)/Math.max(1,e.timeStamp-hold.lt);hold.lx=e.clientX;hold.lt=e.timeStamp;
  if(!hold.on){if(Math.abs(dx)<9)return;moved=true;const d=dx<0?1:-1;if(!can(d)&&!(d<0&&R.k!='i')){hold=null;return}hold.d=d;hold.on=true;hits.classList.add('drag');if(still||!can(d)){next(d);hold=null;return}const m=n+d*stepN(),to=spread(R,m),f=now;leaves=[d>0?{ka:f[1],kb:to[0],t:0,dir:1}:{ka:to[1],kb:f[0],t:1,dir:-1}];leaves.under=d>0?[f[0],to[1]]:[to[0],f[1]];leaves.to=to;leaves.m=m;leaves.drag=true;clear()}
  const [a]=stage.pagePx(1,1,.5),[z]=stage.pagePx(1,0,.5),w=(a-z)*(stage.kind=='p'?1.05:1.75),u=Math.min(1,Math.max(0,-hold.d*dx/w));leaves[0].t=hold.d>0?Math.min(.985,u*.98+.012):Math.max(.015,1-u*.98-.012);wake()});
const drop=e=>{if(!hold||e.pointerId!=hold.id)return;const h=hold;hold=null;hits.classList.remove('drag');if(!h.on)return;const l=leaves[0],p=h.d>0?l.t:1-l.t,ok=e.type!='pointercancel'&&(p>.42||-h.d*h.v>.35);leaves.drag=false;leaves.from=l.t;leaves.goal=(ok==h.d>0)?1:0;leaves.dur=Math.max(240,640*Math.abs(leaves.goal-l.t));leaves.t0=performance.now();leaves.ok=ok;if(!ok)leaves.to=[...now];else n=leaves.m;wake()};
addEventListener('pointerup',drop);addEventListener('pointercancel',drop);addEventListener('keydown',e=>{if(e.key=='ArrowRight')next(1);if(e.key=='ArrowLeft')next(-1);if(e.key=='Escape'&&R.k!='i')up()});
// ───── լույս և շարժում
const candles=createCandles(()=>wake());const wake=()=>{raf||=requestAnimationFrame(frame)};let slow=0,ratio=Math.min(devicePixelRatio||1,2.5),skip=0;
function frame(ms){raf=0;const dt=Math.min(.05,(ms-last)/1000||.016);const flip=leaves.length;last=ms;T+=dt;
  if(leaves.length&&!leaves.drag){let end=true;const e=performance.now()-leaves.t0;for(const l of leaves){if(leaves.goal!=null){const k=Math.min(1,e/leaves.dur);l.t=leaves.from+(leaves.goal-leaves.from)*(1-(1-k)**3);if(k<1)end=false}else{const k=Math.max(0,Math.min(1,(e-l.d)/leaves.dur));l.t=l.dir>0?ease(k):1-ease(k);if(k<1)end=false}}if(end)finish()}
  const busy=candles.step(T,dt,still);const g=day?1:0;D+=(g-D)*Math.min(1,dt*3.2);if(Math.abs(g-D)<.003)D=g;const fire=Math.max(...candles.c.map(c=>c.a)),o=1-fire;out+=(o-out)*Math.min(1,dt*1.6);if(Math.abs(o-out)<.004)out=o;
  const L={day:D*.80,moon:(1-D)*(.46+out*1.6),c:candles.c.map(c=>(c.w||0)*(1-D)*.95),exp:1.12};const S=leaves.length?leaves.under:now;
  if(S&&canvas.width){stage.draw(L,tex(S[1]),tex(S[0]),leaves.map(l=>({t:l.t,a:tex(l.ka),b:tex(l.kb)})),busy?candles.fx():null,T);canvas.classList.add('on')}
  if(flip){slow=dt>.034?slow+1:Math.max(0,slow-1);if(slow>9&&ratio>1.25){ratio*=.82;slow=0;fitTo()}}
  if(leaves.length||D!=g||out!=o)wake();else if(busy&&!document.hidden)still?wake():setTimeout(wake,fire>0?16:8)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMic?.();else wake()});
async function size(){const k=wide()?'d':'p';if(stage.kind!=k){await stage.view(k);if(now){if(k=='d')n-=n%2;now=spread(R,n)}}fitTo();leaves=[];now??=spread(R,n);after()}
const fitTo=()=>{const h=innerHeight;stage.layout(innerWidth,h,ratio,stage.kind=='p'?{rise:.152,bottom:62}:{rise:.05,bottom:58})};
let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(size,60)});
let tt;function tip(s,ms=3200){$('tip').textContent=s;$('tip').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('tip').classList.remove('on'),ms)}
function setDay(v){day=v;document.body.classList.toggle('day',v);$('theme').ariaLabel=v?'Միացնել մութ տեսքը':'Միացնել լույս տեսքը';try{localStorage.bibleDay=+v}catch{}if(v){stopMic?.();candles.snuff(null)}else candles.light();wake()}
$('theme').onclick=()=>setDay(!day);$('back').onclick=up;$('mark').onclick=()=>go({k:'t'});for(const b of document.querySelectorAll('[data-t]'))b.onclick=()=>go({k:'i',t:+b.dataset.t});
let stopMic=null;const micOff=()=>{stopMic=null;$('mic').setAttribute('aria-pressed',false)};
$('mic').onclick=async()=>{if(stopMic)return stopMic();if(!candles.lit)return candles.light();try{stopMic=await listen((s,dt)=>{candles.blow(s,dt);if(!candles.lit&&stopMic){stopMic();tip('Մոմերը հանգան։ Սեղմիր մոմին, որ նորից վառվի։')}},micOff);$('mic').setAttribute('aria-pressed',true);tip('Փչիր հեռախոսի ներքևի կողմին',6000)}catch{micOff();tip('Միկրոֆոնը չբացվեց։ Claude հավելվածում այն չի աշխատում, էջը բացիր Chrome-ով կամ Safari-ով։ Մոմին սեղմելով էլ է հանգում։',7000)}};
await size();document.body.classList.toggle('day',day);ui();if(!day)candles.light();wake();requestIdleCallback?.(()=>{tex('fill');for(const k of['i:1:1','b:JHN'])tex(k)});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();setTimeout(()=>location.reload(),400)});
window.__b={candles,go,stage,get s(){return{R,n,now,leaves:leaves.length,ratio,D}},setDay};

// Ինչ է անում այս ֆայլը. կապում է գիրքը, մատի շարժումը, մոմերը և կոճակները։ Բացվում է index.html-ից։
