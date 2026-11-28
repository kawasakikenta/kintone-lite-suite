import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { downloadBlob, kusConfirm } from '../../src/utils';
import { RunCancelledError, __resetRunControlForTests, beginRun, requestCancel } from '../../src/runControl';
import { readZipEntries } from '../../src/archive/zip-read';
import { base64ToBytes } from '../../src/reflect/customizeFiles';
import {
  buildJsConfigBackup, buildJsConfigBackupIndexMarkdown, readJsConfigBackupMeta, JS_CONFIG_BACKUP_KIND, JS_CONFIG_BACKUP_NOTICE, type JsConfigBackupSetManifest
} from '../../src/tabs/jsconfig-backup';
import { CUSTOMIZE_BODY_SENSITIVE_NOTE } from '../../src/constants';
import {
  describeJsConfigMultiBackup, runApplyJsConfigMultiStandalone, runApplyJsConfigStandalone, type JsConfigFileSource
} from '../../src/tabs/jsconfig-standalone';

// 反映前の保存はブラウザのダウンロード（downloadBlob）で保存する。ここでは保存したファイル名と中身を記録する。
vi.mock('../../src/utils', async original => ({ ...await original<typeof import('../../src/utils')>(), kusConfirm: vi.fn(), downloadBlob: vi.fn() }));

// JS/CSS 設定の反映前の保存: 反映の書き込みの前に、反映先の今の設定（customize.json）を FILE 形式のファイルの本体ごと保存する。
// 反映先 1 件なら JSON 1 つ、複数の反映先なら反映先ごとの JSON を ZIP 1 つにまとめる。保存した JSON を読み込むと、取得元が分からなくても戻せる。

type Call = { seq: number; method: string; url: string; body?: any };
let seq: number;
let calls: Call[];
let storedFiles: Record<string, string>;
let currentByApp: Record<string, any>;
let revisions: Record<string, string>;
let uploadCounter: number;
let getFileFail: Record<string, number>;
let getFail: Record<string, Error>;
let fileGetHook: (fileKey: string) => void;
let putHook: (app: string, body: any) => Promise<any> | any;
let saved: Array<{ seq: number; name: string; blob: Blob }>;

const key = (app: string, guest = '') => `${guest}/${app}`;
const fileItem = (fileKey: string, name: string) => ({ type: 'FILE', file: { fileKey, name, contentType: 'text/javascript', size: '10' } });
const urlItem = (url: string) => ({ type: 'URL', url });
const emptyCurrent = () => ({ scope: 'ALL', desktop: { js: [], css: [] }, mobile: { js: [], css: [] } });
const source = (): JsConfigFileSource => ({ guestId: '', label: 'App 12 / 本番', knownFileKeys: ['src-a'] });
const setApp = (app: string, current: any, revision = '5', guest = '') => { currentByApp[key(app, guest)] = current; revisions[key(app, guest)] = revision; };

beforeEach(() => {
  vi.clearAllMocks();
  __resetRunControlForTests();
  seq = 0;
  calls = [];
  storedFiles = { 'src-a': 'console.log("a");', 'tgt-old': 'console.log("old");', 'tgt-keep': '.keep{color:red}', 'g-y': 'console.log("guest");' };
  currentByApp = {};
  revisions = {};
  uploadCounter = 0;
  getFileFail = {};
  getFail = {};
  fileGetHook = () => {};
  putHook = (app, body) => ({ revision: String(Number(revisions[app]) + 1), body });
  saved = [];
  for (const name of Object.keys(fileNames)) delete fileNames[name];
  vi.mocked(kusConfirm).mockReturnValue(true);
  vi.mocked(downloadBlob).mockImplementation((name: string, blob: Blob) => { saved.push({ seq: ++seq, name, blob }); });
  const api = vi.fn(async (url: string, method: string, body: any) => {
    const guest = /\/guest\/(\d+)\//.exec(url)?.[1] || '';
    const app = String(body.app);
    calls.push({ seq: ++seq, method, url, body });
    if (method === 'GET') {
      if (getFail[key(app, guest)]) throw getFail[key(app, guest)];
      return { revision: revisions[key(app, guest)], ...(currentByApp[key(app, guest)] || emptyCurrent()) };
    }
    return putHook(key(app, guest), body);
  });
  vi.stubGlobal('kintone', { api: Object.assign(api, { url: (p: string) => p }), getRequestToken: () => 'token' });
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: any) => {
    if (init?.method === 'POST') {
      const file = (init.body as FormData).get('file') as File;
      calls.push({ seq: ++seq, method: 'POST', url, body: { name: file.name } });
      const fileKey = `up-${++uploadCounter}`;
      storedFiles[fileKey] = await file.text();
      fileNames[fileKey] = file.name;
      return new Response(JSON.stringify({ fileKey }), { status: 200 });
    }
    const fileKey = decodeURIComponent(String(url).split('fileKey=')[1] || '');
    calls.push({ seq: ++seq, method: 'FILE-GET', url });
    fileGetHook(fileKey);
    if (getFileFail[fileKey]) return new Response('{}', { status: getFileFail[fileKey] });
    if (storedFiles[fileKey] === undefined) return new Response('{}', { status: 404 });
    return new Response(new Blob([storedFiles[fileKey]], { type: 'text/javascript' }), { status: 200 });
  }));
});
afterEach(() => vi.unstubAllGlobals());

const puts = () => calls.filter(c => c.method === 'PUT');
const posts = () => calls.filter(c => c.method === 'POST');
const fileGets = (fileKey?: string) => calls.filter(c => c.method === 'FILE-GET' && (!fileKey || c.url.endsWith(`fileKey=${fileKey}`)));
const savedJson = async (index = 0) => JSON.parse(await saved[index].blob.text());
/** kintone と同じく、PUT の内容で反映先の設定を置き換える（外れたファイルは設定から無くなる）。ファイル名はアップロードした名前・元の名前を引き継ぐ。 */
const fileNames: Record<string, string> = {};
const statefulPut = (appKey: string, body: any) => {
  const prev = currentByApp[appKey] || emptyCurrent();
  for (const platform of ['desktop', 'mobile']) for (const kind of ['js', 'css']) for (const item of prev[platform]?.[kind] || []) if (item.type === 'FILE') fileNames[item.file.fileKey] = item.file.name;
  const next: any = { scope: body.scope || prev.scope, desktop: {}, mobile: {} };
  for (const platform of ['desktop', 'mobile']) for (const kind of ['js', 'css']) {
    next[platform][kind] = (body[platform]?.[kind] || []).map((item: any) => item.type === 'FILE' ? fileItem(item.file.fileKey, fileNames[item.file.fileKey] || item.file.fileKey) : { ...item });
  }
  currentByApp[appKey] = next;
  revisions[appKey] = String(Number(revisions[appKey]) + 1);
  return { revision: revisions[appKey] };
};
const bodyOf = (item: any) => new TextDecoder().decode(base64ToBytes(item.file._content.base64));
const confirmTexts = () => vi.mocked(kusConfirm).mock.calls.map(call => String(call[0]));

describe('反映先が 1 件: 反映の前に、反映先の今の設定をファイルの本体ごと JSON 1 つに保存する', () => {
  // 反映先 App 5: PC JS に old.js（この反映で外れる）と URL、モバイル CSS に keep.css（同じ枠にそのまま残す）
  const target = () => ({ scope: 'ADMIN', desktop: { js: [fileItem('tgt-old', 'old.js'), urlItem('https://example.test/lib.js')], css: [] }, mobile: { js: [], css: [fileItem('tgt-keep', 'keep.css')] } });
  // 反映する内容: 取得元の a.js（アップロード）と、反映先の keep.css（同じ枠のキー）
  const json = JSON.stringify({ scope: 'ALL', desktop: { js: [fileItem('src-a', 'a.js')], css: [] }, mobile: { js: [], css: [fileItem('tgt-keep', 'keep.css')] } });

  it('保存してから書き込む（アップロード・PUT より前）。JSON にはファイルの本体・revision・説明・取扱注意が入る', async () => {
    setApp('5', target(), '9');
    const status = vi.fn(), logs = vi.fn();
    await runApplyJsConfigStandalone({ targetAppId: '5', jsonText: json, fileSource: source() }, status, logs);

    expect(saved).toHaveLength(1);
    expect(saved[0].name).toMatch(/^JS_CSS設定_反映前_app5_プレビュー_\d{8}_\d{6}\.json$/);
    // 保存は最初の書き込み（アップロード）より前
    expect(saved[0].seq).toBeLessThan(posts()[0].seq);
    expect(saved[0].seq).toBeLessThan(puts()[0].seq);
    // 確認のために取得した本体は、保存のために取得し直さない
    expect(fileGets('tgt-old')).toHaveLength(1);
    expect(fileGets('tgt-keep')).toHaveLength(1);

    const backup = await savedJson();
    expect(Object.keys(backup)[0]).toBe('_backup');
    expect(backup._backup).toMatchObject({
      kind: JS_CONFIG_BACKUP_KIND, version: 1, revision: '9',
      target: { appId: '5', guestId: '', environment: 'preview' },
      counts: { entries: 3, files: 2, savedFiles: 2, urls: 1 },
      unavailableFiles: []
    });
    expect(backup._backup.notice).toMatch(/^取扱注意: JS\/CSSファイルの本文を含みます/);
    expect(backup._backup.howToRestore).toContain('「ファイル読込」');
    expect(backup.revision).toBe('9');
    expect(backup.scope).toBe('ADMIN');
    expect(backup.desktop.js[0].file).toMatchObject({ fileKey: 'tgt-old', name: 'old.js' });
    expect(bodyOf(backup.desktop.js[0])).toBe('console.log("old");');
    expect(backup.desktop.js[1]).toEqual(urlItem('https://example.test/lib.js'));
    expect(bodyOf(backup.mobile.css[0])).toBe('.keep{color:red}');

    // 最終確認に保存することとファイル名、結果に保存したファイル名・戻し方・取扱注意
    expect(confirmTexts()).toHaveLength(1);
    expect(confirmTexts()[0]).toContain(`反映前の設定を保存します: ${saved[0].name}（反映先の今の JS/CSS 3件・FILE 2件の本体を含む`);
    const log = String(logs.mock.calls[0][0]);
    expect(log).toContain(`反映前の設定を保存しました: ${saved[0].name}`);
    expect(log).toContain('戻し方: このファイルを「JSONの読込・整形・保存」の「ファイル読込」で読み込み、「反映先プレビューへ反映」で App 5 へ反映します。');
    expect(log).toContain('取扱注意:');
    expect(status).toHaveBeenLastCalledWith('反映先プレビューへ JS/CSS 設定を反映しました（反映前の設定を保存しました）');
  });

  it('最終確認で「キャンセル」なら、保存も書き込みもしない', async () => {
    setApp('5', target());
    vi.mocked(kusConfirm).mockReturnValue(false);
    await runApplyJsConfigStandalone({ targetAppId: '5', jsonText: json, fileSource: source() }, vi.fn(), vi.fn());
    expect(saved).toEqual([]);
    expect(posts()).toEqual([]);
    expect(puts()).toEqual([]);
  });

  it('ファイルが無い反映先（URL だけ・空）でも、今の一覧を保存する', async () => {
    setApp('5', { ...emptyCurrent(), desktop: { js: [urlItem('https://example.test/old.js')], css: [] } });
    await runApplyJsConfigStandalone({ targetAppId: '5', jsonText: JSON.stringify({ desktop: { js: [urlItem('https://example.test/new.js')], css: [] } }), skipConfirm: true }, vi.fn(), vi.fn());
    const backup = await savedJson();
    expect(backup.desktop.js).toEqual([urlItem('https://example.test/old.js')]);
    expect(backup._backup.counts).toEqual({ entries: 1, files: 0, savedFiles: 0, urls: 1 });
    expect(fileGets()).toEqual([]);
  });

  it('本体を取得できないファイルがあれば、書き込む前に止めて選ばせる（キャンセルなら保存も書き込みもしない）', async () => {
    setApp('5', target());
    getFileFail = { 'tgt-old': 404, 'tgt-keep': 403 };
    vi.mocked(kusConfirm).mockReturnValue(false);
    const status = vi.fn();
    await runApplyJsConfigStandalone({ targetAppId: '5', jsonText: json, fileSource: source() }, status, vi.fn());
    expect(confirmTexts()).toHaveLength(1);
    const text = confirmTexts()[0];
    expect(text).toContain('反映前の設定を保存するために、JS/CSS ファイル 2件の本体を取得しようとしましたが、取得できませんでした。');
    expect(text).toMatch(/・PC JS: old\.js（[^）]*404[^）]*）+: この反映で外れるため、反映後は取り出せなくなります/);
    expect(text).toMatch(/・モバイル CSS: keep\.css（[^）]*403[^）]*）+: 反映後も反映先に残ります/);
    expect(text).toContain('この反映で外れる 1件は、保存したファイルからも戻せません（名前だけを保存します）。');
    expect(text).toContain('それでも反映しますか？');
    expect(saved).toEqual([]);
    expect(posts()).toEqual([]);
    expect(puts()).toEqual([]);
    expect(String(status.mock.calls.at(-1)?.[0])).toMatch(/キャンセルしました.*保存も書き込みもしていません/);
  });

  it('本体を取得できないファイルがあっても、選べば名前だけを保存して反映する', async () => {
    setApp('5', target());
    getFileFail = { 'tgt-old': 404 };
    await runApplyJsConfigStandalone({ targetAppId: '5', jsonText: json, fileSource: source() }, vi.fn(), vi.fn());
    expect(confirmTexts()).toHaveLength(2);
    expect(confirmTexts()[0]).toContain('取得できませんでした');
    expect(confirmTexts()[1]).toContain('本体を取得できなかった 1件は名前だけを保存します');
    const backup = await savedJson();
    expect(backup.desktop.js[0].file._content).toBeUndefined();
    expect(backup.desktop.js[0].file._contentUnavailable).toMatch(/404/);
    expect(backup._backup.unavailableFiles).toEqual([expect.objectContaining({ name: 'old.js', slots: ['PC JS'], removedByApply: true })]);
    expect(backup._backup.counts.savedFiles).toBe(1);
    expect(puts()).toHaveLength(1);
  });

  it('確認を省く呼び出しでは、取得できないファイルがあれば allowIncompleteBackup が無い限り書き込まない', async () => {
    setApp('5', target());
    getFileFail = { 'tgt-old': 404 };
    await runApplyJsConfigStandalone({ targetAppId: '5', jsonText: json, fileSource: source(), skipConfirm: true }, vi.fn(), vi.fn());
    expect(puts()).toEqual([]);
    expect(saved).toEqual([]);
    await runApplyJsConfigStandalone({ targetAppId: '5', jsonText: json, fileSource: source(), skipConfirm: true, allowIncompleteBackup: true }, vi.fn(), vi.fn());
    expect(puts()).toHaveLength(1);
    expect(saved).toHaveLength(1);
  });

  it('本体の取得中に中止したら、保存も書き込みもしない', async () => {
    setApp('5', { ...emptyCurrent(), desktop: { js: [fileItem('tgt-old', 'old.js')], css: [urlItem('https://example.test/x.css')] } });
    const token = beginRun();
    fileGetHook = (fileKey) => { if (fileKey === 'tgt-old') requestCancel(token); };
    await expect(runApplyJsConfigStandalone({ targetAppId: '5', jsonText: JSON.stringify({ desktop: { js: [], css: [] } }), skipConfirm: true }, vi.fn(), vi.fn()))
      .rejects.toBeInstanceOf(RunCancelledError);
    expect(saved).toEqual([]);
    expect(puts()).toEqual([]);
  });

  it('保存した後に書き込みが失敗したときも、どこに保存したかと戻し方をエラーに残す（1 行目は変えない）', async () => {
    setApp('5', target());
    putHook = () => { throw Object.assign(new Error('入力内容が正しくありません。'), { code: 'CB_VA01', id: 'x' }); };
    const failure: any = await runApplyJsConfigStandalone({ targetAppId: '5', jsonText: json, fileSource: source() }, vi.fn(), vi.fn()).catch(error => error);
    expect(saved).toHaveLength(1);
    const lines = String(failure.message).split('\n');
    expect(lines[0]).toContain('入力内容が正しくありません。');
    expect(failure.message).toContain(`反映前の設定を保存しました: ${saved[0].name}`);
    expect(failure.message).toContain('戻し方:');
  });

  it('1 つの JSON にできない大きさ（ブラウザの文字列の上限）なら、理由を示して書き込む前に止める', async () => {
    setApp('5', target());
    const jsonText = json;
    const original = JSON.stringify;
    const spy = vi.spyOn(JSON, 'stringify').mockImplementation(((value: any, ...rest: any[]) => {
      if (value && typeof value === 'object' && value._backup) throw new RangeError('Invalid string length');
      return (original as any).call(JSON, value, ...rest);
    }) as any);
    try {
      await expect(runApplyJsConfigStandalone({ targetAppId: '5', jsonText, fileSource: source() }, vi.fn(), vi.fn()))
        .rejects.toThrow(/反映前の設定が大きすぎて 1 つの JSON にできないため、反映を中止しました。まだ書き込んでいません（ファイルの本体 合計 \d+ B）。/);
    } finally {
      spy.mockRestore();
    }
    expect(saved).toEqual([]);
    expect(posts()).toEqual([]);
    expect(puts()).toEqual([]);
  });

  it('保存できない（ダウンロードを始められない）ときは、書き込む前に止める', async () => {
    setApp('5', target());
    vi.mocked(downloadBlob).mockImplementation(() => { throw new Error('document is not defined'); });
    await expect(runApplyJsConfigStandalone({ targetAppId: '5', jsonText: json, fileSource: source() }, vi.fn(), vi.fn()))
      .rejects.toThrow(/反映前の設定を保存できないため、反映を中止しました。まだ書き込んでいません/);
    expect(posts()).toEqual([]);
    expect(puts()).toEqual([]);
  });
});

describe('保存した JSON を読み込んで戻す（取得元が分からなくても、埋め込んだ本体で反映できる）', () => {
  const before = () => ({ scope: 'ADMIN', desktop: { js: [fileItem('tgt-old', 'old.js'), urlItem('https://example.test/lib.js')], css: [] }, mobile: { js: [], css: [fileItem('tgt-keep', 'keep.css')] } });

  async function applyThenGetBackup(): Promise<string> {
    setApp('5', before(), '9');
    // kintone と同じく、PUT の内容で反映先の設定が置き換わる（外れた old.js は、もう取り出せない）
    putHook = statefulPut;
    const json = JSON.stringify({ desktop: { js: [fileItem('src-a', 'a.js')], css: [] }, mobile: { js: [], css: [fileItem('tgt-keep', 'keep.css')] } });
    await runApplyJsConfigStandalone({ targetAppId: '5', jsonText: json, fileSource: source() }, vi.fn(), vi.fn());
    delete storedFiles['tgt-old'];
    return saved[0].blob.text();
  }

  it('同じ反映先へ戻すと、外れたファイルは埋め込んだ本体からアップロードし、残っているファイルはそのまま使う', async () => {
    const backupText = await applyThenGetBackup();
    expect(currentByApp['/5'].desktop.js).toEqual([fileItem('up-1', 'a.js')]);
    expect(currentByApp['/5'].mobile.css).toEqual([fileItem('tgt-keep', 'keep.css')]);
    calls = []; saved = []; vi.mocked(kusConfirm).mockClear();

    // 「ファイル読込」で読み込んだ JSON は取得元が分からない（fileSource なし）
    await runApplyJsConfigStandalone({ targetAppId: '5', jsonText: backupText }, vi.fn(), vi.fn());
    expect(confirmTexts().at(-1)).toContain('反映先へアップロードする: 1件');
    expect(confirmTexts().at(-1)).toContain('反映先ですでに使われているファイルをそのまま使う: 1件');
    expect(posts().map(c => c.body.name)).toEqual(['old.js']);
    expect(fileGets('tgt-old')).toEqual([]);
    const body = puts()[0].body;
    expect(body.desktop.js).toEqual([{ type: 'FILE', file: { fileKey: 'up-2' } }, urlItem('https://example.test/lib.js')]);
    expect(body.mobile.css).toEqual([{ type: 'FILE', file: { fileKey: 'tgt-keep' } }]);
    expect(body.scope).toBe('ADMIN');
    expect(storedFiles['up-2']).toBe('console.log("old");');
    // 戻す前の設定も保存する（戻す操作も全置換のため）
    expect(saved).toHaveLength(1);
    expect(readJsConfigBackupMeta(await savedJson())?.revision).toBe('10');
  });

  it('別のアプリへも、埋め込んだ本体で反映できる', async () => {
    const backupText = await applyThenGetBackup();
    setApp('6', emptyCurrent(), '3');
    calls = [];
    await runApplyJsConfigStandalone({ targetAppId: '6', jsonText: backupText }, vi.fn(), vi.fn());
    expect(posts().map(c => c.body.name).sort()).toEqual(['keep.css', 'old.js']);
    expect(puts()[0].body.desktop.js[1]).toEqual(urlItem('https://example.test/lib.js'));
  });

  it('本体を保存できなかったファイルは、反映先に残っていなければ理由を示して止める', async () => {
    setApp('5', before(), '9');
    getFileFail = { 'tgt-old': 404 };
    await runApplyJsConfigStandalone({ targetAppId: '5', jsonText: JSON.stringify({ desktop: { js: [], css: [] } }), skipConfirm: true, allowIncompleteBackup: true }, vi.fn(), vi.fn());
    const backupText = await saved[0].blob.text();
    setApp('6', emptyCurrent(), '3');
    calls = [];
    await expect(runApplyJsConfigStandalone({ targetAppId: '6', jsonText: backupText, skipConfirm: true }, vi.fn(), vi.fn()))
      .rejects.toThrow(/「old\.js」（PC JS）: 保存したときに本体を取得できなかったため、ファイルの本体がありません/);
    expect(puts()).toEqual([]);
  });

  it('readJsConfigBackupMeta は反映前の保存だけを見分ける', async () => {
    const backupText = await applyThenGetBackup();
    expect(readJsConfigBackupMeta(JSON.parse(backupText))?.target.appId).toBe('5');
    expect(readJsConfigBackupMeta({ desktop: { js: [] } })).toBeNull();
    expect(readJsConfigBackupMeta({ _backup: { kind: 'other', target: { appId: '5' } } })).toBeNull();
    expect(readJsConfigBackupMeta({ _backup: { kind: JS_CONFIG_BACKUP_KIND, target: { appId: '../5' } } })).toBeNull();
  });
});

describe('複数の反映先: 反映先ごとの JSON を ZIP 1 つにまとめ、保存してから書き込む', () => {
  const json = JSON.stringify({ scope: 'ALL', desktop: { js: [urlItem('https://example.test/new.js')], css: [] } });
  const zipEntries = async (index = 0) => {
    const entries = await readZipEntries(new Uint8Array(await saved[index].blob.arrayBuffer()));
    return new Map(entries.filter(entry => !entry.name.endsWith('/')).map(entry => [entry.name, new TextDecoder().decode(entry.data)]));
  };
  const setup = () => {
    setApp('5', { ...emptyCurrent(), desktop: { js: [fileItem('tgt-old', 'old.js')], css: [] } }, '9');
    setApp('6', { ...emptyCurrent(), desktop: { js: [urlItem('https://example.test/u6.js')], css: [] } }, '4');
    setApp('7', { ...emptyCurrent(), mobile: { js: [fileItem('g-y', 'guest.js')], css: [] } }, '2', '2');
    getFail['/999'] = Object.assign(new Error('指定したアプリ（id: 999）が見つかりません。'), { code: 'GAIA_AP01', id: 'x' });
  };

  it('事前確認で作った保存を、最初の書き込みより前に ZIP 1 つで保存する（一覧つき。事前確認で止まった反映先は入れない）', async () => {
    setup();
    const res = await runApplyJsConfigMultiStandalone({ targets: [{ appId: '5' }, { appId: '6' }, { appId: '7', guestId: '2' }, { appId: '999' }], jsonText: json }, vi.fn(), vi.fn());
    expect(saved).toHaveLength(1);
    expect(saved[0].name).toMatch(/^JS_CSS設定_反映前_app5ほか2件_プレビュー_\d{8}_\d{6}\.zip$/);
    expect(saved[0].seq).toBeLessThan(puts()[0].seq);
    expect(confirmTexts()).toHaveLength(1);
    expect(confirmTexts()[0]).toContain(`反映前の設定を保存します: ${saved[0].name}（3件の反映先の今の設定を反映先ごとの JSON にして ZIP 1 つにまとめます。FILE 2件の本体を含む`);

    const entries = await zipEntries();
    const names = [...entries.keys()];
    expect(names[0]).toBe('INDEX.md');
    expect(names[1]).toBe('manifest.json');
    expect(names.slice(2).map(name => name.replace(/_\d{8}_\d{6}/, ''))).toEqual([
      'JS_CSS設定_反映前_app5_プレビュー.json', 'JS_CSS設定_反映前_app6_プレビュー.json', 'JS_CSS設定_反映前_guest2_app7_プレビュー.json'
    ]);
    const manifest: JsConfigBackupSetManifest = JSON.parse(entries.get('manifest.json')!);
    expect(manifest.targetCount).toBe(3);
    expect(manifest.targets.map(t => [t.appId, t.guestId, t.revision, t.counts.files, t.counts.savedFiles])).toEqual([['5', '', '9', 1, 1], ['6', '', '4', 0, 0], ['7', '2', '2', 1, 1]]);
    expect(manifest.notice).toMatch(/^取扱注意/);
    const index = entries.get('INDEX.md')!;
    expect(index).toContain('| App 5 | - | 9 | 1 | 1 / 1 | 0 |');
    expect(index).toContain('| App 7 | 2 | 2 | 1 | 1 / 1 | 0 |');
    expect(index).not.toContain('999');
    const app7 = JSON.parse(entries.get(names[4])!);
    expect(app7._backup.target).toMatchObject({ appId: '7', guestId: '2' });
    expect(bodyOf(app7.mobile.js[0])).toBe('console.log("guest");');
    // ゲストスペースの反映先は、ゲストスペースの URL から本体を取得する
    expect(fileGets('g-y')[0].url).toBe('/k/guest/2/v1/file.json?fileKey=g-y');

    expect(res.backup).toEqual({ fileName: saved[0].name, targets: 3, savedFiles: 2, unavailable: 0, byteSize: saved[0].blob.size });
    const lines = describeJsConfigMultiBackup(res);
    expect(lines[0]).toContain(`反映前の設定を保存しました: ${saved[0].name}（3件の反映先・FILE 2件の本体を含む`);
    expect(lines.join('\n')).toContain('戻し方: ZIP を展開し、戻したい反映先の JSON');
  });

  it('最終確認で「キャンセル」なら、ZIP を保存しない', async () => {
    setup();
    vi.mocked(kusConfirm).mockReturnValue(false);
    const res = await runApplyJsConfigMultiStandalone({ targets: [{ appId: '5' }, { appId: '6' }], jsonText: json }, vi.fn(), vi.fn());
    expect(res.declined).toBe(true);
    expect(saved).toEqual([]);
    expect(puts()).toEqual([]);
  });

  it('本体を取得できないファイルがある反映先を示して止め、キャンセルなら保存も書き込みもしない', async () => {
    setup();
    getFileFail = { 'g-y': 500 };
    vi.mocked(kusConfirm).mockReturnValue(false);
    const status = vi.fn();
    const res = await runApplyJsConfigMultiStandalone({ targets: [{ appId: '5' }, { appId: '7', guestId: '2' }], jsonText: json }, status, vi.fn());
    expect(res.declined).toBe(true);
    expect(confirmTexts()).toHaveLength(1);
    expect(confirmTexts()[0]).toContain('（1件の反映先）');
    expect(confirmTexts()[0]).toContain('App 7 / ゲストスペース 2:');
    expect(confirmTexts()[0]).toMatch(/・モバイル JS: guest\.js（.*500.*）: この反映で外れるため/);
    expect(saved).toEqual([]);
    expect(puts()).toEqual([]);
    expect(String(status.mock.calls.at(-1)?.[0])).toContain('保存も書き込みもしていません');
  });

  it('書き込みの途中で中止しても、保存まで済んだ分（ZIP）と、書き込んだ反映先を示す', async () => {
    setup();
    const token = beginRun();
    putHook = (appKey) => { if (appKey === '/5') requestCancel(token); return { revision: String(Number(revisions[appKey]) + 1) }; };
    const res = await runApplyJsConfigMultiStandalone({ targets: [{ appId: '5' }, { appId: '6' }, { appId: '7', guestId: '2' }], jsonText: json }, vi.fn(), vi.fn());
    expect(res.cancelled).toBe(true);
    expect(res.results.map(r => [r.appId, r.status])).toEqual([['5', 'success'], ['6', 'notExecuted'], ['7', 'notExecuted']]);
    expect(saved).toHaveLength(1);
    expect(res.backup?.targets).toBe(3);
    expect(describeJsConfigMultiBackup(res).join('\n')).toContain('中止する前に書き込んだ 1件は、この ZIP の JSON で戻せます。未実行の反映先には書き込んでいません。');
  });

  it('事前確認の途中で中止したら、保存も書き込みもしない', async () => {
    setup();
    const token = beginRun();
    fileGetHook = (fileKey) => { if (fileKey === 'tgt-old') requestCancel(token); };
    await expect(runApplyJsConfigMultiStandalone({ targets: [{ appId: '5' }, { appId: '6' }, { appId: '7', guestId: '2' }], jsonText: json }, vi.fn(), vi.fn()))
      .rejects.toBeInstanceOf(RunCancelledError);
    expect(saved).toEqual([]);
    expect(puts()).toEqual([]);
  });

  it('ZIP の中の JSON を読み込むと、その反映先へ戻せる', async () => {
    setup();
    putHook = statefulPut;
    await runApplyJsConfigMultiStandalone({ targets: [{ appId: '5' }, { appId: '6' }], jsonText: json }, vi.fn(), vi.fn());
    const entries = await zipEntries();
    const app5 = [...entries.entries()].find(([name]) => /_app5_/.test(name))![1];
    delete storedFiles['tgt-old'];
    calls = []; saved = [];
    await runApplyJsConfigStandalone({ targetAppId: '5', jsonText: app5, skipConfirm: true }, vi.fn(), vi.fn());
    expect(currentByApp['/5'].desktop.js).toEqual([fileItem('up-1', 'old.js')]);
    expect(posts().map(c => c.body.name)).toEqual(['old.js']);
    expect(storedFiles['up-1']).toBe('console.log("old");');
  });
});

describe('取扱注意', () => {
  it('設定取得・設計書と同じ言い回し（CUSTOMIZE_BODY_SENSITIVE_NOTE）を使う', () => {
    expect(JS_CONFIG_BACKUP_NOTICE).toBe(`取扱注意: ${CUSTOMIZE_BODY_SENSITIVE_NOTE}。共有する前に内容を確認してください`);
  });
});

describe('一覧（INDEX.md）', () => {
  it('アプリ名・ファイル名・理由の表の区切り・リンクの記法・タグを逃がし、取得できなかったファイルを一覧にする', async () => {
    const backup = await buildJsConfigBackup(
      { revision: '3', desktop: { js: [fileItem('k1', 'a|b[c].js')], css: [] }, mobile: { js: [], css: [] } },
      { appId: '8', guestId: '', appName: '<img src=x>|[営業](javascript:alert(1))' },
      { download: async () => { throw new Error('HTTP 404'); } }
    );
    const manifest: JsConfigBackupSetManifest = {
      kind: 'kintone-jsconfig-backup-set', version: 1, savedAt: backup.savedAt, environment: 'preview', notice: 'N', howToRestore: 'R', targetCount: 1,
      targets: [{ entry: backup.fileName, appId: '8', guestId: '', appName: '<img src=x>|[営業](javascript:alert(1))', revision: '3', counts: backup.counts, unavailableFiles: backup.unavailable }]
    };
    const md = buildJsConfigBackupIndexMarkdown(manifest);
    expect(md).toContain('| App 8 &lt;img src=x>\\|\\[営業](javascript:alert(1)) |');
    expect(md).toContain('## 本体を取得できなかったファイル');
    expect(md).toContain('| PC JS | a\\|b\\[c].js | HTTP 404 | 外れる |');
    expect(backup.fileName).toMatch(/^JS_CSS設定_反映前_img src=x \[営業\]\(javascript alert\(1\)\)\(app8\)_プレビュー_\d{8}_\d{6}\.json$/);
  });
});
