// 選手：からだは式で作った1まいの形、姿勢は手足の位置から計算する
import {T,U,mul} from './gfx.js?v=20261230c';
import {clamp,lerp,smooth} from './hill.js?v=20261230c';
const V=(x,y,z)=>new T.Vector3(x,y,z);
// 骨：[名前, もと, さき, 太さもと, 太ささき]
const J={pel:V(0,.94,0),chest:V(-.005,1.13,0),neck:V(-.01,1.47,0),head:V(.02,1.60,0)};
const HIPZ=.092,SHZ=.185,TH=.43,SH=.41,UA=.285,FA=.255;
const legB=s=>({h:V(0,.92,s*HIPZ),k:V(0,.92-TH,s*HIPZ),a:V(0,.92-TH-SH,s*HIPZ)});
const AD=s=>V(0,-.72,s*.694).normalize();
const armB=s=>{const s0=V(-.01,1.405,s*SHZ),e=s0.clone().addScaledVector(AD(s),UA),w=e.clone().addScaledVector(AD(s),FA);return{s:s0,e,w}};
const BONES=['pel','chest','head','thL','thR','shL','shR','ftL','ftR','uaL','uaR','faL','faR','hdL','hdR'];
function rc0(p,a,b,r1,r2){const ax=b.x-a.x,ay=b.y-a.y,az=b.z-a.z,px=p.x-a.x,py=p.y-a.y,pz=p.z-a.z;let t=(px*ax+py*ay+pz*az)/(ax*ax+ay*ay+az*az);t=t<0?0:t>1?1:t;return Math.hypot(px-ax*t,py-ay*t,pz-az*t)-(r1+(r2-r1)*t)}
function el(p,c,rx,ry,rz){const x=(p.x-c.x)/rx,y=(p.y-c.y)/ry,z=(p.z-c.z)/rz,k=Math.hypot(x,y,z);return (k-1)*Math.min(rx,ry,rz)}
const sm=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
const Lg=[legB(-1),legB(1)],Ar=[armB(-1),armB(1)];
const P0={hip:V(-.02,.93,0),wa:V(.005,1.08,0),ri:V(.0,1.27,0),bt:[V(-.055,.90,-.075),V(-.055,.90,.075)],n0:V(-.01,1.42,0),n1:V(.005,1.56,0),
  calf:[V(-.035,.36,-HIPZ),V(-.035,.36,HIPZ)],toe:[V(.155,.045,-HIPZ),V(.155,.045,HIPZ)],heel:[V(-.055,.05,-HIPZ),V(-.055,.05,HIPZ)],
  hd:Ar.map((a,i)=>a.w.clone().addScaledVector(AD(i?1:-1),.075))};
let SZ={t:1,l:1};
function sdf(p){const q=SZ.t,W=SZ.l,rc=(p,a,b,r,s)=>rc0(p,a,b,r*W,s*W);
  let d=el(p,P0.hip,.125*q,.125,.168*(.4+.6*q));d=sm(d,el(p,P0.wa,.108*q*q,.16,.140*q),.09);d=sm(d,el(p,P0.ri,.122*q,.185,.182*q),.08);
  d=sm(d,rc(p,P0.n0,P0.n1,.068,.060),.05);
  for(let i=0;i<2;i++){const L=Lg[i],A=Ar[i];if((i?1:-1)*p.z>-.09){
    let l=rc0(p,L.h,L.k,.094*(.72+.28*W),.063*(.5+.5*W));l=sm(l,rc(p,L.k,L.a,.060,.050),.04);l=sm(l,rc(p,P0.calf[i],L.a,.057,.044),.05);
    d=sm(d,l,.045);d=sm(d,el(p,P0.bt[i],.092,.10,.088),.06);
    let b=rc(p,P0.heel[i],P0.toe[i],.052,.047);b=sm(b,rc(p,V0(L.a.x,.30,L.a.z),V0(L.a.x-.005,.07,L.a.z),.068,.060),.05);d=sm(d,b,.02);
    let a=rc(p,A.s,A.e,.066,.047);a=sm(a,rc(p,A.e,A.w,.046,.036),.03);d=sm(d,a,.06);d=sm(d,rc(p,A.w,P0.hd[i],.044,.040),.02)}}
  return d}
const _v=V(0,0,0),V0=(x,y,z)=>({x,y,z});
function mesh(){const h=.0165,x0=-.21,y0=-.03,z0=-.68,nx=27,ny=100,nz=83;const F=new Float32Array(nx*ny*nz),id=(i,j,k)=>(k*ny+j)*nx+i,p=V(0,0,0);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){p.set(x0+i*h,y0+j*h,z0+k*h);const az=Math.abs(p.z);
    F[id(i,j,k)]=(az>.32&&(p.y<.8||p.y>1.35))||(p.y<.8&&az>.24)?1:sdf(p)}
  const vi=new Int32Array(nx*ny*nz).fill(-1),pos=[],E=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const c=[];let m=0;for(let q=0;q<8;q++){const v=F[id(i+(q&1),j+(q>>1&1),k+(q>>2&1))];c.push(v);if(v<0)m|=1<<q}
    if(m===0||m===255)continue;let X=0,Y=0,Z=0,n=0;for(const[a,b]of E){if((c[a]<0)===(c[b]<0))continue;const t=c[a]/(c[a]-c[b]);X+=(a&1)+t*((b&1)-(a&1));Y+=(a>>1&1)+t*((b>>1&1)-(a>>1&1));Z+=(a>>2&1)+t*((b>>2&1)-(a>>2&1));n++}
    vi[id(i,j,k)]=pos.length/3;pos.push(x0+(i+X/n)*h,y0+(j+Y/n)*h,z0+(k+Z/n)*h)}
  const ii=[];const qd=(a,b,c,d,f)=>f?ii.push(a,b,c,a,c,d):ii.push(a,c,b,a,d,c);
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=F[id(i,j,k)]<0;
    if(s!==F[id(i+1,j,k)]<0)qd(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],s);
    if(s!==F[id(i,j+1,k)]<0)qd(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],s);
    if(s!==F[id(i,j,k+1)]<0)qd(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],s)}
  const nor=[],si=[],sw=[],e=.006,seg=[[V(0,.86,0),V(0,1.0,0),.13],[V(0,1.14,0),V(0,1.40,0),.14],[V(0,1.53,0),V(.02,1.62,0),.06]];
  for(let s=0;s<2;s++)seg.push([Lg[s].h,Lg[s].k,.075]);for(let s=0;s<2;s++)seg.push([Lg[s].k,Lg[s].a,.055]);for(let s=0;s<2;s++)seg.push([V(-.05,.05,Lg[s].a.z),V(.15,.045,Lg[s].a.z),.05]);
  for(let s=0;s<2;s++)seg.push([Ar[s].s,Ar[s].e,.055]);for(let s=0;s<2;s++)seg.push([Ar[s].e,Ar[s].w,.042]);for(let s=0;s<2;s++)seg.push([Ar[s].w,P0.hd[s],.042]);
  for(let q=0;q<pos.length;q+=3){p.set(pos[q],pos[q+1],pos[q+2]);const a=V0(p.x,p.y,p.z);
    const g=(o,s)=>{a.x=p.x;a.y=p.y;a.z=p.z;a[o]+=s;return sdf(a)};let X=g('x',e)-g('x',-e),Y=g('y',e)-g('y',-e),Z=g('z',e)-g('z',-e);const l=Math.hypot(X,Y,Z)||1;nor.push(X/l,Y/l,Z/l);
    const w=seg.map(([A,B,r],b)=>{let d=rc0(p,A,B,0,0)/r;const side=b>2?(b%2?-1:1):0;if(side){const u=clamp(.5-side*p.z/.07);d+=3*u*u;}return[Math.pow(1/(d+.12),7),b]}).sort((a,b)=>b[0]-a[0]).slice(0,4);
    const t=w.reduce((s,v)=>s+v[0],0);for(const v of w){si.push(v[1]);sw.push(v[0]/t)}}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(pos,3));G.setAttribute('normal',new T.Float32BufferAttribute(nor,3));G.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));G.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));G.setIndex(ii);return G}
const BODY={};
function suitMat(c){const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.62,envMapIntensity:.8});const col=k=>({value:new T.Color(c[k])});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{cA:col('a'),cB:col('b'),cC:col('c'),cG:col('glove'),cBt:col('boot'),uTime:U.time,uFl:m.userData.fl,uPov:U.pov,uNoise:U.noise});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vB;varying vec3 vBN;uniform float uTime,uFl;').replace('#include <begin_vertex>',`#include <begin_vertex>\nvB=position;vBN=normal;
     {float f=smoothstep(.34,.5,position.y)*(1.-smoothstep(1.36,1.44,position.y));transformed+=normal*(sin(position.y*46.+uTime*61.)*sin(position.z*38.-uTime*47.+position.x*30.))*.0042*uFl*f;}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vB;varying vec3 vBN;uniform vec3 cA,cB,cC,cG,cBt;uniform float uPov;uniform sampler2D uNoise;')
    .replace('#include <color_fragment>',`if(uPov>.5&&vB.y>1.40)discard;
     {float az=abs(vB.z),hand=step(.8,vB.y)*step(.215,az)*step(1.02,dot(vec2(1.405-vB.y,az-${SHZ}),vec2(.72,.694))/.52);
      float boot=1.-smoothstep(.325,.328,vB.y+ .02*vBN.x);float arm=smoothstep(.20,.215,az)*step(.8,vB.y);
      vec3 c=cA; // 地の色
      float side=smoothstep(.60,.64,vBN.z*sign(vB.z));
      float yk=1.33-abs(vB.x)*.05-az*.42+.02*vBN.x; float v1=smoothstep(.0,.004,vB.y-yk);c=mix(c,cB,v1);
      float v2=smoothstep(.0,.003,vB.y-yk+.045)*(1.-v1)*(1.-arm);c=mix(c,cC,v2);
      float leg=step(vB.y,.90)*step(.3,vB.y);float dg=vB.y*.9+vB.x*.9;c=mix(c,cB,leg*side*step(.42,vB.y)*smoothstep(.0,.003,dg-.52));
      c=mix(c,cC,leg*side*smoothstep(.0,.003,dg-.485)*(1.-smoothstep(.0,.003,dg-.52)));
      c=mix(c,cB,arm);
      float al=dot(vec2(1.405-vB.y,az-${SHZ}),vec2(.72,.694));c=mix(c,cC,arm*smoothstep(.0,.003,al-.30)*(1.-smoothstep(.0,.003,al-.345)));c=mix(c,cA,arm*smoothstep(.0,.003,al-.345));
      c*=1.-.45*(1.-smoothstep(.0018,.0032,abs(vB.z)))*step(.95,vB.y)*step(0.,vB.x);
      c=mix(c,cBt,boot);c=mix(c,cC,boot*(1.-smoothstep(.006,.008,abs(vB.y-.21))));c=mix(c,cG,hand);
      c*=.93+.12*texture2D(uNoise,vB.xy*3.+vB.z*2.).b;diffuseColor.rgb=c;}`)
    .replace('#include <normal_fragment_maps>',`{float jn=exp(-pow((vB.y-.50)/.07,2.))+exp(-pow((vB.y-.93)/.07,2.))*.8+.22;float w=cos(vB.y*150.+sin(vB.z*30.+vB.x*24.)*1.6+texture2D(uNoise,vB.zy*1.4).b*9.);normal=normalize(normal+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*w*.085*jn*step(.33,vB.y));}`)
    .replace('#include <opaque_fragment>',`{vec3 Vv=normalize(vViewPosition);float rm=pow(1.-max(dot(Vv,normal),0.),3.);outgoingLight+=diffuseColor.rgb*vec3(.5,.62,.8)*rm*.35;}\n#include <opaque_fragment>`)};
  m.userData.fl={value:0};return m}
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
export class Skier{
  constructor(c){const key=c.t+'_'+c.l;if(!BODY[key]){SZ={t:c.t,l:c.l};BODY[key]=mesh()}this.c=c;this.gUp=1;this.gz=0;this.g=new T.Group();this.root=new T.Group();this.g.add(this.root);this.root.scale.setScalar(c.h);
    this.bones=BONES.map(()=>{const b=new T.Bone;b.matrixAutoUpdate=false;return b});
    this.bind=this.binds();const sk=new T.Skeleton(this.bones,this.bind.map(m=>m.clone().invert()));
    this.mat=suitMat(c);this.body=new T.SkinnedMesh(BODY[key],this.mat);this.body.castShadow=true;this.body.receiveShadow=true;this.body.frustumCulled=false;
    this.bones.forEach(b=>this.root.add(b));this.root.add(this.body);this.body.bind(sk,new T.Matrix4());
    this.head=new T.Group();this.root.add(this.head);this.helmet(c);this.skis=[0,1].map(i=>{const s=this.ski(c);this.root.add(s);return s});
    this.cur=FP.gate.slice();this.tw=0;this.fl=0;this.pose('gate',1)}
  binds(){const o=[],m=()=>{const x=new T.Matrix4;o.push(x);return x},dn=V(0,-1,0),X=V(1,0,0);
    m().makeTranslation(J.pel);m().makeTranslation(J.chest);m().makeTranslation(J.neck);
    for(const L of Lg)basis(L.h,dn,X,m());for(const L of Lg)basis(L.k,dn,X,m());for(const L of Lg)m().makeTranslation(L.a.x,L.a.y,L.a.z);
    for(let i=0;i<2;i++)basis(Ar[i].s,AD(i?1:-1),X,m());for(let i=0;i<2;i++)basis(Ar[i].e,AD(i?1:-1),X,m());for(let i=0;i<2;i++)basis(Ar[i].w,AD(i?1:-1),X,m());return o}
  helmet(c){const h=this.head,cv=(o,p=h)=>{o.castShadow=true;p.add(o);return o},CX=.022,CY=.132;
    const sm=t=>smooth(-.35,.35,t),jaw=y=>1-.13*sm(-y*12-.2); // y=中心からの高さ
    const g=new T.SphereGeometry(1,48,34),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const Y=y*(y<0?.118:.128),k=y<0?1-.10*y*y:1;x*=.138*k;z*=.112*k;if(x<0)x*=1.04;else x*=jaw(Y);p.setXYZ(i,x+CX,Y+CY,z)}g.computeVertexNormals();
    const face=(y,z)=>{const ry=y<0?.118:.128,k=y<0?1-.10*(y/ry)**2:1;return CX+.138*k*jaw(y)*Math.sqrt(Math.max(0,1-(y/ry)**2-(z/(.112*k))**2))};
    const hm=new T.MeshStandardMaterial({color:0xffffff,roughness:.32,envMapIntensity:1.0});const A=new T.Color(c.helm),B=new T.Color(c.c),Sk=new T.Color(c.skin);
    hm.onBeforeCompile=s=>{Object.assign(s.uniforms,{a:{value:A},b:{value:B},sk:{value:Sk}});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>','#include <begin_vertex>\nvB=position;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vB;uniform vec3 a,b,sk;').replace('#include <color_fragment>',`float fc;{float w=abs(vB.z);float up=step(.147,vB.y);float st=(1.-smoothstep(.0285,.030,w))*up;float s2=(1.-smoothstep(.0385,.040,w))*smoothstep(.0345,.036,w)*up;diffuseColor.rgb=mix(a,b,max(st,s2));
        float q=pow(w/.082,3.)+pow(abs(vB.y-.086)/.082,3.);fc=(1.-smoothstep(.97,1.0,q))*step(.03,vB.x);float rim=(1.-smoothstep(1.32,1.36,q))*step(.02,vB.x)*(1.-fc);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.035,.045),rim);
        vec3 s0=sk*(.90+.10*smoothstep(.02,.12,vB.y));float ck=exp(-(pow(w-.047,2.)+pow(vB.y-.075,2.))/.00030);s0=mix(s0,s0*vec3(1.12,.72,.66),ck*.55);diffuseColor.rgb=mix(diffuseColor.rgb,s0,fc);}`)
        .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.7,fc);')};
    cv(new T.Mesh(g,hm));
    // 顔
    const mt=(col,r=.6)=>new T.MeshStandardMaterial({color:col,roughness:r}),sp=new T.SphereGeometry(1,16,12);
    const put=(m,x,y,z,a,b,d,P=h)=>{const o=new T.Mesh(sp,m);o.position.set(x,y,z);o.scale.set(a,b,d);P.add(o);return o};
    const skM=mt(c.skin,.7),dark=mt('#1c1512',.18),wh=new T.MeshBasicMaterial({color:'#ffffff'}),hr=mt(c.hair,.85);this.eyes=[];
    for(const s of[-1,1]){const y=-.018,z=s*.036,e=new T.Group();e.position.set(face(y,z)-.002,CY+y,z);e.rotation.y=-s*.28;h.add(e);put(wh,0,0,0,.0045,.0135,.0155,e);put(dark,.0022,0,-s*.001,.0042,.0112,.0098,e);put(wh,.0062,.0042,-.0032,.0014,.0026,.0026,e);this.eyes.push(e);
      const by=.007,b=put(hr,face(by,z)+.001,CY+by,z*1.03,.004,c.brow,.017);b.rotation.y=-s*.3;b.rotation.x=s*c.bt}
    put(skM,face(-.040,0)+.004,CY-.042,0,.012,.013,.011);
    {const y=-.069,k=new T.TorusGeometry(.017,.0024,6,16,2.2),m=new T.Mesh(k,mt('#7a2f2a',.6));m.rotation.set(0,Math.PI/2,0);const G=new T.Group();G.add(m);m.rotation.z=Math.PI+.47;G.position.set(face(y,0)-.002,CY+y+.014,0);h.add(G);if(c.beard)G.visible=false}
    if(c.beard==='full'){const b=put(hr,.082,.036,0,.066,.050,.074);b.castShadow=true;put(hr,.128,.064,.017,.014,.010,.024);put(hr,.128,.064,-.017,.014,.010,.024)}
    if(c.beard==='mus')for(const s of[-1,1]){const b=put(hr,.131,.066,s*.020,.012,.0088,.026);b.rotation.x=s*.38;}
    if(c.beard==='mus')put(hr,.116,.018,0,.020,.026,.017);
    if(c.tail){this.tail=[];let P=h,x=-.108,y=.045;for(let i=0;i<4;i++){const t=new T.Group();t.position.set(x,y,0);P.add(t);const r=.034-.005*i;const o=put(hr,-.045,0,0,.058,r,r,t);o.castShadow=true;this.tail.push(t);P=t;x=-.082;y=0}put(mt(c.c),-.108,.045,0,.016,.022,.022)}
    // ゴーグル（スタート前とゴール後は 上げて 目を見せる）
    const gp=this.gog=new T.Group();gp.position.set(CX,CY,0);h.add(gp);const G0=new T.Group();G0.position.set(-CX,-CY,0);gp.add(G0);
    const gg=new T.SphereGeometry(1,32,14,Math.PI-1.02,2.04,1.20,.56);const gl=cv(new T.Mesh(gg,new T.MeshStandardMaterial({color:c.lens,roughness:.06,metalness:.95,envMapIntensity:2.1,side:T.DoubleSide})),G0);gl.scale.set(.139,.130,.122);gl.position.set(.030,.127,0);
    const fr=cv(new T.Mesh(new T.SphereGeometry(1,32,14,Math.PI-1.12,2.24,1.11,.74),new T.MeshStandardMaterial({color:'#171c22',roughness:.6,side:T.DoubleSide})),G0);fr.scale.set(.135,.129,.119);fr.position.set(.0285,.1265,0);
    const st=new T.Mesh(new T.TorusGeometry(1,.09,8,40),new T.MeshStandardMaterial({color:'#171c22',roughness:.8}));st.rotation.x=Math.PI/2;st.scale.set(.137,.1105,.13);st.position.set(.016,.134,0);G0.add(st)}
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
  solve(o={}){const c=this.cur,[hx,hy,pp,cp,dp]=c,m=new T.Matrix4,B=this.bones,set=(i,x)=>B[i].matrix.copy(x);
    const roll=o.roll||0,sx=o.sway||0;
    let H=V(hx,hy,sx);const feet=[0,1].map(i=>{const q=5+i*6,f=c.slice(q,q+6);return{p:V(f[0],0,f[1]),yaw:f[2],roll:f[3],pitch:f[4],heel:f[5]}});
    // スキー（かかとが上がっても板は 足の つま先に つく）
    feet.forEach((f,i)=>{const s=this.skis[i];s.position.set(f.p.x,.0,f.p.z);s.rotation.order='YZX';s.rotation.set(-f.roll,-f.yaw,f.pitch+(o.skiPitch||0));s.updateMatrix();
      f.m=s.matrix;const hl=f.heel,toe=.155; // つま先を軸に かかとを上げる
      const a=V(-toe,.115,0);rz(a,-hl);a.x+=toe;a.y+=.02;f.a=a.applyMatrix4(s.matrix);s.matrixAutoUpdate=true;f.q=new T.Matrix4().multiplyMatrices(s.matrix,new T.Matrix4().makeTranslation(toe,.02,0)).multiply(new T.Matrix4().makeRotationZ(-hl)).multiply(new T.Matrix4().makeTranslation(-toe,0,0))});
    const hj=s=>rz(V(0,-.02,s*HIPZ),-pp).add(H);
    for(let it=0;it<4;it++)for(let i=0;i<2;i++){const j=hj(i?1:-1),d=feet[i].a.clone().sub(j),L=d.length(),mx=(TH+SH)*.992;if(L>mx)H.addScaledVector(d,(L-mx)/L*.7)}
    const ch=rz(V(0,.19,0),-pp).add(H),nk=rz(V(-.005,.34,0),-cp).add(ch);
    set(0,m.makeRotationZ(-pp).setPosition(H));set(1,m.makeRotationZ(-cp).setPosition(ch));
    let hp=cp+dp,lk=o.look||0;if(o.gaze){const v=o.gaze.clone().sub(nk).normalize();this.gz+=(1-this.gz)*.08;let ya=clamp(Math.atan2(-v.z,v.x),-1.25,1.25);lk+=(ya-lk)*this.gz;hp+=(clamp(-Math.asin(v.y),-.7,.6)-hp)*this.gz}else this.gz=0;this.gUp+=((o.gUp||0)-this.gUp)*.13;this.gog.rotation.z=this.gUp*.54;this.gog.scale.set(1+this.gUp*.06,1-this.gUp*.30,1+this.gUp*.05);{const b=Math.max(.12,Math.min(1,Math.abs(((U.time.value*.31+this.c.h*3)%1)-.03)*60-.2));this.eyes.forEach(e=>e.scale.y=b)}if(this.tail)this.tail.forEach((t,i)=>t.rotation.z=-(1.25-.55*Math.min(1,this.fl*1.6))*(i?.22:1)-Math.sin(U.time.value*(4+this.fl*14)+i)*(.05+.10*this.fl));
    m.makeRotationFromEuler(new T.Euler(0,lk,-hp,'YZX')).setPosition(nk);set(2,m);this.head.matrixAutoUpdate=false;this.head.matrix.copy(m);this.eye=V(.12,.14,0).applyMatrix4(m);
    for(let i=0;i<2;i++){const s=i?1:-1,j=hj(s),f=feet[i],pl=V(1,.25,s*(.10+Math.abs(f.yaw)*.6)),r=ik(j,f.a,TH,SH,pl);const kx=r.p;
      set(3+i,basis(j,r.mid.clone().sub(j).normalize(),kx,m));set(5+i,basis(r.mid,r.end.clone().sub(r.mid).normalize(),kx,m));
      m.copy(f.q).multiply(new T.Matrix4().makeTranslation(0,.095,0));set(7+i,m);
      const q=17+i*3,S=rz(V(-.005,.275,s*SHZ),-cp).add(ch),h=rz(V(c[q],c[q+1],c[q+2]),-cp).add(S);if(o.arm){h.y+=o.arm*(s*.10);}
      const a=ik(S,h,UA,FA,rz(V(-.8,-.1,s*.75),-cp)),bx=a.p.clone().negate();
      const u=a.mid.clone().sub(S).normalize(),w=a.end.clone().sub(a.mid).normalize();
      set(9+i,basis(S,u,bx,m));set(11+i,basis(a.mid,w,bx,m));set(13+i,basis(a.end,w,bx,m))}
    if(o.skiX)for(const s of this.skis)s.position.x+=o.skiX;this.root.rotation.set(roll,o.yaw||0,0);
    this.head.visible=this.root.visible&&!(U.pov.value>.5);this.mat.userData.fl.value=this.fl}
}
export const CHARS={
  ren:{name:'レン',tag:'くせのない 万能型',bars:[3,3,3],h:1,t:1,l:1,a:'#16294a',b:'#eef2f5',c:'#e2602c',glove:'#e2602c',boot:'#e9edf0',helm:'#eef2f5',lens:'#e59a4a',skia:'#e8622a',skib:'#16294a',skic:'#eef2f5',skin:'#d9a17c',hair:'#2a1c16',brow:.0042,bt:.10},
  sora:{name:'ソラ',tag:'遠くへ伸びる。ゆれやすい',bars:[5,1,2],h:.93,t:.86,l:.86,a:'#f3efe6',b:'#1d9a95',c:'#ffc94d',glove:'#ffc94d',boot:'#f3efe6',helm:'#1d9a95',lens:'#c77dd8',skia:'#1d9a95',skib:'#f3efe6',skic:'#ffc94d',skin:'#e6b592',hair:'#6b3a22',brow:.0030,bt:.02,tail:1},
  gou:{name:'ゴウ',tag:'強い踏み切り。動きは重い',bars:[3,4,5],h:1.07,t:1.22,l:1.17,a:'#22252b',b:'#b3261e',c:'#f2c14e',glove:'#22252b',boot:'#b3261e',helm:'#b3261e',lens:'#6fb7d9',skia:'#b3261e',skib:'#22252b',skic:'#f2c14e',skin:'#c08a66',hair:'#3a2418',brow:.0062,bt:.26,beard:'full'},
  nagi:{name:'ナギ',tag:'姿勢も着地も合わせやすい、名人',bars:[3,5,2],h:.97,t:1.04,l:.96,a:'#40407a',b:'#d5d9ea',c:'#d9a441',glove:'#40407a',boot:'#d5d9ea',helm:'#40407a',lens:'#e3c56b',skia:'#d9a441',skib:'#40407a',skic:'#d5d9ea',skin:'#d6a27f',hair:'#f3f3f1',brow:.0058,bt:-.18,beard:'mus'}
};
