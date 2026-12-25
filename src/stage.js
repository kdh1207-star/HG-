/* 장면 무대. 조각 그림들을 마우스에 맞춰 움직여 그립니다. 게임과 편집기가 같이 씁니다.
   조각 하나: {id,name,imgs:[그림,…],x,y 축의 자리(1280x548), px,py 그림 안에서 축의 위치 0~1, w 너비, r 기울기(도), a 진하기,
   tall 세로 비율, mx,my 마우스를 따라가는 거리(250이면 마우스와 똑같이), rot 도는 정도(도), lag 늦게 따라오기 0~1.5, br 숨쉬기,
   drive 모양이 무엇에 따라 바뀌나, gx,gy 늘어남, fa 나타나기, mix 부드럽게 섞기, up 붙은 조각, clip 가릴 조각, out 가리는 방식,
   soft 출렁일 곳(48x48 칸의 세기), wob 출렁이는 세기, hz 탱탱함(1초에 흔들리는 횟수), dur 오래 흔들리기, vol 입체감,
   va,vb 모양이 바뀌기 시작하고 끝나는 값,
   to 걸릴 조각, tx,ty 이 조각의 끝점(그림 안 0~1), ex,ey 상대 조각의 입구(그림 안 0~1), ga 들어가는 방향(도), near 반응 거리, gw 걸리는 폭,
   hard 버티는 힘, give 눌리면 밀리는 정도, deep 들어가는 길이, side 옆으로 잡아 주기, pull 빠질 때 버티는 힘,
   mouth 입구 모양(상대 그림 안 0~1 점 목록), hid 들어간 부분 가리기, dim 입구 그늘,
   pins 핀 목록 {u,v 그림 안 자리 0~1, k: fix 고정 | move 움직임 | soft 말랑, s 세기 0~100, r 말랑 핀의 크기(그림 높이의 비율), g 늦게 따라오기},
   rig 뼈대를 따름, wt js den bs 뼈대의 영향(rig.js 참고)} */
const Stage=(()=>{
const packs={},cache=new Map(),W=1280,H=548,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),RAD=Math.PI/180;
const img=src=>{let i=cache.get(src);if(!i){i=new Image();i.src=src;cache.set(src,i)}return i},ok=i=>i.complete&&i.naturalWidth;
const put=(k,c)=>{if(c)cache.set(k,Object.assign(c,{complete:true,naturalWidth:c.width,naturalHeight:c.height}));else cache.delete(k)}; // 고치는 중인 그림
const blank=()=>({v:1,layers:[]}),fresh=o=>Object.assign({id:'c'+Math.random().toString(36).slice(2,9),name:'조각',imgs:[],x:640,y:274,px:.5,py:.5,w:300,r:0,a:1,mx:0,my:0,rot:0,lag:0,br:0,drive:'far',tall:1,gx:0,gy:0,fa:0,mix:true,up:null,clip:null,out:false,hide:false,cut:null,soft:null,wob:1,hz:2.4,dur:.5,vol:.6,va:0,vb:1,to:null,tx:.5,ty:.5,ex:.5,ey:.5,ga:0,near:90,gw:70,hard:70,give:10,deep:180,side:.85,pull:25,mouth:null,hid:true,dim:.5,pins:null,rig:false,wt:null,js:.05,den:60,bs:null,sp:null,sd:0},o);
// 손을 따라가는 용수철. 셰이커와 장면이 똑같이 씁니다.
function follow(V,k){const c=2*Math.sqrt(k)*.82,h=1/120;for(let i=0;i<2;i++){V.vx+=((V.tx-V.x)*k-V.vx*c)*h;V.vy+=((V.ty-V.y)*k-V.vy*c)*h;V.x+=V.vx*h;V.y+=V.vy*h}
 V.x=cl(V.x,-.02,1.02);V.y=cl(V.y,-.03,1.04);V.lagv+=((V.x-V.lag)*80-V.lagv*7)/60;V.lagyv+=((V.y-V.lagy)*80-V.lagyv*7)/60;V.lag+=V.lagv/60;V.lagy+=V.lagyv/60}
// 모양을 바꾸는 값 0~1
const value=(l,s,t)=>{const X=(s.x-.5)*2,Y=(s.y-.5)*2;const G=(l.drive=='gate'||l.drive=='press'||l.drive=='in')&&signal(l),v=({gate:G&&G.all,press:G&&G.press,in:G&&G.in,x:s.x,y:s.y,up:Y,dn:-Y,lf:-X,rt:X,far:Math.hypot(X,Y),speed:s.sp??Math.hypot(s.vx,s.vy)/4,heat:(s.trustV||0)/100})[l.drive]??(l.drive=='time'?.5-.5*Math.cos(t*1.6):0);return cl((cl(v)-l.va)/Math.max(.01,l.vb-l.va))};
const size=l=>{const i=img(l.imgs[0]);return ok(i)?[l.w,l.w*l.tall*i.naturalHeight/i.naturalWidth]:[l.w,l.w*l.tall]};
/* 핀. 그림을 자르지 않고 고무처럼 휩니다. 핀에 가까울수록 그 핀을 따르고, 핀이 없는 먼 곳은 제자리에 남습니다.
   길이의 단위는 그림 높이. 셰이더의 식과 같아야 합니다. */
const FAR=20,EPS=.0009;let nowS=null,nowR=null,nowP=null;
const rigged=l=>nowR&&ok(img(l.imgs[0]))&&Rig.uses(nowP,l);
const pinMoves=(l,m,s)=>{const[w,h]=size(l),i=new DOMMatrix([m.a,m.b,m.c,m.d,0,0]).rotate(l.r).inverse();return l.pins.filter(p=>p.k!='soft').slice(0,14).map(p=>{if(p.k=='fix')return[p.u*w/h,p.v,0,0];const X=(s.x+(s.lag-s.x)*p.g-.5)*2,Y=(s.y+(s.lagy-s.y)*p.g-.5)*2,k=p.s*2.5,d=i.transformPoint(new DOMPoint(X*k,-Y*k)),D=Math.hypot(d.x,d.y)/h,z=D>.001?.3*Math.tanh(D/.3)/D:1;return[p.u*w/h,p.v,d.x/h*z,d.y/h*z]})};
const pinAt=(P,x,y)=>{let W=FAR,X=0,Y=0;for(const p of P){const d=(x-p[0])**2+(y-p[1])**2+EPS,k=1/(d*d);W+=k;X+=p[2]*k;Y+=p[3]*k}return[X/W,Y/W]};
const alive=l=>l.pins&&l.pins.some(p=>p.k=='move'&&p.s);
// 그림 안의 한 점이 핀 때문에 화면에서 얼마나 옮겨졌나
function nudge(l,u,v,m){if(!nowS||!alive(l))return[0,0];const[w,h]=size(l),d=pinAt(pinMoves(l,m,nowS),u*w/h,v),q=new DOMMatrix([m.a,m.b,m.c,m.d,0,0]).rotate(l.r).transformPoint(new DOMPoint(d[0]*h,d[1]*h));return[q.x,q.y]}
const pinned=(l,m)=>{if(!nowS||!alive(l))return null;const[w,h]=size(l),P=pinMoves(l,m,nowS);return(u,v)=>pinAt(P,u*w/h,v)};
const rigPoint=(l,u,v,m)=>{const[w,h]=size(l),p=Rig.mover(nowP,l,w,h,img(l.imgs[0]),nowR,pinned(l,m))(u,v),q=m.transformPoint(new DOMPoint(p[0],p[1]));return[q.x,q.y]};
// 조각마다 처음 자리에서 얼마나 옮겨졌는지. 붙은 조각은 따라갑니다.
function moves(pack,s,t,fix){const by=new Map(pack.layers.map(l=>[l.id,l])),out=new Map();
 const get=(l,n)=>{if(out.has(l.id))return out.get(l.id);const q=l.lag,X=(s.x+(s.lag-s.x)*q-.5)*2,Y=(s.y+(s.lagy-s.y)*q-.5)*2,v=value(l,s,t),b=l.br?Math.sin(t*1.7)*l.br:0;
  let m=new DOMMatrix().translate(l.x+X*l.mx,l.y-Y*l.my-b).rotate(X*l.rot).scale(Math.max(.02,1+l.gx*v),Math.max(.02,1+l.gy*v)).translate(-l.x,-l.y);const u=l.up&&by.get(l.up);if(u&&n<20){const U=get(u,n+1);if(rigged(u)&&l.rig)m=U.multiply(m);else if(rigged(u)){const[w,h]=size(u),[a,b]=Rig.unplace(u,w,h)(l.x,l.y),k=Rig.skin(nowP,u,w,h,img(u.imgs[0]),nowR,cl(a),cl(b)),d=nudge(u,cl(a),cl(b),U);m=new DOMMatrix([1,0,0,1,d[0],d[1]]).multiply(U).multiply(new DOMMatrix(k)).multiply(m)}else if(nowS&&alive(u)){const[w,h]=size(u),a=-u.r*RAD,x=l.x-u.x,y=l.y-u.y,d=nudge(u,(x*Math.cos(a)-y*Math.sin(a))/w+u.px,(x*Math.sin(a)+y*Math.cos(a))/h+u.py,U);m=new DOMMatrix([1,0,0,1,d[0],d[1]]).multiply(U).multiply(m)}else m=U.multiply(m)}const F=fix&&fix.get(l.id);if(F)m=new DOMMatrix([1,0,0,1,F[0],F[1]]).multiply(m);out.set(l.id,m);return m};
 pack.layers.forEach(l=>get(l,0));return out}
/* 걸림. 끝점이 입구에 닿으면 버티고, 충분히 밀면 확 들어가고, 들어간 뒤에는 손을 그대로 따라갑니다. 코르크와 병, 열쇠와 자물쇠처럼.
   조각마다 신호를 남깁니다. near 다가온 정도, press 눌린 정도, in 들어간 깊이, all 셋을 이은 값(닿으면 .2, 다 눌리면 .45, 들어가면 1) */
const gates=new WeakMap();let live=null;
const signal=l=>{if(!live||!live.size)return null;for(const[id,q]of live)if(id==l.id||q.to==l.id)return q;return live.get(l.up)||live.values().next().value};
const spot=(l,u,v,m)=>{if(rigged(l))return rigPoint(l,u,v,m);const[w,h]=size(l),a=l.r*RAD,x=(u-l.px)*w,y=(v-l.py)*h,p=m.transformPoint(new DOMPoint(l.x+x*Math.cos(a)-y*Math.sin(a),l.y+x*Math.sin(a)+y*Math.cos(a))),d=nudge(l,u,v,m);return[p.x+d[0],p.y+d[1]]};
function hold(pack,s,t){let S=gates.get(pack);if(!S)gates.set(pack,S={t,m:new Map()});const dt=Math.min(.1,t-S.t),jump=t==0||t-S.t<0||t-S.t>.4;S.t=t;live=S.m;const list=pack.layers.filter(l=>l.to&&pack.layers.some(q=>q.id==l.to));for(const k of S.m.keys())if(!list.some(l=>l.id==k))S.m.delete(k);if(!list.length)return moves(pack,s,t);
 const M=moves(pack,s,t),fix=new Map();for(const l of list){const o=pack.layers.find(q=>q.id==l.to);let q=S.m.get(l.id);if(!q||jump)S.m.set(l.id,q={to:l.to,on:false,front:false,p:0,ds:0,dl:0,near:0,press:0,in:0,all:0});q.to=l.to;if(t==0)continue;
  const m=M.get(o.id),A=l.ga*RAD,d=Math.hypot(m.a*Math.cos(A)+m.c*Math.sin(A),m.b*Math.cos(A)+m.d*Math.sin(A))||1,n=[(m.a*Math.cos(A)+m.c*Math.sin(A))/d,(m.b*Math.cos(A)+m.d*Math.sin(A))/d],T=spot(l,l.tx,l.ty,M.get(l.id)),E=spot(o,l.ex,l.ey,m),X=T[0]-E[0],Y=T[1]-E[1],D=X*n[0]+Y*n[1],L=Y*n[0]-X*n[1],hard=Math.max(1,l.hard);
  const was=q.on,s0=q.s??D,l0=q.l??L;let ns=D,nl=L,touch=false;
  if(q.on){if(D<0){q.p+=(Math.min(3,-D/Math.max(1,l.pull))-q.p)*Math.min(1,dt*16);ns=-Math.min(6,-D*.2);if(q.p>=1){q.on=false;q.front=true;q.p=0;ns=D}}else{q.p=0;ns=Math.min(D,l.deep)}if(q.on)nl=L*(1-l.side)}
  else{const wide=Math.abs(L)<l.gw/2;if(D<=0)q.front=true;else if(!wide)q.front=false;touch=q.front&&wide&&D>0;
   if(touch){q.p+=(Math.min(3,D/hard)-q.p)*Math.min(1,dt*14);if(q.p>=1){q.on=true;q.p=0;ns=Math.min(D,l.deep);nl=L*(1-l.side);touch=false}else ns=Math.min(D,l.give*Math.min(1,q.p)+3*(1-Math.exp(-D/20)))}else q.p+=(0-q.p)*Math.min(1,dt*14)}
  // 상태가 바뀌는 순간에는 있던 자리에서 빠르게 옮겨 갑니다
  if(was!=q.on||touch!=q.touch){q.ds=s0-ns;q.dl=l0-nl}const f=Math.exp(-dt*(q.on&&!q.old?22:26));q.ds*=f;q.dl*=f;q.touch=touch;ns+=q.ds;nl+=q.dl;q.s=ns;q.l=nl;
  const a=(ns-D),b=(nl-L);if(Math.abs(a)+Math.abs(b)>.01)fix.set(l.id,[n[0]*a-n[1]*b,n[1]*a+n[0]*b]);
  const pr=touch?Math.min(1,q.p):0,gv=l.give*(q.on?Math.max(0,Math.min(1,q.ds/-hard)):pr);if(gv>.01){const z=fix.get(o.id)||[0,0];fix.set(o.id,[z[0]+n[0]*gv,z[1]+n[1]*gv])}
  const gap=q.on?0:Math.hypot(Math.min(0,D),Math.max(0,Math.abs(L)-l.gw/2)),nr=q.on?1:D>0&&!touch?0:cl(1-gap/Math.max(1,l.near)),u=Math.min(1,dt*18);q.near+=(nr-q.near)*u;q.press+=(pr-q.press)*u;q.in+=((q.on?cl(ns/Math.max(1,l.deep)):0)-q.in)*u;q.all+=((q.on?1:touch?.2+.25*pr:nr*.2)-q.all)*u}
 return fix.size?moves(pack,s,t,fix):M}
/* 출렁임. 떨어뜨려 칠한 곳은 저마다 따로 출렁입니다(넷까지). 곳마다 용수철이 셋: 뿌리, 늦게 오는 끝, 앞뒤로 부푸는 정도.
   어긋난 만큼 WebGL로 그림을 휘고, 부피가 유지되게 늘이고 누르고, 기울어진 면의 밝기를 바꿉니다. */
const N=48,maps=new Map(),tosoft=a=>{let s='',n=0;for(const v of a){s+=String.fromCharCode(v);n+=v}return n?btoa(s):null};
function unsoft(t){let m=maps.get(t);if(m)return m;const b=atob(t),a=new Uint8Array(N*N),L=new Int8Array(N*N).fill(-1),zs=[];for(let i=0;i<a.length;i++)a[i]=b.charCodeAt(i)||0;
 const near=(i,f)=>{const x=i%N,y=i/N|0;if(x)f(i-1);if(x<N-1)f(i+1);if(y)f(i-N);if(y<N-1)f(i+N)};
 for(let i=0;i<a.length;i++)if(a[i]>70&&L[i]<0){const z=zs.length,q=[i];L[i]=z;for(let n=0;n<q.length;n++)near(q[n],j=>{if(a[j]>70&&L[j]<0){L[j]=z;q.push(j)}});zs.push({n:q.length,id:z})}
 if(!zs.length)zs.push({n:1,id:0}),L.forEach((_,i)=>{if(a[i])L[i]=0});const top=[...zs].sort((p,q)=>q.n-p.n).slice(0,4),slot=new Map(top.map((z,i)=>[z.id,i]));for(let i=0;i<L.length;i++)if(L[i]>=0)L[i]=slot.has(L[i])?slot.get(L[i]):0;
 let q=[];for(let i=0;i<L.length;i++)if(L[i]>=0)q.push(i);for(let n=0;n<q.length;n++)near(q[n],j=>{if(a[j]&&L[j]<0){L[j]=L[q[n]];q.push(j)}});
 const px=new Uint8Array(N*N*4),z=top.map(()=>({W:0,u:0,v:0}));for(let i=0;i<a.length;i++){const k=L[i];if(k<0)continue;px[i*4+k]=a[i];const o=z[k];o.W+=a[i];o.u+=a[i]*(i%N+.5);o.v+=a[i]*((i/N|0)+.5)}
 m={a,px,z:z.map(o=>({u:o.W?o.u/o.W/N:.5,v:o.W?o.v/o.W/N:.5,s:Math.sqrt(o.W/255/N/N)}))};maps.set(t,m);if(maps.size>120)maps.delete(maps.keys().next().value);return m}
const crop=(t,[u0,v0,u1,v1])=>{if(!t)return null;const{a}=unsoft(t),o=new Uint8Array(N*N),at=(x,y)=>x<0||y<0||x>=N||y>=N?0:a[y*N+x];for(let y=0;y<N;y++)for(let x=0;x<N;x++){const X=(u0+(x+.5)/N*(u1-u0))*N-.5,Y=(v0+(y+.5)/N*(v1-v0))*N-.5,i=Math.floor(X),j=Math.floor(Y),f=X-i,h=Y-j;o[y*N+x]=(at(i,j)*(1-f)+at(i+1,j)*f)*(1-h)+(at(i,j+1)*(1-f)+at(i+1,j+1)*f)*h}return tosoft(o)};
const softs=new Map();function softOf(l){const P=l.pins&&l.pins.filter(p=>p.k=='soft');if(!P||!P.length)return l.soft;const[w,h]=size(l),R=w/h,key=JSON.stringify([P.map(p=>[p.u,p.v,p.r]),R.toFixed(3),l.soft&&l.soft.length,l.soft&&l.soft.slice(900,1500)]);let t=softs.get(key);if(t===undefined){const a=new Uint8Array(N*N),b=l.soft&&unsoft(l.soft).a;for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=b?b[y*N+x]:0;for(const p of P){const d=Math.hypot(((x+.5)/N-p.u)*R,(y+.5)/N-p.v)/Math.max(.02,p.r);if(d<1){const e=Math.max(0,(d-.25)/.75);v=Math.max(v,255*(1-e*e*(3-2*e)))}}a[y*N+x]=v}t=tosoft(a);softs.set(key,t);if(softs.size>60)softs.delete(softs.keys().next().value)}return t}
const springs=new WeakMap(),HZ=[1,1.09,.94,1.15]; // 여러 곳이 똑같이 흔들리면 어색해서 빠르기를 조금씩 다르게
function sway(pack,M,t){let S=springs.get(pack);if(!S)springs.set(pack,S={t,m:new Map()});const dt=t-S.t;S.t=t;const jump=dt<0||dt>.4||t==0;
 for(const l of pack.layers){const sf=softOf(l);if(!sf||!l.wob){S.m.delete(l.id);continue}const c=unsoft(sf),[w,h]=size(l),a=l.r*RAD;let Z=S.m.get(l.id);if(!Z||Z.length!=c.z.length||jump)S.m.set(l.id,Z=[]);
  c.z.forEach((o,j)=>{const x=(o.u-l.px)*w,y=(o.v-l.py)*h,[PX,PY]=spot(l,o.u,o.v,M.get(l.id)),p={x:PX,y:PY};let q=Z[j];if(!q){Z[j]={X:p.x,Y:p.y,r:[p.x,p.y,0,0],e:[p.x,p.y,0,0],z:0,b:0};return}
   const O=l.hz*HZ[j]*6.283,g=2*(.5-.465*l.dur),R=Math.max(8,o.s*Math.sqrt(w*h)),n=Math.max(1,Math.ceil(Math.min(dt,.1)*240)),e=Math.min(dt,.1)/n,x0=q.X,y0=q.Y;
   for(let i=1;i<=n;i++){const X=x0+(p.x-x0)*i/n,Y=y0+(p.y-y0)*i/n;for(const[s,f]of[[q.r,1.12],[q.e,.8]]){const k=(O*f)**2,d=g*O*f;s[2]+=((X-s[0])*k-s[2]*d)*e;s[3]+=((Y-s[1])*k-s[3]*d)*e;s[0]+=s[2]*e;s[1]+=s[3]*e;const D=Math.hypot(s[0]-X,s[1]-Y);if(D>260){s[0]=X+(s[0]-X)*260/D;s[1]=Y+(s[1]-Y)*260/D}}
    const T=Math.min(1,Math.hypot(q.r[0]-X,q.r[1]-Y)*l.wob/R),k=(O*1.7)**2;q.b+=((T-q.z)*k-q.b*g*O*1.3)*e;q.z+=q.b*e}q.X=p.x;q.Y=p.y})}
 return S.m}
// 용수철의 어긋남을 셰이더에 넣을 값으로. 길이의 단위는 그림 높이입니다.
function push(l,m,w,h,Z){const c=unsoft(softOf(l)),i=new DOMMatrix([m.a,m.b,m.c,m.d,0,0]).rotate(l.r).inverse(),A=new Float32Array(16),B=new Float32Array(16);let sum=0;
 c.z.forEach((o,j)=>{const q=Z[j];if(!q)return;const R=Math.max(6,o.s*Math.sqrt(w*h)),lim=Math.min(R*.62,Math.min(w,h)*.3),f=s=>{let x=(s[0]-q.X)*l.wob,y=(s[1]-q.Y)*l.wob;const D=Math.hypot(x,y),z=D>.01?lim*Math.tanh(D/lim)/D:0,d=i.transformPoint(new DOMPoint(x*z,y*z));return[d.x/h,d.y/h]},r=f(q.r),e=f(q.e),D=Math.hypot(...e);A.set([...r,...e],j*4);B.set([o.u*w/h,o.v,Math.max(-.35,Math.min(.5,q.z*.5*l.vol)),Math.min(.55,D*h/R*.85*l.vol)],j*4);sum+=D+Math.hypot(...r)+Math.abs(q.z)*.02});return sum>.0015?{A,B}:null}
const weak=matchMedia('(pointer:coarse)').matches; // 휴대폰은 조금 작게 계산합니다
let G3,tex=new WeakMap(),wtex=new Map();function gl(){if(G3!==undefined)return G3;const c=document.createElement('canvas'),g=c.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:false});if(!g)return G3=null;
 const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);return o},P=g.createProgram();g.attachShader(P,sh(g.VERTEX_SHADER,'attribute vec2 p;varying vec2 u;void main(){u=p*1.64-.32;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1);}'));
 g.attachShader(P,sh(g.FRAGMENT_SHADER,`precision highp float;varying vec2 u;uniform sampler2D i,w;uniform vec4 A[4],B[4],Q[14];uniform float r,v;uniform int nq;
 vec2 pins(vec2 p){if(nq==0)return vec2(0);float W=20.;vec2 S=vec2(0);for(int n=0;n<14;n++){if(n>=nq)break;vec2 e=p-Q[n].xy;float d=dot(e,e)+.0009,k=1./(d*d);W+=k;S+=Q[n].zw*k;}return S/W;}
 vec2 one(float a,vec4 d,vec4 b,vec2 p){if(a<.002)return vec2(0);vec2 D=mix(d.xy,d.zw,a)*a,q=p-b.xy-D;float L=length(d.zw);D+=q*b.z*a;if(L>.0005){vec2 n=d.zw/L,t=vec2(-n.y,n.x);D+=(n*dot(q,n)-t*dot(q,t)*.6)*b.w*a;}return D;}
 vec2 all(vec4 a,vec2 p){return one(a.x,A[0],B[0],p)+one(a.y,A[1],B[1],p)+one(a.z,A[2],B[2],p)+one(a.w,A[3],B[3],p);}
 void main(){vec2 s=vec2(r,1.),p=u*s,q=p;for(int n=0;n<7;n++){vec2 m=pins(q);q=mix(q,p-m-all(texture2D(w,q/s),p-m),.8);}vec2 c=q/s,e=vec2(1.5/48.,0);vec4 gx=texture2D(w,c+e.xy)-texture2D(w,c-e.xy),gy=texture2D(w,c+e.yx)-texture2D(w,c-e.yx);
  float k=0.;k+=dot(vec2(gx.x,gy.x),A[0].zw)/(.02+length(A[0].zw))*B[0].w;k+=dot(vec2(gx.y,gy.y),A[1].zw)/(.02+length(A[1].zw))*B[1].w;k+=dot(vec2(gx.z,gy.z),A[2].zw)/(.02+length(A[2].zw))*B[2].w;k+=dot(vec2(gx.w,gy.w),A[3].zw)/(.02+length(A[3].zw))*B[3].w;
  vec2 o=step(vec2(0),c)*step(c,vec2(1));vec4 C=texture2D(i,c)*o.x*o.y;gl_FragColor=vec4(min(C.rgb*(1.+clamp(k*3.6*v,-.3,.24)),vec3(C.a)),C.a);}`));g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS))return G3=null;g.useProgram(P);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(P,0,'p');const L=g.getAttribLocation(P,'p');g.enableVertexAttribArray(L);g.vertexAttribPointer(L,2,g.FLOAT,false,0,0);
 g.uniform1i(g.getUniformLocation(P,'i'),0);g.uniform1i(g.getUniformLocation(P,'w'),1);c.addEventListener('webglcontextlost',()=>{G3=undefined;tex=new WeakMap();wtex.clear()});const U=n=>g.getUniformLocation(P,n);return G3={g,c,A:U('A'),B:U('B'),r:U('r'),v:U('v'),Q:U('Q'),nq:U('nq')}}
const texture=(g,src,f)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);for(const[a,b]of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,a,b);f(src);return t};
function bend(im,l,F,W){const o=gl();if(!o)return null;const{g,c}=o,w=Math.max(2,Math.min(im.naturalWidth,F.P?weak?1000:1700:weak?700:960,Math.ceil(W)))*1.64|0,h=Math.max(2,Math.round(w*im.naturalHeight/im.naturalWidth));if(c.width<w||c.height<h){c.width=Math.max(c.width,w);c.height=Math.max(c.height,h)}
 g.activeTexture(g.TEXTURE1);const sf=F.soft||'';let m=wtex.get(sf);if(!m){m=texture(g,sf?unsoft(sf).px:new Uint8Array(N*N*4),a=>{g.pixelStorei(g.UNPACK_ALIGNMENT,1);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,N,N,0,g.RGBA,g.UNSIGNED_BYTE,a)});wtex.set(sf,m);if(wtex.size>40){const k=wtex.keys().next().value;g.deleteTexture(wtex.get(k));wtex.delete(k)}g.bindTexture(g.TEXTURE_2D,m)}else g.bindTexture(g.TEXTURE_2D,m);
 g.activeTexture(g.TEXTURE0);let i=tex.get(im);if(!i){i=texture(g,im,a=>{g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,a)});tex.set(im,i)}g.bindTexture(g.TEXTURE_2D,i);
 g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.uniform4fv(o.A,F.A);g.uniform4fv(o.B,F.B);g.uniform1f(o.r,im.naturalWidth/im.naturalHeight);g.uniform1f(o.v,l.vol);g.uniform1i(o.nq,F.P?F.P.length:0);if(F.P){const q=new Float32Array(56);F.P.forEach((p,n)=>q.set(p,n*4));g.uniform4fv(o.Q,q)}g.drawArrays(g.TRIANGLE_STRIP,0,4);return[c,0,c.height-h,w,h]}
const buf=[0,1].map(()=>document.createElement('canvas'));
// 말랑한 곳을 그물의 점에 바로 더하는 식. 셰이더의 식과 같습니다.
function softPush(l,m,w,h,q0){const F=q0&&push(l,m,w,h,q0);if(!F)return null;const px=unsoft(softOf(l)).px,R=w/h;return(u,v)=>{const x=cl(u*N-.5,0,N-1.001),y=cl(v*N-.5,0,N-1.001),i=x|0,j=y|0,f=x-i,g=y-j,o=(j*N+i)*4;let X=0,Y=0;for(let k=0;k<4;k++){const a=((px[o+k]*(1-f)+px[o+4+k]*f)*(1-g)+(px[o+N*4+k]*(1-f)+px[o+N*4+4+k]*f)*g)/255;if(a<.004)continue;const A=F.A,B=F.B,n=k*4;X+=(A[n]*(1-a)+A[n+2]*a)*a;Y+=(A[n+1]*(1-a)+A[n+3]*a)*a;const qx=u*R-B[n],qy=v-B[n+1],L=Math.hypot(A[n+2],A[n+3]);X+=qx*B[n+2]*a;Y+=qy*B[n+2]*a;if(L>.0005){const nx=A[n+2]/L,ny=A[n+3]/L,d=qx*nx+qy*ny,e=-qx*ny+qy*nx,z=B[n+3]*a;X+=(nx*d+ny*e*.6)*z;Y+=(ny*d-nx*e*.6)*z}}return[X,Y]}}
function one(g,l,m,s,t,a=1,q0){const[w,h]=size(l),n=l.imgs.length,v=value(l,s,t);
 if(rigged(l)){const A=a*cl(l.a+l.fa*v),P=pinned(l,m),S=softPush(l,m,w,h,q0),ex=P||S?(u,v,x,y)=>{const p=P?P(u,v):[0,0],q=S?S(u,v):[0,0];return[p[0]+q[0],p[1]+q[1]]}:null,put=(i,q)=>{const im=img(l.imgs[i]);return q<=.003||!ok(im)||Rig.paint(g,nowP,l,w,h,im,nowR,m,q,ex,weak?.75:1)};let good;if(n<2)good=put(0,A);else{const f=v*(n-1),i=Math.min(n-2,Math.floor(f)),d=f-i;good=l.mix?put(i,d<.5?A:A*(1-d)*2)&&put(i+1,d<.5?A*d*2:A):put(Math.round(f),A)}if(good)return}
 g.save();g.transform(m.a,m.b,m.c,m.d,m.e,m.f);g.translate(l.x,l.y);g.rotate(l.r*RAD);
 const F0=q0&&push(l,m,w,h,q0),P0=alive(l)&&nowS?pinMoves(l,m,nowS):null,F=F0||P0&&P0.some(p=>Math.abs(p[2])+Math.abs(p[3])>.0006)?{A:F0?F0.A:new Float32Array(16),B:F0?F0.B:new Float32Array(16),soft:F0?softOf(l):null,P:P0&&P0.length?P0:null}:null;
 const A=a*cl(l.a+l.fa*v),put=(i,q)=>{const im=img(l.imgs[i]);if(q>.003&&ok(im)){g.globalAlpha=q;const b=F&&!l.imgs[i].startsWith('live:')&&bend(im,l,F,w*Math.hypot(g.getTransform().a,g.getTransform().b)*1.15);b?g.drawImage(...b,(-l.px-.32)*w,(-l.py-.32)*h,w*1.64,h*1.64):g.drawImage(im,-l.px*w,-l.py*h,w,h)}};
 if(n<2)put(0,A);else{const f=v*(n-1),i=Math.min(n-2,Math.floor(f)),d=f-i;if(l.mix){put(i,d<.5?A:A*(1-d)*2);put(i+1,d<.5?A*d*2:A)}else put(Math.round(f),A)}g.restore()}
// 들어간 부분 가리기. 입구보다 앞에 있는 곳과 입구 안쪽만 남기고, 입구 가장자리에 그늘을 줍니다.
function lip(x,l,pack,M){const o=pack.layers.find(q=>q.id==l.to),m=M.get(o.id),A=l.ga*RAD,X=m.a*Math.cos(A)+m.c*Math.sin(A),Y=m.b*Math.cos(A)+m.d*Math.sin(A),d=Math.hypot(X,Y)||1,n=[X/d,Y/d],c=spot(o,l.ex,l.ey,m),F=4000,at=(p,a,b)=>[p[0]+n[0]*a-n[1]*b,p[1]+n[1]*a+n[0]*b],pts=l.mouth?l.mouth.map(p=>spot(o,p[0],p[1],m)):[at(c,0,-l.gw/2),at(c,0,l.gw/2)];
 const P=new Path2D(),go=q=>{q.forEach((p,i)=>i?P.lineTo(...p):P.moveTo(...p));P.closePath()},ccw=q=>{let v=0;q.forEach((p,i)=>{const z=q[(i+1)%q.length];v+=p[0]*z[1]-z[0]*p[1]});return v<0?[...q].reverse():q};
 go(ccw([at(c,0,-F),at(c,0,F),at(c,-F,F),at(c,-F,-F)])); // 입구 앞쪽 전체
 if(l.mouth){go(ccw(pts));for(let i=0;i<pts.length;i++){const p=pts[i],z=pts[(i+1)%pts.length];go(ccw([p,z,at(z,-F,0),at(p,-F,0)]))}} // 입구와, 입구에서 바깥쪽으로 이어지는 곳
 x.globalCompositeOperation='destination-in';x.fillStyle='#000';x.fill(P,'nonzero');
 if(l.dim>0){const q=S0(l,pts,c,n);x.globalCompositeOperation='source-atop';x.lineCap=x.lineJoin='round';const w=l.gw*.3;for(let i=1;i<=6;i++){x.strokeStyle=`rgba(10,4,6,${l.dim*.16})`;x.lineWidth=w*i/3;x.beginPath();q.forEach(p=>x.lineTo(...p));x.stroke()}}x.globalCompositeOperation='source-over'}
// 입구에서 들어가는 쪽 가장자리만
const S0=(l,pts,c,n)=>{if(!l.mouth)return pts;const N=pts.length,D=pts.map(p=>(p[0]-c[0])*n[0]+(p[1]-c[1])*n[1]),k=D.findIndex((v,i)=>v>=0&&D[(i+N-1)%N]<0);if(k<0)return pts;const o=[];for(let i=0;i<N;i++){const j=(k+i)%N;if(D[j]<0)break;o.push(pts[j])}return o.length>1?o:pts};
function draw(g,pack,s,t){nowS=t==0?null:s;nowP=pack;nowR=t==0?null:Rig.solve(pack,s.tr?s:{...s,tr:{breath:.5-.5*Math.cos(t*1.6),heat:(s.trustV||0)/100,speed:cl(s.sp??Math.hypot(s.vx,s.vy)/4),gate:live&&live.size?live.values().next().value.all:0}},t);const M=hold(pack,s,t),B=g.getTransform(),Q=sway(pack,M,t),by=new Map(pack.layers.map(l=>[l.id,l]));g.save();g.imageSmoothingQuality='high';
 // 걸려 있는 조각과, 거기에 붙은 조각까지 같이 가립니다.
 const hooked=l=>{for(let q=l,n=0;q&&n<20;q=by.get(q.up),n++)if(q.to&&q.hid&&by.has(q.to)){const S=live&&live.get(q.id);return S&&(S.on||S.touch)?q:null}return null};
 for(const l of pack.layers){if(l.hide||!l.imgs.length)continue;const m=M.get(l.id),c=l.clip&&l.clip!=l.id&&by.get(l.clip),h=t!=0&&hooked(l);if(!c&&!h){one(g,l,m,s,t,1,Q.get(l.id));continue}
  const b=buf[0],x=b.getContext('2d');if(b.width!=g.canvas.width||b.height!=g.canvas.height){b.width=g.canvas.width;b.height=g.canvas.height}x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.clearRect(0,0,b.width,b.height);x.setTransform(B);one(x,l,m,s,t,1,Q.get(l.id));if(h)lip(x,h,pack,M);
  if(c){ // 가릴 조각이 두 장으로 섞이는 중이어도 한 번에 지우도록 따로 그려 둡니다.
   x.globalCompositeOperation=l.out?'destination-out':'destination-in';const d=buf[1],y=d.getContext('2d');if(d.width!=b.width||d.height!=b.height){d.width=b.width;d.height=b.height}y.setTransform(1,0,0,1,0,0);y.clearRect(0,0,d.width,d.height);y.setTransform(B);one(y,c,M.get(c.id),s,t,1,Q.get(c.id));x.setTransform(1,0,0,1,0,0);x.drawImage(d,0,0);x.globalCompositeOperation='source-over'}
  g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.drawImage(b,0,0);g.restore()}
 g.restore();nowS=nowR=nowP=null;return M}
/* 저장. 이 브라우저 안(IndexedDB)에 두고, 출시할 때는 art 폴더의 파일로 뺍니다. */
let mem={},dbp;const db=()=>dbp||(dbp=new Promise(r=>{setTimeout(r,1500,null);try{const q=indexedDB.open('makcha-art',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>r(q.result);q.onerror=q.onblocked=()=>r(null)}catch{r(null)}}));
const ask=async(mode,f)=>{const d=await db();if(!d)return null;return new Promise(r=>{setTimeout(r,4000,null);try{const q=f(d.transaction('s',mode).objectStore('s'));q.onsuccess=()=>r(q.result??true);q.onerror=()=>r(null)}catch{r(null)}})};
async function save(id,pack){mem[id]=pack;packs[id]=pack;return!!await ask('readwrite',s=>s.put(JSON.stringify(pack),id))}
async function drop(id){delete mem[id];delete packs[id];await ask('readwrite',s=>s.delete(id))}
const clean=p=>{const o=blank();o.layers=(p&&Array.isArray(p.layers)?p.layers:[]).filter(l=>l&&Array.isArray(l.imgs)).map(l=>{const q=fresh({});for(const k in q)if(k=='cut'||k=='mouth'||k=='pins'||k=='wt'||k=='bs')continue;else if(typeof l[k]==typeof q[k]||(k=='up'||k=='clip'||k=='soft'||k=='to'||k=='sp')&&(l[k]==null||typeof l[k]=='string'))q[k]=l[k];if(Array.isArray(l.cut)&&l.cut.length==6&&l.cut.every(Number.isFinite))q.cut=[...l.cut];if(q.sp&&l.sd==null&&Number.isInteger(l.side)){q.sd=l.side;q.side=.85}if(Array.isArray(l.bs))q.bs=l.bs.filter(b=>typeof b=='string');if(l.wt&&typeof l.wt=='object'&&!Array.isArray(l.wt)){q.wt={};for(const b in l.wt)if(typeof l.wt[b]=='string'&&l.wt[b].length==Math.ceil(Rig.N*Rig.N/3)*4)q.wt[b]=l.wt[b]}if(Array.isArray(l.pins))q.pins=l.pins.filter(p=>p&&['fix','move','soft'].includes(p.k)&&[p.u,p.v,p.s,p.r,p.g].every(Number.isFinite)).slice(0,24).map(({u,v,k,s,r,g})=>({u,v,k,s,r,g}));if(q.pins&&!q.pins.length)q.pins=null;if(Array.isArray(l.mouth)&&l.mouth.length>2&&l.mouth.length<200&&l.mouth.every(p=>Array.isArray(p)&&p.length==2&&p.every(Number.isFinite)))q.mouth=l.mouth.map(p=>[...p]);q.imgs=l.imgs.filter(u=>typeof u=='string'&&u.startsWith('data:image/'));return q}).filter(l=>l.imgs.length);return Rig.clean(p,o)};
let waiting={};function arrive(id,p){packs[id]=clean(p);waiting[id]&&waiting[id]()} // art/이름.js 가 부릅니다.
const file=id=>{const u=(/\/src\//.test(location.pathname)?'../art/':'art/')+id+'.js';if(location.protocol!='file:')return fetch(u).then(r=>r.ok?r.text():'').then(t=>{if(t.startsWith('Stage.arrive('))packs[id]=text2pack(t)}).catch(()=>{});
 return new Promise(r=>{const s=document.createElement('script'),end=()=>{delete waiting[id];s.remove();r()};setTimeout(end,8000);waiting[id]=end;s.onerror=s.onload=end;s.src=u;document.head.append(s)})};
async function load(id){if(packs[id])return packs[id];const t=mem[id]||await ask('readonly',s=>s.get(id));if(typeof t=='string')try{packs[id]=clean(JSON.parse(t))}catch{}if(!packs[id])await file(id);const p=packs[id];if(p)await Promise.all(p.layers.flatMap(l=>l.imgs).map(u=>img(u).decode().catch(()=>{})));return p||null}
const pack2text=(id,p)=>`Stage.arrive(${JSON.stringify(id)},${JSON.stringify(p)});\n`,text2pack=t=>{const a=t.indexOf('{'),b=t.lastIndexOf('}');return clean(JSON.parse(t.slice(a,b+1)))};
return{spot,rigging:(pack,s,f)=>{nowS=s;nowP=pack;nowR=Rig.solve(pack,s,1);try{return f(nowR)}finally{nowS=nowR=nowP=null}},gate:(p,id)=>{const S=gates.get(p);return S&&S.m.get(id)},W,H,packs,img,ok,put,blank,fresh,follow,value,size,moves,one,draw,N,unsoft,tosoft,crop,save,drop,load,arrive,pack2text,text2pack,cl}})();
