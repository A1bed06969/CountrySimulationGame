// 詳細モードの画面部品(フェーズ7): 今月の設定の「かんたん/詳細」切り替えと、地方交付税の欄。
import { C } from '../game/core';
import { isDetail, localTotal, localPolicy, LOCAL_POLICIES, LOCAL_MIN, LOCAL_MAX, localSatBonus, localGrowth, prefLocalBonus, DETAIL_MAX, EASY_MAX } from '../game/detail';
import { PREF } from '../data/prefectures';

const f1 = (x: number) => (Math.round(x * 10) / 10).toFixed(1);
const sign = (x: number, d = 1) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(d)}`;

export function modeToggleHTML(): string {
  const on = isDetail();
  return `<div class="modetg" role="group" aria-label="設定の細かさ"><button class="${on ? '' : 'on'}" data-mode="easy" aria-pressed="${!on}">かんたん</button><button class="${on ? 'on' : ''}" data-mode="detail" aria-pressed="${on}">詳細</button></div>
  <p class="sub">${on ? `詳細モード: 県・産業の支援は${DETAIL_MAX}段階まで。地方交付税の総額と配り方も決められます。` : `かんたんモード: 県・産業の支援は${EASY_MAX}段階まで。細かく決めたいときは「詳細」にします。`}</p>`;
}

/** 詳細モードのときだけ出す「地方交付税」 */
export function localSettingsHTML(): string {
  if (!isDetail()) return '';
  const tot = localTotal(), pol = localPolicy();
  // 増える県・減る県の例(人口の多い順で上位を見せる)
  const rows = PREF.map((p: any) => ({ p, b: prefLocalBonus(p.id) })).filter((r) => Math.abs(r.b) >= 0.3);
  const up = rows.filter((r) => r.b > 0).sort((a, b) => b.b - a.b).slice(0, 3).map((r) => r.p.n).join('・');
  const down = rows.filter((r) => r.b < 0).sort((a, b) => a.b - b.b).slice(0, 3).map((r) => r.p.n).join('・');
  return `<h4>地方交付税の配り方(詳細)</h4>
  <div class="brow"><div class="bl"><span class="bn">総額</span><span class="bsub">標準 ${C.fixed.local}兆円 ・ ${LOCAL_MIN}〜${LOCAL_MAX}兆円</span></div>
    <div class="stp"><button data-ltot="-0.5" ${tot <= LOCAL_MIN ? 'disabled' : ''} aria-label="総額を減らす">−</button><output class="tabular">${f1(tot)}兆円</output><button data-ltot="0.5" ${tot >= LOCAL_MAX ? 'disabled' : ''} aria-label="総額を増やす">＋</button></div></div>
  <div class="lpol">${LOCAL_POLICIES.map((p) => `<button class="${p.id === pol.id ? 'on' : ''}" data-lpol="${p.id}" aria-pressed="${p.id === pol.id}">${p.name}</button>`).join('')}</div>
  <p class="sub">${pol.summary}</p>
  <p class="sub">いまの効果: 全世代の満足度 ${sign(localSatBonus())} ・ 成長率 ${sign(localGrowth(), 2)}% ・ 費用は標準より年${sign(tot - C.fixed.local)}兆円${up ? ` ・ 満足度が上がる県: ${up}` : ''}${down ? ` ・ 下がる県: ${down}` : ''}</p>
  <p class="note">地方交付税は、国が集めた税の一部を県に配り、どこに住んでも同じくらいの行政サービスを受けられるようにする仕組みです。地図の「満足度」で県ごとの違いを見られます。</p>`;
}
