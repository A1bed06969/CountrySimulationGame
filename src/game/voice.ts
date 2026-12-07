// @ts-nocheck
// 試作版 prototype/index.html から自動で分けたファイル(フェーズ0)。型付けは段階的に進める。
import { C, GENS, S, ratio, growthWith, targets, approval } from '../game/core';

export const VOICE={
  old:{social:['年金や医療・介護が、この先どうなるのか心配だ','医療や介護の支えがあって安心だ'],public:['暮らしの足になる道や施設が古くなってきた','身近な施設が整ってきた'],growth:['景気が悪く、先行きが不安だ','景気が上向いて、街に活気がある'],worry:['国の借金がふくらんで、孫の世代が心配だ','']},
  work:{social:['親の世代の介護と自分の老後が不安だ','社会保障が支えてくれて安心だ'],public:['身の回りのインフラが古くなってきた','暮らしの基盤が整ってきた'],edu:['子どもの学ぶ環境が心配だ','教育に力が入っていると感じる'],child:['子育ての支援が足りない','子育てしやすくなってきた'],growth:['景気が悪く、仕事が不安だ','仕事が増えて景気が良い'],worry:['国の借金が気がかりだ','']},
  young:{child:['子育ての支援が足りず、家庭を持つのが不安だ','子育てしやすい国になってきた'],edu:['学ぶ環境が整っていない','学びの機会が増えてきた'],public:['住まいや交通が不便だ','暮らしの基盤が整ってきた'],social:['負担ばかりが増えている気がする',''],growth:['景気が悪く、収入が増える気がしない','景気が良く、仕事を選びやすい'],worry:['将来の負担が重そうで不安だ','']}
};
export function voice(k,T){
  const sorted=[...T[k].parts].sort((a,b)=>a.v-b.v);
  const neg=sorted[0],pos=sorted[sorted.length-1];
  const vv=VOICE[k];
  if(neg.v<=-3&&vv[neg.k])return vv[neg.k][0];
  if(S.sat[k]>=62&&pos.v>=3&&vv[pos.k]&&vv[pos.k][1])return vv[pos.k][1];
  if(S.sat[k]>=62)return 'おおむね満足している';
  if(S.sat[k]<=40)return '不満がたまっている';
  return 'まずまず落ち着いている';
}
export function reasons(){
  const T=targets(S.alloc);
  return GENS.map(k=>{
    const d=T[k].t-S.sat[k];
    const ps=T[k].parts.filter(p=>Math.abs(p.v)>=1).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)).slice(0,2);
    return {gen:C.gen[k],dir:d>1?'上向き':d<-1?'下向き':'横ばい',
      text:ps.length?ps.map(p=>`${p.l}が${p.v>0?'追い風':'逆風'}`).join('、'):'大きな追い風も逆風もありません'};
  });
}

export function snap(){return {ap:approval(),debt:S.debt,ratio:ratio(),gdp:S.gdp,g:growthWith(S.alloc),sat:{...S.sat}};}
