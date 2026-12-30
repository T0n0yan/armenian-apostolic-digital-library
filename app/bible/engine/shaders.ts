// Շեյդերներ՝ սեղանն ու գիրքը, էջերը, կազմը, կրակը, ծուխը
const LIB=`#version 300 es
precision highp float;
uniform sampler2D T0,T1,T2,T3,T4;uniform vec4 uS;uniform float uS4;uniform vec4 uW;uniform float uMoon,uExp,uSoft;uniform vec2 uRes;
vec3 lit(vec2 u,float b){vec3 a=texture(T0,u,b).rgb,m=texture(T1,u,b).rgb,x=texture(T2,u,b).rgb,y=texture(T3,u,b).rgb,z=texture(T4,u,b).rgb;return a*a*uS.x*uW.x+m*m*uS.y*uMoon*vec3(1.22,1.,.80)+x*x*uS.z*uW.y+y*y*uS.w*uW.z+z*z*uS4*uW.w;}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec3 tone(vec3 x){vec2 q=abs(gl_FragCoord.xy/uRes*2.-1.);x*=uExp*(1.-.42*smoothstep(.70,1.12,max(q.x,q.y)));float Y=dot(x,vec3(.3,.59,.11))+1e-4;x*=mix(1.,pow(Y/.34,-.30)*smoothstep(-.012,.05,Y),uSoft);Y=dot(x,vec3(.3,.59,.11));x=mix(x,vec3(Y),clamp((Y-.75)/(Y+1.7),0.,.8));
  vec3 a=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(a,0.,1.),vec3(1./2.2))+(h2(gl_FragCoord.xy)-.5)/255.;}
`;
export const BG_V=`#version 300 es
in vec2 p;uniform vec4 uImg;out vec2 u;void main(){u=uImg.xy+(p*.5+.5)*uImg.zw;gl_Position=vec4(p,0,1);}`;
// uAl՝ թափանցիկություն (ձախ, աջ, կռնակի տեղը նկարում, եզրի փափկություն)
export const BG_F=LIB+`in vec2 u;out vec4 o;uniform vec4 uAl;void main(){float a=mix(uAl.x,uAl.y,smoothstep(-.012,.012,u.x-uAl.z));if(uAl.w>0.){vec2 e=min(u,1.-u);if(min(e.x,e.y)<0.)discard;a*=smoothstep(0.,uAl.w,min(e.x,e.y));}if(a<.002)discard;o=vec4(tone(lit(u,0.)),a);}`;
// Ցանցը՝ էջ կամ կազմ. x,y,z մետրով, տեսախցիկը ուղիղ վերևից է՝ տեղաշարժված
export const PG_V=`#version 300 es
in vec2 p;uniform float uT,uSx,uCov;uniform vec3 uCam;uniform vec4 uClip,uWin;uniform float uLift;
out vec2 uv,img,imP;out vec3 wp,nn;out float curl;
const float W=.30,H=.372,TH=.028,PI=3.14159265;
float zf(float u){return TH*(1.25*(1.-exp(-u*9.))-.42*u*u)+.002;}
vec3 rest(float s,vec2 q){return vec3(s*W*q.x,(q.y-.5)*H,zf(q.x)+.012*W*q.x*q.x*q.x*sin(q.y*5.+s));}
float ph(float u,float v,float t){float k=clamp(t*1.62-.62*(1.-u)+.10*(v-.5)*sin(PI*t),0.,1.);return PI*k*k*(3.-2.*k);}
vec3 leaf(vec2 q,float t){vec2 a=vec2(0.);const int N=22;float du=q.x/float(N);for(int i=0;i<N;i++){float f=ph((float(i)+.5)*du,q.y,t);a+=vec2(cos(f),sin(f))*du*W;}return vec3(a.x,(q.y-.5)*H,a.y*.58+zf(q.x)*.9);}
vec3 cover(vec2 q,float t){float a=PI*t,r=q.x*.327-.016;return vec3(r*cos(a),(q.y-.5)*.390,mix(.0385,.004,t)+r*sin(a)*.62);}
vec3 at(vec2 q){if(uCov>.5)return cover(q,uT);if(uT<0.)return rest(uSx,q)+vec3(0,0,uLift);vec3 c=leaf(q,uT);c=mix(rest(1.,q),c,smoothstep(0.,.22,uT));return mix(c,rest(-1.,q),smoothstep(.78,1.,uT))+vec3(0,0,uLift);}
vec2 pr(vec3 w){return uCam.xy+(w.xy-uCam.xy)*uCam.z/(uCam.z-w.z);}
void main(){vec2 q=p;wp=at(q);float e=.012;vec3 dx=at(q+vec2(e,0))-at(q-vec2(e,0)),dy=at(q+vec2(0,e))-at(q-vec2(0,e));nn=normalize(cross(dx,dy));if(uT<0.&&uSx<0.)nn=-nn;
uv=q;curl=uT<0.?0.:smoothstep(0.,.22,uT)*(1.-smoothstep(.78,1.,uT));vec2 s=pr(wp);img=((uCov>.5?pr(cover(q,0.)):s)-uWin.xy)/uWin.zw;imP=(pr(vec3(wp.xy*.90,.022))-uWin.xy)/uWin.zw;gl_Position=vec4(s*uClip.xy+uClip.zw,-wp.z*2.,1);}`;
export const PG_F=LIB+`in vec2 uv,img,imP;in vec3 wp,nn;in float curl;out vec4 o;
uniform sampler2D I0,I1;uniform float uT,uSx,uCov;uniform vec3 uCam,uC[3],uSun;uniform vec4 uSh;uniform float uSeed;
// ուղիղ լույսը՝ կրակներից և պատուհանից. x՝ N կողմին, y՝ պառկած մակերեսին
void light(vec3 N,out vec3 r,out vec3 r0){r=vec3(0);r0=vec3(1e-4);
  for(int i=0;i<3;i++){vec3 l=uC[i]-wp;float q=dot(l,l)+.0015;l=normalize(l);vec3 w=vec3(1.,.62,.33)*uW[i+1]*.011/q;r+=w*(max(dot(N,l),0.)+.38*max(-dot(N,l),0.));r0+=w*max(l.z,.12);}
  float sn=dot(N,uSun);vec3 w=vec3(1.,.9,.75)*(uW.x*.9)+vec3(.6,.7,1.)*uMoon*.12;r+=w*(max(sn,0.)+.45*max(-sn,0.)+.35);r0+=w*(uSun.z+.35);}
void main(){bool back=uT>=0.?!gl_FrontFacing:uSx<0.;vec3 N=normalize(nn);if(N.z<0.&&uT<0.)N=-N;if(uT>=0.&&back)N=-N;vec3 r,r0;
  if(uCov>.5){light(N,r,r0);if(!back){vec3 c=lit(img,0.);o=vec4(tone(c*mix(vec3(1),clamp(r/r0,.10,1.5),smoothstep(0.,.14,uT))),1);return;}
    vec3 K=texture(I0,vec2(1.-uv.x,uv.y)).rgb;K*=K;vec2 e=min(uv,1.-uv)*vec2(.327,.390);float m=smoothstep(.0085,.0105,min(e.x,e.y));K=mix(vec3(.10,.012,.012),K*.95,m)*(1.-.35*smoothstep(.02,.0,min(e.x,e.y)-.009)*m);o=vec4(tone(K*r*.95),1);return;}
  vec2 t=vec2(back?1.-uv.x:uv.x,uv.y);vec3 L=lit(img,0.);
  if(curl>0.){light(N,r,r0);vec3 B=vec3(0);for(int i=0;i<5;i++){vec2 k=vec2(float(i==1)-float(i==2),float(i==3)-float(i==4));B+=lit(clamp(imP+k*vec2(.026,.014),vec2(0),vec2(1)),3.4)*.2;}
    L=mix(L,B*clamp(r/r0,.12,1.55)*(.97+.05*ns(uv*vec2(240,300))),curl);}
  float bl=uT<0.?-.4:-.2;vec3 K=back?texture(I1,t,bl).rgb:texture(I0,t,bl).rgb;
  float sh=1.;if(uSh.z>0.&&uT<0.){float x=wp.x/.30;sh=1.-uSh.z*smoothstep(uSh.x+uSh.y,uSh.x-uSh.y*.35,x*uSh.w)*step(0.,x*uSh.w);}
  float gz=curl>0.?smoothstep(.04,.30,abs(dot(N,normalize(uCam-wp)))):1.;o=vec4(tone(L*sh*mix(vec3(1),K*K,.96*gz)),1);}`;
export const FL_V=`#version 300 es
in vec2 p;uniform vec4 uBox;uniform vec2 uUp,uRes;out vec2 q;void main(){q=p;vec2 r=vec2(uUp.y,-uUp.x);vec2 s=uBox.xy+r*p.x*uBox.z+uUp*p.y*uBox.w;gl_Position=vec4(s.x/uRes.x*2.-1.,1.-s.y/uRes.y*2.,0,1);}`;
// Կրակ. կապույտ հիմք, մուգ գոտի պատրույգի շուրջ, պայծառ մարմին, նարնջագույն ծայր
export const FL_F=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform float uA,uTime,uBend,uKind,uSm,uEm,uSd;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){if(uKind<.5){float r=length(q),g=exp(-r*r*7.)*.15+exp(-r*r*46.)*.26;o=vec4(vec3(1.,.56,.22)*g*(1.-smoothstep(.65,1.,r))*uA,0);}
 else if(uKind<1.5){float y=q.y*.5+.5,H=.36+.60*uA,v=y/H;float w=(n(vec2(uSd,uTime*.9-y*1.3))-.5)*.20+(n(vec2(uSd+7.,uTime*2.6-y*2.4))-.5)*.06;float x=q.x-uBend*v*v*1.05-w*v*v;vec3 c=vec3(0);float al=0.;
  if(v>0.&&v<1.){float hw=.315*pow(v,.46)*pow(1.-v,.80)*1.95*(.62+.38*uA)+.012;float d=abs(x)/hw,e=exp(-pow(d,3.2)*1.55);float lum=smoothstep(.12,.46,v)*(1.-.30*smoothstep(.55,1.,v));
   float dark=exp(-pow(x/.085,2.))*(1.-smoothstep(.10,.34,v));vec3 hot=mix(vec3(1.15,.50,.10),vec3(1.9,1.36,.74),smoothstep(.10,.92,e)*smoothstep(1.02,.55,v));c=hot*e*lum*1.55;
   float shell=exp(-pow((d-.80)/.34,2.))*(1.-smoothstep(.04,.34,v))*smoothstep(0.,.05,v);c+=vec3(.10,.20,.75)*shell*.55;c+=vec3(.55,.20,.05)*e*(1.-lum)*.55*(1.-dark*.6);al=clamp(e*(lum*.95+.22)+shell*.12,0.,1.);}
  c=1.-exp(-c*1.55);float s=smoothstep(0.,.18,uA);o=vec4(c*s,al*s);
  vec2 k=vec2(q.x*3.4,(y-.10)*10.);float em=exp(-dot(k,k)*3.)*uEm;o+=vec4(vec3(1.,.24,.05)*em,em*.5);}
 else{float y=q.y*.5+.5,t=uTime,sp=.05+.42*y;float c1=(n(vec2(uSd,y*2.6-t*.85))-.5)*1.25*y+(n(vec2(uSd+3.,y*6.-t*1.5))-.5)*.34*y-uBend*.3*y;float x=q.x-c1,d1=exp(-pow(x/(sp*.24),2.)),x2=q.x-c1*.55-.14*y*sin(y*7.-t*2.);d1+=.6*exp(-pow(x2/(sp*.16),2.));
  float f=n(vec2(q.x*4.,y*7.-t*1.6))*.6+.5,al=d1*f*uSm*(1.-smoothstep(.35,1.,y))*smoothstep(0.,.04,y)*.34;o=vec4(vec3(.74,.76,.86)*al,al*.6);}}`;

// Ինչ է անում այս ֆայլը. Աստվածաշնչի 3D գրքի GLSL կոդը (լույսերի գումար, էջ, կազմ, կրակ, ծուխ)։ Կանչում է gl-parts.ts-ը։
