// ジャンプ台のかたち。node だけでも動く
import {CFG} from './cfg.js?v=20261230d';
const D=Math.PI/180;
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const I=CFG.inrun;
// 助走路：sは上からの道のり
const curve=(I.topDeg-I.tableDeg)*D*I.R;
export const inLen=I.table+curve+I.straight;
const step=.25,N=Math.ceil(inLen/step),ix=new Float64Array(N+1),iy=new Float64Array(N+1);
const angB=b=>b<I.table?I.tableDeg*D:b<I.table+curve?I.tableDeg*D+(b-I.table)/I.R:I.topDeg*D; // b=先端からの道のり
for(let i=1;i<=N;i++){const a=angB((i-.5)*step);ix[i]=ix[i-1]-Math.cos(a)*step;iy[i]=iy[i-1]+Math.sin(a)*step}
export function inrun(s){const b=clamp(inLen-s,0,N*step-1e-6),k=b/step,i=k|0,f=k-i;return{x:lerp(ix[i],ix[i+1],f),y:lerp(iy[i],iy[i+1],f),th:-angB(b)}}
export const inTop=inrun(0);
export function inrunByX(x){let a=0,b=inLen;for(let i=0;i<30;i++){const m=(a+b)/2;inrun(m).x<x?a=m:b=m}return inrun((a+b)/2)}
// 着地のおか
const P=CFG.hill.pts,X1=P[P.length-1][0],dx=.25,M=Math.ceil(X1/dx),ly=new Float64Array(M+1),ld=new Float64Array(M+1);
export function landTh(x){ // 下り=マイナス
  if(x<=0)return -P[0][1]*D;if(x>=X1)return -P[P.length-1][1]*D;
  let i=0;while(P[i+1][0]<x)i++;
  const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)];
  const h=p2[0]-p1[0],t=(x-p1[0])/h;
  const sl=(a,b)=>b[0]===a[0]?0:(b[1]-a[1])/(b[0]-a[0]);
  const m=(a,b,c)=>{const u=sl(a,b),v=sl(b,c);return u*v<=0?0:2*u*v/(u+v)};
  const m1=m(p0,p1,p2)*h,m2=m(p1,p2,p3)*h,t2=t*t,t3=t2*t;
  return -((2*t3-3*t2+1)*p1[1]+(t3-2*t2+t)*m1+(-2*t3+3*t2)*p2[1]+(t3-t2)*m2)*D}
ly[0]=-CFG.hill.drop;
for(let i=1;i<=M;i++){const a=landTh((i-.5)*dx);ly[i]=ly[i-1]+Math.tan(a)*dx;ld[i]=ld[i-1]+dx/Math.cos(a)}
const samp=(A,x)=>{const k=clamp(x,0,M*dx-1e-6)/dx,i=k|0;return lerp(A[i],A[i+1],k-i)};
export const landY=x=>samp(ly,x);
export const landDist=x=>samp(ld,x);
export function distX(d){let a=0,b=X1;for(let i=0;i<30;i++){const m=(a+b)/2;landDist(m)<d?a=m:b=m}return(a+b)/2}
export const endX=X1;
export const O=CFG.hill.flat-196,YO=landY(CFG.hill.flat)+91; // 台を大きくしたぶんの ずれ
