// 県の文化データ(名物・特産品・伝統工芸・行事・歴史)を引くための関数。
import specialtiesJson from '../data/specialties.json';
import craftsJson from '../data/crafts.json';
import eventsJson from '../data/events.json';
import historyJson from '../data/history.json';

export type Status = 'draft' | 'verified';
export interface Source { title: string; url: string; asOf: string }
interface Fact { id: string; prefId: number; name?: string; source: Source; status: Status }
export interface Specialty extends Fact { name: string; kind: 'food' | 'agri'; gi: number | null; season: [number, number] | null; seasonStatus?: Status }
export interface Craft extends Fact { name: string; alsoPrefIds: number[]; designated: 'national'; designatedOn: string | null }
export interface CultureEvent extends Fact { name: string; kind: string; months: number[]; monthStatus: Status; monthSource?: Source; heritage: string | null; aka?: string[]; createdBy: 'builtin' | 'player' }
export interface HistoryItem extends Fact { era: string; title: string; summary: string }

export const SPECIALTIES = specialtiesJson as Specialty[];
export const CRAFTS = craftsJson as Craft[];
export const EVENTS = eventsJson as CultureEvent[];
export const HISTORY = historyJson as HistoryItem[];

/** 月 m が a月〜b月(年をまたいでもよい)に入るか */
export const inSeason = (m: number, a: number, b: number) => (a <= b ? m >= a && m <= b : m >= a || m <= b);

export const specialtiesOf = (prefId: number) => SPECIALTIES.filter((s) => s.prefId === prefId);
export const craftsOf = (prefId: number) => CRAFTS.filter((c) => c.prefId === prefId || c.alsoPrefIds.includes(prefId));
export const eventsOf = (prefId: number) => EVENTS.filter((e) => e.prefId === prefId);
export const historyOf = (prefId: number) => HISTORY.filter((h) => h.prefId === prefId);

/** その月に旬の特産品 */
export const inSeasonOf = (prefId: number, m: number) =>
  specialtiesOf(prefId).filter((s) => s.season && inSeason(m, s.season[0], s.season[1]));

/** その月の行事(県を指定しなければ全国) */
export const eventsInMonth = (m: number, prefId?: number) =>
  (prefId ? eventsOf(prefId) : EVENTS).filter((e) => e.months.includes(m));

/** 次に来る行事(今月を含まない) */
export function nextEvent(prefId: number, m: number): { event: CultureEvent; month: number } | null {
  let best: { event: CultureEvent; month: number; d: number } | null = null;
  for (const e of eventsOf(prefId))
    for (const em of e.months) {
      const d = (em - m + 12) % 12 || 12;
      if (!best || d < best.d) best = { event: e, month: em, d };
    }
  return best && { event: best.event, month: best.month };
}
