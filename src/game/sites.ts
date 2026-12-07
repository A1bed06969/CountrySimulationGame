// 収集マップ(フェーズ2): 世界遺産などを「調査」で発見し、予算をつけて「保護」する。
import landmarksJson from '../data/landmarks.json';
import { S, rng } from './core';
import { PREF } from '../data/prefectures';
import type { Source, Status } from './culture';
import { cultureBoost, hiredIn } from './experts';

export type Rarity = 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
export interface Landmark {
  id: string; prefId: number; alsoPrefIds: number[]; name: string; kind: 'worldHeritage' | 'shrine' | 'temple' | 'landmark';
  heritageType?: 'cultural' | 'natural'; registeredYear?: number; spot: string;
  lat: number; lon: number; xy: [number, number]; offMap: boolean; rarity: Rarity; source: Source; status: Status;
}
export type SiteState = 'found' | 'protected';

export const LANDMARKS = landmarksJson as Landmark[];
export const RARITIES: Rarity[] = ['COMMON', 'UNCOMMON', 'RARE', 'EPIC', 'LEGENDARY'];
export const RARITY_INFO: Record<Rarity, { stars: number; label: string; weight: number }> = {
  COMMON: { stars: 1, label: 'よく見つかる', weight: 10 },
  UNCOMMON: { stars: 2, label: 'ときどき見つかる', weight: 6 },
  RARE: { stars: 3, label: 'めずらしい', weight: 4 },
  EPIC: { stars: 4, label: 'とてもめずらしい', weight: 2 },
  LEGENDARY: { stars: 5, label: '幻', weight: 1 },
};
/** 調査1回の費用(兆円、その月だけ) */
export const SURVEY_COST = 0.1;
/** 調査で何かが見つかる確率 */
export const SURVEY_CHANCE = 0.75;
/** 保護1件あたりの年間費用(兆円) */
export const PROTECT_COST = 0.05;

const st = (): Record<string, SiteState> => ((S as any).sites ||= {});
export const siteState = (id: string): SiteState | undefined => st()[id];
export const sitesOf = (prefId: number) => LANDMARKS.filter((l) => l.prefId === prefId || l.alsoPrefIds.includes(prefId));
export const foundCount = () => Object.keys(st()).length;
export const protectedIds = () => Object.entries(st()).filter(([, v]) => v === 'protected').map(([k]) => k);

/** 保護の年間費用の合計(兆円) */
export function siteCost(): number { return protectedIds().length * PROTECT_COST; }

/** 保護している遺産による、全世代の満足度の上乗せ(最大4) */
export function heritageBonus(): number { return Math.min(4, protectedIds().length * 0.5 * cultureBoost()); }

/** 県ごとの満足度の上乗せ(保護している遺産がある県) */
export function prefHeritageBonus(prefId: number): number {
  return sitesOf(prefId).filter((l) => siteState(l.id) === 'protected').length * 1.5;
}

/**
 * 調査する。県を選んでいればその地方を優先して探す。
 * 見つかれば発見済みにして返す。見つからなければ null。
 */
export function survey(prefId?: number | null): Landmark | null {
  const left = LANDMARKS.filter((l) => !siteState(l.id));
  if (!left.length) return null;
  const region = prefId ? PREF[prefId - 1].r : null;
  const inRegion = region === null ? [] : left.filter((l) => [l.prefId, ...l.alsoPrefIds].some((id) => PREF[id - 1].r === region));
  const pool = inRegion.length ? inRegion : left;
  if (rng() >= SURVEY_CHANCE + (hiredIn('archaeology') ? 0.1 : 0)) return null;
  const total = pool.reduce((a, l) => a + RARITY_INFO[l.rarity].weight, 0);
  let x = rng() * total;
  for (const l of pool) {
    x -= RARITY_INFO[l.rarity].weight;
    if (x < 0) { st()[l.id] = 'found'; return l; }
  }
  const l = pool[pool.length - 1]; st()[l.id] = 'found'; return l;
}

export function setProtected(id: string, on: boolean): void {
  if (!siteState(id)) return;
  st()[id] = on ? 'protected' : 'found';
}

export const stars = (r: Rarity) => '★'.repeat(RARITY_INFO[r].stars) + '☆'.repeat(5 - RARITY_INFO[r].stars);
