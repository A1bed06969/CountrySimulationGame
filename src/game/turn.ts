// @ts-nocheck
// 試作版 prototype/index.html から自動で分けたファイル(フェーズ0)。型付けは段階的に進める。
import { C, GENS, clamp, S, newYearLog, limits, allocSum, fixedAnnual, ratio, rateOf, growthWith, targets, approval, eff, rng } from '../game/core';
import { ACTIONS } from '../game/actions';
import { reasons, snap } from '../game/voice';
import { industryMonth } from './industry';
import { expertsMonth } from './experts';
import { trendsMonth } from './trends';
import { plansMonth } from './plans';
import { stagesMonth, stagesNewYear } from './stages';

export function randomEvent(L){
  if(S.shock.left>0||rng()>=0.05)return;
  if(rng()<0.55){
    S.shock={left:4,pp:-1.0,label:'世界景気の減速'};
    L.push('出来事: 世界景気が減速しました。今後4か月は経済の伸びが鈍り、税収にも響きます。');
  }else{
    S.shock={left:4,pp:0.6,label:'輸出の好調'};
    L.push('出来事: 輸出が好調です。今後4か月は経済が追い風を受け、税収も増えます。');
  }
}
export function governmentChange(L){
  S.lowStreak=0;
  GENS.forEach(k=>{S.sat[k]=clamp(Math.max(S.sat[k],42)+4,3,97);});
  const ks=['social','public','edu','child'];
  const up=ks[Math.floor(rng()*4)];
  let down;do{down=ks[Math.floor(rng()*4)];}while(down===up);
  const mv=(k,f)=>{const [lo,hi]=limits(k);S.alloc[k]=Math.round(clamp(S.alloc[k]*f,lo,hi)*2)/2;};
  mv(up,1.15);mv(down,0.85);
  const msg=`政権交代が起きました。新しい政権の公約で、${C.names[up]}が増え、${C.names[down]}が減りました。満足度は仕切り直しになります。`;
  L.push(msg);S.notices.push(msg);
  S.history.push(`${S.year}年目${S.month}月: 政権交代(${C.names[up]}を増やし、${C.names[down]}を減らす)`);
}
export function monthEnd(oneOff,L){
  const rt=ratio(),rate=rateOf(rt);
  const revM=S.gdp*S.taxRate/12;
  const intM=S.debt*rate/12;
  const spendM=(allocSum(S.alloc)+fixedAnnual())/12+intM+oneOff;
  S.debt=Math.max(0,S.debt+spendM-revM);
  const g=growthWith(S.alloc);
  S.gdp*=1+g/100/12;
  const er=clamp(S.alloc.edu/C.base.edu-1,-1,1),cr=clamp(S.alloc.child/C.base.child-1,-1,1),pr=clamp(S.alloc.public/C.base.public-1,-1,1);
  const room=Math.max(0,(2.5-S.potG)/2.5);
  S.potG=clamp(S.potG-0.006+room*(0.010*er+0.008*cr+0.003*pr),-0.5,2.5);
  const T=targets(S.alloc);
  S.prevSat={...S.sat};
  GENS.forEach(k=>{S.sat[k]=clamp(S.sat[k]+(T[k].t-S.sat[k])*(S.easy?0.10:0.14)+(rng()-0.5)*1.2,3,97);});
  const ap=approval();
  S.lowStreak=ap<C.threshold?S.lowStreak+1:0;
  if(S.lowStreak>=3)governmentChange(L);
  if(S.stim.left>0){S.stim.left--;if(S.stim.left===0)L.push('補正予算による景気の押し上げ効果が終わりました。');}
  if(S.shock.left>0){S.shock.left--;if(S.shock.left===0)L.push(`${S.shock.label}の影響が落ち着きました。`);}
  industryMonth(L);
  expertsMonth(L,S.shock.left>0);
  plansMonth(L);
  stagesMonth(L,g);
  trendsMonth(L,{growth:g,govChanged:L.some(l=>l.startsWith('政権交代')),shockStarted:(L.find(l=>l.startsWith('出来事:'))||'').replace(/^出来事: /,'').replace(/。.*$/,'')||null});
  const yl=S.yearLog;yl.rev+=revM;yl.spend+=spendM;yl.interest+=intM;
  S.t++;
  return {revM,spendM,intM,rate};
}
export function takeAction(k){
  const a=ACTIONS[k];if(!a||!a.can())return;
  const e=eff(k),L=[],before=snap(),ctx={oneOff:0};
  S.notices=[];
  a.run(e,L,ctx);
  if(k!=='wait')S.uses.push({k,t:S.t});
  randomEvent(L);
  const info=monthEnd(ctx.oneOff,L);
  const after=snap();
  S.last={logs:L,before,after,info,month:S.month,year:S.year,why:reasons(),act:a.name};
  S.sel=null;
  S.screen='result';
}
export function nextStep(){
  if(S.month===3){S.yearRep=yearReport();S.screen='yearend';}
  else{S.month=S.month%12+1;S.screen='month';}
}
export function yearReport(){
  const y=S.yearLog;
  return {rev:y.rev,spend:y.spend,interest:y.interest,deficit:y.spend-y.rev,debt0:y.debt0,debt1:S.debt,ratio0:y.debt0/y.gdp0,ratio1:ratio(),
    gdpGrowth:(S.gdp/y.gdp0-1)*100,sat0:y.sat0,sat1:{...S.sat},ap0:y.ap0,ap1:approval(),year:S.year};
}
export function newYear(){
  S.year++;S.month=4;S.yearLog=newYearLog();S.yearRep=null;
  ['social','public','edu','child'].forEach(k=>{const [lo,hi]=limits(k);S.alloc[k]=clamp(S.alloc[k],lo,hi);});
  S.screen='budget';
  S.notices.push(...stagesNewYear());
}
export function budgetCalc(a){
  a=a||S.alloc;
  const rev=S.gdp*S.taxRate,rate=rateOf(ratio()),interest=S.debt*rate;
  const prog=allocSum(a)+fixedAnnual(),total=prog+interest,deficit=total-rev;
  const g=growthWith(a),endRatio=(S.debt+deficit)/(S.gdp*(1+g/100));
  return {rev,rate,interest,prog,total,deficit,g,endRatio};
}
export const YEAR_TIPS=[
  '予算は「集めるお金(税収)」と「使うお金(歳出)」の差が赤字で、その分は国債(借金)で埋めます。',
  '借金が増えると金利が上がりやすくなり、利払いで自由に使えるお金が減っていきます。',
  '教育や子育てへの投資は、効果が出るまで10年以上かかります。早く始めるほど、実りも早く来ます。',
  '高齢化で社会保障の必要額は毎年増えます。何もしなくても、支出は自然にふくらみます。',
  '補正予算のような景気対策は、すぐ効きますが、財源が国債なら借金も増えます。',
  '世代ごとに利害が違います。全員を満足させるのは難しく、何を優先するかが政治の仕事です。'
];
/*LOGIC_END*/
