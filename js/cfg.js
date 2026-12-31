// ちょうせいち（速さ・大きさ・難しさは ぜんぶ ここ）
export const VERSION='v2026-12-31a';
export const CFG={
  g:6.3,
  inrun:{table:7,tableDeg:11,R:96,topDeg:35,straight:58,mu:.022,drag:.0010,dragStand:.0045,width:3.4,track:.34},
  // 着地のおか：[たかさの差, 角度の節目...]
  hill:{drop:3.1,K:180,HS:215,flat:300,wall:422,pts:[[0,7],[24,18],[54,29],[84,34.5],[170,34.5],[202,30],[248,17],[290,3],[308,-1.2],[434,-1.2]]},
  jump:{early:.42,late:.13,sigma:.085,vMin:1.1,vMax:1.95,latency:.025},
  air:{liftMin:.0050,liftMax:.0078,dragMin:.0057,dragBad:.0070,flat:.13,width:.34,assist:.35,follow:4.6,spring:1.0,gust:.022,
       tipOver:.36,tipTime:1.05,landLift:.62,landDrag:.0082,recover:.0},
  land:{cue:1.6,best:[.10,.52],ok:.78,grace:.09,hard:14.5}, // best=テレマーク ok=ここまで早くても成功 grace=ふれてから間に合う時間
  wind:{base:.9,a:1.7,b:.9,cross:1.5,crossB:.8,k:.017,gust:.45,fly:.22}, // 向かい風が プラス。k=ききぐあい fly=すべり出したあとの変わる速さ
  slide:{mu:.035,drag:.0011,brake:6.4,brakeRamp:.5},
  slowmo:{scale:.42,time:.34},landSlow:{scale:.38,time:.42}
};
// 選手ごとの ちがい（1=ふつう）。lift=うく力 drag=空気のじゃま jump=ふみきり zone=光る所の広さ gust=風のゆれ acc=すべりの速さ turn=反応 land=着地の合わせやすさ
export const STAT={
  jersey:{lift:1,drag:1,jump:1,zone:1,gust:1,acc:1,turn:1,land:1,wind:1},
  parker:{lift:1.06,drag:1.035,jump:.8,zone:.82,gust:2.6,acc:.985,turn:1.35,land:.9,wind:1.25},
  ojisan:{lift:.93,drag:.925,jump:1.35,zone:1.15,gust:.35,acc:1.03,turn:.72,land:.85,wind:.65},
  trainer:{lift:.982,drag:.97,jump:.9,zone:1.45,gust:.6,acc:1,turn:.95,land:1.4,wind:.95}
};
