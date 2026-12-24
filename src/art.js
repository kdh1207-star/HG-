// 화면 그리기. 손님은 GUESTS[].art에 이미지를 넣으면 그 이미지로 바뀝니다.
const Art=(()=>{
const C={ink:'#0b1a17',wall:'#1b4a3f',wall2:'#16403637',mid:'#2d6656',cream:'#eadfbe',red:'#cf4129',dark:'#102a24'};
const cv=document.getElementById('scene'),g=cv.getContext('2d');const W=1280,H=720;let k=1,ox=0,oy=0,VL=0,VR=1280; // VL, VR: 실제로 보이는 왼쪽과 오른쪽 끝
const SRC={city:'../assets/bar/city.webp',hall:'../assets/bar/hall.webp',bar:'../assets/bar/bar.webp',bottles:'../assets/bar/bottles.webp',shaker:'../assets/bar/shaker.webp',glass:'../assets/bar/glass.webp'};
let calm=false;const still=v=>{calm=v;Air.still(v)};
function size(){const w=innerWidth,h=innerHeight,d=Math.min(2,devicePixelRatio||1),tall=w/h<1.15,B=document.body.classList;cv.width=w*d;cv.height=h*d;
 k=tall?Math.max(w/W,h*.55/560):Math.min(w/W,h/H);ox=(w-W*k)/2;oy=tall?0:(h-H*k)/2;VL=Math.max(0,-ox/k);VR=Math.min(W,(w-ox)/k);size.d=d;
 B.toggle('tall',tall);B.toggle('small',!tall&&k<.65);for(const[n,v]of[['--k',k],['--ox',ox+'px'],['--oy',oy+'px']])document.documentElement.style.setProperty(n,v)}
addEventListener('resize',size);size();
const el=(x,y,a,b,r=0)=>{g.beginPath();g.ellipse(x,y,a,b,r,0,7);g.fill()},
 poly=(...p)=>{g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()},
 path=(d,s)=>{const p=new Path2D(d);s?g.stroke(p):g.fill(p)},R=(x,y,w,h)=>g.fillRect(x,y,w,h);
const imgs={};function img(src){if(!imgs[src]){imgs[src]=new Image();imgs[src].src=src}return imgs[src]}

// 옷과 몸
const BODY={
 dokyung(){g.fillStyle='#14342f';path('M-150 330C-150 170-120 128-40 108L40 108C120 128 150 170 150 330Z');g.fillStyle=C.cream;poly(-24,106,24,106,0,170);g.fillStyle=C.red;poly(-8,120,8,120,12,215,0,232,-12,215);g.fillStyle='#c9a65a';[180,225,270].forEach(y=>{el(-46,y,5,5);el(46,y,5,5)});R(-138,190,46,5)},
 miran(){g.fillStyle='#8f3a2c';path('M-126 330C-126 180-104 140-36 118L36 118C104 140 126 180 126 330Z');path('M-30 60L30 60L34 126L-34 126Z');g.strokeStyle='#6f2a20';g.lineWidth=3;[74,88,102].forEach(y=>path(`M-31 ${y}Q0 ${y+7} 31 ${y}`,1))},
 seonju(){g.fillStyle='#c8b98e';path('M-160 330C-160 180-128 138-44 112L44 112C128 138 160 180 160 330Z');g.fillStyle='#24584b';path('M-78 330L-66 176L66 176L78 330Z');path('M-66 180L-46 112L-34 112L-50 180Z');path('M66 180L46 112L34 112L50 180Z');g.fillStyle='#c8b98e';R(-30,232,60,4)},
 jaeha(){g.fillStyle='#d6cba8';path('M-120 330C-120 178-100 140-34 116L34 116C100 140 120 178 120 330Z');g.fillStyle='#3a4a44';path('M-120 330C-120 178-100 140-34 116L-18 330Z');path('M120 330C120 178 100 140 34 116L18 330Z');g.strokeStyle='#c9a65a';g.lineWidth=4;path('M-66 190L-66 214M-73 170L-73 184Q-66 196-59 184L-59 170',1)},
 ian(){g.fillStyle='#8a8468';path('M-140 330C-140 172-116 132-40 110L40 110C116 132 140 172 140 330Z');g.fillStyle='#6f6a53';poly(-40,96,-66,150,-6,214,-14,130);poly(40,96,66,150,6,214,14,130);g.fillStyle='#e6dcc0';poly(-14,112,14,112,0,190);g.fillStyle=C.ink;poly(-5,124,5,124,3,192,-3,192)},
 hanseo(){g.fillStyle='#27333a';path('M-126 330C-126 178-104 138-36 114L36 114C104 138 126 178 126 330Z');g.fillStyle=C.red;path('M-44 84Q0 122 44 84L50 116Q0 156-50 116Z');path('M18 122L48 118L58 226L30 230Z')}};
const SKIN={dokyung:'#cfa57a',miran:'#e6c39c',seonju:'#d9ae85',jaeha:'#e3c4a2',ian:'#d4ae88',hanseo:'#e2bc94'};
const BACK={miran(){g.fillStyle='#1c1512';path('M-72 40C-84-60-40-92 0-92C40-92 84-60 72 40L58 62L-58 62Z')},seonju(){g.fillStyle='#4a3a30';for(let i=0;i<11;i++){const a=Math.PI*(1.02+i*.096);el(Math.cos(a)*62,Math.sin(a)*62-6,25,25)}},jaeha(){g.fillStyle='#5b4632';path('M-62 10C-70-60-40-88 4-88C46-88 70-56 60 14L70 96L40 84L-40 60Z')},hanseo(){g.fillStyle='#231a17';path('M-64 20C-76-64-34-90 4-90C48-90 74-56 62 24Z')}};
const FRONT={
 dokyung(){g.fillStyle='#8b8b7c';R(-61,-22,11,42);R(50,-22,11,42);g.fillStyle='#14342f';path('M-74-40C-78-92-40-104 0-104C40-104 78-92 74-40Z');g.fillStyle=C.red;R(-72,-50,144,11);g.fillStyle=C.ink;path('M-70-40Q0-14 70-40Q52-20 0-18Q-52-20-70-40Z');g.fillStyle='#c9a65a';el(0,-70,9,9)},
 miran(){g.fillStyle='#1c1512';path('M-62-6C-66-66-34-80 0-80C34-80 66-66 62-6L52-26Q0-40-52-26Z')},
 seonju(){g.fillStyle='#4a3a30';[-40,-20,2,24,44].forEach((x,i)=>el(x,-52-(i%2)*6,20,17))},
 jaeha(){g.fillStyle='#5b4632';path('M-58 2C-64-62-30-82 6-82C42-82 62-58 56 4L48-30Q20-20-6-46Q-30-22-58 2Z')},
 ian(){g.fillStyle='#20211e';path('M-59 0C-70-70-34-86 4-86C44-86 68-66 59 0L52-34Q10-34-22-56Q-46-44-52-20Z')},
 hanseo(){g.fillStyle='#231a17';path('M-60 6C-66-60-34-82 2-82C42-82 66-60 58 8L50-22Q34-30 26-50Q-8-20-60 6Z')}};
function faceOf(id,m,lx,ly,blink,talk,t){g.fillStyle=SKIN[id];R(-24,40,48,74);g.fillStyle='#0b1a1730';R(-24,56,48,18);g.fillStyle=SKIN[id];path('M-56-30C-56-74 56-74 56-30C58 22 34 66 0 68C-34 66-58 22-56-30Z');el(-57,0,9,14);el(57,0,9,14);
 const ink='#1d1713';g.fillStyle=g.strokeStyle=ink;g.lineCap='round';const ex=lx*5,ey=ly*3;
 [-1,1].forEach(s=>{const x=s*24;if(id=='jaeha'||blink||m>.75){g.lineWidth=3.5;const u=m>.75?-6:4;path(`M${x-9} 2Q${x} ${2+u} ${x+9} 2`,1)}else{const h=m<-.5?4:6;el(x+ex,1+ey,4.6,h)}
  g.lineWidth=4;const tilt=m<0?m*7:0,up=m>0?-m*4:0;path(`M${x-s*10} ${-17-tilt+up}L${x+s*11} ${-19+up+(m<-.6?-1:0)}`,1)});
 g.lineWidth=2.5;g.globalAlpha=.55;path('M2 6Q7 20-1 23',1);g.globalAlpha=1;g.lineWidth=3.5;
 if(talk&&Math.sin(t*17)>0)el(0,43,9,5);else path(`M-13 ${42-m*3}Q0 ${42+m*9} 13 ${42-m*3}`,1);
 if(id=='miran'){g.lineWidth=3;g.strokeStyle='#c9a65a';g.beginPath();g.arc(-24,2,17,0,7);g.stroke();g.beginPath();g.arc(24,2,17,0,7);g.stroke();path('M-7 0Q0-5 7 0',1)}
 if(id=='dokyung'){g.fillStyle='#8b8b7c';path('M-20 36Q0 24 20 36Q10 38 0 34Q-10 38-20 36Z')}
 if(id=='seonju'){g.fillStyle=C.red;el(-60,19,5,5);el(60,19,5,5)}
 if(id=='ian'){g.lineWidth=2;g.globalAlpha=.4;path('M-34 16L-18 19M34 16L18 19',1);g.globalAlpha=1}}
/* 그림 한 장짜리 손님을 살아 있게 만듭니다. 좌표는 원본 그림 기준입니다.
   표정: calm 평소, good 옅은 미소, shy 설렘, bad 불편, angry 화남. 표정 그림(좋음, 싫음)이 따로 있으면 그것을 씁니다.
   eyes: 속눈썹 윗선, 아랫선, 아래 눈꺼풀. 속눈썹을 세로로 끌어내려 눈을 가늘게 뜨거나 감습니다. */
const RIG={rina:{w:896,h:1152,H:545,top:-152,cx:452,waist:800,neck:425,face:[195,10,560,560],skin:'#fae1d0',lidc:'#f3cdb9',hair:'#463230',ink:'#1d1618',
 eyes:[{top:[[322,288],[334,279],[350,277],[367,279],[383,284],[393,291],[399,302]],bot:[[322,290],[331,291],[341,292],[349,290],[361,291],[373,293],[386,298],[399,305]],low:[[322,290],[338,293],[346,303],[353,313],[363,317],[380,317],[392,312],[399,305]],shine:[375,294,3,2.3]},
  {top:[[441,287],[448,278],[460,267],[475,259],[492,253],[510,250],[530,250],[541,255],[552,254]],bot:[[441,289],[450,292],[459,283],[470,275],[482,268],[497,263],[513,262],[528,265],[533,271],[541,266],[552,258]],low:[[441,289],[450,293],[458,299],[470,301],[490,299],[510,296],[522,292],[531,283],[541,268],[552,258]],shine:[483,275,3.8,2.8]}],
 brows:[[[341,259],[358,256],[377,260]],[[430,252],[456,242],[490,236]]],mouth:[414,375,.3],cheek:[[373,331,17,13],[503,316,36,17]],sweat:[507,355]}};
// 표정마다 눈썹(안쪽 끝, 바깥쪽 끝의 높낮이)과 눈꺼풀이 내려온 정도
const FACE={calm:{lid:0},good:{lid:.1,in:-3,out:-3},shy:{lid:.4,in:-7,out:2},bad:{lid:.27,in:6,out:-1},angry:{lid:.1,in:9,out:-4}};
const mood5=s=>s.wary>58&&s.mood<.2?'angry':s.mood<-.3?'bad':s.mood>.3?(s.trust>66||s.scene?'shy':'good'):'calm';
const at=(L,x)=>{for(let i=1;i<L.length;i++)if(x<=L[i][0]){const[a,b]=L[i-1],[c,d]=L[i];return b+(d-b)*(x-a)/(c-a)}return L[L.length-1][1]};
const SK='250,225,208';const pup={};function puppet(id,st,lid,talk){const Q=RIG[id],A=GUESTS[id].art,own=(st=='good'||st=='shy')&&A.좋음||(st=='bad'||st=='angry')&&A.싫음,im=ready(own||A.기본);if(!im)return null;const u=pup[id]||(pup[id]={c:document.createElement('canvas'),key:''}),L=Math.round(lid*10)/10,key=[own||0,st,L,talk].join();if(u.key==key)return u.c;u.key=key;
 const c=u.c;c.width=Q.w*2;c.height=Q.h*2;const x=c.getContext('2d'),r=im.naturalWidth/Q.w;x.scale(2,2);x.imageSmoothingQuality='high';const line=(pts,w,col)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(...pts[0]);x.quadraticCurveTo(...pts[1],...pts[2]);x.stroke()},soft=(X,Y,a,b,col,al)=>{x.save();x.translate(X,Y);x.scale(1,b/a);const q=x.createRadialGradient(0,0,0,0,0,a);q.addColorStop(0,`rgba(${col},${al})`);q.addColorStop(.55,`rgba(${col},${al*.75})`);q.addColorStop(1,`rgba(${col},0)`);x.fillStyle=q;x.fillRect(-a,-a,a*2,a*2);x.restore()};
 x.drawImage(im,0,0,Q.w,Q.h);x.lineCap=x.lineJoin='round';
 if(!own){const F=FACE[st];
  // 볼: 설레면 붉은 빗금이 늘고, 불편하면 핏기가 가십니다.
  Q.cheek.forEach(([X,Y,a,b],i)=>{if(st=='bad'||st=='angry')soft(X,Y,a*1.25,b*1.25,SK,st=='angry'?.5:.72);if(st=='good')soft(X,Y,a,b,'240,110,110',.2);
   if(st=='shy'){soft(X,Y,a*1.2,b*1.25,'240,95,100',.32);const n=i?6:3;for(let k=0;k<n;k++){const h=X+(k-(n-1)/2)*(i?8.5:7);x.strokeStyle='rgba(196,62,76,.55)';x.lineWidth=1.5;x.beginPath();x.moveTo(h-3,Y+6);x.lineTo(h+3,Y-6);x.stroke()}}});
  if(st=='shy')soft(414,322,26,9,'240,110,110',.3);
  if(st=='angry'){soft(440,276,95,26,'52,34,66',.34)}else if(st=='bad')soft(440,272,90,20,'60,44,72',.22);
  if(st=='good'){const[X,Y]=Q.sweat;soft(X,Y,11,11,SK,1);soft(X,Y,9,9,SK,1)}
  // 눈썹: 앞머리 위로 비치는 선을 지우고 다시 긋습니다.
  if(F.in!=null)Q.brows.forEach((B,i)=>{const w=st=='angry'?2.7:1.9,[a,m,z]=B,q=i?[F.in,F.out]:[F.out,F.in];line(B,5.5,Q.hair);line([[a[0],a[1]+q[0]],[m[0],m[1]+(q[0]+q[1])/2-(st=='good'?2:0)],[z[0],z[1]+q[1]]],w,Q.ink)});
  if(st=='good'||st=='shy')Q.eyes.forEach(({shine:[X,Y,a,b]},i)=>{x.fillStyle='#fff';x.beginPath();x.ellipse(X,Y+(st=='shy'?10:1.5),a,b,-.3,0,7);x.fill();x.globalAlpha=.55;x.beginPath();x.ellipse(X+(i?15:11),Y+(i?14:11),a*.45,b*.45,0,0,7);x.fill();x.globalAlpha=1})}
 // 눈꺼풀
 if(L>0)Q.eyes.forEach(E=>{const x0=E.top[0][0],x1=E.top[E.top.length-1][0];for(let X=x0;X<x1;X+=.5){const t=at(E.top,X)-1,b=at(E.bot,X)+1,l=at(E.low,X),d=Math.max(0,l-b)*L*.96;if(d<.5)continue;const h=b-t,h2=h*(1-.42*L*Math.min(1,d/12));x.fillStyle=Q.lidc;x.fillRect(X,t,.9,d+(h-h2)+2);x.drawImage(im,X*r,t*r,.5*r,h*r,X,b+d-h2,.8,h2)}
  if(L>.12){const n=E.top.length;x.strokeStyle=`rgba(150,92,82,${Math.min(.75,L*1.1)})`;x.lineWidth=1.5;x.beginPath();for(let k=1;k<n-1;k++){const[a,b]=E.top[k];k==1?x.moveTo(a+2,b+3):x.lineTo(a,b+2.5)}x.stroke()}});
 // 입
 if(!own&&(st!='calm'||talk)){const[X,Y,ro]=Q.mouth;x.fillStyle=Q.skin;x.save();x.translate(X,Y);x.rotate(ro);x.beginPath();x.ellipse(0,0,8,4,0,0,7);x.fill();const P=(d,w,col='#5b2d2c')=>{x.strokeStyle=col;x.lineWidth=w;x.stroke(new Path2D(d))},open=(d,tongue)=>{const p=new Path2D(d);x.fillStyle='#5e2428';x.fill(p);x.save();x.clip(p);x.fillStyle='#c96f6c';x.beginPath();x.ellipse(0,tongue,6,4,0,0,7);x.fill();x.restore();x.strokeStyle='#4a2224';x.lineWidth=1.7;x.stroke(p)};
  if(talk==1)open(st=='good'||st=='shy'?'M-7-1Q0 1 8-3Q7 5 0 5Q-5 5-7-1Z':'M-5 0Q0-4 5 0Q5 4 0 4Q-5 4-5 0Z',5);
  else if(talk==2)open(st=='good'||st=='shy'?'M-8-2Q0 0 9-4Q8 8 0 8Q-6 7-8-2Z':'M-7 1Q0-6 7 0Q7 7 0 7Q-7 7-7 1Z',8);
  else if(st=='good')P('M-6 .2Q0 1.5 7-1.3',1.1,'#74423c'); // 거의 일자에 한쪽 끝만 살짝
  else if(st=='shy')P('M-7 .6Q-4-1.8-1.4-.1Q1.2 1.8 4 0Q6-1.2 7.6-.2',1.1,'#74423c');
  else if(st=='bad')P('M-7 1.8Q-1-2.2 7 1.2',1.15,'#6a3a36');
  else if(st=='angry'){P('M-8.5 2.8Q-4-1.4 1-1.4Q5.5-1.2 9 2',1.4,'#5b2d2c');P('M-3 6.6L3 6.2',.9,'rgba(170,105,95,.6)')}x.restore()}
 // 등불이 위에서 떨어지도록 아래로 갈수록 어둡게
 // (source-atop으로 덧칠해야 반투명한 가장자리에 밝은색이 새지 않습니다.)
 x.globalCompositeOperation='destination-in';x.drawImage(im,0,0,Q.w,Q.h);x.globalCompositeOperation='source-atop';const q=x.createLinearGradient(0,0,0,Q.waist);q.addColorStop(0,'rgba(70,30,0,.05)');q.addColorStop(.45,'rgba(26,8,4,.14)');q.addColorStop(1,'rgba(6,2,10,.46)');x.fillStyle=q;x.fillRect(0,0,Q.w,Q.h);x.globalCompositeOperation='source-over';return c}
// 지금 표정과 눈꺼풀을 정합니다. 표정이 바뀔 때는 눈을 한 번 깜빡이며 넘어갑니다.
const act={};function pose(id,s,t){const a=act[id]||(act[id]={st:'calm',lid:0,next:2,b:-9,t}),want=mood5(s),dt=Math.min(.1,Math.max(0,t-a.t));a.t=t;if(t<a.b-1)a.b=-9;if(a.next>t+9)a.next=t+2;
 if(want!=a.st&&a.want!=want&&t-a.b>.3){a.want=want;a.b=t}if(!calm&&t>a.next){a.b=t;a.next=t+(Math.random()<.2?.35:2.4+Math.random()*3.4)}
 const k=t-a.b,bl=k<0||k>.24?0:k<.08?k/.08:k<.13?1:1-(k-.13)/.11;if(a.want&&a.want!=a.st&&(bl>.9||k>.24)){a.st=a.want}if(a.want==a.st&&want==a.st)a.want=null;
 a.lid+=(FACE[a.st].lid-a.lid)*Math.min(1,dt*7);const talk=s.talking?[0,1,2,1][Math.floor(t*11+Math.sin(t*5))&3]:0;return[a.st,Math.max(a.lid,bl),talk]}
function rigged(id,s,t,lean){const Q=RIG[id],c=puppet(id,...pose(id,s,s.t));if(!c)return;const z=Q.H/Q.h,w=Q.w*z,br=calm?0:Math.sin(t*1.5),x0=-Q.cx*z,hang=s.dance&&!calm?(s.lag-.5)*2.4-lean:0;
 for(let y=0;y<Q.waist+40;y+=10){const u=Math.max(0,1-y/Q.waist),v=Math.max(0,1-y/Q.neck),dx=lean*(u*u*13+v*5)+hang*v*9+(calm?0:Math.sin(t*.6)*u*1.6),dy=-br*Math.min(1,u*2.2)*1.7;g.drawImage(c,0,y*2,Q.w*2,22,x0+dx,Q.top+y*z+dy,w,11*z+.35)}} // 허리는 고정하고 위로 갈수록 많이 흔들립니다.
function guest(s,t){const id=s.guest;if(!id||s.show<=.01)return;const m=s.mood,back=s.wary/100,lean=calm?0:s.lean;
 g.save();g.globalAlpha=s.show;const z=1.12-back*.2+s.trust/1500;g.translate(W/2+s.gx+(s.dance?(s.x-.5)*reach()*1.1:lean*16),254+(s.dance?30-s.y*60:0)+(1-s.show)*18+(calm?0:Math.sin(t*1.5)*2)+back*14);g.scale(z,z);
 if(RIG[id]){rigged(id,s,t,lean);g.restore();return}
 const a=GUESTS[id].art;if(a){const im=img(m>.3&&a.좋음||m<-.3&&a.싫음||a.기본);if(im.complete&&im.naturalWidth){const h=440,w=h*im.naturalWidth/im.naturalHeight;g.drawImage(im,-w/2,-110,w,h)}g.restore();return}
 g.save();g.rotate((s.dance&&!calm?(s.lag-.5)*2.4:lean)*.05);if(BACK[id])BACK[id]();g.restore();BODY[id]();g.save();g.rotate(lean*.05);faceOf(id,m,s.lx,s.ly,(t%4.3)<.13,s.talking,t);FRONT[id]();g.restore();g.restore()}
// 셰이커. 그림 한 장에 두 칸: 기본, 은 셰이커. cap은 뚜껑이 끝나는 높이
const SH={w:275,h:652,cap:73,k:.253},LIQ={gin:['#d8eef2','#f4fdff'],rum:['#a8331f','#e07a52'],whisky:['#d0791f','#ffc56a'],herb:['#7d9a35','#cfe07a']};
const sk={m:0,p:0,t:0,trail:[],bits:[],hits:0,glint:0,ready:false};
let frostC=null,mixC=null;
function frosted(im,i,lv){ // 서리: 아래에서 위로 차오르는 하얀 김
 if(!frostC){frostC=[0,1].map(j=>{const c=document.createElement('canvas');c.width=SH.w;c.height=SH.h;const x=c.getContext('2d');x.drawImage(im,j*SH.w,0,SH.w,SH.h,0,0,SH.w,SH.h);x.globalCompositeOperation='source-atop';x.fillStyle='rgba(210,226,230,.36)';x.fillRect(0,0,SH.w,SH.h);let r=7;const R=()=>(r=(r*16807)%2147483647)/2147483647;
   for(let n=0;n<700;n++){x.fillStyle=`rgba(240,250,252,${.06+R()*.26})`;x.beginPath();x.arc(R()*SH.w,R()*SH.h,.8+R()*2.6,0,7);x.fill()}
   for(let n=0;n<26;n++){const a=20+R()*(SH.w-40),b=120+R()*430,l=14+R()*60;x.fillStyle='rgba(120,150,160,.3)';x.fillRect(a,b,2.6,l);x.fillStyle='rgba(250,254,255,.8)';x.beginPath();x.ellipse(a+1.3,b+l,3.2,4.4,0,0,7);x.fill()}return c});mixC=document.createElement('canvas');mixC.width=SH.w;mixC.height=SH.h}
 if(Math.abs(lv-(frosted.v??9))<.004&&frosted.i==i)return mixC;frosted.v=lv;frosted.i=i;const x=mixC.getContext('2d'),y=SH.h*(1.02-lv*1.1);x.globalCompositeOperation='source-over';x.clearRect(0,0,SH.w,SH.h);x.drawImage(frostC[i],0,0);x.globalCompositeOperation='destination-in';const q=x.createLinearGradient(0,y-46,0,y+46);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(1,'#000');x.fillStyle=q;x.fillRect(0,0,SH.w,SH.h);return mixC}
function shaker(s){const im=ready(SRC.shaker);if(!im)return;const dt=Math.min(.05,Math.max(0,s.t-sk.t));sk.t=s.t;const to=(a,b,r)=>a+(b-a)*(1-Math.exp(-dt*r)),i=s.own.silver?1:0,H=SH.h*SH.k,Wd=SH.w*SH.k;
 sk.m=to(sk.m,s.shake?1:0,16);sk.p=to(sk.p,s.pour?1:0,9);const m=sk.m,p=sk.p*sk.p*(3-2*sk.p);
 const mix=(a,b,q)=>a+(b-a)*q,X=s.sx==null?s.x:s.sx,Y=s.sy==null?s.y:s.sy,rx=Math.min(752,VR-150)+near(520),ry=522-H*.42;
 let x=mix(rx,W/2+(X-.5)*2*reach(),m),y=mix(ry,440-Y*118,m),r=s.ang*m,z=mix(.84,1,m);
 // 뚜껑은 따르는 동안 바 위에 내려놓습니다.
 const G=glassAt(s),capX=G.x-160;
 if(p>.001){const th=s.tilt*1.98*p,mx=mix(G.x-104,G.x-16*G.z,Math.min(1,s.tilt*1.5)),my=G.y-94*G.z-mix(46,11,Math.min(1,s.tilt*1.35)),d=H*.5-SH.cap*SH.k;x=mix(x,mx-Math.sin(th)*d,p);y=mix(y,my+Math.cos(th)*d,p);r=mix(r,th,p);z=mix(z,1,p)}
 // 그림자: 높이 들수록 옅고 넓게
 {const up=Math.max(0,Math.min(1,m*Math.max(0,Y)+p*.75)),lift=Math.max(m*.25,up);g.fillStyle=`rgba(8,4,2,${.6-lift*.42})`;el(x+(m>.5?r*26:0),mix(522,520,m),(27+lift*16)*z,(4.5+lift*4))}
 // 방향을 꺾을 때 튀는 물방울과 얼음 가루
 if(s.hits!=sk.hits){sk.hits=s.hits;if(!calm&&s.shake&&!s.dance)for(let n=0;n<3+s.hitp*9;n++)sk.bits.push({x:x+(s.hitx||0)*Wd*.42+(Math.random()-.5)*14,y:y+(Math.random()-.6)*H*.7,a:(s.hitx||0)*(60+Math.random()*190*s.hitp)+(Math.random()-.5)*80,b:-40-Math.random()*150*s.hitp,l:.3+Math.random()*.3,r:.7+Math.random()*1.2});sk.kick=s.hitp}
 sk.kick=to(sk.kick||0,0,13);
 const body=(x,y,r,al)=>{g.save();g.globalAlpha=al;g.translate(x,y);g.rotate(r);const v=m*Math.min(.05,Math.hypot(s.vx,s.vy)*.008),q=sk.kick*m*.045;g.scale(z*(1-v+q),z*(1+v-q));const c=p>.25?SH.cap:0;g.drawImage(im,i*SH.w,c,SH.w,SH.h-c,-Wd/2,-H/2+c*SH.k,Wd,H-c*SH.k);
  if(al==1&&s.frost>.02)g.drawImage(frosted(im,i,s.frost),0,c,SH.w,SH.h-c,-Wd/2,-H/2+c*SH.k,Wd,H-c*SH.k);
  if(c){g.fillStyle='#15110f';el(0,-H/2+c*SH.k+1,16.5,3.4);g.fillStyle='#8d8780';el(0,-H/2+c*SH.k+.6,14,2.2);g.fillStyle='#221c19';for(let n=-2;n<3;n++)el(n*5,-H/2+c*SH.k+.6,1.3,.9)}
  // 반을 넘긴 순간 한 번 반짝입니다.
  if(sk.glint>0&&al==1){g.globalCompositeOperation='source-over';const u=1-sk.glint;g.beginPath();g.rect(-Wd*.36,-H*.3,Wd*.72,H*.74);g.clip();g.globalAlpha=.55*Math.sin(u*3.14);g.fillStyle='#fff';const e=mix(-H*.6,H*.6,u);poly(-60,e+26,60,e-26,60,e-6,-60,e+46)}g.restore()};
 const half=s.shake&&!s.dance&&s.trust>=50;if(half&&!sk.ready)sk.glint=1;sk.ready=half;sk.glint=Math.max(0,sk.glint-dt*1.7);
 // 빠를 때 남는 잔상
 const sp=Math.hypot(s.vx*reach()*2,s.vy*118);if(!calm&&m>.6&&sp>520){const u=Math.min(1,(sp-520)/1300);for(let n=3;n>0;n--){const f=n*.012;body(x-s.vx*reach()*2*f,y+s.vy*118*f,r-s.angv*f,.15*u*(1-n*.22))}}
 if(p>.001){g.save();g.globalAlpha=Math.min(1,p*1.6);const cw=150*SH.k,ch=SH.cap*SH.k;g.fillStyle='rgba(8,4,2,.5)';el(capX,518,22,3.6);g.drawImage(im,i*SH.w+62,0,150,SH.cap,capX-cw/2,518-ch,cw,ch);g.restore()}
 if(p>.5)stream(s,x+Math.sin(r)*(H*.5-SH.cap*SH.k)+Math.cos(r)*15,y-Math.cos(r)*(H*.5-SH.cap*SH.k)+Math.sin(r)*15,G,dt);
 body(x,y,r,1);
 sk.bits=sk.bits.filter(b=>(b.l-=dt)>0&&b.y<560);for(const b of sk.bits){b.b+=620*dt;b.x+=b.a*dt;b.y+=b.b*dt;g.fillStyle=b.c||'#eef8fb';g.globalAlpha=Math.min(.9,b.l*4);el(b.x,b.y,b.r,b.r*1.15)}g.globalAlpha=1;
 if(s.hint)s.pour?hintPour(G,s.t):arrows(x,y,70,s.t)}
function hintPour(G,t){g.save();g.strokeStyle=C.cream;g.lineWidth=2.2;g.lineCap='round';g.globalAlpha=.5+.4*Math.sin(t*4);g.beginPath();g.arc(G.x-104,G.y-70*G.z,118,-1.75,-.75);g.stroke();const a=-.75,x=G.x-104+Math.cos(a)*118,y=G.y-70*G.z+Math.sin(a)*118;g.beginPath();g.moveTo(x-11,y-6);g.lineTo(x+1,y+1);g.lineTo(x+2,y-12);g.stroke();g.restore()}
// 셰이커 입구에서 잔으로 떨어지는 술줄기
const jet={h:0,q:0};function stream(s,x,y,G,dt){const on=s.flow>.004,ly=G.y+(surf(Math.max(.02,s.fill))+1)*G.z,col=LIQ[s.drink];if(on){jet.h=Math.min(1,jet.h+dt*7);jet.q=0;jet.w=1.3+Math.min(1,s.flow/.5)*5.5}else if(jet.h>0){jet.q+=dt*7;if(jet.q>=1)jet.h=jet.q=0}
 if(jet.h<=0)return;const ex=Math.max(G.x-20*G.z,Math.min(G.x+16*G.z,x+7+s.flow*14)),P=u=>[x+(ex-x)*(1-(1-u)*(1-u)),y+(ly-y)*u*u*.75+(ly-y)*u*.25],w=u=>jet.w*(1-.42*u)*(1+.1*Math.sin(u*16-s.t*44));
 const a=jet.q,b=jet.h,l=[],r=[];for(let n=0;n<=12;n++){const u=a+(b-a)*n/12,[X,Y]=P(u);l.push([X-w(u)/2,Y]);r.unshift([X+w(u)/2,Y])}g.fillStyle=col[0];g.globalAlpha=.88;g.beginPath();[...l,...r].forEach(q=>g.lineTo(...q));g.closePath();g.fill();g.globalAlpha=.8;g.strokeStyle=col[1];g.lineWidth=Math.max(.8,jet.w*.24);g.beginPath();for(let n=0;n<=12;n++){const u=a+(b-a)*n/12,[X,Y]=P(u);g.lineTo(X-w(u)*.18,Y)}g.stroke();g.globalAlpha=1;
 if(s.land>0&&b>=1&&!calm&&Math.random()<.35+s.land)sk.bits.push({x:ex+(Math.random()-.5)*9,y:ly-1,a:(Math.random()-.5)*(50+s.land*90),b:-50-Math.random()*90*(.5+s.land),l:.22+Math.random()*.14,r:.8+Math.random()*.9,c:col[1]})}
function arrows(x,y,d=190,t=performance.now()/1000){g.strokeStyle=C.cream;g.lineWidth=2;g.globalAlpha=.5+.4*Math.sin(t*4);path(`M${x-d} ${y}l-24 0l8-7m-8 7l8 7M${x+d} ${y}l24 0l-8-7m8 7l-8 7`,1);g.globalAlpha=1}
const reach=()=>Math.min(250,(VR-VL)*.32);
// 잔. 술을 만들 때는 따른 만큼 차고, 춤과 장면에서는 마음이 열린 만큼 찹니다.
// 그림에서 잰 자리(원본 크기 기준): 안쪽 바닥 1284, 가득 찬 높이 690, 바닥이 닿는 곳 1490, 가운데 1000
const GL={q:.1085,x:622,y:606,w:756,h:910};
const glassAt=s=>{const p=sk.p*sk.p*(3-2*sk.p);return{x:Math.min(864,VR-50-p*28)+(s.scene?0:near(514)),y:514+p*5,z:1+.5*p,p}};
const lvY=f=>1284-f*594,lvW=Y=>Y<1180?337-(Y-690)*.108:249+35*Math.sqrt(Math.max(0,1-((Y-1180)/104)**2)),lvR=Y=>46+(Y-690)*.0135; // 높이마다 안쪽 반지름
const surf=f=>(lvY(f)-1490)*GL.q; // 술 표면의 화면 높이(잔 기준)
function glass(s){const im=ready(SRC.glass);if(!im)return;const{x,y,z,p}=glassAt(s),dn=s.dance||s.scene,f=dn?s.trustV/100:s.fill,col=dn?['#cf4129','#ff8a6a']:LIQ[s.drink],q=GL.q;g.save();g.translate(x,y);g.scale(z,z);g.fillStyle='rgba(8,4,2,.55)';el(-4,-2,37,6.5);
 if(s.over>.01){g.fillStyle=col[0];g.globalAlpha=.5;const o=Math.min(1,s.over*5);el(5,2,36+o*24,6+o*4);g.globalAlpha=1}
 let body=null;g.save();g.scale(q,q);g.translate(-1000,-1490);
 if(f>.008){const Y=lvY(f),W1=lvW(Y),r=lvR(Y),wob=s.land>0?Math.sin(s.t*29)*9*Math.min(1,.4+s.land):0;
  const b=body=new Path2D();b.moveTo(1000-W1,Y);for(let n=0;n<=14;n++){const v=Y+(1284-Y)*n/14;b.lineTo(1000-lvW(v),v)}b.ellipse(1000,1284,249,54,0,Math.PI,0,true);for(let n=14;n>=0;n--){const v=Y+(1284-Y)*n/14;b.lineTo(1000+lvW(v),v)}b.ellipse(1000,Y,W1,r,0,0,Math.PI,true);b.closePath();
  const c=g.createLinearGradient(0,Y,0,1330);c.addColorStop(0,col[1]);c.addColorStop(.22,col[0]);c.addColorStop(1,col[0]);g.globalAlpha=s.drink=='gin'&&!dn?.42:.84;g.fillStyle=c;g.fill(b);
  g.globalAlpha=s.drink=='gin'&&!dn?.55:.8;g.fillStyle=col[1];el(1000,Y,W1,r+Math.abs(wob)*.5,wob*.0012);g.globalAlpha=.55;g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.ellipse(1000,Y,W1-4,r-2,wob*.0012,.25,2.1);g.stroke();
  if(s.land>0){g.globalAlpha=.5;g.lineWidth=4;for(let n=0;n<2;n++){const u=(s.t*2.4+n*.5)%1;g.globalAlpha=.5*(1-u);g.beginPath();g.ellipse(1000+20,Y,30+u*180,(30+u*180)*.14,0,0,7);g.stroke()}}g.globalAlpha=1}
 // 알맞은 양을 알려 주는 금
 const M=dn?.5:s.mark,A=dn?1:p;if(A>.02){const Y=lvY(M),t=594*(dn?.012:s.tol),W1=lvW(Y),r=lvR(Y),ok=!dn&&Math.abs(s.fill-M)<=s.tol;g.globalAlpha=A;
  if(!dn){g.fillStyle=ok?'rgba(255,226,150,.34)':'rgba(255,238,200,.26)';g.beginPath();g.ellipse(1000,Y-t,lvW(Y-t),r,0,Math.PI,0,true);g.ellipse(1000,Y+t,lvW(Y+t),r,0,0,Math.PI);g.closePath();g.fill()}
  g.strokeStyle=ok?'#ffe08c':C.cream;g.lineWidth=dn?12:15;g.lineCap='round';g.beginPath();for(const d of[-1,1]){g.moveTo(1000+d*(W1+52),Y);g.lineTo(1000+d*(W1+128),Y)}g.stroke();g.globalAlpha=1}
 g.restore();g.imageSmoothingQuality='high';g.drawImage(im,(GL.x-1000)*q,(GL.y-1490)*q,GL.w*q,GL.h*q);
 // 유리 바닥에도 술 색이 비칩니다.
 if(body){g.scale(q,q);g.translate(-1000,-1490);const c=g.createLinearGradient(0,1040,0,1230);c.addColorStop(0,'rgba(0,0,0,0)');c.addColorStop(1,col[0]);g.globalAlpha=(s.drink=='gin'&&!dn?.2:.5)*Math.min(1,f*6);g.fillStyle=c;g.fill(body);g.globalAlpha*=.45;g.fillStyle=col[0];g.beginPath();g.ellipse(1000,1392,262,52,0,0,7);g.fill()}g.restore()}
// 술병. 고를 차례가 되면 직접 누를 수 있습니다.
// 그림 한 장에 네 병이 같은 간격으로 들어 있습니다. 순서는 BASES와 같습니다: 진, 럼, 위스키, 약초술
const BOT={w:251,h:665,k:.226,n:4};
const botX=i=>VL>200?VL+32+i*47:70+i*63,botZ=()=>VL>200?.76:1;
function bottles(s,t){const im=ready(SRC.bottles);if(!im)return;const w=BOT.w*BOT.k,h=BOT.h*BOT.k,iw=im.naturalWidth/BOT.n,ih=im.naturalHeight;g.imageSmoothingQuality='high';for(let i=0;i<BOT.n;i++){const y=i%2?524:516,x=botX(i)+near(y),z=botZ(),on=s.pick&&s.hov==i,sx=i*iw;g.save();g.translate(x,y);g.scale(z,z);
  // 등불 반대쪽(왼쪽)으로 눕는 그림자와 바닥에 닿은 자리
  {const q=g.createLinearGradient(16,0,-66,0);q.addColorStop(0,'rgba(10,4,2,.6)');q.addColorStop(1,'rgba(10,4,2,0)');g.fillStyle=q;g.beginPath();g.moveTo(24,-4);g.lineTo(-66,-9);g.lineTo(-66,6);g.lineTo(22,4);g.fill()}g.fillStyle='rgba(8,3,2,.6)';el(0,0,27,4);
  if(s.pick){const q=g.createRadialGradient(0,0,4,0,0,46);q.addColorStop(0,`rgba(255,214,140,${on?.75:.3+.12*Math.sin(t*3)})`);q.addColorStop(1,'rgba(255,214,140,0)');g.save();g.scale(1,.3);g.fillStyle=q;R(-46,-46,92,92);g.restore()}
  // 테이블에 옅게 비친 모습
  g.save();g.beginPath();g.rect(-40,0,80,14);g.clip();g.globalAlpha=.16;g.scale(1,-1);g.drawImage(im,sx,0,iw,ih,-w/2,-h-1,w,h);g.restore();
  g.translate(0,on?-7:0);g.drawImage(im,sx,0,iw,ih,-w/2,-h+1,w,h);g.restore()}}
function hitBottle(px,py){const x=(px-ox)/k,y=(py-oy)/k;for(let i=0;i<BOT.n;i++)if(Math.abs(x-botX(i)-near(520))<29*botZ()&&y>370&&y<532)return i;return-1}
// 성인 장면. SCENES에 넣은 그림을 마우스에 맞춰 움직입니다. 그림이 없으면 임시 도형을 그립니다.
const ready=src=>{const i=img(src);return i.complete&&i.naturalWidth?i:null};
function scene(s,t){const D=SCENES[s.scene],cx=W/2;g.fillStyle='#120f12';R(0,0,W,548);const f=Math.min(1,(VR-VL)/900);
 g.save();g.translate(cx-640*f,(1-f)*200);g.scale(f,f);
 if(D.frames&&D.frames.length){const im=ready(D.frames[Math.round(s.x*(D.frames.length-1))]);if(im){const h=510,w=h*im.naturalWidth/im.naturalHeight;g.drawImage(im,640-w/2,0,w,h)}}
 else if(D.layers&&D.layers.length)for(const l of D.layers){const im=ready(l.src);if(!im)continue;const q=l.lag||0,x=(s.x+(s.lag-s.x)*q-.5)*2,y=(s.y+(s.lagy-s.y)*q-.5)*2;g.save();g.translate(l.x+x*(l.mx||0),l.y-y*(l.my||0));g.rotate(x*(l.rot||0));g.drawImage(im,-l.w/2,-l.w*im.naturalHeight/im.naturalWidth/2,l.w,l.w*im.naturalHeight/im.naturalWidth);g.restore()}
 else{const X=v=>400+v*480,Y=v=>400-v*190,x=X(s.x),y=Y(s.y),q=1+Math.min(.35,Math.abs(s.vx)*.09);g.strokeStyle=C.cream;g.lineWidth=14;g.lineCap='round';g.beginPath();g.moveTo(x,y-50);g.quadraticCurveTo(x,y-110,X(s.lag),Y(s.lagy)-125);g.stroke();g.fillStyle=s.trust<35?'#6f86b8':s.trust<70?'#c98a5a':'#d9636b';el(x,y,62*q,62/q);
  g.fillStyle='#a9ab8f';g.font='16px Makcha,serif';g.textAlign='center';g.fillText('임시 그림',640,482)}
 g.restore();
 const m=s.mood,F=D.face,b=Math.min(170,(VR-VL)*.27),fx=VR-b-18,fy=18;g.save();g.beginPath();g.rect(fx,fy,b,b);g.clip();g.fillStyle=C.wall;R(fx,fy,b,b);const im=F&&ready(m>.3&&F.좋음||m<-.3&&F.싫음||F.기본);
 if(im)g.drawImage(im,fx,fy,b,b);else if(RIG[s.scene]){const c=puppet(s.scene,...pose(s.scene,s,t)),F=RIG[s.scene].face;if(c)g.drawImage(c,...F.map(v=>v*2),fx,fy+b*(1-F[3]/F[2])/2,b,b*F[3]/F[2])}else{g.translate(fx+b/2,fy+b*.56);g.scale(b/215,b/215);if(BACK[s.scene])BACK[s.scene]();faceOf(s.scene,m,s.lx,s.ly,(t%4.3)<.13,s.talking,t);FRONT[s.scene]()}g.restore();
 g.strokeStyle=C.cream;g.lineWidth=2;g.strokeRect(fx,fy,b,b);
 glass(s);if(s.wary>0){g.fillStyle=`rgba(30,50,90,${s.wary/260})`;R(0,0,W,548)}if(s.hint)arrows(cx,300)}
/* 홀의 깊이. fx 0: 원본, 1: 어둡게만, 2: 깊이 연출
   멀수록 어둡고 흐리고 푸르게, 시선이 움직이면 가까운 것일수록 많이 밀립니다. */
const D={fx:2,p:0,city:3,wall:8,guest:14};
const near=y=>-D.p*(14+Math.max(0,Math.min(1,(y-430)/110))*13); // 테이블 위의 밀림. 먼 끝 14, 눈앞 27
// 홀 그림의 자리. k 크기, top 위로 올린 만큼, floor 벽과 바닥이 만나는 높이, win 창(왼쪽, 위, 오른쪽, 아래), lamps 등불
const HALL={w:2020,h:768,k:.66,top:-41,floor:653,win:[304,230,670,434],lamps:[[360,122,.6],[1010,122,.85],[1660,122,.6]]};
const BX=(x,o=0)=>640+(x-HALL.w/2)*HALL.k+o,BY=y=>y*HALL.k+HALL.top;
let far=null;function farHall(im){if(far)return far;const c=document.createElement('canvas'),w=HALL.w,h=HALL.h,r=im.naturalWidth/w,x=(c.width=im.naturalWidth,c.height=im.naturalHeight,c.getContext('2d')),m=HALL.lamps[1],F='filter'in x;x.scale(r,r);if(F)x.filter='blur(1.4px) saturate(1.04) brightness(.88)';x.drawImage(im,0,0,w,h);if(F)x.filter='none';
 x.globalCompositeOperation='source-atop';
 // 가운데 등불이 벽에 떨어뜨리는 빛
 if(F)x.filter=`blur(${16*r}px)`;let q=x.createLinearGradient(0,m[1],0,HALL.floor);q.addColorStop(0,'rgba(255,214,140,.5)');q.addColorStop(.6,'rgba(255,200,120,.16)');q.addColorStop(1,'rgba(255,200,120,.04)');x.fillStyle=q;x.beginPath();x.moveTo(m[0]-36,m[1]+4);x.lineTo(m[0]+36,m[1]+4);x.lineTo(m[0]+400,HALL.floor);x.lineTo(m[0]-400,HALL.floor);x.fill();if(F)x.filter='none';
 // 양 끝과 천장으로 갈수록 어둡게
 q=x.createRadialGradient(m[0],h*.42,150,m[0],h*.5,w*.56);q.addColorStop(0,'rgba(8,14,20,0)');q.addColorStop(.4,'rgba(8,14,20,.24)');q.addColorStop(1,'rgba(4,7,12,.72)');x.fillStyle=q;x.fillRect(0,0,w,h);
 q=x.createLinearGradient(0,0,0,150);q.addColorStop(0,'rgba(3,6,10,.6)');q.addColorStop(1,'rgba(3,6,10,0)');x.fillStyle=q;x.fillRect(0,0,w,150);
 q=x.createLinearGradient(0,480,0,h);q.addColorStop(0,'rgba(3,6,10,0)');q.addColorStop(1,'rgba(3,6,10,.42)');x.fillStyle=q;x.fillRect(0,480,w,h-480);return far=c}
function back(s,t,city,hall){const f=D.fx,p=D.p,wall=-p*D.wall,sky=-p*D.city,L=BX(HALL.win[0],wall),T=BY(HALL.win[1]),w=BX(HALL.win[2],wall)-L,h=BY(HALL.win[3])-T;
 g.save();g.beginPath();g.rect(L,T,w,h);g.clip();g.fillStyle='#0a1218';R(L,T,w,h);const cw=Math.max(w+60,(h+46)*1.7778),ch=cw*.5625; // 창을 꽉 채우는 크기
 Air.rain(g,t,L,T,w,h,city,L+w/2-cw*.5+sky-wall,T-(ch-h)*.45,cw,()=>{if(s.train<=0)return;const x=L+w+20-(1-s.train)*1150+(sky-wall)*.6,y=T+h*.66;g.fillStyle='#05090a';R(x,y,660,28);g.fillStyle='#ffd98c';for(let i=0;i<20;i++)R(x+10+i*32,y+7,21,10);g.fillStyle='#ffd98c22';R(x,y+28,660,26)});
 if(f>1){const q=g.createLinearGradient(L,T,L+w,T+h);q.addColorStop(0,'#a9c8d014');q.addColorStop(.5,'#a9c8d000');q.addColorStop(1,'#0008');g.fillStyle=q;R(L,T,w,h)}g.restore();
 if(!hall)return;const im=f>1?farHall(hall):hall,W2=HALL.w*HALL.k,fl=HALL.floor,r=(im.naturalWidth||im.width)/HALL.w;g.drawImage(im,0,0,HALL.w*r,fl*r,BX(0,wall),BY(0),W2,fl*HALL.k+.5);
 for(let y=fl;y<HALL.h;y+=9)g.drawImage(im,0,y*r,HALL.w*r,9*r,BX(0,wall*(1+(y-fl)/115*(f>1?1.1:0))),BY(y),W2,9*HALL.k+.4); // 바닥은 가까울수록 더 밀립니다.
 if(f==1){g.fillStyle='rgba(5,8,14,.45)';R(0,0,W,432)}
 if(f>1){ // 등불 아래의 공기와 먼지
  g.save();g.globalCompositeOperation='screen';const c=640+wall,on=s.lampV;
  HALL.lamps.forEach(([lx,ly,a],i)=>{const x=BX(lx,wall),y=BY(ly)+2,z=a*(i==1?1:.25+.75*on);[[72,.42],[16,.9]].forEach(([d,v])=>{const q=g.createRadialGradient(x,y,1,x,y,d);q.addColorStop(0,`rgba(255,222,150,${v*z})`);q.addColorStop(1,'rgba(255,190,100,0)');g.fillStyle=q;R(x-d,y-d,d*2,d*2)})});
  g.restore();Air.motes(g,s,false)}}
function draw(s){D.p=D.fx>1&&!calm?s.px:0;const t=calm?0:s.t,L=s.lampV,cx=W/2,city=ready(SRC.city),hall=ready(SRC.hall),bar=ready(SRC.bar);
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#0c0806';g.fillRect(0,0,cv.width,cv.height);const d=size.d;g.setTransform(k*d,0,0,k*d,ox*d,oy*d);g.save();g.beginPath();g.rect(0,0,W,H);g.clip();
 if(s.scene)scene(s,s.t);else{
 back(s,t,city,hall);
 // 흔드는 동안에는 뒤쪽만 살짝 가라앉혀 손과 손님이 앞으로 나오게 합니다.
 if(s.focus>.01){g.fillStyle=`rgba(4,8,14,${.24*s.focus})`;R(0,0,W,432)}
 // 손님이 예민해지면 푸르게 식고, 간판을 끄면 어두워집니다.
 if(s.wary>0){g.fillStyle=`rgba(10,26,58,${s.wary/230})`;R(0,0,W,430)}if(L<.99){g.fillStyle=`rgba(5,8,14,${(1-L)*.8})`;R(0,0,W,430)}
 if(D.fx>1&&s.show>.01){const x=cx+s.gx+(s.dance?(s.x-.5)*reach():s.lean*14)-D.p*D.guest,q=g.createRadialGradient(x,300,40,x,300,250);q.addColorStop(0,`rgba(3,8,12,${.5*s.show})`);q.addColorStop(1,'rgba(3,8,12,0)');g.fillStyle=q;R(0,40,W,392)}
 g.save();g.beginPath();g.rect(0,0,W,440);g.clip();g.translate(64-D.p*D.guest,-22);g.scale(.9,.9);guest(s,s.t);g.restore()}
 if(bar){if(s.scene)g.drawImage(bar,0,1151,2688,361,0,548,W,172);else{g.drawImage(bar,0,1151,2688,361,0,548,W,172);for(let y=428;y<548;y+=10)g.drawImage(bar,0,y*2.1,2688,21,-31+near(y+5),y,W+62,10.4)}}
 if(D.fx>1&&!s.scene){ // 테이블: 먼 끝은 어둡게, 손님 그림자, 양옆은 어둡게
  let q=g.createLinearGradient(0,430,0,470);q.addColorStop(0,'rgba(4,3,4,.6)');q.addColorStop(1,'rgba(4,3,4,0)');g.fillStyle=q;R(0,430,W,40);if(s.show>.01){g.fillStyle=`rgba(10,5,3,${.38*s.show})`;g.save();g.beginPath();g.rect(0,431,W,40);g.clip();el(cx+s.lean*14-D.p*D.guest,431,160,20);g.restore()}
  q=g.createRadialGradient(cx,480,260,cx,480,720);q.addColorStop(0,'rgba(5,3,3,0)');q.addColorStop(1,'rgba(5,3,3,.6)');g.fillStyle=q;R(0,430,W,118)}
 if(!s.scene){if(!s.title){bottles(s,t);if(s.bar)glass(s);if(!s.dance)shaker(s)}
  if(D.fx>1)Air.motes(g,s,true);if(L<.99){g.fillStyle=`rgba(5,8,14,${(1-L)*.45})`;R(0,430,W,118)}
  const w=(.1+.16*(1-L))*(1-s.wary/140)*(1+(calm?0:Math.sin(s.t*9)*.02+Math.sin(s.t*2.3)*.03)),q=g.createRadialGradient(cx,250,20,cx,250,400);q.addColorStop(0,`rgba(255,190,110,${w})`);q.addColorStop(1,'rgba(255,190,110,0)');g.globalCompositeOperation='screen';g.fillStyle=q;R(0,0,W,548);g.globalCompositeOperation='source-over';
  if(s.dance&&s.hint)arrows(cx,240)}
 g.restore()}
// 화면 좌표를 셰이커 좌표(0~1)로
function toShaker(px,py,big){const x=(px-ox)/k,y=(py-oy)/k;return[(x-W/2)/(2*reach())+.5,big?(410-y)/250:(440-y)/118]}
const toWorld=(px,py)=>[(px-ox)/k,(py-oy)/k];
return{puppet,pose,D,HALL,still,draw,toShaker,toWorld,guest,hitBottle}})();
