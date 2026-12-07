// ニュースとトレンドの画面部品(フェーズ5)。
import { STAGES, activeTrends, trendDef, latestNews, newsList, strengthOf, genName } from '../game/trends';
import { INDUSTRIES, indFocusOf } from '../game/industry';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** 発生→拡大→ピーク→成熟→衰退 の流れを、いまの段階に印を付けて描く */
function lifecycle(stage: number): string {
  return `<div class="tlife">${STAGES.map((s, i) => `<span class="${i === stage ? 'now' : i < stage ? 'past' : ''}">${s.name}</span>`).join('<i>→</i>')}</div>`;
}
function trendCards(): string {
  const list = activeTrends();
  if (!list.length) return '<p class="sub">いま目立つ流行はありません。流行は月末に生まれることがあります。</p>';
  return list.map((a) => {
    const d = trendDef(a.id), ind = INDUSTRIES.find((i) => i.id === d.industry)!;
    const on = indFocusOf(d.industry) > 0;
    return `<div class="trend"><div class="bhead"><b>${esc(d.name)}</b><span class="sub">勢い ${'●'.repeat(Math.round(strengthOf(a) * 5))}${'○'.repeat(5 - Math.round(strengthOf(a) * 5))}</span></div>
      ${lifecycle(a.stage)}<p class="sub">${esc(d.summary)} 関係する産業: ${esc(ind.name)} ・ 喜ぶ世代: ${genName(d.gen)}${on ? ' ・ <b>支援中なので発展が速まっています</b>' : ''}</p></div>`;
  }).join('');
}
const newsLine = (n: { y: number; m: number; cat: string; text: string }) => `<li><span class="ncat">${esc(n.cat)}</span>${esc(n.text)}<span class="sub"> ${n.y}年目${n.m}月</span></li>`;

/** 月の画面に出す「ニュースとトレンド」 */
export function newsSectionHTML(): string {
  const news = latestNews(5);
  return `<section><h3>ニュースとトレンド</h3>${news.length ? `<ul class="news">${news.map(newsLine).join('')}</ul>` : '<p class="sub">ニュースは月末から届きます。</p>'}
    <h4>いまの流行</h4>${trendCards()}
    <p class="note">流行は 発生→拡大→ピーク→成熟→衰退 と移ります。関係する産業を支援していると、その産業の発展が速まります。流行はゲーム用の架空のものです。<button class="linkish" data-nav="news">ニュースをすべて見る</button></p></section>`;
}

/** ニュースの一覧(シート) */
export function newsSheetHTML(): string {
  const all = newsList().slice().reverse();
  return `<h4>いまの流行</h4>${trendCards()}<h4>ニュース(新しい順)</h4>${all.length ? `<ul class="news">${all.map(newsLine).join('')}</ul>` : '<p class="sub">まだニュースはありません。</p>'}`;
}
