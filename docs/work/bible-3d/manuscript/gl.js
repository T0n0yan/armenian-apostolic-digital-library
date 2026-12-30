// Տեսարանի նկարիչը (WebGL2). լույսերի նկարները գումարվում են, վրան՝ էջերը, կրակը, ծուխը
import * as S from './shaders.js';
export async function createStage(canvas,scene){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)return null;
  const prog=(v,f)=>{const p=gl.createProgram();for(const [t,s] of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};return{p,u:n=>u[n]??=gl.getUniformLocation(p,n)}};
  const bg=prog(S.BG_V,S.BG_F),pg=prog(S.PG_V,S.PG_F),fl=prog(S.FL_V,S.FL_F);
  const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const nx=72,ny=24,V=[],E=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)V.push((i/nx)**1.35,j/ny);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;E.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1)}
  const mesh=gl.createBuffer(),idx=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,mesh);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(E),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);
  const an=gl.getExtension('EXT_texture_filter_anisotropic');
  const tex=(src,one)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);if(one)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,src);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);for(const [k,v] of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);return t};
  const load=async u=>{const i=new Image;i.src=u;await i.decode();return i};
  const views={};let cur=null,G=null,W=0,H=0,dpr=1,bank=[];
  async function view(k){if(!views[k]){const im=await Promise.all(['day','moon','c1','c2','c3'].map(n=>load(`img/${k}_${n}.webp`)));views[k]={...scene[k],t:im.map(i=>tex(i))}}cur=views[k];cur.k=k}
  const wins=v=>[v.wx-v.ww/2,v.wy-v.wh/2,v.ww,v.wh];
  /** Չափը. k՝ px մեկ մետրին, գրքի տեղը էկրանին */
  function layout(w,h,ratio,pad){W=w;H=h;dpr=ratio;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);const v=cur.V,phone=cur.k=='p',x0=v.wx-v.ww/2,y0=v.wy-v.wh/2;
    let k=phone?Math.min(w*.955/.3135,(h-pad.bottom)/(.466+pad.rise)):Math.min(w*.755/.66,(h-pad.bottom)/(.475+pad.rise));k=Math.max(k,w/v.ww,h/v.wh);
    let left=phone?.3115-(w-8)/k:v.cx-w/2/k,bot=-.242-pad.bottom/k;if(phone&&w/k>.40)left=.15-w/2/k-.0;left=Math.min(Math.max(left,x0),x0+v.ww-w/k);bot=Math.min(Math.max(bot,y0),y0+v.wh-h/k);G={k,left,bot}}
  const px=(x,y,z=0)=>{const v=cur.V,m=v.H/(v.H-z),X=v.cx+(x-v.cx)*m,Y=v.ny+(y-v.ny)*m;return[(X-G.left)*G.k,H-(Y-G.bot)*G.k]};
  const zf=u=>.028*(1.25*(1-Math.exp(-u*9))-.42*u*u)+.002;
  const pagePx=(s,u,v)=>px(s*.30*u,(v-.5)*.45,zf(u)+.0036*u**3*Math.sin(v*5+s));
  function toPage(X,Y){let u=.5,s=1,v=.5;for(let i=0;i<4;i++){const c=cur.V,z=zf(u),m=(c.H-z)/c.H,x=c.cx+(G.left+X/G.k-c.cx)*m,y=c.ny+(G.bot+(H-Y)/G.k-c.ny)*m;s=x<0?-1:1;u=Math.min(1,Math.abs(x)/.30);v=y/.45+.5;if(i==3)return{s,u:Math.abs(x)/.30,v,in:Math.abs(x)<.303&&v>-.01&&v<1.01}}}
  const common=(p,L)=>{gl.useProgram(p.p);cur.t.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(p.u('T'+i),i)});const s=cur.S;gl.uniform4f(p.u('uS'),s.day,s.moon,s.c1,s.c2);gl.uniform1f(p.u('uS4'),s.c3);gl.uniform4f(p.u('uW'),L.day,...L.c);gl.uniform1f(p.u('uMoon'),L.moon);gl.uniform1f(p.u('uExp'),L.exp);gl.uniform1f(p.u('uSoft'),1-L.day/.8)};
  const bindPage=(p,a,b)=>[[a?.i,'I0',8],[a?.g,'G0',9],[b?.i,'I1',10],[b?.g,'G1',11]].forEach(([t,n,k])=>{gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,t||a?.i||b.i);gl.uniform1i(p.u(n),k)});
  /** L՝ լույսերը, right/left՝ պառկած էջերը, leaves՝ [{t,a,b}], fx՝ կրակներ */
  function draw(L,right,left,leaves,fx,time){const v=cur.V,w=wins(v);gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
    common(bg,L);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.uniform4f(bg.u('uImg'),(G.left-w[0])/w[2],(G.bot-w[1])/w[3],W/G.k/w[2],H/G.k/w[3]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    common(pg,L);gl.bindBuffer(gl.ARRAY_BUFFER,mesh);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx);const cw=W/G.k,ch=H/G.k;
    gl.uniform3f(pg.u('uCam'),v.cx,v.ny,v.H);gl.uniform4f(pg.u('uClip'),2/cw,2/ch,-1-2*G.left/cw,-1-2*G.bot/ch);gl.uniform4f(pg.u('uWin'),...w);gl.uniform3fv(pg.u('uC'),cur.C.flatMap(c=>[c[0],c[1],c[2]+.012]));const q=Math.hypot(1.3,.75,1.75);gl.uniform3f(pg.u('uSun'),-1.3/q,.75/q,1.75/q);
    const rt=leaves.filter(l=>l.t<.62),lt=leaves.filter(l=>l.t>.38);const sh=(A,s)=>{if(!A.length)return[0,1,0,s];const l=A.reduce((a,b)=>s>0?(a.t<b.t?a:b):(a.t>b.t?a:b)),t=s>0?l.t:1-l.t;return[Math.cos(Math.min(1,t*1.5)*Math.PI/2)*1.02+.04,.05+t*.5,.50*Math.min(1,t*9)*(1-Math.min(1,t/.62))**.8,s]};
    const one=(t,s,a,b,lift,S)=>{bindPage(pg,a,b);gl.uniform1f(pg.u('uT'),t);gl.uniform1f(pg.u('uSx'),s);gl.uniform1f(pg.u('uLift'),lift);gl.uniform4f(pg.u('uSh'),...S);gl.uniform1f(pg.u('uSeed'),lift*9e3);gl.drawElements(gl.TRIANGLES,E.length,gl.UNSIGNED_SHORT,0)};
    one(-1,1,right,right,0,sh(rt,1));if(left)one(-1,-1,left,left,0,sh(lt,-1));
    if(leaves.length){gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);leaves.forEach((l,i)=>one(l.t,1,l.a,l.b,.0006+.0004*(l.t<.5?leaves.length-i:i),[0,1,0,1]));gl.disable(gl.DEPTH_TEST)}
    if(fx){gl.useProgram(fl.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.uniform2f(fl.u('uRes'),W,H);gl.uniform1f(fl.u('uTime'),time);
      fx.forEach((f,i)=>{const [x,y,z]=cur.C[i],a=px(x,y,z),b=px(x,y,z+.034),l=Math.hypot(b[0]-a[0],b[1]-a[1])*1.12,ux=(b[0]-a[0])/l*1.12,uy=(b[1]-a[1])/l*1.12;const box=(k,cx,cy,hw,hh)=>{gl.uniform1f(fl.u('uKind'),k);gl.uniform4f(fl.u('uBox'),cx,cy,hw,hh);gl.uniform2f(fl.u('uUp'),ux,uy);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
        gl.uniform1f(fl.u('uA'),f.a);gl.uniform1f(fl.u('uBend'),f.bend);gl.uniform1f(fl.u('uSm'),f.smoke);gl.uniform1f(fl.u('uEm'),f.ember);gl.uniform1f(fl.u('uSd'),i*17.3+2);
        if(f.a>.01)box(0,a[0]+ux*l*.4,a[1]+uy*l*.4,l*3.6,l*3.6);if(f.a>.01||f.ember>.01)box(1,a[0]+ux*l*.42,a[1]+uy*l*.42,l*.42,l*.56);if(f.smoke>.01)box(2,a[0]+ux*l*2.1,a[1]+uy*l*2.1,l*.95,l*2.1)})}}
  const page=p=>({i:tex(p.i.canvas),g:tex(p.g.canvas,true)});const free=p=>{gl.deleteTexture(p.i);gl.deleteTexture(p.g)};
  return{gl,view,layout,draw,page,free,px,pagePx,toPage,candle:i=>{const c=cur.C[i];return[px(c[0],c[1],c[2]+.02),px(c[0],c[1],-.02)]},get kind(){return cur?.k}}}

// Ինչ է անում այս ֆայլը. նկարում է սեղանը, գիրքը, թերթվող էջը, կրակը և ծուխը։ Կանչում է main.js-ը։
