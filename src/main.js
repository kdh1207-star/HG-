(()=>{
const $=q=>document.querySelector(q),KEY='makcha-1',rnd=a=>a[Math.random()*a.length|0],cl=(v,a=0,b=100)=>Math.max(a,Math.min(b,v)),wait=ms=>new Promise(r=>setTimeout(r,ms*G.speed));
const G={speed:1};window.__makcha=G;
let mem={};const store={get(k){try{return JSON.parse(localStorage.getItem(KEY+k))}catch{return mem[k]??null}},set(k,v){mem[k]=v;try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch{}}};
const fresh=()=>({night:0,idx:0,money:0,facts:[],clues:[],items:[],known:[],bond:{}});
let P=fresh(),meta=Object.assign({ends:[],best:0,vol:.6,fast:false,taught:false,adult:false,still:false},store.get('meta')||{});
const saveMeta=()=>store.set('meta',meta),save=()=>store.set('run',P);

// 화면 상태. art.js가 매 프레임 읽습니다.
const V={t:0,guest:null,show:0,goal:0,gx:0,mood:0,moodTo:0,lean:0,lx:0,ly:0,talking:false,trust:0,trustV:0,wary:0,x:.5,y:0,vx:0,vy:0,tx:.5,ty:0,shake:false,bar:false,hint:false,train:0,fade:0,lamp:1,own:{},dance:false,scene:null,lampV:1,px:0,mx:0,focus:0,pick:false,hov:-1,lag:.5,lagv:0,lagy:0,lagyv:0,
 ang:0,angv:0,frost:0,hits:0,hitp:0,hitx:0,hity:0,pour:false,tilt:0,tiltv:0,tiltTo:0,flow:0,land:0,fill:0,left:1,mark:.6,tol:.06,over:0,drink:'gin'};G.V=V;

/* ── 셰이커 판정 ── */
let K=null,held=false;
const level=v=>v<.12?0:v<.8?1:v<1.7?2:3;
function measure(h,n){let d=0,lo=1,hi=0;for(let i=Math.max(0,h.length-n);i<h.length;i++){const p=h[i];if(i)d+=Math.abs(p-h[i-1]);lo=Math.min(lo,p);hi=Math.max(hi,p)}return{sp:d/(n/60),amp:Math.max(0,hi-lo)}}
function judge(){const{sp}=measure(K.hand,90),amp=measure(K.ball,90).amp,now=measure(K.hand,24).sp,l=level(sp);
 if(l!=K.lv){if(K.t=='step'&&l-K.lv>1){V.wary=cl(V.wary+9);V.moodTo=-1}K.lv=l;K.since=0}else K.since+=.5;
 if(now<.12){K.still+=.5;if(K.still>=.5)K.run=0}else{K.still=0;K.run+=.5}
 let t=K.t;if(t=='all')t=V.trust<35?'slow':V.trust<70?'rest':'wide';
 if(t=='rest'){if(!K.run)return K.moved&&K.still<=2?1:null;K.moved=true;return K.run<=4?1:K.run<=6?0:-1}
 if(!l)return null;
 if(t=='slow')return l==1?1:l==2?0:-1;
 if(t=='step'){const w=V.trust<35?1:V.trust<70?2:3;return l==w?1:l>w?-1:0}
 if(t=='vary')return K.since<5?1:K.since<8?0:-1;
 return amp>.55?1:amp>.35?0:-1}
function beat(){if(!K||K.over)return;K.time+=.5;const r=judge(),hard=(1+K.hard*.1)*(P.items.includes('ice')?.75:1),off=Math.floor(V.wary/20);
 if(r===null){V.wary=cl(V.wary-2);V.trust=cl(V.trust-.3);V.moodTo=0}
 else if(r>0){V.trust=cl(V.trust+2.1);V.wary=cl(V.wary-.9);V.moodTo=V.trust>70?1:.6}
 else if(r<0){V.wary=cl(V.wary+3.4*hard);V.moodTo=V.wary>60?-1:-.6}else{V.trust=cl(V.trust+.5);V.moodTo=0}
 if(Math.floor(V.wary/20)>off)Sound.bulb();
 // 장면에서 표정이 막 바뀌면 그 반응의 말을 합니다
 const pk=V.scene&&Stage.packs[V.scene],M=pk&&Mood.now(pk),turn=pk&&Mood.turned(pk);if(turn&&turn.say.length&&K.time-K.said>=2){K.said=K.time;line(rnd(turn.say),K.name)}
 if(r&&K.time-K.said>=4.5){K.said=K.time;const T=K.lines||(V.dance?MOVE:TEMPER)[K.t=='all'?rnd(['slow','rest','wide']):K.t];line(rnd(M&&M.say.length?M.say:r>0?T.good:T.bad),K.name)}
 if(V.trust>=50&&K.pourBtn)K.pourBtn.disabled=false;
 if(V.wary>=100)K.end('left');else if(V.trust>=100)K.end('full')}
G.beat=beat;
// 손을 따라가는 셰이커. 초당 60번 부르고, 안에서 두 번 나눠 계산합니다.
// 빠르게 따라붙되 끝에서 살짝 출렁이게 해서 손맛을 냅니다. 손님이 예민해지면 조금 무거워집니다.
function step(){
 if(!V.shake)return;const k=(P.items.includes('silver')?3000:2200)-V.wary*8;Stage.follow(V,k);
 // 기울기: 움직이는 쪽으로 눕고, 방향을 꺾으면 출렁입니다.
 const to=cl(V.vx*.085+(V.x-.5)*.16,-.62,.62);V.angv+=((to-V.ang)*520-V.angv*24)/60;V.ang=cl(V.ang+V.angv/60,-.8,.8);
 if(!K)return;K.hand.push(V.tx+V.ty*.35);K.ball.push(V.x);if(K.hand.length>120){K.hand.shift();K.ball.shift()}
 // 가로든 세로든 방향을 꺾는 순간 얼음이 벽에 부딪힙니다.
 const knock=(v,d,pk)=>{const s=Math.sign(v);K[pk]=Math.max(K[pk],Math.abs(v));if(s&&s!=K[d]&&Math.abs(v)>.12){const f=K[d]?cl(K[pk]/3.2,0,1):0;K[d]=s;K[pk]=0;return f}return 0};
 const f=Math.max(knock(V.vx,'dir','peak'),knock(V.vy*.6,'diry','peaky'));
 if(f>.05&&!V.dance&&V.t-K.hit>.05){K.hit=V.t;V.hits++;V.hitp=f;V.hitx=-Math.sign(V.vx);V.hity=Math.sign(V.vy);Sound.ice(f);if(held&&navigator.vibrate)try{navigator.vibrate(4+f*9|0)}catch{}}}
G.step=step;
/* ── 따르기 ──
   기울인 만큼 흐릅니다. 조금 기울이면 가늘게, 많이 기울이면 콸콸 나옵니다.
   줄기가 잔에 닿기까지 시간이 걸려서, 세우고 나서도 조금 더 찹니다. */
const POUR={gin:.68,rum:.56,whisky:.38,herb:.46},FULL=1.3; // 술마다 알맞은 양(잔 높이의 비율), 셰이커에 든 양
let drops=[];
function pourStep(){if(!V.pour)return;
 V.tiltv+=((V.tiltTo-V.tilt)*420-V.tiltv*34)/60;V.tilt=cl(V.tilt+V.tiltv/60,0,1);
 const th=.42+.2*(1-V.left/FULL),f=V.tilt>th&&V.left>0?Math.min(1,(V.tilt-th)/(1-.42))**1.35*.72:0;
 V.flow=f;V.left=Math.max(0,V.left-f/60);drops.push(f/60);const n=drops.length>9?drops.shift():0;V.land=n*60;V.fill+=n;
 if(V.fill>1){V.over+=V.fill-1;V.fill=1;if(V.over>.015&&!V.spilt){V.spilt=true;V.moodTo=-1;V.wary=cl(V.wary+15);Sound.bulb()}}
 if(V.giveBtn)V.giveBtn.disabled=V.fill<.04||f>0||V.land>0}
G.pourStep=pourStep;

/* ── 화면 순환 ── */
addEventListener('pointermove',e=>{if(e.pointerType!='touch'&&!V.shake&&!V.pour)V.mx=(e.clientX/innerWidth-.5)*2});
const noMouse=matchMedia('(hover:none)').matches; // 휴대폰은 마우스가 없으니 천천히 저절로 움직입니다.
let last=0,pa=0,ba=0;const keys=new Set();
function frame(n){if(Editor.on){last=n;requestAnimationFrame(frame);return}const dt=Math.min(.1,(n-last)/1000||0);last=n;V.t+=dt;const paused=!$('#page').hidden;
 if(!paused&&!G.manual){pa+=dt;while(pa>=1/60){pa-=1/60;if(V.pour){if(keys.has('ArrowRight')||keys.has('ArrowDown'))V.tiltTo=cl(V.tiltTo+.014,0,1);else if(!held)V.tiltTo=Math.max(0,V.tiltTo-.09);pourStep()}if(V.shake&&keys.size){V.tx=cl(V.tx+((keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0))*.028,0,1);V.ty=cl(V.ty+((keys.has('ArrowUp')?1:0)-(keys.has('ArrowDown')?1:0))*.028,0,1)}step()}ba+=dt;if(ba>=.5){ba-=.5;beat()}}
 V.sx=V.x+(V.shake?V.vx*pa:0);V.sy=V.y+(V.shake?V.vy*pa:0); // 화면 주사율이 높아도 매끄럽게
 Sound.slosh(V.shake&&!V.dance&&!paused?Math.min(1,Math.hypot(V.vx,V.vy)/4):0);Sound.stream(V.pour&&!paused?V.land:0,V.fill);
 const e=(a,b,r)=>a+(b-a)*Math.min(1,dt*r);V.show=e(V.show,V.goal,3.2);V.gx=e(V.gx,0,2.6);V.mood=e(V.mood,V.moodTo,6);V.trustV=e(V.trustV,V.trust,5);V.frost=e(V.frost,(V.shake||V.pour)&&!V.dance?V.trust/100:0,V.shake?5:1.5);
 V.lean=e(V.lean,V.shake?(V.x-.5)*(V.dance?2.4:1.2):0,V.dance?12:4);V.lx=e(V.lx,V.shake?(V.x-.5)*2:V.pour?.8:Math.sin(V.t*.4)*.3,8);V.ly=e(V.ly,V.shake?1-V.y*.8:V.pour?.9:0,8);if(V.train>0)V.train=Math.max(0,V.train-dt/6);
 V.lampV=e(V.lampV,V.lamp,1.8);if(!V.shake&&!V.pour)V.px=e(V.px,V.mx+Math.sin(V.t*.35)*(noMouse?.7:.1),1.8);V.focus=e(V.focus,V.shake||V.pour?1:0,2.2);/* 손으로 움직이는 동안 배경은 멈춥니다. */V.title=!$('#title').hidden;stat();V.own.silver=P.items.includes('silver');Art.draw(V);requestAnimationFrame(frame)}
// 테이블 아래 왼쪽 칸
let sk='';function stat(){const g=V.goal?V.guest:null,b=g?P.bond[g]||0:0,off=Math.floor(V.wary/20),key=[g,b,off].join();if(key==sk)return;sk=key;$('#stat').classList.toggle('none',!g||!BOND[g]);$('#gname').textContent=g?GUESTS[g].n:'';$('#grel').textContent=g&&BOND[g]?REL[rel(g)]:'';$('#aff').style.width=b+'%';[...$('#lamps').children].forEach((x,i)=>x.classList.toggle('x',i>=5-off))}
const cv=$('#scene');
// 누른 자리에서 그대로 끌립니다. 끝에 닿은 뒤에도 손을 되돌리면 곧바로 따라 돌아옵니다.
let grab=[0,0];const at=e=>V.pour?(([x,y])=>[(x+y*.55)/210,0])(Art.toWorld(e.clientX,e.clientY)):V.scene?Art.toScene(e.clientX,e.clientY):Art.toShaker(e.clientX,e.clientY,V.dance);
const take=e=>{const[a,b]=at(e);grab=V.pour?[V.tiltTo-a,0]:[V.tx-a,V.ty-b]};
const aim=e=>{const[a,b]=at(e);if(V.pour){V.tiltTo=cl(a+grab[0],0,1);grab[0]=V.tiltTo-a}else{V.tx=cl(a+grab[0],0,1);V.ty=cl(b+grab[1],0,1);grab=[V.tx-a,V.ty-b]}};
cv.addEventListener('pointerdown',e=>{Sound.start();if(V.shake||V.pour){held=true;V.hint=false;try{cv.setPointerCapture(e.pointerId)}catch{}take(e)}else if(V.pick){const i=Art.hitBottle(e.clientX,e.clientY);if(i>=0)$('#opts').children[i].click()}else advance()});
cv.addEventListener('pointermove',e=>{if(held&&(V.shake||V.pour))aim(e);if(V.pick){V.hov=Art.hitBottle(e.clientX,e.clientY)}cv.style.cursor=V.shake||V.pour?held?'grabbing':'grab':V.pick&&V.hov>=0?'pointer':'default'});['pointerup','pointercancel'].forEach(k=>cv.addEventListener(k,()=>held=false));
addEventListener('keydown',e=>{if(Editor.on)return;Sound.start();if(e.key=='Escape'){if(!$('#page').hidden)closePage&&closePage();else if(!$('#corner').hidden)settings();return}
 if(e.key.startsWith('Arrow')&&(V.shake||V.pour)){keys.add(e.key);V.hint=false;e.preventDefault()}
 if((e.key==' '||e.key=='Enter')&&!V.shake&&!V.pour&&document.activeElement.tagName!='BUTTON'){e.preventDefault();advance()}});
addEventListener('keyup',e=>keys.delete(e.key));addEventListener('blur',()=>{keys.clear();held=false});

/* ── 글 ── */
let adv=null,typing=null;
function advance(){if(typing)typing();else if(adv){const a=adv;adv=null;a()}}G.advance=advance;
function line(t,who=''){$('#who').textContent=who;const el=$('#line');clearInterval(line.i);V.talking=!!who;let n=0;const done=()=>{clearInterval(line.i);el.textContent=t;typing=null;V.talking=false};
 if(meta.fast||G.speed<1){done();return}el.textContent='';line.i=setInterval(()=>{el.textContent=t.slice(0,++n);if(n>=t.length)done()},32);typing=done}
async function say(lines,who=''){for(const t of[].concat(lines)){line(t,who);await new Promise(r=>adv=r);Sound.tap()}}
function choose(list){return new Promise(r=>{const o=$('#opts');o.replaceChildren(...list.map(c=>{const b=document.createElement('button');b.textContent=c.t;if(c.d){const s=document.createElement('small');s.textContent=c.d;b.append(s)}b.disabled=!!c.off;b.onclick=()=>{Sound.start();Sound.tap();if(c.keep){c.keep(b);return}o.replaceChildren();r(c.v)};c.ref&&c.ref(b);return b}))})}
async function card(h,lines,go=true){const c=$('#card');c.replaceChildren();c.hidden=false;if(h){const e=document.createElement('h2');e.textContent=h;c.append(e)}
 for(const t of lines){const p=document.createElement('p');p.textContent=t;c.append(p);await new Promise(r=>{c.onclick=()=>{Sound.start();r()};cardNext=r});}cardNext=null;c.hidden=!go?false:true}
let cardNext=null;addEventListener('keydown',e=>{if((e.key==' '||e.key=='Enter')&&cardNext&&!$('#card').hidden){e.preventDefault();cardNext()}});G.card=()=>cardNext&&cardNext();
const won=n=>n.toLocaleString('ko-KR')+'원';
function hud(txt){$('#night').textContent=txt;$('#cash').textContent=won(P.money)}
function learn(kind,ids){let n=0;[].concat(ids).forEach(i=>{if(!P[kind].includes(i)){P[kind].push(i);n++}});if(n){$('#bNote').classList.add('new');Sound.found()}return n}

/* ── 수첩과 설정 ── */
let closePage=null;
function page(build){return new Promise(r=>{const pg=$('#page'),sh=$('#sheet'),prev=document.activeElement;sh.replaceChildren();closePage=v=>{pg.hidden=true;closePage=null;prev&&prev.focus&&prev.focus();r(v)};build(sh,closePage);pg.hidden=false;const b=sh.querySelector('button,input');b&&b.focus();held=false;keys.clear()})}
$('#page').addEventListener('pointerdown',e=>{if(e.target.id=='page'&&closePage)closePage()});
const mk=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e};
const btn=(t,f)=>{const b=mk('button',t);b.onclick=()=>{Sound.start();Sound.tap();f()};return b};
function note(pick){return page((s,close)=>{const h=(t,items,cls)=>{if(!items.length)return;s.append(mk('h3',t));const u=mk('ul');items.forEach(i=>u.append(mk('li',i,cls)));s.append(u)};
 if(pick){s.append(mk('h3',`“${pick}”`),mk('h3','무엇과 어긋나나'));const d=mk('div','', 'pick');P.facts.forEach(f=>d.append(btn(FACTS[f],()=>close(f))));s.append(d)}
 else{$('#bNote').classList.remove('new');h('들은 것',P.facts.map(f=>FACTS[f]));h('알아낸 것',P.clues.map(c=>CLUES[c]),'c');h('손님',Object.keys(BOND).filter(g=>P.known.includes(g)||g in P.bond).map(g=>`${GUESTS[g].n}, ${GUESTS[g].job}, ${AGE[g]}세. ${REL[rel(g)]} ${'●'.repeat(rel(g))}${'○'.repeat(3-rel(g))}${P.known.includes(g)?` ${TEMPER[GUESTS[g].t].n}.`:''}`));
  h('메모',['셰이커에 서리가 차오르면 마음이 열린다. 반을 넘으면 따라도 된다.','잔에는 금까지만 따른다. 술마다 금이 다르다.','등은 다섯 개. 다 꺼지면 손님은 일어난다.','손을 멈추면 등이 다시 켜진다.'])}
 const f=mk('footer');f.append(btn(pick?'그만둔다':'덮는다',()=>close(null)));s.append(f)})}
function settings(){return page((s,close)=>{const l=mk('label'),r=mk('input');r.type='range';r.min=0;r.max=1;r.step=.05;r.value=meta.vol;r.oninput=()=>{meta.vol=+r.value;Sound.set(meta.vol);saveMeta()};l.append(mk('span','소리'),r);
 const q=btn('',()=>{meta.fast=!meta.fast;saveMeta();lab()}),lab=()=>q.textContent=meta.fast?'글자를 한 번에 띄움':'글자를 천천히 띄움';lab();s.append(l,q);
 const mo=btn('',()=>{meta.still=!meta.still;Art.still(meta.still);saveMeta();ml()}),ml=()=>mo.textContent=meta.still?'화면 움직임 꺼짐':'화면 움직임 켜짐';ml();s.append(mo);
 const ad=btn('',()=>{if(meta.adult){meta.adult=false;saveMeta();al();return}close();page((s2,c2)=>{s2.append(mk('p','성인 장면은 만 19세 이상만 볼 수 있다.'));const ft=mk('footer');ft.append(btn('만 19세 이상이다',()=>{meta.adult=true;saveMeta();c2()}),btn('아니다',()=>c2()));s2.append(ft)})}),al=()=>ad.textContent=meta.adult?'성인 장면 켜짐':'성인 장면 꺼짐';al();s.append(ad);
 if(document.fullscreenEnabled)s.append(btn('전체 화면',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})));
 const f=mk('footer');f.append(btn('닫는다',()=>close()));if($('#title').hidden){f.append(btn('처음 화면으로',()=>location.reload()));s.append(mk('h3','손님이 떠날 때마다 저장된다.'))}s.append(f)})}
$('#bNote').onclick=()=>note();$('#bSet').onclick=()=>settings();

/* ── 관계 ── */
const rel=g=>REL_AT.filter(a=>(P.bond[g]||0)>=a).length-1;G.rel=rel;
async function bump(g,n){const a=rel(g);P.bond[g]=cl((P.bond[g]||0)+n);const b=rel(g);if(b>a){Sound.found();$('#bNote').classList.add('new');await say(`${GUESTS[g].n}. 이제 ${REL[b]}${b==1?'이다.':'다.'}`)}}

/* ── 한 손님 ── */
async function enter(id){Object.assign(V,{guest:id,show:0,goal:1,gx:-50,trust:0,trustV:0,wary:0,mood:0,moodTo:0,bar:true,fill:0,over:0,spilt:false});await wait(900)}
async function leave(){V.goal=0;V.shake=V.dance=false;V.scene=null;await wait(700);V.guest=null;V.bar=false;V.wary=0;V.trust=0;V.fill=V.over=0;line('')}
async function serve(v,hard,type){const G0=GUESTS[v.g],name=v.name||G0.n;
 await say(v.order.slice(0,-1),name);line(v.order.at(-1),name);
 V.pick=true;const b=await choose(Object.entries(BASES).map(([k,x])=>({t:x.n,d:x.d,v:k}))),right=v.base=='any'||b==v.base;
 V.pick=false;V.hov=-1;if(right){V.trust=18;V.moodTo=.6}else if(!P.items.includes('label')){V.wary=20;V.moodTo=-.5;Sound.bulb()}
 line(right?'고개를 끄덕인다.':'병을 한 번 더 본다.');
 const how=await play({t:type||G0.t,name,hard,ask:v.ask,done:'따른다',first:meta.taught?'':'셰이커를 잡고 흔든다.'});meta.taught=true;saveMeta();
 if(how=='left'){line('손님이 일어선다.');V.moodTo=-1;Sound.no();await wait(1100);await leave();return{how,tip:0}}
 const got=await pour(b,hard);V.wary=0;
 line({good:'금에 딱 맞았다.',ok:'얼추 맞았다.',short:'조금 모자라다.',much:'조금 많다.',spill:'잔이 넘쳤다.'}[got]);await wait(1000);
 const tip=Math.max(1000,(how=='full'?10000:5000)+(right?3000:0)+{good:4000,ok:1000,short:-2000,much:-2000,spill:-4000}[got]);P.money+=tip;if(how=='full'&&!P.known.includes(v.g)&&TEMPER[G0.t])P.known.push(v.g);$('#cash').textContent=won(P.money);V.moodTo=got=='spill'?-.6:got=='good'?1:how=='full'?.6:.2;return{how,tip,got}}
// 잔에 따르기. 결과: good 딱 맞음, ok 비슷함, short 모자람, much 많음, spill 넘침
async function pour(b,hard){Object.assign(V,{pour:true,tilt:0,tiltv:0,tiltTo:0,flow:0,land:0,fill:0,left:FULL,over:0,spilt:false,drink:b,mark:POUR[b],tol:.06-hard*.005,hint:!meta.poured});drops=[];held=false;
 line(meta.poured?'금까지 따른다.':'누른 채 오른쪽으로 기울인다. 금까지만 따른다.');
 await new Promise(r=>choose([{t:'건넨다',off:true,ref:x=>V.giveBtn=x,keep(){r()}}]));meta.poured=true;saveMeta();
 V.pour=V.hint=false;V.giveBtn=null;held=false;V.flow=V.land=0;$('#opts').replaceChildren();
 const d=V.fill-V.mark,a=Math.abs(d);return V.spilt?'spill':a<=V.tol?(Sound.found(),'good'):a<=V.tol*2.3?'ok':d<0?'short':'much'}
// 마우스로 직접 움직이는 부분. 술, 춤, 성인 장면이 모두 이것을 씁니다. 결과: full(끝까지), part(중간에 마침), left(상대가 멈춤)
async function play({t,name,hard=0,ask,done,first,lines}){
 const y0=V.scene?.5:0;Object.assign(V,{shake:true,x:.5,y:y0,tx:.5,ty:y0,vx:0,vy:0,ang:0,angv:0,lag:.5,lagv:0,lagy:y0,lagyv:0,hint:!!first});if(first)line(first);
 let asks=!ask?0:P.items.includes('ear')?2:1;
 const how=await new Promise(res=>{K={t,name,hard,lines,hand:[],ball:[],lv:0,since:0,still:0,run:0,moved:false,time:0,said:0,dir:0,peak:0,diry:0,peaky:0,hit:-1,end(r){if(K.over)return;K.over=true;res(r)}};G.K=K;
  choose([...(ask?[{t:'묻는다',keep(b){if(!asks)return;asks--;K.said=K.time+1.5;line(ask,name);V.trust=cl(V.trust+2);if(!asks)b.disabled=true}}]:[]),{t:done,off:true,ref:b=>K.pourBtn=b,keep(){K.end('part')}}])});
 K=null;V.shake=false;held=false;$('#opts').replaceChildren();return how}
async function visit(v,hard){await enter(v.g);const n=GUESTS[v.g].n;if(rel(v.g))await say(BOND[v.g].greet[rel(v.g)-1],n);
 const{how,got}=await serve(v,hard);if(how=='left'){await bump(v.g,-10);return}
 await say(v.talk,n);learn('facts',v.fact);if(how=='full')await say(v.full,n);
 for(;;){line(v.say,n);const c=await choose([{t:'넘어간다',v:0},{t:'짚는다',v:1}]);let ok=false;
  if(c){const f=await note(v.say);if(!f)continue;ok=v.lie===f;V.moodTo=ok?.1:-1;if(!ok)Sound.no();await say(ok?v.hit:v.miss,n)}
  else{ok=!v.lie;V.moodTo=ok?.8:0;await say(v.pass,n)}
  if(ok){learn('clues',v.clue);await say(CLUES[v.clue])}await bump(v.g,(how=='full'?30:15)+(ok?10:0)+(got=='good'?5:got=='spill'?-5:0));break}
 await leave()}

/* ── 문 닫은 뒤 ── */
async function afterhours(){const gs=Object.keys(BOND).filter(g=>rel(g)>0).sort((a,b)=>P.bond[b]-P.bond[a]);if(!gs.length)return;V.lamp=.35;line('간판을 껐다. 누구를 붙잡을까.');
 const g=await choose([...gs.map(g=>({t:GUESTS[g].n,d:REL[rel(g)],v:g})),{t:'혼자 정리한다',v:null}]);if(!g){V.lamp=1;line('');return}
 const n=GUESTS[g].n,lv=rel(g),B=BOND[g];await enter(g);V.lamp=.6;
 if(lv<3)await say(B.after[lv-1],n);
 else{await say(B.invite.slice(0,-1),n);line(B.invite.at(-1),n);const c=await choose([{t:'함께 있는다',v:1},{t:'오늘은 보낸다',v:0}]);if(!c){await say(B.bye,n);await leave();V.lamp=1;return}if(await scene(g)){await leave();V.lamp=1;return}}
 V.dance=true;const how=await play({t:GUESTS[g].t,name:n,done:'여기까지',first:'손을 잡고 천천히 움직인다.'});V.dance=false;V.wary=0;
 if(how=='left'){V.moodTo=-.6;Sound.no();await say('오늘은 이만 갈게.'.replace('갈게',{miran:'갈게요',jaeha:'갈게요',ian:'가겠습니다'}[g]||'갈게'),n);await bump(g,-8)}
 else{V.moodTo=1;await say(how=='full'?'한참을 그러고 있었다.':'손을 놓았다. 아직 따뜻했다.');await bump(g,how=='full'?20:10)}
 await leave();V.lamp=1}
// 성인 장면을 꺼 두면 false를 돌려주고 춤으로 이어집니다.
async function scene(g){if(!meta.adult)return false;const n=GUESTS[g].n;show(true);await Stage.load(g);V.scene=g;V.dance=true;
 const how=await play({t:GUESTS[g].t,name:n,done:'여기까지',first:'누른 채 움직인다.',lines:SCENES[g].lines});V.dance=false;
 line(how=='left'?'손을 멈췄다. 서두르지 않기로 했다.':'창밖이 밝아 올 때까지 간판을 켜지 않았다.');await new Promise(r=>adv=r);V.scene=null;await bump(g,how=='left'?-5:10);return true}

/* ── 밤 ── */
function show(on){$('#panel').hidden=$('#hud').hidden=$('#corner').hidden=$('#talk').hidden=!on;$('#title').hidden=true}
async function shop(){const left=Object.entries(ITEMS).filter(([k])=>!P.items.includes(k));if(!left.length)return;V.lamp=.35;line('손님이 다 갔다. 새벽 시장이 열려 있다.');
 const c=await choose([...left.map(([k,i])=>({t:i.n,d:`${i.d}. ${won(i.p)}`,v:k,off:P.money<i.p})),{t:'그냥 닫는다',v:null}]);if(c){P.money-=ITEMS[c].p;P.items.push(c)}V.lamp=1;line('')}
async function story(){
 if(P.night==0&&P.idx==0){await card('',OPENING);learn('facts',['stop','left'])}
 show(true);
 for(;P.night<5;){const vs=VISITS[P.night],lab=()=>hud(`${NIGHTS[P.night]}  ${'●'.repeat(vs.length-P.idx)}${'○'.repeat(P.idx)}`);
  if(P.idx==0){V.train=1;Sound.train();await card(NIGHTS[P.night],[P.night?'비가 그치지 않는다.':'비가 온다. 막차가 막 떠났다.']);
   const heard=VISITS.slice(0,P.night).flat().flatMap(v=>v.fact).filter(f=>!P.facts.includes(f));if(heard.length){line('어제 놓친 이야기를 옆자리에서 흘려들었다.');learn('facts',heard);await say('어제 놓친 이야기를 옆자리에서 흘려들었다.')}}
  while(P.idx<vs.length){lab();save();await visit(vs[P.idx],P.night);P.idx++}
  lab();save();if(P.night<4)await shop();await afterhours();P.night++;P.idx=0;if(P.night<5)save()}
 P.night=5;save();await finale()}
async function finale(){show(true);hud('막차가 떠난 뒤');let e=P.clues.length>=9?'open':P.clues.length>=6?'letter':'close';
 if(e=='open'){V.train=1;Sound.train();line('문이 열린다. 약속한 손님은 더 없는데.');await wait(1600);await enter('hanseo');const r=await serve(FINAL,1);if(r.how=='left')e='letter';else{await say(FINAL.talk,'한서');const c=await choose([{t:'다들 기다렸다고 말한다',v:1},{t:'잔을 하나 더 꺼낸다',v:2}]);await say(c==1?['…알아요. 노래 들었어요.']:['왼쪽 선반, 두 번째 병이요. 아직 거기 있네.'],'한서');await leave()}}
 if(!meta.ends.includes(e))meta.ends.push(e);saveMeta();store.set('run',null);show(false);
 const near=Object.keys(BOND).filter(g=>rel(g)==3).sort((a,b)=>P.bond[b]-P.bond[a]).map(g=>BOND[g].end);
 await card(ENDINGS[e].n,[...ENDINGS[e].t,...near.slice(0,2),`알아낸 것 ${P.clues.length} / ${Object.keys(CLUES).length}`]);location.reload()}
async function endless(){P=Object.assign(fresh(),{items:['ear']});show(true);let n=0,lost=0,prev='';const gs=['rina','dokyung','miran','seonju','jaeha','ian'];
 while(lost<3){hud(`${n}잔  ${'○'.repeat(lost)}${'●'.repeat(3-lost)}`);let g;do g=rnd(gs);while(g==prev);prev=g;const base=rnd(Object.keys(BASES)),t=rnd(Object.keys(TEMPER));await enter(g);const r=await serve({g,base,order:[rnd(RANDOM_ORDER[base])],ask:RANDOM_HINT[t]},Math.min(6,n/4),t);if(r.how=='left')lost++;else{n++;await say(r.how=='full'?'잘 마셨어.':'…그래, 잘 마셨어.',GUESTS[g].n);await leave()}}
 const best=n>meta.best;if(best)meta.best=n;saveMeta();show(false);await card(`${n}잔`,[best?'가장 긴 밤이었다.':`가장 길었던 밤은 ${meta.best}잔.`]);location.reload()}

/* ── 처음 화면 ── */
async function grown(){if(meta.adult)return true;const y=await page((s,c)=>{s.append(mk('p','성인 장면을 만들고 시험하는 곳이다. 만 19세 이상만 쓸 수 있다.'));const f=mk('footer');f.append(btn('만 19세 이상이다',()=>c(true)),btn('아니다',()=>c(false)));s.append(f)});if(y){meta.adult=true;saveMeta()}return y}
async function makeScene(){if(await grown())await Editor.open(Object.keys(SCENES).map(g=>[g,GUESTS[g].n]))}
// 만드는 중에만: 관계를 쌓지 않고 장면만 봅니다. 기록은 건드리지 않습니다
async function tryScene(){if(!await grown())return;const gs=[];for(const g of Object.keys(SCENES))if(await Stage.load(g))gs.push(g);
 const g=gs.length<2?gs[0]:await page((s,c)=>{s.append(mk('p','누구의 장면을 볼까.'));const f=mk('footer');f.append(...gs.map(g=>btn(GUESTS[g].n,()=>c(g))));s.append(f)});
 if(!g){page((s,c)=>{s.append(mk('p','넣어 둔 장면이 없다.'));const f=mk('footer');f.append(btn('닫는다',()=>c()));s.append(f)});return}
 P=fresh();P.bond[g]=100;$('#title').hidden=true;hud('시험');await enter(g);await scene(g);location.reload()}
function title(){const r=store.get('run'),m=$('#menu'),go=f=>()=>{$('#title').hidden=true;f()};
 const items=[];if(r&&r.night!=null)items.push(btn('이어서',go(()=>{P=Object.assign(fresh(),r);P.night>=5?finale():story()})));
 items.push(btn(r?'새로 시작':'문을 연다',()=>{const f=go(()=>{P=fresh();save();story()});if(!r)return f();page((s,close)=>{s.append(mk('p','지금까지의 기록이 지워진다.'));const ft=mk('footer');ft.append(btn('지우고 시작한다',()=>{close();f()}),btn('그만둔다',()=>close()));s.append(ft)})}));
 if(meta.ends.length)items.push(btn('끝없는 밤',go(endless)));items.push(btn('설정',()=>settings()));if(MAKING)items.push(btn('장면 편집기',makeScene),btn('장면 바로 보기',tryScene));m.replaceChildren(...items);
 if(meta.ends.length){const p=mk('p',`본 결말 ${meta.ends.map(e=>ENDINGS[e].n).join(', ')} (${meta.ends.length}/3)`);p.style.cssText='width:100%;font-size:16px;color:var(--dim)';m.append(p)}}
G.P=()=>P;G.meta=meta;Sound.set(meta.vol);Art.still(meta.still);title();requestAnimationFrame(frame);
})();
