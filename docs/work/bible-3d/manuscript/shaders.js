// Շեյդերներ՝ սեղանն ու գիրքը, էջերը, կրակը, ծուխը
const LIB=`#version 300 es
precision highp float;
uniform sampler2D T0,T1,T2,T3,T4;uniform vec4 uS;uniform float uS4;uniform vec4 uW;uniform float uMoon;uniform float uExp;uniform float uSoft;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 lit(vec2 u,float b){return lin(texture(T0,u,b).rgb)*uS.x*uW.x+lin(texture(T1,u,b).rgb)*uS.y*uMoon+lin(texture(T2,u,b).rgb)*uS.z*uW.y+lin(texture(T3,u,b).rgb)*uS.w*uW.z+lin(texture(T4,u,b).rgb)*uS4*uW.w;}
vec3 tone(vec3 x){x*=uExp;float Y=dot(x,vec3(.3,.59,.11))+1e-4;x*=mix(1.,pow(Y/.34,-.31)*smoothstep(-.012,.05,Y),uSoft);vec3 a=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(a,0.,1.),vec3(1./2.2));}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
`;
export const BG_V=`#version 300 es
in vec2 p;uniform vec4 uImg;out vec2 u;void main(){u=uImg.xy+(p*.5+.5)*uImg.zw;gl_Position=vec4(p,0,1);}`;
export const BG_F=LIB+`in vec2 u;out vec4 o;void main(){vec3 c=lit(u,0.);vec2 q=abs(u-.5)*2.;c*=1.-.35*smoothstep(.75,1.15,max(q.x,q.y));o=vec4(tone(c)+(h2(gl_FragCoord.xy)-.5)/255.,1);}`;
// Էջը ցանց է. x,y,z աշխարհում (մետր), տեսախցիկը ուղիղ վերևից է՝ տեղաշարժված
export const PG_V=`#version 300 es
in vec2 p;uniform float uT,uSx;uniform vec3 uCam;uniform vec4 uClip,uWin;uniform float uLift;
out vec2 uv,img,imP;out vec3 wp,nn;out float curl;
const float W=.30,H=.45,TH=.028,PI=3.14159265;
float zf(float u){return TH*(1.25*(1.-exp(-u*9.))-.42*u*u)+.002;}
vec3 rest(float s,vec2 q){return vec3(s*W*q.x,(q.y-.5)*H,zf(q.x)+.012*W*q.x*q.x*q.x*sin(q.y*5.+s));}
float ph(float u,float v,float t){float k=clamp(t*1.62-.62*(1.-u)+.10*(v-.5)*sin(PI*t),0.,1.);return PI*k*k*(3.-2.*k);}
vec3 leaf(vec2 q,float t){vec2 a=vec2(0.);const int N=22;float du=q.x/float(N);for(int i=0;i<N;i++){float f=ph((float(i)+.5)*du,q.y,t);a+=vec2(cos(f),sin(f))*du*W;}return vec3(a.x,(q.y-.5)*H,a.y*.58+zf(q.x)*.9);}
vec3 at(vec2 q){if(uT<0.)return rest(uSx,q)+vec3(0,0,uLift);vec3 c=leaf(q,uT);c=mix(rest(1.,q),c,smoothstep(0.,.16,uT));return mix(c,rest(-1.,q),smoothstep(.84,1.,uT))+vec3(0,0,uLift);}
void main(){vec2 q=p;wp=at(q);float e=.012;vec3 dx=at(q+vec2(e,0))-at(q-vec2(e,0)),dy=at(q+vec2(0,e))-at(q-vec2(0,e));nn=normalize(cross(dx,dy));if(uT<0.&&uSx<0.)nn=-nn;
uv=q;curl=uT<0.?0.:smoothstep(0.,.16,uT)*(1.-smoothstep(.84,1.,uT));vec2 s=uCam.xy+(wp.xy-uCam.xy)*uCam.z/(uCam.z-wp.z);img=(s-uWin.xy)/uWin.zw;vec2 w2=wp.xy*.90;w2=uCam.xy+(w2-uCam.xy)*uCam.z/(uCam.z-.022);imP=(w2-uWin.xy)/uWin.zw;gl_Position=vec4(s*uClip.xy+uClip.zw,-wp.z*2.,1);}`;
export const PG_F=LIB+`in vec2 uv,img,imP;in vec3 wp,nn;in float curl;out vec4 o;
uniform sampler2D I0,G0,I1,G1;uniform float uT,uSx;uniform vec3 uCam;uniform vec3 uC[3];uniform vec3 uSun;uniform vec4 uSh;uniform float uSeed;
vec3 gold(vec2 t,float g,sampler2D G,vec3 N,vec3 L,vec3 flat_){float e=1./900.;float gx=texture(G,t+vec2(e,0)).r-texture(G,t-vec2(e,0)).r,gy=texture(G,t+vec2(0,e)).r-texture(G,t-vec2(0,e)).r;
  float a=ns(t*vec2(190,285)),b=ns(t*vec2(200,270)+9.);vec3 n=normalize(N+vec3(-gx,gy,0)*.55+vec3(a-.5,b-.5,0)*.34);vec3 V=normalize(uCam-wp);vec3 s=vec3(0);
  for(int i=0;i<3;i++){vec3 l=uC[i]-wp;float r=length(l);l/=r;float h=max(dot(n,normalize(l+V)),0.);s+=vec3(1.,.66,.30)*(uW[i+1])*(pow(h,70.)*1.6+pow(h,12.)*.34)*.0075/(r*r+.004);}
  float hs=max(dot(n,normalize(uSun+V)),0.);float vis=dot(flat_,vec3(.33));s+=vec3(1.,.93,.78)*uW.x*(pow(hs,60.)*2.2+pow(hs,9.)*.42)*smoothstep(.25,.9,vis);s+=vec3(.5,.62,1.)*uMoon*(pow(hs,40.)*.30+.02);
  return vec3(.93,.62,.22)*(L*.62+s)*(.82+.3*a);}
void main(){bool fr=gl_FrontFacing;vec2 t;float ink=1.;vec3 K;float g;
  bool back=uT>=0.?!fr:uSx<0.;t=vec2(back?1.-uv.x:uv.x,uv.y);
  float bl=uT<0.?-.35:-.2;vec3 L;vec3 N=normalize(nn);if(N.z<0.&&uT<0.)N=-N;if(uT>=0.&&back)N=-N;
  vec2 im=img;L=lit(im,0.);
  if(curl>0.){vec3 B=vec3(0);for(int i=0;i<5;i++){vec2 k=vec2(float(i==1)-float(i==2),float(i==3)-float(i==4));B+=lit(clamp(imP+k*vec2(.026,.014),vec2(0),vec2(1)),3.4)*.2;}vec3 up=vec3(0,0,1),r=vec3(0),r0=vec3(1e-4);
    for(int i=0;i<3;i++){vec3 l=uC[i]-wp;float q=dot(l,l)+.0015;l=normalize(l);vec3 w=vec3(1.,.6,.3)*uW[i+1]*.011/q;r+=w*(max(dot(N,l),0.)+.38*max(-dot(N,l),0.));r0+=w*max(l.z,.12);}
    float sn=dot(N,uSun);vec3 w=vec3(1.,.9,.75)*(uW.x*.9+uMoon*.12);r+=w*(max(sn,0.)+.45*max(-sn,0.)+.35);r0+=w*(uSun.z+.35);vec3 A=vec3(.93,.86,.70)*(.95+.07*ns(uv*60.+uSeed));
    L=mix(L,B*clamp(r/r0,.12,1.55)*(.97+.05*ns(uv*vec2(240,300))),curl);}
  if(back){K=texture(I1,t,bl).rgb;g=texture(G1,t,bl).r;}else{K=texture(I0,t,bl).rgb;g=texture(G0,t,bl).r;}
  // ստվեր՝ բարձրացած թերթից. uSh = (դիրք, լայնք, ուժ, կողմ)
  float sh=1.;if(uSh.z>0.&&uT<0.){float x=wp.x/.30;float k=smoothstep(uSh.x+uSh.y,uSh.x-uSh.y*.35,x*uSh.w)*step(0.,x*uSh.w);sh=1.-uSh.z*k;}
  L*=sh;float gz=curl>0.?smoothstep(.04,.30,abs(dot(N,normalize(uCam-wp)))):1.;g*=gz;vec3 c=L*mix(vec3(1),lin(K),.965*gz);
  if(g>.02)c=mix(c,back?gold(t,g,G1,N,L,L):gold(t,g,G0,N,L,L),smoothstep(.12,.75,g));
  o=vec4(tone(c)+(h2(gl_FragCoord.xy)-.5)/255.,1);}`;
export const FL_V=`#version 300 es
in vec2 p;uniform vec4 uBox;uniform vec2 uUp;uniform vec2 uRes;out vec2 q;void main(){q=p;vec2 r=vec2(uUp.y,-uUp.x);vec2 s=uBox.xy+r*p.x*uBox.z+uUp*p.y*uBox.w;gl_Position=vec4(s.x/uRes.x*2.-1.,1.-s.y/uRes.y*2.,0,1);}`;
// q.x −1..1, q.y −1..1. Կրակ՝ p.y −.3..1, լուսապսակ, կայծ, ծուխ
export const FL_F=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform float uA,uTime,uBend,uKind,uSm,uEm,uSd;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){if(uKind<.5){float r=length(q);float g=exp(-r*r*5.5)*.30+exp(-r*r*42.)*.38;g*=1.-smoothstep(.7,1.,r);o=vec4(vec3(1.,.52,.17)*g*uA,0);}
 else if(uKind<1.5){float y=q.y*.5+.5,hh=.30+.70*uA;float v=y/hh;float w=n(vec2(uSd,uTime*1.7-y*1.6))-.5,w2=n(vec2(uSd+7.,uTime*5.-y*3.))-.5;float x=q.x-uBend*v*v*1.15-(w*.42+w2*.12)*v*v;
  float body=.40*pow(max(v,0.),.42)*pow(max(1.-v,0.),.72)*1.65*(.55+.45*uA);float e=body-abs(x);float m=smoothstep(-.03,.10,e)*step(0.,v)*step(v,1.);
  float core=smoothstep(.0,.26,e)*smoothstep(.10,.34,v);vec3 c=mix(vec3(1.,.42,.06),vec3(1.,.80,.36),smoothstep(0.,.18,e));c=mix(c,vec3(1.,.97,.84),core);float bs=1.-smoothstep(.05,.27,v);c=mix(c,vec3(.30,.36,.95)*.5,bs*.7);m*=mix(1.,.22,bs);
  float al=m*smoothstep(0.,.15,uA);o=vec4(c*al,al*.86);
  float em=exp(-dot(vec2(q.x*2.6,(y-.10)*9.),vec2(q.x*2.6,(y-.10)*9.))*3.)*uEm;o+=vec4(vec3(1.,.22,.04)*em,em*.5);}
 else{float y=q.y*.5+.5;float a=uSm;float t=uTime;float sp=.05+.42*y;float c1=(n(vec2(uSd,y*2.6-t*.85))-.5)*1.25*y+(n(vec2(uSd+3.,y*6.-t*1.5))-.5)*.34*y-uBend*.3*y;float x=q.x-c1;float d1=exp(-pow(x/(sp*.24),2.));float x2=q.x-c1*.55-.14*y*sin(y*7.-t*2.);d1+=.6*exp(-pow(x2/(sp*.16),2.));
  float f=n(vec2(q.x*4.,y*7.-t*1.6))*.6+.5;float al=d1*f*a*(1.-smoothstep(.35,1.,y))*smoothstep(0.,.04,y)*.36;o=vec4(vec3(.74,.76,.86)*al,al*.6);}}`;

// Ինչ է անում այս ֆայլը. GLSL կոդը. կանչում է gl.js-ը։
