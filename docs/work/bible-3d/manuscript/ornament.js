// Ձեռագրի զարդերը. ամեն ինչ նկարվում է երկու կտավի վրա՝ i (թանաք և ներկ), g (ոսկու տեղը՝ սպիտակ)
export const C={ink:'#2b1a10',red:'#8f1d22',blue:'#1d3a70',green:'#2c5e4b',rose:'#c4676a',cream:'#f2e3bf',sky:'#7ea3c4'};
const T=Math.PI*2;
export function both(p,f){for(const c of[p.i,p.g]){c.save();f(c);c.restore()}}
export const gold=(p,f)=>{p.g.save();p.g.fillStyle=p.g.strokeStyle='#fff';f(p.g);p.g.restore()};
export const ink=(p,col,f)=>{p.i.save();p.i.fillStyle=p.i.strokeStyle=col;f(p.i);p.i.restore();p.g.save();p.g.fillStyle=p.g.strokeStyle='#000';f(p.g);p.g.restore()};
const at=(c,x,y,r,s)=>{c.translate(x,y);c.rotate(r);c.scale(s,s)};
const petal=(c,l,w)=>{c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-w,-l*.35,-w*.8,-l*.8,0,-l);c.bezierCurveTo(w*.8,-l*.8,w,-l*.35,0,0)};
/** Արմավիկ. հինգ թերթիկ՝ ոսկե եզրով */
export function palm(p,x,y,r,s,a=C.red,b=C.cream){
  for(const [an,l,w,col] of[[-1.25,.72,.2,b],[1.25,.72,.2,b],[-.68,.95,.22,a],[.68,.95,.22,a],[0,1.12,.25,a]]){
    const d=c=>{at(c,x,y,r,s);c.rotate(an);petal(c,l,w)};
    ink(p,col,c=>{d(c);c.fill()});gold(p,c=>{d(c);c.lineWidth=.075;c.stroke()});
    ink(p,an?C.cream:C.sky,c=>{at(c,x,y,r,s);c.rotate(an);c.translate(0,-l*.3);petal(c,l*.42,w*.32);c.fill()})}
  gold(p,c=>{at(c,x,y,r,s);c.beginPath();c.arc(0,-.06,.17,0,T);c.fill()});ink(p,C.red,c=>{at(c,x,y,r,s);c.beginPath();c.arc(0,-.06,.08,0,T);c.fill()})}
const line=(c,P)=>{c.beginPath();P.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))};
/** Որթի ոլորք. cx,cy կենտրոնով պարույր, dir՝ ուղղություն */
function curl(p,cx,cy,R,dir,flip,k){
  const P=[],n=46;for(let i=0;i<=n;i++){const u=i/n,a=(flip?0:Math.PI)+dir*u*T*1.22,r=R*(1-u*.62);P.push([cx+r*Math.cos(a),cy+r*Math.sin(a)])}
  gold(p,c=>{c.lineCap='round';c.lineWidth=R*.095;line(c,P);c.stroke()});
  for(const [i,side,col] of[[7,1,C.green],[14,-1,C.sky],[20,1,C.green],[27,1,C.rose],[33,-1,C.green]]){const [x,y]=P[i],[x2,y2]=P[i+1],a=Math.atan2(y2-y,x2-x)+Math.PI/2+side*dir*.95,l=R*(.42-i*.005);
    const d=c=>{c.translate(x,y);c.rotate(a);petal(c,l,l*.33)};ink(p,col,c=>{d(c);c.fill()});gold(p,c=>{d(c);c.lineWidth=R*.028;c.stroke()})}
  const [ex,ey]=P[n],[px,py]=P[n-1];palm(p,ex,ey,Math.atan2(ey-py,ex-px)+Math.PI/2,R*.40,k?C.red:C.blue==p.ground?C.red:C.blue)}
/** Հայկական խաչ՝ լայնացող թևերով */
export function cross(p,x,y,s,col=C.red){
  const arm=(c,L)=>{c.beginPath();c.moveTo(-.07,-.06);c.quadraticCurveTo(-.08,-L*.6,-.22,-L+.06);c.quadraticCurveTo(-.1,-L+.12,0,-L-.02);c.quadraticCurveTo(.1,-L+.12,.22,-L+.06);c.quadraticCurveTo(.08,-L*.6,.07,-.06);c.closePath()};
  [1,.78,1.42,.78].forEach((L,k)=>{const d=c=>{at(c,x,y,k*Math.PI/2,s);arm(c,L)};gold(p,c=>{d(c);c.fill();c.lineWidth=.05;c.stroke()});
    for(const [a,b] of[[-.25,L-.03],[.25,L-.03],[0,L+.04]])gold(p,c=>{at(c,x,y,k*Math.PI/2,s);c.beginPath();c.arc(a,-b,.068,0,T);c.fill()});
    ink(p,col,c=>{at(c,x,y,k*Math.PI/2,s);c.beginPath();c.moveTo(0,-.2);c.quadraticCurveTo(-.02,-L*.6,-.075,-L+.17);c.lineTo(.075,-L+.17);c.quadraticCurveTo(.02,-L*.6,0,-.2);c.fill()})});
  gold(p,c=>{at(c,x,y,0,s);c.beginPath();c.arc(0,0,.17,0,T);c.fill()});ink(p,col,c=>{at(c,x,y,0,s);c.beginPath();c.arc(0,0,.085,0,T);c.fill()})}
/** Կիսախորան. զարդարված վերնամաս, x,y վերին ձախ անկյունը */
export function headpiece(p,x,y,w,h){
  const cx=x+w/2,aw=w*.30,ah=h*.52,b=h*.052;
  const outer=c=>{c.beginPath();c.moveTo(x,y+h);c.lineTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h);c.lineTo(cx+aw/2,y+h);c.lineTo(cx+aw/2,y+h-ah*.42);c.bezierCurveTo(cx+aw/2,y+h-ah*.85,cx+aw*.18,y+h-ah*.86,cx,y+h-ah*1.12);c.bezierCurveTo(cx-aw*.18,y+h-ah*.86,cx-aw/2,y+h-ah*.85,cx-aw/2,y+h-ah*.42);c.lineTo(cx-aw/2,y+h);c.closePath()};
  ink(p,C.blue,c=>{outer(c);c.fill()});p.ground=C.blue;
  both(p,c=>{outer(c);c.clip()});p.i.save();p.g.save();outer(p.i);p.i.clip();outer(p.g);p.g.clip();
  const R=h*.295,n=3,x0=x+b*2.1,step=(w/2-b*2)/n;
  for(const m of[1,-1])for(let k=0;k<n;k++){const lx=x0+step*(k+.5)-1,X=m>0?lx:2*cx-lx,Y=y+h*(k%2?.60:.42);if(k==2)curl(p,X-m*R*.2,y+h*.30,R*.62,m*1,m<0,1);else curl(p,X,Y,R,(k%2?1:-1)*m,m<0,k%2)}
  // մանր կետեր՝ դատարկ տեղերում
  for(let i=0;i<150;i++){const a=(i*.61803)%1,d=(i*.75487)%1,X=x+w*a,Y=y+h*d,q=p.g.getImageData(0,0,1,1);void q;const s=p.i.canvas.width/p.W,k=p.i.getImageData(X*s,Y*s,1,1).data;const e=p.g.getImageData(X*s,Y*s,1,1).data;if(k[2]>95&&k[2]<125&&k[0]<40&&e[0]<20)gold(p,c=>{c.beginPath();c.arc(X,Y,h*.0085,0,T);c.fill()})}
  p.i.restore();p.g.restore();
  gold(p,c=>{c.lineJoin='round';c.lineWidth=b;outer(c);c.stroke()});ink(p,C.red,c=>{c.lineWidth=b*.34;outer(c);c.stroke()});
  gold(p,c=>{c.lineWidth=b*.4;c.beginPath();c.moveTo(x-w*.03,y+h+b*1.1);c.lineTo(cx-aw/2+b,y+h+b*1.1);c.moveTo(cx+aw/2-b,y+h+b*1.1);c.lineTo(x+w*1.03,y+h+b*1.1);c.stroke()});
  palm(p,x,y+b*.2,-.6,h*.2);palm(p,x+w,y+b*.2,.6,h*.2);cross(p,cx,y-h*.36,h*.235);palm(p,cx-h*.36,y,-.25,h*.13,C.green);palm(p,cx+h*.36,y,.25,h*.13,C.green)}
/** Լուսանցազարդ՝ բարակ ծառ էջի կողքին */
export function margin(p,x,y,h){
  gold(p,c=>{c.lineWidth=5;c.beginPath();for(let i=0;i<=60;i++){const u=i/60;c.lineTo(x+Math.sin(u*T*2)*9*(1-u*.4),y-h*u)}c.stroke()});
  for(let i=0;i<8;i++){const u=.08+i*.105,s=i%2?1:-1;palm(p,x+s*4,y-h*u,s*1.15,h*(.082-.004*i),[C.red,C.green,C.blue][i%3])}
  palm(p,x,y-h*.93,0,h*.075,C.red);cross(p,x,y-h*1.10,h*.065);palm(p,x,y+6,Math.PI,h*.07,C.blue)}
/** Բաժանիչ գիծ՝ հանգույցով */
export function rule(p,cx,y,w){gold(p,c=>{c.lineWidth=2.6;c.beginPath();c.moveTo(cx-w/2,y);c.quadraticCurveTo(cx-w/4,y-3,cx-24,y);c.moveTo(cx+w/2,y);c.quadraticCurveTo(cx+w/4,y-3,cx+24,y);c.stroke();for(const s of[-1,1]){c.beginPath();c.arc(cx+s*w/2,y,5,0,T);c.fill()}});
  palm(p,cx-6,y,-Math.PI/2,20,C.red);palm(p,cx+6,y,Math.PI/2,20,C.red)}

// Ինչ է անում այս ֆայլը. նկարում է ձեռագրի զարդերը (կիսախորան, խաչ, լուսանցազարդ, բաժանիչ)։ Կանչում է pages.js-ը։
