// 選手：3Dモデルズの4人（tools/bake.py で骨15本に まとめたもの）。姿勢は手足の位置から計算する
import {T,U} from './gfx.js?v=20261231a';
import {clamp,lerp,smooth} from './hill.js?v=20261231a';
const V=(x,y,z)=>new T.Vector3(x,y,z),A3=a=>V(a[0],a[1],a[2]);
const NB=15; // 0腰 1胸 2頭 3-4もも 5-6すね 7-8足 9-10上うで 11-12前うで 13-14手 15〜ゆれる骨（髪・上着のすそ）
const LEG=.84,ARM=.54; // 姿勢の表の もとになる 足とうでの長さ
// ---- 姿勢（足もとの まん中が原点、前=+x）
const F=(x,z,yaw=0,roll=0,pitch=0,heel=0)=>[x,z,yaw,roll,pitch,heel];
export const POSE={
  gate:{h:[-.36,.56],p:.12,c:.42,d:-.05,L:F(.0,-.17),R:F(0,.17),l:[-.10,-.50,-.17],r:[-.10,-.50,.17]},
  crouch:{h:[-.235,.44],p:1.02,c:1.50,d:-1.12,L:F(.0,-.17,0,0,0,.02),R:F(0,.17,0,0,0,.02),l:[-.03,-.53,-.03],r:[-.03,-.53,.03]},
  up:{h:[-.10,.70],p:.35,c:.75,d:-.5,L:F(.0,-.17),R:F(0,.17),l:[-.15,-.50,-.10],r:[-.15,-.50,.10]},
  kick:{h:[.27,.975],p:.42,c:.55,d:-.30,L:F(0,-.15,0,0,0,.30),R:F(0,.15,0,0,0,.30),l:[-.20,-.48,-.10],r:[-.20,-.48,.10]},
  flyB:{h:[.44,.90],p:.50,c:.70,d:-.42,L:F(0,-.17,-.24,.26,0,.42),R:F(0,.17,.24,-.26,0,.42),l:[.02,-.46,-.24],r:[.02,-.46,.24]},
  flyM:{h:[.68,.785],p:.86,c:1.02,d:-.62,L:F(0,-.20,-.32,.34,0,.72),R:F(0,.20,.32,-.34,0,.72),l:[-.02,-.51,-.12],r:[-.02,-.51,.12]},
  flyF:{h:[.875,.60],p:1.13,c:1.28,d:-.80,L:F(0,-.20,-.32,.34,0,1.0),R:F(0,.20,.32,-.34,0,1.0),l:[-.02,-.52,-.08],r:[-.02,-.52,.08]},
  prep:{h:[.12,.88],p:.12,c:.22,d:-.12,L:F(.16,-.13,-.03),R:F(-.16,.13,.03,0,0,.2),l:[.12,-.16,-.44],r:[.12,-.16,.44]},
  tele:{h:[.02,.60],p:.06,c:.12,d:.0,L:F(.36,-.10),R:F(-.36,.10,0,0,0,.72),l:[.02,-.05,-.50],r:[.02,-.05,.50]},
  two:{h:[-.16,.52],p:.55,c:.85,d:-.55,L:F(.02,-.17),R:F(-.02,.17),l:[.30,-.32,-.30],r:[.30,-.32,.30]},
  run:{h:[-.08,.76],p:.20,c:.42,d:-.25,L:F(.03,-.17),R:F(-.03,.17),l:[.10,-.40,-.28],r:[.10,-.40,.28]},
  brake:{h:[-.05,.64],p:.30,c:.55,d:-.35,L:F(.05,-.20),R:F(-.05,.18),l:[.22,-.22,-.42],r:[.22,-.22,.42]},
  stand:{h:[0,.95],p:0,c:.03,d:.02,L:F(0,-.17),R:F(0,.17),l:[.05,-.48,-.16],r:[.05,-.48,.16]},
  joy:{h:[0,.95],p:-.03,c:-.14,d:-.12,L:F(0,-.17),R:F(0,.17),l:[.10,.44,-.24],r:[.10,.44,.24]},
  hi:{h:[-.36,.56],p:.08,c:.22,d:-.05,L:F(.0,-.17),R:F(0,.17),l:[-.10,-.50,-.17],r:[.16,.34,.24]},
  wave:{h:[0,.95],p:-.02,c:-.06,d:-.04,L:F(0,-.17),R:F(0,.17),l:[.14,-.30,-.20],r:[.14,.42,.22]},
  flex:{h:[0,.93],p:.04,c:-.04,d:0,L:F(0,-.19),R:F(0,.19),l:[.10,.17,-.27],r:[.10,.17,.27]},
  bow:{h:[-.10,.94],p:.55,c:.95,d:-.10,L:F(0,-.15),R:F(0,.15),l:[.10,-.50,-.05],r:[.10,-.50,.05]},
  tie:{h:[0,.95],p:0,c:.02,d:.06,L:F(0,-.15),R:F(0,.15),l:[.05,-.50,-.10],r:[.235,-.10,-.13]},
  sit:{h:[-.42,.10],p:-.10,c:.12,d:.05,L:F(.28,-.24,-.35,0,.5),R:F(.28,.24,.35,0,.5),l:[.0,-.46,-.26],r:[.0,-.46,.26]}
};
const flat=p=>[...p.h,p.p,p.c,p.d,...p.L,...p.R,...p.l,...p.r];
const FP=Object.fromEntries(Object.entries(POSE).map(([k,v])=>[k,flat(v)]));
const _q=new T.Quaternion,_m=new T.Matrix4,_a=V(0,0,0),_b=V(0,0,0),_c=V(0,0,0);
function basis(o,d,xh,out){const y=d.clone().negate(),z=_c.crossVectors(xh,y).normalize().clone(),x=V(0,0,0).crossVectors(y,z);return out.makeBasis(x,y,z).setPosition(o)}
const rz=(v,a)=>{const c=Math.cos(a),s=Math.sin(a),x=v.x*c-v.y*s;v.y=v.x*s+v.y*c;v.x=x;return v};
function ik(A,B,l1,l2,pole){const d=B.clone().sub(A);let L=d.length();const mx=(l1+l2)*.9985;if(L>mx){d.multiplyScalar(mx/L);L=mx;B=A.clone().add(d)}L=Math.max(L,Math.abs(l1-l2)+.02);
  d.normalize();const c=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),s=Math.sqrt(1-c*c),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
  return{mid:A.clone().addScaledVector(d,l1*c).addScaledVector(p,l1*s),end:B,p}}
// ---------- モデルを読む
const VQ='?v=20261231a',BODY={};
export const ready=id=>BODY[id]&&BODY[id].ok;
export function load(id){if(BODY[id])return BODY[id].p;const B=BODY[id]={ok:null};return B.p=(async()=>{
  const r=await fetch(`model/${id}.bin${VQ}`);if(!r.ok)throw new Error(id);const b=await r.arrayBuffer(),n=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n;
  const pic=async(f,srgb)=>{const t=await new T.TextureLoader().loadAsync(`model/${f}${VQ}`);t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;return t};
  const fl={value:0},C=CHARS[id];
  H.mesh=await Promise.all(H.parts.map(async d=>{const g=new T.BufferGeometry(),q=new Uint16Array(b,o+d.pos,d.v*4),p=new Float32Array(d.v*3);for(let i=0;i<d.v;i++)for(let k=0;k<3;k++)p[i*3+k]=H.lo[k]+q[i*4+k]*H.sc[k];
    g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(b,o+d.nor,d.v*4),4,true));
    g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(b,o+d.ji,d.v*4),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(b,o+d.jw,d.v*4),4,true));g.setIndex(new T.BufferAttribute(new(d.big?Uint32Array:Uint16Array)(b,o+d.idx,d.i),1));
    const m=new T.MeshStandardMaterial({roughness:Math.max(.45,d.rough),envMapIntensity:.7,side:d.two?T.DoubleSide:T.FrontSide});
    if(d.kind==='t'){const u=new Uint16Array(b,o+d.uv,d.v*2),w=new Float32Array(d.v*2);for(let i=0;i<d.v;i++)for(let k=0;k<2;k++)w[i*2+k]=d.uo[k]+u[i*2+k]/65535*d.us[k];g.setAttribute('uv',new T.BufferAttribute(w,2));m.map=await pic(d.map,1);if(d.nmap)m.normalMap=await pic(d.nmap);
      const gl=/Skin|Eye|Ear/.test(d.name)?C.glow:0;if(gl){m.emissive.setScalar(gl);m.emissiveMap=m.map}}
    if(d.kind==='c'){const c=new Uint8Array(b,o+d.col,d.v*4),w=new Float32Array(d.v*3),k=new T.Color;for(let i=0;i<d.v;i++){k.setRGB(c[i*4]/255,c[i*4+1]/255,c[i*4+2]/255,T.SRGBColorSpace);w.set([k.r,k.g,k.b],i*3)}g.setAttribute('color',new T.BufferAttribute(w,3));m.vertexColors=true}
    if(d.kind==='line'){m.color.set('#0c0708');m.roughness=1;m.envMapIntensity=0}
    if(d.kind==='glass'){m.color.set('#dfe9f2');m.transparent=true;m.opacity=.10;m.roughness=.1;m.depthWrite=false}
    const cloth=/Clothes|Hoodie|Denim|Line|ojisan|Trainer/.test(d.name)?1:0,nk=H.J.neck[1];
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uTime:U.time,uFl:fl,uPov:U.pov,uCl:{value:new T.Vector4(cloth*C.flap,C.flapTo,nk-.07,cloth&&d.kind!=='line'?C.lift:0)}});
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vB;uniform float uTime,uFl;uniform vec4 uCl;').replace('#include <begin_vertex>',`#include <begin_vertex>\nvB=position;
       {float f=smoothstep(.17,.30,position.y)*(1.-smoothstep(uCl.y-.06,uCl.y,position.y))*uCl.x;transformed+=normal*(sin(position.y*40.+uTime*61.)*sin(position.z*34.-uTime*47.+position.x*28.))*.006*uFl*f;}`);
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vB;uniform float uPov;uniform vec4 uCl;')
      .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb+=uCl.w*vec3(.85,.93,1.15)*smoothstep(.10,.0,dot(diffuseColor.rgb,vec3(.33)));if(uPov>.5&&vB.y>uCl.z&&abs(vB.z)<.17)discard;')
      .replace('#include <opaque_fragment>',`{vec3 Vv=normalize(vViewPosition);float rm=pow(1.-max(dot(Vv,normal),0.),3.);outgoingLight+=(diffuseColor.rgb*.8+.03)*vec3(.5,.62,.8)*rm*.45;}\n#include <opaque_fragment>`)};
    m.customProgramCacheKey=()=>'hito';return{g,m,sh:d.kind!=='glass'&&d.kind!=='line',rc:!/Skin|Eye|Ear/.test(d.name)&&d.kind!=='line'}}));
  H.fl=fl;const J=H.J,av=(a,b)=>A3(a).add(A3(b)).multiplyScalar(.5),D=H.D={};const L=(a,b)=>A3(a).distanceTo(A3(b));
  D.hip=av(...J.hip);D.hz=Math.abs(J.hip[1][2]);D.pel=D.hip.clone();D.pel.y+=.02;D.TH=L(J.hip[1],J.knee[1]);D.SH=L(J.knee[1],J.ank[1]);D.UA=L(J.sho[1],J.elb[1]);D.FA=L(J.elb[1],J.wri[1]);
  D.chest=A3(J.chest);D.neck=A3(J.neck);D.cO=D.chest.clone().sub(D.pel);D.nO=D.neck.clone().sub(D.chest);D.sO=A3(J.sho[1]).sub(D.chest);D.ank=J.ank[1][1]+.034;D.toe=J.toe[1][0]-J.ank[1][0]+.02;D.fy=Math.atan2(J.toe[1][2]-J.ank[1][2],J.toe[1][0]-J.ank[1][0]);D.arm=(D.UA+D.FA)/ARM;D.eye=(H.top-J.neck[1])*.48;
  // もとの姿勢での 骨の位置と向き
  const m=()=>new T.Matrix4,X=V(1,0,0),bs=(a,b)=>basis(A3(a),A3(b).sub(A3(a)).normalize(),X,m());
  H.bind=[m().makeTranslation(D.pel),m().makeTranslation(D.chest),m().makeTranslation(D.neck),...[0,1].map(i=>bs(J.hip[i],J.knee[i])),...[0,1].map(i=>bs(J.knee[i],J.ank[i])),...[0,1].map(i=>m().makeRotationY(i?-D.fy:D.fy).setPosition(A3(J.ank[i]))),
    ...[0,1].map(i=>bs(J.sho[i],J.elb[i])),...[0,1].map(i=>bs(J.elb[i],J.wri[i])),...[0,1].map(i=>basis(A3(J.wri[i]),A3(J.wri[i]).sub(A3(J.elb[i])).normalize(),X,m())),...H.ext.map(e=>m().makeTranslation(A3(e.p)))];
  B.ok=H;return H})().catch(e=>{delete BODY[id];throw e})} // 失敗したら つぎに押したとき 読みなおす
export class Skier{
  constructor(c){const H=this.H=BODY[c.id].ok,D=this.D=H.D;this.c=c;c.h=H.top*H.s/1.78;this.gz=0;this.g=new T.Group();this.root=new T.Group();this.g.add(this.root);this.root.scale.setScalar(H.s);
    this.bones=H.bind.map(()=>{const b=new T.Bone;b.matrixAutoUpdate=false;this.root.add(b);return b});
    this.bind=H.bind;const sk=new T.Skeleton(this.bones,this.bind.map(m=>m.clone().invert()));
    this.body=H.mesh.map(q=>{const o=new T.SkinnedMesh(q.g,q.m);o.castShadow=q.sh;o.receiveShadow=q.rc;o.frustumCulled=false;this.root.add(o);o.bind(sk,new T.Matrix4());return o});
    this.head=new T.Group();this.root.add(this.head);this.skis=[0,1].map(i=>{const s=this.ski(c);this.root.add(s);return s});
    this.cur=FP.gate.slice();this.fl=0;this.sw=0;this.pose('gate',1)}
  ski(c){const s=new T.Group(),L=2.46,n=40,hw=.056,p=[],u=[],ii=[];const Z=x=>{const t=(x+.98)/L;return hw*(t>.93?Math.sqrt(Math.max(0,1-((t-.93)/.07)**2))*.98+.02:t<.03?.9:1-.06*Math.sin(t*3.14))},Y=x=>x>1.05?((x-1.05)/.43)**2*.13:0;
    for(let i=0;i<=n;i++){const x=-.98+L*(1-(1-i/n)**1.25),z=Z(x),y=Y(x);for(const[a,b]of[[-1,.014],[1,.014],[1,0],[-1,0]]){p.push(x,y+b+.0,a*z);u.push(x,a)}}
    const q=(a,b,cc,d)=>ii.push(a,b,cc,a,cc,d);for(let i=0;i<n;i++){const a=i*4,b=a+4;for(let k=0;k<4;k++)q(a+k,a+(k+1)%4,b+(k+1)%4,b+k)}q(0,3,2,1);
    let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ii);g=g.toNonIndexed();g.computeVertexNormals();
    const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.28,envMapIntensity:1});const C=['a','b','c'].map(k=>new T.Color(c['ski'+k]));
    m.onBeforeCompile=s=>{C.forEach((v,i)=>s.uniforms['s'+i]={value:v});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vS;varying float vU;').replace('#include <begin_vertex>','#include <begin_vertex>\nvS=uv;vU=normal.y;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vS;varying float vU;uniform vec3 s0,s1,s2;').replace('#include <color_fragment>',`{float x=vS.x;vec3 c=s0;c=mix(c,s1,smoothstep(.0,.004,x-.42-abs(vS.y)*.10));c=mix(c,s2,smoothstep(.0,.004,x-.36-abs(vS.y)*.10)*(1.-smoothstep(.0,.004,x-.42-abs(vS.y)*.10)));c=mix(c,s2,step(x,-.62));c=mix(c,s0,step(1.18,x));
        if(vU<-.3){c=mix(vec3(.06,.07,.09),s1,step(.3,x)*step(x,1.1)*step(abs(vS.y),.62));}diffuseColor.rgb=c;}`)};
    const k=new T.Mesh(g,m);k.castShadow=true;s.add(k);const b=new T.Mesh(new T.BoxGeometry(.30,.028,.075),new T.MeshStandardMaterial({color:'#20262d',roughness:.5}));b.position.set(.05,.026,0);s.add(b);return s}
  // 目標の姿勢へ なめらかに
  pose(n,k){const t=typeof n==='string'?FP[n]:n;for(let i=0;i<t.length;i++)this.cur[i]+=(t[i]-this.cur[i])*k}
  static mix(a,b,t){const A=typeof a==='string'?FP[a]:a,B=FP[b];return A.map((v,i)=>v+(B[i]-v)*t)}
  solve(o={}){const c=this.cur,[hx,hy,pp,cp,dp]=c,D=this.D,m=new T.Matrix4,B=this.bones,set=(i,x)=>B[i].matrix.copy(x);
    const roll=o.roll||0,sx=o.sway||0;
    let H=V(hx,hy,sx);const feet=[0,1].map(i=>{const q=5+i*6,f=c.slice(q,q+6);return{p:V(f[0],0,f[1]),yaw:f[2],roll:f[3],pitch:f[4],heel:f[5]}});
    // スキー（かかとが上がっても板は 足の つま先に つく）
    feet.forEach((f,i)=>{const s=this.skis[i];s.position.set(f.p.x,.0,f.p.z);s.rotation.order='YZX';s.rotation.set(-f.roll,-f.yaw,f.pitch+(o.skiPitch||0));s.updateMatrix();
      const hl=f.heel,toe=D.toe; // つま先を軸に かかとを上げる
      f.q=new T.Matrix4().multiplyMatrices(s.matrix,new T.Matrix4().makeTranslation(toe,.034,0)).multiply(new T.Matrix4().makeRotationZ(-hl)).multiply(new T.Matrix4().makeTranslation(-toe,D.ank-.034,0));f.a=V(0,0,0).setFromMatrixPosition(f.q);s.matrixAutoUpdate=true});
    const hj=s=>rz(V(0,-.02,s*D.hz),-pp).add(H);
    for(let it=0;it<4;it++)for(let i=0;i<2;i++){const j=hj(i?1:-1),d=feet[i].a.clone().sub(j),L=d.length(),mx=(D.TH+D.SH)*.992;if(L>mx)H.addScaledVector(d,(L-mx)/L*.7)}
    const ch=rz(D.cO.clone(),-pp).add(H),nk=rz(D.nO.clone(),-cp).add(ch);
    set(0,m.makeRotationZ(-pp).setPosition(H));set(1,m.makeRotationZ(-cp).setPosition(ch));
    let hp=cp+dp,lk=o.look||0;if(o.gaze){const v=o.gaze.clone().sub(nk).normalize();this.gz+=(1-this.gz)*.08;let ya=clamp(Math.atan2(-v.z,v.x),-1.25,1.25);lk+=(ya-lk)*this.gz;hp+=(clamp(-Math.asin(v.y)+.06,-.6,.6)-hp)*this.gz}else this.gz=0;
    m.makeRotationFromEuler(new T.Euler(0,lk,-hp,'YZX')).setPosition(nk);set(2,m);this.head.matrixAutoUpdate=false;this.head.matrix.copy(m);this.eye=V(.12,D.eye,0).applyMatrix4(m);
    for(let i=0;i<2;i++){const s=i?1:-1,j=hj(s),f=feet[i],pl=V(1,.25,s*(.10+Math.abs(f.yaw)*.6)),r=ik(j,f.a,D.TH,D.SH,pl);const kx=r.p;
      set(3+i,basis(j,r.mid.clone().sub(j).normalize(),kx,m));set(5+i,basis(r.mid,r.end.clone().sub(r.mid).normalize(),kx,m));set(7+i,f.q);
      const q=17+i*3,S=rz(V(D.sO.x,D.sO.y,s*D.sO.z),-cp).add(ch),h=rz(V(c[q],c[q+1],c[q+2]).multiplyScalar(D.arm),-cp).add(S);if(o.arm){h.y+=o.arm*(s*.10);}
      const a=ik(S,h,D.UA,D.FA,rz(V(-.8,-.1,s*.75),-cp)),bx=a.p.clone().negate();
      const u=a.mid.clone().sub(S).normalize(),w=a.end.clone().sub(a.mid).normalize();
      set(9+i,basis(S,u,bx,m));set(11+i,basis(a.mid,w,bx,m));set(13+i,basis(a.end,w,bx,m))}
    this.loose(cp,hp,o);
    if(o.skiX)for(const s of this.skis)s.position.x+=o.skiX;this.root.rotation.set(roll,o.yaw||0,0);
    this.H.fl.value=this.fl}
  // 髪と 上着のすそは 風で なびく
  loose(cp,hp,o){const E=this.H.ext;if(!E.length)return;const t=U.time.value,f=Math.min(1,this.fl*1.5),B=this.bones,m=new T.Matrix4,q=new T.Quaternion,q2=new T.Quaternion,I=this.bind,d=(b)=>m.multiplyMatrices(B[b].matrix,_m.copy(I[b]).invert());
    let P=null;E.forEach((e,k)=>{const b=NB+k,at=A3(e.p),M=B[b].matrix;
      if(e.n[0]==='h'){ // 髪：頭から じゅんに
        const w=Math.sin(t*(4+f*13)-k*.9)*(.05+.10*f);let z;if(!P){d(2);z=-lerp(-hp*.5,hp*.2+.55,f)*.5+w}else z=(k<3?-.22*f:-.1*f)+w;
        M.copy(P?P.m:m).multiply(_m.makeTranslation(at)).multiply(new T.Matrix4().makeRotationZ(z)).multiply(new T.Matrix4().makeRotationY(Math.sin(t*(3+f*9)+k)*.10*f));
        P={m:M.clone().multiply(new T.Matrix4().makeTranslation(at.negate()))}}
      else{const i=e.n.endsWith('R')?1:0,front=e.n[4]==='F';d(0);q.setFromRotationMatrix(m);at.applyMatrix4(m);d(3+i);q2.setFromRotationMatrix(m);q.slerp(q2,front?.80:.30);
        const w=Math.sin(t*(5+f*17)+i*1.7+(front?2:0))*(.02+.13*f);q.multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),front?-.10*f+w*.4:-.55*f+w));M.makeRotationFromQuaternion(q).setPosition(at)}})}
}
// lift=黒い服を つぶれない明るさに glow=顔の明るさ flap=服のはためき flapTo=その上のはし cap=頭の雪の [前, 上, 大きさ]
export const CHARS={
  jersey:{id:'jersey',name:'ジャージ',full:'青ジャージの男性',tag:'くせのない 万能型',bars:[3,3,3],glow:.10,lift:.012,flap:1,flapTo:1.55,cap:[.0,.318,1.12],skia:'#1d55c8',skib:'#eef2f5',skic:'#16202e'},
  parker:{id:'parker',name:'パーカー',full:'パーカーの女性',tag:'遠くへ伸びる。ゆれやすい',bars:[5,1,2],glow:.08,lift:0,flap:1.5,flapTo:1.38,cap:[-.01,.250,1.0],skia:'#d9d6cf',skib:'#4a6fa5',skic:'#2a2622'},
  trainer:{id:'trainer',name:'トレーナー',full:'トレーナーの女性',tag:'姿勢も着地も合わせやすい',bars:[3,5,2],glow:0,lift:0,flap:1.2,flapTo:.90,cap:[-.01,.250,1.0],skia:'#35b6e0',skib:'#2b3157',skic:'#ffffff'},
  ojisan:{id:'ojisan',name:'おじさん',full:'黒スーツのおじさん',tag:'強い踏み切り。動きは重い',bars:[3,4,5],glow:0,lift:.034,flap:.9,flapTo:1.42,cap:[.010,.262,.95],skia:'#17181b',skib:'#c8a24a',skic:'#f0f0ee'}
};
