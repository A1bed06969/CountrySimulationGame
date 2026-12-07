// 詳細モード(フェーズ7)。
// かんたん: 県・産業の重点支援は0〜3段階、地方交付税は年18兆円・標準の配り方で固定。
// 詳細: 県・産業の支援を0〜10段階にし、地方交付税の総額(16〜20兆円)と配り方の方針を選べる。
// 標準の設定(18兆円・財政の弱い県に厚く)では効果0なので、30年シミュレーションは変わらない。
import { S, C } from './core';
import { PREF } from '../data/prefectures';

export const EASY_MAX = 3;
export const DETAIL_MAX = 10;
export const LOCAL_MIN = 16;
export const LOCAL_MAX = 20;

export interface LocalPolicy { id: string; name: string; summary: string; growth: number; weight: (p: { pop: number; fis: number }) => number }
/** 配り方の方針。weight は人口あたりの取り分の重み(財政力 fis は 0.2〜1.0 くらい) */
export const LOCAL_POLICIES: LocalPolicy[] = [
  { id: 'weak', name: '財政の弱い県に厚く(標準)', summary: 'いまの仕組みに近い配り方。税収の少ない県ほど多く受け取り、どこでも同じくらいの行政サービスを保ちます。', growth: 0, weight: (p) => p.pop * (1.5 - Math.min(1, p.fis)) },
  { id: 'pop', name: '人口に合わせる', summary: '人口に比例して配ります。都市の県は少し増え、地方の県は減ります。経済はわずかに伸びます。', growth: 0.02, weight: (p) => p.pop },
  { id: 'growth', name: '成長する都市に厚く', summary: '税収の多い都市の県に厚く配り、成長を後押しします。経済は伸びますが、地方の県の満足度は下がります。', growth: 0.05, weight: (p) => p.pop * (0.5 + Math.min(1, p.fis)) },
];

const st = () => S as any;
export const isDetail = () => !!st().detail;
export const maxLevel = () => (isDetail() ? DETAIL_MAX : EASY_MAX);
export const localTotal = (): number => st().localTotal ?? C.fixed.local;
export const localPolicy = (): LocalPolicy => LOCAL_POLICIES.find((p) => p.id === st().localPolicy) ?? LOCAL_POLICIES[0];
export const isStandardLocal = () => localTotal() === C.fixed.local && localPolicy().id === 'weak';

/** かんたん⇔詳細の切り替え。かんたんに戻すと、3段階を超えた支援は3にし、交付税は標準に戻す。戻した内容を返す */
export function setDetail(on: boolean): string[] {
  const notes: string[] = [];
  st().detail = on;
  if (on) return notes;
  for (const key of ['focus', 'indFocus']) {
    const f = st()[key] || {};
    for (const k of Object.keys(f)) if (f[k] > EASY_MAX) { f[k] = EASY_MAX; notes.push(key); }
  }
  if (!isStandardLocal()) { delete st().localTotal; delete st().localPolicy; notes.push('local'); }
  return [...new Set(notes)];
}
export function changeLocalTotal(d: number) {
  if (!isDetail()) return;
  st().localTotal = Math.round(Math.min(LOCAL_MAX, Math.max(LOCAL_MIN, localTotal() + d)) * 2) / 2;
}
export function setLocalPolicy(id: string) {
  if (!isDetail() || !LOCAL_POLICIES.some((p) => p.id === id)) return;
  st().localPolicy = id;
}

const shareTable = (pol: LocalPolicy, total: number) => {
  const sum = PREF.reduce((a: number, p: any) => a + pol.weight(p), 0);
  return (p: any) => (total * pol.weight(p)) / sum / p.pop; // 人口1人あたり
};
/** 県の満足度の補正: 1人あたりの交付税が標準より多い県ほど上がる(±5まで) */
export function prefLocalBonus(prefId: number): number {
  if (isStandardLocal()) return 0;
  const p = PREF[prefId - 1]; if (!p) return 0;
  const now = shareTable(localPolicy(), localTotal())(p), base = shareTable(LOCAL_POLICIES[0], C.fixed.local)(p);
  return Math.max(-5, Math.min(5, 6 * (now / base - 1)));
}
/** 全世代の満足度の補正: 総額を増やすと地方の暮らしが良くなり少し上がる(1兆円あたり0.4) */
export function localSatBonus(): number { return (localTotal() - C.fixed.local) * 0.4; }
/** 成長率の補正: 方針による上乗せ */
export function localGrowth(): number { return localPolicy().growth; }
