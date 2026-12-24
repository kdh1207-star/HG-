// 장면 편집기. 조각 그림을 끌어다 놓고 막대로 움직임을 맞춥니다. 그림은 이 컴퓨터 밖으로 나가지 않습니다.
const Editor=(()=>{
const el=(t,p={},...k)=>{const e=document.createElement(t);for(const[a,v]of Object.entries(p))a in e?e[a]=v:e.setAttribute(a,v);e.append(...k);return e},S=Stage,cl=S.cl;
let on=false,root,cv,g,who,pack,sel=null,play=false,held=false,grab=null,old=[],redo=[],dirty=false,auto=false,heat=0,last=0,acc=0,t=0,raf,ui={},zoom=1,saveT;
const sim={x:.5,y:0,vx:0,vy:0,tx:.5,ty:0,lag:.5,lagv:0,lagy:0,lagyv:0,trustV:0,sp:0};
const rest=()=>Object.assign(sim,{x:.5,y:0,vx:0,vy:0,tx:.5,ty:0,lag:.5,lagv:0,lagy:0,lagyv:0,sp:0});
const cur=()=>pack.layers.find(l=>l.id==sel),snap=()=>pack.layers.map(l=>({...l,imgs:[...l.imgs]}));
const say=(m,bad)=>{ui.msg.textContent=m;ui.msg.className=bad?'bad':''};
let tag='';const mark=k=>{if(k&&k==tag)return;tag=k||'';old.push({l:snap(),sel});if(old.length>60)old.shift();redo=[]}; // 같은 막대를 끄는 동안은 한 번만 기억합니다.
const changed=()=>{dirty=true;clearTimeout(saveT);saveT=setTimeout(store,900)};
async function store(){clearTimeout(saveT);if(!dirty)return true;dirty=false;const r=await S.save(who,{v:1,layers:snap()});say(r?'저장됨':'이 브라우저에는 저장되지 않습니다. 파일로 빼 두세요.',!r);return r}
const back=(a,b)=>{if(!a.length)return;b.push({l:snap(),sel});const q=a.pop();pack.layers=q.l;sel=q.sel;tag='';changed();list();props()};

/* 그림 넣기 */
const read=f=>new Promise((r,j)=>{const u=URL.createObjectURL(f),i=new Image();i.onload=()=>r([i,u]);i.onerror=()=>{URL.revokeObjectURL(u);j(Error(f.name))};i.src=u});
// 투명한 여백을 잘라 내고, 원래 그림판에서 있던 자리를 같이 돌려줍니다.
const enc=c=>{const u=c.toDataURL('image/webp',.94);return u.startsWith('data:image/webp')?u:c.toDataURL('image/png')};
async function piece(f){const[i,u]=await read(f),z=Math.min(1,2400/Math.max(i.naturalWidth,i.naturalHeight)),W=Math.max(1,Math.round(i.naturalWidth*z)),H=Math.max(1,Math.round(i.naturalHeight*z)),c=el('canvas',{width:W,height:H}),x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(i,0,0,W,H);URL.revokeObjectURL(u);
 let a,b,w,h;{const d=x.getImageData(0,0,W,H).data;let x0=W,y0=H,x1=-1,y1=-1;for(let y=0;y<H;y++)for(let q=0;q<W;q++)if(d[(y*W+q)*4+3]>8){if(q<x0)x0=q;if(q>x1)x1=q;if(y<y0)y0=y;if(y>y1)y1=y}if(x1<0)throw Error(f.name+' (빈 그림)');a=Math.max(0,x0-2);b=Math.max(0,y0-2);w=Math.min(W,x1+3)-a;h=Math.min(H,y1+3)-b}
 const o=el('canvas',{width:w,height:h});o.getContext('2d').drawImage(c,a,b,w,h,0,0,w,h);const src=enc(o);await S.img(src).decode();return{src,W,H,box:[a,b,w,h],name:f.name.replace(/\.[^.]+$/,'').replace(/^\d+[_\-. ]*/,'')||'조각'}}
const pics=fs=>[...fs].filter(f=>f.type.startsWith('image/')).sort((a,b)=>a.name.localeCompare(b.name,'ko',{numeric:true}));
async function add(fs){fs=pics(fs);if(!fs.length)return;say('그림을 읽는 중…');const got=[],bad=[];for(const f of fs)try{got.push(await piece(f))}catch(e){bad.push(e.message)}
 if(got.length){mark();for(const p of got){const z=Math.min(S.H/p.H,S.W/p.W),[a,b,w,h]=p.box,l=S.fresh({name:p.name,imgs:[p.src],w:w*z,x:640+(a+w/2-p.W/2)*z,y:S.H/2+(b+h/2-p.H/2)*z});l.cut=[p.W,p.H,...p.box];pack.layers.push(l);sel=l.id}changed();list();props()}
 say(bad.length?'읽지 못한 그림: '+bad.join(', '):got.length+'장 넣음',!!bad.length)}
// 모양 더하기. 같은 그림판에서 나온 그림이면 자리를 맞추고, 더 큰 모양이 오면 칸을 넓힙니다.
async function addShape(fs){const l=cur();fs=pics(fs);if(!l||!fs.length)return;try{const got=[];for(const f of fs)got.push([f,await piece(f)]);const same=l.cut&&got.every(([,p])=>p.W==l.cut[0]&&p.H==l.cut[1]);let imgs=[...l.imgs],set={};
  if(same){const o=l.cut.slice(2),bs=[o,...got.map(q=>q[1].box)],x=Math.min(...bs.map(b=>b[0])),y=Math.min(...bs.map(b=>b[1])),w=Math.max(...bs.map(b=>b[0]+b[2]))-x,h=Math.max(...bs.map(b=>b[1]+b[3]))-y,z=l.w/o[2],put=async(src,b)=>{if(b[0]==x&&b[1]==y&&b[2]==w&&b[3]==h)return src;const i=S.img(src);await i.decode();const c=el('canvas',{width:w,height:h});c.getContext('2d').drawImage(i,b[0]-x,b[1]-y,b[2],b[3]);const u=enc(c);await S.img(u).decode();return u};
   imgs=[];for(const u of l.imgs)imgs.push(await put(u,o));for(const[,p]of got)imgs.push(await put(p.src,p.box));set={w:w*z,px:(l.px*o[2]+o[0]-x)/w,py:(l.py*o[3]+o[1]-y)/h,cut:[l.cut[0],l.cut[1],x,y,w,h]}}else imgs.push(...got.map(q=>q[1].src));
  mark();Object.assign(l,set,{imgs});changed();list();props();say(same?'모양 '+imgs.length+'단계':'모양 '+imgs.length+'단계. 그림판 크기가 달라 자리가 어긋날 수 있습니다.')}catch(e){say('읽지 못했습니다: '+e.message,true)}}
const choose=(f,o={})=>{const i=el('input',{type:'file',multiple:true,accept:'image/*',...o});i.hidden=true;i.onchange=()=>{f(i.files);i.remove()};ui.file&&ui.file.remove();ui.file=i;root.append(i);i.click()};

/* 좌표 */
const at=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*S.W,(e.clientY-r.top)/r.height*S.H]};
const local=(l,[X,Y])=>{const a=-l.r*Math.PI/180,x=X-l.x,y=Y-l.y;return[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]};
const pin=el('canvas',{width:1,height:1}),pc=pin.getContext('2d',{willReadFrequently:true});
function hit(p){for(let n=pack.layers.length-1;n>=0;n--){const l=pack.layers[n];if(l.hide)continue;const[x,y]=local(l,p),[w,h]=S.size(l),u=x/w+l.px,v=y/h+l.py;if(u<0||v<0||u>=1||v>=1)continue;const i=S.img(l.imgs[0]);pc.clearRect(0,0,1,1);pc.drawImage(i,-u*i.naturalWidth,-v*i.naturalHeight);if(pc.getImageData(0,0,1,1).data[3]>25)return l}return null}
const family=l=>{const s=new Set([l.id]);let n;do{n=s.size;pack.layers.forEach(q=>q.up&&s.has(q.up)&&s.add(q.id))}while(s.size>n);return s};
const shift=(l,dx,dy)=>{const f=family(l);pack.layers.forEach(q=>{if(f.has(q.id)){q.x+=dx;q.y+=dy}})};
function down(e){cv.setPointerCapture(e.pointerId);const p=at(e);if(play){held=true;auto=false;ui.auto.checked=false;grab=[sim.tx-p[0]/S.W*1.6,sim.ty+p[1]/300];return}
 const l=cur();if(l&&Math.hypot(p[0]-l.x,p[1]-l.y)<13/zoom){mark();grab={pin:true,p};return}
 const q=hit(p);if(q){if(q.id!=sel){sel=q.id;list();props()}mark();grab={p}}else{sel=null;list();props()}}
function move(e){const p=at(e);if(play){if(held){const a=p[0]/S.W*1.6+grab[0],b=grab[1]-p[1]/300;sim.tx=cl(a);sim.ty=cl(b);grab=[sim.tx-p[0]/S.W*1.6,sim.ty+p[1]/300]}return}
 const l=cur();if(!grab||!l)return;if(grab.pin){const[x,y]=local(l,p),[w,h]=S.size(l);l.px+=x/w;l.py+=y/h;l.x=p[0];l.y=p[1]}else{shift(l,p[0]-grab.p[0],p[1]-grab.p[1]);grab.p=p}changed()}
const up=()=>{held=false;if(!play&&grab)props();grab=null};
function wheel(e){const l=cur();if(!l||play)return;e.preventDefault();mark('wheel'+e.shiftKey);const d=e.deltaY||e.deltaX;if(e.shiftKey)l.r=((l.r-d*.05+540)%360)-180;else l.w=cl(l.w*Math.exp(-d*.0012),4,4000);changed();props()}

/* 화면 */
function frame(n){if(!on)return;raf=requestAnimationFrame(frame);const dt=Math.min(.1,(n-last)/1000||0);last=n;t+=dt;
 const r=ui.stage.getBoundingClientRect(),w=Math.max(200,Math.min(r.width,r.height*S.W/S.H)),d=Math.min(2,devicePixelRatio||1),pw=Math.round(w*d),ph=Math.round(pw*S.H/S.W);zoom=w/S.W;if(cv.width!=pw||cv.height!=ph){cv.width=pw;cv.height=ph;cv.style.width=w+'px'}
 if(play){acc+=dt;while(acc>=1/60){acc-=1/60;if(auto){sim.tx=.5+.42*Math.sin(t*4.2);sim.ty=.45+.4*Math.sin(t*4.2+1.2)}S.follow(sim,2200);sim.sp+=(cl(Math.hypot(sim.vx,sim.vy)/4)-sim.sp)*.14}}
 sim.trustV=heat;g.setTransform(1,0,0,1,0,0);g.fillStyle='#120f12';g.fillRect(0,0,cv.width,cv.height);const k=cv.width/S.W;g.setTransform(k,0,0,k,0,0);
 S.draw(g,pack,sim,play?t:0);g.setTransform(k,0,0,k,0,0);
 // 게임에서 표정과 잔이 놓이는 자리
 g.strokeStyle='#eadfbe44';g.lineWidth=1/zoom;g.setLineDash([6,6]);g.strokeRect(1092,18,170,170);g.strokeRect(820,410,88,112);g.setLineDash([]);
 const l=!play&&cur();if(l){const[w2,h2]=S.size(l);g.save();g.translate(l.x,l.y);g.rotate(l.r*Math.PI/180);g.strokeStyle='#ffd98c';g.lineWidth=1.6/zoom;g.strokeRect(-l.px*w2,-l.py*h2,w2,h2);g.restore();const q=8/zoom;g.lineWidth=2/zoom;g.fillStyle='#120f12aa';g.beginPath();g.arc(l.x,l.y,q,0,7);g.fill();g.stroke();g.strokeStyle='#ffd98c';g.beginPath();g.arc(l.x,l.y,q,0,7);g.moveTo(l.x-q*1.7,l.y);g.lineTo(l.x+q*1.7,l.y);g.moveTo(l.x,l.y-q*1.7);g.lineTo(l.x,l.y+q*1.7);g.stroke()}
 if(!pack.layers.length){g.fillStyle='#a9ab8f';g.font=`${18/zoom}px Makcha,serif`;g.textAlign='center';g.fillText('PNG 조각들을 여기에 끌어다 놓으세요',640,274)}}
const B=(txt,f,p={})=>el('button',{type:'button',textContent:txt,onclick:f,...p});
function list(){ui.list.replaceChildren(...[...pack.layers].reverse().map(l=>{const i=pack.layers.indexOf(l),go=d=>e=>{e.stopPropagation();const j=i+d;if(j<0||j>=pack.layers.length)return;mark();pack.layers.splice(i,1);pack.layers.splice(j,0,l);changed();list()};
 return el('li',{className:(l.id==sel?'on ':'')+(l.hide?'off':''),onclick:()=>{sel=l.id;list();props()}},el('img',{src:l.imgs[0],alt:''}),el('span',{textContent:l.name}),B(l.hide?'켜기':'끄기',e=>{e.stopPropagation();mark();l.hide=!l.hide;changed();list()}),B('앞',go(1),{title:'한 칸 앞으로'}),B('뒤',go(-1),{title:'한 칸 뒤로'}))}));ui.none.hidden=pack.layers.length>0}
function slide(l,k,n,a,b,st=1){const r=el('input',{type:'range',min:a,max:b,step:st,value:l[k]}),v=el('input',{type:'number',step:st,value:+(+l[k]).toFixed(3),className:'n'}),set=(x,o)=>{if(x===''||isNaN(x))return;mark(l.id+k);l[k]=+x;o.value=x;changed()};r.setAttribute('aria-label',n);r.oninput=()=>set(r.value,v);v.oninput=()=>set(v.value,r);r.onchange=v.onchange=()=>tag='';return el('label',{},el('span',{textContent:n}),r,v)}
const pickOne=(l,k,n,o,f)=>{const s=el('select',{},...o.map(([v,x])=>el('option',{value:v,textContent:x,selected:(l[k]??'')===v})));s.onchange=()=>{mark();f?f(s.value):l[k]=s.value||null;changed();props()};return el('label',{},el('span',{textContent:n}),s)};
function props(){const l=cur(),P=ui.props;if(!l){P.replaceChildren(el('p',{textContent:pack.layers.length?'고칠 조각을 누르세요.':''}));return}
 const kin=family(l),others=pack.layers.filter(q=>q!=l),name=el('input',{value:l.name,className:'name'});name.setAttribute('aria-label','이름');name.oninput=()=>{mark(l.id+'name');l.name=name.value;changed();const s=ui.list.querySelector('.on span');if(s)s.textContent=l.name};
 const H=x=>el('h4',{textContent:x}),shapes=el('div',{className:'shapes'},...l.imgs.map((u,i)=>el('button',{type:'button',title:l.imgs.length>1?'누르면 뺍니다':'',onclick(){if(l.imgs.length<2)return;mark();l.imgs.splice(i,1);changed();list();props()}},el('img',{src:u,alt:'모양 '+(i+1)}))),B('모양 더하기',()=>choose(addShape)));
 const mix=el('input',{type:'checkbox',checked:l.mix,onchange(){mark();l.mix=mix.checked;changed()}});
 P.replaceChildren(name,H('자리'),slide(l,'w','크기',10,1600),slide(l,'r','기울기',-180,180),slide(l,'a','진하기',0,1,.01),
  H('마우스를 따라'),slide(l,'mx','좌우로',-400,400),slide(l,'my','위아래로',-300,300),slide(l,'rot','도는 정도',-90,90),slide(l,'lag','늦게 따라오기',0,1.5,.05),slide(l,'br','숨쉬기',0,20,.5),
  H('모양 바꾸기'),pickOne(l,'drive','무엇에 따라',[['x','마우스 좌우'],['y','마우스 위아래'],['far','처음 자리에서 먼 정도'],['speed','움직이는 속도'],['heat','마음이 열린 정도'],['time','저절로 천천히']]),shapes,el('label',{className:'c'},mix,el('span',{textContent:'모양 사이를 부드럽게 섞기'})),slide(l,'gx','좌우로 늘이기',-1,1,.01),slide(l,'gy','위아래로 늘이기',-1,1,.01),slide(l,'fa','나타나기',-1,1,.01),
  H('다른 조각과'),pickOne(l,'up','붙이기',[['','혼자 움직임'],...others.filter(q=>!kin.has(q.id)).map(q=>[q.id,q.name+'에 붙임'])]),pickOne(l,'clip','가리기',[['','가리지 않음'],...others.map(q=>[q.id,q.name])]),
  ...(l.clip?[pickOne({m:l.out?'1':'0'},'m','가리는 방식',[['0','그 조각 안에서만 보임'],['1','그 조각과 겹치면 숨음']],v=>l.out=v=='1')]:[]),
  el('footer',{},B('똑같이 하나 더',()=>{mark();const q={...l,imgs:[...l.imgs],id:S.fresh().id,name:l.name+' 2',x:l.x+20,y:l.y+20};pack.layers.splice(pack.layers.indexOf(l)+1,0,q);sel=q.id;changed();list();props()}),B('지우기',kill)))}
function kill(){const l=cur();if(!l)return;mark();pack.layers=pack.layers.filter(q=>q!=l);pack.layers.forEach(q=>{if(q.up==l.id)q.up=null;if(q.clip==l.id)q.clip=null});sel=null;changed();list();props()}
function mode(p){play=p;rest();held=false;grab=null;ui.lay.setAttribute('aria-pressed',!p);ui.try.setAttribute('aria-pressed',p);ui.sim.hidden=!p;cv.style.cursor=p?'grab':'default'}
function out(){const u=URL.createObjectURL(new Blob([S.pack2text(who,{v:1,layers:snap()})],{type:'text/javascript'}));el('a',{href:u,download:who+'.js'}).click();setTimeout(()=>URL.revokeObjectURL(u),4000);say(`${who}.js 를 받았습니다. 게임 파일 옆 art 폴더에 넣으세요.`)}
async function bring(fs){try{const p=S.text2pack(await fs[0].text());if(!p.layers.length)throw 0;mark();pack.layers=p.layers;sel=null;changed();list();props();say('불러왔습니다.')}catch{say('장면 파일이 아닙니다.',true)}}
async function turn(id){if(who)await store();who=id;const p=await S.load(id);pack={v:1,layers:(p?p.layers:[]).map(l=>({...l,imgs:[...l.imgs]}))};sel=null;old=[];redo=[];tag='';heat=0;ui.heat.value=0;mode(false);list();props();say(pack.layers.length?'':'뒤에 있는 그림부터 01, 02처럼 이름을 붙이면 순서가 맞게 들어갑니다.')}
function key(e){if(!on)return;const f=/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)&&document.activeElement.type!='range';const z=(e.ctrlKey||e.metaKey)&&e.key.toLowerCase();if(z=='z'&&!f){e.preventDefault();e.shiftKey?back(redo,old):back(old,redo);return}if(z=='y'&&!f){e.preventDefault();back(redo,old);return}
 if(f)return;const l=cur(),m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(document.activeElement.type=='range')return;if(l&&!play&&m){e.preventDefault();mark('key');const q=e.shiftKey?10:1;shift(l,m[0]*q,m[1]*q);changed()}else if(l&&!play&&(e.key=='Delete'||e.key=='Backspace')){e.preventDefault();kill()}}
let done;function build(names){cv=el('canvas');g=cv.getContext('2d');cv.onpointerdown=down;cv.onpointermove=move;cv.onpointerup=cv.onpointercancel=up;cv.addEventListener('wheel',wheel,{passive:false});
 ui.msg=el('p',{role:'status'});ui.stage=el('div',{className:'stage'},cv);ui.list=el('ul');ui.none=el('p',{textContent:'아직 조각이 없습니다.'});ui.props=el('div',{className:'props'});
 ui.who=el('select',{},...names.map(([v,x])=>el('option',{value:v,textContent:x})));ui.who.setAttribute('aria-label','손님');ui.who.onchange=()=>turn(ui.who.value);
 ui.lay=B('자리 잡기',()=>mode(false));ui.try=B('움직여 보기',()=>mode(true));ui.auto=el('input',{type:'checkbox',onchange(){auto=ui.auto.checked}});ui.heat=el('input',{type:'range',min:0,max:100,value:0,oninput(){heat=+ui.heat.value}});
 ui.sim=el('div',{className:'sim',hidden:true},el('span',{textContent:'그림을 누른 채 움직이세요.'}),el('label',{},ui.auto,el('span',{textContent:'저절로 움직이기'})),el('label',{},el('span',{textContent:'마음이 열린 정도'}),ui.heat));
 root=el('section',{id:'edit',hidden:true},el('header',{},ui.who,ui.lay,ui.try,ui.msg,B('되돌리기',()=>back(old,redo)),B('파일로 빼기',out),B('파일 불러오기',()=>choose(bring,{accept:'.js,.json',multiple:false})),B('닫기',close)),ui.stage,el('aside',{},el('div',{className:'top'},B('그림 넣기',()=>choose(add))),ui.none,ui.list,ui.props),ui.sim);
 root.addEventListener('dragover',e=>{e.preventDefault()});root.addEventListener('drop',e=>{e.preventDefault();const f=[...e.dataTransfer.files];f.length==1&&/\.(js|json)$/.test(f[0].name)?bring(f):add(f)});document.body.append(root);addEventListener('keydown',key);addEventListener('beforeunload',e=>{if(on&&dirty){store();e.preventDefault()}})}
async function open(names){if(!root)build(names);on=true;root.hidden=false;await turn(ui.who.value);last=performance.now();raf=requestAnimationFrame(frame);return new Promise(r=>done=r)}
async function close(){await store();on=false;cancelAnimationFrame(raf);root.hidden=true;done&&done()}
return{open,close,get on(){return on}}})();
