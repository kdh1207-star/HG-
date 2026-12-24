/* 장면 무대. 조각 그림들을 마우스에 맞춰 움직여 그립니다. 게임과 편집기가 같이 씁니다.
   조각 하나: {id,name,imgs:[그림,…],x,y 축의 자리(1280x548), px,py 그림 안에서 축의 위치 0~1, w 너비, r 기울기(도), a 진하기,
   mx,my 마우스를 따라가는 거리, rot 도는 정도(도), lag 늦게 따라오기 0~1.5, br 숨쉬기,
   drive 모양이 무엇에 따라 바뀌나, gx,gy 늘어남, fa 나타나기, mix 부드럽게 섞기, up 붙은 조각, clip 가릴 조각, out 가리는 방식} */
const Stage=(()=>{
const packs={},cache=new Map(),W=1280,H=548,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),RAD=Math.PI/180;
const img=src=>{let i=cache.get(src);if(!i){i=new Image();i.src=src;cache.set(src,i)}return i},ok=i=>i.complete&&i.naturalWidth;
const put=(k,c)=>{if(c)cache.set(k,Object.assign(c,{complete:true,naturalWidth:c.width,naturalHeight:c.height}));else cache.delete(k)}; // 고치는 중인 그림
const blank=()=>({v:1,layers:[]}),fresh=o=>Object.assign({id:'c'+Math.random().toString(36).slice(2,9),name:'조각',imgs:[],x:640,y:274,px:.5,py:.5,w:300,r:0,a:1,mx:0,my:0,rot:0,lag:0,br:0,drive:'y',gx:0,gy:0,fa:0,mix:true,up:null,clip:null,out:false,hide:false,cut:null},o);
// 손을 따라가는 용수철. 셰이커와 장면이 똑같이 씁니다.
function follow(V,k){const c=2*Math.sqrt(k)*.82,h=1/120;for(let i=0;i<2;i++){V.vx+=((V.tx-V.x)*k-V.vx*c)*h;V.vy+=((V.ty-V.y)*k-V.vy*c)*h;V.x+=V.vx*h;V.y+=V.vy*h}
 V.x=cl(V.x,-.02,1.02);V.y=cl(V.y,-.03,1.04);V.lagv+=((V.x-V.lag)*80-V.lagv*7)/60;V.lagyv+=((V.y-V.lagy)*80-V.lagyv*7)/60;V.lag+=V.lagv/60;V.lagy+=V.lagyv/60}
// 모양을 바꾸는 값 0~1
const value=(l,s,t)=>cl(l.drive=='x'?s.x:l.drive=='y'?s.y:l.drive=='far'?Math.hypot((s.x-.5)*2,s.y):l.drive=='speed'?(s.sp??Math.hypot(s.vx,s.vy)/4):l.drive=='heat'?(s.trustV||0)/100:.5-.5*Math.cos(t*1.6));
const size=l=>{const i=img(l.imgs[0]);return ok(i)?[l.w,l.w*i.naturalHeight/i.naturalWidth]:[l.w,l.w]};
// 조각마다 처음 자리에서 얼마나 옮겨졌는지. 붙은 조각은 따라갑니다.
function moves(pack,s,t){const by=new Map(pack.layers.map(l=>[l.id,l])),out=new Map();
 const get=(l,n)=>{if(out.has(l.id))return out.get(l.id);const q=l.lag,X=(s.x+(s.lag-s.x)*q-.5)*2,Y=s.y+(s.lagy-s.y)*q,v=value(l,s,t),b=l.br?Math.sin(t*1.7)*l.br:0;
  let m=new DOMMatrix().translate(l.x+X*l.mx,l.y-Y*l.my-b).rotate(X*l.rot).scale(Math.max(.02,1+l.gx*v),Math.max(.02,1+l.gy*v)).translate(-l.x,-l.y);const u=l.up&&by.get(l.up);if(u&&n<20)m=get(u,n+1).multiply(m);out.set(l.id,m);return m};
 pack.layers.forEach(l=>get(l,0));return out}
const buf=[0,1].map(()=>document.createElement('canvas'));
function one(g,l,m,s,t,a=1){const[w,h]=size(l),n=l.imgs.length,v=value(l,s,t);g.save();g.transform(m.a,m.b,m.c,m.d,m.e,m.f);g.translate(l.x,l.y);g.rotate(l.r*RAD);
 const A=a*cl(l.a+l.fa*v),put=(i,q)=>{const im=img(l.imgs[i]);if(q>.003&&ok(im)){g.globalAlpha=q;g.drawImage(im,-l.px*w,-l.py*h,w,h)}};
 if(n<2)put(0,A);else{const f=v*(n-1),i=Math.min(n-2,Math.floor(f)),d=f-i;if(l.mix){put(i,d<.5?A:A*(1-d)*2);put(i+1,d<.5?A*d*2:A)}else put(Math.round(f),A)}g.restore()}
function draw(g,pack,s,t){const M=moves(pack,s,t),B=g.getTransform();g.save();g.imageSmoothingQuality='high';
 for(const l of pack.layers){if(l.hide||!l.imgs.length)continue;const m=M.get(l.id),c=l.clip&&l.clip!=l.id&&pack.layers.find(q=>q.id==l.clip);if(!c){one(g,l,m,s,t);continue}
  const b=buf[0],x=b.getContext('2d');if(b.width!=g.canvas.width||b.height!=g.canvas.height){b.width=g.canvas.width;b.height=g.canvas.height}x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.clearRect(0,0,b.width,b.height);x.setTransform(B);one(x,l,m,s,t);x.globalCompositeOperation=l.out?'destination-out':'destination-in';
  // 가릴 조각이 두 장으로 섞이는 중이어도 한 번에 지우도록 따로 그려 둡니다.
  const d=buf[1],y=d.getContext('2d');if(d.width!=b.width||d.height!=b.height){d.width=b.width;d.height=b.height}y.setTransform(1,0,0,1,0,0);y.clearRect(0,0,d.width,d.height);y.setTransform(B);one(y,c,M.get(c.id),s,t);x.setTransform(1,0,0,1,0,0);x.drawImage(d,0,0);x.globalCompositeOperation='source-over';
  g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(b,0,0);g.restore()}
 g.restore();return M}
/* 저장. 이 브라우저 안(IndexedDB)에 두고, 출시할 때는 art 폴더의 파일로 뺍니다. */
let mem={},dbp;const db=()=>dbp||(dbp=new Promise(r=>{try{const q=indexedDB.open('makcha-art',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>r(q.result);q.onerror=q.onblocked=()=>r(null)}catch{r(null)}}));
const ask=async(mode,f)=>{const d=await db();if(!d)return null;return new Promise(r=>{try{const q=f(d.transaction('s',mode).objectStore('s'));q.onsuccess=()=>r(q.result??true);q.onerror=()=>r(null)}catch{r(null)}})};
async function save(id,pack){mem[id]=pack;packs[id]=pack;return!!await ask('readwrite',s=>s.put(JSON.stringify(pack),id))}
async function drop(id){delete mem[id];delete packs[id];await ask('readwrite',s=>s.delete(id))}
const clean=p=>{const o=blank();o.layers=(p&&Array.isArray(p.layers)?p.layers:[]).filter(l=>l&&Array.isArray(l.imgs)).map(l=>{const q=fresh({});for(const k in q)if(typeof l[k]==typeof q[k]||(k=='up'||k=='clip')&&(l[k]==null||typeof l[k]=='string'))q[k]=l[k];if(Array.isArray(l.cut)&&l.cut.length==6&&l.cut.every(Number.isFinite))q.cut=[...l.cut];q.imgs=l.imgs.filter(u=>typeof u=='string'&&u.startsWith('data:image/'));return q}).filter(l=>l.imgs.length);return o};
let waiting={};function arrive(id,p){packs[id]=clean(p);waiting[id]&&waiting[id]()} // art/이름.js 가 부릅니다.
const file=id=>new Promise(r=>{const s=document.createElement('script'),end=()=>{delete waiting[id];s.remove();r()};waiting[id]=end;s.onerror=s.onload=end;s.src=(/\/src\//.test(location.pathname)?'../art/':'art/')+id+'.js';document.head.append(s)});
async function load(id){if(packs[id])return packs[id];const t=mem[id]||await ask('readonly',s=>s.get(id));if(typeof t=='string')try{packs[id]=clean(JSON.parse(t))}catch{}if(!packs[id])await file(id);const p=packs[id];if(p)await Promise.all(p.layers.flatMap(l=>l.imgs).map(u=>img(u).decode().catch(()=>{})));return p||null}
const pack2text=(id,p)=>`Stage.arrive(${JSON.stringify(id)},${JSON.stringify(p)});\n`,text2pack=t=>{const a=t.indexOf('{'),b=t.lastIndexOf('}');return clean(JSON.parse(t.slice(a,b+1)))};
return{W,H,packs,img,ok,put,blank,fresh,follow,value,size,moves,one,draw,save,drop,load,arrive,pack2text,text2pack,cl}})();
