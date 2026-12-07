import { describe, it, expect, beforeEach } from 'vitest';
import * as core from '../src/game/core';
import { LANDMARKS, survey, setProtected, siteState, siteCost, heritageBonus, foundCount, PROTECT_COST } from '../src/game/sites';
import { takeAction } from '../src/game/turn';
import { mulberry32 } from '../src/game/random';

beforeEach(() => { core.newState({ easy: true }); core.S.screen = 'month'; core.setRng(mulberry32(1)); });

describe('収集マップ', () => {
  it('日本の世界遺産27件が、出典付きで地図の範囲内にある', () => {
    expect(LANDMARKS.length).toBe(27);
    for (const l of LANDMARKS) {
      expect(l.status).toBe('verified');
      expect(l.xy[0]).toBeGreaterThanOrEqual(0); expect(l.xy[0]).toBeLessThanOrEqual(501);
      expect(l.xy[1]).toBeGreaterThanOrEqual(0); expect(l.xy[1]).toBeLessThanOrEqual(440);
    }
  });
  it('調査を続けると、いずれすべて見つかる', () => {
    for (let i = 0; i < 300 && foundCount() < LANDMARKS.length; i++) survey(null);
    expect(foundCount()).toBe(LANDMARKS.length);
    expect(survey(null)).toBeNull();
  });
  it('県を選んで調査すると、その地方の文化財が先に見つかる', () => {
    const f = [] as string[];
    for (let i = 0; i < 20; i++) { const l = survey(26); if (l) f.push(l.id); } // 京都 → 近畿
    const kinki = new Set(['wh-01', 'wh-02', 'wh-05', 'wh-09', 'wh-12', 'wh-23', 'wh-27']);
    expect(f.slice(0, 7).every((id) => kinki.has(id))).toBe(true);
  });
  it('保護すると、年間費用と満足度の上乗せが増える', () => {
    const l = survey(null) ?? survey(null)!;
    const f0 = core.fixedAnnual();
    setProtected(l.id, true);
    expect(siteState(l.id)).toBe('protected');
    expect(siteCost()).toBeCloseTo(PROTECT_COST);
    expect(core.fixedAnnual()).toBeCloseTo(f0 + PROTECT_COST);
    expect(heritageBonus()).toBeGreaterThan(0);
  });
  it('見つけていないものは保護できない', () => {
    setProtected('wh-13', true);
    expect(siteState('wh-13')).toBeUndefined();
  });
  it('毎月の一手「調査」は0.1兆円かかる', () => {
    const d0 = core.S.debt;
    takeAction('survey');
    expect(core.S.last.info.spendM).toBeGreaterThan(0);
    expect(core.S.debt).toBeGreaterThan(d0);
  });
});
