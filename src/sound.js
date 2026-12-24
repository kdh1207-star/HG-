// 모든 소리는 실시간으로 만듭니다. 음원 파일이 없습니다.
const Sound=(()=>{let ac,out,noise,vol=.6,rain,sl,st;
function start(){if(ac){if(ac.state=='suspended')ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();out=ac.createGain();out.gain.value=vol*vol;out.connect(ac.destination);
 noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 rain=ac.createBufferSource();rain.buffer=noise;rain.loop=true;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=900;const v=ac.createGain();v.gain.value=.045;rain.connect(f).connect(v).connect(out);rain.start();
 // 계속 이어지는 소리: 셰이커 속 출렁임, 잔에 떨어지는 줄기
 const loop=(type,q)=>{const n=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();n.buffer=noise;n.loop=true;f.type=type;f.Q.value=q;v.gain.value=0;n.connect(f).connect(v).connect(out);n.start(0,Math.random());return{f:f.frequency,g:v.gain}};sl=loop('bandpass',1.1);st=loop('bandpass',3.5);later()}
function burst(freq,q,gain,len,type='bandpass'){if(!ac)return;const n=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain(),t=ac.currentTime;n.buffer=noise;f.type=type;f.frequency.value=freq;f.Q.value=q;v.gain.setValueAtTime(gain,t);v.gain.exponentialRampToValueAtTime(.0001,t+len);n.connect(f).connect(v).connect(out);n.start(t,Math.random());n.stop(t+len)}
function note(freq,gain=.05,len=2.4,at=0){if(!ac)return;const t=ac.currentTime+at,v=ac.createGain();v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(gain,t+.015);v.gain.exponentialRampToValueAtTime(.0001,t+len);v.connect(out);[[1,1],[2,.22],[3.01,.07]].forEach(([m,a])=>{const o=ac.createOscillator(),q=ac.createGain();o.frequency.value=freq*m;q.gain.value=a;o.connect(q).connect(v);o.start(t);o.stop(t+len)})}
const S=[110,130.8,146.8,164.8,196,220,261.6,293.7,329.6];
function later(){setTimeout(()=>{if(!document.hidden){const i=Math.random()*5|0;note(S[i],.035,4);note(S[i+2+(Math.random()*2|0)],.025,3.6,.35+Math.random()*.5)}later()},3800+Math.random()*5200)}
return{start,set(v){vol=v;if(out)out.gain.value=v*v},ice(p){p=Math.min(1,p);const n=p>.45?3:2;for(let i=0;i<n;i++)setTimeout(()=>burst(2400+Math.random()*2600,6,(.05+.17*p)*(1-i*.28),.05+.03*Math.random()),i*(14+Math.random()*16));burst(330+Math.random()*90,3,.1+.3*p,.07)},
 slosh(p){if(!sl)return;const t=ac.currentTime;sl.g.setTargetAtTime(.075*p*p,t,.03);sl.f.setTargetAtTime(700+1500*p,t,.04)},
 stream(p,fill){if(!st)return;const t=ac.currentTime;st.g.setTargetAtTime(p>0?.09+.22*Math.min(1,p):0,t,.03);st.f.setTargetAtTime(480+fill*1250+Math.sin(t*37)*70,t,.02)},tap(){burst(1500,3,.05,.04)},bulb(){burst(420,2,.25,.09)},
 train(){burst(120,1,.9,5,'lowpass')},found(){note(329.6,.07,2);note(493.9,.06,2.6,.16)},no(){note(116.5,.08,1.6);note(110,.07,1.8,.02)}}})();
