// ちょうせいち（速さ・大きさ・難しさは ぜんぶ ここ）
export const VERSION='v2026-12-30b';
export const CFG={
  g:7.4,
  inrun:{table:7,tableDeg:11,R:96,topDeg:35,straight:58,mu:.022,drag:.00125,dragStand:.0045,width:3.4,track:.34},
  // 着地のおか：[たかさの差, 角度の節目...]
  hill:{drop:3.1,K:120,HS:142,flat:196,wall:318,pts:[[0,7],[22,18],[48,29],[72,34.5],[108,34.5],[128,30],[158,17],[190,3],[206,-1.2],[330,-1.2]]},
  jump:{early:.42,late:.13,sigma:.085,vMin:1.25,vMax:2.35,latency:.025},
  air:{liftMin:.0048,liftMax:.0069,dragMin:.0056,dragBad:.0078,width:.27,follow:5.2,spring:1.0,gust:.055,
       tipOver:.36,tipTime:1.05,landLift:.62,landDrag:.0082,recover:.0},
  land:{best:[.24,.8],late:.13,hard:11.5},
  slide:{mu:.035,drag:.0011,brake:6.4,brakeRamp:.5},
  slowmo:{scale:.42,time:.34}
};
