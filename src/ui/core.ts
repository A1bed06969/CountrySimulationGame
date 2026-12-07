// @ts-nocheck
// 試作版 prototype/index.html から自動で分けたファイル(フェーズ0)。型付けは段階的に進める。
import { S } from '../game/core';
import { TERMS } from '../data/terms';
import { LANDMARKS, foundCount } from '../game/sites';
import { jobCount } from './industry';
import { SAVE_KEY, SAVE_VERSION, migrate } from '../game/save';

/* ---------- 表示 ---------- */
export let app=null;
export let sheet=null;
export function initDom(a,s){app=a;sheet=s;}
export const $=s=>document.querySelector(s);
export const fmt=(x,d=1)=>Number(x).toLocaleString('ja-JP',{minimumFractionDigits:d,maximumFractionDigits:d});
export const pct=x=>Math.round(x*100);

export function ti(k){
  S.seen[k]=1;
  return S.hints?`<button class="i" data-term="${k}" aria-label="用語の解説: ${TERMS[k].name}">?</button>`:'';
}
export function save(){try{S.saveVersion=SAVE_VERSION;localStorage.setItem(SAVE_KEY,JSON.stringify(S));}catch(e){}}
export function loadSave(){try{return migrate(JSON.parse(localStorage.getItem(SAVE_KEY)||'null'));}catch(e){return null;}}

export function topBar(){
  return `<div class="bar-top"><span class="brand">国づくり</span><div class="tools">
    <button class="tbtn" data-nav="gloss">用語 ${Object.keys(S.seen).length}/${Object.keys(TERMS).length}</button>
    <button class="tbtn" data-nav="book">図鑑 ${foundCount()}/${LANDMARKS.length}</button>
    <button class="tbtn" data-nav="plans">計画</button>
    <button class="tbtn" data-nav="news">ニュース</button>
    <button class="tbtn" data-nav="experts">専門家</button>
    <button class="tbtn" data-nav="jobs">職業 ${jobCount()}</button>
    <button class="tbtn" data-nav="hist">年表</button>
    <button class="tbtn" data-nav="hint" aria-pressed="${S.hints}">解説 ${S.hints?'オン':'オフ'}</button></div></div>`;
}
export function openSheet(title,html){
  $('#sheet .sheet-body').innerHTML=`<h3>${title}</h3>${html}`;
  sheet.hidden=false;
  $('#sheet .close').focus();
}
export function closeSheet(){sheet.hidden=true;}
export function showTerm(k){
  S.seen[k]=1;
  openSheet(TERMS[k].name,`<p>${TERMS[k].body}</p><p class="sub" style="margin-top:12px">※ゲーム内は簡略化したモデルで、現実の仕組みとは違う部分があります。</p>`);
  const b=$('.tools [data-nav="gloss"]');if(b)b.textContent=`用語 ${Object.keys(S.seen).length}/${Object.keys(TERMS).length}`;
}
export function showGloss(){
  const keys=Object.keys(TERMS);
  openSheet('用語図鑑',`<p class="sub">画面に出てきた用語がたまっていきます。(${Object.keys(S.seen).length}/${keys.length})</p><dl>`+
    keys.map(k=>S.seen[k]?`<dt>${TERMS[k].name}</dt><dd>${TERMS[k].body}</dd>`:`<dt class="sub">？？？</dt><dd class="unseen">まだ出会っていない用語です。</dd>`).join('')+'</dl>');
}
export function showHist(){
  openSheet('年表',S.history.length?`<ul class="log">${S.history.slice().reverse().map(h=>`<li>${h}</li>`).join('')}</ul>`:'<p class="sub">まだ書かれた出来事はありません。1年が終わると、ここに記録が増えていきます。</p>');
}
