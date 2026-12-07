// 県の詳細パネルの「文化」欄(名物・特産品、伝統工芸、行事、歴史)。
import { prefSitesHTML } from './sites';
import { prefIndustryHTML } from './industry';
import { specialtiesOf, craftsOf, eventsOf, historyOf, type Source, type Status } from '../game/culture';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const badge = (st: Status | undefined) => (st === 'draft' ? '<span class="draft" title="出典の確認がまだのデータです">確認中</span>' : '');
const months = (ms: number[]) => ms.map((m) => `${m}月`).join('・');

function sources(list: Source[]): string {
  const uniq = [...new Map(list.filter((s) => s.url).map((s) => [s.url, s])).values()];
  if (!uniq.length) return '';
  return `<p class="src">出典: ${uniq.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>(${esc(s.asOf)}時点)`).join('、')}</p>`;
}

function section(title: string, count: number, body: string, open = false): string {
  return `<details class="cult"${open ? ' open' : ''}><summary>${title}<span class="cnt">${count}</span></summary>${body}</details>`;
}

export function cultureHTML(prefId: number): string {
  const sp = specialtiesOf(prefId).sort((a, b) => Number(!!b.gi) - Number(!!a.gi));
  const cr = craftsOf(prefId);
  const ev = eventsOf(prefId).sort((a, b) => Number(a.status === 'draft') - Number(b.status === 'draft'));
  const hi = historyOf(prefId);
  const spBody = sp.length
    ? `<ul class="clist">${sp.map((s) => `<li>${esc(s.name)}${s.gi ? '<span class="tag">GI</span>' : ''}${s.season ? `<span class="sub">旬 ${s.season[0]}〜${s.season[1]}月</span>` : ''}${badge(s.status)}</li>`).join('')}</ul>
       <p class="sub">GI は国の「地理的表示」に登録された産品です。旬の時期は目安で、まだ確認していません。</p>${sources(sp.map((s) => s.source))}`
    : '<p class="sub">まだ登録されていません。</p>';
  const crBody = cr.length
    ? `<ul class="clist">${cr.map((c) => `<li>${esc(c.name)}${c.alsoPrefIds.length ? '<span class="sub">他県と共同</span>' : ''}${badge(c.status)}</li>`).join('')}</ul>
       <p class="sub">国(経済産業大臣)が指定した伝統的工芸品です。</p>${sources(cr.map((c) => c.source))}`
    : '<p class="sub">国指定の伝統的工芸品はありません。</p>';
  const evBody = ev.length
    ? `<ul class="clist">${ev.map((e) => `<li>${esc(e.name)}<span class="sub">${months(e.months)}${e.monthStatus === 'draft' ? 'ごろ' : ''}</span>${e.heritage ? '<span class="tag">無形文化遺産</span>' : ''}${badge(e.status === 'verified' && e.monthStatus === 'draft' ? 'draft' : e.status)}</li>`).join('')}</ul>
       <p class="sub">開催日は年によって変わることがあります。</p>${sources(ev.flatMap((e) => (e.status === 'verified' ? [e.source] : []).concat(e.monthSource ? [e.monthSource] : [])))}`
    : '<p class="sub">まだ登録されていません。</p>';
  const hiBody = hi.length
    ? `<ul class="clist">${hi.map((h) => `<li><b>${esc(h.title)}</b> ${esc(h.summary)}${badge(h.status)}</li>`).join('')}</ul>`
    : '<p class="sub">まだ登録されていません。</p>';
  return `<div class="culture"><h5>県の文化</h5>
    ${section('名物・特産品', sp.length, spBody, true)}${section('伝統工芸', cr.length, crBody)}${section('行事・祭り', ev.length, evBody)}${section('歴史', hi.length, hiBody)}${prefSitesHTML(prefId)}${prefIndustryHTML(prefId)}
    <p class="note">「確認中」は、出典の確認がまだのデータです。</p></div>`;
}
