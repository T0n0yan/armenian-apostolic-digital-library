// Թերթելու և կազմը բացելու շարժումը. զսպանակի օրենքով, որ մատից պոկվելիս կտրուկ չլինի
export const ease=t=>t*t*t*(t*(6*t-15)+10);
/** Հարթ մոտեցում թիրախին առանց ցատկի. to(g,dt)՝ true, քանի դեռ շարժվում է */
export function spring(v,w){const s={v,s:0,moved:false,to(g,dt,jump){if(jump){s.v=g;return false}if(s.v==g&&!s.s)return false;s.s+=((g-s.v)*w*w-2*w*s.s)*dt;s.v+=s.s*dt;s.moved=true;if(Math.abs(g-s.v)<.0015&&Math.abs(s.s)<.01){s.v=g;s.s=0}return true}};return s}
export function createTurner({still,done,wake}){
  let now=null,L=[],under=null,to=null,cov=null,mode='',clock=0,goal=0,want=0;
  const finish=()=>{if(!mode)return;now=to;L=[];cov=null;mode='';done()},start=(m,t)=>{mode=m;to=t;clock=0;if(still)finish();else wake()};
  const T={get now(){return now},get busy(){return!!mode},finish,set(s){now=s;L=[];mode='';cov=null},used:()=>new Set([...(now||[]),...(to||[]),...L.flatMap(l=>[l.ka,l.kb])]),
    /** Մի քանի թերթ իրար հետևից. dir 1՝ առաջ, −1՝ հետ */
    turn(t,dir,many){finish();const f=now;L=Array.from({length:many},(_,i)=>{const a=dir>0?i==0:i==many-1,z=dir>0?i==many-1:i==0;return dir>0?{ka:a?f[1]:'fill',kb:z?t[0]:'fill',t:0,d:i*.13,dir}:{ka:a?t[1]:'fill',kb:z?f[0]:'fill',t:1,d:i*.13,dir}});under=dir>0?[f[0],t[1]]:[t[0],f[1]];start('turn',t);T.dur=many>1?.95:.9},
    /** Կազմը. բացվում է, հետևից գնում են առաջին թերթերը։ t՝ բացվող էջերը կամ null */
    cover(t,open){finish();const s=open?t:now;L=[0,1].map(i=>({ka:'fill',kb:i==1?s[0]:'fill',t:open?0:1,d:open?.42+i*.16:i?0:.16,dir:open?1:-1}));cov={t:open?0:1,open};under=[null,s[1]];start('cover',t)},
    grab(t,dir){finish();const f=now;L=[dir>0?{ka:f[1],kb:t[0],t:0,v:0,dir}:{ka:t[1],kb:f[0],t:1,v:0,dir}];under=dir>0?[f[0],t[1]]:[t[0],f[1]];want=L[0].t;start('drag',t)},
    drag(u){if(mode!='drag')return;u=Math.min(1,Math.max(0,u));want=L[0].dir>0?Math.min(.985,u):Math.max(.015,1-u);wake()},
    /** Թողնելիս՝ շարունակում է մատի արագությամբ։ Վերադարձնում է՝ էջը փոխվե՞ց */
    release(push,vel,cancel){if(mode!='drag')return false;const l=L[0],p=l.dir>0?l.t:1-l.t,ok=!cancel&&(p>.40&&push>-.25||push>.28);goal=ok==l.dir>0?1:0;l.v=Math.max(-5,Math.min(5,vel*l.dir*.8));if(!ok)to=now;mode='settle';wake();return ok},
    step(dt){if(!mode)return;clock+=dt;
      if(mode=='turn'||mode=='cover'){let end=true;const c=mode=='cover';for(const l of L){const k=Math.min(1,Math.max(0,(clock-l.d)/(c?1.15:T.dur)));l.t=l.dir>0?ease(k):1-ease(k);if(k<1)end=false}
        if(c){const k=Math.min(1,Math.max(0,(clock-(cov.open?0:.30))/1.45));cov.t=cov.open?ease(k):1-ease(k);if(k<1)end=false}if(end)finish()}
      else if(mode=='drag')L[0].t+=(want-L[0].t)*(1-Math.exp(-dt*26));
      else{const l=L[0],w=8.5;for(let i=0;i<2;i++){l.v+=((goal-l.t)*w*w-2*w*l.v)*dt/2;l.t+=l.v*dt/2}l.t=Math.min(1,Math.max(0,l.t));if(Math.abs(goal-l.t)<.003&&Math.abs(l.v)<.06)finish()}},
    /** Նկարելու վիճակը */
    state(){if(!mode)return now?{under:now,leaves:[],cover:null,shut:null}:{under:[null,null],leaves:[],cover:null,shut:[1,1]};
      const s=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};if(mode!='cover')return{under,leaves:L,cover:null,shut:null};
      const c=cov.t;return{under:c>.002?under:[null,null],leaves:L.filter(l=>l.t>.004||c>.12),cover:c,shut:[1-s(.72,.97,c),1-s(.0,.06,c)]}}};return T}

// Ինչ է անում այս ֆայլը. հաշվում է էջերի և կազմի շարժումը ժամանակի մեջ։ Կանչում է main.js-ը։
