// イベント制作と国家プロジェクト(フェーズ6)。
// イベント: 型を選び、名前・開催県・時期・規模を決める。準備期間に費用を少しずつ払い、開催の月に効果とブームが出る。
// 国家プロジェクト: 毎年予算をつけて数年で完成。完成すると成長率・満足度がずっと上がる。途中でやめると、払った分は戻らない。
// 乱数は使わない(結果は決めた内容で決まる)。何もしなければ効果0なので、30年シミュレーションは変わらない。
import data from '../data/plans.json';
import { S, bump } from './core';
import { INDUSTRIES, isUnlocked } from './industry';
import { startBoom, addNews } from './trends';
import { PREF } from '../data/prefectures';

type Gen = 'young' | 'work' | 'old';
export interface Scale { id: string; name: string; cost: number; prepMin: number; mult: number }
export interface EventType { id: string; name: string; suffix: string; industries: string[]; gens: Record<Gen, number>; booms: string[]; summary: string }
export interface ProjectDef { id: string; name: string; years: number; perYear: number; needsPref: boolean; unlockYear: number; growth: number; sat: number; prefBonus: number; industries: Record<string, number>; gens: Record<Gen, number>; boom: string; summary: string }
export interface GameEvent { id: string; type: string; name: string; prefId: number; scale: string; prep: number; left: number; held?: { y: number; m: number } }
export interface ProjectState { prefId?: number; months: number; done?: { y: number; m: number }; cancelled?: boolean }

export const SCALES = data.scales as Scale[];
export const EVENT_TYPES = data.eventTypes as EventType[];
export const PROJECTS = data.projects as ProjectDef[];
/** 同時に準備できるイベントの数 */
export const MAX_PREP = 2;
/** 開催まで選べる最長の月数 */
export const MAX_LEAD = 36;

const st = () => S as any;
export const gameEvents = (): GameEvent[] => (st().events ||= []);
export const projects = (): Record<string, ProjectState> => (st().projects ||= {});
const prefEvent = (): Record<string, number> => (st().prefEvent ||= {});
const evBoost = (): { left: number; pp: number } => (st().evBoost ||= { left: 0, pp: 0 });

export const scaleOf = (id: string) => SCALES.find((s) => s.id === id)!;
export const typeOf = (id: string) => EVENT_TYPES.find((t) => t.id === id)!;
export const projectDef = (id: string) => PROJECTS.find((p) => p.id === id)!;
export const preparing = () => gameEvents().filter((e) => !e.held);
export const prefName = (id: number) => PREF[id - 1]?.n ?? '';
export const defaultEventName = (type: string, prefId: number) => `${prefName(prefId).replace(/[都府県]$/, '')}${typeOf(type).suffix}`;

// ---- イベント ----
export function canPlanEvent(scale: string, lead: number): string | null {
  if (preparing().length >= MAX_PREP) return `同時に準備できるイベントは${MAX_PREP}つまでです。`;
  const sc = scaleOf(scale); if (!sc) return '規模を選んでください。';
  if (lead < sc.prepMin) return `「${sc.name}」は準備に${sc.prepMin}か月以上かかります。`;
  if (lead > MAX_LEAD) return `開催は${MAX_LEAD}か月先までにしてください。`;
  return null;
}
export function planEvent(o: { type: string; name: string; prefId: number; scale: string; lead: number }): GameEvent | string {
  const why = canPlanEvent(o.scale, o.lead); if (why) return why;
  if (!typeOf(o.type) || !PREF[o.prefId - 1]) return '型と開催県を選んでください。';
  const name = (o.name || '').trim().slice(0, 24) || defaultEventName(o.type, o.prefId);
  const e: GameEvent = { id: `ev-${S.t}-${gameEvents().length}`, type: o.type, name, prefId: o.prefId, scale: o.scale, prep: o.lead, left: o.lead };
  gameEvents().push(e);
  addNews('イベント', `${prefName(o.prefId)}で「${name}」の開催が決まりました(${o.lead}か月後)`);
  return e;
}
export function cancelEvent(id: string) {
  const l = gameEvents(), i = l.findIndex((e) => e.id === id && !e.held);
  if (i >= 0) { addNews('イベント', `「${l[i].name}」の開催を取りやめました`); l.splice(i, 1); }
}
/** 開催する月(何か月後か)から、年目と月を出す */
export function whenLabel(left: number) {
  let m = S.month, y = S.year;
  for (let i = 0; i < left; i++) { m = (m % 12) + 1; if (m === 4) y++; }
  return `${y}年目${m}月`;
}
/** 準備中のイベントの年間費用(兆円)。費用を準備の月数で割って、毎月払う */
export function eventCost(): number { return preparing().reduce((a, e) => a + scaleOf(e.scale).cost / e.prep * 12, 0); }
/** 開催後しばらく続く成長の上乗せ */
export function eventGrowth(): number { const b = evBoost(); return b.left > 0 ? b.pp : 0; }
export function prefEventBonus(prefId: number): number { return prefEvent()[prefId] || 0; }
/** イベントを開いたときの効果の見込み(画面の説明用) */
export function eventPreview(type: string, scale: string) {
  const t = typeOf(type), m = scaleOf(scale).mult;
  const industries = t.industries.filter((id) => isUnlocked(INDUSTRIES.find((i) => i.id === id)!));
  return { industries, gens: Object.fromEntries(Object.entries(t.gens).map(([k, v]) => [k, v * m])) as Record<Gen, number>, dev: 4 * m, growth: 0.1 * m, months: 6, pref: 6 * m, cost: scaleOf(scale).cost };
}

function holdEvent(e: GameEvent, L: string[]) {
  const t = typeOf(e.type), p = eventPreview(e.type, e.scale);
  (Object.keys(p.gens) as Gen[]).forEach((g) => p.gens[g] && bump(g, p.gens[g]));
  const ind = (st().ind ||= {});
  for (const id of p.industries) ind[id] = Math.min(100, (ind[id] ?? 50) + p.dev);
  prefEvent()[e.prefId] = (prefEvent()[e.prefId] || 0) + p.pref;
  const b = evBoost(); b.pp = Math.max(b.left > 0 ? b.pp : 0, p.growth); b.left = p.months;
  e.held = { y: S.year, m: S.month };
  // ブーム: 型ごとの候補から、開いた回数で順番に選ぶ
  const n = gameEvents().filter((x) => x.held && x.type === e.type).length - 1;
  const boom = t.booms[n % t.booms.length];
  const gen = (Object.keys(t.gens) as Gen[]).sort((a, b) => t.gens[b] - t.gens[a])[0];
  startBoom(boom, p.industries[0] ?? t.industries[0], gen, `「${e.name}」をきっかけに広がる。`);
  const inames = p.industries.map((id) => INDUSTRIES.find((i) => i.id === id)!.name).join('・');
  L.push(`${prefName(e.prefId)}で「${e.name}」を開きました。${inames}が発展し、満足度が上がりました。新しいブーム「${boom}」が生まれました。`);
  st().history?.push(`${S.year}年目${S.month}月: ${prefName(e.prefId)}で「${e.name}」(${scaleOf(e.scale).name})を開催`);
  addNews('イベント', `「${e.name}」が${prefName(e.prefId)}で開幕。大勢の人でにぎわう`);
  const held = gameEvents().filter((x) => x.held);
  if (held.length > 30) gameEvents().splice(gameEvents().indexOf(held[0]), 1);
}

// ---- 国家プロジェクト ----
export const isProjectUnlocked = (p: ProjectDef) => S.year >= p.unlockYear;
export const projectState = (id: string) => projects()[id];
export const building = () => Object.entries(projects()).filter(([, s]) => !s.done && !s.cancelled);
export const completed = () => Object.entries(projects()).filter(([, s]) => s.done).map(([id, s]) => ({ def: projectDef(id), s }));
export function canStartProject(id: string): string | null {
  const p = projectDef(id); if (!p) return '計画がありません。';
  const s = projectState(id);
  if (s?.done) return 'もう完成しています。';
  if (s && !s.cancelled) return 'いま工事中です。';
  if (!isProjectUnlocked(p)) return `${p.unlockYear}年目から始められます。`;
  return null;
}
export function startProject(id: string, prefId?: number): string | null {
  const why = canStartProject(id); if (why) return why;
  const p = projectDef(id);
  if (p.needsPref && !PREF[(prefId ?? 0) - 1]) return '場所(県)を選んでください。';
  projects()[id] = { prefId: p.needsPref ? prefId : undefined, months: 0 };
  addNews('国家プロジェクト', `${p.needsPref ? prefName(prefId!) + 'で' : ''}「${p.name}」の工事が始まりました(${p.years}年計画)`);
  st().history?.push(`${S.year}年目${S.month}月: 国家プロジェクト「${p.name}」に着工${p.needsPref ? '(' + prefName(prefId!) + ')' : ''}`);
  return null;
}
export function cancelProject(id: string) {
  const s = projectState(id); if (!s || s.done || s.cancelled) return;
  s.cancelled = true; s.months = 0;
  addNews('国家プロジェクト', `「${projectDef(id).name}」の工事を中止しました`);
}
export const progressOf = (id: string) => { const s = projectState(id); return s ? Math.min(1, s.months / (projectDef(id).years * 12)) : 0; };
/** 工事中のプロジェクトの年間費用(兆円) */
export function projectCost(): number { return building().reduce((a, [id]) => a + projectDef(id).perYear, 0); }
/** 完成したプロジェクトによる成長率の上乗せ */
export function projectGrowth(): number { return completed().reduce((a, c) => a + c.def.growth, 0); }
/** 完成したプロジェクトによる満足度の底上げ(全世代) */
export function projectBonus(): number { return completed().reduce((a, c) => a + c.def.sat, 0); }
export function prefProjectBonus(prefId: number): number { return completed().reduce((a, c) => a + (c.s.prefId === prefId ? c.def.prefBonus : 0), 0); }

function finishProject(id: string, L: string[]) {
  const p = projectDef(id), s = projectState(id);
  s.done = { y: S.year, m: S.month };
  (Object.keys(p.gens) as Gen[]).forEach((g) => p.gens[g] && bump(g, p.gens[g]));
  const ind = (st().ind ||= {});
  for (const [k, v] of Object.entries(p.industries)) ind[k] = Math.min(100, (ind[k] ?? 50) + v);
  const where = s.prefId ? prefName(s.prefId) : '';
  const boom = p.boom.replace('{pref}', where);
  const gen = (Object.keys(p.gens) as Gen[]).sort((a, b) => p.gens[b] - p.gens[a])[0];
  startBoom(boom, Object.keys(p.industries)[0], gen, `「${p.name}」の完成で注目が集まる。`);
  const msg = `国家プロジェクト「${p.name}」が${where ? where + 'で' : ''}完成しました。経済の伸びと満足度が、これからずっと少し上がります。`;
  L.push(msg); (st().notices ||= []).push(msg);
  st().history?.push(`${S.year}年目${S.month}月: 「${p.name}」が完成`);
  addNews('国家プロジェクト', `「${p.name}」が完成。${where ? where + 'の' : ''}式典に大勢が集まる`);
}

/** 月末に呼ぶ */
export function plansMonth(L: string[]) {
  // 開催後の効果は少しずつ薄れる
  const b = evBoost(); if (b.left > 0) b.left--;
  const pe = prefEvent();
  for (const k of Object.keys(pe)) { pe[k] *= 0.9; if (pe[k] < 0.05) delete pe[k]; }
  for (const e of preparing()) { e.left--; if (e.left <= 0) holdEvent(e, L); else if (e.left === 1) L.push(`来月、${prefName(e.prefId)}で「${e.name}」が開幕します。`); }
  for (const [id, s] of building()) { s.months++; if (s.months >= projectDef(id).years * 12) finishProject(id, L); }
}
