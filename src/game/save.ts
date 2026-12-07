// 保存データの版と移行。保存の形を変えたら SAVE_VERSION を上げ、migrate に古い形からの変換を足す。
export const SAVE_KEY = 'kunizukuri_v1';
export const SAVE_VERSION = 1;

export function migrate(s: any): any {
  if (!s || !s.started) return null;
  const v = s.saveVersion ?? 0;
  // 0 → 1: 試作版の保存データ。形は同じなので版番号だけ付ける。
  if (v < 1) s.saveVersion = 1;
  return s;
}
