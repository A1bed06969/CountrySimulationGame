// 保存データの版と移行。保存の形を変えたら SAVE_VERSION を上げ、migrate に古い形からの変換を足す。
export const SAVE_KEY = 'kunizukuri_v1';
export const SAVE_VERSION = 8;

export function migrate(s: any): any {
  if (!s || !s.started) return null;
  const v = s.saveVersion ?? 0;
  // 0 → 1: 試作版の保存データ。形は同じなので版番号だけ付ける。
  if (v < 1) s.saveVersion = 1;
  // 1 → 2: 収集マップ(フェーズ2)の発見・保護の記録 sites を追加。
  if (v < 2) { s.sites ??= {}; s.saveVersion = 2; }
  // 2 → 3: 産業(フェーズ3)の発展度 ind と支援 indFocus を追加。
  if (v < 3) { s.ind ??= {}; s.indFocus ??= {}; s.saveVersion = 3; }
  // 3 → 4: 専門家(フェーズ4)の雇用 experts、予測 preds、発見 discoveries を追加。
  if (v < 4) { s.experts ??= {}; s.preds ??= []; s.discoveries ??= {}; s.saveVersion = 4; }
  // 4 → 5: ニュースとトレンド(フェーズ5)。trends、news、trendSeed を追加。
  if (v < 5) { s.trends ??= []; s.news ??= []; s.trendSeed ??= 20261207; s.saveVersion = 5; }
  // 5 → 6: イベント制作と国家プロジェクト(フェーズ6)。events、projects、prefEvent、evBoost、customTrends を追加。
  if (v < 6) { s.events ??= []; s.projects ??= {}; s.prefEvent ??= {}; s.evBoost ??= { left: 0, pp: 0 }; s.customTrends ??= {}; s.saveVersion = 6; }
  // 6 → 7: 詳細モード(フェーズ7)。detail を追加(地方交付税 localTotal・localPolicy は標準のとき持たない)。
  if (v < 7) { s.detail ??= false; s.saveVersion = 7; }
  // 7 → 8: 段階開放(フェーズ8)。env・space・health・boj・diplo・stageSeed は使うときに作るので、版だけ上げる。
  if (v < 8) { s.saveVersion = 8; }
  return s;
}
