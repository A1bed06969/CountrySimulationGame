// ニュースとトレンド(フェーズ5)。
// トレンドは「発生→拡大→ピーク→成熟→衰退」と流れる。乱数はメインの rng() と別の流れ(状態に保存したシード)を使うので、
// トレンドが出ても既存の計算の乱数の順番は変わらない。トレンドの効果は、その産業を支援しているときだけ効く。
import data from '../data/trends.json';
import { S, bump, C } from './core';
import { INDUSTRIES, isUnlocked, indFocusOf } from './industry';
import { eventsInMonth } from './culture';
import { PREF } from '../data/prefectures';

export interface Stage { id: string; name: string; months: number; strength: number }
export interface TrendDef { id: string; name: string; industry: string; gen: 'young' | 'work' | 'old'; summary: string }
export interface ActiveTrend { id: string; stage: number; left: number; boosted?: boolean; startT: number; made?: boolean }
export interface News { y: number; m: number; cat: string; text: string }

export const STAGES = data.stages as Stage[];
export const TRENDS = data.trends as TrendDef[];
export const BOOST_COST = 0.2;

const st = () => S as any;
export const activeTrends = (): ActiveTrend[] => (st().trends ||= []);
export const newsList = (): News[] => (st().news ||= []);
/** イベントやプロジェクトから生まれたブーム(状態に保存する) */
export const customTrends = (): Record<string, TrendDef> => (st().customTrends ||= {});
export const trendDef = (id: string): TrendDef => TRENDS.find((t) => t.id === id) ?? customTrends()[id];
export const strengthOf = (a: ActiveTrend) => STAGES[a.stage].strength;

/** トレンド用の乱数(状態に保存。メインの rng とは別) */
function trng(): number {
  let a = (st().trendSeed ??= 20261207) | 0;
  a = (a + 0x6d2b79f5) | 0; st().trendSeed = a;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function addNews(cat: string, text: string) {
  const n = newsList(); n.push({ y: S.year, m: S.month, cat, text });
  while (n.length > 120) n.shift();
}

/** 支援している産業にトレンドが来ていれば、発展の伸びが増える倍率(1〜1.5) */
export function trendMultiplier(industryId: string): number {
  const a = activeTrends().filter((x) => trendDef(x.id).industry === industryId);
  return 1 + Math.min(0.5, a.reduce((s, x) => s + strengthOf(x) * 0.5, 0));
}

/** いちばん勢いのあるトレンド */
export function topTrend(): ActiveTrend | undefined {
  return activeTrends().slice().sort((a, b) => strengthOf(b) - strengthOf(a))[0];
}

/** イベントやプロジェクトから新しいブームを起こす。「拡大」から始まる。同じ名前のブームが続いていれば勢いをピークに戻す */
export function startBoom(name: string, industry: string, gen: TrendDef['gen'], summary: string): ActiveTrend {
  const list = activeTrends();
  const same = list.find((a) => trendDef(a.id)?.name === name);
  if (same) { if (same.stage !== 2) { same.stage = 2; same.left = STAGES[2].months; } return same; }
  const id = `boom-${S.t}-${Object.keys(customTrends()).length}`;
  customTrends()[id] = { id, name, industry, gen, summary };
  const a: ActiveTrend = { id, stage: 1, left: STAGES[1].months, startT: S.t, made: true };
  list.push(a);
  addNews('トレンド', `新しいブーム「${name}」が生まれました。${summary}`);
  return a;
}

/** 一手「流行を後押しする」: いちばん勢いのあるトレンドのピークを3か月のばし、関係する産業と世代に少し効く */
export function boostTrend(L: string[]): boolean {
  const a = topTrend(); if (!a) return false;
  const d = trendDef(a.id);
  if (a.stage <= 2) { a.stage = 2; a.left += 3; } else { a.stage = 2; a.left = 3; }
  a.boosted = true;
  const ind = (st().ind ||= {}); ind[d.industry] = Math.min(100, (ind[d.industry] ?? 50) + 3);
  bump(d.gen, 2);
  const iname = INDUSTRIES.find((i) => i.id === d.industry)!.name;
  L.push(`「${d.name}」のブームを後押ししました。ピークが3か月のび、${iname}が発展し、${C.gen[d.gen]}の満足度が少し上がりました。`);
  addNews('トレンド', `政府が「${d.name}」を後押し。ブームは続く見込み`);
  return true;
}

/** 月末に呼ぶ: トレンドを進め、ニュースを作る */
export function trendsMonth(L: string[], info: { growth: number; govChanged: boolean; shockStarted: string | null }) {
  // 季節のニュースを最初に積む(新しい順の表示では、流行・経済・発見が上に来る)
  const next = (S.month % 12) + 1;
  // 季節のニュースは月に1件(来月の行事から順番に選ぶ。乱数は使わない)
  const ev = eventsInMonth(next).filter((e) => e.status === 'verified');
  if (ev.length) { const e = ev[(S.year * 7) % ev.length]; addNews('季節', `来月は${PREF[e.prefId - 1].n}で「${e.name}」`); }
  // トレンドを進める
  const list = activeTrends();
  for (const a of list.slice()) {
    a.left--;
    if (a.left > 0) continue;
    if (a.stage >= STAGES.length - 1) { list.splice(list.indexOf(a), 1); addNews('トレンド', `「${trendDef(a.id).name}」のブームが落ち着きました`); if (a.made) delete customTrends()[a.id]; continue; }
    a.stage++; a.left = STAGES[a.stage].months + (trng() < 0.5 ? 0 : 1);
    const d = trendDef(a.id);
    if (STAGES[a.stage].id === 'peak') addNews('トレンド', `「${d.name}」がブームの頂点に。${d.summary}`);
    else if (STAGES[a.stage].id === 'grow') addNews('トレンド', `「${d.name}」の人気が広がっています`);
  }
  // 新しいトレンドの発生(同時に3つまで。解放ずみの産業に関係するものだけ)
  if (list.filter((a) => !a.made).length < 3 && trng() < 0.25) {
    const cand = TRENDS.filter((t) => !list.some((a) => a.id === t.id) && isUnlocked(INDUSTRIES.find((i) => i.id === t.industry)!));
    if (cand.length) {
      const t = cand[Math.floor(trng() * cand.length)];
      list.push({ id: t.id, stage: 0, left: STAGES[0].months, startT: S.t });
      addNews('トレンド', `新しい流行のきざし:「${t.name}」。${t.summary}`);
      if (indFocusOf(t.industry)) L.push(`「${t.name}」の流行が始まりました。支援している産業に追い風です。`);
    }
  }
  // そのほかのニュース
  if (info.shockStarted) addNews('経済', info.shockStarted);
  if (info.govChanged) addNews('政治', '政権交代。新しい政権が予算の方針を見直す');
  if (S.month % 3 === 0) addNews('経済', info.growth > 1 ? '景気は堅調。企業の業績も上向き' : info.growth > 0 ? '景気はゆるやかに回復' : '景気に足踏み。消費が伸び悩む');
  for (const l of L) {
    if (/を見つけました|を発見しました/.test(l)) addNews('発見', l.replace(/。.*$/, ''));
    else if (/新しい職業/.test(l)) addNews('産業', l.replace(/(。|\(職業図鑑に登録\)).*$/, ''));
  }
}

/** 今月のニュース(新しい順) */
export const latestNews = (n = 5) => newsList().slice(-n).reverse();
export const genName = (g: string) => (C as any).gen[g];
