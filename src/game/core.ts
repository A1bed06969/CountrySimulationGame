// @ts-nocheck
// 試作版 prototype/index.html から自動で分けたファイル(フェーズ0)。型付けは段階的に進める。
import { PREF } from '../data/prefectures';
import { siteCost, heritageBonus } from './sites';
import { industryCost, industryGrowth } from './industry';
import { expertCost, discoveryBonus } from './experts';
import { defenseBudget, stageCost, stageGrowth, stageSatBonus, bojRateAdj, inflNow } from './stages';
import { localTotal, localSatBonus, localGrowth, maxLevel } from './detail';
import { eventCost, projectCost, eventGrowth, projectGrowth, projectBonus } from './plans';

/*LOGIC_START*/
export const C={
  taxRate0:0.1167, gdp0:600, debt0:1100,
  base:{social:37,public:6,edu:5.5,child:3},
  fixed:{local:18,defense:8,other:5},
  needGrowth:0.03, infl:0.8, threshold:35,
  weights:{young:0.22,work:0.38,old:0.40},
  names:{social:'社会保障',public:'公共投資',edu:'教育・科学技術',child:'子育て・少子化対策'},
  gen:{young:'若者',work:'現役',old:'高齢者'}
};
export const GENS=['young','work','old'];
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const r1=x=>Math.round(x*10)/10;
export let S=null;
export function setS(v){S=v;}
export let rng=Math.random;
export function setRng(f){rng=f;}

export function newYearLog(){return {rev:0,spend:0,interest:0,debt0:S.debt,gdp0:S.gdp,sat0:{...S.sat},ap0:approval()};}
export function newState(o){
  S={started:true,screen:'budget',year:1,month:4,t:0,
    gdp:C.gdp0,debt:C.debt0,potG:1.2,taxRate:C.taxRate0,other:C.fixed.other,
    sat:{young:52,work:57,old:62},prevSat:null,
    alloc:{social:37,public:6,edu:5.5,child:3},
    lowStreak:0,stim:{left:0,pp:0},shock:{left:0,pp:0,label:''},
    uses:[],adminUsed:0,lastTax:-99,lastSale:-99,
    easy:!!o.easy,hints:o.hints!==false,
    notices:[],history:[],seen:{},sel:null,last:null,yearRep:null};
  const T0=targets(S.alloc);GENS.forEach(k=>{S.sat[k]=Math.round(T0[k].t);});
  S.yearLog=newYearLog();
  return S;
}
export function socialNeed(){return r1(C.base.social*Math.pow(1+C.needGrowth,S.year-1));}
export function limits(k){
  if(k==='social'){const n=socialNeed();return [Math.ceil(n*0.85*2)/2,Math.floor(n*1.15*2)/2];}
  return [0,Math.floor(C.base[k]*2.5*2)/2];
}
export function allocSum(a){return a.social+a.public+a.edu+a.child;}
export function focusOf(){return S.focus||(S.focus={});}
export function focusCost(){return Object.values(focusOf()).reduce((a,l)=>a+l*0.25,0);}
export function focusBonus(){
  if(typeof PREF==='undefined')return 0;
  const tot=PREF.reduce((a,p)=>a+p.pop,0),f=focusOf();
  return 2.5*PREF.reduce((a,p)=>a+(f[p.id]||0)*p.pop/tot,0);
}
export function fixedAnnual(){return localTotal()+defenseBudget()+stageCost()+S.other+focusCost()+siteCost()+industryCost()+expertCost()+eventCost()+projectCost();}
export function changeTax(dpp){
  const nr=clamp(Math.round((S.taxRate+dpp/100)*1000)/1000,0.06,0.20),d=(nr-S.taxRate)*100;
  if(Math.abs(d)<1e-9)return;
  if(d>0){bump('young',-7*d);bump('work',-9*d);bump('old',-4*d);}
  else{bump('young',4.2*-d);bump('work',5.4*-d);bump('old',2.4*-d);}
  S.taxRate=nr;
}
export function changeAlloc(k,d){const [lo,hi]=limits(k);S.alloc[k]=Math.round(clamp(S.alloc[k]+d*0.5,lo,hi)*2)/2;}
export function changeFocus(id,d){const f=focusOf(),v=clamp((f[id]||0)+d,0,maxLevel());if(v)f[id]=v;else delete f[id];}
export function ratio(){return S.debt/S.gdp;}
export function rateOf(r){const adj=bojRateAdj();return Math.min(0.08,Math.max(0.001,0.010+0.0080*r+Math.max(0,r-2.2)*0.012+adj));}
export function ratioStatus(r){
  if(r<1.6)return {l:0,label:'落ち着いている'};
  if(r<2.0)return {l:1,label:'高い水準'};
  if(r<2.3)return {l:2,label:'警告'};
  if(r<2.6)return {l:3,label:'危機'};
  return {l:4,label:'破綻の瀬戸際'};
}
export function growthWith(a){
  const pr=a.public/C.base.public-1;
  const drag=Math.min(1.5,Math.max(0,ratio()-2.3)*1.5);
  return S.potG+inflNow(C.infl)+pr*0.6+(S.stim.left>0?S.stim.pp:0)+(S.shock.left>0?S.shock.pp:0)+(S.easy?0.3:0)-drag-(S.taxRate-C.taxRate0)*10+industryGrowth()+eventGrowth()+projectGrowth()+localGrowth()+stageGrowth();
}
export function targets(a){
  const need=socialNeed();
  const ro=a.social/need-1,pr=a.public/C.base.public-1,er=a.edu/C.base.edu-1,cr=a.child/C.base.child-1;
  const worry=Math.max(0,ratio()-1.8)*2;
  const gE=growthWith(a)-1.0;
  const mk=(base,parts)=>{const sum=parts.reduce((s,p)=>s+p.v,0);return {t:clamp(base+sum+(S.easy?4:0)+focusBonus()+heritageBonus()+discoveryBonus()+projectBonus()+localSatBonus()+stageSatBonus(),8,92),parts};};
  return {
    old:mk(60,[{k:'social',l:'社会保障の手当て',v:220*ro},{k:'public',l:'公共投資',v:8*pr},{k:'growth',l:'景気',v:3*gE},{k:'worry',l:'財政への不安',v:-3*worry}]),
    work:mk(52,[{k:'public',l:'公共投資',v:12*pr},{k:'edu',l:'教育への投資',v:8*er},{k:'child',l:'子育て支援',v:6*cr},{k:'social',l:'社会保障の安心感',v:8*ro},{k:'growth',l:'景気',v:6*gE},{k:'worry',l:'財政への不安',v:-8*worry}]),
    young:mk(45,[{k:'child',l:'子育て支援',v:22*cr},{k:'edu',l:'教育への投資',v:16*er},{k:'public',l:'公共投資',v:4*pr},{k:'social',l:'社会保障の負担感',v:-15*ro},{k:'growth',l:'景気',v:8*gE},{k:'worry',l:'財政への不安',v:-14*worry}])
  };
}
export function approval(s){s=s||S.sat;return GENS.reduce((x,k)=>x+s[k]*C.weights[k],0);}
export function bump(k,v){S.sat[k]=clamp(S.sat[k]+v,3,97);}
export function eff(k){
  if(k==='wait')return 1;
  const n=S.uses.filter(u=>u.k===k&&S.t-u.t<=6).length;
  return 1/(1+0.6*n);
}
