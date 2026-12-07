// 収集マップの画面部品: 地図のピン、図鑑、文化財の詳細、県パネルの欄。
import { LANDMARKS, RARITIES, RARITY_INFO, siteState, sitesOf, foundCount, siteCost, stars, PROTECT_COST, type Landmark } from '../game/sites';
import { PREF, REGION } from '../data/prefectures';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const prefNames = (l: Landmark) => [l.prefId, ...l.alsoPrefIds].map((id) => PREF[id - 1].n).join('・');

/** 地図に重ねるピン(発見済みだけ) */
export function pinsSvg(): string {
  return LANDMARKS.filter((l) => siteState(l.id)).map((l) => {
    const p = siteState(l.id) === 'protected';
    return `<g class="pin ${p ? 'prot' : ''}" data-site="${l.id}" role="button" tabindex="0" aria-label="${esc(l.name)}(${p ? '保護中' : '発見済み'})">
      <circle cx="${l.xy[0]}" cy="${l.xy[1]}" r="9" class="hit"/><circle cx="${l.xy[0]}" cy="${l.xy[1]}" r="4.5" class="dot"/></g>`;
  }).join('');
}

export function siteDetailHTML(id: string): string {
  const l = LANDMARKS.find((x) => x.id === id)!;
  const s = siteState(id);
  if (!s) return `<p class="sub">まだ見つけていない文化財です。毎月の一手「文化財を調査する」で探せます。</p>`;
  return `<p class="rar r-${l.rarity}">${stars(l.rarity)} <span class="sub">${RARITY_INFO[l.rarity].label}</span></p>
    <dl><dt>種類</dt><dd>世界遺産(${l.heritageType === 'natural' ? '自然遺産' : '文化遺産'})</dd>
    <dt>場所</dt><dd>${prefNames(l)}</dd><dt>代表地点</dt><dd>${esc(l.spot)}${l.offMap ? '(地図の外のため、下端に表示)' : ''}</dd>
    <dt>登録</dt><dd>${l.registeredYear}年</dd>
    <dt>状態</dt><dd>${s === 'protected' ? '保護中' : '発見済み(保護していない)'}</dd></dl>
    <p class="sub">${s === 'protected' ? `年${PROTECT_COST}兆円の予算で保護しています。国民の満足度と、${PREF[l.prefId - 1].n}の満足度が少し上がっています。` : `保護すると、年${PROTECT_COST}兆円かかります。国民の満足度と、地元の県の満足度が少し上がります。`}</p>
    <div class="btnrow"><button class="${s === 'protected' ? 'ghost' : 'primary'}" data-protect="${l.id}" data-on="${s === 'protected' ? 0 : 1}">${s === 'protected' ? '保護をやめる' : '予算をつけて保護する'}</button></div>
    <p class="src">出典: <a href="${esc(l.source.url)}" target="_blank" rel="noopener">${esc(l.source.title)}</a>(${esc(l.source.asOf)}時点)。希少度はゲーム上の見つけにくさで、文化財の価値とは関係ありません。</p>`;
}

/** 図鑑(全件。未発見は名前を伏せる) */
export function bookHTML(): string {
  const prot = LANDMARKS.filter((l) => siteState(l.id) === 'protected').length;
  const head = `<p class="sub">発見 ${foundCount()}/${LANDMARKS.length} ・ 保護 ${prot}件(年${siteCost().toFixed(2)}兆円)。毎月の一手「文化財を調査する」で見つかります。</p>`;
  const groups = RARITIES.slice().reverse().map((r) => {
    const list = LANDMARKS.filter((l) => l.rarity === r);
    if (!list.length) return '';
    return `<h4 class="rar r-${r}">${stars(r)} ${RARITY_INFO[r].label}</h4><ul class="book">${list.map((l) => {
      const s = siteState(l.id);
      return s
        ? `<li><button class="linkish" data-site="${l.id}">${esc(l.name)}</button><span class="sub">${prefNames(l)}</span>${s === 'protected' ? '<span class="tag">保護中</span>' : ''}</li>`
        : `<li class="unseen">？？？<span class="sub">${REGION[PREF[l.prefId - 1].r]}地方のどこか</span></li>`;
    }).join('')}</ul>`;
  }).join('');
  return head + groups + '<p class="note">いまは日本の世界遺産を収録しています。寺社仏閣やランドマークは、これから増やします。</p>';
}

/** 県パネルの「文化財」欄 */
export function prefSitesHTML(prefId: number): string {
  const list = sitesOf(prefId);
  if (!list.length) return '';
  return `<details class="cult"><summary>世界遺産<span class="cnt">${list.filter((l) => siteState(l.id)).length}/${list.length}</span></summary><ul class="clist">${list.map((l) => {
    const s = siteState(l.id);
    return s ? `<li><button class="linkish" data-site="${l.id}">${esc(l.name)}</button>${s === 'protected' ? '<span class="tag">保護中</span>' : ''}</li>` : `<li class="unseen">？？？(まだ見つけていません)</li>`;
  }).join('')}</ul></details>`;
}
