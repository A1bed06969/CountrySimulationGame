import { describe, it, expect, beforeEach } from 'vitest';
import * as core from '../src/game/core';
import { EXPERTS, DISCOVERIES, hire, dismiss, isHired, hiredIn, expertCost, record, surveyDiscovery, discovered, discoveryBonus } from '../src/game/experts';
import { takeAction, nextStep, newYear } from '../src/game/turn';
import { devOf } from '../src/game/industry';
import { mulberry32 } from '../src/game/random';

beforeEach(() => { core.setRng(mulberry32(11)); core.newState({ easy: true }); core.S.screen = 'month'; });
const months = (n: number, act = 'wait') => { for (let i = 0; i < n; i++) { takeAction(act); nextStep(); if (core.S.screen === 'yearend') newYear(); core.S.screen = 'month'; } };

describe('専門家', () => {
  it('人物はすべて架空として扱い、各分野に若手とベテランがいる', () => {
    for (const f of ['economy', 'medical', 'culture', 'agri', 'archaeology', 'biology']) {
      const list = EXPERTS.filter((e) => e.field === f);
      expect(list.length).toBe(2);
      expect(Math.max(...list.map((e) => e.accuracy))).toBeGreaterThan(Math.min(...list.map((e) => e.accuracy)));
    }
  });
  it('雇うと費用がかかり、同じ分野は1人まで', () => {
    const f0 = core.fixedAnnual();
    hire('ex-eco-1'); hire('ex-eco-2');
    expect(isHired('ex-eco-1')).toBe(false);
    expect(hiredIn('economy')!.id).toBe('ex-eco-2');
    expect(core.fixedAnnual()).toBeCloseTo(f0 + 0.12);
    dismiss('ex-eco-2'); expect(expertCost()).toBe(0);
  });
  it('ベテランは若手より予測がよく当たる(長く回した平均)', () => {
    const rate = (id: string, seed: number) => { core.setRng(mulberry32(seed)); core.newState({ easy: false }); core.S.screen = 'month'; hire(id); months(120); const r = record(id); return r.hit / r.total; };
    const rookie = (rate('ex-eco-1', 1) + rate('ex-eco-1', 2) + rate('ex-eco-1', 3)) / 3;
    const vet = (rate('ex-eco-2', 1) + rate('ex-eco-2', 2) + rate('ex-eco-2', 3)) / 3;
    expect(vet).toBeGreaterThan(rookie);
    expect(vet).toBeGreaterThan(0.7);
    expect(rookie).toBeLessThan(0.8);
  });
  it('農業の専門家がいると、農業が少しずつ発展する', () => {
    hire('ex-agr-1'); months(10);
    expect(devOf('agri')).toBeGreaterThan(51);
  });
  it('考古学・生物の専門家がいるときだけ発見があり、発見で満足度が少し上がる', () => {
    for (let i = 0; i < 20; i++) expect(surveyDiscovery(null)).toBeNull();
    hire('ex-arc-2'); hire('ex-bio-2');
    for (let i = 0; i < 200; i++) surveyDiscovery(null);
    expect(Object.keys(discovered()).length).toBe(DISCOVERIES.length);
    expect(discoveryBonus()).toBe(2);
  });
  it('雇わなければ30年シミュレーションに影響しない(費用0・上乗せ0)', () => {
    expect(expertCost()).toBe(0);
    expect(discoveryBonus()).toBe(0);
  });
});
