// @ts-nocheck
// 試作版 prototype/index.html から自動で分けたファイル(フェーズ0)。型付けは段階的に進める。
import { PREF } from '../../data/prefectures';
import { C, GENS, S, socialNeed, limits, focusOf, ratio, rateOf, ratioStatus, growthWith, targets, approval, eff } from '../../game/core';
import { ACTIONS } from '../../game/actions';
import { FLAVOR, seasonOf } from '../../game/season';
import { ico } from '../../ui/scene';
import { voice } from '../../game/voice';
import { budgetCalc } from '../../game/turn';
import { app, fmt, pct, ti, save, topBar } from '../../ui/core';
import { mapCardHTML } from '../../ui/map';
import { renderActions } from '../../ui/screens/result';
import { industrySettingsHTML } from '../industry';
import { briefingHTML } from '../experts';
import { modeToggleHTML, localSettingsHTML } from '../detail';
import { stagesSettingsHTML } from '../stages';
import { maxLevel } from '../../game/detail';
import { newsSectionHTML } from '../trends';
import { plansSummaryHTML } from '../plans';

export function faceOf(k){
  if(!S.face)S.face={};
  if(!S.face[k])S.face[k]=Math.random()<.5?'m':'f';
  return S.face[k];
}
export function faceHTML(k,v){
  const l=v>=62?'good':v<=40?'bad':'mid',w={good:'満足そう',mid:'ふつうの表情',bad:'不満そう'}[l];
  return `<img class="face" src="face/${faceOf(k)}-${k}-${l}.webp" alt="${C.gen[k]}の代表。${w}" width="52" height="52">`;
}
export function genRows(){
  const T=targets(S.alloc);
  return GENS.slice().reverse().map(k=>{
    const v=S.sat[k],pv=S.prevSat?S.prevSat[k]:v,d=v-pv;
    const ar=d>0.4?'▲':d<-0.4?'▼':'';
    return `<div class="gen">${faceHTML(k,v)}<span class="gn">${C.gen[k]}<small>影響力 ${pct(C.weights[k])}%</small></span>
      <div class="bar ${v<40?'low':''}"><i style="width:${v}%"></i></div><span class="gv tabular">${Math.round(v)}<span class="arrow">${ar}</span></span></div>`;
  }).join('');
}
export function financeStats(){
  const rt=ratio(),st=ratioStatus(rt),B=budgetCalc(),g=growthWith(S.alloc);
  return `<dl class="stats">
    <div><dt>${ico("economy")}GDP${ti('gdp')}</dt><dd class="tabular">${fmt(S.gdp,0)}<small>兆円</small></dd></div>
    <div><dt>経済成長率</dt><dd class="tabular">${fmt(g)}<small>%/年</small></dd></div>
    <div><dt>${ico("tax")}税収(年)${ti('tax')}</dt><dd class="tabular">${fmt(B.rev)}<small>兆円</small></dd></div>
    <div><dt>歳出(年)${ti('spend')}</dt><dd class="tabular">${fmt(B.total)}<small>兆円</small></dd></div>
    <div><dt>${ico("debt")}国債残高${ti('debt')}</dt><dd class="tabular">${fmt(S.debt,0)}<small>兆円</small></dd></div>
    <div><dt>借金/GDP${ti('ratio')}</dt><dd class="tabular">${pct(rt)}<small>%</small><span class="pill l${st.l}">${st.label}</span></dd></div>
    <div><dt>金利${ti('rate')}</dt><dd class="tabular">${fmt(rateOf(rt)*100,2)}<small>%</small></dd></div>
    <div><dt>成長力${ti('potg')}</dt><dd class="tabular">${fmt(S.potG,2)}<small>%</small></dd></div></dl>`;
}
export function approvalBlock(){
  const ap=approval();
  return `<div class="appr"><span class="big tabular">${Math.round(ap)}</span><span class="unit">% ${ico("vote")}支持率${ti('approval')}</span></div>
    <div class="meter"><i style="width:${ap}%"></i><b style="left:${C.threshold}%"></b></div>
    <p class="meter-note">赤い線(${C.threshold}%)を下回る状態が3か月続くと政権交代${S.lowStreak>0?`(いま${S.lowStreak}か月目)`:''}${ti('govchange')}</p>`;
}
export function conditionsHTML(){
  const c=[];
  if(S.stim.left>0)c.push(`補正予算の効果(あと${S.stim.left}か月)`);
  if(S.shock.left>0)c.push(`${S.shock.label}(あと${S.shock.left}か月)`);
  if(ratio()>=2.0)c.push('財政の警戒水準');
  return c.length?`<div class="conds">${c.map(x=>`<span class="cond">${x}</span>`).join('')}</div>`:'';
}

export function settingsHTML(){
  const B=budgetCalc(),need=socialNeed(),f=focusOf();
  const row=(k)=>{const [lo,hi]=limits(k);
    const sub=k==='social'?`必要額 ${fmt(need)}兆円の ${pct(S.alloc.social/need)}%`:`基準 ${fmt(C.base[k])}兆円より ${pct(S.alloc[k]/C.base[k]-1)>=0?'+':''}${pct(S.alloc[k]/C.base[k]-1)}%`;
    return `<div class="brow"><div class="bl"><span class="bn">${ico(k)}${C.names[k]}</span><span class="bsub">${sub}</span></div>
    <div class="stp"><button data-mstep="${k}" data-d="-1" ${S.alloc[k]<=lo+.01?'disabled':''} aria-label="${C.names[k]}を減らす">−</button><output class="tabular">${fmt(S.alloc[k])}兆円</output><button data-mstep="${k}" data-d="1" ${S.alloc[k]>=hi-.01?'disabled':''} aria-label="${C.names[k]}を増やす">＋</button></div></div>`;};
  const d=Math.round((S.taxRate-C.taxRate0)*1000)/10;
  const sel=S.focusSel||0,lv=f[sel]||0;
  const chips=Object.keys(f).map(id=>`<button data-fpick="${id}">${PREF[id-1].n} Lv${f[id]}</button>`).join('');
  return `<details class="settings" open><summary><h3 style="display:inline">今月の設定</h3></summary>
  <p class="sub">触らなくても先に進めます。変えた設定は、来月以降も続きます。</p>
  ${modeToggleHTML()}
  <h4>予算の調整(年度の途中でも変えられます)</h4>${['social','public','edu','child'].map(row).join('')}
  <h4>税負担</h4><div class="brow"><div class="bl"><span class="bn">${ico('tax')}税収 ÷ GDP${ti('tax')}</span><span class="bsub">基準より ${d>=0?'+':''}${fmt(d,1)}% ・ 0.5%で年約${fmt(S.gdp*0.005)}兆円</span></div>
    <div class="stp"><button data-mtax="1" data-d="-0.5" aria-label="税負担を減らす">−</button><output class="tabular">${fmt(S.taxRate*100,1)}%</output><button data-mtax="1" data-d="0.5" aria-label="税負担を増やす">＋</button></div></div>
  <p class="sub">上げると収入が増えますが、満足度と成長が下がります。下げると逆に動きます。</p>
  <h4>県への重点支援</h4>
  <select class="pfsel" id="fsel" aria-label="支援する都道府県を選ぶ"><option value="">都道府県を選ぶ…</option>${PREF.map(p=>`<option value="${p.id}" ${sel===p.id?'selected':''}>${p.n}${f[p.id]?` (支援Lv${f[p.id]})`:''}</option>`).join('')}</select>
  ${sel?`<div class="brow"><div class="bl"><span class="bn">${PREF[sel-1].n}</span><span class="bsub">1段階ごとに年0.25兆円。最大${maxLevel()}段階</span></div>
    <div class="stp"><button data-mfocus="1" data-d="-1" ${lv<=0?'disabled':''} aria-label="支援を減らす">−</button><output class="tabular">Lv${lv}</output><button data-mfocus="1" data-d="1" ${lv>=maxLevel()?'disabled':''} aria-label="支援を増やす">＋</button></div></div>`:''}
  ${chips?`<div class="pfhint">${chips}</div>`:''}
  ${industrySettingsHTML()}
  ${localSettingsHTML()}
  ${stagesSettingsHTML()}
  <p class="setsum">いまの設定だと、年間で<b>${B.deficit>=0?'赤字':'黒字'} ${fmt(Math.abs(B.deficit))}兆円</b>、1年後の借金/GDPは<b>${pct(B.endRatio)}%</b>の見込みです。</p></details>`;
}
export function refreshMonth(){const keep=window.scrollY;renderMonth();window.scrollTo(0,keep);save();}

/* ---------- スマホ用のタブ(幅700px以下で1項目ずつ表示) ---------- */
export const MONTH_TABS=[['map','地図'],['people','国民'],['money','財政'],['set','設定'],['act','一手'],['more','その他']];
let monthTab='map',tabKey='';
export function setMonthTab(t){if(MONTH_TABS.some(([k])=>k===t))monthTab=t;}
function tabBarHTML(){
  return `<nav class="tabbar" aria-label="画面の切り替え">${MONTH_TABS.map(([k,n])=>`<button data-tab="${k}" class="${k==='act'?'go':''}" ${monthTab===k?'aria-current="page"':''}>${n}</button>`).join('')}</nav>`;
}
const nextTab=(k,label)=>`<div class="tabnext"><button class="primary" data-tab="${k}">${label} →</button></div>`;
function moreToolsHTML(){
  return `<div class="tabtools">${['gloss:用語','book:図鑑','jobs:職業','plans:計画','news:ニュース','experts:専門家','hist:年表'].map(x=>{const [k,n]=x.split(':');return `<button class="tbtn" data-nav="${k}">${n}</button>`;}).join('')}</div>`;
}
export function renderMonth(){
  S.screen='month';
  const key=`${S.year}-${S.month}`;if(key!==tabKey){tabKey=key;monthTab='map';}
  const m=S.month,[season,cls]=seasonOf(m),T=targets(S.alloc);
  const banners=S.notices.map(n=>`<div class="banner bad">${n}</div>`).join('');
  app.innerHTML=`<div class="mview t-${monthTab}">${topBar()}
  <div class="datehead"><div><span class="yr">${S.year}年目</span><span class="mo tabular">${m}月</span></div><span class="season ${cls}">${season}</span></div>
  ${banners}
  <div data-tab="map"><div id="mapcard">${mapCardHTML(m)}</div>
  <p class="flavor">${FLAVOR[m]}</p>${conditionsHTML()}${nextTab('people','国民の様子を見る')}</div>
  <section data-tab="people"><h3>国民の様子</h3>${approvalBlock()}<div style="margin-top:12px">${genRows()}<p class="sub">満足度${ti('satisfaction')} と 影響力${ti('influence')}</p></div>
    <div class="voices">${GENS.slice().reverse().map(k=>`<div class="voice"><b>${C.gen[k]}の声</b>「${voice(k,T)}」</div>`).join('')}</div>${nextTab('money','国の財政を見る')}</section>
  <section data-tab="money"><h3>国の財政</h3>${financeStats()}${nextTab('set','今月の設定へ')}</section>
  <div data-tab="more">
  <section class="mob-only"><h3>図鑑と資料</h3>${moreToolsHTML()}</section>
  ${plansSummaryHTML()}
  ${newsSectionHTML()}
  ${briefingHTML()}
  </div>
  <section data-tab="set">${settingsHTML()}${nextTab('act','今月の一手を選ぶ')}</section>
  <section data-tab="act"><h3>今月の一手</h3><p class="sub" style="margin-bottom:6px">設定のあとに、1か月に1つだけ「一手」を打てます。選ぶと詳しい内容が出ます。</p><div id="actions"></div></section>
  <p class="note" data-tab="more">※ゲーム内は簡略化したモデルです。数字は規模感の目安で、現実とは異なる部分があります。</p>
  ${tabBarHTML()}</div>`;
  renderActions();
}
export function actRow(k,hint){
  const a=ACTIONS[k],ok=a.can(),sel=S.sel===k,e=eff(k);
  return `<div class="act ${a.cat} ${sel?'sel':''} ${ok?'':'off'}"><button class="act-main" data-act="${k}" ${ok?'':'disabled'} aria-expanded="${sel}">
    <span class="an">${a.name}${hint===k&&S.hints&&ok?'<span class="tag">ヒント</span>':''}</span><span class="ad">${a.short}</span><span class="am">${a.meta}</span></button>
    ${sel?`<div class="adet"><p>${a.detail(e)}</p>${e<0.95?`<p class="fat">最近よく使っているため、効果は${Math.round(e*100)}%に減っています。</p>`:''}<button class="primary" data-do="${k}">この一手を打つ</button></div>`:''}
    ${ok?'':`<p class="why">${a.whyNot()}</p>`}</div>`;
}

/* ---------- 日本地図(都道府県) ---------- */
