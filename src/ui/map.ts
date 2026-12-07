// @ts-nocheck
// 試作版 prototype/index.html から自動で分けたファイル(フェーズ0)。型付けは段階的に進める。
import { MAP } from '../data/map';
import { PREF, REGION } from '../data/prefectures';
import { C, S, focusOf, ratio, growthWith, targets, approval } from '../game/core';
import { sceneHTML } from '../ui/scene';
import { fmt, save } from '../ui/core';
import { prefTopics, monthFests } from '../game/topics';
import { TAGN, RURAL, ECOS } from '../data/traits';
import { cultureHTML } from './culture';
import { prefHeritageBonus } from '../game/sites';
import { prefIndustryBonus } from '../game/industry';
import { prefEventBonus, prefProjectBonus } from '../game/plans';
import { prefLocalBonus } from '../game/detail';
import { pinsSvg } from './sites';

export function prefMix(p){const o=p.aged/100,y=Math.max(.14,Math.min(.27,.20+(.287-o)*.5));return {old:o,young:y,work:1-o-y};}
export function prefSats(){
  const T=targets(S.alloc),pubRel=S.alloc.public/C.base.public-1,gE=growthWith(S.alloc)-1,worry=Math.max(0,ratio()-1.8)*2;
  const raw=PREF.map(p=>{const m=prefMix(p);
    const base=m.old*S.sat.old+m.young*S.sat.young+m.work*S.sat.work;
    const aFoc=1.2*(focusOf()[p.id]||0)+prefHeritageBonus(p.id)+prefIndustryBonus(p.id)+prefEventBonus(p.id)+prefProjectBonus(p.id)+prefLocalBonus(p.id),aPub=10*pubRel*(RURAL[p.tag]-.45),aG=5*gE*(ECOS[p.tag]-.6),aF=-(0.5-Math.min(.9,p.fis))*5*worry;
    return {p,base,adj:aPub+aG+aF+aFoc,aPub,aG,aF,aFoc};});
  const totPop=PREF.reduce((a,p)=>a+p.pop,0),mean=raw.reduce((a,r)=>a+(r.base+r.adj)*r.p.pop,0)/totPop;
  const out={};raw.forEach(r=>{out[r.p.id]={v:Math.max(4,Math.min(96,mean+2.5*(r.base+r.adj-mean))),aPub:r.aPub,aG:r.aG,aF:r.aF};});
  return out;
}
export function lerp(a,b,t){return a.map((x,i)=>Math.round(x+(b[i]-x)*t));}
export const rgb=a=>`rgb(${a[0]},${a[1]},${a[2]})`;
export function colorFor(mode,p,sats){
  const seq=t=>rgb(lerp([225,232,242],[42,75,124],Math.max(0,Math.min(1,t))));
  if(mode==='aged')return seq((p.aged-22)/(37.5-22));
  if(mode==='fis')return seq((Math.min(p.fis,1)-.25)/(.95-.25));
  if(mode==='pop')return seq(Math.log(p.pop/5e5)/Math.log(14e6/5e5));
  const v=sats[p.id].v;
  return v<55?rgb(lerp([176,55,47],[236,232,226],Math.max(0,(v-25)/30))):rgb(lerp([236,232,226],[42,75,124],Math.min(1,(v-55)/25)));
}
export const MODES={sat:['満足度','低い','高い'],aged:['高齢化率','低い(22%)','高い(37%)'],fis:['財政力','弱い','強い'],pop:['人口','少ない','多い']};
export function mapSvg(){
  const sats=prefSats(),mode=S.mapMode||'sat';
  const paths=PREF.map(p=>`<path class="pf ${S.selPref===p.id?'on':''}" d="${MAP.paths[p.id]}" fill="${colorFor(mode,p,sats)}" data-pref="${p.id}" tabindex="0" role="button" aria-label="${p.n}"/>`).join('');
  const f=MAP.frame;
  return `<svg viewBox="-3 -3 ${MAP.w+6} ${MAP.h+6}" role="group" aria-label="日本地図。都道府県を選ぶと詳しく見られます">${paths}<rect x="${f[0]}" y="${f[1]}" width="${f[2]}" height="${f[3]}" fill="none" stroke="var(--rule)" stroke-dasharray="3 3"/>${pinsSvg()}</svg>`;
}
export function prefPanel(sats){
  const id=S.selPref;
  if(!id){
    const low=PREF.slice().sort((a,b)=>sats[a.id].v-sats[b.id].v).slice(0,3);
    const fests=monthFests(S.month).slice(0,10);
    return `<div class="pfpanel"><h4>${S.month}月の全国トピック</h4>${fests.length?`<p class="sub">今月の主な行事(県名をタップすると、その県の様子が見られます)</p><ul class="fest">${fests.map(f=>`<li><button data-pref="${f.id}">${f.n}</button> ${f.e}</li>`).join('')}</ul>`:'<p class="sub">今月は、全国で目立つ行事はありません。</p>'}
      <p class="sub" style="margin-top:10px">地図の県をタップすると、人口や産業、満足度の理由が見られます。</p>
      <p class="sub" style="margin-top:6px">いま満足度が低い県:</p><div class="pfhint">${low.map(p=>`<button data-pref="${p.id}">${p.n}</button>`).join('')}</div></div>`;
  }
  const p=PREF[id-1],r=sats[id],v=Math.round(r.v),m=prefMix(p),why=[];
  const oldAvg=S.sat.old-(S.sat.young+S.sat.work)/2;
  if(p.aged>=31.5)why.push(`高齢化率が${p.aged}%と高く、高齢者の満足度の影響を強く受けます。いまは高齢者の満足度が他の世代より${oldAvg>=0?'高め':'低め'}です。`);
  else if(p.aged<=26)why.push(`高齢化率が${p.aged}%と低く、現役・若者世代の満足度の影響が大きい県です。`);
  const pubRel=S.alloc.public/C.base.public-1;
  if(RURAL[p.tag]>=.6&&Math.abs(pubRel)>.03)why.push(`道路や橋などの公共投資が暮らしに直結する地域です。いまの配分は基準より${pubRel>0?'多く、プラスに働いています':'少なく、マイナスに働いています'}。`);
  const gE=growthWith(S.alloc)-1;
  if(ECOS[p.tag]>=.7&&Math.abs(gE)>.1)why.push(`${p.ind.split('・')[0]}など${TAGN[p.tag]}の産業が中心で、景気の波を受けやすい県です。いまの経済は${gE>0?'上向き':'下向き'}です。`);
  if(p.fis<.4&&ratio()>1.8)why.push(`財政力指数が${p.fis.toFixed(2)}と弱く、国の財政不安の影響を受けやすい県です。`);
  if(p.fis>=.8)why.push(`財政力指数が${p.fis.toFixed(2)}と高く、自前の税収で行政をまかなえる県です。`);
  const fl=focusOf()[id]||0;
  if(fl)why.push(`重点支援(レベル${fl})の対象です。年${fmt(fl*0.25,2)}兆円を使い、満足度が上がっています。`);
  if(!why.length)why.push('いまは全国平均に近い動きです。');
  return `<div class="pfpanel"><h4>${p.n}</h4><p class="sub">${REGION[p.r]}地方 ・ ${TAGN[p.tag]}</p>
    <p><span class="sat tabular">${v}</span> <span class="sub">満足度(全国の平均は${Math.round(approval())}%)</span></p>
    <div class="topics"><h5>${S.month}月のトピック</h5>${prefTopics(p,S.month).map(x=>`<div class="tp"><span class="tk">${x.k}</span><span>${x.t}</span></div>`).join('')}</div>
    ${cultureHTML(p.id)}
    <dl><dt>人口</dt><dd class="tabular">${fmt(p.pop/1e4,0)}万人</dd><dt>高齢化率</dt><dd class="tabular">${p.aged}%</dd><dt>財政力指数</dt><dd class="tabular">${p.fis.toFixed(2)}</dd><dt>主な産業</dt><dd>${p.ind}</dd></dl>
    <ul>${why.map(w=>`<li>${w}</li>`).join('')}</ul>
    <p class="note" style="margin-top:8px">人口・高齢化率は2020年国勢調査、財政力指数は2019年度の値です。満足度は、各県の年齢構成と産業の特徴から計算した目安で、県ごとの違いを見やすくしてあります。</p></div>`;
}
export function mapCardHTML(m){
  if(typeof MAP==="undefined")return `<p class="sub">地図データを読み込めませんでした。</p>`;
  const view=S.view||'map';
  const tabs=`<div class="mtabs" role="group" aria-label="表示の切り替え"><button data-view="map" aria-pressed="${view==='map'}">日本地図</button><button data-view="scene" aria-pressed="${view==='scene'}">町の風景</button></div>`;
  if(view==='scene')return tabs+sceneHTML(m);
  const mode=S.mapMode||'sat',sats=prefSats(),md=MODES[mode];
  const chips=`<div class="mchips" role="group" aria-label="地図の色">${Object.keys(MODES).map(k=>`<button data-mode="${k}" aria-pressed="${k===mode}">${MODES[k][0]}</button>`).join('')}</div>`;
  const grad=mode==='sat'?'linear-gradient(90deg,rgb(176,55,47),rgb(236,232,226),rgb(42,75,124))':'linear-gradient(90deg,rgb(225,232,242),rgb(42,75,124))';
  return tabs+chips+`<div class="mapbox">${mapSvg()}<div class="legend"><span>${md[1]}</span><i style="background:${grad}"></i><span>${md[2]}</span></div></div>
    <select class="pfsel" id="pfsel" aria-label="都道府県を選ぶ"><option value="">都道府県を選ぶ…</option>${REGION.map((rn,ri)=>`<optgroup label="${rn}">${PREF.filter(p=>p.r===ri).map(p=>`<option value="${p.id}" ${S.selPref===p.id?'selected':''}>${p.n}</option>`).join('')}</optgroup>`).join('')}</select>
    ${prefPanel(sats)}`;
}
export function refreshMap(){const el=document.getElementById('mapcard');if(el){el.innerHTML=mapCardHTML(S.month);save();}}
