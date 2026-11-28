import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPost, fetchRecordsByQuery } from '../../src/api';
import { RunCancelledError, __resetRunControlForTests, beginRun, endRun, requestCancel } from '../../src/runControl';

// cursor の GET は、応答が届かなくても kintone 側では読む位置が進んでいることがある。
// 自動で送り直すと次のページが返り、届かなかったページのレコードを黙って取りこぼす。
// そのため cursor の GET は送り直さず、失敗として止めて利用者に取り直してもらう（cursor は片付ける）。
describe('fetchRecordsByQuery（cursor）の失敗', () => {
  const api = vi.fn();
  beforeEach(() => {
    api.mockReset();
    (globalThis as any).kintone = { api };
  });
  afterEach(() => {
    delete (globalThis as any).kintone;
  });

  const makeRecords = (from: number, count: number) =>
    Array.from({ length: count }, (_, i) => ({ $id: { type: '__ID__', value: String(from + i) } }));
  const httpError = (status: number) => Object.assign(new Error(`HTTP status ${status}`), { status });

  it('応答の届かなかった GET を送り直さず、取りこぼしたまま成功にしない', async () => {
    api
      .mockResolvedValueOnce({ id: 'cur-1' })
      // 1 ページ目: kintone は位置を進めたが、応答が失われた（503）
      .mockRejectedValueOnce(httpError(503))
      // 送り直すと 2 ページ目が返ってしまう
      .mockResolvedValueOnce({ records: makeRecords(501, 10), next: false })
      // 片付け（DELETE）
      .mockResolvedValue({});
    await expect(fetchRecordsByQuery('/k/v1', '7', 'order by 金額 desc')).rejects.toThrow(/503/);
    const gets = api.mock.calls.filter((call) => call[1] === 'GET');
    expect(gets).toHaveLength(1);
    // 途中で止めた cursor は片付ける
    expect(api.mock.calls.some((call) => call[1] === 'DELETE' && call[0] === '/k/v1/records/cursor.json')).toBe(true);
  });
});

// cursor の作成（POST）はレコードを読むためのハンドルを作るだけで、設定にもレコードにも書き込まない。
// 書き込みに数えると、読み取りだけの操作（CSV出力・データ検査・バックアップなど）を並び順つきで中止したとき、
// 「途中まで書き込んだ内容は取り消していません」と、書き込んだかのように表示してしまう（litePanelTheme.ts の liteRun）。
describe('fetchRecordsByQuery（cursor）は書き込みに数えない', () => {
  const api = vi.fn();
  beforeEach(() => {
    api.mockReset();
    (globalThis as any).kintone = { api };
    __resetRunControlForTests();
  });
  afterEach(() => {
    delete (globalThis as any).kintone;
    __resetRunControlForTests();
  });
  const makeRecords = (from: number, count: number) =>
    Array.from({ length: count }, (_, i) => ({ $id: { type: '__ID__', value: String(from + i) } }));

  it('cursor の作成・読み取り・片付けをしても、実行中の処理の書き込みの数は 0 のまま', async () => {
    const token = beginRun();
    api.mockResolvedValueOnce({ id: 'cur-1' }).mockResolvedValueOnce({ records: makeRecords(1, 3), next: false });
    const result = await fetchRecordsByQuery('/k/v1', '7', 'order by 金額 desc');
    expect(result.mode).toBe('cursor');
    expect(token.writes).toBe(0);
    endRun(token);
  });

  it('途中で中止して cursor を片付けても、書き込みの数は 0 のまま（レコードの追加は従来どおり数える）', async () => {
    const token = beginRun();
    api.mockResolvedValueOnce({ id: 'cur-1' }).mockImplementationOnce(async () => { requestCancel(token); return { records: makeRecords(1, 500), next: true }; }).mockResolvedValue({});
    await expect(fetchRecordsByQuery('/k/v1', '7', 'order by 金額 desc')).rejects.toThrow(RunCancelledError);
    expect(api.mock.calls.some((call) => call[1] === 'DELETE')).toBe(true);
    expect(token.writes).toBe(0);
    endRun(token);
    const writer = beginRun();
    api.mockReset().mockResolvedValue({ ids: ['1'], revisions: ['1'] });
    await apiPost('/k/v1', '/records.json', { app: '7', records: [{}] }, 1);
    expect(writer.writes).toBe(1);
    endRun(writer);
  });
});
