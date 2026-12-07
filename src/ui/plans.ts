// イベント制作と国家プロジェクトの画面部品(フェーズ6)。
import { S } from '../game/core';
import { SCALES, EVENT_TYPES, PROJECTS, MAX_PREP, MAX_LEAD, gameEvents, preparing, typeOf, scaleOf, projectDef, projectState, building, progressOf, eventCost, projectCost, eventPreview, whenLabel, defaultEventName, prefName, isProjectUnlocked, canStartProject, completed } from '../game/plans';
import { INDUSTRIES } from '../game/industry';
import { PREF } from '../data/prefectures';

const esc = (s: string) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const GEN: Record<string, string> = { young: '若者', work: '現役', old: '高齢者' };
const f2 = (x: number) => (Math.round(x * 100) / 100).toString();
export let planTab: 'event' | 'project' = 'event';
export const setPlanTab = (t: 'event' | 'project') => { planTab = t; };
/** 作りかけのイベントの入力(シートを描き直しても残す) */
export const draft = { type: 'sports', prefId: 13, scale: 'm', lead: 6, name: '' };

const prefOptions = (sel?: number) => PREF.map((p: any) => `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${esc(p.n)}</option>`).join('');
const bar = (x: number) => `<div class="pbar"><i style="width:${Math.round(x * 100)}%"></i></div>`;

function eventForm(): string {
  const sc = scaleOf(draft.scale); if (draft.lead < sc.prepMin) draft.lead = sc.prepMin;
  const pv = eventPreview(draft.type, draft.scale), t = typeOf(draft.type);
  const full = preparing().length >= MAX_PREP;
  const leads = Array.from({ length: MAX_LEAD - sc.prepMin + 1 }, (_, i) => sc.prepMin + i);
  return `<div class="plform">
    <label>型<select id="pl-type">${EVENT_TYPES.map((x) => `<option value="${x.id}" ${x.id === draft.type ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
    <p class="sub">${esc(t.summary)}</p>
    <label>開催県<select id="pl-pref">${prefOptions(draft.prefId)}</select></label>
    <label>規模<select id="pl-scale">${SCALES.map((x) => `<option value="${x.id}" ${x.id === draft.scale ? 'selected' : ''}>${esc(x.name)}(${x.cost}兆円・準備${x.prepMin}か月〜)</option>`).join('')}</select></label>
    <label>開催の時期<select id="pl-lead">${leads.map((n) => `<option value="${n}" ${n === draft.lead ? 'selected' : ''}>${n}か月後(${whenLabel(n)})</option>`).join('')}</select></label>
    <label>名前<input id="pl-name" maxlength="24" placeholder="${esc(defaultEventName(draft.type, draft.prefId))}" value="${esc(draft.name)}"></label>
    <div class="plprev"><b>見込み</b>
      <p class="sub">費用 ${pv.cost}兆円(準備の${draft.lead}か月で分けて払う。年あたり${f2(pv.cost / draft.lead * 12)}兆円)</p>
      <p class="sub">開催の月に: 満足度 ${Object.entries(pv.gens).filter(([, v]) => v).map(([k, v]) => `${GEN[k]}+${v}`).join('・')} ／ ${pv.industries.map((i) => INDUSTRIES.find((x) => x.id === i)!.name).join('・')}の発展度+${pv.dev} ／ ${pv.months}か月のあいだ成長率+${pv.growth} ／ 開催県の満足度が上がる ／ 新しいブームが生まれる</p></div>
    <button class="primary" data-pl-create ${full ? 'disabled' : ''}>この内容で開催を決める</button>
    ${full ? `<p class="sub">同時に準備できるのは${MAX_PREP}つまでです。</p>` : ''}</div>`;
}
function eventList(): string {
  const prep = preparing();
  const held = gameEvents().filter((e) => e.held).slice(-8).reverse();
  return `${prep.length ? `<h4>準備中</h4>${prep.map((e) => `<div class="plcard"><div class="bhead"><b>${esc(e.name)}</b><span class="sub">${esc(prefName(e.prefId))} ・ ${esc(scaleOf(e.scale).name)}</span></div>
      ${bar(1 - e.left / e.prep)}<p class="sub">あと${e.left}か月(${whenLabel(e.left)}開幕)</p><button class="ghost small" data-pl-cancel="${e.id}">取りやめる</button></div>`).join('')}` : ''}
    ${held.length ? `<h4>これまでのイベント</h4><ul class="book">${held.map((e) => `<li>${esc(e.name)}<span class="sub">${e.held!.y}年目${e.held!.m}月 ・ ${esc(prefName(e.prefId))} ・ ${esc(typeOf(e.type).name)}</span></li>`).join('')}</ul>` : ''}`;
}
function projectCards(): string {
  return PROJECTS.map((p) => {
    const s = projectState(p.id), why = canStartProject(p.id), lock = !isProjectUnlocked(p);
    const gens = Object.entries(p.gens).filter(([, v]) => v).map(([k, v]) => `${GEN[k]}+${v}`).join('・');
    let foot = '';
    if (s?.done) foot = `<p class="sub"><b>完成</b> ${s.done.y}年目${s.done.m}月${s.prefId ? ' ・ ' + esc(prefName(s.prefId)) : ''}</p>`;
    else if (s && !s.cancelled) foot = `${bar(progressOf(p.id))}<p class="sub">工事中${s.prefId ? '(' + esc(prefName(s.prefId)) + ')' : ''} ・ ${s.months >= 12 ? Math.floor(s.months / 12) + '年' : ''}${s.months % 12 || s.months < 12 ? (s.months % 12) + 'か月' : ''} / ${p.years}年</p><button class="ghost small" data-pj-cancel="${p.id}">中止する(払った分は戻りません)</button>`;
    else if (lock) foot = `<p class="sub">${p.unlockYear}年目から始められます。</p>`;
    else foot = `${p.needsPref ? `<label>場所<select id="pj-pref-${p.id}">${prefOptions(13)}</select></label>` : ''}<button class="primary small" data-pj-start="${p.id}" ${why ? 'disabled' : ''}>着工する</button>`;
    return `<div class="plcard ${s?.done ? 'on' : ''}"><div class="bhead"><b>${esc(p.name)}</b><span class="sub">${p.years}年 ・ 年${p.perYear}兆円</span></div>
      <p class="sub">${esc(p.summary)}</p><p class="sub">完成すると: 成長率+${p.growth}(ずっと) ／ 全世代の満足度の底上げ+${p.sat} ／ ${gens}${p.prefBonus ? ' ／ 場所の県+' + p.prefBonus : ''}</p>${foot}</div>`;
  }).join('');
}

/** 計画のシート */
export function plansSheetHTML(): string {
  const tabs = `<div class="pltabs"><button class="${planTab === 'event' ? 'on' : ''}" data-pl-tab="event">イベント</button><button class="${planTab === 'project' ? 'on' : ''}" data-pl-tab="project">国家プロジェクト</button></div>`;
  const body = planTab === 'event'
    ? `<p class="sub">型を選んで、名前・開催県・時期・規模を決めます。開催の月に効果が出て、新しいブームが生まれます。いまのイベント費用は年${f2(eventCost())}兆円です。</p>${eventForm()}${eventList()}`
    : `<p class="sub">毎年予算をつけて、数年かけて完成させます。完成すると、経済の伸びと満足度がずっと少し上がります。いまの工事費は年${f2(projectCost())}兆円です。</p>${projectCards()}`;
  return tabs + body;
}

/** 月の画面に出す「イベントと国家プロジェクト」 */
export function plansSummaryHTML(): string {
  const prep = preparing(), bl = building(), done = completed().length;
  const rows = [
    ...prep.map((e) => `<li>${esc(e.name)}<span class="sub"> ${esc(prefName(e.prefId))} ・ あと${e.left}か月</span>${bar(1 - e.left / e.prep)}</li>`),
    ...bl.map(([id, s]) => `<li>${esc(projectDef(id).name)}<span class="sub">${s.prefId ? ' ' + esc(prefName(s.prefId)) + ' ・' : ''} 工事 ${Math.round(progressOf(id) * 100)}%</span>${bar(progressOf(id))}</li>`),
  ];
  return `<section><h3>イベントと国家プロジェクト</h3>${rows.length ? `<ul class="plsum">${rows.join('')}</ul>` : '<p class="sub">国際大会や万博を自分で企画したり、新幹線や研究機関などの長い計画を進めたりできます。</p>'}
    ${done ? `<p class="sub">完成したプロジェクト ${done}件</p>` : ''}<button class="ghost small" data-nav="plans">計画を立てる</button></section>`;
}
