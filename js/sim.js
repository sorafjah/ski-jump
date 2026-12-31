// 遊びの中身。画面なしで動く（node で試算できる）
import {CFG,STAT} from './cfg.js?v=20261231a';
import {inrun,inLen,O,landY,landTh,landDist,clamp,lerp,smooth} from './hill.js?v=20261231a';
export class Sim{
  constructor(seed=1){this.seed=seed;this.wt=seed%200;this.st=STAT.jersey;this.reset()}
  reset(){Object.assign(this,{phase:'gate',t:0,pt:0,s:.4,v:0,x:0,y:0,z:0,vx:0,vy:0,th:0,hold:false,crouch:0,
    lean:.3,leanV:0,want:.55,aim:.55,eff:0,tip:0,landing:false,landT:0,airT:0,jumpErr:null,jumpQ:0,released:false,
    dist:0,result:null,brake:0,tele:0,wob:0,ev:[],touched:false,h:0,ttc:9,fallKind:'',effSum:0,effN:0,spin:0,ball:0,cue:false,wallV:0,zone:.13,landQ:0,grace:0,cl0:null,windN:0,windS:0});this.breeze(0);
    this.seed=(this.seed*16807+11)%2147483647;this.ph=this.seed%1000/100;this.place()}
  // 風：head=向かい風（マイナスは追い風） cross=横風（プラスは右へ）。すべり出すと ゆっくりになる
  breeze(dt){const W=CFG.wind;this.wt+=dt*(this.phase==='gate'?1:W.fly);const t=this.wt;this.head=W.base+W.a*Math.sin(t*.33)+W.b*Math.sin(t*.81+1.3);this.cross=W.cross*Math.sin(t*.27+2)+W.crossB*Math.sin(t*.63+1)}
  emit(n,d){this.ev.push([n,d])}
  place(){const p=inrun(this.s);this.x=p.x;this.y=p.y;this.th=p.th}
  // 指やキー
  press(){this.hold=true;
    if(this.phase==='gate'){this.go()}
    else if(this.phase==='air'){if(this.cue)this.prepLand();else this.touched=true}}
  release(){if(!this.hold)return;this.hold=false;
    if(this.phase==='inrun'){const left=(inLen-this.s)/Math.max(1,this.v);
      if(left<CFG.jump.early&&!this.released){this.released=true;this.jumpErr=-(left-CFG.jump.latency);this.emit('kick')}}
    else if(this.phase==='air'){
      if(this.jumpErr===null){if(this.airT<CFG.jump.late){this.jumpErr=this.airT+CFG.jump.latency;this.kick()}}
      }}
  go(){this.phase='inrun';this.pt=0;this.v=1.2;this.emit('go')}
  prepLand(){if(this.phase==='air'&&!this.landing&&this.airT>.5){this.landing=true;this.landT=0;this.landTtc=this.ttc;this.vy+=.7;this.emit('prep')}}
  steer(v){this.want=clamp(v)} // 0=おこす 1=前にたおす
  kick(){const J=CFG.jump,e=this.jumpErr;this.jumpQ=Math.exp(-e*e/(2*J.sigma*J.sigma));
    const dv=lerp(J.vMin,J.vMax*this.st.jump,this.jumpQ);this.vy+=dv;this.vx+=.9*this.jumpQ;this.emit('jump',this.jumpQ)}
  step(dt){this.t+=dt;this.pt+=dt;this.breeze(dt);const C=CFG,g=C.g;
    if(this.phase==='inrun'){
      const I=C.inrun;this.crouch+=((this.hold||this.released?1:0)-this.crouch)*Math.min(1,dt*7);
      const p=inrun(this.s),a=g*1.04*(Math.sin(-p.th)-I.mu*Math.cos(p.th))-lerp(I.dragStand,I.drag,this.crouch)/this.st.acc**6*this.v*this.v;
      this.v=Math.max(1,this.v+a*dt);this.s+=this.v*dt;
      if(this.s>=inLen){const q=inrun(inLen);this.x=q.x;this.y=q.y;this.vx=this.v*Math.cos(q.th);this.vy=this.v*Math.sin(q.th);
        this.lipV=this.v;this.phase='air';this.pt=0;this.airT=0;this.lean=.25;this.emit('lip');if(this.jumpErr!==null)this.kick()}
      else this.place()}
    else if(this.phase==='air')this.air(dt);
    else if(this.phase==='slide')this.slide(dt);
    else if(this.phase==='fall')this.fall(dt);
    else if(this.phase==='wall'&&this.pt>2.6||this.phase==='stop'&&this.pt>1.1)this.finish()}
  air(dt){const A=CFG.air;this.airT+=dt;const T=this.airT;
    if(this.jumpErr===null&&T>=CFG.jump.late){this.jumpErr=.3;this.jumpQ=0;this.emit('jump',0)}
    const W=CFG.wind,up=1+this.head*W.k*this.st.wind,v=Math.hypot(this.vx,this.vy),n=smooth(.6,2.2,T);this.windS+=this.head*dt;this.windN+=dt; // 向かい風ほど うく力が ふえる
    // ちょうどいい前傾は、風にのって ゆっくり うごく
    this.aim=lerp(.42,.66,smooth(.1,1.3,T))+n*(.075*Math.sin(T*.7+this.ph)+.02*Math.sin(T*1.6+this.ph*2.3));
    const gust=n*A.gust*this.st.gust*(1+Math.abs(this.cross)*W.gust)*(Math.sin(T*3.1+this.ph*1.7)+.6*Math.sin(T*5.3+this.ph));
    let tgt=this.touched?this.want:.40;if(this.touched){const d=this.aim-tgt;tgt+=d*A.assist*smooth(.34,.1,Math.abs(d))}tgt+=gust;const fo=A.follow*this.st.turn;
    this.leanV+=((tgt-this.lean)*fo*fo-2*fo*A.spring*this.leanV)*dt;this.lean=clamp(this.lean+this.leanV*dt,-.1,1.15);
    this.off=this.lean-this.aim;this.zone=A.flat*this.st.zone;const e=Math.max(0,Math.abs(this.off)-this.zone)/(A.width*this.st.zone);
    this.eff=Math.exp(-e*e)*(.93+.07*Math.exp(-((this.off/.07)**2)));this.effSum+=this.eff*dt;this.effN+=dt;
    let L=lerp(A.liftMin,A.liftMax,this.eff)*smooth(-.05,.75,T)*this.st.lift*up,Dg=lerp(A.dragBad,A.dragMin,this.eff)*this.st.drag;
    if(this.landing){this.landT+=dt;const k=smooth(0,.45,this.landT);L*=lerp(1,A.landLift,k);Dg=lerp(Dg,A.landDrag,k)}
    const lx=-this.vy/v,ly=this.vx/v;
    this.vx+=(L*lx-Dg*this.vx/v)*v*v*dt;this.vy+=(L*ly-Dg*this.vy/v)*v*v*dt-CFG.g*dt;
    this.x+=this.vx*dt;this.y+=this.vy*dt;this.v=v;this.th=Math.atan2(this.vy,this.vx);
    this.z=n*.6*Math.sin(T*.8+this.ph)+this.cross*.55*smooth(.4,4.5,T);
    // 前に たおれすぎると ころぶ
    this.tip=clamp(this.tip+(this.off>A.tipOver&&this.lean>.93&&!this.landing?dt/A.tipTime:-dt*1.4),0,1);
    const gy=landY(this.x),sl=landTh(this.x);this.h=this.y-gy;
    const cl=Math.sin(sl)*this.vx-Math.cos(sl)*this.vy; // 地面にちかづく速さ
    this.ttc=cl>.2?this.h*Math.cos(sl)/cl:9;this.dist=landDist(this.x);
    this.cue=!this.landing&&T>2&&this.jumpErr!==null&&this.ttc<(this.cue?CFG.land.cue+.8:CFG.land.cue);
    if(this.tip>=1){this.crash('tip');return}
    if(this.h<=0){ // ふれた直後に押しても 間に合う
      if(!this.landing&&this.jumpErr!==null&&(this.grace+=dt)<CFG.land.grace){this.y=gy;this.h=0;if(this.cl0===null)this.cl0=cl;return}
      this.touch(this.cl0===null?cl:this.cl0,sl)}}
  touch(cl,sl){this.dist=Math.round(landDist(this.x)*2)/2;this.y=landY(this.x);const L=CFG.land;this.impact=cl;
    const vt=this.vx*Math.cos(sl)+this.vy*Math.sin(sl);this.v=vt;
    let q=0;if(this.landing){const a=this.landT,k=this.st.land;q=a<L.best[0]/k?.5:a<=L.best[1]*k?1:Math.max(.5,.9-(a-L.best[1]*k)*.9)}
    this.landQ=q;this.tele=q>=.95?1:0;
    const k=!this.landing?'miss':this.landT>L.ok*this.st.land?'early':cl>L.hard?'hard':'';if(k){this.landQ=0;this.crash(k);return}
    this.phase='slide';this.pt=0;this.th=sl;this.emit('land',{q,cl})}
  crash(k){this.fallKind=k;this.phase='fall';this.pt=0;if(k==='tip'){this.crashAir=true;this.vy+=1}else{this.crashAir=false}
    this.v=Math.max(9,this.vx/Math.cos(landTh(this.x)));this.emit('fall',k)}
  fall(dt){ // 雪玉になって ころがる
    const gy=landY(this.x),sl=landTh(this.x);
    if(this.crashAir){this.vy-=CFG.g*1.3*dt;this.x+=this.vx*dt;this.y+=this.vy*dt;this.spin+=dt*7;this.h=this.y-gy;
      if(this.y<=gy){this.crashAir=false;this.dist=Math.round(landDist(this.x)*2)/2;this.y=gy;this.v=Math.max(9,this.vx*.75);this.pt=0;this.emit('puff')}
      return}
    this.ball=Math.min(1,this.ball+dt*.8);
    const flat=smooth(150+O,215+O,this.x);this.v+=(CFG.g*(Math.sin(-sl)*.8)-lerp(.004,.02,flat)*this.v*this.v-lerp(.6,4.2,flat))*dt;this.v=Math.max(0,this.v);
    this.x+=this.v*Math.cos(sl)*dt;this.y=landY(this.x);this.th=sl;this.spin+=this.v/(.35+this.ball*.75)*dt;
    if(this.v<.6){this.v=0;this.phase='done';this.pt=0;this.emit('pop');this.finish()}}
  slide(dt){const S=CFG.slide,sl=landTh(this.x);this.th=sl;
    const can=this.x>150+O;this.brake+=((this.hold&&can?1:0)-this.brake)*Math.min(1,dt/S.brakeRamp*2.2);
    const mu=S.mu,a=CFG.g*(Math.sin(-sl)-mu*Math.cos(sl))-S.drag*this.v*this.v-S.brake*this.brake;
    this.v+=a*dt;this.x+=this.v*Math.cos(sl)*dt;this.y=landY(this.x);this.z*=1-dt*.6;
    if(this.pt>1.4)this.tele=Math.max(0,this.tele-dt*1.6);
    if(this.x>=CFG.hill.wall){this.x=CFG.hill.wall;this.wallV=this.v;this.phase='wall';this.pt=0;this.emit('wall',this.v);this.v=0}
    else if(this.v<=.25){this.v=0;this.phase='stop';this.pt=0;this.emit('stop')}}
  finish(){if(this.result)return;const fell=!!this.fallKind,e=this.effN?this.effSum/this.effN:0;
    this.phase='done';
    // 飛型点（60点まんてん）：空中の安定と 着地
    const st=Math.max(0,60-(1-e)*22-(fell?32:this.landQ>=.95?0:6+(1-this.landQ)*12)-(this.wallV?3:0));
    this.result={style:Math.round(st*2)/2,wind:this.windN?this.windS/this.windN:0,why:this.fallKind,dist:this.dist,fell,wall:!!this.wallV,jumpQ:this.jumpQ,jumpErr:this.jumpErr,eff:e,landQ:this.landQ,kmh:this.lipV*3.6};this.emit('done',this.result)}
}
