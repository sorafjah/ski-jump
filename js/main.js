import {T,U,mul} from './gfx.js?v=20261231a';
import {CFG,STAT,VERSION} from './cfg.js?v=20261231a';
import {inrun,inrunByX,inLen,O,landY,landTh,distX,clamp,lerp,smooth} from './hill.js?v=20261231a';
import {Sim} from './sim.js?v=20261231a';
import {makeStage,ground,halfW} from './stage.js?v=20261231a';
import {Skier,CHARS,load,ready} from './skier.js?v=20261231a';
import {Snow,Flakes,Trail} from './fx.js?v=20261231a';
import {Sound} from './audio.js?v=20261231a';
const $=q=>document.querySelector(q),sel=$('#sel'),QS=new URLSearchParams(location.search),small=Math.min(screen.width,screen.height)<600;
const Q=QS.has('q')?+QS.get('q'):(matchMedia('(pointer:fine)').matches?2:1);
const cv=$('#cv'),R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.70;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
let pr=Math.min(devicePixelRatio||1,Q>1?2:small?2:1.6,Math.max(.75,Math.sqrt((Q>1?3.4e6:2.6e6)/(innerWidth*innerHeight)))); // 大きい画面で 点の数が ふえすぎないように
const cam=new T.PerspectiveCamera(60,1,.08,9000);
await(document.fonts?Promise.race([document.fonts.load('bold 40px "BIZ UDPGothic"'),new Promise(r=>setTimeout(r,1200))]):0);
const st=makeStage(R,Q),S=st.S,MEN={};let who='jersey',man;
// 最初の1人だけ先に読む。のこりは 遊び方を読んでいる間に
for(let k=0;;k++)try{await load(who);break}catch(e){if(k>2){$('#load').textContent='読みこめませんでした。もう一度 ひらいてください';throw e}await new Promise(r=>setTimeout(r,800))}
function pick(id){who=id;for(const k in MEN)MEN[k].g.visible=false;if(!MEN[id]){MEN[id]=new Skier(CHARS[id]);S.add(MEN[id].g)}man=MEN[id];man.g.visible=true;man.gz=.6;man.head.add(cap);cap.position.set(...man.c.cap.slice(0,2),0);cap.scale.setScalar(man.c.cap[2]);cap.scale.y*=.66;sim.st=STAT[id];hiT=0;man.pose('gate',1)}
let hiT=9;
const snow=new Snow(S,Q>1?1500:1000),flakes=new Flakes(S,Q>1?520:340),trail=new Trail(S),snd=new Sound(),sim=new Sim((Date.now()%99991)+3);
// 雪玉
const ball=new T.Mesh(new T.IcosahedronGeometry(1,5),new T.MeshStandardMaterial({color:'#f2f6fc',roughness:.95}));{const p=ball.geometry.attributes.position,v=new T.Vector3;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=1+.06*Math.sin(v.x*5+1)*Math.sin(v.y*6)*Math.sin(v.z*5+2)+.03*Math.sin(v.x*13)*Math.sin(v.z*12+v.y*9);p.setXYZ(i,v.x*k,v.y*k,v.z*k)}ball.geometry.computeVertexNormals()}
ball.castShadow=true;ball.visible=false;S.add(ball);
// 頭に つもる雪
const cap=new T.Mesh(new T.SphereGeometry(.13,18,10,0,6.3,0,1.35),new T.MeshStandardMaterial({color:'#f6f9ff',roughness:.95}));{const p=cap.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.10*Math.sin(x*46+1)*Math.sin(z*41+2)+.05*Math.sin(x*90+z*70);p.setXYZ(i,x*k,y*k,z*k)}cap.geometry.computeVertexNormals()}cap.visible=false;pick('jersey');
const JX=distX(CFG.hill.K)-10,VIEWS=['うしろ','自分','前から','中継'];let view=0,shown=false,paused=true;const best={};let jumps=0,scale=1,slowT=0,frames=0,T0=0;
let touch=null,keyLean=null;
const V=(x,y,z)=>new T.Vector3(x,y,z),pos=V(0,0,0),cp=V(-120,60,0),ct=V(0,0,0),pv=V(0,0,0);let camCut=true,fov=60,cutId='';
// ---------- 入力
const inp={down(y){snd.init();if(paused||shown)return;touch={y,l:sim.want};sim.press();if(sim.phase==='air'&&!sim.landing&&!sim.steered){sim.steered=true;sim.steer(sim.lean);touch.l=sim.lean}},
  move(y){if(!touch||sim.phase!=='air'||sim.airT<.15)return;if(!sim.steered){sim.steered=sim.touched=true;touch.y=y;touch.l=sim.lean}sim.steer(touch.l+(touch.y-y)/(Math.min(innerHeight,620)*.42))},up(){if(!touch)return;touch=null;sim.release()}};
const ui=e=>e.target.closest&&e.target.closest('button,#help,#res,#sel');
let pid=null;
addEventListener('pointerdown',e=>{if(ui(e)||pid!==null)return;pid=e.pointerId;inp.down(e.clientY)});
addEventListener('pointermove',e=>{if(e.pointerId===pid)inp.move(e.clientY)});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId===pid){pid=null;inp.up()}});
const K={};addEventListener('keydown',e=>{if(e.repeat){if([' ','ArrowUp','ArrowDown'].includes(e.key))e.preventDefault();return}K[e.key]=1;snd.init();
  if(e.key===' '||e.key==='Enter'){e.preventDefault();if(paused){start();return}if(shown){again();return}if(sim.phase!=='air'||sim.cue)sim.press()}
  if(e.key.startsWith('Arrow')){e.preventDefault();if(sim.phase==='gate'&&!paused&&/Left|Right/.test(e.key)){const k=Object.keys(CHARS);choose(k[(k.indexOf(who)+(e.key==='ArrowRight'?1:3))%4])}}if(e.key==='v'||e.key==='c'||e.key==='V')nextView();if(e.key==='r'||e.key==='R'){if(!paused)again()}if(e.key==='m')$('#bS').click()});
addEventListener('keyup',e=>{K[e.key]=0;if(e.key===' '||e.key==='Enter')sim.hold&&sim.phase!=='air'?sim.release():sim.phase==='air'&&sim.jumpErr===null?sim.release():sim.hold=false});
function keys(dt){if(sim.phase!=='air')return;const u=(K.ArrowUp||K.w||K.ArrowRight?1:0)-(K.ArrowDown||K.s||K.ArrowLeft?1:0);if(u){if(!sim.touched){sim.touched=true;sim.steer(sim.lean)}sim.steer(sim.want+u*dt*1.15)}}
document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(!e.target.closest('.scroll'))e.preventDefault()},{passive:false});
let lt=0;document.addEventListener('touchend',e=>{const n=Date.now();if(n-lt<300&&!(e.target.closest&&e.target.closest('button')))e.preventDefault();lt=n},{passive:false});document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('visibilitychange',()=>{if(document.hidden){snd.hush(true)}else if(!paused){snd.c&&snd.c.resume();snd.hush(false);last=0}});
// ---------- 画面
function nextView(){view=(view+1)%4;camCut=true;$('#vn').textContent=VIEWS[view];snd.play('tap')}
$('#bV').onclick=e=>{nextView();e.currentTarget.blur()};$('#bQ').onclick=()=>{paused=true;snd.hush(true);$('#help').classList.add('on')};
$('#bS').onclick=e=>{snd.init();snd.set(!snd.on);e.currentTarget.classList.toggle('off',!snd.on);e.currentTarget.blur()};
$('#bR').onclick=e=>{e.currentTarget.blur();again()};
function start(){snd.init();snd.hush(false);snd.play('tap');$('#help').classList.remove('on');paused=false;last=0;document.body.classList.add('play')}
$('#go').onclick=start;$('#again').onclick=()=>again();
$('#res').addEventListener('pointerup',e=>{if(shown&&!e.target.closest('button')&&performance.now()-shownAt>700)again()});
let shownAt=0;
function again(){Lt.length=0;snd.play('tap');shown=false;$('#res').classList.remove('on');sim.reset();sim.steered=false;ringOff();$('#pop').className='';man.pose('gate',1);man.root.visible=true;ball.visible=false;cap.visible=false;snow.clear();trail.clear();lastTr=null;camCut=true;cutId='';said='';U.cheer.value=0;cheerT=0;slowT=0;scale=1;wallT=0;st.pads.forEach(p=>p.scale.set(1,1,1));$('#hud').className='';joy=0;wind0()}
let said='';function say(t,cls=''){if(said===t+cls)return;said=t+cls;const e=$('#say');e.innerHTML=t;e.className=cls+(t?' on':'')}
const rb=(a,b)=>`<ruby>${a}<rt>${b}</rt></ruby>`;
function result(r){$('#pop').className='';shown=true;shownAt=performance.now();jumps++;const old=best[who]||0,nb=!r.fell&&r.dist>old;if(nb)best[who]=r.dist;
  const ms=r.jumpErr===null?null:Math.round(r.jumpErr*1000),jt=r.jumpQ>.93?'ぴったり':r.jumpQ>.6?(ms<0?'すこし早い':'すこし遅い'):(ms<0?'早い':'遅い');
  const bar=(k,t,v)=>`<div class="row"><b>${k}</b><i><s style="width:${Math.round(clamp(v,.03,1)*100)}%"></s></i><em>${t}</em></div>`;
  $('#dist').innerHTML=`${r.dist.toFixed(1)}<small>m</small>`;$('#tag').textContent=r.fell?'転倒':nb&&old?'自己ベスト！':r.dist>=CFG.hill.HS?'ヒルサイズ越え':r.dist>=CFG.hill.K?'K点越え':'';
  $('#rows').innerHTML=bar('踏み切り',jt,r.jumpQ)+bar('空中',r.eff>.85?'風に乗った':r.eff>.6?'まずまず':'乗りきれず',r.eff)+bar('着地',r.fell?'失敗':r.landQ>=.95?'成功 テレマーク':'成功',r.fell?0:r.landQ)+`<div class="sum"><span>飛型点 <b>${r.style.toFixed(1)}</b> / 60</span><span>${windName(r.wind,0)} <b>${Math.abs(r.wind).toFixed(1)}</b> m/s</span></div>`;
  $('#best').textContent=best[who]?`${CHARS[who].name}の 今日のベスト ${best[who].toFixed(1)} m`:'';
  $('#tip').textContent=r.fell?({tip:'前に倒しすぎたままだと、つんのめります。',miss:'輪が重なったときに押さないと、転びます。',early:'押すのが早すぎました。輪が重なってから押します。',hard:'落ち方が強すぎました。姿勢を合わせると、ふわりと降ります。'})[r.why]:r.wall?'平らになったら、押してブレーキ。':r.jumpQ<.6?(ms<0?'もう少し、がまんしてから離すと高く飛べます。':'台の先の赤い線より、ほんの少し早めに。'):r.eff<.7?'目盛りの明るいところに、姿勢を合わせると伸びます。':r.landQ<.95?'輪がぴったり重なるところで押すと、テレマークが決まります。':r.wind<.3?'向かい風のときに出ると、もっと遠くへ飛べます。':'いい一本。もう少し、いけそうです。';
  setTimeout(()=>{if(shown){$('#res').classList.add('on');if(nb&&old)snd.play('best')}},r.fell||r.wall?500:250)}
// ---------- できごと
const Lt=[],after=(t,f)=>Lt.push([t,f]);let cheerT=0,joy=0,wallT=0,lastTr=null,kickT=0,prepT=0;
function onEv(n,d){
  if(n==='go'){snd.play('go')}
  if(n==='kick')kickT=0;
  if(n==='jump'){const q=d;snd.play('lip',q);kickT=0;if(q>.55){slowT=CFG.slowmo.time*(.4+.6*q)}burst(26,q);if(navigator.vibrate)try{navigator.vibrate(18)}catch(e){}}
  if(n==='prep')snd.play('flare');
  if(n==='land'){ringOff();const q=d.q;pop(q>=.95?'テレマーク！':'着地 成功',q>=.95?'最高の 着地':sim.landT>.4?'ほんの少し 早い':'ほんの少し 遅い',q>=.95?'best':'');snd.play('land',d);if(q>=.95){slowT=CFG.landSlow.time;snd.play('perfect');gold()}const k=clamp((sim.dist-120)/90);cheerT=1.6+k*3;after(.26,()=>snd.play('cheer',.35+.65*k));plume(clamp(d.cl/8,.4,1.2));joy=0;lastTr=null;if(navigator.vibrate)try{navigator.vibrate(30)}catch(e){}}
  if(n==='fall'){ringOff();snd.play('aww');pop(d==='tip'?'つんのめった！':'着地 失敗',{miss:'押しおくれ',early:'早すぎた',hard:'落ち方が 強すぎた',tip:'前に 倒しすぎ'}[d],'bad');if(d!=='tip'){snd.play('puff');plume(1.3)}}
  if(n==='puff'){snd.play('puff');plume(1.4)}
  if(n==='pop'){pGroup=0;man.pose('sit',1);snd.play('pop');cheerT=1.2;after(.35,()=>snd.play('cheer',.3));const p=pos;for(let i=0;i<60;i++){const a=Math.random()*6.28,s=1+Math.random()*3.5;snow.add(p.x,p.y+.6,p.z,Math.cos(a)*s,1+Math.random()*3,Math.sin(a)*s,.25+Math.random()*.3,.8+Math.random()*.7,.6)}}
  if(n==='wall'){snd.play('wall');wallT=.001;for(let i=0;i<50;i++)snow.add(pos.x+.4,pos.y+Math.random()*1.4,pos.z+(Math.random()-.5)*2,-1-Math.random()*3,1+Math.random()*2.5,(Math.random()-.5)*4,.25+Math.random()*.3,.9+Math.random()*.6,.6)}
  if(n==='stop'){snd.play('stop');cheerT=Math.max(cheerT,2.2)}
  if(n==='done')result(d)}
function gold(){const th=landTh(sim.x);for(let i=0;i<90;i++){const a=Math.random()*6.28,s=2+Math.random()*5;snow.add(sim.x,sim.y+.15,sim.z,sim.v*Math.cos(th)*.9+Math.cos(a)*s,sim.v*Math.sin(th)*.9+1.5+Math.random()*4,Math.sin(a)*s,.016+Math.random()*.02,.8+Math.random()*.7,1,1)}}
function pop(t,sub,c){const e=$('#pop');e.innerHTML=`${t}<small>${sub}</small>`;e.className='';void e.offsetWidth;e.className='on '+c}
function ringOff(){$('#ring').className=''}
const rnd=(a=1)=>(Math.random()*2-1)*a;
function burst(n,q){const s=inrun(inLen);for(let i=0;i<n*(1+q);i++){const f=Math.random();snow.add(s.x-f*2.4,s.y+f*.5+.05,rnd(.35),sim.vx*(.35+.35*Math.random()),sim.vy*.3+Math.random()*2.6,rnd(1.6),.10+Math.random()*.2,.6+Math.random()*.8,.55)}
  for(let i=0;i<50;i++)snow.add(s.x-Math.random()*1.5,s.y+.05,rnd(.3),sim.vx*(.4+.5*Math.random()),Math.random()*3.4,rnd(2),.012+Math.random()*.016,.5+Math.random()*.5,.9,1)}
function plume(k){const th=landTh(sim.x),c=Math.cos(th),s=Math.sin(th),v=sim.v;for(let i=0;i<150*k;i++){const f=v*(.35+.6*Math.random()),u=.5+Math.random()**1.4*7.5*k,z=rnd(1);snow.add(sim.x-.4+rnd(.8),sim.y+.1+Math.random()*.2,sim.z+z*.4,c*f-s*u,s*f+c*u,z*3.4,.18+Math.random()*.42,.9+Math.random()*1.3,.50)}
  for(let i=0;i<110*k;i++){const f=v*(.4+.6*Math.random()),u=1+Math.random()*5*k;snow.add(sim.x+rnd(.6),sim.y+.1,sim.z+rnd(.4),c*f-s*u,s*f+c*u,rnd(3.6),.012+Math.random()*.02,.6+Math.random()*.7,.95,1)}}
let em=0;
function sprays(dt){const p=sim.phase,v=sim.v;if(p==='inrun'&&v>5){em+=dt*v*1.5;while(em>1){em--;const s=Math.random()<.5?-1:1;snow.add(pos.x-.7-Math.random()*.6,pos.y+.03,s*.17+rnd(.05),v*.45*Math.cos(sim.th),v*.45*Math.sin(sim.th)+.5+Math.random()*.8,s*(.2+Math.random()*.5),.05+Math.random()*.08,.35+Math.random()*.5,.30*clamp(v/22))}}
  else if(p==='slide'&&v>1){const b=sim.brake,th=sim.th,c=Math.cos(th),s=Math.sin(th);em+=dt*v*(3+b*15);while(em>1){em--;const z=rnd(1),br=Math.random()<b;
      if(br){const g=Math.random()<.4;snow.add(sim.x+.3+rnd(.5),sim.y+.08,sim.z+z*1.0,c*v*(.7+.5*Math.random()),1+Math.random()*(1.6+v*.26),z*2+1.2,g?.014+Math.random()*.02:.16+Math.random()*.3,.6+Math.random()*.9,g?.95:.55,g?1:0)}
      else snow.add(sim.x-.7+rnd(.4),sim.y+.05,sim.z+z*.25,c*v*.62,s*v*.62+.6+Math.random()*2.4,z*1.5,.12+Math.random()*.2,.6+Math.random()*.9,.38*clamp(v/18))}}
  else if(p==='fall'&&!sim.crashAir&&v>1){em+=dt*v*3;while(em>1){em--;snow.add(pos.x+rnd(.5),pos.y+.1,pos.z+rnd(.6),v*.5,sim.th*v*.4+1+Math.random()*2.4,rnd(2.4),.18+Math.random()*.3,.7+Math.random()*.8,.5)}}}
// ---------- 選手の姿勢
let pGroup=0,sYaw=0,sRoll=0;
function pose(dt){const p=sim.phase;let t='gate',k=8,o={};kickT+=dt;const n=Math.sin(T0*2.1);
  pos.set(sim.x,sim.y,sim.z);let gp=sim.th,yaw=0,roll=0;man.fl=.1;
  const face=()=>{o.gaze=man.root.worldToLocal(cam.position.clone())};
  if(p==='gate'){hiT+=dt;t=hiT>.25&&hiT<1.7?'hi':'gate';k=t==='hi'?9:6;if(t==='hi')o.arm=Math.sin(hiT*13)*.35;face()}
  else if(p==='inrun'){const c=sim.crouch;t=sim.released?'kick':Skier.mix(sim.pt<.7?'gate':'up','crouch',smooth(0,1,c)*smooth(.15,.8,sim.pt));k=sim.released?9:7;man.fl=.25*sim.v/25;o.sway=Math.sin(T0*1.7)*.008}
  else if(p==='air'){const L=clamp(sim.lean),a=sim.airT;man.fl=.35+.9*(1-sim.eff);
    if(sim.landing){t='prep';k=13;const m=smooth(.05,.5,sim.landT);gp=lerp(flyPitch(),landTh(sim.x),smooth(0,.5,sim.landT));if(sim.ttc<.22)t='tele'}
    else{t=L<.5?Skier.mix('flyB','flyM',L*2):Skier.mix('flyM','flyF',L*2-1);if(a<.16){t='kick';k=16}else k=lerp(5,9,smooth(.2,.8,a));gp=lerp(inrun(inLen).th+.10,flyPitch(),smooth(.05,.75,a));}
    const w=(1-sim.eff)*smooth(.8,1.6,a);roll=sim.cross*.05*smooth(.5,2,a)+Math.sin(T0*2.3)*.035+Math.sin(T0*7.3)*.05*w;yaw=Math.sin(T0*1.4+1)*.03;o.skiPitch=Math.sin(T0*9)*.016+Math.sin(T0*13)*.045*w;o.arm=Math.sin(T0*2.3)*.2+Math.sin(T0*6)*.45*w;
    if(sim.tip>.05){roll+=Math.sin(T0*17)*.12*sim.tip;o.arm+=Math.sin(T0*21)*2*sim.tip;gp-=sim.tip*.5}}
  else if(p==='slide'){const b=sim.brake;if(b>.15){t='brake';k=7;yaw=-1.18*smooth(.1,.9,b);roll=-.22*b*clamp(sim.v/14)}else if(sim.tele>0){t='tele';k=13}else if(sim.pt<.9){t='two';k=sim.pt<.1?20:9}else{t='run';k=4;joy+=dt;if(sim.dist>=CFG.hill.K&&who!=='ojisan'&&joy>.4&&joy<2.2&&!sim.hold){t='joy';k=6}}man.fl=.2*sim.v/25;o.sway=Math.sin(T0*1.2)*.012}
  else if(p==='stop'||p==='done'&&!sim.fallKind&&!sim.wallV){joy+=dt;yaw=-1.18;const ok=sim.dist>=150;t=!ok?'stand':who==='parker'?'wave':who==='trainer'?'flex':who==='ojisan'?(joy<2.2&&joy>.7?'bow':joy>2.9?'tie':'stand'):'joy';k=5;if(t==='joy')o.arm=Math.sin(T0*7)*.35;if(t==='wave')o.arm=Math.sin(T0*10)*.6;if(t==='flex')o.arm=Math.sin(T0*5)*.12;if(t!=='bow')face()}
  else if(p==='wall'||sim.wallV){wallT+=dt;const q=wallT;if(q<.35){t='brake';k=14;pos.x-=smooth(.12,.35,q)*.5-.0;}else{t='sit';k=9;pos.x-=.5+smooth(.35,.7,q)*1.1}yaw=q>.35?Math.PI*smooth(.35,.8,q):0;if(q>.9){cap.visible=true;face()}
    const w=Math.exp(-q*3.2)*Math.cos(q*19);st.pads.forEach(m=>{const d=Math.abs(m.position.z-sim.z);m.scale.x=1-.55*w*Math.exp(-d*d*.3);m.scale.z=1+.12*w*Math.exp(-d*d*.4)});
    if(q>.7&&q<1.1&&Math.random()<dt*70)snow.add(pos.x+rnd(.3),pos.y+2.1,pos.z+rnd(.4),0,-3,0,.16+Math.random()*.2,.7,.8)}
  else if(p==='fall'||p==='done'&&sim.fallKind){if(p==='fall'){t=sim.crashAir?'crouch':'crouch';k=8;gp=-sim.spin}else{t='sit';k=30;cap.visible=true;gp=0;yaw=Math.PI*.8;sYaw=yaw;face()}}
  o.skiX=view===1&&!shown?(p==='air'?.85*smooth(.1,.9,sim.airT):p==='slide'?.45:0):0;man.pose(t,1-Math.exp(-dt*k));
  sYaw+=(yaw-sYaw)*(1-Math.exp(-dt*(p==='gate'?99:7)));sRoll+=(roll-sRoll)*(1-Math.exp(-dt*7));o.yaw=-sYaw;o.roll=sRoll;
  const rolling=p==='fall';pGroup=(p==='gate'||p==='inrun'||rolling)?gp:pGroup+(gp-pGroup)*(1-Math.exp(-dt*(p==='slide'?16:7)));
  man.g.rotation.z=pGroup;man.solve(o);man.g.position.copy(pos);
  if(rolling){ // 玉の中心で回る
    const r=.35+sim.ball*.75;const c=V(0,.75,0).applyAxisAngle(V(0,0,1),pGroup);man.g.position.set(pos.x-c.x,pos.y+(sim.crashAir?.7:r*.9)-c.y,pos.z-c.z);
    ball.visible=!sim.crashAir;ball.position.set(pos.x,pos.y+r*.9,pos.z);ball.scale.setScalar(r*smooth(0,.12,sim.ball+.02));ball.rotation.z=-sim.spin}
  else ball.visible=false;
  man.g.updateMatrixWorld(true)}
const flyPitch=()=>clamp(sim.th+.50-sim.lean*.16,-.62,.06);
// ---------- カメラ
function camera(dt){const p=sim.phase,v=sim.v,W=cam.aspect<1.2;U.pov.value=0;let k=9,f=58,id=view+'';const d=V(Math.cos(sim.th),Math.sin(sim.th),0);const over=p==='fall'||p==='wall'||p==='done'||p==='stop'||p==='gate'&&view!==1&&false;
  const body=V(pos.x+.2,pos.y+.8,pos.z);let P=V(0,0,0),L=V(0,0,0);
  let vw=view;if(p==='gate')vw=6;if(vw===1&&(p==='fall'||p==='done'||p==='stop'||p==='wall'||shown))vw=5;
  if(p==='done'||p==='stop'||p==='wall'||(p==='slide'&&sim.brake>.4&&vw===0&&false))vw=vw===3?3:5;
  if(vw===0){
    if(p==='gate'||p==='inrun'){const g=smooth(0,1,sim.pt/2.2)*(p==='gate'?0:1);const D=lerp(3.4,4.5,g),h=lerp(1.55,1.95,g);P.set(pos.x-d.x*D-d.y*h,pos.y-d.y*D+d.x*h,lerp(.9,.5,g));L.set(pos.x+d.x*9,pos.y+d.y*9+lerp(.6,.9,g),0);f=lerp(56,68,clamp(v/26));k=14}
    else if(p==='air'){const a=smooth(0,1.3,sim.airT),e=sim.eff,l=smooth(0,.6,sim.landT)*(sim.landing?1:0);P.set(pos.x-lerp(4.3,4.0,a)-l*.6,pos.y+lerp(2.7,2.0,a),pos.z+lerp(.4,.05,a));const g=Math.max(P.y,ground(P.x,P.z)+1.1);P.y=g;L.set(pos.x+lerp(8,9,a),pos.y+lerp(-3.4,-3.3,a),pos.z*.6);f=lerp(66,70+e*4,a);k=10}
    else{const b=sim.brake;P.set(pos.x-5.6,pos.y+2.5+.0*b,pos.z+1.7);P.y=Math.max(P.y,ground(P.x,P.z)+1.0);L.set(pos.x+6,pos.y+lerp(-1.8,.4,smooth(150+O,200+O,pos.x)),pos.z);f=62;k=8}}
  else if(vw===1){U.pov.value=1;const e=man.eye.clone().applyMatrix4(man.root.matrixWorld);P.copy(e).add(V(.05,.03,0));const th=p==='air'?lerp(-.34,-.52,smooth(.2,2,sim.airT)):p==='slide'?sim.th*.7-.12:p==='gate'?-.62:sim.th*.75-.16;L.set(P.x+Math.cos(th)*10,P.y+Math.sin(th)*10,P.z+(p==='gate'?0:0));f=lerp(72,82,clamp(v/27));k=99}
  else if(vw===2){
    if(p==='gate'||p==='inrun'){ // 台の先の わきから見上げる
      if(p==='gate'||sim.s<inLen*.55){const q=inrun(Math.min(inLen,sim.s+lerp(5.2,11,clamp(sim.pt/3)*(p==='gate'?0:1))));P.set(q.x,q.y+1.0,.95);L.copy(body);f=46;id='2a';k=16}
      else{P.set(5.2,.75,3.3);L.set(pos.x,pos.y+.55,0);f=46;id='2b';k=50}}
    else if(p==='air'){const gx=pos.x+lerp(5.6,7.6,smooth(0,1.5,sim.airT));P.set(gx,Math.max(ground(gx,2.6)+.9,pos.y-lerp(1.2,3.0,smooth(0,2,sim.airT))),2.6);L.set(pos.x+.6,pos.y+.55,pos.z);f=50;id='2c';k=12}
    else{P.set(pos.x+8.5,0,3.2);P.y=ground(P.x,3.2)+1.1;L.copy(body);f=48;id='2c';k=9}}
  else if(vw===3){
    if(p==='gate'||p==='inrun'&&sim.s<inLen*.42){P.set(-66,inrunByX(-66).y+4.5,13);L.copy(body);f=clamp(2*Math.atan(3.2/P.distanceTo(body))*57.3,9,26);id='3a'}
    else if(p==='inrun'||p==='air'&&sim.airT<1.15){P.set(7,2.6,-17);P.y=Math.max(P.y,ground(7,-17)+2);L.copy(body);f=30;id='3b'}
    else if(p==='air'||p==='slide'&&pos.x<172+O||p==='fall'&&pos.x<172+O){P.set(JX+5,ground(JX+5,-24)+14,-25);L.copy(body);const D=P.distanceTo(body);f=clamp(2*Math.atan(4.2/D)*57.3,5,30);id='3c'}
    else{P.set(262+O,ground(262+O,-20)+4.5,-19);L.copy(body);const D=P.distanceTo(body);f=clamp(2*Math.atan(3.0/D)*57.3,6,40);id='3d'}k=60}
  else if(vw===6){ // スタート前：正面から カメラ目線
    const wd=cam.aspect>1.2?.62:0;const q=man.c.h*3.0;P.set(pos.x+d.x*q-d.y*.8,pos.y+d.y*q+d.x*1.0,.9);L.set(pos.x+d.x*-.2,pos.y+(wd?.84:.55)*man.c.h,0);const r=V(0,0,0).subVectors(L,P).cross(V(0,1,0)).normalize();L.addScaledVector(r,-wd);f=40;id='6';k=6}
  else{ // ゴール後：からだの正面へ まわる
    const ft=sim.wallV?Math.PI:sim.fallKind?Math.PI*.8:-1.18,r=sim.wallV?5.0:3.4,sit=sim.wallV||sim.fallKind,a=ft+(sit?.72:.30)+Math.sin(T0*.25)*.10;P.set(pos.x+Math.cos(a)*r,0,pos.z+Math.sin(a)*r);P.y=pos.y+(sit?1.35:1.35);L.set(pos.x,pos.y+(sit?.62:1.12),pos.z);if(cam.aspect>1.2){const q=V(0,0,0).subVectors(L,P).cross(V(0,1,0)).normalize();L.addScaledVector(q,-.85)}else L.y-=.55;f=40;id='5';k=4}
  if(id!==cutId){if(!(cutId===''||id==='5'))camCut=true;if(id==='5')camCut=true;cutId=id}
  if(camCut){cp.copy(P);ct.copy(L);fov=f;camCut=false}else{ // 速さのぶん おくれないよう、動いたぶんを先に足す
    const m=pos.clone().sub(pv);if(m.length()<6&&(vw===0||vw===2&&id!=='2b')){cp.add(m);ct.add(m)}const e=1-Math.exp(-dt*k);cp.lerp(P,e);ct.lerp(L,e);fov+=(f-fov)*(1-Math.exp(-dt*3.5))}
  pv.copy(pos);const mn=ground(cp.x,cp.z)+.35;if(vw!==1&&cp.y<mn&&cp.x>0)cp.y=mn;
  cam.position.copy(cp);cam.up.set(0,1,0);if(vw===1){cam.up.set(0,1,sRoll*.35);}cam.lookAt(ct);
  let ff=fov;if(W)ff=Math.min(88,2*Math.atan(Math.tan(fov*Math.PI/360)*Math.min(1.5,1.25/cam.aspect))*57.3);if(Math.abs(cam.fov-ff)>.01){cam.fov=ff;cam.updateProjectionMatrix()}}
// ---------- 表示
let lastKm='',lastD='';
function hud(){const p=sim.phase,h=$('#hud');const a=p==='air';h.classList.toggle('run',p==='inrun');h.classList.toggle('air',a&&sim.airT>.25);h.classList.toggle('dist',a||p==='slide');
  if(p==='inrun'){const k=Math.round(sim.v*3.6)+'';if(k!==lastKm)$('#km').textContent=lastKm=k}
  if(a||p==='slide'){const k=Math.max(0,sim.dist).toFixed(p==='slide'?1:0);if(k!==lastD)$('#dm').textContent=lastD=k}
  if(a){$('#zone').style.transform=`translateY(${(.5-clamp(sim.aim))*100}%)`;$('#mk').style.transform=`translateY(${(.5-clamp(sim.lean))*100}%)`;$('#zone').style.setProperty('--w',Math.min(80,(sim.zone+.06)*200)+'%');$('#g').classList.toggle('good',sim.eff>.8&&!sim.landing);$('#g').classList.toggle('bad',sim.tip>.15)}
  windHud();const nov=jumps<3;
  sel.classList.toggle('on',p==='gate'&&!paused);
  if(a&&(sim.cue||sim.landing)&&sim.phase==='air'){const v=V(pos.x,pos.y+.2,pos.z).project(cam),e=$('#ring');let x=(v.x*.5+.5)*innerWidth,y=(-v.y*.5+.5)*innerHeight;if(view===1||!(v.z<1)){x=innerWidth/2;y=innerHeight*.6}y=clamp(y,90,innerHeight-90);x=clamp(x,120,innerWidth-120);e.style.transform=`translate(${x}px,${y}px)`;if(sim.cue){e.className='on';e.querySelector('i').style.transform=`scale(${1+clamp(sim.ttc-.32,0,1.4)*2.1})`;e.classList.toggle('now',sim.ttc<.56)}else e.className='on hit'}
  if(paused||shown)say('');
  else if(p==='gate')say(`${rb('画面','がめん')}を ${rb('押','お')}すと スタート`,'low gate');
  else if(p==='inrun'){const l=(inLen-sim.s)/Math.max(1,sim.v);if(sim.released)say('');else if(!sim.hold)say(`${rb('押','お')}したままで しゃがむ`,'low');else if(l<.17)say('はなす！','hot');else if(nov&&l<2.4&&l>.17)say('<span class="rdy">まだ…</span>','');else say(nov&&sim.pt<3?`そのまま ${rb('押','お')}しつづける`:'','low')}
  else if(a){if(sim.landing)say('');else if(sim.cue)say(sim.ttc<.75?'':(sim.hold?'はなして、':'')+`${rb('輪','わ')}が ${rb('重','かさ')}なったら ポン！`,'low');else if(sim.tip>.2)say('ゆびを 下へ！','hot');else if(!sim.touched&&sim.airT>.35&&sim.airT<3.5)say(`${rb('押','お')}して 上下に ${rb('動','うご')}かす`,'low');else say('')}
  else if(p==='slide'&&sim.x>168+O&&sim.brake<.5&&sim.v>4)say(`${rb('押','お')}して ブレーキ`,'low hotb');else say('')}
// ---------- 進める
function stepAll(dt){keys(dt);if(slowT>0){slowT-=dt;scale+=(CFG.slowmo.scale-scale)*Math.min(1,dt*30)}else scale+=(1-scale)*Math.min(1,dt*4.5);
  const s=dt*scale;T0+=s;U.time.value=T0;const n=Math.max(1,Math.ceil(s/(1/240)));for(let i=0;i<n;i++){sim.step(s/n);while(sim.ev.length){const e=sim.ev.shift();onEv(e[0],e[1])}}
  for(let i=Lt.length-1;i>=0;i--)if((Lt[i][0]-=dt)<=0)Lt.splice(i,1)[0][1]();
  pose(s);sprays(s);snow.step(s);
  if(sim.phase==='slide'&&(!lastTr||sim.x-lastTr>.55)){lastTr=sim.x;const b=sim.brake;trail.put(man.skis.map(k=>{const w=V(0,0,0).setFromMatrixPosition(k.matrixWorld);return[w.x,landY(w.x)+ .035,w.z,.075+b*.75,sYaw*0]}))}
  cheerT=Math.max(0,cheerT-dt);const ooh=sim.phase==='air'?smooth(130,CFG.hill.HS+6,sim.dist)*.9:0;U.cheer.value+=((cheerT>0?1:ooh*.35)-U.cheer.value)*Math.min(1,dt*4);
  camera(dt);
  const f=man.g.position;st.sun.target.position.set(f.x,f.y+.6,f.z);st.sun.position.copy(st.sun.target.position).addScaledVector(U.sun.value,25);
  if(sim.phase==='air'){const c=-(sim.h)*.45;const q=U.sun.value;st.sun.target.position.x+=c*q.x*1.2;st.sun.target.position.y-=sim.h*.35;st.sun.target.position.z+=c*q.z*1.2;st.sun.position.copy(st.sun.target.position).addScaledVector(q,25);}
  st.sun.target.updateMatrixWorld();const ex=sim.phase==='air'?Math.max(4.2,3.4+sim.h*.62):4.2,sc=st.sun.shadow.camera;if(Math.abs(sc.right-ex)>.25){sc.left=sc.bottom=-ex;sc.right=sc.top=ex;sc.updateProjectionMatrix()}
  flakes.u.uC.value.copy(cam.position).add(V(6,0,0));const wx=-sim.head*1.5,wz=sim.cross*1.5;U.wind.value.set(-sim.head,sim.cross);drift.x+=(wx-.3)*s;drift.z+=wz*s;flakes.u.uD.value.copy(drift);
  flakes.u.uV.value.set(sim.phase==='air'||sim.phase==='slide'||sim.phase==='inrun'?(view===3?0:sim.v*Math.cos(sim.th)):0,view===3?0:sim.v*Math.sin(sim.th),0);flakes.u.uV.value.x-=wx;flakes.u.uV.value.z-=wz;
  st.sky.position.copy(cam.position);
  const gust=sim.head*.12+Math.sin(T0*1.7)*.5+Math.sin(T0*4.1+1)*.3+Math.sin(T0*.6)*.4,ph=sim.phase;
  snd.update({wind:sim.head,cross:sim.cross,v:ph==='gate'?0:sim.v,slide:ph==='inrun'||ph==='slide',ice:ph==='inrun',crouch:sim.crouch,air:ph==='air',airT:sim.airT,h:sim.h,lean:sim.lean,eff:sim.eff,landing:sim.landing,brake:sim.brake,gust,near:smooth(-60,190+O,sim.x),ooh});
  hud()}
function wind0(){}
const drift=V(0,0,0);
// 風のしるし：上が飛ぶ向き。矢印は 風が ふいていく向き
function windName(h,c){return Math.abs(c)>Math.abs(h)*1.6?'横風':h>=0?'向かい風':'追い風'}
let wn='',wv='';
function windHud(){const p=sim.phase,e=$('#wind'),on=!paused&&!shown&&(p==='gate'||p==='inrun'||p==='air');e.classList.toggle('on',on);if(!on)return;const h=sim.head,c=sim.cross,m=Math.hypot(h,c),n=windName(h,c);
  $('#wa').style.transform=`rotate(${Math.atan2(c,-h)*57.3}deg) scale(${(.62+.12*Math.min(4,m)).toFixed(2)})`;const v=m.toFixed(1);if(v!==wv)$('#wm').textContent=wv=v;if(n!==wn){wn=n;$('#wt').innerHTML=n==='横風'?rb('横風','よこかぜ'):n==='追い風'?`${rb('追','お')}い${rb('風','かぜ')}`:`${rb('向','む')}かい${rb('風','かぜ')}`}
  e.classList.toggle('good',h>1.6);e.classList.toggle('poor',h<-.4);$('#wh').textContent=p!=='gate'?'':h>1.6?'いい風！':h<-.4?'待てば 変わる':''}
// ---------- 選手をえらぶ
let wish='';
function choose(id){if(ready(id)){wish='';if(id!==who||hiT>2){snd.play('tap');pick(id)}drawSel()}else{snd.play('tap');wish=id;drawSel();load(id).then(()=>{if(wish===id&&sim.phase==='gate')choose(id)}).catch(()=>{if(wish===id){wish='';drawSel()}})}}
function drawSel(){const c=CHARS[wish||who];sel.querySelectorAll('button').forEach(b=>b.classList.toggle('me',b.dataset.k===(wish||who)));$('#cn').textContent=c.full;$('#ct').textContent=wish?'よびだし中…':c.tag;$('#cb').innerHTML=['伸び','安定','踏み切り'].map((n,i)=>`<div><b>${n}</b>${[1,2,3,4,5].map(q=>`<i class="${q<=c.bars[i]?'f':''}"></i>`).join('')}</div>`).join('')}
sel.querySelector('.ps').innerHTML=Object.entries(CHARS).map(([k,c])=>`<button data-k="${k}" aria-label="${c.name}"><img src="model/face_${k}.jpg?v=20261231a" alt="" draggable="false"><span>${c.name}</span></button>`).join('');
sel.querySelectorAll('button').forEach(b=>b.onclick=()=>{choose(b.dataset.k);b.blur()});drawSel();
function resize(){const w=innerWidth,h=innerHeight;R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();document.body.classList.toggle('ask',w<h&&w<600)}
addEventListener('resize',resize);resize();
let last=0,manual=false,acc=0,cnt=0;
function loop(t){requestAnimationFrame(loop);if(manual)return;const raw=last?(t-last)/1000:1/60;last=t;const dt=Math.min(1/30,raw);const live=!paused&&!document.body.classList.contains('ask')&&!document.hidden;
  if(live)stepAll(dt);else{T0+=dt*.4;U.time.value=T0}
  R.render(S,cam);frames++;
  // おそい端末では 解像度を下げる（遊び方を読んでいる間も）
  if(!document.hidden&&raw<3){acc+=raw;cnt++;if(acc>1.6){const f=cnt/acc;if(f<48&&pr>.75){pr=Math.max(.75,pr*.86);resize()}acc=cnt=0}}}
stepAll(1/60);camCut=true;
// 絵の準備は うらで進めて、画面を止めない
try{await R.compileAsync(S,cam)}catch(e){}
$('#ver').textContent=VERSION;$('#load').remove();$('#help').classList.add('on');
window.__game={get state(){return sim},sim,cam,get man(){return man},choose,scene:S,R,snow,snd,CFG,get entities(){return[man]},get frames(){return frames},
  api:{manual(b=true){manual=b;last=0},start,again,tick(n=1,dt=1/60){for(let i=0;i<n;i++)stepAll(dt);frames++},draw(){R.render(S,cam)},view(i){view=i;camCut=true;$('#vn').textContent=VIEWS[i]},press:()=>inp.down(200),move:l=>{sim.touched=true;sim.steer(l)},release:()=>inp.up(),tap(){inp.down(200);inp.up()},get(){return{head:sim.head,cross:sim.cross,phase:sim.phase,s:sim.s,left:(inLen-sim.s)/Math.max(1,sim.v),v:sim.v,x:sim.x,y:sim.y,h:sim.h,dist:sim.dist,ttc:sim.ttc,cue:sim.cue,airT:sim.airT,aim:sim.aim,lean:sim.lean,eff:sim.eff,result:sim.result,shown}},info:()=>({...R.info.render,pr})}};
requestAnimationFrame(loop);
// のこりの選手は うらで読んでおく
(async()=>{for(const id in CHARS)try{await load(id);if(!MEN[id]){const q=MEN[id]=new Skier(CHARS[id]);q.g.visible=false;S.add(q.g);q.solve({});await R.compileAsync(q.g,cam,S)}}catch(e){console.warn(e)}window.__game.loaded=true})();
