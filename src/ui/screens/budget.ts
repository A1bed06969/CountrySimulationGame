// @ts-nocheck
// 試作版 prototype/index.html から自動で分けたファイル(フェーズ0)。型付けは段階的に進める。
import { C, GENS, S, socialNeed, limits, ratio, targets } from '../../game/core';
import { ico } from '../../ui/scene';
import { budgetCalc } from '../../game/turn';
import { localTotal } from '../../game/detail';
import { unlocked, defenseBudget } from '../../game/stages';
import { app, $, fmt, pct, ti, topBar } from '../../ui/core';

export function budgetRowHTML(k){
  return `<div class="brow"><div class="bl"><span class="bn">${ico(k)}${C.names[k]}${ti(k)}</span><span class="bsub" id="sub-${k}"></span></div>
    <div class="stp"><button data-step="${k}" data-d="-1" aria-label="${C.names[k]}を減らす">−</button><output id="v-${k}" class="tabular"></output><button data-step="${k}" data-d="1" aria-label="${C.names[k]}を増やす">＋</button></div></div>`;
}
export const ITEM_HINT={public:'すぐ景気を少し押し上げます',edu:'成長力に効くが、10年ほどかかります',child:'若者の満足度と将来の成長力に効きます'};
export function renderBudget(){
  S.screen='budget';
  app.innerHTML=`${topBar()}
  <section style="margin-top:18px"><p class="eyebrow">${S.year}年目 ・ 4月</p><h2 style="font-size:28px;margin:4px 0 6px">新年度の予算を決める</h2>
    <p class="sub">1年分のお金の使い道を、いま決めます。決めた配分は、次の4月まで続きます。${S.year===1?'段階1で動かせるのは4つの項目です。税や防衛などは、今後の段階で開放されます。':''}</p></section>
  <section class="ledger" aria-label="収入と支出">
    <div class="lrow"><span>税収の見込み${ti('tax')}<small>GDPから税率をかけた額</small></span><span class="lv tabular" id="L-rev"></span></div>
    <div class="lrow"><span>歳出の見込み${ti('spend')}<small>配分+動かせない支出+利払い</small></span><span class="lv tabular" id="L-total"></span></div>
    <div class="lrow em"><span>差額(赤字は国債で借りる)${ti('deficit')}</span><span class="lv tabular" id="L-def"></span></div>
    <div class="lrow"><span>年度末の借金とGDPの比率${ti('ratio')}<small>いまは<span id="L-r0"></span></small></span><span class="lv tabular" id="L-r1"></span></div>
  </section>
  <section><h3>使い道を配分する</h3>${['social','public','edu','child'].map(budgetRowHTML).join('')}</section>
  <section class="fixed"><h3>動かせない支出</h3>
    <div class="brow"><span class="bn">${ico("debt")}国債費(利払い)${ti('interest')}<span class="bsub">金利 <span id="F-rate"></span>${ti('rate')}</span></span><output id="F-int" class="tabular"></output></div>
    <div class="brow"><span class="bn">${ico("local")}地方交付税${ti('local')}</span><output class="tabular">${fmt(localTotal())}兆円</output></div>
    <div class="brow"><span class="bn">${ico("defense")}防衛${ti('defense')}<span class="bsub">${unlocked('diplo')?'今月の設定「外交と防衛」で調整できます':'6年目に「外交と防衛」が開放されると調整できます'}</span></span><output class="tabular">${fmt(defenseBudget())}兆円</output></div>
    <div class="brow"><span class="bn"><span class="ico" style="background:none" aria-hidden="true"></span>その他の行政経費${ti('other')}</span><output class="tabular">${fmt(S.other)}兆円</output></div></section>
  <section><h3>国民の反応の見込み</h3><p class="sub" style="margin-bottom:6px">この配分を続けたとき、満足度がどちらに向かうかの傾向です。${ti('satisfaction')}</p><div class="react" id="react"></div></section>
  <div class="stick"><button class="ghost" id="resetBudget">前年と同じに戻す</button><button class="primary" id="confirmBudget">この予算で進める</button></div>
  <p class="note">※ゲーム内は簡略化したモデルです。金額は規模感の目安です。</p>`;
  S.budgetStart={...S.alloc};
  updateBudget();
}
export function updateBudget(){
  const need=socialNeed(),B=budgetCalc(),T=targets(S.alloc);
  ['social','public','edu','child'].forEach(k=>{
    const [lo,hi]=limits(k);
    $('#v-'+k).textContent=fmt(S.alloc[k])+'兆円';
    const dn=$(`[data-step="${k}"][data-d="-1"]`),up=$(`[data-step="${k}"][data-d="1"]`);
    dn.disabled=S.alloc[k]<=lo+0.01;up.disabled=S.alloc[k]>=hi-0.01;
    let sub;
    if(k==='social'){const p=pct(S.alloc.social/need);sub=`必要額 ${fmt(need)}兆円の ${p}%`+(p<98?'(足りない)':p>102?'(手厚い)':'(ほぼ必要額)');}
    else{const d=pct(S.alloc[k]/C.base[k]-1);sub=`基準 ${fmt(C.base[k])}兆円より ${d>=0?'+':''}${d}% ・ ${ITEM_HINT[k]}`;}
    $('#sub-'+k).textContent=sub;
  });
  $('#L-rev').textContent=fmt(B.rev)+'兆円';
  $('#L-total').textContent=fmt(B.total)+'兆円';
  $('#L-def').textContent=(B.deficit>=0?'−':'+')+fmt(Math.abs(B.deficit))+'兆円';
  $('#L-r0').textContent=pct(ratio())+'%';
  $('#L-r1').textContent=pct(B.endRatio)+'%';
  $('#F-rate').textContent=fmt(B.rate*100,2)+'%';
  $('#F-int').textContent=fmt(B.interest)+'兆円';
  $('#react').innerHTML=GENS.map(k=>{
    const d=T[k].t-S.sat[k];
    const cls=d>1?'up':d<-1?'dn':'fl';
    const mark=d>3?'▲▲ 上がる':d>1?'▲ やや上がる':d<-3?'▼▼ 下がる':d<-1?'▼ やや下がる':'→ 横ばい';
    return `<div><span>${C.gen[k]} <small class="sub">(いま ${Math.round(S.sat[k])})</small></span><span class="${cls}">${mark}</span></div>`;
  }).join('');
}
