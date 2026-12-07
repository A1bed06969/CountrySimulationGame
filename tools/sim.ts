// 30年の自動シミュレーション(バランス確認)。乱数は固定シードなので、毎回同じ結果になる。
// 使い方: npm run sim
import * as core from '../src/game/core';
import { ACTIONS, hintAction } from '../src/game/actions';
import { takeAction, nextStep, newYear, budgetCalc } from '../src/game/turn';

export function mulberry32(a: number) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const G: any = {
  ...core, ACTIONS, hintAction, takeAction, nextStep, newYear, budgetCalc,
  get S() { return core.S; },
};
const lines: string[] = [];
const log = (s: string) => { lines.push(s); console.log(s); };
function run(label:string,policy:any,years:number,opts?:any){
  G.newState(opts||{easy:true});
  let gov=0,minAp=100,maxRatio=0;
  const rows:string[]=[];
  for(let y=0;y<years;y++){
    policy.budget&&policy.budget(G);
    for(let m=0;m<12;m++){
      const S=G.S;
      const a=policy.act?policy.act(G):G.hintAction();
      const before=S.history.length;
      G.takeAction(a);
      if(G.S.notices.length)gov++;
      minAp=Math.min(minAp,G.approval());
      maxRatio=Math.max(maxRatio,G.ratio());
      for(const k of ['gdp','debt','potG']) if(!isFinite(G.S[k])) throw new Error('NaN '+k);
      G.nextStep();
      if(G.S.screen==='yearend'){ rows.push(`y${G.S.year}: ap=${G.approval().toFixed(0)} sat=${['young','work','old'].map(k=>G.S.sat[k].toFixed(0)).join('/')} ratio=${(G.ratio()*100).toFixed(0)}% gdp=${G.S.gdp.toFixed(0)} potG=${G.S.potG.toFixed(2)} debt=${G.S.debt.toFixed(0)} rate=${(G.rateOf(G.ratio())*100).toFixed(2)}%`); G.newYear(); }
    }
  }
  log('=== '+label+' gov='+gov+' minAp='+minAp.toFixed(0)+' maxRatio='+(maxRatio*100).toFixed(0)+'%');
  rows.filter((_,i)=>i%3===0||i===years-1).forEach(r=>log(r));
}
core.setRng(mulberry32(20261207));
const keep:any={act:()=> 'wait'};
run('放置(様子見のみ・配分据え置き) easy',keep,30);
run('放置 ふつう',keep,30,{easy:false});
run('ヒント通り easy',{},30);
run('ヒント通り ふつう',{},30,{easy:false});
const edu:any={budget:(G:any)=>{const S=G.S;S.alloc.edu=Math.min(11,S.alloc.edu+0.5);S.alloc.child=Math.min(6,S.alloc.child+0.5);const [lo]=G.limits('social');S.alloc.social=Math.max(S.alloc.social,Math.min(G.limits('social')[1],G.socialNeed()));},act:(G:any)=>'wait'};
run('教育・子育て厚め+社会保障は必要額 ふつう',edu,30,{easy:false});
const cut:any={budget:(G:any)=>{const S=G.S;S.alloc.social=G.limits('social')[0];S.alloc.public=0;S.alloc.edu=0;S.alloc.child=0;},act:(G:any)=>'wait'};
run('全部削る ふつう',cut,20,{easy:false});
