// @ts-nocheck
// 試作版 prototype/index.html から自動で分けたファイル(フェーズ0)。型付けは段階的に進める。
import { C, GENS, S, ratio, targets } from '../../game/core';
import { ACTIONS, MAIN_ACTIONS, EMERG_ACTIONS, hintAction } from '../../game/actions';
import { voice } from '../../game/voice';
import { yearReport, YEAR_TIPS } from '../../game/turn';
import { app, $, fmt, pct, topBar } from '../../ui/core';
import { actRow } from '../../ui/screens/month';

export function renderActions(){
  const hint=hintAction();
  let h=MAIN_ACTIONS.filter(k=>!ACTIONS[k].show||ACTIONS[k].show()).map(k=>actRow(k,hint)).join('');
  h+='<h4 class="emh">緊急措置</h4>';
  h+=ratio()>=2.0?EMERG_ACTIONS.map(k=>actRow(k,hint)).join(''):'<p class="locked">借金がGDPの2倍(200%)に達すると、増税や資産売却などの緊急措置が使えるようになります。</p>';
  $('#actions').innerHTML=h;
}
export function dRow(label,a,b,f,suf,goodUp){
  const d=b-a,s=d>=0?'+':'−';
  return `<div>${label}</div><div class="tabular">${f(a)} → ${f(b)}${suf} <span class="${Math.abs(d)<0.05?'fl':(d>0)===goodUp?'up':'dn'}">(${s}${f(Math.abs(d))})</span></div>`;
}
export function renderResult(){
  S.screen='result';
  const R=S.last,b=R.before,a=R.after,T=targets(S.alloc);
  const f1=x=>fmt(x,1),f0=x=>fmt(x,0);
  app.innerHTML=`${topBar()}
  <section style="margin-top:18px"><p class="eyebrow">${R.year}年目 ・ ${R.month}月の結果</p><h2 style="font-size:26px;margin:4px 0 10px">今月の動き</h2>
    <ul class="log">${R.logs.map(x=>`<li>${x}</li>`).join('')}</ul></section>
  <section><h3>数字の変化</h3><div class="delta">
    ${dRow('支持率',b.ap,a.ap,f1,'%',true)}
    ${dRow('若者の満足度',b.sat.young,a.sat.young,f1,'',true)}
    ${dRow('現役の満足度',b.sat.work,a.sat.work,f1,'',true)}
    ${dRow('高齢者の満足度',b.sat.old,a.sat.old,f1,'',true)}
    ${dRow('国債残高(兆円)',b.debt,a.debt,f0,'',false)}
    ${dRow('借金/GDP(%)',b.ratio*100,a.ratio*100,f0,'',false)}
  </div>
  ${S.hints?`<details><summary>なぜ? 満足度が動く理由</summary><ul class="log">${R.why.map(w=>`<li><b>${w.gen}</b>は${w.dir}。${w.text}。</li>`).join('')}</ul></details>`:''}</section>
  <section><h3>国民の声</h3><div class="voices">${GENS.slice().reverse().map(k=>`<div class="voice"><b>${C.gen[k]}</b>「${voice(k,T)}」</div>`).join('')}</div></section>
  <div class="btnrow"><button class="primary" id="next">${R.month===3?'1年の通信簿を見る':'来月へ'}</button></div>`;
}
export function renderYearEnd(){
  S.screen='yearend';
  const r=S.yearRep||yearReport(),tip=YEAR_TIPS[(r.year-1)%YEAR_TIPS.length];
  const worst=GENS.slice().sort((x,y)=>r.sat1[x]-r.sat1[y])[0];
  const dr=(r.ratio1-r.ratio0)*100;
  const verdict=dr>3?'借金が経済の伸びより速く増えました。このままだと、利払いが重くなっていきます。':dr<-1?'借金の比率が下がりました。成長と節度のバランスが取れています。':'借金の比率は、ほぼ横ばいでした。';
  if(!S.history.some(h=>h.startsWith(`${r.year}年目の通信簿`)))S.history.push(`${r.year}年目の通信簿: 支持率${Math.round(r.ap1)}%、借金/GDP ${pct(r.ratio1)}%、成長率${fmt(r.gdpGrowth)}%`);
  app.innerHTML=`${topBar()}
  <section style="margin-top:18px"><p class="eyebrow">${r.year}年目 ・ 3月(年度末)</p><h2 style="font-size:28px;margin:4px 0 10px">1年の通信簿</h2>
    <div class="report">
      <div>税収</div><div class="tabular">${fmt(r.rev)}兆円</div>
      <div>歳出</div><div class="tabular">${fmt(r.spend)}兆円</div>
      <div>うち利払い</div><div class="tabular">${fmt(r.interest)}兆円</div>
      <div>赤字(国債の増加)</div><div class="tabular">${fmt(r.deficit)}兆円</div>
      <div>借金/GDP</div><div class="tabular">${pct(r.ratio0)}% → ${pct(r.ratio1)}%</div>
      <div>経済の伸び</div><div class="tabular">${fmt(r.gdpGrowth)}%</div>
      <div>支持率</div><div class="tabular">${Math.round(r.ap0)}% → ${Math.round(r.ap1)}%</div>
    </div></section>
  <section><h3>講評</h3><p>${verdict}</p><p style="margin-top:8px">いちばん不満が大きいのは<b>${C.gen[worst]}</b>(満足度${Math.round(r.sat1[worst])})です。</p>
    ${S.hints?`<div class="tip"><b>今年の学び</b><br>${tip}</div>`:''}</section>
  <div class="btnrow"><button class="primary" id="newyear">新年度の予算を決める</button></div>`;
}

/* ---------- 操作 ---------- */
