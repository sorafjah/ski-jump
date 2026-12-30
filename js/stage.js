// 舞台：空・山・雲の海・ジャンプ台・森・お客さん
import {T,U,ATMOS,SUNCOL,snowMat,makeNoise,mul,Geo,M,SH} from './gfx.js?v=20261230d';
import {CFG} from './cfg.js?v=20261230d';
import {O,YO,inrun,inLen,inTop,inrunByX,landY,landTh,distX,clamp,lerp,smooth,endX} from './hill.js?v=20261230d';
const JX=distX(CFG.hill.K)-10,H=CFG.hill,W2=CFG.inrun.width/2;
let NZ=null;const nz=(x,z)=>{const n=NZ.n,u=((x%n)+n)%n,v=((z%n)+n)%n,i=u|0,j=v|0,s=u-i,t=v-j,g=(a,b)=>NZ.h[(b%n)*n+a%n];
  return lerp(lerp(g(i,j),g(i+1,j),s),lerp(g(i,j+1),g(i+1,j+1),s),t)-1.25};
export const halfW=x=>lerp(9,14,smooth(0,100,x))+12*smooth(150+O,205+O,x);
export function ground(x,z){
  const az=Math.abs(z);let y;
  if(x>=0){y=landY(Math.min(x,endX));const w=halfW(x),out=smooth(w-.5,w+14,az);
    y+=smooth(w-.6,w+1.6,az)*.8+out*(1.5+nz(x*.9+40,z*.9)*7)+smooth(w+10,170,az)*(z<0?26:14)*(1-smooth(150+O,230+O,x));
    const e=smooth(332+O,430+O,x);y-=e*e*70;y-=smooth(70,200,az)*smooth(170+O,260+O,x)*46}
  else{const r=x>inTop.x?inrunByX(x):{y:inTop.y+(inTop.x-x)*.45};y=r.y-3.1-5.5*smooth(0,-80,x)+smooth(-105,-150,x)*5;
    const kx=smooth(0,-14,x),w=lerp(9,5,kx),out=smooth(w-.5,w+lerp(14,16,kx),az);y+=smooth(w-.6,w+1.6,az)*.8*(1-kx)+out*(1.5+nz(x*.9+40,z*.9)*7)+smooth(w+10,170,az)*(z<0?26:14)}
  return y}
export function makeStage(R,quality){
  const S=new T.Scene();NZ=U.noise.value=makeNoise(256);
  S.fog=new T.FogExp2(0xffffff,.00042);
  // 空
  const sky=new T.Mesh(new T.SphereGeometry(7000,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{uSun:U.sun,uNoise:U.noise,uTime:U.time},
    vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:ATMOS+`varying vec3 vD;uniform sampler2D uNoise;uniform float uTime;void main(){vec3 d=normalize(vD);vec3 c=airCol(d);float s=max(dot(d,uSun),0.);
     c+=vec3(1.,.75,.45)*pow(s,120.)*.9+vec3(1.,.9,.75)*smoothstep(.99935,.99975,s)*14.;
     if(d.y>.02){vec2 p=d.xz/(d.y+.12);float n=texture2D(uNoise,p*vec2(.035,.10)+uTime*.0004).b*.6+texture2D(uNoise,p*vec2(.12,.3)+3.).b*.4;
      float k=smoothstep(.52,.85,n)*smoothstep(.02,.25,d.y)*.55;c=mix(c,mix(vec3(.95,.90,.92),vec3(1.4,1.0,.7),pow(s,4.)),k);}
     gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`}));sky.renderOrder=-10;sky.frustumCulled=false;S.add(sky);
  // 映りこみ用の まわりの光
  {const e=new T.Scene();const s2=sky.clone();e.add(s2);const fl=new T.Mesh(new T.CircleGeometry(3000,24),new T.MeshBasicMaterial({color:new T.Color(.62,.70,.84)}));fl.rotation.x=-Math.PI/2;fl.position.y=-60;fl.material.fog=false;e.add(fl);
    const p=new T.PMREMGenerator(R);S.environment=p.fromScene(e,0,1,9000).texture;S.environmentIntensity=.62}
  const sun=new T.DirectionalLight(SUNCOL,3.5);sun.castShadow=true;const sc=sun.shadow.camera;sc.left=sc.bottom=-7;sc.right=sc.top=7;sc.near=1;sc.far=60;sun.shadow.mapSize.set(quality>1?1536:1024,quality>1?1536:1024);sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;sun.shadow.radius=3;S.add(sun,sun.target);
  S.add(new T.HemisphereLight(new T.Color(.42,.60,1.0),new T.Color(.62,.70,.86),.75));
  // 地面
  const xs=[],zs=[];for(let x=-250;x<440+O;x+=x>-8&&x<330+O?2:5)xs.push(x);xs.push(440+O);
  {let z=0,d=1.1;const a=[];while(z<190){a.push(z);z+=d;if(z>28)d*=1.11}a.push(190);for(let i=a.length-1;i>0;i--)zs.push(-a[i]);zs.push(...a)}
  // 台の先の段差のため x=-0.02 と 0 を入れる
  const i0=xs.findIndex(x=>x>=0);xs.splice(i0,xs[i0]===0?1:0,-.05,0);
  const P=[],N=[],Ic=[],I=[];
  for(const x of xs)for(const z of zs){P.push(x,ground(x,z),z);const e=.8,nx=ground(x-e,z)-ground(x+e,z),nzv=ground(x,z-e)-ground(x,z+e),l=Math.hypot(nx,2*e,nzv);N.push(nx/l,2*e/l,nzv/l);Ic.push(0)}
  const nzc=zs.length;for(let i=0;i<xs.length-1;i++)for(let j=0;j<nzc-1;j++){const a=i*nzc+j,b=a+nzc;I.push(a,a+1,b,b,a+1,b+1)}
  const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(P,3));gg.setAttribute('normal',new T.Float32BufferAttribute(N,3));gg.setAttribute('aIce',new T.Float32BufferAttribute(Ic,1));gg.setIndex(I);
  const gnd=new T.Mesh(gg,snowMat({hill:1,k:distX(H.K),hs:distX(H.HS)}));gnd.receiveShadow=true;S.add(gnd);
  // 助走路の雪（みぞ つき）
  {const g2=CFG.inrun.track/2,hw=.075,dep=.05,Z=[[-W2+.12,0,0],[-1.0,0,0],[-g2-hw-.02,0,0],[-g2-hw,-.012,1],[-g2-hw+.02,-dep,1],[-g2+hw-.02,-dep,1],[-g2+hw,-.012,1],[-g2+hw+.02,0,0]];
    const L=[...Z,...Z.slice().reverse().map(a=>[-a[0],a[1],a[2]])];const p=[],n=[],ic=[],ii=[];const Ns=Math.ceil(inLen/1)+1;
    for(let i=0;i<Ns;i++){const q=inrun(Math.min(inLen,i*inLen/(Ns-1))),c=Math.cos(q.th),s=Math.sin(q.th);
      L.forEach(([z,h,k],j)=>{p.push(q.x-s*h,q.y+c*h,z);let zz=0;const a=L[Math.max(0,j-1)],b=L[Math.min(L.length-1,j+1)];const t=Math.atan2(b[1]-a[1],b[0]-a[0]);n.push(-s*Math.cos(t),c*Math.cos(t),-Math.sin(t));ic.push(k)});}
    const m=L.length;for(let i=0;i<Ns-1;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+m;ii.push(a,a+1,b,b,a+1,b+1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('aIce',new T.Float32BufferAttribute(ic,1));g.setIndex(ii);
    const t=new T.Mesh(g,snowMat({track:1}));t.receiveShadow=true;S.add(t)}
  // 台の ほねぐみ
  const G=new Geo,wood='#8a6b4e',dark='#2b3440',steel='#5d6b78',cream='#d9dfe4',red='#b3392f';
  {const n=52;for(let i=0;i<n;i++){const a=inrun(i/n*inLen),b=inrun((i+1)/n*inLen),L=Math.hypot(b.x-a.x,b.y-a.y)+.04,mx=(a.x+b.x)/2,my=(a.y+b.y)/2,th=Math.atan2(b.y-a.y,b.x-a.x),nx=-Math.sin(th),ny=Math.cos(th);
      G.box(mx-nx*.35,my-ny*.35,0,L,.5,W2*2+.3,dark,th);
      for(const s of[-1,1]){G.box(mx+nx*.13,my+ny*.13,s*(W2+.02),L,.34,.12,cream,th);
        G.box(mx+nx*.95,my+ny*.95,s*(W2+.35),L,.05,.05,steel,th);if(i%2===0)G.box(a.x+nx*.35,a.y+ny*.35,s*(W2+.35),.05,1.25,.05,steel,th);
        if(i%3===0&&i<n-2){G.box(mx+nx*.32,my+ny*.32,s*(W2+.02),.5,.05,.13,i%6?'#e9b05a':'#e9b05a',th)}}}
    for(let x=-9;x>inTop.x+3;x-=9){const r=inrunByX(x);for(const s of[-1,1]){const z=s*1.7,y0=ground(x,z)-.6,h=r.y-.5-y0;if(h>.8)G.box(x,y0+h/2,z,.32,h,.32,steel);if(h>3.5){const l=Math.hypot(9,h*.6);G.box(x+2.2,y0+h*.55,z,.14,h*1.02,.14,steel,.42)}}
      const y0=ground(x,0),h=r.y-.5-y0;if(h>3)G.box(x,y0+h*.6,0,.2,.2,3.4,steel)}
    // 先端の板（ふみきり）
    G.box(-.1,-1.75,0,.24,3.2,W2*2+.3,'#39434e');for(let k=0;k<6;k++)G.box(.03,-.55-k*.45,0,.05,.16,W2*2+.2,'#4b5764');
    // スタート小屋と塔
    const t=inTop,gy=ground(t.x-5,0);G.box(t.x-3,(gy+t.y)/2-.6,0,6,t.y-gy,4.6,'#46525e');G.box(t.x-3,t.y-.15,0,6,.3,4.4,'#dfe7ee');G.box(t.x-11.2,t.y+1.2,0,8,8.6,6.4,'#dfe3e6');G.box(t.x-11.2,t.y+5.75,0,9.2,.5,7.6,dark);G.box(t.x-11.2,t.y+6.15,0,9,.34,7.4,'#f4f8ff');
    G.box(t.x-7.18,t.y+1.1,0,.08,2.2,2.6,'#1d2630');for(const s of[-1,1])G.box(t.x-7.18,t.y+3.4,s*1.7,.1,1.2,2.2,'#e9b867');
    // すわる バー
    const g0=inrun(.0);G.box(g0.x+.05,g0.y+.47,0,.09,.09,W2*2+.1,'#d6a23a')
  }
  // 審判の塔
  {const x=JX,z=-31,y=ground(x,z);G.box(x,y+6,z,5,14,5,'#cfd6db');G.box(x+.3,y+15,z,8,4.4,6.6,'#dfe5e8');G.box(x+.3,y+17.5,z,9,.5,7.6,dark);G.box(x+.3,y+17.9,z,8.8,.35,7.4,'#f4f8ff');for(let k=0;k<5;k++)G.box(x-2.9+k*1.6,y+15.2,z+3.32,1.35,2,.08,'#e9b867');G.box(x+4.33,y+15.2,z,.08,2,5.6,'#24384e')}
  // 両わきの柵・止まる壁
  for(let x=8;x<204+O;x+=4)for(const s of[-1,1]){const w=halfW(x)+.7,w2=halfW(x+4)+.7,y=ground(x,s*w),y2=ground(x+4,s*w2);const L=Math.hypot(4,y2-y,w2-w);G.box(x+2,(y+y2)/2+.5,s*(w+w2)/2,L,.5,.05,(x/4|0)%6?'#24466b':'#c9d2da',Math.atan2(y2-y,4),-s*Math.atan2(w2-w,4))}
  for(let x=204+O;x<318+O;x+=4)for(const s of[-1,1]){const y=ground(x+2,s*26.6);G.box(x+2,y+.35,s*26.7,4,1,.12,(x/4|0)%5?'#24466b':'#c9d2da')}
  // お客さんの段
  const seats=[];const stand=(x0,x1,z0,s,rows)=>{for(let r=0;r<rows;r++){const z=s*(z0+r*1.15),y=ground((x0+x1)/2,s*26)+.3+r*.62;G.box((x0+x1)/2,y-.2,z,x1-x0,.5+r*.1,1.15,r%2?'#6d7882':'#7b8791');for(let x=x0+.5;x<x1-.3;x+=.78)seats.push([x,y+.05,z,s>0?Math.PI/2:-Math.PI/2])}};
  for(const s of[-1,1]){stand(208+O,262+O,30,s,9);stand(270+O,312+O,30,s,7)}
  {const y=ground(326+O,0);for(let r=0;r<8;r++){G.box(325+O+r*1.15,y+.4+r*.62,0,1.15,.6,46,r%2?'#6d7882':'#7b8791');for(let z=-22;z<22;z+=.78)seats.push([325+O+r*1.15,y+.7+r*.62,z,Math.PI])}}
  // 塔の照明（ともしび）
  for(const[x,z]of[[206+O,-46],[206+O,46],[318+O,-34],[318+O,34]]){const y=ground(x,z);G.box(x,y+9,z,.5,20,.5,steel);G.box(x,y+19.5,z,.6,2.4,4.4,dark)}
  // 目印の板
  for(let d=80;d<=230;d+=10){const x=distX(d);for(const s of[-1,1]){const z=s*(halfW(x)+1.6);G.box(x,ground(x,z)+.7,z,.08,1.5,.08,steel)}}
  // 風を見せる旗
  {const at=[];for(const[x,z]of[[-1.5,-4.6],[-1.5,4.6]])at.push([x,inrun(inLen).y+1.2,z,1]);for(let d=40;d<=220;d+=30){const x=distX(d);for(const s of[-1,1]){const z=s*(halfW(x)+2.6);at.push([x,ground(x,z)+4.4,z,1.25])}}
    for(const[x,y,z]of at){const g0=ground(x,z)-.4;G.box(x,(g0+y+.55)/2,z,.09,y+.55-g0,.09,'#e8edf1')}
    const g=new T.PlaneGeometry(1,1,10,2);g.translate(.5,0,0);const m=new T.MeshStandardMaterial({color:'#e8622c',roughness:.8,side:T.DoubleSide});
    m.onBeforeCompile=s=>{s.uniforms.uTime=U.time;s.uniforms.uWind=U.wind;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;uniform vec2 uWind;')
      .replace('#include <beginnormal_vertex>','float wl=length(uWind);vec2 wd=uWind/max(wl,.01);float ws=clamp(wl/2.8,.12,1.);vec3 objectNormal=vec3(-wd.y,0.,wd.x);')
      .replace('#include <begin_vertex>',`float fx=position.x,wv=sin(fx*6.-uTime*(4.+wl*3.)+instanceMatrix[3].x)*.13*fx;float hy=position.y*.62*(1.-.25*fx);
       vec3 transformed=vec3(wd.x*fx*1.7*(.35+.65*ws)-wd.y*wv,hy-fx*fx*(1.-ws)*1.15,wd.y*fx*1.7*(.35+.65*ws)+wd.x*wv);`)};
    const im=new T.InstancedMesh(g,m,at.length);at.forEach((a,i)=>im.setMatrixAt(i,new T.Matrix4().makeScale(a[3],a[3],a[3]).setPosition(a[0],a[1],a[2])));im.frustumCulled=false;S.add(im)}
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.7,envMapIntensity:.7});const str=new T.Mesh(G.build(),mat);S.add(str);
  boards(S);
  // 止まる壁（クッション）
  const pads=[];{const g=new T.CapsuleGeometry(.62,1.0,5,12),cols=['#1f3f66','#e6ebee','#b23a30'];for(let k=0;k<30;k++){const z=(k-14.5)*1.3,m=new T.Mesh(g,new T.MeshStandardMaterial({color:cols[k%3],roughness:.55}));m.position.set(H.wall+1.15,ground(H.wall+1.1,z)+1.0,z);S.add(m);pads.push(m)}}
  // 森
  const spots=forest();trees(S,spots,quality);
  crowd(S,seats,quality);mountains(S);clouds(S);
  U.shade.value=shadeMap(spots);
  return{S,sun,sky,pads}}
function boards(S){
  const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');const L=Array.from({length:16},(_,i)=>80+i*10);
  L.forEach((d,i)=>{const x=i%4*128,y=(i/4|0)*128;const K=d===H.K;g.fillStyle=K?'#b3302a':d>H.K?'#1c4f86':'#f3f6f8';g.fillRect(x,y,128,128);g.fillStyle=K||d>H.K?'#fff':'#17314d';g.font='bold 62px "BIZ UDPGothic",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(K?'K':d,x+64,y+68)});
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const p=[],u=[],n=[],ii=[];let k=0;
  L.forEach((d,i)=>{const x=distX(d);for(const s of[-1,1]){const z=s*(halfW(x)+1.6),y=ground(x,z)+1.9,w=.85,h=.62;
    for(const f of[1,-1]){const X=x-.06*f;p.push(X,y-h,z-w*f,X,y-h,z+w*f,X,y+h,z+w*f,X,y+h,z-w*f);for(let q=0;q<4;q++)n.push(-f,0,0);
    const a=i%4*128/512,b=1-((i/4|0)*128+128)/512,e=128/512;u.push(a,b,a+e,b,a+e,b+e,a,b+e);ii.push(k,k+1,k+2,k,k+2,k+3);k+=4}}});
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.setAttribute('normal',new T.Float32BufferAttribute(n,3));G.setAttribute('uv',new T.Float32BufferAttribute(u,2));G.setIndex(ii);
  S.add(new T.Mesh(G,new T.MeshStandardMaterial({map:t,roughness:.7,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.18})))}
function forest(){const r=mul(21),a=[];
  for(let k=0;k<6600&&a.length<1250;k++){const x=lerp(-235,345+O,r()),z=lerp(-165,165,r()),az=Math.abs(z);let w=x>0?halfW(x)+(z<0?4.5:6):9;if(x>190+O)w=54;if(x<-85)w=13;
    if(az<w)continue;if(Math.hypot(x-JX,z+31)<9)continue;const den=nz(x*2+9,z*2)*1.1+.62-(az-w)*.0016;if(r()>den)continue;
    if(a.some(t=>Math.abs(t[0]-x)<3&&Math.abs(t[2]-z)<3))continue;const h=lerp(7,16,r()**.8)*(az<w+7?.75:1)*(z<0&&x>35&&x<JX+45&&az<48?.5:1);a.push([x,ground(x,z)-.3,z,h,r()*6.28,lerp(.85,1.2,r())])}
  return a}
function treeGeo(L,B,seed){const r=mul(seed),p=[],n=[],c=[],ii=[];let k=0;const gr=new T.Color(),sn=new T.Color('#eef4fb');
  const v=(x,y,z,nx,ny,nzv,col)=>{p.push(x,y,z);const l=Math.hypot(nx,ny,nzv);n.push(nx/l,ny/l,nzv/l);c.push(col.r,col.g,col.b);return k++};
  for(let i=0;i<L;i++){const t=i/L,y=.10+.9*t**.92,R=.205*(1-t)**.85+.012,dr=.085*(1-t*.5),top=y+.17*(1-t*.55);
    const tw=r()*6,ti=v(0,Math.min(1.02,top),0,0,1,0,sn);
    for(let j=0;j<B;j++){const a=tw+j/B*6.283,da=3.1416/B,R1=R*lerp(.78,1.12,r()),sag=dr*lerp(.7,1.3,r());gr.set(r()<.5?'#16302b':'#1d3b31').multiplyScalar(lerp(.7,1.15,r()));
      const ca=Math.cos(a),sa=Math.sin(a),s1=sn.clone().lerp(gr,r()*.2),mg=gr.clone().lerp(sn,.42);
      const tip=v(ca*R1,y-sag,sa*R1,ca,.5,sa,gr),m1=v(Math.cos(a-da)*R1*.55,y+.01,Math.sin(a-da)*R1*.55,Math.cos(a-da),.9,Math.sin(a-da),mg),m2=v(Math.cos(a+da)*R1*.55,y+.01,Math.sin(a+da)*R1*.55,Math.cos(a+da),.9,Math.sin(a+da),mg),
        md=v(ca*R1*.62,y+.028*(1-t)+.012,sa*R1*.62,ca*.5,1,sa*.5,s1);
      ii.push(ti,md,m1,ti,m2,md,md,tip,m1,md,m2,tip);
      const u=v(ca*R1*.2,y-.02,sa*R1*.2,ca,-.5,sa,gr);ii.push(m1,tip,u,tip,m2,u)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ii);return g}
function trees(S,a,quality){const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide,envMapIntensity:.8});
  const near=a.filter(t=>Math.abs(t[2])<(quality>1?44:30)),far=a.filter(t=>!near.includes(t));
  const put=(l,g)=>{const m=new T.InstancedMesh(g,mat,l.length),o=new T.Object3D(),c=new T.Color;l.forEach((t,i)=>{o.position.set(t[0],t[1],t[2]);o.rotation.set((i%7-3)*.012,t[4],(i%5-2)*.012);o.scale.set(t[3]*t[5],t[3],t[3]*t[5]);o.updateMatrix();m.setMatrixAt(i,o.matrix);c.setScalar(.85+(i%9)*.035);m.setColorAt(i,c)});m.frustumCulled=false;S.add(m)};
  const h=near.length>>1;put(near.slice(0,h),quality>1?treeGeo(9,8,3):treeGeo(8,7,3));put(near.slice(h),quality>1?treeGeo(8,8,8):treeGeo(7,6,8));put(far,treeGeo(5,5,5));}
function shadeMap(tr){const w=2048,h=704,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);
  const sx=w/(SH.x1-SH.x0),sz=h/(SH.z1-SH.z0),s=U.sun.value;g.globalCompositeOperation='multiply';
  const px=x=>(x-SH.x0)*sx,pz=z=>(z-SH.z0)*sz;
  const cast=(x,z,y,hh)=>{const k=hh/( s.y+ (ground(x-s.x*8,z-s.z*8)-ground(x,z))/8 );return[-s.x*k,-s.z*k]};
  for(const t of tr){const[x,y,z,H]=t;let[dx,dz]=cast(x,z,y,H);const kk=x>-4&&z<0?1.55:1;dx*=kk;dz*=kk;const L=Math.hypot(dx,dz);if(!(L<90))continue;const ux=dx/L,uz=dz/L,R=H*.17;
    g.fillStyle='rgba(20,255,20,.80)';g.beginPath();for(let i=0;i<=8;i++){const f=i/8,wd=R*(1-f)*(i%2?1.15:.8);const q=[x+dx*f-uz*wd,z+dz*f+ux*wd];i?g.lineTo(px(q[0]),pz(q[1])):g.moveTo(px(q[0]),pz(q[1]))}
    for(let i=8;i>=0;i--){const f=i/8,wd=R*(1-f)*(i%2?1.15:.8);g.lineTo(px(x+dx*f+uz*wd),pz(z+dz*f-ux*wd))}g.fill();
    const rg=g.createRadialGradient(px(x),pz(z),0,px(x),pz(z),R*1.5*sx);rg.addColorStop(0,'rgba(120,90,120,.8)');rg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=rg;g.fillRect(px(x-R*2),pz(z-R*2),R*4*sx,R*4*sz)}
  // 台そのものの影
  g.fillStyle='rgba(20,255,20,.75)';g.beginPath();const A=[],B=[];for(let x=-2;x>inTop.x-6;x-=4){const r=x>inTop.x?inrunByX(x):inTop,hh=Math.max(.5,r.y-ground(x,0));const[dx,dz]=cast(x,0,0,hh);A.push([x+dx,-W2+dz]);B.push([x+dx,W2+dz])}
  [...A,...B.reverse()].forEach((q,i)=>i?g.lineTo(px(q[0]),pz(q[1])):g.moveTo(px(q[0]),pz(q[1])));g.fill();
  {const[dx,dz]=cast(JX,-31,0,18);g.lineWidth=6*sz;g.strokeStyle='rgba(20,255,20,.8)';g.beginPath();g.moveTo(px(JX),pz(-31));g.lineTo(px(JX+dx),pz(-31+dz));g.stroke()}
  // 客席の影
  g.fillStyle='rgba(20,255,20,.7)';g.fillRect(px(203+O),pz(-31),px(309+O)-px(203+O),pz(-24)-pz(-31));
  // ぼかしは 最後に1回だけ。1本ごとに ぼかすと PCのブラウザが 数十秒 とまる
  const c2=document.createElement('canvas');c2.width=w;c2.height=h;const g2=c2.getContext('2d');g2.filter='blur(1.8px)';g2.drawImage(c,0,0);g2.filter='none';
  const t=new T.CanvasTexture(c2);t.flipY=false;t.anisotropy=8;return t}
function crowd(S,seats,quality){const r=mul(5);const G=new Geo,sp=new T.SphereGeometry(1,6,4),cy=new T.CapsuleGeometry(.5,.6,1,6);
  G.add(cy,M(0,.62,0,.40,.62,.52),'#ffffff');G.add(sp,M(0,1.33,0,.135,.16,.135),'#e0b090');G.add(sp,M(-.02,1.42,0,.155,.12,.155),'#cccccc');
  for(const s of[-1,1])G.add(cy,M(.12,1.0,s*.24,.12,.42,.12,-.3,0,s*-.3),'#ffffff');
  const g=G.build(),m=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
  m.onBeforeCompile=s=>{s.uniforms.uTime=U.time;s.uniforms.uCheer=U.cheer;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime,uCheer;').replace('#include <begin_vertex>',`#include <begin_vertex>
   {float id=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9,78.2)))*43758.5);float b=abs(sin(uTime*(5.+id*3.)+id*20.));transformed.y+=b*uCheer*.34;
    if(abs(position.z)>.19&&position.y>.9){transformed.y+=uCheer*(.35+.2*b);}transformed.z+=sin(uTime*1.3+id*30.)*.03;}`)};
  const l=seats.filter(()=>r()<(quality>1?.8:.62)),im=new T.InstancedMesh(g,m,l.length),o=new T.Object3D(),c=new T.Color,cs=['#b3392f','#1f4f86','#e2b23c','#f0f0ee','#2f6b52','#39343f','#c96a3a','#6f8fb0','#7a3550','#20262e'];
  l.forEach((s,i)=>{o.position.set(s[0]+(r()-.5)*.25,s[1],s[2]);o.rotation.y=s[3]+(r()-.5)*.6;o.scale.setScalar(.88+r()*.2);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,c.set(cs[r()*cs.length|0]))});im.frustumCulled=false;S.add(im)}
function mountains(S){const A=220,Rn=30,p=[],c=[],ii=[];const rk=new T.Color('#3d4a60'),sn=new T.Color('#e9f0fa');
  const rid=(x,z)=>{let v=0,a=1,f=.022;for(let i=0;i<5;i++){v+=a*(1-Math.min(1,Math.abs(nz(x*f+i*31,z*f+i*17))*1.7));a*=.5;f*=2.07}return v/1.94};
  const hs=(x,z,r,an)=>{const e=smooth(900,2100,r)*(1-smooth(3900,5200,r)*.75);let k=rid(x,z);k=Math.max(0,k-.38)/.62;const back=.5-.5*Math.cos(an);return -330+e*(k**1.35)*(820+back*420)+back*smooth(500,1200,r)*160};
  for(let j=0;j<=Rn;j++){const r=700+4500*(j/Rn)**1.25;for(let i=0;i<=A;i++){const an=i/A*Math.PI*2,x=Math.cos(an)*r+80,z=Math.sin(an)*r;p.push(x,hs(x,z,r,an),z)}}
  const w=A+1;for(let j=0;j<Rn;j++)for(let i=0;i<A;i++){const a=j*w+i;ii.push(a,a+1,a+w,a+1,a+w+1,a+w)}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ii);g.computeVertexNormals();
  const n=g.attributes.normal;if(n.getY(500)<0){for(let i=0;i<ii.length;i+=3){const t=ii[i];ii[i]=ii[i+1];ii[i+1]=t}g.setIndex(ii);g.computeVertexNormals()}
  const m=new T.MeshStandardMaterial({roughness:.95,envMapIntensity:.6});m.onBeforeCompile=s=>{s.uniforms.uNoise=U.noise;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vWN;').replace('#include <fog_vertex>','#include <fog_vertex>\nvW=transformed;vWN=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vWN;uniform sampler2D uNoise;')
    .replace('#include <normal_fragment_maps>',`{vec2 a=texture2D(uNoise,vW.xz*.0011+vW.y*.0007).rg-.502,b=texture2D(uNoise,vW.xz*.0042+vW.y*.002).rg-.502;vec2 d=a*1.5+b*1.1;vec3 wn=normalize(vWN+vec3(d.x,0.,d.y));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);
     float st=wn.y+(texture2D(uNoise,vW.xz*.006).b-.5)*.45;diffuseColor.rgb=mix(vec3(.085,.105,.15),vec3(.90,.93,.98),smoothstep(.50,.66,st));
     float tr=smoothstep(60.,-120.,vW.y+(texture2D(uNoise,vW.xz*.01).b-.5)*160.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.15,.17)+.32*texture2D(uNoise,vW.xz*.03).b,tr*.85);}`)};
  const M0=new T.Mesh(g,m);M0.frustumCulled=false;M0.position.y=YO;S.add(M0)}
function clouds(S){const g=new T.CircleGeometry(5600,64);g.rotateX(-Math.PI/2);
  for(const[y,al,o]of[[-172,1,0],[-158,.75,.37],[-147,.5,.71]]){const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uSun:U.sun,uNoise:U.noise,uTime:U.time,uA:{value:al},uO:{value:o}},
    vertexShader:'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:ATMOS+`varying vec3 vP;uniform sampler2D uNoise;uniform float uTime,uA,uO;
     float f(vec2 p){return texture2D(uNoise,p*.00042+uO+uTime*.00025).b*.6+texture2D(uNoise,p*.0016+uO*2.-uTime*.0004).b*.28+texture2D(uNoise,p*.0061+uO).b*.12;}
     void main(){float n=f(vP.xz),n2=f(vP.xz+uSun.xz*70.);vec3 v=vP-cameraPosition;float d=length(v);v/=d;
      float dens=smoothstep(.62-uA*.5,.80-uA*.36,n);float li=clamp(.62+(n-n2)*5.5,0.,1.3);
      vec3 c=mix(vec3(.46,.56,.76),vec3(1.12,.92,.76),li);float s=max(dot(v,uSun),0.);c+=vec3(1.,.6,.3)*pow(s,5.)*.35;
      c=mix(c,airCol(normalize(vec3(v.x,.03,v.z))),1.-exp(-d*.00034));
      gl_FragColor=vec4(c,dens*uA*smoothstep(60.,300.,d));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
     }`}));m.position.y=y+YO;m.renderOrder=1;m.frustumCulled=false;S.add(m)}}
