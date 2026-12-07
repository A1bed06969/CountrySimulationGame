// 段階開放の画面部品(フェーズ8): 今月の設定の「開放された政策」欄。
import { STAGE_LIST, unlocked, nextStage, env, ENV_LEVELS, ENV_COST, disasterChance, space, SPACE_COST, MILESTONES, health, HEALTH_COST, outbreak, boj, BOJ_ASKS, diplo, DEF_BASE, DEF_MIN, DEF_MAX } from '../game/stages';
import { S } from '../game/core';

const stp = (key: string, lv: number, max: number, label: string) =>
  `<div class="stp"><button data-stg="${key}" data-d="-1" ${lv <= 0 ? 'disabled' : ''} aria-label="${label}を下げる">−</button><output class="tabular">${lv}</output><button data-stg="${key}" data-d="1" ${lv >= max ? 'disabled' : ''} aria-label="${label}を上げる">＋</button></div>`;

function envHTML() {
  const e = env();
  return `<div class="stg"><h4>環境・SDGs</h4><div class="brow"><div class="bl"><span class="bn">脱炭素の目標: ${ENV_LEVELS[e.level]}</span><span class="bsub">1段階 年${ENV_COST}兆円 ・ 成長率 −0.02%/段階</span></div>${stp('env', e.level, 3, '脱炭素の目標')}</div>
  <p class="sub">温室効果ガス ${Math.round(e.co2)}(はじめ100) ・ 災害の起きやすさ 月${(disasterChance() * 100).toFixed(1)}%。90以下になると毎年4月に国際的な評価で若者が喜びます。再エネ産業も育ちます。</p></div>`;
}
function spaceHTML() {
  const s = space(), m = MILESTONES[s.done];
  return `<div class="stg"><h4>宇宙開発</h4><div class="brow"><div class="bl"><span class="bn">宇宙予算</span><span class="bsub">1段階 年${SPACE_COST}兆円</span></div>${stp('space', s.level, 3, '宇宙予算')}</div>
  <p class="sub">研究の進み ${Math.round(s.pts)}${m ? ` ・ 次の目標「${m.name}」(${m.at})` : ' ・ すべての目標を達成しました'} ・ 成果 ${s.done}/${MILESTONES.length}。挑戦は失敗することもあります。</p></div>`;
}
function healthHTML() {
  const h = health();
  return `<div class="stg"><h4>感染症と医療</h4><div class="brow"><div class="bl"><span class="bn">医療の備え</span><span class="bsub">1段階 年${HEALTH_COST}兆円 ・ 1段階ごとに被害−25%</span></div>${stp('health', h.level, 3, '医療の備え')}</div>
  <p class="sub">${outbreak() ? `<b>いま感染症がはやっています(あと${h.left}か月)。</b>一手「ワクチン接種を進める」が使えます。` : '感染症はまれに(年に1割ほど)はやります。備えがあると経済と高齢者への被害が小さくなります。'}</p></div>`;
}
function bojHTML() {
  const b = boj();
  return `<div class="stg"><h4>日銀(金融政策)</h4>
  <p class="sub">物価上昇率 <b>${b.infl.toFixed(1)}%</b>(日銀の目標は2%) ・ 政策金利 <b>${b.rate.toFixed(2)}%</b>${b.qe ? ' ・ 量的緩和中' : ''}</p>
  <div class="lpol">${Object.entries(BOJ_ASKS).map(([k, v]) => `<button class="${b.ask === k ? 'on' : ''}" data-bojask="${k}" aria-pressed="${b.ask === k}">${v}</button>`).join('')}</div>
  <p class="sub">政府が出せるのは要望だけです。日銀は年8回の会合で、物価を見て自分で金利を決めます(物価が高すぎると上げ、低すぎると下げる)。金利が上がると景気は冷え、国の利払いも増えます。${b.last ? `前回: ${b.last}` : ''}</p></div>`;
}
function diploHTML() {
  const d = diplo();
  return `<div class="stg"><h4>外交と防衛</h4><div class="brow"><div class="bl"><span class="bn">防衛費</span><span class="bsub">標準 ${DEF_BASE}兆円 ・ ${DEF_MIN}〜${DEF_MAX}兆円</span></div>
    <div class="stp"><button data-def="-0.5" ${d.defense <= DEF_MIN ? 'disabled' : ''} aria-label="防衛費を減らす">−</button><output class="tabular">${d.defense.toFixed(1)}兆円</output><button data-def="0.5" ${d.defense >= DEF_MAX ? 'disabled' : ''} aria-label="防衛費を増やす">＋</button></div></div>
  <p class="sub">国際的な信頼 ${Math.round(d.trust)} ・ 貿易協定 ${d.deals}件。国際的な緊張はまれに起き、防衛費が少ないと不安が大きく、多いと落ち着きます。信頼70以上なら毎年4月に貿易協定を結べることがあります。</p></div>`;
}

export function stagesSettingsHTML(): string {
  const parts: string[] = [];
  if (unlocked('env')) parts.push(envHTML());
  if (unlocked('space')) parts.push(spaceHTML());
  if (unlocked('health')) parts.push(healthHTML());
  if (unlocked('boj')) parts.push(bojHTML());
  if (unlocked('diplo')) parts.push(diploHTML());
  const nx = nextStage();
  const teaser = nx ? `<p class="sub">${nx.year}年目の4月に「${nx.name}」が開放されます(${STAGE_LIST.indexOf(nx) + 1}/${STAGE_LIST.length})。</p>` : '<p class="sub">すべての政策が開放されました。</p>';
  return `<h4 class="stgh">開放された政策</h4>${parts.join('')}${teaser}`;
}
export const isStageYear = () => STAGE_LIST.some((s) => s.year === S.year);
