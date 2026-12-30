// Մոմերի կրակը, ծուխը և միկրոֆոնով փչելը
const wave=(t,s)=>Math.sin(t*1.3+s)*.5+Math.sin(t*2.9+s*2.3)*.3+Math.sin(t*6.1+s*4.1)*.2;
export function createCandles(wake){
  const c=[0,1,2].map(i=>({a:0,va:0,to:0,bend:0,vb:0,smoke:0,ember:0,seed:i*31.7+3,at:0}));let wind=0,hold=0;
  const plan=(i,next,gap,quiet)=>{(i==null?c:[c[i]]).forEach((k,j)=>{k.at=performance.now()+(i==null?j*gap:0);k.next=next;k.quiet=quiet});wake()};
  return{c,get lit(){return c.some(k=>k.to>0)},light:i=>plan(i,1,240),snuff:(i,quiet)=>plan(i,0,150,quiet),
    /** Փչելու ուժը 0..1։ Թույլ փչոցը կրակը թեքում է, մի քիչ երկարը՝ հանգցնում */
    blow(s,dt){if(s<0){hold=0;return}wind=Math.max(wind,s);hold=s>.16?hold+dt*(.35+s):Math.max(0,hold-dt*.9);c.forEach((k,i)=>{if(k.to&&hold>.24+.14*[1,2,0][i]){k.to=0;k.at=0;k.quiet=false}});if(!c.some(k=>k.to))hold=0;wake()},
    step(t,dt,still){let busy=false;wind*=Math.exp(-dt*4.5);for(const k of c){if(k.at&&performance.now()>=k.at){k.at=0;k.to=k.next}if(k.at)busy=true;
        const was=k.a,w=k.to?6.5:16;k.va+=((k.to-k.a)*w*w-2*w*k.va)*dt;k.a=Math.max(0,k.a+k.va*dt);if(Math.abs(k.to-k.a)<.003&&Math.abs(k.va)<.02){k.a=k.to;k.va=0}
        if(!k.to&&was>.35&&k.a<=.35&&!k.quiet){k.smoke=1;k.ember=1}
        k.smoke*=Math.exp(-dt*(k.to?4:.42));k.ember*=Math.exp(-dt*(k.to?9:.75));if(k.smoke<.02)k.smoke=0;if(k.ember<.02)k.ember=0;
        const n=still?0:wave(t,k.seed),goal=n*.10+wind*(1.5+.35*wave(t*7,k.seed));k.vb+=((goal-k.bend)*110-13*k.vb)*dt;k.bend+=k.vb*dt;
        const u=Math.min(1,wind);k.w=k.a*(1+(still?0:.045*wave(t*1.7,k.seed+5)))*(1-.42*u);k.fa=k.a*(1-.34*u)*(1+(still?0:.045*wave(t*1.4,k.seed+9)));if(k.a||k.smoke||k.ember||k.to)busy=true}return busy},
    fx:()=>c.map(k=>({a:k.fa||0,bend:k.bend,smoke:k.smoke,ember:k.ember}))}}

const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
/** Փչոցի ճանաչում։ Համեմատում ենք սենյակի լռության հետ (ոչ թե ֆիքսված ուժի), խոսքը զատում ենք ձայնի տոնով */
export function blowScore(fd,td,rate,st){
  const N=td.length,hz=rate/2/fd.length;let s=0,low=0,all=0,lg=0,li=0,n=0;for(const v of td)s+=v*v;const rms=Math.sqrt(s/N);
  for(let i=1;i<fd.length&&i*hz<6000;i++){const p=10**(fd[i]/10);all+=p;if(i*hz<500)low+=p;if(i*hz>90&&i*hz<2500){lg+=Math.log(p+1e-15);li+=p;n++}}
  const flat=Math.exp(lg/n)/(li/n+1e-15),deep=low/(all+1e-15);
  st.n=(st.n||0)+1;st.floor=st.floor==null?Math.min(rms,.006):rms<st.floor?st.floor*.8+rms*.2:Math.min(.02,st.floor*(1+.0025*(st.v<.1?4:.4)));const base=Math.max(st.floor,.0009),snr=rms/base;
  // տոն. խոսքի մեջ ալիքը կրկնվում է 2.5–12 մվ-ը մեկ, փչոցի մեջ՝ ոչ
  let e=0;const d=st.d??=new Float32Array(N);for(let i=1;i<N;i++){d[i]=td[i]-td[i-1];e+=d[i]*d[i]}let tone=0;const a=Math.floor(rate*.0025),b=Math.min(N>>1,Math.floor(rate*.0125));for(let k=a;k<b;k+=2){let q=0;for(let i=k;i<N;i+=2)q+=d[i]*d[i-k];tone=Math.max(tone,2*q/(e+1e-12)*N/(N-k))}
  const loud=sm(3,9,snr)*sm(.0035,.011,rms),air=sm(.08,.19,flat);
  // լսվեց ձայնավոր՝ ուրեմն խոսում են. 0,8 վրկ ոչինչ չենք հանգցնում
  st.talk=tone>.60&&snr>6?26:Math.max(0,(st.talk||0)-1);const v=st.talk?0:loud*air*(1-sm(.42,.60,tone))*sm(.22,.52,deep);
  st.v=(st.v||0)*.62+.38*v;Object.assign(st,{rms,flat,tone,deep,snr});return st.talk?-1:st.v}
export async function listen(onBlow,onEnd){
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  const ac=new(window.AudioContext||window.webkitAudioContext)();await ac.resume();const an=ac.createAnalyser();an.fftSize=2048;an.smoothingTimeConstant=.3;ac.createMediaStreamSource(stream).connect(an);const fd=new Float32Array(an.frequencyBinCount),td=new Float32Array(1200),st={};let on=true,last=performance.now();
  const stop=()=>{if(!on)return;on=false;clearInterval(id);stream.getTracks().forEach(t=>t.stop());ac.close();onEnd()};
  const id=setInterval(()=>{an.getFloatFrequencyData(fd);an.getFloatTimeDomainData(td);const n=performance.now(),dt=Math.min(.1,(n-last)/1000);last=n;onBlow(blowScore(fd,td,ac.sampleRate,st),dt,st)},30);stream.getTracks()[0].onended=stop;return stop}

// Ինչ է անում այս ֆայլը. պահում է մոմերի կրակը, ծուխը և լսում է փչոցը։ Ձայնը սարքից դուրս չի գալիս։ Կանչում է main.js-ը։
