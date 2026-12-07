// 段階開放(フェーズ8): 2年目から毎年4月に1つずつ、新しい政策の分野が開く。
// 決め事(2026-12-07 ユーザー決定): 順番は 環境・SDGs → 宇宙開発 → 感染症と医療 → 日銀 → 外交。
// 各分野は「今月の設定1つ+一手1つ+月末の出来事」。日銀は、政府が要望を出し、日銀が物価と景気を見て自分で決める。
// 出来事の乱数は状態に保存した別の流れ(stageSeed)を使い、メインの rng() の順番を変えない。
import { S, bump, GENS } from './core';
import { INDUSTRIES, isUnlocked } from './industry';
import { addNews, startBoom } from './trends';
import { projectState } from './plans';

export interface StageDef { id: string; name: string; year: number; summary: string }
export const STAGE_LIST: StageDef[] = [
  { id: 'env', name: '環境・SDGs', year: 2, summary: '脱炭素の目標を決めます。温室効果ガスが減ると災害が起きにくくなり、国際的な評価も上がります。' },
  { id: 'space', name: '宇宙開発', year: 3, summary: '宇宙予算をつけると研究が進み、人工衛星や月探査などの成果が出ます。若い世代が喜び、先端産業も育ちます。' },
  { id: 'health', name: '感染症と医療', year: 4, summary: '医療の備えに予算をつけると、感染症がはやったときの被害が小さくなります。' },
  { id: 'boj', name: '日銀(金融政策)', year: 5, summary: '物価と金利の仕組みが加わります。政府は日銀に要望を出せますが、金利を決めるのは日銀です。' },
  { id: 'diplo', name: '外交と防衛', year: 6, summary: '防衛費を調整でき、首脳会談で国際的な信頼を高められます。信頼が高いと貿易協定が結べます。' },
];
export const stageDef = (id: string) => STAGE_LIST.find((s) => s.id === id)!;
export const unlocked = (id: string) => S.year >= stageDef(id).year;
export const nextStage = () => STAGE_LIST.find((s) => S.year < s.year);

const st = () => S as any;
/** 出来事用の乱数(状態に保存。メインの rng とは別) */
export function srng(): number {
  let a = (st().stageSeed ??= 8128) | 0;
  a = (a + 0x6d2b79f5) | 0; st().stageSeed = a;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const allBump = (v: number) => GENS.forEach((g: string) => bump(g, v));
const dev = (id: string, d: number) => { const ind = (st().ind ||= {}); const i = INDUSTRIES.find((x) => x.id === id); if (i && isUnlocked(i)) ind[id] = Math.min(100, Math.max(0, (ind[id] ?? 50) + d)); };
const spend = (x: number) => { S.debt += x; if (S.yearLog) S.yearLog.spend += x; };

// ---------- 環境・SDGs ----------
export const ENV_LEVELS = ['目標なし', 'ゆるやか', '標準', '野心的'];
export const ENV_COST = 0.3;
export const env = () => (st().env ||= { level: 0, co2: 100 });
export const setEnvLevel = (v: number) => { if (unlocked('env')) env().level = Math.max(0, Math.min(3, v)); };
export const disasterChance = () => 0.012 + Math.max(0, env().co2 - 90) / 3000;

// ---------- 宇宙開発 ----------
export const SPACE_COST = 0.2;
export const MILESTONES = [
  { at: 24, name: '国産の人工衛星の打ち上げ', boom: '星空観察' },
  { at: 48, name: '月面探査機の着陸', boom: '月の土産ブーム' },
  { at: 90, name: '宇宙飛行士の長期滞在', boom: '宇宙飛行士になりたい' },
  { at: 140, name: '火星探査機の打ち上げ', boom: '宇宙ブーム' },
];
export const space = () => (st().space ||= { level: 0, pts: 0, done: 0 });
export const setSpaceLevel = (v: number) => { if (unlocked('space')) space().level = Math.max(0, Math.min(3, v)); };

// ---------- 感染症と医療 ----------
export const HEALTH_COST = 0.3;
export const health = () => (st().health ||= { level: 0, left: 0, sev: 0 });
export const setHealthLevel = (v: number) => { if (unlocked('health')) health().level = Math.max(0, Math.min(3, v)); };
export const outbreak = () => health().left > 0;

// ---------- 日銀 ----------
export const BOJ_ASKS: Record<string, string> = { ease: '緩和(金利を下げて景気を支えて)', neutral: '日銀に任せる', tight: '引き締め(物価高を抑えて)' };
export const BOJ_MEETING_MONTHS = [1, 3, 4, 6, 7, 9, 10, 12];
export const boj = () => (st().boj ||= { rate: 0, infl: 0.8, ask: 'neutral', qe: false, imp: 0, last: '' });
export const setBojAsk = (a: string) => { if (unlocked('boj') && BOJ_ASKS[a]) boj().ask = a; };
/** 物価上昇率(%)。日銀が開くまでは試作版の一定値 */
export const inflNow = (base: number) => (unlocked('boj') ? boj().infl : base);

// ---------- 外交と防衛 ----------
export const DEF_BASE = 8, DEF_MIN = 6, DEF_MAX = 12;
export const diplo = () => (st().diplo ||= { defense: DEF_BASE, trust: 50, boost: 0, deals: 0 });
export const defenseBudget = () => (unlocked('diplo') ? diplo().defense : DEF_BASE);
export const changeDefense = (d: number) => { if (unlocked('diplo')) diplo().defense = Math.round(Math.max(DEF_MIN, Math.min(DEF_MAX, diplo().defense + d)) * 2) / 2; };

// ---------- 計算への反映 ----------
/** 年間の費用(兆円)。防衛費は fixedAnnual 側で defenseBudget() を使う */
export function stageCost(): number {
  let c = 0;
  if (unlocked('env')) c += env().level * ENV_COST;
  if (unlocked('space')) c += space().level * SPACE_COST;
  if (unlocked('health')) c += health().level * HEALTH_COST;
  return c;
}
/** 成長率への補正(%ポイント)。物価上昇率の置き換えは core 側の inflNow() */
export function stageGrowth(): number {
  let g = 0;
  if (unlocked('env')) g -= 0.02 * env().level;
  if (outbreak()) g -= 1.0 * health().sev;
  if (unlocked('boj')) { const b = boj(); g += -0.4 * b.rate + (b.qe ? 0.05 : 0); }
  if (unlocked('diplo')) { const d = diplo(); if (d.boost > 0) g += 0.2; g += 0.05 * d.deals; }
  return g;
}
/** 国債の金利への補正(割合)。日銀の金利が上がると国の利払いも増える */
export function bojRateAdj(): number {
  if (!unlocked('boj')) return 0;
  const b = boj();
  return (b.rate * 0.6) / 100 - (b.qe ? 0.001 : 0);
}
/** 全世代の満足度の補正: 物価が上がりすぎると暮らしが苦しくなる */
export function stageSatBonus(): number {
  if (!unlocked('boj')) return 0;
  return -1.2 * Math.max(0, boj().infl - 2.5);
}

// ---------- 一手 ----------
export function actEnergySubsidy(L: string[]) {
  const e = env(); e.co2 = Math.max(40, e.co2 - 2); bump('young', 1); bump('work', 1);
  L.push('省エネ家電への買い替えを補助しました。温室効果ガスが少し減り、若者と現役の満足度が少し上がりました。');
  addNews('環境', '省エネ家電の補助が始まり、家電売り場がにぎわう');
}
export function actLaunchShow(L: string[]) {
  bump('young', 2); bump('work', 0.5);
  L.push('ロケットの打ち上げを公開し、全国で中継しました。子どもや若い世代の関心が高まりました。');
  addNews('宇宙', 'ロケット打ち上げの公開中継に大勢の見物客');
}
export function actVaccine(L: string[]) {
  const h = health(); h.left = Math.max(1, h.left - 3); bump('old', 2);
  L.push('ワクチンの接種を急いで進めました。流行が早く収まりそうです。高齢者の満足度が上がりました。');
  addNews('医療', 'ワクチン接種が進み、感染者が減り始める');
}
export function actRelief(L: string[]) {
  bump('young', 1.5); bump('work', 1.5); bump('old', 2.5); boj().infl += 0.05;
  L.push('物価高への給付金を配りました。満足度は上がりましたが、物価はわずかに上がりやすくなります。');
  addNews('経済', '物価高対策の給付金。家計は一息つく');
}
export function actSummit(L: string[]) {
  const d = diplo(); d.trust = Math.min(100, d.trust + 8); d.boost = 3; bump('work', 1);
  L.push('首脳会談を開きました。国際的な信頼が上がり、しばらく輸出が伸びます。');
  addNews('外交', '首脳会談で協力を確認。経済連携の話も進む');
}

// ---------- 月末と年度はじめ ----------
export function stagesMonth(L: string[], g: number) {
  if (unlocked('env')) {
    const e = env(); e.co2 = Math.max(40, Math.min(130, e.co2 + 0.05 - 0.12 * e.level));
    if (e.level) dev('green', 0.15 * e.level);
    if (srng() < disasterChance()) {
      spend(0.5); allBump(-1);
      L.push('災害: 大雨による災害が起き、復旧に0.5兆円かかりました。');
      addNews('災害', '大雨で各地に被害。復旧作業が続く');
    }
  }
  if (unlocked('space')) {
    const s = space(); s.pts += s.level * (projectState('pj-space')?.done ? 2 : 1);
    const m = MILESTONES[s.done];
    if (m && s.pts >= m.at) {
      if (srng() < 0.85) {
        s.done++; bump('young', 3); bump('work', 1); dev('robot', 3); dev('ict', 3);
        L.push(`宇宙開発の成果: ${m.name}に成功しました! 若い世代が大いに喜んでいます。`);
        addNews('宇宙', `${m.name}に成功`);
        startBoom(m.boom, 'ict', 'young', '宇宙開発の成功で関心が高まる。');
      } else {
        s.pts -= 8;
        L.push(`宇宙開発: ${m.name}は失敗しました。原因を調べて、もう一度挑戦します。`);
        addNews('宇宙', `${m.name}は失敗。原因を調査へ`);
      }
    }
  }
  if (unlocked('health')) {
    const h = health();
    if (h.left > 0) {
      bump('old', -0.4 * h.sev); h.left--;
      if (h.left === 0) { L.push('感染症の流行が収まりました。'); addNews('医療', '感染症の流行が収まる'); }
    } else if (srng() < 0.008) {
      h.sev = 1 - 0.25 * h.level; h.left = 6;
      bump('old', -3 * h.sev); bump('work', -1 * h.sev);
      L.push(`感染症: 感染症がはやり始めました。${h.level ? '医療の備えがあるので被害は抑えられています。' : '医療の備えがないため、経済と高齢者への影響が大きくなりそうです。'}`);
      addNews('医療', '新しい感染症がはやり始める');
    }
  }
  if (unlocked('boj')) {
    const b = boj();
    if (b.imp > 0) b.imp--;
    else if (srng() < 0.012) { b.imp = 4; L.push('物価: 輸入品の値段が上がっています(円安や資源高)。しばらく物価が上がりやすくなります。'); addNews('経済', '円安と資源高で輸入品が値上がり'); }
    // 物価の目安: 基本0.8%。補正予算や世界の景気で上下し、金利を上げると下がる。輸入品の値上がりで上がる
    const demand = (S.stim.left > 0 ? S.stim.pp : 0) + (S.shock.left > 0 ? S.shock.pp : 0) + (diplo().boost > 0 && unlocked('diplo') ? 0.2 : 0);
    const target = 0.8 + 0.35 * demand - 0.6 * b.rate + (b.imp > 0 ? 1.5 : 0) + (b.qe ? 0.1 : 0);
    b.infl = Math.max(-1, Math.min(8, b.infl + (target - b.infl) * 0.15));
    if (BOJ_MEETING_MONTHS.includes(S.month)) {
      const shift = b.ask === 'ease' ? 0.3 : b.ask === 'tight' ? -0.3 : 0;
      const up = 2.5 + shift, lo = 1.5 + shift;
      let msg = '';
      if (b.infl > up && b.rate < 3) { b.rate = Math.min(3, b.rate + 0.25); b.qe = false; msg = `日銀が政策金利を${b.rate.toFixed(2)}%に上げました(物価上昇率${b.infl.toFixed(1)}%を抑えるため)。`; }
      else if (b.infl < lo) {
        if (b.rate > 0) { b.rate = Math.max(0, b.rate - 0.25); msg = `日銀が政策金利を${b.rate.toFixed(2)}%に下げました(物価上昇率${b.infl.toFixed(1)}%で、目標の2%に届かないため)。`; }
        else if (!b.qe) { b.qe = true; msg = '日銀が国債の買い入れを増やしました(量的緩和)。金利はこれ以上下げられないためです。'; }
      }
      const ignored = (b.ask === 'tight' && !msg.includes('上げ') && b.infl < up) || (b.ask === 'ease' && msg.includes('上げ'));
      b.last = msg || `日銀は政策金利${b.rate.toFixed(2)}%を据え置きました。`;
      if (msg) { L.push(msg); addNews('日銀', msg.replace(/。.*$/, '')); }
      if (ignored) L.push('日銀は政府の要望どおりには動きませんでした。日銀は政府から独立して、物価を見て決めます。');
    }
  }
  if (unlocked('diplo')) {
    const d = diplo();
    if (d.boost > 0) d.boost--;
    d.trust += (50 - d.trust) * 0.02;
    if (srng() < 0.01) {
      const hit = d.defense < DEF_BASE ? 3 : d.defense >= 9.5 ? 0.5 : 1.5;
      allBump(-hit); bump('old', -hit * 0.5);
      L.push(`外交: 近くの海域で国際的な緊張が高まりました。${d.defense < DEF_BASE ? '防衛費を減らしているため、不安の声が大きくなっています。' : d.defense >= 9.5 ? '防衛の備えがあるため、落ち着いた受け止めです。' : ''}`);
      addNews('外交', '近くの海域で緊張。政府が警戒を強める');
    }
  }
}

/** 年度はじめ(4月)に呼ぶ: 開放のお知らせと、年1回の評価 */
export function stagesNewYear(): string[] {
  const out: string[] = [];
  for (const s of STAGE_LIST) if (S.year === s.year) {
    out.push(`新しい政策が開放されました: ${s.name}。${s.summary}「今月の設定」から使えます。`);
    addNews('政治', `新しい政策分野「${s.name}」が始まる`);
  }
  if (unlocked('env') && S.year > stageDef('env').year) {
    const e = env();
    if (e.co2 <= 90) { bump('young', 2); out.push('環境: 温室効果ガスの削減が国際的に評価されました。若い世代の満足度が上がりました。'); }
    else if (e.level === 0) { bump('young', -1); out.push('環境: 脱炭素の目標がないことに、若い世代から不満の声が出ています。'); }
  }
  if (unlocked('diplo') && S.year > stageDef('diplo').year) {
    const d = diplo();
    if (d.trust >= 70 && d.deals < 3) { d.deals++; d.trust -= 10; out.push('外交: 国際的な信頼が高まり、新しい貿易協定を結びました。経済の伸びがずっと少し上がります。'); addNews('外交', '新しい貿易協定に合意'); }
  }
  return out;
}
