/* 장면 무대. 조각 그림들을 마우스에 맞춰 움직여 그립니다. 게임과 편집기가 같이 씁니다.
   조각 하나: {id,name,imgs:[그림,…],x,y 축의 자리(1280x548), px,py 그림 안에서 축의 위치 0~1, w 너비, r 기울기(도), a 진하기,
   mx,my 마우스를 따라가는 거리, rot 도는 정도(도), lag 늦게 따라오기 0~1.5, br 숨쉬기,
   drive 모양이 무엇에 따라 바뀌나, gx,gy 늘어남, fa 나타나기, mix 부드럽게 섞기, up 붙은 조각, clip 가릴 조각, out 가리는 방식,
   soft 출렁일 곳(48x48 칸의 세기), wob 출렁이는 세기, hz 탱탱함(1초에 흔들리는 횟수), dur 오래 흔들리기} */
const Stage=(()=>{
const packs={},cache=new Map(),W=1280,H=548,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),RAD=Math.PI/180;
const img=src=>{let i=cache.get(src);if(!i){i=new Image();i.src=src;cache.set(src,i)}return i},ok=i=>i.complete&&i.naturalWidth;
const put=(k,c)=>{if(c)cache.set(k,Object.assign(c,{complete:true,naturalWidth:c.width,naturalHeight:c.height}));else cache.delete(k)}; // 고치는 중인 그림
const blank=()=>({v:1,layers:[]}),fresh=o=>Object.assign({id:'c'+Math.random().toString(36).slice(2,9),name:'조각',imgs:[],x:640,y:274,px:.5,py:.5,w:300,r:0,a:1,mx:0,my:0,rot:0,lag:0,br:0,drive:'y',gx:0,gy:0,fa:0,mix:true,up:null,clip:null,out:false,hide:false,cut:null,soft:null,wob:1,hz:2.4,dur:.5},o);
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
/* 출렁임. 칠한 곳의 무게 중심에 용수철을 달고, 어긋난 만큼 그림을 WebGL로 부드럽게 밉니다. */
const N=48,maps=new Map(),unsoft=t=>{let m=maps.get(t);if(!m){const b=atob(t),a=new Uint8Array(N*N);let W=0,U=0,V=0;for(let i=0;i<a.length;i++){const w=a[i]=b.charCodeAt(i)||0;W+=w;U+=w*(i%N+.5);V+=w*((i/N|0)+.5)}maps.set(t,m={a,sum:W,u:W?U/W/N:.5,v:W?V/W/N:.5});if(maps.size>200)maps.delete(maps.keys().next().value)}return m},tosoft=a=>{let s='',n=0;for(const v of a){s+=String.fromCharCode(v);n+=v}return n?btoa(s):null};
const crop=(t,[u0,v0,u1,v1])=>{if(!t)return null;const{a}=unsoft(t),o=new Uint8Array(N*N),at=(x,y)=>x<0||y<0||x>=N||y>=N?0:a[y*N+x];for(let y=0;y<N;y++)for(let x=0;x<N;x++){const X=(u0+(x+.5)/N*(u1-u0))*N-.5,Y=(v0+(y+.5)/N*(v1-v0))*N-.5,i=Math.floor(X),j=Math.floor(Y),f=X-i,h=Y-j;o[y*N+x]=(at(i,j)*(1-f)+at(i+1,j)*f)*(1-h)+(at(i,j+1)*(1-f)+at(i+1,j+1)*f)*h}return tosoft(o)};
const springs=new WeakMap();function sway(pack,M,t){let S=springs.get(pack);if(!S)springs.set(pack,S={t,m:new Map()});const dt=t-S.t;S.t=t;const jump=dt<0||dt>.4;
 for(const l of pack.layers){if(!l.soft||!l.wob){S.m.delete(l.id);continue}const c=unsoft(l.soft),[w,h]=size(l),a=l.r*RAD,x=(c.u-l.px)*w,y=(c.v-l.py)*h,p=M.get(l.id).transformPoint(new DOMPoint(l.x+x*Math.cos(a)-y*Math.sin(a),l.y+x*Math.sin(a)+y*Math.cos(a)));let q=S.m.get(l.id);if(!q||jump||t==0){S.m.set(l.id,{x:p.x,y:p.y,a:0,b:0,X:p.x,Y:p.y});continue}
  const k=(l.hz*6.283)**2,d=2*l.hz*6.283*(.5-.465*l.dur),n=Math.max(1,Math.ceil(Math.min(dt,.1)*240)),e=Math.min(dt,.1)/n,x0=q.X,y0=q.Y;for(let i=1;i<=n;i++){const X=x0+(p.x-x0)*i/n,Y=y0+(p.y-y0)*i/n;q.a+=((X-q.x)*k-q.a*d)*e;q.b+=((Y-q.y)*k-q.b*d)*e;q.x+=q.a*e;q.y+=q.b*e;const f=Math.hypot(q.x-X,q.y-Y),m=260;if(f>m){q.x=X+(q.x-X)*m/f;q.y=Y+(q.y-Y)*m/f}}q.X=p.x;q.Y=p.y}
 return S.m}
let G3,tex=new WeakMap(),wtex=new Map();function gl(){if(G3!==undefined)return G3;const c=document.createElement('canvas'),g=c.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:false});if(!g)return G3=null;
 const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);return o},P=g.createProgram();g.attachShader(P,sh(g.VERTEX_SHADER,'attribute vec2 p;varying vec2 u;void main(){u=p*1.64-.32;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1);}'));
 g.attachShader(P,sh(g.FRAGMENT_SHADER,'precision highp float;varying vec2 u;uniform sampler2D i,w;uniform vec2 d;void main(){vec2 q=u;for(int n=0;n<6;n++){float a=texture2D(w,q).r;q=u-d*a;}vec2 e=step(vec2(0),q)*step(q,vec2(1));gl_FragColor=texture2D(i,q)*e.x*e.y;}'));g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS))return G3=null;g.useProgram(P);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(P,0,'p');const L=g.getAttribLocation(P,'p');g.enableVertexAttribArray(L);g.vertexAttribPointer(L,2,g.FLOAT,false,0,0);
 g.uniform1i(g.getUniformLocation(P,'i'),0);g.uniform1i(g.getUniformLocation(P,'w'),1);c.addEventListener('webglcontextlost',()=>{G3=undefined;tex=new WeakMap();wtex.clear()});return G3={g,c,d:g.getUniformLocation(P,'d')}}
const texture=(g,src,f)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);for(const[a,b]of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,a,b);f(src);return t};
function bend(im,l,du,dv,W){const o=gl();if(!o)return null;const{g,c}=o,w=Math.max(2,Math.min(im.naturalWidth,1240,Math.ceil(W)))*1.64|0,h=Math.max(2,Math.round(w*im.naturalHeight/im.naturalWidth));if(c.width<w||c.height<h){c.width=Math.max(c.width,w);c.height=Math.max(c.height,h)}
 g.activeTexture(g.TEXTURE1);let m=wtex.get(l.soft);if(!m){m=texture(g,unsoft(l.soft).a,a=>{g.pixelStorei(g.UNPACK_ALIGNMENT,1);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.texImage2D(g.TEXTURE_2D,0,g.LUMINANCE,N,N,0,g.LUMINANCE,g.UNSIGNED_BYTE,a)});wtex.set(l.soft,m);if(wtex.size>40){const k=wtex.keys().next().value;g.deleteTexture(wtex.get(k));wtex.delete(k)}g.bindTexture(g.TEXTURE_2D,m)}else g.bindTexture(g.TEXTURE_2D,m);
 g.activeTexture(g.TEXTURE0);let i=tex.get(im);if(!i){i=texture(g,im,a=>{g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,a)});tex.set(im,i)}g.bindTexture(g.TEXTURE_2D,i);
 g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.uniform2f(o.d,du,dv);g.drawArrays(g.TRIANGLE_STRIP,0,4);return[c,0,c.height-h,w,h]}
const buf=[0,1].map(()=>document.createElement('canvas'));
function one(g,l,m,s,t,a=1,q0){const[w,h]=size(l),n=l.imgs.length,v=value(l,s,t);g.save();g.transform(m.a,m.b,m.c,m.d,m.e,m.f);g.translate(l.x,l.y);g.rotate(l.r*RAD);
 let du=0,dv=0;if(q0){const x=(q0.x-q0.X)*l.wob,y=(q0.y-q0.Y)*l.wob,f=Math.hypot(x,y),R=Math.min(w,h)*.3,z=f>.01?R*Math.tanh(f/R)/f:0,i=new DOMMatrix([m.a,m.b,m.c,m.d,0,0]).rotate(l.r).inverse(),d=i.transformPoint(new DOMPoint(x*z,y*z));du=d.x/w;dv=d.y/h}
 const A=a*cl(l.a+l.fa*v),put=(i,q)=>{const im=img(l.imgs[i]);if(q>.003&&ok(im)){g.globalAlpha=q;const b=Math.abs(du)+Math.abs(dv)>.0004&&!l.imgs[i].startsWith('live:')&&bend(im,l,du,dv,w*Math.hypot(g.getTransform().a,g.getTransform().b)*1.15);b?g.drawImage(...b,(-l.px-.32)*w,(-l.py-.32)*h,w*1.64,h*1.64):g.drawImage(im,-l.px*w,-l.py*h,w,h)}};
 if(n<2)put(0,A);else{const f=v*(n-1),i=Math.min(n-2,Math.floor(f)),d=f-i;if(l.mix){put(i,d<.5?A:A*(1-d)*2);put(i+1,d<.5?A*d*2:A)}else put(Math.round(f),A)}g.restore()}
function draw(g,pack,s,t){const M=moves(pack,s,t),B=g.getTransform(),Q=sway(pack,M,t);g.save();g.imageSmoothingQuality='high';
 for(const l of pack.layers){if(l.hide||!l.imgs.length)continue;const m=M.get(l.id),c=l.clip&&l.clip!=l.id&&pack.layers.find(q=>q.id==l.clip);if(!c){one(g,l,m,s,t,1,Q.get(l.id));continue}
  const b=buf[0],x=b.getContext('2d');if(b.width!=g.canvas.width||b.height!=g.canvas.height){b.width=g.canvas.width;b.height=g.canvas.height}x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.clearRect(0,0,b.width,b.height);x.setTransform(B);one(x,l,m,s,t,1,Q.get(l.id));x.globalCompositeOperation=l.out?'destination-out':'destination-in';
  // 가릴 조각이 두 장으로 섞이는 중이어도 한 번에 지우도록 따로 그려 둡니다.
  const d=buf[1],y=d.getContext('2d');if(d.width!=b.width||d.height!=b.height){d.width=b.width;d.height=b.height}y.setTransform(1,0,0,1,0,0);y.clearRect(0,0,d.width,d.height);y.setTransform(B);one(y,c,M.get(c.id),s,t,1,Q.get(c.id));x.setTransform(1,0,0,1,0,0);x.drawImage(d,0,0);x.globalCompositeOperation='source-over';
  g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(b,0,0);g.restore()}
 g.restore();return M}
/* 저장. 이 브라우저 안(IndexedDB)에 두고, 출시할 때는 art 폴더의 파일로 뺍니다. */
let mem={},dbp;const db=()=>dbp||(dbp=new Promise(r=>{try{const q=indexedDB.open('makcha-art',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>r(q.result);q.onerror=q.onblocked=()=>r(null)}catch{r(null)}}));
const ask=async(mode,f)=>{const d=await db();if(!d)return null;return new Promise(r=>{try{const q=f(d.transaction('s',mode).objectStore('s'));q.onsuccess=()=>r(q.result??true);q.onerror=()=>r(null)}catch{r(null)}})};
async function save(id,pack){mem[id]=pack;packs[id]=pack;return!!await ask('readwrite',s=>s.put(JSON.stringify(pack),id))}
async function drop(id){delete mem[id];delete packs[id];await ask('readwrite',s=>s.delete(id))}
const clean=p=>{const o=blank();o.layers=(p&&Array.isArray(p.layers)?p.layers:[]).filter(l=>l&&Array.isArray(l.imgs)).map(l=>{const q=fresh({});for(const k in q)if(typeof l[k]==typeof q[k]||(k=='up'||k=='clip'||k=='soft')&&(l[k]==null||typeof l[k]=='string'))q[k]=l[k];if(Array.isArray(l.cut)&&l.cut.length==6&&l.cut.every(Number.isFinite))q.cut=[...l.cut];q.imgs=l.imgs.filter(u=>typeof u=='string'&&u.startsWith('data:image/'));return q}).filter(l=>l.imgs.length);return o};
let waiting={};function arrive(id,p){packs[id]=clean(p);waiting[id]&&waiting[id]()} // art/이름.js 가 부릅니다.
const file=id=>new Promise(r=>{const s=document.createElement('script'),end=()=>{delete waiting[id];s.remove();r()};waiting[id]=end;s.onerror=s.onload=end;s.src=(/\/src\//.test(location.pathname)?'../art/':'art/')+id+'.js';document.head.append(s)});
async function load(id){if(packs[id])return packs[id];const t=mem[id]||await ask('readonly',s=>s.get(id));if(typeof t=='string')try{packs[id]=clean(JSON.parse(t))}catch{}if(!packs[id])await file(id);const p=packs[id];if(p)await Promise.all(p.layers.flatMap(l=>l.imgs).map(u=>img(u).decode().catch(()=>{})));return p||null}
const pack2text=(id,p)=>`Stage.arrive(${JSON.stringify(id)},${JSON.stringify(p)});\n`,text2pack=t=>{const a=t.indexOf('{'),b=t.lastIndexOf('}');return clean(JSON.parse(t.slice(a,b+1)))};
return{W,H,packs,img,ok,put,blank,fresh,follow,value,size,moves,one,draw,N,unsoft,tosoft,crop,save,drop,load,arrive,pack2text,text2pack,cl}})();
