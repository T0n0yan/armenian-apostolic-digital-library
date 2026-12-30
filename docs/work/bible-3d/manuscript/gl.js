// Տեսարանի նկարիչը (WebGL2). լույսերի նկարները գումարվում են, վրան՝ էջերը, կազմը, կրակը, ծուխը
import * as S from './shaders.js';
const LT=['day','moon','c1','c2','c3'];
export async function createStage(canvas,scene){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)return null;
  const prog=(v,f)=>{const p=gl.createProgram();for(const [t,s] of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};return{p,u:n=>u[n]??=gl.getUniformLocation(p,n)}};
  const bg=prog(S.BG_V,S.BG_F),pg=prog(S.PG_V,S.PG_F),fl=prog(S.FL_V,S.FL_F);
  const buf=(k,d)=>{const b=gl.createBuffer();gl.bindBuffer(k,b);gl.bufferData(k,d,gl.STATIC_DRAW);return b};
  const quad=buf(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1])),nx=80,ny=24,V=[],E=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)V.push((i/nx)**1.35,j/ny);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;E.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1)}
  const mesh=buf(gl.ARRAY_BUFFER,new Float32Array(V)),idx=buf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(E));gl.enableVertexAttribArray(0);const use=b=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)};
  const an=gl.getExtension('EXT_texture_filter_anisotropic');
  const tex=src=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);for(const [k,v] of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);return t};
  const load=async u=>{const i=new Image;i.src=u;await i.decode();return i},cloth=tex(await load('img/cloth.webp'));
  const views={};let cur=null,G=null,W=0,H=0,dpr=1,pan=0;
  async function view(k){if(!views[k]){const s=scene[k],set=async n=>s.S[n]?{S:s.S[n],t:(await Promise.all(LT.map(l=>load(`img/${k}_${n}_${l}.webp`)))).map(tex)}:null;const [open,crop,closed]=await Promise.all(['open','crop','closed'].map(set));
      const v=s.V,c=s.CR;views[k]={k,V:v,C:s.C,open,crop,closed,win:[v.wx-v.ww/2,v.wy-v.wh/2,v.ww,v.wh],cw:[c[0],c[1],c[2]-c[0],c[3]-c[1]]}}cur=views[k]}
  /** Չափը. k՝ px մեկ մետրին։ pan 0՝ փակ գիրքը մեջտեղում, 1՝ բաց գիրքը */
  function layout(w,h,ratio){W=w;H=h;dpr=ratio;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);place()}
  function place(){const v=cur.V,phone=cur.k=='p',x0=cur.win[0],y0=cur.win[1],pad=phone?64:60;let k=phone?Math.min(W/.348,(H-pad)/.585):Math.min(W/.86,(H-pad)/.452);k=Math.max(k,W/v.ww,H/v.wh);
    const mid=phone?.1505:.2+(.066-.2)*pan;let left=mid-W/2/k,bot=-.207-pad/k;if(phone)bot-=Math.max(0,(H-pad)/k-.60)*.35;left=Math.min(Math.max(left,x0),x0+v.ww-W/k);bot=Math.min(Math.max(bot,y0),y0+v.wh-H/k);G={k,left,bot}}
  const px=(x,y,z=0)=>{const v=cur.V,m=v.H/(v.H-z),X=v.cx+(x-v.cx)*m,Y=v.ny+(y-v.ny)*m;return[(X-G.left)*G.k,H-(Y-G.bot)*G.k]};
  const zf=u=>.028*(1.25*(1-Math.exp(-u*9))-.42*u*u)+.002,pagePx=(s,u,v)=>px(s*.30*u,(v-.5)*.372,zf(u)+.0036*u**3*Math.sin(v*5+s));
  const setLights=(p,set,L)=>{gl.useProgram(p.p);set.t.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(p.u('T'+i),i)});const s=set.S;gl.uniform4f(p.u('uS'),s.day,s.moon,s.c1,s.c2);gl.uniform1f(p.u('uS4'),s.c3)};
  const common=(p,L)=>{gl.useProgram(p.p);gl.uniform4f(p.u('uW'),L.day,...L.c);gl.uniform1f(p.u('uMoon'),L.moon);gl.uniform1f(p.u('uExp'),L.exp);gl.uniform1f(p.u('uSoft'),1-L.day/.8);gl.uniform2f(p.u('uRes'),canvas.width,canvas.height)};
  const bindPage=(a,b)=>[[a,'I0',8],[b,'I1',9]].forEach(([t,n,k])=>{gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(pg.u(n),k)});
  /** right/left՝ պառկած էջերը, leaves՝ [{t,a,b}], cover՝ կազմի բացվածքը 0..1 (null՝ չկա), shut՝ փակ գրքի նկարի ուժը [ձախ, աջ] */
  function draw({L,right,left,leaves,cover,shut,fx,time}){gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    common(bg,L);use(quad);const back=(set,w,al,feather)=>{setLights(bg,set,L);gl.uniform4f(bg.u('uImg'),(G.left-w[0])/w[2],(G.bot-w[1])/w[3],W/G.k/w[2],H/G.k/w[3]);gl.uniform4f(bg.u('uAl'),...al,-w[0]/w[2],feather);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
    back(cur.open,cur.win,[1,1],0);if(shut){if(cur.closed)back(cur.closed,cur.win,shut,0);back(cur.crop,cur.cw,shut,.05)}gl.disable(gl.BLEND);
    if(right||left||leaves.length||cover!=null){common(pg,L);use(mesh);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx);const v=cur.V,cw=W/G.k,ch=H/G.k,q=Math.hypot(1.3,.75,1.75);
      gl.uniform3f(pg.u('uCam'),v.cx,v.ny,v.H);gl.uniform4f(pg.u('uClip'),2/cw,2/ch,-1-2*G.left/cw,-1-2*G.bot/ch);gl.uniform3fv(pg.u('uC'),cur.C.flatMap(c=>[c[0],c[1],c[2]+.014]));gl.uniform3f(pg.u('uSun'),-1.3/q,.75/q,1.75/q);
      const one=(t,s,a,b,lift,sh)=>{bindPage(a,b);gl.uniform1f(pg.u('uT'),t);gl.uniform1f(pg.u('uSx'),s);gl.uniform1f(pg.u('uLift'),lift);gl.uniform4f(pg.u('uSh'),...sh);gl.uniform1f(pg.u('uSeed'),lift*9e3);gl.drawElements(gl.TRIANGLES,E.length,gl.UNSIGNED_SHORT,0)};
      const all=[...leaves.map(l=>l.t),...(cover!=null?[cover]:[])],sh=s=>{const A=all.map(t=>s>0?t:1-t).filter(t=>t<.62);if(!A.length)return[0,1,0,s];const t=Math.max(...A);return[Math.cos(Math.min(1,t*1.5)*Math.PI/2)*1.02+.04,.05+t*.5,.5*Math.min(1,t*9)*(1-Math.min(1,t/.62))**.8,s]};
      setLights(pg,cur.open,L);gl.uniform4f(pg.u('uWin'),...cur.win);gl.uniform1f(pg.u('uCov'),0);if(right)one(-1,1,right,right,0,sh(1));if(left)one(-1,-1,left,left,0,sh(-1));
      gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);leaves.forEach((l,i)=>one(l.t,1,l.a,l.b,.0006+.0004*(l.t<.5?leaves.length-i:i),[0,1,0,1]));
      if(cover!=null){setLights(pg,cur.crop,L);gl.uniform4f(pg.u('uWin'),...cur.cw);gl.uniform1f(pg.u('uCov'),1);one(cover,1,cloth,cloth,0,[0,1,0,1])}gl.disable(gl.DEPTH_TEST)}
    if(fx){gl.useProgram(fl.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);use(quad);gl.uniform2f(fl.u('uRes'),W,H);gl.uniform1f(fl.u('uTime'),time);
      fx.forEach((f,i)=>{const [x,y,z]=cur.C[i],a=px(x,y,z-.0035),b=px(x,y,z+.0385),l=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l,box=(k,d,hw,hh)=>{gl.uniform1f(fl.u('uKind'),k);gl.uniform4f(fl.u('uBox'),a[0]+ux*l*d,a[1]+uy*l*d,hw,hh);gl.uniform2f(fl.u('uUp'),ux,uy);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
        gl.uniform1f(fl.u('uA'),f.a);gl.uniform1f(fl.u('uBend'),f.bend);gl.uniform1f(fl.u('uSm'),f.smoke);gl.uniform1f(fl.u('uEm'),f.ember);gl.uniform1f(fl.u('uSd'),i*17.3+2);
        if(f.a>.01)box(0,.45,l*3,l*3);if(f.a>.01||f.ember>.01)box(1,.52,l*.52,l*.54);if(f.smoke>.01)box(2,2.1,l*.95,l*2.1)})}}
  return{gl,view,layout,draw,page:p=>tex(p.i.canvas),free:t=>gl.deleteTexture(t),px,pagePx,set pan(v){if(v!=pan){pan=v;place()}},candle:i=>{const c=cur.C[i];return[px(c[0],c[1],c[2]+.03),px(c[0],c[1],-.02)]},get kind(){return cur?.k}}}

// Ինչ է անում այս ֆայլը. նկարում է սեղանը, գիրքը, կազմը, թերթվող էջը, կրակը և ծուխը։ Կանչում է main.js-ը։
