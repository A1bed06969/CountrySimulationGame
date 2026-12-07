// 産業と職業(フェーズ3): 産業ごとの発展度、重点支援、職業の解放。
import data from '../data/industries.json';
import prefIndJson from '../data/pref-industry.json';
import { S } from './core';
import type { Source, Status } from './culture';
import { trendMultiplier } from './trends';
import { maxLevel } from './detail';

export interface Industry { id: string; name: string; group: 1 | 2 | 3 | 4; growthWeight: number; unlockYear: number; summary: string }
export interface Job { id: string; industry: string; name: string; unlockAt: number; summary: string }
export interface PrefIndustry { id: string; prefId: number; shares: [number, number, number]; main: string; source: Source; status: Status }

export const INDUSTRIES = data.industries as Industry[];
export const JOBS = data.jobs as Job[];
export const PREF_INDUSTRY = prefIndJson as unknown as PrefIndustry[];
export const GROUP_NAME: Record<number, string> = { 1: '第1次産業', 2: '第2次産業', 3: '第3次産業', 4: '先端産業' };

/** 発展度の基準(はじめはすべてこの値) */
export const DEV_BASE = 50;
/** 支援1段階あたりの年間費用(兆円) */
export const IND_FOCUS_COST = 0.25;
/** 支援1段階あたり、毎月の発展度の伸び */
const DEV_PER_LEVEL = 0.6;

const devs = (): Record<string, number> => ((S as any).ind ||= {});
const focus = (): Record<string, number> => ((S as any).indFocus ||= {});

export const devOf = (id: string) => devs()[id] ?? DEV_BASE;
export const indFocusOf = (id: string) => focus()[id] || 0;
export const isUnlocked = (i: Industry) => S.year >= i.unlockYear;
export const unlockedIndustries = () => INDUSTRIES.filter(isUnlocked);

export function changeIndFocus(id: string, d: number) {
  const i = INDUSTRIES.find((x) => x.id === id);
  if (!i || !isUnlocked(i)) return;
  const v = Math.max(0, Math.min(maxLevel(), indFocusOf(id) + d));
  if (v) focus()[id] = v; else delete focus()[id];
}

/** 産業支援の年間費用の合計(兆円) */
export function industryCost(): number { return Object.values(focus()).reduce((a, l) => a + l * IND_FOCUS_COST, 0); }

/** 産業の発展による成長率の上乗せ(%ポイント)。すべて基準(50)なら0 */
export function industryGrowth(): number {
  return INDUSTRIES.reduce((a, i) => a + i.growthWeight * ((devOf(i.id) - DEV_BASE) / DEV_BASE) * 0.8, 0);
}

/** 県の産業構成による満足度の補正。発展した産業の割合が大きい県ほど上がる */
export function prefIndustryBonus(prefId: number): number {
  const pi = PREF_INDUSTRY.find((p) => p.prefId === prefId);
  if (!pi) return 0;
  const byGroup = [0, 0, 0, 0, 0];
  const wsum = [0, 0, 0, 0, 0];
  for (const i of INDUSTRIES) { byGroup[i.group] += i.growthWeight * (devOf(i.id) - DEV_BASE) / DEV_BASE; wsum[i.group] += i.growthWeight; }
  const g = (k: number) => (wsum[k] ? byGroup[k] / wsum[k] : 0);
  const adv = g(4) * (pi.shares[1] + pi.shares[2]) / 100 * 0.3; // 先端産業は2次・3次の多い県に少し効く
  return 8 * (g(1) * pi.shares[0] + g(2) * pi.shares[1] + g(3) * pi.shares[2]) / 100 + 8 * adv;
}

/** 月末の更新。支援している産業は伸び、支援をやめた産業は基準へゆっくり戻る */
export function industryMonth(L: string[]) {
  const st = S as any;
  if (!st.indKnown) st.indKnown = Object.fromEntries(unlockedIndustries().map((i) => [i.id, 1]));
  for (const i of unlockedIndustries()) if (!st.indKnown[i.id]) {
    st.indKnown[i.id] = 1;
    L.push(`新しい産業「${i.name}」が育てられるようになりました。今月の設定「産業への重点支援」から支援できます。`);
  }
  const seen = (st.jobsSeen ||= Object.fromEntries(unlockedJobs().map((j) => [j.id, 1])));
  const before = new Set(Object.keys(seen));
  for (const i of INDUSTRIES) {
    const lv = indFocusOf(i.id), d = devOf(i.id);
    if (lv && isUnlocked(i)) devs()[i.id] = Math.min(100, d + DEV_PER_LEVEL * lv * trendMultiplier(i.id));
    else if (d > DEV_BASE) devs()[i.id] = Math.max(DEV_BASE, d - 0.1);
  }
  const fresh = unlockedJobs().filter((j) => !before.has(j.id));
  for (const j of fresh) { seen[j.id] = 1; L.push(`新しい職業「${j.name}」が生まれました(職業図鑑に登録)。`); }
}

/** いま見られる職業(産業が解放され、発展度が条件を満たすもの) */
export function unlockedJobs(): Job[] {
  return JOBS.filter((j) => { const i = INDUSTRIES.find((x) => x.id === j.industry)!; return isUnlocked(i) && (j.unlockAt === 0 || devOf(i.id) >= j.unlockAt); });
}
