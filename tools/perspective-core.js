/* 원근 계산. 좌표는 그림의 픽셀, 점과 선은 [x,y,w] 꼴(w가 0이면 끝없이 먼 점) */
var Persp=(()=>{
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n)},add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
// 그림에서 곧은 선 찾기: 기울기 방향이 비슷한 점들을 한 줄로 모읍니다.
function segments(d,w,h){const N=w*h,L=new Float32Array(N),T=new Float32Array(N),G=new Float32Array(N);for(let i=0;i<N;i++)L[i]=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;
 const B=new Float32Array(N);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;B[i]=(L[i]*4+(L[i-1]+L[i+1]+L[i-w]+L[i+w])*2+L[i-w-1]+L[i-w+1]+L[i+w-1]+L[i+w+1])/16}
 const bins=Array.from({length:256},()=>[]);for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){const i=y*w+x,a=B[i+1-w]+2*B[i+1]+B[i+1+w]-B[i-1-w]-2*B[i-1]-B[i-1+w],b=B[i+w-1]+2*B[i+w]+B[i+w+1]-B[i-w-1]-2*B[i-w]-B[i-w+1],g=Math.hypot(a,b)/4;if(g<3.2)continue;G[i]=g;T[i]=Math.atan2(b,a);bins[Math.min(255,g*2|0)].push(i)}
 const used=new Uint8Array(N),out=[],tol=.36,off=[-1,1,-w,w,-w-1,-w+1,w-1,w+1],min=Math.max(14,Math.hypot(w,h)*.022);
 for(let b=255;b>=6;b--)for(const s of bins[b]){if(used[s])continue;const q=[s];used[s]=1;let sx=Math.cos(T[s]),sy=Math.sin(T[s]),t=T[s];for(let n=0;n<q.length;n++)for(const o of off){const j=q[n]+o;if(used[j]||!G[j])continue;let e=T[j]-t;e-=Math.round(e/6.28319)*6.28319;if(Math.abs(e)>tol)continue;used[j]=1;q.push(j);sx+=Math.cos(T[j]);sy+=Math.sin(T[j]);t=Math.atan2(sy,sx)}
  if(q.length<min)continue;let W=0,X=0,Y=0;for(const i of q){W+=G[i];X+=G[i]*(i%w);Y+=G[i]*(i/w|0)}X/=W;Y/=W;let a=0,c=0,m=0;for(const i of q){const x=i%w-X,y=(i/w|0)-Y;a+=G[i]*x*x;c+=G[i]*y*y;m+=G[i]*x*y}const g=Math.atan2(2*m,a-c)/2,u=Math.cos(g),v=Math.sin(g),th=Math.sqrt(Math.max(0,(a+c)/2-Math.hypot((a-c)/2,m))/W);let l0=1e9,l1=-1e9;for(const i of q){const p=(i%w-X)*u+((i/w|0)-Y)*v;if(p<l0)l0=p;if(p>l1)l1=p}const len=l1-l0;
  if(len<min||th>Math.max(1.5,len*.022)||q.length<len*.8)continue;out.push({p:[X+u*l0,Y+v*l0],q:[X+u*l1,Y+v*l1],len})}
 return out.sort((a,b)=>b.len-a.len).slice(0,420)}
const line=s=>norm(cross([s.p[0],s.p[1],1],[s.q[0],s.q[1],1]));
// 선이 소실점을 얼마나 비껴가나(라디안)
function miss(s,v){const mx=(s.p[0]+s.q[0])/2,my=(s.p[1]+s.q[1])/2,a=v[0]-mx*v[2],b=v[1]-my*v[2],x=s.q[0]-s.p[0],y=s.q[1]-s.p[1],n=Math.hypot(a,b)*Math.hypot(x,y);return n?Math.asin(Math.min(1,Math.abs(a*y-b*x)/n)):0}
// 여러 선이 만나는 점: 가장 작은 고윳값의 방향
function meet(ss,cx,cy,k){if(ss.length<2)return null;const M=[[0,0,0],[0,0,0],[0,0,0]];for(const s of ss){const t={p:[(s.p[0]-cx)/k,(s.p[1]-cy)/k],q:[(s.q[0]-cx)/k,(s.q[1]-cy)/k]},l=cross([...t.p,1],[...t.q,1]),n=Math.hypot(l[0],l[1])||1,w=Math.hypot(t.q[0]-t.p[0],t.q[1]-t.p[1]);for(let i=0;i<3;i++)for(let j=0;j<3;j++)M[i][j]+=w*l[i]*l[j]/n/n}
 let V=[[1,0,0],[0,1,0],[0,0,1]];for(let r=0;r<30;r++)for(const[p,q]of[[0,1],[0,2],[1,2]]){if(Math.abs(M[p][q])<1e-14)continue;const a=.5*Math.atan2(2*M[p][q],M[q][q]-M[p][p]),c=Math.cos(a),s=Math.sin(a);for(let i=0;i<3;i++){const x=M[i][p],y=M[i][q];M[i][p]=c*x-s*y;M[i][q]=s*x+c*y}for(let i=0;i<3;i++){const x=M[p][i],y=M[q][i];M[p][i]=c*x-s*y;M[q][i]=s*x+c*y}for(let i=0;i<3;i++){const x=V[i][p],y=V[i][q];V[i][p]=c*x-s*y;V[i][q]=s*x+c*y}}
 let b=0;for(let i=1;i<3;i++)if(M[i][i]<M[b][b])b=i;const v=[V[0][b],V[1][b],V[2][b]];return norm([v[0]*k+cx*v[2],v[1]*k+cy*v[2],v[2]].map((q,i)=>i<2?q/k:q/k))}
const seeded=()=>{let s=12345;return()=>(s=(s*16807)%2147483647)/2147483647};
// 소실점 후보를 여럿 찾습니다.
function vanish(ss,cx,cy,k,n=4,tol=.03){const R=seeded(),out=[];let left=ss;for(let r=0;r<n&&left.length>3;r++){const T=left.reduce((a,s)=>a+s.len,0),pick=()=>{let x=R()*T;for(const s of left)if((x-=s.len)<=0)return s;return left[0]};let best=null,bs=0;for(let i=0;i<1400;i++){const a=pick(),b=pick();if(a===b)continue;const v=cross(line(a),line(b));if(!Math.hypot(...v))continue;const e=norm(v);let sc=0;for(const s of left){const m=miss(s,e);if(m<tol)sc+=s.len*(1-m/tol)}if(sc>bs){bs=sc;best=e}}
  if(!best)break;let on=[];for(let i=0;i<5;i++){on=left.filter(s=>miss(s,best)<tol);const v=meet(on,cx,cy,k);if(!v)break;best=v}if(on.length<3)break;out.push({v:best,on,score:on.reduce((a,s)=>a+s.len*(1-miss(s,best)/tol),0)});left=left.filter(s=>miss(s,best)>=tol*1.3)}return out}
const P2=c=>[c.v[0]/c.v[2],c.v[1]/c.v[2]];
const finite=(v,cx,cy,k)=>Math.abs(v[2])>1e-12&&Math.hypot(v[0]/v[2]-cx,v[1]/v[2]-cy)<k*14;
function auto(ss,w,h){const cx=w/2,cy=h/2,k=Math.hypot(w,h)/2,tilt=s=>Math.abs(Math.atan2(s.q[0]-s.p[0],s.q[1]-s.p[1])),ver=ss.filter(s=>{const a=tilt(s);return Math.min(a,Math.PI-a)<.27}),oth=ss.filter(s=>!ver.includes(s)),C=vanish(oth,cx,cy,k,5),all=oth.reduce((a,s)=>a+s.len,0)||1;
 const okay=c=>finite(c.v,cx,cy,k)?Math.abs(c.v[1]/c.v[2]-cy)<h*1.3:Math.abs(c.v[1])<Math.abs(c.v[0])*.12,V=C.filter(okay);let best=null;for(const a of V){if(!finite(a.v,cx,cy,k))continue;const one=a.score;if(!best||one>best.s)best={a,b:null,s:one};for(const b of V){if(a===b)continue;const l=cross(a.v,b.v),roll=Math.abs(Math.atan(l[0]/(l[1]||1e-9)));if(roll>.09)continue;if(finite(b.v,cx,cy,k)){const f2=-((a.v[0]/a.v[2]-cx)*(b.v[0]/b.v[2]-cx)+(a.v[1]/a.v[2]-cy)*(b.v[1]/b.v[2]-cy));if(f2<=0)continue;const fov=2*Math.atan(w/2/Math.sqrt(f2));if(fov<.25||fov>2.1)continue}const s=one+b.score;if(s>best.s)best={a,b,s}}}
 const vv=ver.length>3?vanish(ver,cx,cy,k,1,.02)[0]:null;return{a:best&&best.a,b:best&&best.b,v:vv,rest:oth.filter(s=>!best||!best.a.on.includes(s)&&!(best.b&&best.b.on.includes(s))),sure:best?trust(best):0};
 function trust(q){const f=[q.a,q.b].filter(c=>c&&finite(c.v,cx,cy,k)),on=f.flatMap(c=>c.on),len=on.reduce((a,s)=>a+s.len,0),side=q.b&&!finite(q.b.v,cx,cy,k)?q.b.on.reduce((a,s)=>a+s.len,0):0;const share=f.reduce((a,c)=>a+c.score,0)/Math.max(1,all-side); // 깊이 선 중에서 맞는 몫
  const c=P2(f[0]),as=f[0].on.map(s=>Math.atan2((s.p[1]+s.q[1])/2-c[1],(s.p[0]+s.q[0])/2-c[0])*2),X=as.reduce((a,v)=>a+Math.cos(v),0)/as.length,Y=as.reduce((a,v)=>a+Math.sin(v),0)/as.length,wide=1-Math.hypot(X,Y); // 한쪽에만 몰려 있으면 믿기 어렵습니다
  return Math.min(1,share)*Math.min(1,on.length/10)*Math.min(1,len/(k*1.6))*(f.length>1?1:Math.min(1,wide/.12))}}
/* 카메라 하나로 묶기. a,b: 바닥과 나란한 방향의 소실점, v: 세로 소실점, y: 직접 정한 눈높이, fov: 화각(라디안) */
function camera({w,h,a,b,v,y,fov}){const cx=w/2,cy=h/2,k=Math.hypot(w,h)/2,F=p=>p&&finite(p,cx,cy,k),P=p=>[p[0]/p[2],p[1]/p[2]];let l=null,from='';
 if(y!=null){l=[0,1,-y];from='직접'}else if(a&&b){l=cross(a,b);const r=Math.abs(Math.atan(l[0]/(l[1]||1e-9)));from='소실점 둘';if(r>.35||!F(a)&&!F(b))l=null}if(!l&&(F(a)||F(b))){const p=P(F(a)?a:b);l=[0,1,-p[1]];from='소실점 하나'}if(!l)return null;const n=Math.hypot(l[0],l[1]);l=l.map(q=>q/n);if(l[1]<0)l=l.map(q=>-q);
 let f=null,how='';const dl=l[0]*cx+l[1]*cy+l[2];if(y==null&&F(a)&&F(b)){const A=P(a),B=P(b),q=-((A[0]-cx)*(B[0]-cx)+(A[1]-cy)*(B[1]-cy));if(q>0){f=Math.sqrt(q);how='소실점'}}if(!f&&F(v)&&Math.abs(dl)>h*.04){const p=P(v),q=-dl*(l[0]*(p[0]-cx)+l[1]*(p[1]-cy));if(q>0){const t=Math.sqrt(q),g=2*Math.atan(w/2/t);if(g>.25&&g<2.1){f=t;how='세로선'}}}
 if(!f){f=w/2/Math.tan((fov||.87)/2);how='직접'}
 const up=norm([f*l[0],f*l[1],l[0]*cx+l[1]*cy+l[2]]).map(q=>-q),ray=p=>[(p[0]-cx)/f,(p[1]-cy)/f,1],show=X=>X[2]>1e-4?[X[0]/X[2]*f+cx,X[1]/X[2]*f+cy]:null; // up은 하늘 쪽(그림에서 위)
 const flat=d=>{const q=add(d,up,-dot(d,up));return norm(q)},dir=F(a)?ray(P(a)):F(b)?ray(P(b)):[0,0,1],Z=flat(dir),X=cross(up,Z);
 return{l,f,cx,cy,w,h,up,X,Z,from,how,fov:2*Math.atan(w/2/f),pitch:Math.asin(Math.max(-1,Math.min(1,up[2]))),roll:Math.atan2(-l[0],l[1]),ray,show,horizon:x=>-(l[0]*x+l[2])/l[1],
  // 바닥 위의 점(눈높이가 1일 때의 자리). 눈높이보다 위를 찍으면 없음
  floor(p){const d=ray(p),q=dot(d,up);return q<-1e-4?d.map(v=>v/-q):null},
  // 바닥의 p에서 높이 k(눈높이의 몇 배)인 곳
  over(p,k){const q=this.floor(p);return q&&show(add(q,up,k))},
  // 바닥 점 p 위로 t까지가 눈높이의 몇 배인가
  height(p,t){const q=this.floor(p);if(!q)return null;const A=q[1]*f+cy*q[2],B=up[1]*f+cy*up[2],k=(t[1]*q[2]-A)/(B-t[1]*up[2]);return k>0&&isFinite(k)?k:null}}}
return{cross,dot,norm,add,segments,line,miss,meet,auto,camera,finite}})();
if(typeof module!='undefined')module.exports=Persp;
