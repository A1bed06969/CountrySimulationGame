// 専門家と発見の画面部品。
import { FIELDS, EXPERTS, DISCOVERIES, isHired, hiredIn, accuracyOf, predicts, record, briefings, expertCost, discovered, regionName, predictions } from '../game/experts';
import { RARITIES, RARITY_INFO, stars } from '../game/sites';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const pct = (x: number) => `${Math.round(x * 100)}%`;

/** 月の画面に出す「専門家の見立て」 */
export function briefingHTML(): string {
  const b = briefings();
  if (!b.length) return `<section><h3>専門家の見立て</h3><p class="sub">専門家を雇うと、毎月ここに予測と助言が届きます。予測には当たり外れがあります。<button class="linkish" data-nav="experts">専門家を探す</button></p></section>`;
  return `<section><h3>専門家の見立て</h3>${b.map(({ expert: e, advice, prediction: p }) => `<div class="brief"><div class="bhead"><b>${esc(e.name)}</b><span class="sub">${esc(FIELDS.find((f) => f.id === e.field)!.name)}${predicts(e.field) ? ` ・ 的中の目安 ${pct(accuracyOf(e))}` : ''}</span></div>
    ${p ? `<p class="pred">予測: ${esc(p.text)}</p>` : predicts(e.field) ? '<p class="sub">予測は、月末から届きます。</p>' : ''}<p class="sub">${esc(advice)}</p></div>`).join('')}
    <p class="note">予測は専門家の腕と、世の中の動きしだいで外れることがあります。答え合わせは翌月の結果で出ます。</p></section>`;
}

/** 専門家の一覧(雇う・やめる)と発見図鑑 */
export function expertsHTML(): string {
  const fields = FIELDS.map((f) => {
    const cur = hiredIn(f.id);
    const cands = EXPERTS.filter((e) => e.field === f.id);
    return `<div class="exfield"><h4>${esc(f.name)}</h4><p class="sub">${esc(f.does)}</p>${cands.map((e) => {
      const h = isHired(e.id), r = record(e.id);
      return `<div class="excard ${h ? 'on' : ''}"><div class="bhead"><b>${esc(e.name)}</b><span class="sub">${esc(e.title)}</span></div>
        <p class="sub">「${esc(e.quote)}」</p>
        <p class="sub">${predicts(e.field) ? `的中の目安 ${pct(accuracyOf(e))}` : e.accuracy >= 0.8 ? '腕前: ベテラン' : '腕前: 若手'} ・ 年${e.cost}兆円${r.total ? ` ・ 実績 ${r.hit}/${r.total}回 当たり` : ''}</p>
        <button class="${h ? 'ghost' : 'primary'} small" data-${h ? 'dismiss' : 'hire'}="${e.id}">${h ? 'やめてもらう' : cur ? '入れ替えて雇う' : '雇う'}</button></div>`;
    }).join('')}</div>`;
  }).join('');
  const dv = discovered();
  const book = RARITIES.slice().reverse().map((r) => {
    const list = DISCOVERIES.filter((d) => d.rarity === r);
    if (!list.length) return '';
    return `<h4 class="rar r-${r}">${stars(r)} ${RARITY_INFO[r].label}</h4><ul class="book">${list.map((d) => dv[d.id]
      ? `<li>${esc(d.name)}<span class="sub">${regionName(d.region)}地方 ・ ${esc(d.summary)}</span></li>`
      : `<li class="unseen">？？？<span class="sub">${d.field === 'archaeology' ? '遺跡' : '新種'} ・ ${regionName(d.region)}地方</span></li>`).join('')}</ul>`;
  }).join('');
  const recent = predictions().filter((p) => p.result).slice(-5).reverse();
  return `<p class="sub">専門家の費用はいま年${expertCost().toFixed(2)}兆円です。同じ分野は1人までです。人物はすべて架空です。</p>${fields}
    ${recent.length ? `<h4>最近の答え合わせ</h4><ul class="book">${recent.map((p) => `<li>${p.result === 'hit' ? '○' : '×'} ${esc(p.text)}<span class="sub">${p.month}月の予測${p.why ? ` ・ ${esc(p.why)}` : ''}</span></li>`).join('')}</ul>` : ''}
    <h3 style="margin-top:16px">発見図鑑 ${Object.keys(dv).length}/${DISCOVERIES.length}</h3>
    <p class="sub">考古学・生物の専門家を雇ってから「文化財を調査する」と、遺跡や新種が見つかることがあります。発見物はゲーム用の架空のものです。</p>${book}`;
}
