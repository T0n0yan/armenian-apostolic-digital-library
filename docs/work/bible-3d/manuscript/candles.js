// Մոմերի վիճակը և միկրոֆոնով փչելը
export function createCandles(wake){
  const c=[0,1,2].map(i=>({a:0,to:0,bend:0,smoke:0,ember:0,seed:i*31.7+3,at:0}));let wind=0,hold=0;
  const n=(t,s)=>Math.sin(t*2.1+s)*.45+Math.sin(t*5.3+s*2.3)*.3+Math.sin(t*11.7+s*4.1)*.17+Math.sin(t*23+s)*.08;
  return{c,get lit(){return c.some(k=>k.to>0)},
    light(i){(i==null?c:[c[i]]).forEach((k,j)=>{k.at=performance.now()+(i==null?j*260+120:0);k.next=1});wake()},
    snuff(i,quiet){(i==null?c:[c[i]]).forEach((k,j)=>{k.at=performance.now()+(i==null&&!quiet?j*150:0);k.next=0;k.quiet=quiet});wake()},
    /** Փչելու ուժը 0..1, միկրոֆոնից */
    blow(s,dt){wind=Math.max(wind*Math.exp(-dt*9),s);hold=s>.45?hold+dt*s*1.5:Math.max(0,hold-dt*1.6);c.forEach((k,i)=>{if(k.to&&hold>.30+.17*[1,2,0][i]){k.to=0;k.at=0;k.next=null}});wake()},
    step(t,dt,still){let busy=false;wind*=Math.exp(-dt*3);c.forEach((k,i)=>{if(k.at&&performance.now()>=k.at){k.at=0;k.to=k.next;if(!k.to&&k.quiet){k.smoke=0}}if(k.at)busy=true;
        const was=k.a;k.a+=(k.to-k.a)*Math.min(1,dt*(k.to?4.2:13));if(Math.abs(k.to-k.a)<.004)k.a=k.to;
        if(!k.to&&was>.35&&k.a<=.35&&!k.quiet){k.smoke=1;k.ember=1}
        if(k.to){k.smoke*=Math.exp(-dt*5);k.ember=0}else{k.smoke*=Math.exp(-dt*.42);k.ember*=Math.exp(-dt*.75);if(k.smoke<.02)k.smoke=0;if(k.ember<.02)k.ember=0}
        const w=wind*(1+.35*n(t*4,k.seed));k.bend+=((still?0:n(t*.8,k.seed)*.16)+w*1.5-k.bend)*Math.min(1,dt*10);
        k.w=k.a*(still?1:1+.055*n(t*1.6,k.seed)+.03*n(t*4.2,k.seed+9))*(1-.45*Math.min(1,wind));k.fa=k.a*(1-.38*Math.min(1,wind))*(still?1:1+.05*n(t*2,k.seed));
        if(k.a||k.smoke||k.ember||k.a!=k.to)busy=true});return busy},
    fx:()=>c.map(k=>({a:k.fa||0,bend:k.bend,smoke:k.smoke,ember:k.ember}))}}

/** Փչոցի ճանաչում. օդի հոսքը աղմուկ է (հարթ սպեկտր, շատ ցածր ձայն), խոսքը՝ ոչ։ Ձայնը ոչ մի տեղ չի գնում */
export function blowScore(fd,td,rate,st){
  let s=0;for(const v of td)s+=v*v;const rms=Math.sqrt(s/td.length),hz=rate/2/fd.length;st.floor=st.floor==null?Math.min(rms,.02):rms<st.floor?st.floor*.9+rms*.1:Math.min(.03,st.floor*1.002+1e-6);
  let lg=0,li=0,n=0,low=0,all=0;for(let i=1;i<fd.length&&i*hz<5000;i++){const p=10**(fd[i]/10);all+=p;if(i*hz<450)low+=p;if(i*hz>90&&i*hz<2200){lg+=Math.log(p+1e-14);li+=p;n++}}
  const flat=Math.exp(lg/n)/(li/n+1e-14),loud=Math.min(1,Math.max(0,(rms-Math.max(.022,st.floor*4))/.06)),air=Math.min(1,Math.max(0,(flat-.10)/.16)),deep=Math.min(1,Math.max(0,(low/(all+1e-14)-.25)/.25));
  st.v=(st.v||0)*.6+.4*Math.min(1,loud*1.25)*Math.max(air,0)*(.35+.65*deep);st.flat=flat;st.rms=rms;return st.v}
export async function listen(onBlow,onEnd){
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  const ac=new(window.AudioContext||window.webkitAudioContext)();await ac.resume();const an=ac.createAnalyser();an.fftSize=2048;an.smoothingTimeConstant=.35;ac.createMediaStreamSource(stream).connect(an);const fd=new Float32Array(an.frequencyBinCount),td=new Float32Array(1024),st={};let on=true,last=performance.now();
  const stop=()=>{if(!on)return;on=false;clearInterval(id);stream.getTracks().forEach(t=>t.stop());ac.close();onEnd()};
  const id=setInterval(()=>{an.getFloatFrequencyData(fd);an.getFloatTimeDomainData(td);const n=performance.now(),dt=Math.min(.1,(n-last)/1000);last=n;onBlow(blowScore(fd,td,ac.sampleRate,st),dt,st)},33);stream.getTracks()[0].onended=stop;return stop}

// Ինչ է անում այս ֆայլը. պահում է մոմերի կրակը, ծուխը և լսում է փչոցը։ Կանչում է main.js-ը։
