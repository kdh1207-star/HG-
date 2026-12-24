// 자동 플레이로 처음부터 끝까지 확인한다. 실행: node test/play.js
const {chromium}=require('playwright'),path=require('path');
const url='file://'+path.join(__dirname,'../dist/index.html');
function bot(mode){ // 페이지 안에서 실행
 const G=window.__makcha;G.speed=.01;G.manual=true;const V=G.V,log=window.__log=[];let ph=0,busy=false;
 const hands={slow:()=>[.3,.35],step:()=>V.trust<35?[.3,.35]:V.trust<70?[.75,.4]:[1.5,.45],vary:t=>t%8<4?[.3,.35]:[.8,.38],wide:()=>[.7,.46],rest:t=>t%4.5<3.2?[.8,.35]:[0,0]};
 const temper=()=>{let t=G.K.t;if(t=='all')t=V.trust<35?'slow':V.trust<70?'rest':'wide';return t};
 const all=VISITS.flat();
 window.__iv=setInterval(()=>{const q=s=>document.querySelector(s),by=t=>[...document.querySelectorAll('#opts button')].find(b=>b.textContent.startsWith(t)&&!b.disabled);
  if(!q('#card').hidden)return G.card();
  if(!q('#page').hidden){const v=all.find(v=>q('#sheet h3').textContent.includes(v.say));const b=[...document.querySelectorAll('#sheet .pick button')].find(b=>b.textContent==FACTS[v.lie]);return (b||q('#sheet footer button')).click()}
  if(V.shake&&G.K&&!G.K.over){const K=G.K;let n=0;while(!K.over&&n++<60*180){const T=n/60;const[h,a]=mode=='wild'?[4,.3]:mode=='idle'?[0,0]:hands[temper()](T);ph+=h/60;V.tx=a?.5+a*Math.sin(ph*6.283):V.tx;G.step();if(n%30==0)G.beat();if(mode=='lazy'&&V.trust>=50&&!K.over){const b=by('따른다')||by('여기까지');if(b)b.click();break}}
   log.push([(V.scene?'장면:':V.dance?'춤:':'')+V.guest,+(n/60).toFixed(0),Math.round(V.trust),Math.round(V.wary)]);if(mode=='idle')K.end('left');return}
  if(V.pour){let n=0;while(n++<60*60){V.tiltTo=mode=='wild'?1:V.fill<V.mark-.035?.62:0;G.pourStep();if(mode=='wild'?V.left<=0&&n>240:V.fill>V.mark-.035&&!V.flow&&!V.land&&V.tilt<.05)break}V.tiltTo=0;for(let i=0;i<60;i++)G.pourStep();
   log.push(['잔:'+V.drink,+(n/60).toFixed(1),+V.fill.toFixed(2),+V.mark.toFixed(2),V.spilt?'넘침':Math.abs(V.fill-V.mark)<=V.tol?'딱':'빗나감']);const b=by('건넨다');if(!b)throw Error('건넨다 단추가 안 열림');return b.click()}
  const line=q('#line').textContent;
  if(by('넘어간다')){const v=all.find(v=>v.say==line);if(!v)return;return by(mode=='good'&&v.lie?'짚는다':'넘어간다').click()}
  const bs=[...document.querySelectorAll('#opts button')].filter(b=>!b.disabled);
  if(by('진')){const v=all.find(v=>v.order.at(-1)==line);return by(mode=='good'&&v?BASES[v.base].n:'진').click()}
  if(by('그냥 닫는다')){return (mode=='good'&&bs.length>1?bs[0]:by('그냥 닫는다')).click()}
  if(bs.length&&!V.shake)return bs[0].click();
  G.advance()},4)}
(async()=>{const b=await chromium.launch();const jobs=[['good','open'],['lazy',null],['wild','close'],['good','open',true]].map(async([mode,want,adult])=>{const c=await b.newContext({viewport:{width:1100,height:700}}),p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(e.stack));
  await p.goto(url);if(adult)await p.evaluate(()=>{__makcha.meta.adult=true});await p.evaluate(()=>{window.__orig=1});await p.click('#menu button');await p.evaluate(bot,mode);
  let log=[],info;for(let i=0;i<220;i++){await p.waitForTimeout(200);const s=await p.evaluate(()=>window.__orig?{log:window.__log,P:window.__makcha.P()}:null).catch(()=>null);if(!s)break;log=s.log;info=s.P}
  await p.waitForTimeout(300);const meta=JSON.parse(await p.evaluate(()=>localStorage.getItem('makcha-1meta')));
  console.log(mode,adult?'성인 켬':'성인 끔','관계',JSON.stringify(info.bond),'장면',log.filter(l=>l[0].startsWith('장면')).length,'결말',meta.ends,'단서',info.clues.length,'돈',info.money,'물건',info.items.join(),want&&!meta.ends.includes(want)?'<<< 예상과 다름':'','오류',er);console.log('  ',JSON.stringify(log));
  if(mode=='good'){console.log('  메뉴',await p.$$eval('#menu button',x=>x.map(e=>e.textContent)))}await c.close()});await Promise.all(jobs);await b.close()})()
