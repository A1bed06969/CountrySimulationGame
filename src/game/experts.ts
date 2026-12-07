// 専門家と発見(フェーズ4): 予算で専門家を雇い、毎月の予測・助言を受ける。考古学・生物の専門家は調査で発見をもたらす。
import data from '../data/experts.json';
import { S, C, GENS, rng, targets, growthWith, socialNeed, approval } from './core';
import { PREF, REGION } from '../data/prefectures';
import { RARITY_INFO, type Rarity } from './sites';
import { eventsInMonth } from './culture';

export interface Field { id: string; name: string; does: string }
export interface Expert { id: string; field: string; name: string; title: string; accuracy: number; cost: number; quote: string }
export interface Discovery { id: string; field: string; region: number; name: string; rarity: Rarity; summary: string }
export interface Prediction { expert: string; field: string; t: number; month: number; text: string; dir: 'up' | 'flat' | 'down'; base: number; result?: 'hit' | 'miss'; why?: string }

export const FIELDS = data.fields as Field[];
export const EXPERTS = data.experts as Expert[];
export const DISCOVERIES = data.discoveries as Discovery[];

const st = () => S as any;
const hiredMap = (): Record<string, { since: number }> => (st().experts ||= {});
export const isHired = (id: string) => !!hiredMap()[id];
export const hiredIn = (field: string) => EXPERTS.find((e) => e.field === field && isHired(e.id));
export const hiredList = () => EXPERTS.filter((e) => isHired(e.id));
export const discovered = (): Record<string, number> => (st().discoveries ||= {});
export const predictions = (): Prediction[] => (st().preds ||= []);

/** 雇っている期間で少しずつ腕が上がる(最大+5%) */
export function accuracyOf(e: Expert): number {
  const h = hiredMap()[e.id];
  return Math.min(0.95, e.accuracy + (h ? Math.min(0.05, (S.t - h.since) * 0.002) : 0));
}

export function hire(id: string) {
  const e = EXPERTS.find((x) => x.id === id); if (!e) return;
  const cur = hiredIn(e.field); if (cur) delete hiredMap()[cur.id]; // 同じ分野は1人まで(入れ替え)
  hiredMap()[id] = { since: S.t };
}
export function dismiss(id: string) { delete hiredMap()[id]; }

/** 専門家の年間費用(兆円) */
export function expertCost(): number { return hiredList().reduce((a, e) => a + e.cost, 0); }

/** 実績(当たり・外れの数) */
export function record(id: string) {
  const ps = predictions().filter((p) => p.expert === id && p.result);
  return { hit: ps.filter((p) => p.result === 'hit').length, total: ps.length };
}

// ---- 予測 ----
// 予測は「上がる・ほぼ横ばい・下がる」の3つ。腕(的中の目安)の分だけ正しい見立てを出し、外すときは別の答えを言う。
export type Dir = 'up' | 'flat' | 'down';
interface Measure { value: () => number; expect: () => Dir; judge: (before: number, after: number) => Dir; text: Record<Dir, string> }
const rate = () => (S.easy ? 0.10 : 0.14);
const satDir = (d: number): Dir => (d > 0.5 ? 'up' : d < -0.5 ? 'down' : 'flat');
const satJudge = (a: number, b: number): Dir => (b - a > 1 ? 'up' : b - a < -1 ? 'down' : 'flat');
const MEASURES: Record<string, Measure> = {
  economy: {
    value: () => S.gdp,
    expect: () => { const g = growthWith(S.alloc); return g > 0.3 ? 'up' : g < -0.3 ? 'down' : 'flat'; },
    judge: (a, b) => { const g = (b / a - 1) * 1200; return g > 0.3 ? 'up' : g < -0.3 ? 'down' : 'flat'; },
    text: { up: '来月、景気は上向きでしょう(GDPが伸びる)。', flat: '来月、景気はほぼ横ばいでしょう。', down: '来月、景気は下向きでしょう(GDPが縮む)。' },
  },
  medical: {
    value: () => S.sat.old,
    expect: () => satDir((targets(S.alloc).old.t - S.sat.old) * rate()),
    judge: satJudge,
    text: { up: '来月、高齢者の満足度は上がるでしょう。', flat: '来月、高齢者の満足度はあまり変わらないでしょう。', down: '来月、高齢者の満足度は下がるでしょう。' },
  },
  culture: {
    value: () => approval(S.sat),
    expect: () => { const T = targets(S.alloc); return satDir(GENS.reduce((a, k) => a + (T[k].t - S.sat[k]) * C.weights[k], 0) * rate()); },
    judge: satJudge,
    text: { up: '来月、支持率は上がるでしょう。', flat: '来月、支持率はあまり変わらないでしょう。', down: '来月、支持率は下がるでしょう。' },
  },
};

/** 助言(毎月) */
function adviceOf(field: string): string {
  const need = socialNeed();
  switch (field) {
    case 'economy': return growthWith(S.alloc) < 0.8 ? '成長が弱めです。公共投資や、産業への支援で底上げを考えましょう。' : S.debt / S.gdp > 2.2 ? '借金が重くなっています。税と支出のつり合いを見直す時期です。' : '経済は落ち着いています。教育など、長く効く投資の好機です。';
    case 'medical': return S.alloc.social < need ? `社会保障が必要額(${need.toFixed(1)}兆円)に届いていません。高齢者の不満が強まりやすい状態です。` : '社会保障は必要額を満たしています。介護の人手不足に注意しましょう。';
    case 'culture': { const ev = eventsInMonth(S.month).slice(0, 2).map((e) => e.name); return ev.length ? `今月は${ev.join('、')}などが開かれます。地域が盛り上がる時期です。` : '今月は大きな行事が少ない月です。文化財の調査や保護に目を向けてみましょう。'; }
    case 'agri': return [4, 5].includes(S.month) ? '田植えの季節です。人手と天気が勝負です。' : [9, 10].includes(S.month) ? '収穫の季節です。農産物の値段の動きに注目しましょう。' : '農業の担い手は高齢化しています。スマート農業への支援が効きます。';
    case 'archaeology': return '調査団に同行して、遺跡を探します。地図で県を選んでから調査すると、その地方を探せます。';
    case 'biology': return '調査団に同行して、新種の生き物を探します。森や海の多い地方が狙い目です。';
  }
  return '';
}

export interface Briefing { expert: Expert; advice: string; prediction?: Prediction }
/** いま出ている見立て(画面用) */
export function briefings(): Briefing[] {
  return hiredList().map((e) => ({ expert: e, advice: adviceOf(e.field), prediction: predictions().find((p) => p.expert === e.id && !p.result) }));
}

/** 月末に呼ぶ: 先月の予測の答え合わせをして、新しい予測を出す。農業の専門家は農業を少し伸ばす */
export function expertsMonth(L: string[], shockStarted: boolean) {
  for (const p of predictions().filter((x) => !x.result)) {
    const m = MEASURES[p.field]; if (!m) continue;
    const actual = m.judge(p.base, m.value());
    p.result = actual === p.dir ? 'hit' : 'miss';
    if (p.result === 'miss') p.why = shockStarted && p.field === 'economy' ? '世界経済の急な変化で、流れが変わりました。' : `実際は${actual === 'up' ? '上がりました' : actual === 'down' ? '下がりました' : 'ほぼ変わりませんでした'}。`;
    const e = EXPERTS.find((x) => x.id === p.expert);
    if (e) L.push(`${e.name}(${FIELDS.find((f) => f.id === e.field)!.name})の予測は${p.result === 'hit' ? '当たりました' : `外れました。${p.why}`}`);
  }
  const ps = predictions(); while (ps.length > 60) ps.shift();
  for (const e of hiredList()) {
    const m = MEASURES[e.field];
    if (m) {
      let dir = m.expect();
      if (rng() >= accuracyOf(e)) { const others = (['up', 'flat', 'down'] as Dir[]).filter((d) => d !== dir); dir = others[rng() < 0.5 ? 0 : 1]; } // 腕の分だけ読み違える
      ps.push({ expert: e.id, field: e.field, t: S.t, month: S.month, text: m.text[dir], dir, base: m.value() });
    }
    if (e.field === 'agri') { const d = st().ind ||= {}; d.agri = Math.min(100, (d.agri ?? 50) + 0.2); }
  }
}

/** 予測を出す分野か */
export const predicts = (field: string) => field in MEASURES;

/** 文化の専門家がいると、保護した文化財の効果が1.2倍 */
export const cultureBoost = () => (hiredIn('culture') ? 1.2 : 1);

/** 考古学・生物の専門家がいるとき、調査で発見物を探す。見つかれば返す */
export function surveyDiscovery(prefId?: number | null): Discovery | null {
  const fields = ['archaeology', 'biology'].filter((f) => hiredIn(f));
  if (!fields.length) return null;
  const left = DISCOVERIES.filter((d) => fields.includes(d.field) && !discovered()[d.id]);
  if (!left.length || rng() >= 0.5) return null; // 半分の確率で発見物の方を探す
  const region = prefId ? PREF[prefId - 1].r : null;
  const near = region === null ? [] : left.filter((d) => d.region === region);
  const pool = near.length ? near : left;
  const total = pool.reduce((a, d) => a + RARITY_INFO[d.rarity].weight, 0);
  let x = rng() * total;
  for (const d of pool) { x -= RARITY_INFO[d.rarity].weight; if (x < 0) { discovered()[d.id] = S.t; return d; } }
  const d = pool[pool.length - 1]; discovered()[d.id] = S.t; return d;
}

/** 発見物による満足度の上乗せ(1件0.2、最大2) */
export const discoveryBonus = () => Math.min(2, Object.keys(discovered()).length * 0.2);
export const regionName = (r: number) => REGION[r];
