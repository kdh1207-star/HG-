// 화면 그리기. 손님은 GUESTS[].art에 이미지를 넣으면 그 이미지로 바뀝니다.
const Art=(()=>{
const C={ink:'#0b1a17',wall:'#1b4a3f',wall2:'#16403637',mid:'#2d6656',cream:'#eadfbe',red:'#cf4129',dark:'#102a24'};
const cv=document.getElementById('scene'),g=cv.getContext('2d');let W=1280,H=720,k=1;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function size(){const d=Math.min(2,devicePixelRatio||1);cv.width=innerWidth*d;cv.height=innerHeight*d;k=cv.height/H;W=cv.width/k}
addEventListener('resize',size);size();
const el=(x,y,a,b,r=0)=>{g.beginPath();g.ellipse(x,y,a,b,r,0,7);g.fill()},
 poly=(...p)=>{g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()},
 path=(d,s)=>{const p=new Path2D(d);s?g.stroke(p):g.fill(p)},R=(x,y,w,h)=>g.fillRect(x,y,w,h);
const drops=Array.from({length:46},(_,i)=>[(i*.618)%1,(i*.377)%1,.6+(i%5)*.12]);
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
function guest(s,t){const id=s.guest;if(!id||s.show<=.01)return;const m=s.mood,back=s.wary/100,lean=calm?0:s.lean;
 g.save();g.globalAlpha=s.show;const z=1.12-back*.2+s.trust/1500;g.translate(W/2+s.gx+(s.dance?(s.x-.5)*reach()*1.1:lean*16),254+(s.dance?30-s.y*60:0)+(1-s.show)*18+(calm?0:Math.sin(t*1.5)*2)+back*14);g.scale(z,z);
 const a=GUESTS[id].art;if(a){const im=img(m>.3&&a.좋음||m<-.3&&a.싫음||a.기본);if(im.complete&&im.naturalWidth){const h=440,w=h*im.naturalWidth/im.naturalHeight;g.drawImage(im,-w/2,-110,w,h)}g.restore();return}
 g.save();g.rotate((s.dance&&!calm?(s.lag-.5)*2.4:lean)*.05);if(BACK[id])BACK[id]();g.restore();BODY[id]();g.save();g.rotate(lean*.05);faceOf(id,m,s.lx,s.ly,(t%4.3)<.13,s.talking,t);FRONT[id]();g.restore();g.restore()}
function shaker(s){const x=W/2+(s.x-.5)*2*reach(),y=478-s.y*110,tilt=calm?0:Math.max(-.6,Math.min(.6,s.vx*.13));g.save();g.translate(x,y);g.rotate(tilt);
 const st=s.own.silver;g.fillStyle=st?'#d9dccf':'#a7ab98';path('M-29-34L-23 66Q0 74 23 66L29-34Z');g.fillStyle=st?'#eef0e4':'#c2c5b2';path('M-29-38L-21-78Q0-90 21-78L29-38Z');R(-13,-104,26,20);g.fillStyle='#0b1a1755';path('M8-34L8 70Q18 69 23 66L29-34Z');g.fillStyle=C.ink;R(-30,-39,60,4);
 g.restore();
 if(s.hint)arrows(x,y,62,s.t)}
function arrows(x,y,d=190,t=performance.now()/1000){g.strokeStyle=C.cream;g.lineWidth=2;g.globalAlpha=.5+.4*Math.sin(t*4);path(`M${x-d} ${y}l-24 0l8-7m-8 7l8 7M${x+d} ${y}l24 0l-8-7m8 7l-8 7`,1);g.globalAlpha=1}
const reach=()=>Math.min(250,W*.32);
function glass(s){const x=W/2+Math.min(420,W/2-44),y=498;g.fillStyle=C.red;const h=74*s.trustV/100;if(h>1){const w=17+7*h/74;poly(x-17,y-4,x-w,y-4-h,x+w,y-4-h,x+17,y-4)}
 g.strokeStyle=C.cream;g.lineWidth=2.5;path(`M${x-27} ${y-88}L${x-19} ${y-1}L${x+19} ${y-1}L${x+27} ${y-88}`,1);g.lineWidth=2;path(`M${x-32} ${y-41}l-10 0`,1)}
// 성인 장면. SCENES에 넣은 그림을 마우스에 맞춰 움직입니다. 그림이 없으면 임시 도형을 그립니다.
const ready=src=>{const i=img(src);return i.complete&&i.naturalWidth?i:null};
function scene(s,t){const D=SCENES[s.scene],cx=W/2;g.fillStyle='#120f12';R(0,0,W,H);const f=Math.min(1,W/900),ox=cx-640*f;
 g.save();g.translate(ox,(1-f)*200);g.scale(f,f);
 if(D.frames&&D.frames.length){const im=ready(D.frames[Math.round(s.x*(D.frames.length-1))]);if(im){const h=510,w=h*im.naturalWidth/im.naturalHeight;g.drawImage(im,640-w/2,0,w,h)}}
 else if(D.layers&&D.layers.length)for(const l of D.layers){const im=ready(l.src);if(!im)continue;const q=l.lag||0,x=(s.x+(s.lag-s.x)*q-.5)*2,y=(s.y+(s.lagy-s.y)*q-.5)*2;g.save();g.translate(l.x+x*(l.mx||0),l.y-y*(l.my||0));g.rotate(x*(l.rot||0));g.drawImage(im,-l.w/2,-l.w*im.naturalHeight/im.naturalWidth/2,l.w,l.w*im.naturalHeight/im.naturalWidth);g.restore()}
 else{const X=v=>400+v*480,Y=v=>400-v*190,x=X(s.x),y=Y(s.y),q=1+Math.min(.35,Math.abs(s.vx)*.09);g.strokeStyle=C.cream;g.lineWidth=14;g.lineCap='round';g.beginPath();g.moveTo(x,y-50);g.quadraticCurveTo(x,y-110,X(s.lag),Y(s.lagy)-125);g.stroke();g.fillStyle=s.trust<35?'#6f86b8':s.trust<70?'#c98a5a':'#d9636b';el(x,y,62*q,62/q);
  g.fillStyle='#a9ab8f';g.font='16px Makcha,serif';g.textAlign='center';g.fillText('임시 그림',640,482)}
 g.restore();
 const m=s.mood,F=D.face,b=Math.min(170,W*.27),fx=W-b-18,fy=64;g.save();g.beginPath();g.rect(fx,fy,b,b);g.clip();g.fillStyle=C.wall;R(fx,fy,b,b);const im=F&&ready(m>.3&&F.좋음||m<-.3&&F.싫음||F.기본);
 if(im)g.drawImage(im,fx,fy,b,b);else{g.translate(fx+b/2,fy+b*.56);g.scale(b/215,b/215);if(BACK[s.scene])BACK[s.scene]();faceOf(s.scene,m,s.lx,s.ly,(t%4.3)<.13,s.talking,t);FRONT[s.scene]()}g.restore();
 g.strokeStyle=C.cream;g.lineWidth=2;g.strokeRect(fx,fy,b,b);
 glass(s);if(s.wary>0){g.fillStyle=`rgba(30,50,90,${s.wary/260})`;R(0,0,W,498)}if(s.hint)arrows(cx,300)}
function draw(s){const t=s.t;g.setTransform(k,0,0,k,0,0);const cx=W/2;
 g.fillStyle=C.wall;R(0,0,W,H);
 // 벽널
 g.fillStyle='#16403690';for(let x=cx%96-96;x<W;x+=96)R(x,0,3,H);R(0,372,W,6);
 // 창과 비, 지나가는 막차
 const ww=Math.min(330,W*.36),wx=Math.max(-ww*.42,cx-560),wy=78,wh=236;g.save();g.beginPath();g.rect(wx,wy,ww,wh);g.clip();g.fillStyle='#0f2b2a';R(wx,wy,ww,wh);
 g.fillStyle='#17393a';R(wx,wy+150,ww,90);g.fillStyle='#c9a65a';[.2,.62,.86].forEach((p,i)=>R(wx+ww*p,wy+126+i*8,5,5));
 if(s.train>0){const tx=wx+ww-(1-s.train)*(ww+900);g.fillStyle='#091614';R(tx,wy+112,900,84);g.fillStyle=C.cream;for(let i=0;i<14;i++)R(tx+18+i*63,wy+128,42,30)}
 g.strokeStyle='#eadfbe38';g.lineWidth=1.5;g.beginPath();drops.forEach(([a,b,v])=>{const y=wy+((b+(calm?0:t*v))%1)*(wh+30)-20,x=wx+a*ww;g.moveTo(x,y);g.lineTo(x-4,y+20)});g.stroke();g.restore();
 g.strokeStyle=C.dark;g.lineWidth=12;g.strokeRect(wx,wy,ww,wh);g.lineWidth=6;path(`M${wx+ww/2} ${wy}L${wx+ww/2} ${wy+wh}`,1);
 // 술 선반
 const sx=Math.min(cx+230,W-120);if(W>700){g.fillStyle=C.dark;R(sx,206,330,9);R(sx,322,330,9);const col=['#2d6656','#8f3a2c','#c9a65a','#3a4a44','#cbbf97'];for(let i=0;i<14;i++){const x=sx+14+(i%7)*45,y=i<7?206:322,h=54+(i*37%30),w=18+(i*13%9);g.fillStyle=col[(i*3)%5];R(x,y-h,w,h);R(x+w/2-4,y-h-17,8,18);g.fillStyle='#eadfbe66';if(i%3)R(x+3,y-h*.55,w-6,h*.24)}}
 // 등 다섯 개: 손님이 예민해질수록 하나씩 꺼집니다.
 const off=Math.floor(s.wary/20+.001);g.fillStyle=`rgba(234,223,190,${.13*(1-s.wary/130)*s.lamp})`;poly(cx-120,34,cx+120,34,cx+360,500,cx-360,500);
 guest(s,t);
 g.fillStyle=C.ink;R(cx-128,0,3,28);R(cx+125,0,3,28);g.fillStyle='#091512';R(cx-150,26,300,10);
 for(let i=0;i<5;i++){const x=cx-112+i*56,on=s.lamp&&i<5-off;g.fillStyle='#091512';R(x-7,34,14,9);g.fillStyle=on?'#f4e7b8':'#31483f';el(x,53,10,12)}
 // 카운터
 g.fillStyle='#27493d';R(0,498,W,12);g.fillStyle=C.ink;R(0,510,W,H-510);
 if(s.bar)glass(s);if(s.shake&&!s.dance)shaker(s);if(s.dance&&s.hint&&!s.scene)arrows(cx,300);if(s.scene)scene(s,t);
 if(s.fade>0){g.fillStyle=`rgba(11,26,23,${s.fade})`;R(0,0,W,H)}}
// 화면 좌표를 셰이커 좌표(0~1)로
function toShaker(px,py,big){const x=px/innerWidth*W,y=py/innerHeight*H;return big?[(x-W/2)/(2*reach())+.5,(430-y)/250]:[(x-W/2)/(2*reach())+.5,(478-y)/110]}
return{draw,toShaker,guest}})();
