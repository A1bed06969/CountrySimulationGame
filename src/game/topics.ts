// @ts-nocheck
// 試作版 prototype/index.html から自動で分けたファイル(フェーズ0)。型付けは段階的に進める。
import { PREF } from '../data/prefectures';
import { S, growthWith } from '../game/core';
import { PTOP } from '../data/topics';
import { ECOS } from '../data/traits';

export const inSeason=(m,a,b)=>a<=b?(m>=a&&m<=b):(m>=a||m<=b);
export const SEASONAL={
  agri:{4:'田植えの準備が始まる時期です。',5:'田植えの季節で、農家の仕事が増えます。',9:'収穫期で、農産物の出荷が増えます。',10:'収穫期のピークで、新米や果物が出回ります。',1:'農閑期で、加工品づくりや冬の仕事が中心です。',2:'農閑期で、加工品づくりや冬の仕事が中心です。'},
  tourism:{4:'春の行楽シーズンで、観光客が増えます。',8:'夏休みの観光ピークで、宿泊・飲食が忙しい時期です。',10:'行楽シーズンで、秋の旅行客が増えます。',11:'紅葉の時期で、観光地がにぎわいます。',1:'年始の初詣と冬の観光で、客足があります。',6:'梅雨のため、観光はひと息つく時期です。'},
  industrial:{3:'年度末で、工場の出荷と決算が重なる時期です。',12:'年末に向けて、工場の注文が増える時期です。',8:'お盆休みで、工場が一斉に休む時期です。',4:'新年度で、新入社員が入り、新しい注文も動き出します。'},
  urban:{12:'年末商戦で、商業・サービスが忙しい時期です。',3:'年度末で、企業の決算と人の移動が重なります。',4:'新年度で、人の入れ替わりが活発な時期です。',8:'お盆休みで、都心は人が減る時期です。'},
  mix:{3:'年度末で、企業の決算が重なる時期です。',8:'夏休みで、観光とサービスが忙しい時期です。',10:'実りの秋で、農産物と観光が動く時期です。',12:'年末で、出荷と商売が忙しい時期です。'}
};
export function prefTopics(p,m){
  const T=PTOP[p.id],out=[];
  // イベント
  const fm=T.f.filter(x=>x[1]===m);
  if(fm.length)out.push({k:'イベント',t:fm.map(x=>x[0]).join('、')+'が開かれます。'});
  else{
    const nx=T.f.map(x=>({n:x[0],d:(x[1]-m+12)%12})).sort((a,b)=>a.d-b.d)[0];
    out.push({k:'イベント',t:`今月は大きな行事はありません。次は${(m+nx.d-1)%12+1}月の${nx.n}です。`});
  }
  // 経済(その県の特徴と、いまの国の状況)
  const gE=growthWith(S.alloc)-1,sens=ECOS[p.tag],first=p.ind.split('・')[0],eco=[];
  if(S.shock.left>0)eco.push(sens>=.7?`世界経済の落ち込みで、${first}などの売上が伸び悩んでいます。`:`世界経済の影響は小さく、比較的安定しています。`);
  else if(gE>.1)eco.push(`景気が上向きで、${first}の売上が伸びています。`);
  else if(gE<-.1)eco.push(`景気が下向きで、${first}の売上が落ちています。`);
  else eco.push('景気は横ばいで、大きな変化はありません。');
  const sz=(SEASONAL[p.tag]||{})[m];if(sz)eco.push(sz);
  out.push({k:'経済',t:eco.join('')});
  // 文化
  const fd=T.s.filter(x=>inSeason(m,x[1],x[2])).map(x=>x[0]);
  out.push({k:'文化',t:(fd.length?`今が旬: ${fd.join('、')}。`:'今月は目立つ旬の特産品はありません。')+`伝統工芸は${T.c}です。`});
  return out;
}
export function monthFests(m){
  const L=[];PREF.forEach(p=>PTOP[p.id].f.forEach(x=>{if(x[1]===m)L.push({id:p.id,n:p.n,e:x[0]});}));return L;
}
