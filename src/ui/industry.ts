// 産業と職業の画面部品: 今月の設定の「産業への重点支援」、産業・職業図鑑、県パネルの産業構成。
import { S } from '../game/core';
import { maxLevel } from '../game/detail';
import { INDUSTRIES, JOBS, GROUP_NAME, PREF_INDUSTRY, devOf, indFocusOf, isUnlocked, unlockedIndustries, unlockedJobs, industryCost, industryGrowth, IND_FOCUS_COST } from '../game/industry';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const bar = (v: number) => `<span class="devbar" aria-hidden="true"><span style="width:${Math.round(v)}%"></span></span>`;

/** 今月の設定に入れる欄 */
export function industrySettingsHTML(): string {
  const sel = (S as any).indSel || '';
  const cur = INDUSTRIES.find((i) => i.id === sel);
  const lv = cur ? indFocusOf(cur.id) : 0;
  const chips = INDUSTRIES.filter((i) => indFocusOf(i.id)).map((i) => `<button data-ipick="${i.id}">${esc(i.name)} Lv${indFocusOf(i.id)}</button>`).join('');
  const g = industryGrowth();
  return `<h4>産業への重点支援</h4>
  <select class="pfsel" id="isel" aria-label="支援する産業を選ぶ"><option value="">産業を選ぶ…</option>${unlockedIndustries().map((i) => `<option value="${i.id}" ${sel === i.id ? 'selected' : ''}>${GROUP_NAME[i.group]}・${esc(i.name)}${indFocusOf(i.id) ? ` (支援Lv${indFocusOf(i.id)})` : ''}</option>`).join('')}</select>
  ${cur ? `<div class="brow"><div class="bl"><span class="bn">${esc(cur.name)}</span><span class="bsub">発展度 ${Math.round(devOf(cur.id))} ・ 1段階ごとに年${IND_FOCUS_COST}兆円。最大${maxLevel()}段階</span></div>
    <div class="stp"><button data-ifocus="${cur.id}" data-d="-1" ${lv <= 0 ? 'disabled' : ''} aria-label="支援を減らす">−</button><output class="tabular">Lv${lv}</output><button data-ifocus="${cur.id}" data-d="1" ${lv >= maxLevel() ? 'disabled' : ''} aria-label="支援を増やす">＋</button></div></div>
    <p class="sub">${esc(cur.summary)}</p>` : ''}
  ${chips ? `<div class="pfhint">${chips}</div>` : ''}
  <p class="sub">支援した産業は毎月少しずつ発展し、経済の成長と、その産業が多い県の満足度に効きます。いまの産業による成長の上乗せは${g >= 0 ? '+' : ''}${g.toFixed(2)}%、支援の費用は年${industryCost().toFixed(2)}兆円です。</p>`;
}

/** 産業・職業図鑑 */
export function jobBookHTML(): string {
  const open = new Set(unlockedJobs().map((j) => j.id));
  const groups = [1, 2, 3, 4].map((g) => {
    const list = INDUSTRIES.filter((i) => i.group === g);
    return `<h4>${GROUP_NAME[g]}</h4>${list.map((i) => {
      if (!isUnlocked(i)) return `<div class="indrow locked"><b>？？？</b><span class="sub">${i.unlockYear}年目に解放されます</span></div>`;
      const jobs = JOBS.filter((j) => j.industry === i.id);
      return `<div class="indrow"><div class="indhead"><b>${esc(i.name)}</b>${indFocusOf(i.id) ? `<span class="tag">支援Lv${indFocusOf(i.id)}</span>` : ''}<span class="sub tabular">発展度 ${Math.round(devOf(i.id))}</span></div>${bar(devOf(i.id))}
        <p class="sub">${esc(i.summary)}</p><ul class="book">${jobs.map((j) => open.has(j.id)
          ? `<li>${esc(j.name)}<span class="sub">${esc(j.summary)}</span></li>`
          : `<li class="unseen">？？？<span class="sub">発展度${j.unlockAt}で解放</span></li>`).join('')}</ul></div>`;
    }).join('')}`;
  }).join('');
  return `<p class="sub">職業 ${open.size}/${JOBS.length}。毎月の設定「産業への重点支援」で産業が発展すると、新しい職業が生まれます。</p>${groups}
  <p class="note">産業の分け方は日本標準産業分類をもとに、ゲーム向けにまとめています。職業の説明はゲーム用の簡単なものです。</p>`;
}

/** 県パネルの産業構成 */
export function prefIndustryHTML(prefId: number): string {
  const pi = PREF_INDUSTRY.find((p) => p.prefId === prefId);
  if (!pi) return '';
  const [a, b, c] = pi.shares;
  return `<details class="cult"><summary>産業の構成<span class="cnt">${a}:${b}:${c}</span></summary>
    <div class="share3" role="img" aria-label="第1次${a}%、第2次${b}%、第3次${c}%"><span class="s1" style="width:${a}%"></span><span class="s2" style="width:${b}%"></span><span class="s3" style="width:${c}%"></span></div>
    <p class="sub">第1次 ${a}% ・ 第2次 ${b}% ・ 第3次 ${c}%(働く人の割合。2020年の国勢調査)。主な産業: ${esc(pi.main)}${pi.status === 'draft' ? '<span class="draft">確認中</span>' : ''}</p>
    ${pi.status === 'draft' ? '<p class="sub">いまの割合は県のタイプから出した目安です。国勢調査の数字に置き換える予定です。</p>' : ''}</details>`;
}

export const jobCount = () => `${unlockedJobs().length}/${JOBS.length}`;
