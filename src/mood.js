/* 반응과 표정. 게임이 주는 신호를 보고 지금 표정을 고르고, 표정마다 보일 조각의 진하기를 정합니다.
   pack.moods: 위에 있을수록 먼저. {id,name,sig 신호,at 얼마부터(0~1),lo hi 마음이 열린 정도의 범위,hold 적어도 몇 초,fade 바뀌는 시간,say 할 말들,pic 구석 창 그림}
   조각: mo 이 표정일 때만 보임[id], no 이 표정일 때 숨음[id], fx blink 눈 깜빡임 / talk 말할 때, wl 겉모습만 다른 같은 조각(그 조각과 똑같이 움직임)
   자세표의 mo:id 는 그 표정일 때의 자세입니다. */
const Mood=(()=>{
const SIG={good:['좋아할 때',.3],bad:['싫어할 때',.3],jolt:['갑자기 움직였을 때',.45],heat:['마음이 열렸을 때',.7],fast:['빠르게 움직일 때',.5],still:['가만히 있을 때',.3],touch:['걸림: 닿아서 눌릴 때',.1],inn:['걸림: 들어가 있을 때',.05],talk:['말하고 있을 때',.5],base:['늘(다른 반응이 없을 때)',0]};
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),states=new WeakMap(),NONE={w:{},tr:{},blink:0,talk:0,k:0,cur:null};
const mood=o=>Object.assign({id:'m'+Math.random().toString(36).slice(2,8),name:'표정',sig:'good',at:.3,lo:0,hi:1,hold:1,fade:.2,say:[],pic:null},o);
// 지금 신호들의 크기(0~1). 가만히 있을 때는 10초에 1
function signals(S,s,g,dt){const v=cl(s.sp??Math.hypot(s.vx||0,s.vy||0)/4),q=Math.hypot(s.vx||0,s.vy||0)/4;S.slow+=(q-S.slow)*Math.min(1,dt*2.5);S.jolt=Math.max(S.jolt-dt*1.6,cl((q-S.slow)*1.5));S.still=q>.04?0:S.still+dt;return{good:cl(s.mood||0),bad:cl(-(s.mood||0)),jolt:S.jolt,heat:cl((s.trustV||0)/100),fast:v,still:cl(S.still/10),touch:g&&g.touch&&!g.on?cl(g.p):0,inn:g&&g.on?Math.max(.01,g.in):0,talk:s.talking?1:0,base:1}}
function step(pack,s,t,gate){const ms=pack.moods||[],some=pack.layers.some(l=>l.fx);if(s.face!==undefined){const w=s.face?{[s.face]:1}:{};return{...NONE,w,tr:s.face?{['mo:'+s.face]:1}:{},cur:s.face,blink:s.blink?1:0,talk:s.talkNow?1:0}}
 if(t==0||!ms.length&&!some)return NONE;let S=states.get(pack);if(!S||t<S.t||t-S.t>1)states.set(pack,S={t,cur:null,since:9,w:{},slow:0,jolt:0,still:0,next:t+1.5});const dt=Math.min(.1,t-S.t);S.t=t;S.since+=dt;
 const v=signals(S,s,gate,dt),heat=v.heat,fit=m=>heat>=m.lo-.001&&heat<=m.hi+.001&&(m.sig=='base'||v[m.sig]>=Math.max(.01,m.at*(S.cur==m.id?.7:1))),at=id=>ms.findIndex(m=>m.id==id),want=ms.find(fit),i=at(S.cur),j=want?at(want.id):99,now=ms[i];
 // 앞선 반응은 바로, 나머지는 지금 표정을 정한 시간만큼 지킨 뒤에 바꿉니다
 if(j!=(i<0?99:i)&&(!now||j<i||S.since>=now.hold)){S.cur=want?want.id:null;S.since=0;S.new=true}
 const w={},tr={};for(const m of ms){const k=S.w[m.id]||0,d=dt/Math.max(.02,m.fade),q=S.cur==m.id?Math.min(1,k+d):Math.max(0,k-d);S.w[m.id]=q;if(q>0){w[m.id]=q;tr['mo:'+m.id]=q*q*(3-2*q)}}
 let blink=0;if(t>=S.next){blink=1;if(t>S.next+.13)S.next=t+(Math.random()<.18?.12:1.8+Math.random()*3.8)}const beat=Math.floor(t*8.5);return S.out={w,tr,cur:S.cur,blink,talk:s.talking&&(beat*7)%5!=2?1:0,k:(beat*5)%7}}
// 조각의 진하기. 나가는 표정은 들어오는 표정이 다 덮을 때까지 남아서 맨얼굴이 비치지 않습니다
const full=q=>Math.min(1,(q||0)*2);
function alpha(l,F){let a=1;if(l.mo&&l.mo.length)a=Math.max(0,...l.mo.map(i=>full(F.w[i])));if(l.no&&l.no.length)a*=1-Math.max(0,...l.no.map(i=>full(F.w[i])));if(l.fx=='blink')a*=F.blink;if(l.fx=='talk')a*=F.talk;return a}
const now=pack=>{const S=states.get(pack),id=S&&S.cur;return id&&(pack.moods||[]).find(m=>m.id==id)||null};
// 표정이 막 바뀌었으면 그 반응을 한 번만 돌려줍니다(대사용)
const turned=pack=>{const S=states.get(pack);if(!S||!S.new)return null;S.new=false;return now(pack)};
const num=(v,a,b,d)=>typeof v=='number'&&isFinite(v)?cl(v,a,b):d;
function clean(p,o){const ms=(p&&Array.isArray(p.moods)?p.moods:[]).filter(m=>m&&typeof m.id=='string'&&/^[\w-]{1,24}$/.test(m.id)&&m.sig in SIG).slice(0,24).map(m=>mood({id:m.id,name:String(m.name||'표정').slice(0,40),sig:m.sig,at:num(m.at,0,1,.3),lo:num(m.lo,0,1,0),hi:num(m.hi,0,1,1),hold:num(m.hold,0,20,1),fade:num(m.fade,0,3,.2),say:(Array.isArray(m.say)?m.say:[]).filter(t=>typeof t=='string'&&t.trim()).slice(0,20).map(t=>t.slice(0,120)),pic:typeof m.pic=='string'&&m.pic.startsWith('data:image/')?m.pic:null}));if(ms.length)o.moods=ms;if(p&&p.corner=='off')o.corner='off';return o}
return{SIG,mood,step,alpha,now,turned,clean,NONE}})();
