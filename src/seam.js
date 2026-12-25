/* 가르기에서 어디가 갈라지고 어디가 이어졌는지 찾습니다.
   고른 부분의 테두리를 가로질러 색을 읽습니다. 테두리를 따라 선이 있으면 색이 크게 바뀌고, 살이 이어져 있으면 거의 안 바뀝니다.
   관절에서 가장 가까운 이어진 살(팔이라면 겨드랑이)을 찾아, 거기보다 관절 쪽은 전부 이어진 곳, 바깥쪽은 갈라질 곳으로 봅니다. */
const Seam=(()=>{
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';return[c,x]};
// 표시한 점에서 떨어진 거리
function dist(w,h,on){const D=new Float32Array(w*h);for(let i=0;i<w*h;i++)D[i]=on(i)?0:1e6;for(const[y0,y1,s]of[[0,h,1],[h-1,-1,-1]])for(let y=y0;y!=y1;y+=s)for(let x=s>0?0:w-1;x>=0&&x<w;x+=s){const i=y*w+x;for(const[a,b,c]of[[-s,0,1],[0,-s,1],[-s,-s,1.414],[s,-s,1.414]]){const X=x+a,Y=y+b;if(X>=0&&Y>=0&&X<w&&Y<h){const v=D[Y*w+X]+c;if(v<D[i])D[i]=v}}}return D}
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function find(im,M,W,H,wide,bone){const N=Rig.N,z=Math.min(1,1200/H),w=Math.max(8,Math.round(W*z)),h=Math.max(8,Math.round(H*z)),get=q=>{const[,x]=canvas(w,h);x.drawImage(q,0,0,w,h);return x.getImageData(0,0,w,h).data},I=get(im),m=get(M),n=w*h,A=new Uint8Array(n),solid=i=>I[i*4+3]>=128,rho=Math.max(1.5,h*.003);let area=0;for(let i=0;i<n;i++)if(m[i*4+3]>127){A[i]=1;if(solid(i))area++}if(area<50)return null;
 // 고른 곳 바깥의 가느다란 띠(팔의 윤곽선)와 떨어진 부스러기는 고른 쪽으로 보냅니다
 const rest=i=>!A[i]&&solid(i),inD=dist(w,h,i=>!rest(i)||i%w==0||i%w==w-1||i<w||i>=n-w),core=dist(w,h,i=>inD[i]>rho),keep=new Uint8Array(n);for(let i=0;i<n;i++)keep[i]=rest(i)&&core[i]<=rho+1.5?1:0;
 const nearA=dist(w,h,i=>A[i]),seen=new Uint8Array(n);for(let i=0;i<n;i++)if(keep[i]&&!seen[i]){const q=[i];seen[i]=1;let touch=false;for(let k=0;k<q.length;k++){const j=q[k],x=j%w;if(nearA[j]<rho*2.5)touch=true;for(const o of[x?j-1:-1,x<w-1?j+1:-1,j-w,j+w])if(o>=0&&o<n&&keep[o]&&!seen[o]){seen[o]=1;q.push(o)}}if(touch&&q.length<area*.04)for(const j of q)keep[j]=0}
 const own=new Uint8Array(n);for(let i=0;i<n;i++)own[i]=solid(i)&&!keep[i]&&(A[i]||nearA[i]<rho*4+2)?1:0;
 // 고른 쪽에 묻어온 부스러기와 가느다란 선(옆에 있던 다른 윤곽선)은 돌려줍니다. 고른 쪽 자기 윤곽선은 두꺼운 몸통에 붙어 있어 남습니다
 {const t=dist(w,h,i=>!own[i]),fat=dist(w,h,i=>t[i]>rho);const thin=i=>own[i]&&fat[i]>rho*2.2,near=dist(w,h,i=>keep[i]),done=new Uint8Array(n);for(let i=0;i<n;i++)if(!done[i]&&thin(i)){const q=[i];done[i]=1;let side=0;for(let k=0;k<q.length;k++){const j=q[k],x=j%w;if(near[j]<=rho)side++;for(const o of[x?j-1:-1,x<w-1?j+1:-1,j-w,j+w])if(o>=0&&o<n&&!done[o]&&thin(o)){done[o]=1;q.push(o)}}if(side>q.length*.5)for(const j of q){own[j]=2}}for(let i=0;i<n;i++)if(own[i]==2){own[i]=0;keep[i]=1}} // 남는 쪽과 나란한 선만 돌려줍니다. 머리카락 끝처럼 뻗어 나온 것은 고른 쪽 것입니다
 const body=dist(w,h,i=>keep[i]),mine=i=>own[i];
 // 몸과 맞닿은 테두리의 점마다 가로질러 읽습니다
 const B=new Float32Array(n);for(let i=0;i<n;i++)B[i]=mine(i)?1:0;for(let k=0;k<2;k++)for(const[st,len,o,c]of[[1,w,w,h],[w,h,1,w]]){const t=Float32Array.from(B),r=4;for(let j=0;j<c;j++){let s=0;const at=i=>t[j*o+cl(i,0,len-1)*st];for(let i=-r;i<=r;i++)s+=at(i);for(let i=0;i<len;i++){B[j*o+i*st]=s/(2*r+1);s+=at(i+r+1)-at(i-r)}}}
 const R=Math.max(3,Math.round(h*.008)),pts=[];for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(!mine(i)||body[i]>1.1)continue;let gx=B[i+1]-B[i-1],gy=B[i+w]-B[i-w];const L=Math.hypot(gx,gy);if(L<1e-5)continue;gx/=L;gy/=L;const lo=[255,255,255],hi=[0,0,0];for(let k=-R;k<=R;k++){const X=Math.round(x+gx*k),Y=Math.round(y+gy*k);if(X<0||Y<0||X>=w||Y>=h)continue;const j=(Y*w+X)*4;if(I[j+3]<128)continue;for(let c=0;c<3;c++){lo[c]=Math.min(lo[c],I[j+c]);hi[c]=Math.max(hi[c],I[j+c])}}pts.push([x,y,Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])<62])}
 if(!pts.length)return null;let S=pts.filter(p=>p[2]);const near=h*.02,grp=[];for(const p of S){const hit=grp.filter(g=>g.some(q=>Math.abs(q[0]-p[0])<near&&Math.abs(q[1]-p[1])<near)),g=[p];for(const o of hit){for(const q of o)g.push(q);grp.splice(grp.indexOf(o),1)}grp.push(g)}
 const big=Math.max(0,...grp.map(g=>g.length)),ok=grp.filter(g=>g.length>=Math.max(6,big*.2));
 if(bone){const J=bone[0].map(v=>v*z),T=bone[1].map(v=>v*z),L=Math.hypot(T[0]-J[0],T[1]-J[1])||1,along=p=>((p[0]-J[0])*(T[0]-J[0])+(p[1]-J[1])*(T[1]-J[1]))/L,far=g=>Math.min(...g.map(p=>Math.hypot(p[0]-J[0],p[1]-J[1]))),g=ok.sort((a,b)=>far(a)-far(b))[0];
  if(g&&Math.min(...g.map(along))<L*.6){const top=cl(Math.max(...g.map(along)),0,L*.7);S=pts.filter(p=>along(p)<=top)}else{const d=pts.map(p=>Math.hypot(p[0]-J[0],p[1]-J[1])),a=Math.min(...d)*1.6;S=pts.filter((_,i)=>d[i]<=a)}}
 else S=ok.sort((a,b)=>b.length-a.length)[0]||pts;
 const set=new Set(S.map(p=>p[1]*w+p[0])),D=dist(w,h,i=>set.has(i)),r=wide*h;
 // 칸 지도: 1 고른 쪽, 2 이어진 곳(그림을 나눠 갖는 곳보다 두 칸 넓게)
 const cells=new Uint8Array(N*N),pad=2.2*Math.max(w,h)/N;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=Math.min(h-1,Math.floor((y+.5)/N*h))*w+Math.min(w-1,Math.floor((x+.5)/N*w));cells[y*N+x]=(body[i]>nearA[i]||mine(i)?1:0)|(D[i]<r+pad?2:0)}
 // 고른 쪽에 남길 그림과, 몸 쪽에서 지울 그림. 몸과 맞닿은 윤곽선은 양쪽이 하나씩 갖습니다
 const line=h*.0045,[a,x]=canvas(w,h),[b,y]=canvas(w,h),da=x.createImageData(w,h),db=y.createImageData(w,h),bd=dist(w,h,mine),air=dist(w,h,i=>!solid(i));for(let i=0;i<n;i++){const l=I[i*4]*.3+I[i*4+1]*.59+I[i*4+2]*.11;da.data[i*4+3]=mine(i)||!solid(i)&&body[i]>nearA[i]?255:l<80&&bd[i]<=h*.0018&&air[i]>line*2.5?255:0;db.data[i*4+3]=keep[i]||nearA[i]>rho*4+2?0:255*(1-Math.max(body[i]<line&&l<95&&air[i]>line*2.5?1:0,cl((1.2-body[i])/.4)*(l<150?1:.25),cl((r-D[i])/2)))}x.putImageData(da,0,0);y.putImageData(db,0,0);
 const[f,v]=canvas(w,h),df=v.createImageData(w,h);for(let i=0;i<n;i++)df.data[i*4+3]=255*cl((air[i]-h*.012)/(h*.012))*cl((air[i]*.45-body[i])/(h*.004));v.putImageData(df,0,0); // 바깥과 맞닿은 끝은 메우지 않습니다
 const up=(c,q)=>{const[o,x]=canvas(W,H);x.filter=`blur(${(.45/z).toFixed(2)}px)`;x.drawImage(c,0,0,W,H);x.filter='none';if(q)x.drawImage(q,0,0,W,H);return o};return{cells,gone:up(b),part:up(a),inner:up(f),seam:S,pts,z}}
return{find}})();
