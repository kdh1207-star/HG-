/* 형태 잡기. 문지른 곳에서 안과 밖이 동시에 번져 나가다가 색이 크게 바뀌는 윤곽선에서 만나게 합니다.
   모두 이 컴퓨터에서 계산합니다. 그림은 {w,h,d} (d: RGBA), 표시는 1 안쪽, 2 바깥쪽, 0 모름 */
var Cutter=(()=>{
// 값이 작은 것부터 꺼내는 통. 값은 정수
function pail(max){const b=Array.from({length:max+1},()=>[]);let c=0,n=0;return{put(v,i){b[v%(max+1)].push(i);n++},take(){while(n&&!b[c%(max+1)].length)c++;if(!n)return-1;n--;return b[c%(max+1)].pop()},get at(){return c}}}
function centers(im,list,k=6){if(!list.length)return[];const p=[],st=Math.max(1,list.length/500);for(let n=0;n<list.length;n+=st){const i=list[n|0]*4;p.push([im.d[i],im.d[i+1],im.d[i+2]])}const c=[p[0]];
 while(c.length<Math.min(k,p.length)){let b=-1,m=0;for(let i=0;i<p.length;i++){let d=1e9;for(const q of c)d=Math.min(d,(p[i][0]-q[0])**2+(p[i][1]-q[1])**2+(p[i][2]-q[2])**2);if(d>m){m=d;b=i}}if(m<90)break;c.push(p[b])}
 for(let r=0;r<5;r++){const s=c.map(()=>[0,0,0,0]);for(const x of p){let b=0,m=1e9;c.forEach((q,i)=>{const d=(x[0]-q[0])**2+(x[1]-q[1])**2+(x[2]-q[2])**2;if(d<m){m=d;b=i}});const t=s[b];t[0]+=x[0];t[1]+=x[1];t[2]+=x[2];t[3]++}s.forEach((t,i)=>{if(t[3])c[i]=[t[0]/t[3],t[1]/t[3],t[2]/t[3]]})}return c}
const far=(c,d,i)=>{let m=1e9;for(const q of c){const v=(d[i]-q[0])**2+(d[i+1]-q[1])**2+(d[i+2]-q[2])**2;if(v<m)m=v}return Math.sqrt(m)};
// 안과 밖에서 같이 번져 나가기. only가 있으면 그 안에서만
// 지나온 길에서 가장 높았던 윤곽선으로 순서를 정하므로, 뚜렷한 선은 끝까지 넘지 않습니다.
function grow(im,seed,like){const{w,h,d}=im,N=w*h,out=new Uint8Array(N),D=new Int32Array(N).fill(2147483647),MAX=8600,q=pail(MAX);for(let i=0;i<N;i++)if(seed[i]){D[i]=0;out[i]=seed[i];q.put(0,i)}
 for(let i;(i=q.take())>=0;){const c=q.at;if(D[i]!=c)continue;const o=out[i],x=i%w,a=i*4;for(let n=0;n<4;n++){const j=n==0?x?i-1:-1:n==1?x<w-1?i+1:-1:n==2?i-w:i+w;if(j<0||j>=N||D[j]<=c)continue;const b=j*4,e=Math.abs(d[a]-d[b])+Math.abs(d[a+1]-d[b+1])+Math.abs(d[a+2]-d[b+2]);let v=e*.55;if(like){const p=like[j]/255;v+=(o==1?1-p:p)*30}const t=Math.min(c+8500,Math.max(c,v*16|0)+1+(v*.35|0));if(t<D[j]){D[j]=t;out[j]=o;q.put(t,j)}}}return out}
// 작은 그림에서 전체 형태를 잡습니다.
function shape(im,marks){const{w,h,d}=im,N=w*h,s=new Uint8Array(marks),F=[],B=[],edge=[];let outer=false;for(let i=0;i<N;i++){if(marks[i]==1)F.push(i);else if(marks[i]==2){B.push(i);outer=true}else if(d[i*4+3]<40)s[i]=2}
 if(!F.length)return null;const f=centers(im,F);if(!outer)for(let x=0;x<N;x++){const X=x%w,Y=x/w|0;if((X<2||Y<2||X>=w-2||Y>=h-2)&&!marks[x]&&far(f,d,x*4)>55){s[x]=2;if(d[x*4+3]>200)edge.push(x)}}
 const b=centers(im,outer?B:edge),like=new Uint8Array(N).fill(128);if(b.length)for(let i=0;i<N;i++){const p=far(f,d,i*4)+6,q=far(b,d,i*4)+6;like[i]=255*q/(p+q)}return grow(im,s,like)}
// 대충 둘러싼 선(점 목록)으로 표시를 만듭니다. 선 밖은 바깥, 선에서 깊이 들어간 한가운데는 안쪽.
function around(im,pts){const{w,h,d}=im,N=w*h,o=new Uint8Array(N).fill(2),D=new Int32Array(N),q=[];for(let y=0;y<h;y++){const xs=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]>y+.5)!=(b[1]>y+.5))xs.push(a[0]+(y+.5-a[1])/(b[1]-a[1])*(b[0]-a[0]))}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)for(let x=Math.max(0,Math.ceil(xs[i]));x<=Math.min(w-1,xs[i+1]);x++)o[y*w+x]=0}
 for(let i=0;i<N;i++)if(!o[i]&&d[i*4+3]<40)o[i]=2;for(let i=0;i<N;i++)if(o[i]==2){D[i]=1;q.push(i)}let m=0;for(let n=0;n<q.length;n++){const i=q[n],x=i%w;for(const j of[x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<N&&!D[j]){D[j]=D[i]+1;m=Math.max(m,D[j]);q.push(j)}}
 // 둘레 색과 뚜렷이 다른 곳도 안쪽으로 봅니다.
 const ring=[];for(let i=0;i<N;i++)if(o[i]==0&&D[i]<=4&&d[i*4+3]>200)ring.push(i);const c=centers(im,ring,8);for(let i=0;i<N;i++)if(!o[i]&&(D[i]>m*.72||c.length&&D[i]>m*.3&&far(c,d,i*4)>70))o[i]=1;return o}
// 큰 그림에서 경계 둘레만 다시 계산해 윤곽선에 맞춥니다. 돌려주는 값은 0~255
function sharpen(im,small,sw,sh){const{w,h}=im,N=w*h,k=w/sw,r=Math.max(2,Math.round(k*2.2)),big=new Uint8Array(N);for(let y=0;y<h;y++){const Y=Math.min(sh-1,y/h*sh|0)*sw;for(let x=0;x<w;x++)big[y*w+x]=small[Y+Math.min(sw-1,x/w*sw|0)]==1?1:0}
 // 경계에서 r보다 먼 곳은 확정
 const sum=box(big,w,h,r),n=(2*r+1)**2,seed=new Uint8Array(N);for(let i=0;i<N;i++)seed[i]=im.d[i*4+3]<8?2:sum[i]>=n-.5?1:sum[i]<=.5?2:0;const g=grow(im,seed,null),o=new Float32Array(N);for(let i=0;i<N;i++)o[i]=g[i]==1?1:0;
 // 톱니를 펴고 가장자리를 부드럽게
 const a=box(o,w,h,1),b=box(a,w,h,1),out=new Uint8ClampedArray(N);for(let i=0;i<N;i++)out[i]=255*Math.max(0,Math.min(1,(b[i]/81-.5)*2.2+.5));return out}
function box(a,w,h,r){const t=new Float32Array(w*h),o=new Float32Array(w*h),C=(v,m)=>v<0?0:v>m?m:v;for(let y=0;y<h;y++){let s=0;for(let x=-r;x<=r;x++)s+=a[y*w+C(x,w-1)];for(let x=0;x<w;x++){t[y*w+x]=s;s+=a[y*w+C(x+r+1,w-1)]-a[y*w+C(x-r,w-1)]}}
 for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=t[C(y,h-1)*w+x];for(let y=0;y<h;y++){o[y*w+x]=s;s+=t[C(y+r+1,h-1)*w+x]-t[C(y-r,h-1)*w+x]}}return o}
// 윤곽선 지도: 선이 뚜렷할수록 값이 작습니다. 어두운 선의 한가운데도 좋아합니다.
function lines(im){const{w,h,d}=im,N=w*h,L=new Float32Array(N),o=new Uint8Array(N).fill(60);for(let i=0;i<N;i++)L[i]=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)*d[i*4+3]/255;
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){const i=y*w+x,a=i*4;let g=0;for(let c=0;c<4;c++){const X=d[a+4+c]-d[a-4+c],Y=d[a+w*4+c]-d[a-w*4+c];g=Math.max(g,Math.hypot(X,Y))}const v=Math.max(L[i-2]+L[i+2],L[i-2*w]+L[i+2*w],L[i-2*w-2]+L[i+2*w+2],L[i-2*w+2]+L[i+2*w-2])/2-L[i];o[i]=Math.max(1,60-Math.min(59,Math.max(g*.42,v*1.3)))}return o}
// 한 점에서 둘레 모든 점까지 윤곽선을 따라가는 길. near(x,y): 손이 지나간 자리에서 멀수록 붙는 값
function roads(map,w,h,sx,sy,R=280,near){const x0=Math.max(0,sx-R),y0=Math.max(0,sy-R),W=Math.min(w,sx+R+1)-x0,H=Math.min(h,sy+R+1)-y0,N=W*H,D=new Int32Array(N).fill(2147483647),P=new Int32Array(N).fill(-1),q=pail(260),s=(sy-y0)*W+sx-x0;D[s]=0;const F=near&&new Uint8Array(N);if(near)for(let i=0;i<N;i++)F[i]=near(i%W+x0,(i/W|0)+y0);q.put(0,s);
 for(let i;(i=q.take())>=0;){const c=q.at;if(D[i]!=c)continue;const x=i%W,y=i/W|0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){if(!a&&!b)continue;const X=x+a,Y=y+b;if(X<0||Y<0||X>=W||Y>=H)continue;const j=Y*W+X,v=c+(16+map[(Y+y0)*w+X+x0]*.8+(F?F[j]:0))*(a&&b?1.41:1)|0;if(v<D[j]){D[j]=v;P[j]=i;q.put(v,j)}}}
 return(tx,ty)=>{const x=Math.max(0,Math.min(W-1,tx-x0)),y=Math.max(0,Math.min(H-1,ty-y0)),o=[];for(let i=y*W+x,n=0;i>=0&&n<9999;i=P[i],n++)o.push([i%W+x0,(i/W|0)+y0]);return o.reverse()}}
return{shape,around,sharpen,lines,roads}})();
if(typeof module!='undefined')module.exports=Cutter;
