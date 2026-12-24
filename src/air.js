// 비와 먼지. art.js가 매 프레임 부릅니다. 좌표는 1280x720 기준입니다.
const Air=(()=>{
let calm=false; // 게임 설정의 '화면 움직임'이 꺼졌을 때만 true
const rnd=(a,b)=>a+Math.random()*(b-a),hash=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)};
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};

/* ── 유리창 ── 물방울은 따로 둔 판에 쌓아 두고, 흘러내리는 방울이 지나간 자리를 닦습니다. */
const GW=400,GH=204,GS=2,[beads,b]=mk(GW*GS,GH*GS),[wet,wt]=mk(GW,GH);b.scale(GS,GS);
// 방울 하나: 바깥 풍경이 거꾸로 맺혀 위는 어둡고 아래가 밝습니다.
const [lens,l]=mk(48,48);{let q=l.createLinearGradient(0,4,0,44);q.addColorStop(0,'rgba(4,10,14,.85)');q.addColorStop(.55,'rgba(70,96,108,.55)');q.addColorStop(1,'rgba(206,226,228,.95)');l.fillStyle=q;l.beginPath();l.arc(24,24,20,0,7);l.fill();l.fillStyle='rgba(255,255,255,.9)';l.beginPath();l.ellipse(17,14,4,2.6,-.6,0,7);l.fill()}
const bead=(x,y,r,a=1)=>{b.globalAlpha=a;b.drawImage(lens,x-r,y-r*1.12,r*2,r*2.24);b.globalAlpha=1};
const one=()=>bead(rnd(0,GW),rnd(0,GH),Math.random()**4*2.3+.45,rnd(.45,.95));for(let i=0;i<430;i++)one();
const run=[];let nextRun=.4,lastT=0;
let age=0;function glassStep(t,dt){for(let n=dt*20;n>0;n--)if(Math.random()<n)one();
 // 오래된 방울은 조금씩 사라져서 양이 일정하게 유지됩니다. 흘러내린 자국도 천천히 마릅니다.
 b.globalCompositeOperation='destination-out';for(let n=dt*22;n>0;n--)if(Math.random()<n){b.beginPath();b.arc(rnd(0,GW),rnd(0,GH),6.5,0,7);b.fill()}b.globalCompositeOperation='source-over';
 if((age+=dt)>.25){age=0;wt.globalCompositeOperation='destination-out';wt.fillStyle='rgba(0,0,0,.035)';wt.fillRect(0,0,GW,GH);wt.globalCompositeOperation='source-over'}
 if((nextRun-=dt)<0&&run.length<12){nextRun=rnd(.3,1.2);run.push({x:rnd(6,GW-6),y:rnd(-4,GH*.5),r:rnd(1.9,3.3),v:0,go:rnd(8,30),hold:0,tr:0})}
 for(let i=run.length;i--;){const d=run[i];if(d.hold>0){d.hold-=dt;d.v*=.8}else{d.v+=(d.go-d.v)*dt*3;if(Math.random()<dt*.9){d.hold=rnd(.15,1.1);d.go=rnd(8,62)}} // 멈췄다가 미끄러집니다.
  const y=d.y;d.y+=d.v*dt;d.x+=Math.sin(d.y*.21+d.r*9)*d.v*dt*.12;b.globalCompositeOperation='destination-out';b.lineWidth=d.r*1.9;b.lineCap='round';b.beginPath();b.moveTo(d.x,y-1);b.lineTo(d.x,d.y);b.stroke();b.globalCompositeOperation='source-over';
  wt.strokeStyle='rgba(188,214,224,.5)';wt.lineCap='round';wt.lineWidth=d.r*1.1;wt.beginPath();wt.moveTo(d.x,y-1);wt.lineTo(d.x,d.y);wt.stroke();d.tr+=d.y-y;if(d.tr>5){d.tr=0;if(Math.random()<.65)bead(d.x+rnd(-.5,.5),y-d.r*1.6,rnd(.3,.85),.75);d.r-=.03}if(d.y>GH+6||d.r<.7)run.splice(i,1)}}
let soft=null;function softCity(im){if(soft)return soft;const[c,x]=mk(1000,562);if('filter'in x)x.filter='blur(2.6px) brightness(1.12) contrast(1.05)';x.drawImage(im,-6,-3,1012,568);return soft=c}
// 도시 그림 안의 불빛 자리(비율), 크기, 색
const LAMPS=[[.414,.715,30,'255,226,160'],[.594,.61,20,'255,110,70'],[.56,.70,24,'255,196,120'],[.69,.475,26,'255,140,100'],[.527,.382,12,'255,206,130'],[.67,.64,16,'255,214,150']];
/* g: 화면, L,T,w,h: 창 자리, cx,cy,cw: 도시 그림 자리, train: 막차를 그리는 함수 */
function rain(g,t,L,T,w,h,city,cx,cy,cw,train){const ch=cw*.5625,gust=Math.sin(t*.23)*.5+Math.sin(t*.61+1)*.3,slant=.16+gust*.09;
 if(city)g.drawImage(softCity(city),cx,cy,cw,ch);
 const fall=(n,seed,len,speed,wid,al)=>{g.lineWidth=wid;for(let k=0;k<3;k++){g.strokeStyle=`rgba(196,218,226,${al*(.45+k*.28)})`;g.beginPath();for(let i=k;i<n;i+=3){const c=hash(i+seed)*9+t*speed*(.85+hash(i*3+seed)*.3),f=c%1,x=L-20+hash(i*7.7+seed+Math.floor(c)*13.1)*(w+50),y=T-len+f*(h+len*2),q=len*(.7+hash(i*5+seed)*.6);g.moveTo(x-(y-T)*slant,y);g.lineTo(x-(y+q-T)*slant,y+q)}g.stroke()}};
 fall(120,1,8,1.15,.5,.15); // 먼 비
 g.save();g.globalCompositeOperation='screen';LAMPS.forEach(([x,y,r,c],i)=>{const X=cx+x*cw,Y=cy+y*ch,a=.34+.05*Math.sin(t*(1.3+i*.4)+i)+(i==1&&Math.sin(t*7.3)*Math.sin(t*3.1)>.72?-.2:0),q=g.createRadialGradient(X,Y,0,X,Y,r);q.addColorStop(0,`rgba(${c},${a})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(X-r,Y-r,r*2,r*2)});g.restore();
 train();
 fall(66,50,17,1.7,.8,.17);fall(22,90,34,2.5,1.25,.14); // 가까운 비
 let q=g.createLinearGradient(0,T+h*.5,0,T+h);q.addColorStop(0,'rgba(150,178,186,0)');q.addColorStop(1,'rgba(150,178,186,.17)');g.fillStyle=q;g.fillRect(L,T,w,h); // 아래에 깔리는 물안개
 for(let i=0;i<16;i++){const c=t*(2+hash(i)*1.6)+hash(i*9),f=c%1,x=L+hash(i*3.3+Math.floor(c)*7)*w;g.strokeStyle=`rgba(214,230,234,${.24*(1-f)})`;g.lineWidth=.8;g.beginPath();g.ellipse(x,T+h-2,1+f*4,.4+f*1.3,0,Math.PI,0);g.stroke()} // 창틀에 튀는 물
 if(!calm){const dt=Math.min(.05,Math.max(0,t-lastT));lastT=t;if(dt)glassStep(t,dt)}
 g.globalAlpha=.18;g.drawImage(wet,L,T,w,h);g.globalAlpha=.55;g.drawImage(beads,L,T,w,h);g.globalAlpha=.62;const zx=w/GW,zy=h/GH;run.forEach(d=>{const st=1+Math.min(.9,d.v*.018);g.drawImage(lens,L+(d.x-d.r)*zx,T+(d.y-d.r*st*1.3)*zy,d.r*2*zx,d.r*2.5*st*zy)});g.globalAlpha=1}

/* ── 먼지 ── 빛 속에 들어왔을 때만 보입니다. z는 0이 벽 쪽, 1이 눈앞입니다. */
const [spot,o]=mk(32,32);{const q=o.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'rgba(255,240,208,1)');q.addColorStop(.35,'rgba(255,228,176,.55)');q.addColorStop(1,'rgba(255,214,150,0)');o.fillStyle=q;o.fillRect(0,0,32,32)}
const dust=Array.from({length:150},(_,i)=>({x:rnd(180,1100),y:rnd(30,520),z:i%25==0?1:Math.random()*.9,p:rnd(0,6.28),w:rnd(.35,1.5),vx:0,vy:0}));let dl=0;
const cone=(x,y,cx,cy,sl)=>{const d=Math.abs(x-cx)/(30+Math.max(0,y-cy)*sl);return y<cy-6||d>1?0:(1-d*d)*Math.max(0,1-(y-cy)/620)};
function dustStep(s){const t=s.t,dt=Math.min(.05,Math.max(0,t-dl));dl=t;if(calm||!dt)return;const hx=640+(s.x-.5)*500,hy=440-s.y*110;
 for(const m of dust){const k=.45+m.z*.9,ax=Math.sin(t*.19+m.y*.011+m.p)*5+Math.sin(t*.47+m.p*3)*2.4,ay=Math.cos(t*.15+m.x*.009+m.p*2)*4+Math.sin(t*.39+m.p*5)*1.8+(Math.abs(m.x-640)<120?-2.6:1.7); // 등불 아래는 데워져 오르고 가장자리는 가라앉습니다.
  if(s.shake){const D=Math.hypot(m.x-hx,m.y-hy),f=Math.max(0,1-D/260);const e=Math.abs(s.vx)*f*dt;m.vx+=s.vx*330*f*dt+Math.sin(m.p*7+t*2)*60*e;m.vy+=-s.vy*220*f*dt+(Math.cos(m.p*5+t*1.7)*70-38)*e} // 손놀림에 휩쓸립니다.
  m.vx*=1-dt*.9;m.vy*=1-dt*.9;m.x+=(ax*k+m.vx)*dt;m.y+=(ay*k+m.vy)*dt;if(m.x<170)m.x=1110;if(m.x>1110)m.x=170;if(m.y<24)m.y=525;if(m.y>525)m.y=24}}
function motes(g,s,front){if(!front)dustStep(s);const t=s.t;g.save();g.globalCompositeOperation='screen';
 for(const m of dust){if(front!=m.z>.55)continue;const P=calm?0:s.px,x=m.x-P*(8+m.z*24),y=m.y,I=cone(x,y,640-P*8,42,.92)+(cone(x,y,211-P*8,42,.7)+cone(x,y,1069-P*8,42,.7))*.3*s.lampV;if(I<.02)continue;
  const tw=.5+.5*Math.sin(t*m.w+m.p),near=m.z>.95,r=near?7.5:1.2+m.z*2.1,a=near?.17:(.24+.76*tw*tw*tw)*(.55+m.z*.6);g.globalAlpha=Math.min(1,I*1.25*a*(1-s.wary/200));g.drawImage(spot,x-r,y-r,r*2,r*2)}g.restore()}
return{still(v){calm=v},rain,motes,dust,beads}})();
