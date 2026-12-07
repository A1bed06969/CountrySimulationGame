// @ts-nocheck
// 試作版 prototype/index.html から自動で分けたファイル(フェーズ0)。型付けは段階的に進める。
import { clamp, S, newState, limits, changeTax, changeAlloc, changeFocus, setS } from '../game/core';
import { takeAction, nextStep, newYear } from '../game/turn';
import { app, sheet, $, fmt, save, loadSave, closeSheet, showTerm, showGloss, showHist, openSheet } from '../ui/core';
import { renderStart } from '../ui/screens/start';
import { renderBudget, updateBudget } from '../ui/screens/budget';
import { refreshMonth, renderMonth, setMonthTab } from '../ui/screens/month';
import { refreshMap } from '../ui/map';
import { renderActions, renderResult, renderYearEnd } from '../ui/screens/result';
import { LANDMARKS, setProtected } from '../game/sites';
import { siteDetailHTML, bookHTML } from './sites';
import { changeIndFocus } from '../game/industry';
import { jobBookHTML } from './industry';
import { hire, dismiss } from '../game/experts';
import { expertsHTML } from './experts';
import { newsSheetHTML } from './trends';
import { env, space, health, setEnvLevel, setSpaceLevel, setHealthLevel, setBojAsk, changeDefense } from '../game/stages';
import { setDetail, changeLocalTotal, setLocalPolicy } from '../game/detail';
import { plansSheetHTML, setPlanTab, draft } from './plans';
import { planEvent, cancelEvent, startProject, cancelProject } from '../game/plans';

export function route(){
  if(!S){renderStart();return;}
  ({budget:renderBudget,month:renderMonth,result:renderResult,yearend:renderYearEnd}[S.screen]||renderMonth)();
  window.scrollTo(0,0);
}
export function bindEvents(){
app.addEventListener('change',ev=>{if(ev.target.id==='isel'){S.indSel=ev.target.value||'';refreshMonth();return;}
  if(ev.target.id==='fsel'){S.focusSel=Number(ev.target.value)||0;refreshMonth();return;}
  if(ev.target.id==='pfsel'){S.selPref=Number(ev.target.value)||null;refreshMap();}});
app.addEventListener('keydown',ev=>{if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches&&ev.target.matches('g[data-site]')){ev.preventDefault();ev.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));return;}
  if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches&&ev.target.matches('path[data-pref]')){ev.preventDefault();S.selPref=Number(ev.target.dataset.pref);refreshMap();}});
app.addEventListener('click',ev=>{
  const st=ev.target.closest('[data-site]');
  if(st){const l=LANDMARKS.find(x=>x.id===st.dataset.site);openSheet(l?l.name:'文化財',siteDetailHTML(st.dataset.site));return;}
  const pf=ev.target.closest('[data-pref]');
  if(pf){const id=Number(pf.dataset.pref);S.selPref=S.selPref===id&&pf.tagName==='path'?null:id;refreshMap();return;}
  const t=ev.target.closest('button,[data-term]');if(!t)return;
  const d=t.dataset;
  if(t.id==='go'){newState({easy:$('#lv-easy').checked,hints:$('#hn-on').checked});route();return;}
  if(t.id==='cont'){setS(loadSave());route();return;}
  if(d.mstep){changeAlloc(d.mstep,Number(d.d));refreshMonth();return;}
  if(d.mtax){changeTax(Number(d.d));refreshMonth();return;}
  if(d.mfocus){changeFocus(S.focusSel,Number(d.d));refreshMonth();return;}
  if(d.ifocus){changeIndFocus(d.ifocus,Number(d.d));refreshMonth();return;}
  if(d.ipick){S.indSel=d.ipick;refreshMonth();return;}
  if(d.mode){const notes=setDetail(d.mode==='detail');if(notes.length)S.notices.push(`かんたんモードに戻しました。${notes.includes('focus')||notes.includes('indFocus')?'3段階を超えていた支援は3段階にしました。':''}${notes.includes('local')?'地方交付税は標準(18兆円・財政の弱い県に厚く)に戻しました。':''}`);refreshMonth();save();return;}
  if(d.stg){const v=Number(d.d);if(d.stg==='env')setEnvLevel(env().level+v);if(d.stg==='space')setSpaceLevel(space().level+v);if(d.stg==='health')setHealthLevel(health().level+v);refreshMonth();return;}
  if(d.bojask){setBojAsk(d.bojask);refreshMonth();return;}
  if(d.def){changeDefense(Number(d.def));refreshMonth();return;}
  if(d.ltot){changeLocalTotal(Number(d.ltot));refreshMonth();return;}
  if(d.lpol){setLocalPolicy(d.lpol);refreshMonth();return;}
  if(d.fpick){S.focusSel=Number(d.fpick);refreshMonth();return;}
  if(d.tab){setMonthTab(d.tab);renderMonth();window.scrollTo(0,0);return;}
  if(d.view){S.view=d.view;refreshMap();return;}
  if(d.mode){S.mapMode=d.mode;refreshMap();return;}
  if(d.term){showTerm(d.term);return;}
  if(d.nav==='gloss'){showGloss();return;}
  if(d.nav==='hist'){showHist();return;}
  if(d.nav==='plans'){openSheet('イベントと国家プロジェクト',plansSheetHTML());return;}
  if(d.nav==='news'){openSheet('ニュースとトレンド',newsSheetHTML());return;}
  if(d.nav==='experts'){openSheet('専門家と発見',expertsHTML());return;}
  if(d.nav==='jobs'){openSheet('産業と職業の図鑑',jobBookHTML());return;}
  if(d.nav==='book'){openSheet('文化財図鑑',bookHTML());return;}
  if(d.nav==='hint'){S.hints=!S.hints;const keep=window.scrollY;route();window.scrollTo(0,keep);save();return;}
  if(d.step){
    const k=d.step,[lo,hi]=limits(k);
    S.alloc[k]=Math.round(clamp(S.alloc[k]+Number(d.d)*0.5,lo,hi)*2)/2;
    updateBudget();return;
  }
  if(t.id==='resetBudget'){S.alloc={...S.budgetStart};updateBudget();return;}
  if(t.id==='confirmBudget'){
    S.history.push(`${S.year}年目の予算: 社会保障${fmt(S.alloc.social)}、公共投資${fmt(S.alloc.public)}、教育${fmt(S.alloc.edu)}、子育て${fmt(S.alloc.child)}(兆円)`);
    S.screen='month';save();route();return;
  }
  if(d.act){S.sel=S.sel===d.act?null:d.act;renderActions();return;}
  if(d.do){takeAction(d.do);save();route();return;}
  if(t.id==='next'){nextStep();save();route();return;}
  if(t.id==='newyear'){newYear();save();route();return;}
});
const replan=(msg)=>{const keep=sheet.querySelector('.panel')?.scrollTop||0;openSheet('イベントと国家プロジェクト',plansSheetHTML()+(msg?`<p class="banner bad">${msg}</p>`:''));const pn=sheet.querySelector('.panel');if(pn)pn.scrollTop=keep;if(S.screen==='month'){const k=window.scrollY;route();window.scrollTo(0,k);}};
sheet.addEventListener('change',ev=>{
  const t=ev.target;if(!t.id||!t.id.startsWith('pl-'))return;
  if(t.id==='pl-type')draft.type=t.value;if(t.id==='pl-pref')draft.prefId=Number(t.value);if(t.id==='pl-scale')draft.scale=t.value;if(t.id==='pl-lead')draft.lead=Number(t.value);
  if(t.id!=='pl-name')replan();
});
sheet.addEventListener('input',ev=>{if(ev.target.id==='pl-name')draft.name=ev.target.value;});
sheet.addEventListener('click',ev=>{
  if(ev.target.dataset&&ev.target.dataset.close){closeSheet();return;}
  const pl=ev.target.closest('[data-pl-tab],[data-pl-create],[data-pl-cancel],[data-pj-start],[data-pj-cancel]');
  if(pl){const ds=pl.dataset;let msg='';
    if(ds.plTab)setPlanTab(ds.plTab);
    if(pl.hasAttribute('data-pl-create')){const r=planEvent({...draft});if(typeof r==='string')msg=r;else draft.name='';}
    if(ds.plCancel)cancelEvent(ds.plCancel);
    if(ds.pjStart){const sel=sheet.querySelector('#pj-pref-'+ds.pjStart);msg=startProject(ds.pjStart,sel?Number(sel.value):undefined)||'';}
    if(ds.pjCancel)cancelProject(ds.pjCancel);
    save();replan(msg);return;}
  const hb=ev.target.closest('[data-hire],[data-dismiss]');
  if(hb){if(hb.dataset.hire)hire(hb.dataset.hire);else dismiss(hb.dataset.dismiss);save();const keep=sheet.querySelector('.panel')?.scrollTop||0;openSheet('専門家と発見',expertsHTML());const pn=sheet.querySelector('.panel');if(pn)pn.scrollTop=keep;
    if(S.screen==='month'){const k=window.scrollY;route();window.scrollTo(0,k);}return;}
  const pr=ev.target.closest('[data-protect]');
  if(pr){const id=pr.dataset.protect;setProtected(id,pr.dataset.on==='1');save();
    const l=LANDMARKS.find(x=>x.id===id);openSheet(l.name,siteDetailHTML(id));
    if(S.screen==='month'){const keep=window.scrollY;route();window.scrollTo(0,keep);}return;}
  const st=ev.target.closest('[data-site]');
  if(st){const l=LANDMARKS.find(x=>x.id===st.dataset.site);openSheet(l.name,siteDetailHTML(st.dataset.site));}
});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!sheet.hidden)closeSheet();});
}

export function start(data){
  if(data&&data.S&&data.S.started)setS(data.S);
  route();
}
