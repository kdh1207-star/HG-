// 화면 그리기. 손님은 GUESTS[].art에 이미지를 넣으면 그 이미지로 바뀝니다.
const Art=(()=>{
const C={ink:'#0b1a17',wall:'#1b4a3f',wall2:'#16403637',mid:'#2d6656',cream:'#eadfbe',red:'#cf4129',dark:'#102a24'};
const cv=document.getElementById('scene'),g=cv.getContext('2d');const W=1280,H=720;let k=1,ox=0,oy=0,VL=0,VR=1280; // VL, VR: 실제로 보이는 왼쪽과 오른쪽 끝
const SRC={city:'../assets/bar/city.webp',hall:'../assets/bar/hall.webp',bar:'../assets/bar/bar.webp'};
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
   표정 그림(좋음, 싫음)이 따로 있으면 그것을 쓰고, 없으면 입과 눈을 덧그립니다. */
const RIG={rina:{w:896,h:1152,H:545,top:-152,cx:452,waist:800,neck:425,face:[195,10,560,560],skin:'#f6e5d3',ink:'#1b1416',
 lid:['M335 286L348 281L366 282L386 290L398 300L398 308L388 314L374 318L360 318L350 311L341 296Z','M442 287L456 274L472 263L492 257L512 254L536 254L551 256L538 270L528 278L533 284L520 294L492 297L466 300L450 290Z'],
 shut:['M338 297Q358 321 397 311','M447 291Q492 309 537 277'],flick:['M340 299L331 296','M533 280L546 270'],
 mouth:[414,375],cheek:[[374,335,20],[504,318,38]]}};
const pup={};function puppet(id,m,blink,talk){const Q=RIG[id],A=GUESTS[id].art,own=m>.3&&A.좋음||m<-.3&&A.싫음,im=ready(own||A.기본);if(!im)return null;const u=pup[id]||(pup[id]={c:document.createElement('canvas'),key:''}),mo=own?0:m>.3?1:m<-.3?-1:0,key=[own||0,mo,blink,talk].join();if(u.key==key)return u.c;u.key=key;
 const c=u.c;c.width=Q.w;c.height=Q.h;const x=c.getContext('2d'),P=(d,s)=>{const p=new Path2D(d);s?x.stroke(p):x.fill(p)};x.drawImage(im,0,0,Q.w,Q.h);x.lineCap='round';
 if(mo>0)Q.cheek.forEach(([a,b,r])=>{const q=x.createRadialGradient(a,b,2,a,b,r);q.addColorStop(0,'rgba(240,90,95,.27)');q.addColorStop(1,'rgba(240,90,95,0)');x.fillStyle=q;x.fillRect(a-r,b-r*.7,r*2,r*1.4)});
 const[X,Y]=Q.mouth;if(mo||talk){x.fillStyle=Q.skin;x.beginPath();x.ellipse(X,Y,9,5,.3,0,7);x.fill();x.strokeStyle='#5a3230';x.lineWidth=2;if(talk){x.fillStyle='#6d2f30';x.beginPath();x.ellipse(X,Y+1,6,4,.25,0,7);x.fill();x.stroke()}else P(mo>0?`M${X-10} ${Y-3}Q${X} ${Y+6} ${X+11} ${Y}`:`M${X-9} ${Y+2}Q${X} ${Y-5} ${X+9} ${Y+5}`,1)}
 if(blink){x.fillStyle=Q.skin;Q.lid.forEach(d=>P(d));x.strokeStyle=Q.ink;x.lineWidth=4.5;Q.shut.forEach(d=>P(d,1));x.lineWidth=3;Q.flick.forEach(d=>P(d,1))}
 // 등불이 위에서 떨어지도록 아래로 갈수록 어둡게
 x.globalCompositeOperation='multiply';const q=x.createLinearGradient(0,0,0,Q.waist);q.addColorStop(0,'#fff3dc');q.addColorStop(.45,'#ead9c8');q.addColorStop(1,'#8d8390');x.fillStyle=q;x.fillRect(0,0,Q.w,Q.h);x.globalCompositeOperation='destination-in';x.drawImage(im,0,0,Q.w,Q.h);return c}
function rigged(id,s,t,lean){const Q=RIG[id],b=calm?1:t%4.7,c=puppet(id,s.mood,b<.13||(b>.3&&b<.4&&t%14<4.7),s.talking&&Math.sin(t*17)>0);if(!c)return;const z=Q.H/Q.h,w=Q.w*z,br=calm?0:Math.sin(t*1.5),x0=-Q.cx*z,hang=s.dance&&!calm?(s.lag-.5)*2.4-lean:0;
 for(let y=0;y<Q.waist+40;y+=10){const u=Math.max(0,1-y/Q.waist),v=Math.max(0,1-y/Q.neck),dx=lean*(u*u*13+v*5)+hang*v*9+(calm?0:Math.sin(t*.6)*u*1.6),dy=-br*Math.min(1,u*2.2)*1.7;g.drawImage(c,0,y,Q.w,11,x0+dx,Q.top+y*z+dy,w,11*z+.35)}} // 허리는 고정하고 위로 갈수록 많이 흔들립니다.
function guest(s,t){const id=s.guest;if(!id||s.show<=.01)return;const m=s.mood,back=s.wary/100,lean=calm?0:s.lean;
 g.save();g.globalAlpha=s.show;const z=1.12-back*.2+s.trust/1500;g.translate(W/2+s.gx+(s.dance?(s.x-.5)*reach()*1.1:lean*16),254+(s.dance?30-s.y*60:0)+(1-s.show)*18+(calm?0:Math.sin(t*1.5)*2)+back*14);g.scale(z,z);
 if(RIG[id]){rigged(id,s,t,lean);g.restore();return}
 const a=GUESTS[id].art;if(a){const im=img(m>.3&&a.좋음||m<-.3&&a.싫음||a.기본);if(im.complete&&im.naturalWidth){const h=440,w=h*im.naturalWidth/im.naturalHeight;g.drawImage(im,-w/2,-110,w,h)}g.restore();return}
 g.save();g.rotate((s.dance&&!calm?(s.lag-.5)*2.4:lean)*.05);if(BACK[id])BACK[id]();g.restore();BODY[id]();g.save();g.rotate(lean*.05);faceOf(id,m,s.lx,s.ly,(t%4.3)<.13,s.talking,t);FRONT[id]();g.restore();g.restore()}
function shaker(s){const on=s.shake,x=on?W/2+(s.x-.5)*2*reach():Math.min(752,VR-150)+near(520),y=(on?462:474)-(on?s.y*110:0),tilt=!on?0:calm?0:Math.max(-.6,Math.min(.6,s.vx*.13));if(!on){g.fillStyle='#0005';el(x,y+52,34,8)}else{const u=Math.max(0,s.y),r=1+u*.7;g.fillStyle=`rgba(8,4,2,${.42-u*.26})`;el(x+tilt*30,521,36*r,8*r)}g.save();g.translate(x,y);g.rotate(tilt);g.scale(on?.95:.8,on?.95:.8);
 const st=s.own.silver;g.fillStyle=st?'#d9dccf':'#a7ab98';path('M-29-34L-23 66Q0 74 23 66L29-34Z');g.fillStyle=st?'#eef0e4':'#c2c5b2';path('M-29-38L-21-78Q0-90 21-78L29-38Z');R(-13,-104,26,20);g.fillStyle='#0b1a1755';path('M8-34L8 70Q18 69 23 66L29-34Z');g.fillStyle=C.ink;R(-30,-39,60,4);
 g.restore();
 if(s.hint)arrows(x,y,62,s.t)}
function arrows(x,y,d=190,t=performance.now()/1000){g.strokeStyle=C.cream;g.lineWidth=2;g.globalAlpha=.5+.4*Math.sin(t*4);path(`M${x-d} ${y}l-24 0l8-7m-8 7l8 7M${x+d} ${y}l24 0l-8-7m8 7l-8 7`,1);g.globalAlpha=1}
const reach=()=>Math.min(250,(VR-VL)*.32);
function glass(s){const y=514,x=Math.min(868,VR-50)+(s.scene?0:near(y)),f=s.trustV/100;g.fillStyle='#0005';el(x,y+2,36,8);if(f>.01){const h=78*f,w=23+7*f;g.fillStyle='#cf4129e0';poly(x-23,y-4,x-w,y-4-h,x+w,y-4-h,x+23,y-4);g.fillStyle='#ff8a6a66';el(x,y-4-h,w,3)}
 g.fillStyle='#ffffff12';poly(x-32,y-92,x-25,y,x+25,y,x+32,y-92);g.strokeStyle=C.cream;g.lineWidth=2.5;g.lineCap='round';path(`M${x-32} ${y-92}L${x-25} ${y}L${x+25} ${y}L${x+32} ${y-92}`,1);g.lineWidth=2;path(`M${x-38} ${y-43}l-9 0`,1);g.strokeStyle='#ffffff55';path(`M${x+22} ${y-80}L${x+18} ${y-14}`,1)}
// 술병. 고를 차례가 되면 직접 누를 수 있습니다.
const BOT=[['진','#6f9c8e',66],['럼','#a34a34',58],['위스키','#c08c42',70],['약초술','#4d6b43',56]];
const botX=i=>VL>200?VL+30+i*46:72+i*64,botZ=()=>VL>200?.74:1;
function bottles(s,t){BOT.forEach(([n,c,h],i)=>{const y=i%2?522:515,x=botX(i)+near(y),z=botZ(),on=s.pick&&s.hov==i;g.save();g.translate(x,y);g.scale(z,z);g.fillStyle='#0005';el(3,2,30,7);
  if(s.pick){g.fillStyle=`rgba(255,214,140,${on?.55:.2+.1*Math.sin(t*3)})`;el(0,2,40,11)}g.translate(0,on?-7:0);
  g.fillStyle=c;path(`M-23 0V${-h}Q-23 ${-h-16}-9 ${-h-24}V${-h-54}H9V${-h-24}Q23 ${-h-16} 23 ${-h}V0Z`);g.fillStyle='#ffffff2e';R(-18,-h+2,5,h-8);g.fillStyle='#0004';R(12,-h+2,11,h-2);g.strokeStyle='#120b08';g.lineWidth=2.5;path(`M-23 0V${-h}Q-23 ${-h-16}-9 ${-h-24}V${-h-54}H9V${-h-24}Q23 ${-h-16} 23 ${-h}V0Z`,1);
  g.fillStyle='#1c120d';R(-11,-h-62,22,12);g.fillStyle='#e4d6b0';R(-22,-h*.74,44,30);g.fillStyle='#1a2723';g.font='15px Makcha,serif';g.textAlign='center';g.fillText(n,0,-h*.74+21);g.restore()})}
function hitBottle(px,py){const x=(px-ox)/k,y=(py-oy)/k;for(let i=0;i<4;i++)if(Math.abs(x-botX(i)-near(518))<27*botZ()&&y>385&&y<530)return i;return-1}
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
 if(im)g.drawImage(im,fx,fy,b,b);else if(RIG[s.scene]){const c=puppet(s.scene,m,(t%4.3)<.13,s.talking&&Math.sin(t*17)>0),F=RIG[s.scene].face;if(c)g.drawImage(c,...F,fx,fy+b*(1-F[3]/F[2])/2,b,b*F[3]/F[2])}else{g.translate(fx+b/2,fy+b*.56);g.scale(b/215,b/215);if(BACK[s.scene])BACK[s.scene]();faceOf(s.scene,m,s.lx,s.ly,(t%4.3)<.13,s.talking,t);FRONT[s.scene]()}g.restore();
 g.strokeStyle=C.cream;g.lineWidth=2;g.strokeRect(fx,fy,b,b);
 glass(s);if(s.wary>0){g.fillStyle=`rgba(30,50,90,${s.wary/260})`;R(0,0,W,548)}if(s.hint)arrows(cx,300)}
/* 홀의 깊이. fx 0: 원본, 1: 어둡게만, 2: 깊이 연출
   멀수록 어둡고 흐리고 푸르게, 시선이 움직이면 가까운 것일수록 많이 밀립니다. */
const D={fx:2,p:0,city:3,wall:8,guest:14};
const near=y=>-D.p*(14+Math.max(0,Math.min(1,(y-430)/110))*13); // 테이블 위의 밀림. 먼 끝 14, 눈앞 27
// 홀 그림의 자리. k 크기, top 위로 올린 만큼, floor 벽과 바닥이 만나는 높이, win 창(왼쪽, 위, 오른쪽, 아래), lamps 등불
const HALL={w:2020,h:768,k:.66,top:-41,floor:653,win:[304,230,670,434],lamps:[[360,122,.6],[1010,122,.85],[1660,122,.6]]};
const BX=(x,o=0)=>640+(x-HALL.w/2)*HALL.k+o,BY=y=>y*HALL.k+HALL.top;
let far=null;function farHall(im){if(far)return far;const c=document.createElement('canvas'),w=HALL.w,h=HALL.h,r=im.naturalWidth/w,x=(c.width=im.naturalWidth,c.height=im.naturalHeight,c.getContext('2d')),m=HALL.lamps[1],F='filter'in x;x.scale(r,r);if(F)x.filter='blur(1.1px) saturate(1.04) brightness(.88)';x.drawImage(im,0,0,w,h);if(F)x.filter='none';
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
function toShaker(px,py,big){const x=(px-ox)/k,y=(py-oy)/k;return[(x-W/2)/(2*reach())+.5,big?(410-y)/250:(462-y)/110]}
return{D,HALL,still,draw,toShaker,guest,hitBottle}})();
