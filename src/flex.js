/* 병목 늘어나기. 걸린 조각의 지금 모양을 길에 대고 재서, 길보다 굵은 만큼 상대 그림을 벌립니다. 뚜껑은 그대로이고 병목이 변합니다.
   걸린 조각: flex 늘어나는 정도, fr 주변으로 퍼지는 범위, fd 드나들 때 딸려 가기, fb 오므라드는 빠르기. 상대에 붙은 조각: ride 같이 늘어날지 */
const Flex=(()=>{
const S=80,K=48,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),fall=v=>{v=cl(v);return 1-v*v*(3-2*v)},outs=new WeakMap();
// 그림의 가장자리 점들
function outline(im){let o=outs.get(im);if(o)return o;const n=128,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,n,n);const d=x.getImageData(0,0,n,n).data,on=(a,b)=>a>=0&&b>=0&&a<n&&b<n&&d[(b*n+a)*4+3]>110;o=[];for(let b=0;b<n;b++)for(let a=0;a<n;a++)if(on(a,b)){const l=!on(a-1,b),r=!on(a+1,b),t=!on(a,b-1),u=!on(a,b+1);if(l||r||t||u)o.push([(a+(l?0:r?1:.5))/n,(b+(t?0:u?1:.5))/n])}outs.set(im,o);return o}
// 길을 고른 간격의 마디로. k는 휘는 정도(+면 오른손 쪽이 안쪽)
function nodes(C){const n=C.len/K,P=[];for(let i=0;i<=K;i++){const a=C.at(i*n);P.push([a.x,a.y,a.d[0],a.d[1],a.w,0])}for(let i=0;i<=K;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(K,i+1)];P[i][5]=(a[2]*b[3]-a[3]*b[2])/(n*(Math.min(K,i+1)-Math.max(0,i-1)))}return P}
// 화면의 점을 길 위의 자리로: [깊이, 옆으로 벗어난 거리, 방향x, 방향y, 너비, 휨]
function onRoad(P,n,x,y){let j=0,m=1e18;for(let i=0;i<=K;i++){const d=(x-P[i][0])**2+(y-P[i][1])**2;if(d<m){m=d;j=i}}const p=P[j],t=(x-p[0])*p[2]+(y-p[1])*p[3];if(!j&&t<=0||j==K&&t>=0)return[j*n+t,-(x-p[0])*p[3]+(y-p[1])*p[2],p[2],p[3],p[4],p[5]];
 const a=P[t<0?j-1:j],b=P[t<0?j:j+1],i=t<0?j-1:j,ta=(x-a[0])*a[2]+(y-a[1])*a[3],tb=(b[0]-x)*b[2]+(b[1]-y)*b[3],f=cl(ta/(ta+tb||1)),g=1-f;let dx=a[2]*g+b[2]*f,dy=a[3]*g+b[3]*f;const k=Math.hypot(dx,dy)||1;dx/=k;dy/=k;return[(i+f)*n,-(x-a[0]*g-b[0]*f)*dy+(y-a[1]*g-b[1]*f)*dx,dx,dy,a[4]*g+b[4]*f,a[5]*g+b[5]*f]}
/* 한 쌍의 늘어남. q 걸림의 상태, C 길, pts 걸린 조각의 가장자리(화면 좌표), front 입구가 앞으로 나온 거리. 화면의 점을 옮기는 함수를 돌려줍니다 */
function field(l,q,C,pts,front,dt){const n=C.len/K,P=nodes(C),R=Math.max(6,l.fr),A=-R-front,step=(C.len+R-A)/(S-1),bin=s=>Math.round((s-A)/step),busy=q.on||q.touch;let Z=q.Z;if(!Z||Z.len&&Math.abs(Z.len-C.len)>C.len*.2)Z=q.Z={L:new Float32Array(S),R:new Float32Array(S),open:0,g:0,dent:0,s:q.s||0};Z.len=C.len;
 Z.open+=((q.on?1:q.touch?.3*cl(q.p):0)-Z.open)*(1-Math.exp(-dt*24));const raw=[new Float32Array(S).fill(-1e3),new Float32Array(S).fill(-1e3)],W=new Float32Array(S);for(let i=0;i<S;i++)W[i]=C.at(cl(A+i*step,0,C.len)).w/2;
 if(busy){let tail=1e9;for(const p of pts){const a=onRoad(P,n,...p);tail=Math.min(tail,a[0]);if(a[0]<-step||a[0]>C.len+step*2)continue;const i=cl(bin(cl(a[0],0,C.len)),0,S-1);raw[0][i]=Math.max(raw[0][i],-a[1]);raw[1][i]=Math.max(raw[1][i],a[1])}
  const z=bin(0);for(const a of raw){let last=-1;for(let i=z;i<S;i++)if(a[i]>-999){if(last<0){if(tail<=0)for(let j=z;j<i;j++)a[j]=a[i]}else for(let j=last+1;j<i;j++)a[j]=a[last]+(a[i]-a[last])*(j-last)/(i-last);last=i}for(let i=bin(-front);i<z;i++)if(i>=0)a[i]=a[z]}}
 let most=0;const E=[0,1].map(k=>{const e=raw[k].map((v,i)=>Math.max(0,v-W[i]+.6)*l.flex*Z.open);let r=new Float32Array(S);for(let j=0;j<S;j++)if(e[j]>.05)for(let i=0;i<S;i++)r[i]=Math.max(r[i],e[j]*fall(Math.abs(i-j)*step/R));for(let b=0;b<3;b++)r=r.map((v,i)=>Math.max(e[i],(r[Math.max(0,i-1)]+2*v+r[Math.min(S-1,i+1)])/4));return{e,r}});
 // 한쪽 벽만 밀리면 반대쪽 벽도 빈틈만큼 따라와 감쌉니다
 [Z.L,Z.R].forEach((o,k)=>{const{e,r:a}=E[k],b=E[1-k].r;const f0=raw[k].findIndex(v=>v>-999);let hold=f0<0?0:Math.max(0,W[f0]-raw[k][f0]);const gap=raw[k].map((v,i)=>v>-999?hold=Math.max(0,W[i]-v):hold);for(let i=1;i<S;i++)gap[i]=Math.min(gap[i],gap[i-1]+step*.12);for(let i=S-2;i>=0;i--)gap[i]=Math.min(gap[i],gap[i+1]+step*.12);let r=a.map((v,i)=>v-Math.min(gap[i],.7*Math.max(0,b[i]-v)));for(let n=0;n<3;n++)r=r.map((v,i)=>Math.max(e[i]>.05?e[i]:-1e3,(r[Math.max(0,i-1)]+2*v+r[Math.min(S-1,i+1)])/4));for(let i=0;i<S;i++){o[i]=r[i]>o[i]?r[i]:o[i]+(r[i]-o[i])*(1-Math.exp(-dt*l.fb));most=Math.max(most,o[i])}});
 // 꽉 낄수록 드나드는 조각에 끌려갔다가 제자리로 돌아옵니다
 const ds=(q.s||0)-Z.s,tight=cl(most/Math.max(2,C.at(0).w*.12)),lim=l.fd*R*.42;Z.s=q.s||0;Z.g=q.on?cl(Z.g+ds*.7*tight,-lim,lim)*Math.exp(-dt*5):Z.g*Math.exp(-dt*l.fb);Z.dent+=((q.touch?Math.min(R*.4,l.give*l.flex*cl(q.p)):0)-Z.dent)*(1-Math.exp(-dt*20));const G=Z.g+Z.dent;if(most<.05&&Math.abs(G)<.05)return null;
 const big=R+most*2+Math.max(...P.map(p=>p[4]))/2,X=P.map(p=>p[0]),Y=P.map(p=>p[1]),x0=Math.min(...X)-big-front,x1=Math.max(...X)+big+front,y0=Math.min(...Y)-big-front,y1=Math.max(...Y)+big+front,at=(a,s)=>{const x=cl((s-A)/step,0,S-1.001),i=x|0;return a[i]+(a[i+1]-a[i])*(x-i)},tip=q.on?Math.max(0,q.s):0;
 return(x,y)=>{if(x<x0||x>x1||y<y0||y>y1)return[x,y];const[s,r,dx,dy,w,k]=onRoad(P,n,x,y),a=w/2,el=at(Z.L,s),er=at(Z.R,s);let v=r,o=Math.abs(r)-a;const b=a+(Math.max(a,(el+er)*.4)-a)*(1-fall((s-front)/(R*.5)));o=Math.abs(r)-b; // 입구를 지난 겉면은 좁은 틈만 늘어나지 않게 넓게 나눕니다
  if(o<=0)v=-b-el+(r+b)/(2*b)*(2*b+el+er);else{let e=r<0?el:er,z=Math.max(R+Math.abs(e),1.8*e);if(k*r>0){z=Math.min(z,Math.max(3,(1/Math.abs(k)-a)*.95));e=Math.min(e,z/1.7)}v=r+Math.sign(r)*e*fall(o/z)}
  const g=G*fall(Math.max(0,-front-s,s-tip)/R)*fall(Math.max(0,o)/R);return[x-dy*(v-r)+dx*g,y+dx*(v-r)+dy*g]}}
return{outline,field}})();
