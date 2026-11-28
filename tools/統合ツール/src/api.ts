'use strict';

import { SECTION_DEFS } from './constants.js';
import { hasKintoneOrderByClause, hasKintonePagingClause } from './kintone-query.js';
import { normalizeSettingsSection, deepClone, apiErrorWithContext, withoutApiContextLines } from './utils.js';
import {
  RunCancelledError,
  createRequestSignal,
  isRunCancelledError,
  noteWrite,
  raceWithCancel,
  sleepUnlessCancelled,
  throwIfCancelled
} from './runControl.js';

const GUEST_SPACE_ID_PATTERN = /^\d+$/;

/**
 * REST API の URL の先頭（`/k/v1`・`/k/guest/<ID>/v1` と、その `/preview`）。
 * ゲストスペースIDは URL のパスにそのまま入るため、半角数字以外（`/`・`..`・`?`・`#` を含む値など。読み込んだファイルの値もある）は
 * 別の API を指す URL にならないよう拒否する。
 */
export function buildApiPrefix(guestId: string | number | null | undefined, preview: boolean): string {
  const g = String(guestId || '').trim();
  if (g && !GUEST_SPACE_ID_PATTERN.test(g)) throw new Error(`ゲストスペースIDは半角数字で指定してください（${g.slice(0, 40)}）。`);
  if (g) return `/k/guest/${g}/v1${preview ? '/preview' : ''}`;
  return `/k/v1${preview ? '/preview' : ''}`;
}

/** 書き込みを許可する URL の形。prefix は buildApiPrefix が作るものだけ、path は `/app/form/fields.json` のような区切りと英数字だけ。 */
const MUTATING_PREFIX_PATTERN = /^\/k(?:\/guest\/\d+)?\/v1(?:\/preview)?$/;
const MUTATING_PATH_PATTERN = /^(?:\/[A-Za-z0-9_-]+)+\.json$/;
const ERR_BAD_WRITE_TARGET = 'kintone REST API の書き込み先の URL が不正なため、書き込みを中止しました。';

function assertMutatingRestTarget(prefix: string, path: string): void {
  if (!MUTATING_PREFIX_PATTERN.test(String(prefix ?? '')) || !MUTATING_PATH_PATTERN.test(String(path ?? ''))) {
    throw new Error(`${ERR_BAD_WRITE_TARGET}（${String(prefix ?? '').slice(0, 80)}${String(path ?? '').slice(0, 80)}）`);
  }
}

const DEPLOY_PATH_SNIPPET = 'app/deploy.json';

const ERR_NO_PROD_WRITE =
  '本番APIへの追加・更新・削除は無効です。プレビューAPIへの書き込みのみ可能です。本番への反映はkintone管理画面から手動でデプロイしてください。';
const ERR_NO_DEPLOY_API =
  'デプロイAPIの実行は無効です。本番への反映はkintone管理画面から手動でデプロイしてください。';
const ERR_NO_RECORD_PREVIEW_API =
  'レコードAPIにはプレビュー用の追加・更新・削除エンドポイントがありません。レコード操作は本番REST APIを明示的な確認付きで実行します。';
const DEFAULT_API_GET_RETRIES = 3;
const DEFAULT_RETRY_BASE_DELAY_MS = 500;
const DEFAULT_RETRY_MAX_DELAY_MS = 3000;
/** 読み取り（GET）1 回あたりの応答待ち上限。超えたら TIMEOUT として再試行の対象にする。 */
export const API_GET_TIMEOUT_MS = 120_000;
/** テキストファイル本文取得（fetch）の応答待ち上限。 */
export const FILE_TEXT_FETCH_TIMEOUT_MS = 60_000;
/** ファイルダウンロード（fetch）の応答待ち上限。 */
export const FILE_DOWNLOAD_TIMEOUT_MS = 120_000;
const RETRIABLE_STATUS_CODES: ReadonlySet<number> = new Set([408, 409, 425, 429, 500, 502, 503, 504]);
const RECORD_DATA_MUTATION_PATHS: ReadonlySet<string> = new Set([
  '/record.json',
  '/records.json',
  '/record/status.json',
  '/records/status.json'
]);
/**
 * cursor API はレコードを読み取るためのハンドルを作成・破棄するだけで、
 * アプリ設定にもレコード本体にも書き込まない。10,000 件超の取得（offset 上限回避）に
 * 必要なため、本番 prefix でも POST/DELETE を許可する。
 */
const RECORD_CURSOR_PATH = '/records/cursor.json';
/**
 * ファイルアップロード（POST /file.json）は、未使用の一時ファイルと fileKey を作るだけで、
 * アプリ設定にもレコードにも書き込まない。別アプリの JS/CSS を反映先へ渡すために
 * 本番 prefix でも POST のみ許可する（PUT/DELETE は従来どおり拒否）。
 */
const FILE_UPLOAD_PATH = '/file.json';
/**
 * 本番反映ツール専用の例外。アプリの更新（POST /preview/app/deploy.json）は、プレビューの未公開の変更を
 * 本番へ公開する、または破棄する操作のため、requestAppDeploy だけが呼べる。
 * パスの完全一致・POST・プレビュー prefix のすべてを満たす場合だけ許可し、
 * apiPost / apiPut など汎用の書き込み経路からは従来どおり拒否する。
 */
const APP_DEPLOY_PATH = '/app/deploy.json';
/** 1 回の依頼・状態確認で扱えるアプリの上限（kintone の仕様）。 */
export const DEPLOY_APPS_PER_REQUEST = 300;

export interface ApiPathMetric {
  calls: number;
  retries: number;
  failures: number;
  lastError: string;
}

export interface ApiGetMetrics {
  calls: number;
  retries: number;
  failures: number;
  lastLatencyMs: number;
  lastError: string;
  byPath: Record<string, ApiPathMetric>;
}

const apiGetMetrics: ApiGetMetrics = {
  calls: 0,
  retries: 0,
  failures: 0,
  lastLatencyMs: 0,
  lastError: '',
  byPath: {}
};

/** REST ベース URL がプレビュー用（/v1/preview を含む）か */
export function isPreviewRestPrefix(prefix: string | null | undefined): boolean {
  return String(prefix || '').includes('/v1/preview');
}

function normalizeApiResourcePath(path: string | null | undefined): string {
  const raw = String(path || '').replace(/\\/g, '/').split('?')[0];
  const match = raw.match(/\/k(?:\/guest\/[^/]+)?\/v1(?:\/preview)?(\/.*)$/);
  const resource = match ? match[1] : raw;
  return resource.startsWith('/') ? resource : `/${resource}`;
}

function isRecordDataMutationPath(path: string | null | undefined): boolean {
  return RECORD_DATA_MUTATION_PATHS.has(normalizeApiResourcePath(path));
}

export interface MutatingRestCallOptions {
  /** このモジュールの requestAppDeploy だけが true を渡す（本番反映ツール専用の例外）。 */
  allowAppDeploy?: boolean;
}

/**
 * prefix + path への POST/PUT/DELETE を許可するか検査（GET は呼ばない想定）
 */
export function assertAllowsMutatingRestCall(prefix: string, path: string, method: string, options: MutatingRestCallOptions = {}): void {
  const m = String(method || '').toUpperCase();
  if (m === 'GET' || m === 'HEAD' || m === 'OPTIONS') return;
  if (m !== 'POST' && m !== 'PUT' && m !== 'DELETE' && m !== 'PATCH') return;

  const rel = String(path || '').replace(/\\/g, '/');
  // 許可する場合も、prefix と path が想定どおりの形か最後に確かめる（prefix に /v1/preview を含むだけの別の URL を通さない）。
  if (rel.includes(DEPLOY_PATH_SNIPPET)) {
    // 呼び出し元が渡すパスそのものが完全一致し、POST でプレビュー prefix のときだけ許可する（本番 prefix・PUT/DELETE・別パスは拒否）。
    if (options.allowAppDeploy === true && path === APP_DEPLOY_PATH && m === 'POST' && isPreviewRestPrefix(prefix)) return assertMutatingRestTarget(prefix, path);
    throw new Error(ERR_NO_DEPLOY_API);
  }
  if (normalizeApiResourcePath(rel) === RECORD_CURSOR_PATH && (m === 'POST' || m === 'DELETE')) {
    if (isPreviewRestPrefix(prefix)) throw new Error(ERR_NO_RECORD_PREVIEW_API);
    return assertMutatingRestTarget(prefix, path);
  }
  if (isRecordDataMutationPath(rel)) {
    if (isPreviewRestPrefix(prefix)) throw new Error(ERR_NO_RECORD_PREVIEW_API);
    return assertMutatingRestTarget(prefix, path);
  }
  // 正規化で別のパスを /file.json に見せかけられないよう、呼び出し元が渡すパスそのものと一致する場合だけ許可する。
  if (path === FILE_UPLOAD_PATH && m === 'POST' && !isPreviewRestPrefix(prefix)) return assertMutatingRestTarget(prefix, path);
  if (!isPreviewRestPrefix(prefix)) {
    throw new Error(ERR_NO_PROD_WRITE);
  }
  assertMutatingRestTarget(prefix, path);
}

export interface ApiGetOptions {
  retries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  /** 応答待ちの上限（ms）。0 なら上限なし（cursor の読み取りなど、再送で結果が変わる GET に使う。その場合は retries: 1 も指定する）。既定は API_GET_TIMEOUT_MS。 */
  timeoutMs?: number;
}

function normalizeApiGetOptions(optionsOrRetries: ApiGetOptions | number | undefined | null): ApiGetOptions {
  if (typeof optionsOrRetries === 'number') return { retries: optionsOrRetries };
  if (!optionsOrRetries || typeof optionsOrRetries !== 'object') return {};
  return optionsOrRetries;
}

export function resolveHttpStatus(error: any): number {
  const direct = Number(error?.status ?? error?.statusCode ?? error?.response?.status);
  if (Number.isFinite(direct) && direct > 0) return direct;
  const text = String(error?.message || '');
  // Error messages often contain unrelated numeric values (field codes, limits,
  // record counts, etc.). Only accept a fallback status when the number is
  // explicitly labelled as an HTTP/status value.
  const matched = text.match(/\b(?:HTTP(?:\/\d+(?:\.\d+)?)?(?:\s+status(?:\s+code)?)?|status(?:\s+code)?)\s*(?::|=|-)?\s*([45]\d{2})\b/i);
  return matched ? Number(matched[1]) : 0;
}

export function isRetriableApiError(error: any): boolean {
  if (!error) return false;
  const status = resolveHttpStatus(error);
  if (RETRIABLE_STATUS_CODES.has(status)) return true;
  const code = String(error?.code || '').toUpperCase();
  if (code && (code.includes('NETWORK') || code.includes('TIMEOUT') || code === 'ECONNRESET')) return true;
  const message = String(error?.message || '').toLowerCase();
  return message.includes('network') || message.includes('timeout');
}

export function computeRetryDelayMs(attempt: number, baseDelayMs: number, maxDelayMs: number): number {
  const expDelay = Math.min(maxDelayMs, baseDelayMs * 2 ** attempt);
  const jitter = Math.random() * Math.min(200, baseDelayMs);
  return Math.round(expDelay + jitter);
}

/**
 * 書き込み系（POST/PUT/DELETE）のリトライ可否判定。
 * - 5xx / ネットワーク系エラーは方法に関わらずリトライ可。
 * - 4xx は副作用が確定している可能性があるため一律リトライ不可。
 * - PUT は冪等のため 408/429 もリトライ可（apiGet と同じ判定）。
 * - POST/DELETE は冪等でないため、4xx 全般を弾き、5xx/ネットワーク系のみリトライ可。
 */
export function isRetriableMutation(method: string, error: any): boolean {
  if (!error) return false;
  const m = String(method || '').toUpperCase();
  const status = resolveHttpStatus(error);
  if (status >= 400 && status < 500) {
    if (m === 'PUT' && (status === 408 || status === 429)) return true;
    return false;
  }
  if (status >= 500 && status < 600) return true;
  // status===0 または 5xx でないネットワーク/タイムアウト
  return isRetriableApiError(error);
}

function touchApiPathMetric(path: string, field: 'calls' | 'retries' | 'failures'): ApiPathMetric {
  const key = String(path || '');
  const row: ApiPathMetric = apiGetMetrics.byPath[key] || { calls: 0, retries: 0, failures: 0, lastError: '' };
  row[field] += 1;
  apiGetMetrics.byPath[key] = row;
  return row;
}

export function getApiGetMetrics(): ApiGetMetrics {
  return deepClone(apiGetMetrics);
}

export function resetApiGetMetrics(): void {
  apiGetMetrics.calls = 0;
  apiGetMetrics.retries = 0;
  apiGetMetrics.failures = 0;
  apiGetMetrics.lastLatencyMs = 0;
  apiGetMetrics.lastError = '';
  apiGetMetrics.byPath = {};
}

export async function apiGet(prefix: string, path: string, params: Record<string, unknown>, optionsOrRetries?: ApiGetOptions | number): Promise<any> {
  const options = normalizeApiGetOptions(optionsOrRetries);
  const retries = Number.isFinite(options.retries) ? Math.max(1, Number(options.retries)) : DEFAULT_API_GET_RETRIES;
  const baseDelayMs = Number.isFinite(options.baseDelayMs) ? Math.max(1, Number(options.baseDelayMs)) : DEFAULT_RETRY_BASE_DELAY_MS;
  const maxDelayMs = Number.isFinite(options.maxDelayMs) ? Math.max(baseDelayMs, Number(options.maxDelayMs)) : DEFAULT_RETRY_MAX_DELAY_MS;
  let err: any;
  const startAt = Date.now();
  apiGetMetrics.calls += 1;
  touchApiPathMetric(path, 'calls');
  for (let i = 0; i < retries; i++) {
    // 中止要求が出ていれば、リクエストを送る前に止める（apiErrorWithContext で包まない）。
    throwIfCancelled();
    try {
      // 読み取りは副作用が無いため、応答を待たずに中止・タイムアウトで見捨ててよい。
      const res = await raceWithCancel(
        Promise.resolve((kintone as any).api(`${prefix}${path}`, 'GET', params)),
        { timeoutMs: options.timeoutMs === 0 ? 0 : (Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : API_GET_TIMEOUT_MS) }
      );
      apiGetMetrics.lastLatencyMs = Date.now() - startAt;
      apiGetMetrics.lastError = '';
      return res;
    } catch (e) {
      // 中止は再試行も失敗集計もせず、そのまま呼び出し元へ返す。
      if (isRunCancelledError(e)) throw e;
      err = e;
      const retriable = isRetriableApiError(e);
      if (i < retries - 1 && retriable) {
        apiGetMetrics.retries += 1;
        touchApiPathMetric(path, 'retries');
        const waitMs = computeRetryDelayMs(i, baseDelayMs, maxDelayMs);
        await sleepUnlessCancelled(waitMs);
        continue;
      }
      break;
    }
  }
  apiGetMetrics.failures += 1;
  const pathMetric = touchApiPathMetric(path, 'failures');
  const lastError = err?.message || String(err);
  pathMetric.lastError = lastError;
  apiGetMetrics.lastError = lastError;
  apiGetMetrics.lastLatencyMs = Date.now() - startAt;
  throw apiErrorWithContext(err, { method: 'GET', prefix, path, payload: params });
}

async function executeMutatingApiWithRetry(
  method: 'PUT' | 'POST',
  prefix: string,
  path: string,
  body: Record<string, unknown>,
  retries = DEFAULT_API_GET_RETRIES
): Promise<any> {
  assertAllowsMutatingRestCall(prefix, path, method);
  const maxAttempts = Math.max(1, retries);
  // cursor の作成はレコードを読むためのハンドルを作るだけで、設定にもレコードにも書き込まない（RECORD_CURSOR_PATH の説明）。
  // 書き込みに数えると、読み取りだけの操作（CSV出力など）を中止したときに「途中まで書き込んだ内容は取り消していません」と出てしまう。
  const countsAsWrite = normalizeApiResourcePath(path) !== RECORD_CURSOR_PATH;
  let lastErr: any;
  for (let i = 0; i < maxAttempts; i++) {
    // 書き込みは進行中のリクエストを打ち切らない（サーバー側で確定したか分からなくなるため）。
    // 中止は次の試行の前でだけ確認する。
    throwIfCancelled();
    try {
      if (countsAsWrite) noteWrite();
      return await (kintone as any).api(`${prefix}${path}`, method, body);
    } catch (e) {
      if (isRunCancelledError(e)) throw e;
      lastErr = e;
      if (i < maxAttempts - 1 && isRetriableMutation(method, e)) {
        const waitMs = computeRetryDelayMs(i, DEFAULT_RETRY_BASE_DELAY_MS, DEFAULT_RETRY_MAX_DELAY_MS);
        await sleepUnlessCancelled(waitMs);
        continue;
      }
      break;
    }
  }
  throw apiErrorWithContext(lastErr, { method, prefix, path, payload: body });
}

/**
 * @param retries 試行回数の上限（既定 3）。ステータスの更新（PUT /records/status.json）のように、送り直すと結果が変わる書き込みは
 *   1 を指定して自動で再送しない（確定したのに応答だけ届かなかった塊を送り直すと、進んだ revision と食い違って競合に見える）。
 */
export async function apiPut(prefix: string, path: string, body: Record<string, unknown>, retries?: number): Promise<any> {
  return executeMutatingApiWithRetry('PUT', prefix, path, body, retries);
}

/**
 * @param retries 試行回数の上限（既定 3）。レコードの追加（POST /records.json）のように、サーバー側で確定したのに応答だけ届かなかった
 *   場合に再送すると二重に登録される書き込みは、1 を指定して自動で再送しない。
 */
export async function apiPost(prefix: string, path: string, body: Record<string, unknown>, retries?: number): Promise<any> {
  return executeMutatingApiWithRetry('POST', prefix, path, body, retries);
}

export interface ApiDeleteOptions {
  /** cursor の後片付けなど、中止後も実行したい削除で true にする（中止の確認を省く）。 */
  ignoreCancel?: boolean;
}

export async function apiDelete(prefix: string, path: string, body: Record<string, unknown>, options: ApiDeleteOptions = {}): Promise<any> {
  assertAllowsMutatingRestCall(prefix, path, 'DELETE');
  if (!options.ignoreCancel) throwIfCancelled();
  try {
    if (!options.ignoreCancel && normalizeApiResourcePath(path) !== RECORD_CURSOR_PATH) noteWrite();
    return await (kintone as any).api(`${prefix}${path}`, 'DELETE', body);
  } catch (e) {
    if (isRunCancelledError(e)) throw e;
    throw apiErrorWithContext(e, { method: 'DELETE', prefix, path, payload: body });
  }
}

// ---------------------------------------------------------------------------
// revision 競合（楽観ロック）
// ---------------------------------------------------------------------------
// アプリ設定の PUT/POST に GET 時の revision を添えると、別の利用者が先に更新していた
// 場合 kintone が GAIA_CO02 で拒否する。黙って上書きせず、利用者へ再取得を促す。
// ---------------------------------------------------------------------------
const REVISION_CONFLICT_CODES: ReadonlySet<string> = new Set(['GAIA_CO02']);

export function isRevisionConflictError(error: any): boolean {
  if (!error) return false;
  const codes = [error?.code, error?.original?.code, error?.original?.error?.code]
    .map((c) => String(c || '').toUpperCase())
    .filter(Boolean);
  if (codes.some((c) => REVISION_CONFLICT_CODES.has(c))) return true;
  // 文面で見分けるのは kintone などが返した文だけ。apiErrorWithContext が添える通信情報の行（[API] … payload=…）には
  // 送った内容（アクション名・フィールド名など利用者が付けた名前）が入るため読まない（「Approve latest」で競合と取り違えない）。
  const text = withoutApiContextLines(error?.message || '');
  return /GAIA_CO02|リビジョン.*(最新|一致|異な)|revision.*(latest|mismatch|conflict)/i.test(text);
}

/** revision 競合なら利用者向けの説明を付けたエラーに、それ以外はそのまま返す。 */
export function decorateRevisionConflict(error: any, subject: string): any {
  if (!isRevisionConflictError(error)) return error;
  const base = error?.message != null ? String(error.message) : String(error);
  const wrapped = new Error(
    `${subject}は取得後に別の更新が入ったため中止しました（revision 競合）。最新の設定を取得し直してから再実行してください。\n${base}`
  ) as any;
  wrapped.revisionConflict = true;
  wrapped.original = error;
  if (error?.code) wrapped.code = error.code;
  return wrapped;
}

/** GET 応答の revision を文字列で取り出す（無ければ空文字）。 */
export function pickRevision(res: any): string {
  const value = res?.revision;
  if (value == null || value === '') return '';
  return String(value);
}

// ---------------------------------------------------------------------------
// アプリの更新（本番反映ツール専用）
// ---------------------------------------------------------------------------
// POST /preview/app/deploy.json は、プレビューの未公開の変更を本番へ公開する（revert: true なら破棄する）。
// 処理は非同期で、完了は GET /preview/app/deploy.json で確認する。
// 汎用の apiPost からは呼べず、このモジュールの requestAppDeploy だけが書き込みガードの例外を使う。
// ---------------------------------------------------------------------------
export interface DeployRequestApp {
  app: string;
  /** プレビューの設定の revision。最新でなければ kintone が拒否する（revision 競合）。 */
  revision?: string;
}

const APP_ID_PATTERN = /^[1-9]\d*$/;

function assertDeployGuestId(guestId: string): void {
  const g = String(guestId || '').trim();
  if (g && !APP_ID_PATTERN.test(g)) throw new Error('ゲストスペースIDは正の整数で指定してください。');
}

/**
 * アプリの更新（revert が true なら変更の中止）を依頼する。完了は fetchAppDeployStatus で確認する。
 * 書き込みの再試行はしない。サーバーで確定したか分からない再送で、二重に反映したり誤って報告したりしないため。
 */
export async function requestAppDeploy(guestId: string, apps: DeployRequestApp[], revert: boolean): Promise<void> {
  assertDeployGuestId(guestId);
  if (!Array.isArray(apps) || !apps.length) throw new Error('反映するアプリが指定されていません。');
  if (apps.length > DEPLOY_APPS_PER_REQUEST) throw new Error(`一度に依頼できるアプリは ${DEPLOY_APPS_PER_REQUEST} 件までです（${apps.length} 件指定されました）。`);
  const seen = new Set<string>();
  const body: Array<{ app: string; revision?: string }> = [];
  for (const entry of apps) {
    const app = String(entry?.app ?? '').trim();
    if (!APP_ID_PATTERN.test(app)) throw new Error(`アプリIDは正の整数で指定してください（${app || '空'}）。`);
    if (seen.has(app)) throw new Error(`同じアプリが重複して指定されています（App ${app}）。`);
    seen.add(app);
    const row: { app: string; revision?: string } = { app };
    if (entry.revision !== undefined) {
      const revision = String(entry.revision).trim();
      if (!/^\d+$/.test(revision)) throw new Error(`App ${app} のrevisionが数字ではありません。`);
      row.revision = revision;
    }
    body.push(row);
  }
  const prefix = buildApiPrefix(guestId, true);
  assertAllowsMutatingRestCall(prefix, APP_DEPLOY_PATH, 'POST', { allowAppDeploy: true });
  throwIfCancelled();
  const payload: Record<string, unknown> = revert === true ? { apps: body, revert: true } : { apps: body };
  try {
    noteWrite();
    await (kintone as any).api(`${prefix}${APP_DEPLOY_PATH}`, 'POST', payload);
  } catch (e) {
    if (isRunCancelledError(e)) throw e;
    throw decorateRevisionConflict(
      // ログ用の要約（apps が配列の先頭要素をアプリIDとして読むため、IDの配列にする）。
      apiErrorWithContext(e, { method: 'POST', prefix, path: APP_DEPLOY_PATH, payload: { apps: body.map((row) => row.app), revisions: body.map((row) => row.revision ?? ''), ...(revert === true ? { revert: true } : {}) } }),
      revert === true ? '変更の中止' : '本番への反映'
    );
  }
}

export interface AppDeployStatus {
  app: string;
  /** PROCESSING / SUCCESS / FAIL / CANCEL */
  status: string;
}

/** アプリの更新の状態を取得する（最大 300 件）。応答の形式が不正なら例外を投げる。 */
export async function fetchAppDeployStatus(guestId: string, appIds: string[]): Promise<AppDeployStatus[]> {
  assertDeployGuestId(guestId);
  if (!Array.isArray(appIds) || !appIds.length) return [];
  if (appIds.length > DEPLOY_APPS_PER_REQUEST) throw new Error(`一度に確認できるアプリは ${DEPLOY_APPS_PER_REQUEST} 件までです（${appIds.length} 件指定されました）。`);
  const ids = appIds.map((id) => String(id ?? '').trim());
  const invalid = ids.find((id) => !APP_ID_PATTERN.test(id));
  if (invalid !== undefined) throw new Error(`アプリIDは正の整数で指定してください（${invalid || '空'}）。`);
  const res = await apiGet(buildApiPrefix(guestId, true), APP_DEPLOY_PATH, { apps: ids });
  if (!res || !Array.isArray(res.apps)) throw new Error('反映状況の応答形式が不正です（apps がありません）。');
  return res.apps.map((row: any) => {
    const app = String(row?.app ?? '').trim();
    const status = typeof row?.status === 'string' ? row.status : '';
    if (!app || !status) throw new Error('反映状況の応答形式が不正です（app または status がありません）。');
    return { app, status };
  });
}

// ---------------------------------------------------------------------------
// レコード一括取得（$id シーク / cursor API）
// ---------------------------------------------------------------------------
export interface FetchRecordsByQueryOptions {
  fields?: string[];
  onProgress?: (fetched: number, mode: 'keyset' | 'cursor') => void;
}

export interface FetchRecordsByQueryResult {
  records: any[];
  /** 'keyset': $id シーク / 'cursor': cursor API（利用者クエリに order by がある場合） */
  mode: 'keyset' | 'cursor';
}

function throwIfPagingClause(query: string): void {
  if (hasKintonePagingClause(query)) {
    throw new Error('クエリ内の limit/offset はページング動作と競合します。limit/offset を取り除いて再実行してください。');
  }
}

/**
 * 条件に合うレコードを全件取得する。
 * - 利用者クエリに order by が無ければ `$id > lastId order by $id asc limit 500` でシークする（offset 上限なし）。
 * - order by がある場合は $id 順に並べ替えられないため cursor API を使う（offset 10,000 件上限を回避）。
 *   cursor は取得完了・失敗のどちらでも削除する。
 */
export async function fetchRecordsByQuery(
  prefix: string,
  app: string | number,
  query: string,
  options: FetchRecordsByQueryOptions = {}
): Promise<FetchRecordsByQueryResult> {
  const base = String(query || '').trim();
  throwIfPagingClause(base);
  const fields = Array.isArray(options.fields) && options.fields.length ? options.fields : undefined;
  const onProgress = typeof options.onProgress === 'function' ? options.onProgress : () => {};
  const useCursor = hasKintoneOrderByClause(base);
  const limit = 500;

  if (!useCursor) {
    const all: any[] = [];
    let lastId = 0;
    while (true) {
      const cond = `$id > ${lastId}`;
      const q = base ? `(${base}) and ${cond} order by $id asc limit ${limit}` : `${cond} order by $id asc limit ${limit}`;
      const params: Record<string, unknown> = { app, query: q };
      if (fields) params.fields = fields.includes('$id') ? fields : [...fields, '$id'];
      const resp = await apiGet(prefix, '/records.json', params);
      if (!Array.isArray(resp?.records)) {
        throw new Error('レコード取得の応答形式が不正です（records がありません）');
      }
      const batch: any[] = resp.records;
      if (!batch.length) break;
      all.push(...batch);
      onProgress(all.length, 'keyset');
      const nextId = Number(batch[batch.length - 1]?.$id?.value);
      if (!Number.isFinite(nextId) || nextId <= lastId) {
        throw new Error('レコードIDの取得順が想定と異なるため中断しました（$id を fields に含めてください）');
      }
      lastId = nextId;
      if (batch.length < limit) break;
    }
    return { records: all, mode: 'keyset' };
  }

  const createBody: Record<string, unknown> = { app, query: base, size: limit };
  if (fields) createBody.fields = fields;
  const created = await apiPost(prefix, '/records/cursor.json', createBody);
  const cursorId = String(created?.id || '');
  if (!cursorId) throw new Error('cursor の作成に失敗しました（id が返りません）');
  const all: any[] = [];
  let finished = false;
  try {
    while (true) {
      // cursor の GET は読むたびに位置が進む。応答が届かなくても kintone 側では進んでいることがあり、送り直すと
      // 届かなかったページを黙って取りこぼす。そのため応答待ちの上限を設けず（中止だけを受け付ける）、失敗しても送り直さない。
      let resp: any;
      try {
        resp = await apiGet(prefix, '/records/cursor.json', { id: cursorId }, { timeoutMs: 0, retries: 1 });
      } catch (error) {
        if (isRunCancelledError(error)) throw error;
        const message = (error as any)?.message || String(error);
        throw new Error(`レコードの取得（cursor）が途中で失敗しました。取りこぼしを防ぐため自動では送り直しません。もう一度実行してください。\n${message}`);
      }
      if (!Array.isArray(resp?.records)) {
        throw new Error('cursor 取得の応答形式が不正です（records がありません）');
      }
      const batch: any[] = resp.records;
      if (!batch.length && resp?.next) {
        throw new Error('cursor が次ページを示したままレコードを返さないため中断しました');
      }
      all.push(...batch);
      onProgress(all.length, 'cursor');
      if (!resp?.next) { finished = true; break; }
    }
  } finally {
    // 読み切ると kintone 側で自動削除されるが、途中失敗時は残るので明示的に片付ける。
    if (!finished) {
      // 中止後でも cursor は片付ける（apiDelete の中止確認を省く）。
      try { await apiDelete(prefix, '/records/cursor.json', { id: cursorId }, { ignoreCancel: true }); } catch { /* noop */ }
    }
  }
  return { records: all, mode: 'cursor' };
}

export interface BundleMeta {
  sectionRevisions: Record<string, string>;
}

export interface Bundle {
  appId: string;
  guestId: string;
  preview: boolean;
  fetchedAt: string;
  meta: BundleMeta;
  sections: Record<string, any>;
  [key: string]: any;
}

export function sanitizeBundleMeta(meta: any): BundleMeta {
  const out: BundleMeta = { sectionRevisions: {} };
  const revisions = meta?.sectionRevisions;
  if (!revisions || typeof revisions !== 'object') return out;
  Object.keys(revisions).forEach((key) => {
    const value = revisions[key];
    if (value == null || value === '') return;
    out.sectionRevisions[key] = String(value);
  });
  return out;
}

export function extractSectionRevision(res: any): string {
  if (!res || typeof res !== 'object') return '';
  const candidates = [res.revision, res.appRevision, res.revisionNo, res.app?.revision];
  for (const value of candidates) {
    if (value == null || value === '') continue;
    return String(value);
  }
  return '';
}

export function ensureBundleShape(bundle: any, rawSettings = false): Bundle {
  if (!bundle || typeof bundle !== 'object') throw new Error('バンドル形式が不正です');
  if (!bundle.sections || typeof bundle.sections !== 'object') throw new Error('sections がありません');
  return {
    appId: String(bundle.appId || ''),
    guestId: String(bundle.guestId || ''),
    preview: !!bundle.preview,
    fetchedAt: bundle.fetchedAt || new Date().toISOString(),
    meta: sanitizeBundleMeta(bundle.meta),
    sections: rawSettings ? deepClone(bundle.sections) : Object.fromEntries(
      Object.keys(bundle.sections).sort().map((key) => [key, normalizeSettingsSection(bundle.sections[key])])
    )
  };
}

export function pickBundleSections(bundle: any, sections: readonly string[]): Bundle {
  const picked: Bundle = {
    appId: String(bundle.appId || ''),
    guestId: String(bundle.guestId || ''),
    preview: !!bundle.preview,
    fetchedAt: bundle.fetchedAt || new Date().toISOString(),
    meta: { sectionRevisions: {} },
    sections: {}
  };
  for (const sec of sections) {
    if (Object.prototype.hasOwnProperty.call(bundle.sections || {}, sec)) {
      picked.sections[sec] = deepClone(bundle.sections[sec]);
    } else {
      picked.sections[sec] = { _fetchError: 'bundleに該当セクションなし' };
    }
    const revision = bundle?.meta?.sectionRevisions?.[sec];
    if (revision != null && revision !== '') picked.meta.sectionRevisions[sec] = String(revision);
  }
  return picked;
}

export interface FetchBundleParams {
  /** Reflection uses exact setting names and needs no auxiliary file bodies/plugin configs. */
  rawSettings?: boolean;
  appId: string | number;
  guestId?: string | number;
  preview: boolean;
  sections: readonly string[];
  /** プラグインの設定値（API キーなど機微な値を含み得る）を取得しない。一覧（ID・名前・有効状態）は残る。除いたことの記録は呼び出し側が行う（`pluginConfigMarker.ts`）。 */
  skipPluginConfig?: boolean;
  /** JS/CSS ファイルの本文を取得しない（設計書など、本文を使わない出力で通信と失敗の影響を減らす）。 */
  skipCustomizeBodies?: boolean;
  onProgress?: (ratio: number, label: string) => void;
}

// ---------------------------------------------------------------------------
// JS/CSS / プラグイン用の補助フェッチ
// ---------------------------------------------------------------------------
// kintone.api はファイル本体（/k/v1/file.json）の取得を直接サポートしないため、
// fetch を使う。差分比較用なのでテキスト系（.js / .css / .json / .txt 等）の
// FILE 要素のみ本文取得する。サイズ上限を超えるものはスキップ。
// ---------------------------------------------------------------------------
const CUSTOMIZE_BODY_MAX_BYTES = 1 * 1024 * 1024; // 1 MB
export const CUSTOMIZE_BODY_FETCH_CONCURRENCY = 6;
const TEXT_LIKE_EXT = /\.(js|css|mjs|ts|jsx|tsx|json|txt|html|md)$/i;

function fnv1aHashString(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export type TextFileBodyFetchResult =
  | { ok: true; text: string; byteSize: number }
  | { ok: false; reason: 'oversize' | 'http' | 'error'; detail: string; byteSize?: number; status?: number };

/** fetch の失敗が利用者の中止によるものか（signal の reason が RunCancelledError の場合も含む）。 */
function wasCancelled(error: unknown, signal: AbortSignal): boolean {
  return isRunCancelledError(error) || isRunCancelledError((signal as any).reason);
}

/** タイムアウトで打ち切られたときの説明文。signal の reason にあるメッセージを使う。 */
function timeoutDetail(signal: AbortSignal, timeoutMs: number): string {
  const reason: any = (signal as any).reason;
  const message = reason instanceof Error ? reason.message : '';
  return message || `応答待ちが ${Math.round(timeoutMs / 1000)} 秒を超えました（timeout）`;
}

export async function fetchTextFileBody(prefix: string, fileKey: string): Promise<TextFileBodyFetchResult> {
  if (!fileKey) return { ok: false, reason: 'error', detail: 'fileKey がありません' };
  const url = `${prefix}/file.json?fileKey=${encodeURIComponent(fileKey)}`;
  const headers = { 'X-Requested-With': 'XMLHttpRequest' } as Record<string, string>;
  throwIfCancelled();
  const request = createRequestSignal(FILE_TEXT_FETCH_TIMEOUT_MS);
  try {
    const resp = await fetch(url, { method: 'GET', headers, signal: request.signal });
    if (!resp.ok) {
      return {
        ok: false,
        reason: 'http',
        status: Number(resp.status || 0),
        detail: `HTTP ${resp.status || 'error'}`
      };
    }
    const contentLengthText = resp.headers?.get?.('content-length') || '';
    const contentLength = Number(contentLengthText);
    if (Number.isFinite(contentLength) && contentLength > CUSTOMIZE_BODY_MAX_BYTES) {
      return {
        ok: false,
        reason: 'oversize',
        byteSize: contentLength,
        detail: `本文サイズが上限 ${CUSTOMIZE_BODY_MAX_BYTES} bytes を超えています`
      };
    }
    const blob = await resp.blob();
    if (blob.size > CUSTOMIZE_BODY_MAX_BYTES) {
      return {
        ok: false,
        reason: 'oversize',
        byteSize: blob.size,
        detail: `本文サイズが上限 ${CUSTOMIZE_BODY_MAX_BYTES} bytes を超えています`
      };
    }
    return { ok: true, text: await blob.text(), byteSize: blob.size };
  } catch (error) {
    // 利用者の中止は「取得失敗」として握りつぶさず、呼び出し元まで伝える。
    if (wasCancelled(error, request.signal)) throw new RunCancelledError();
    return {
      ok: false,
      reason: 'error',
      detail: request.timedOut() ? timeoutDetail(request.signal, FILE_TEXT_FETCH_TIMEOUT_MS) : (error instanceof Error ? error.message : String(error))
    };
  } finally {
    request.release();
  }
}

const FILE_DOWNLOAD_DEFAULT_MAX_BYTES = 20 * 1024 * 1024; // 20 MB

/**
 * ファイルの本体を取得する。ファイルAPIにプレビュー用エンドポイントはないため常に通常 prefix を使う。
 * 差分比較用の fetchTextFileBody とは別に、アップロード・バックアップ用に Blob のまま返す。
 */
export async function downloadKintoneFile(guestId: string, fileKey: string, opts: { maxBytes?: number } = {}): Promise<Blob> {
  if (!fileKey) throw new Error('fileKey がありません。');
  const maxBytes = Number.isFinite(opts.maxBytes) && Number(opts.maxBytes) > 0 ? Number(opts.maxBytes) : FILE_DOWNLOAD_DEFAULT_MAX_BYTES;
  const limitText = `${Math.round(maxBytes / (1024 * 1024))}MB`;
  const url = `${buildApiPrefix(guestId, false)}/file.json?fileKey=${encodeURIComponent(fileKey)}`;
  throwIfCancelled();
  const request = createRequestSignal(FILE_DOWNLOAD_TIMEOUT_MS);
  // 取得失敗を中止・タイムアウト・その他に振り分ける（resp.blob() の読み取り中の中断も同じ扱い）。
  const toFetchError = (error: unknown): Error => {
    if (wasCancelled(error, request.signal)) return new RunCancelledError();
    if (request.timedOut()) return new Error(`ファイルを取得できません（応答待ちが ${Math.round(FILE_DOWNLOAD_TIMEOUT_MS / 1000)} 秒を超えました）`);
    return new Error(`ファイルを取得できません（${error instanceof Error ? error.message : String(error)}）`);
  };
  try {
    let resp: Response;
    try {
      resp = await fetch(url, { method: 'GET', headers: { 'X-Requested-With': 'XMLHttpRequest' }, signal: request.signal });
    } catch (error) {
      throw toFetchError(error);
    }
    if (!resp.ok) throw new Error(`ファイルを取得できません（HTTP ${resp.status || 'error'}）`);
    const contentLength = Number(resp.headers?.get?.('content-length') || '');
    if (Number.isFinite(contentLength) && contentLength > maxBytes) throw new Error(`ファイルが大きすぎます（上限 ${limitText}）`);
    let blob: Blob;
    try {
      blob = await resp.blob();
    } catch (error) {
      throw toFetchError(error);
    }
    if (blob.size > maxBytes) throw new Error(`ファイルが大きすぎます（上限 ${limitText}）`);
    return blob;
  } finally {
    request.release();
  }
}

/**
 * ファイルをアップロードして新しい fileKey を返す。通常 prefix の POST /file.json のみ書き込みガードを通る。
 */
export async function uploadKintoneFile(guestId: string, blob: Blob, fileName: string): Promise<string> {
  const prefix = buildApiPrefix(guestId, false);
  assertAllowsMutatingRestCall(prefix, FILE_UPLOAD_PATH, 'POST');
  const token = typeof kintone !== 'undefined' ? (kintone as any)?.getRequestToken?.() : '';
  if (!token) throw new Error('リクエストトークンを取得できないため、ファイルをアップロードできません。');
  const form = new FormData();
  form.append('__REQUEST_TOKEN__', String(token));
  form.append('file', blob, fileName);
  throwIfCancelled();
  // タイムアウトは設けず、中止にだけ反応する（アップロードは未使用の一時ファイルを作るだけで副作用が小さい）。
  const request = createRequestSignal(0);
  try {
    let resp: Response;
    try {
      resp = await fetch(`${prefix}${FILE_UPLOAD_PATH}`, { method: 'POST', headers: { 'X-Requested-With': 'XMLHttpRequest' }, body: form, signal: request.signal });
    } catch (error) {
      if (wasCancelled(error, request.signal)) throw new RunCancelledError();
      throw new Error(`ファイルをアップロードできません（${error instanceof Error ? error.message : String(error)}）`);
    }
    let data: any = null;
    try { data = await resp.json(); } catch (error) {
      if (wasCancelled(error, request.signal)) throw new RunCancelledError();
      data = null;
    }
    if (!resp.ok) {
      const detail = [data?.code, data?.message].filter(Boolean).join(' ');
      throw new Error(`ファイルをアップロードできません（HTTP ${resp.status || 'error'}${detail ? `: ${detail}` : ''}）`);
    }
    const fileKey = data?.fileKey;
    if (typeof fileKey !== 'string' || !fileKey) throw new Error('アップロード応答にfileKeyがありません。');
    return fileKey;
  } finally {
    request.release();
  }
}

async function fetchTextFileBodyWithRetry(prefix: string, fileKey: string): Promise<TextFileBodyFetchResult> {
  let result = await fetchTextFileBody(prefix, fileKey);
  if (result.ok === true) return result;
  if (result.reason === 'oversize') return result;
  // 補助取得は読み取り専用なので、一過性のHTTP/通信失敗だけを1回再試行する（中止後は再試行しない）。
  throwIfCancelled();
  result = await fetchTextFileBody(prefix, fileKey);
  return result;
}

async function runTaskFactoriesWithConcurrency(tasks: Array<() => Promise<void>>, concurrency: number): Promise<void> {
  if (!tasks.length) return;
  const limit = Math.max(1, Math.min(tasks.length, Math.floor(concurrency) || 1));
  let nextIndex = 0;
  await Promise.all(Array.from({ length: limit }, async () => {
    while (nextIndex < tasks.length) {
      const index = nextIndex++;
      await tasks[index]();
    }
  }));
}

interface CustomizeFetchFileIssue {
  fileName: string;
  fileKey: string;
  reason: 'missing-key' | 'unsupported' | 'oversize' | 'http' | 'error';
  detail: string;
  byteSize?: number;
}

interface CustomizeFetchStats {
  fetched: number;
  skipped: number;
  failed: number;
  skippedFiles: CustomizeFetchFileIssue[];
  failedFiles: CustomizeFetchFileIssue[];
}

export async function fetchCustomizeFileBodies(
  customizeSection: any,
  prefix: string
): Promise<CustomizeFetchStats> {
  const stats: CustomizeFetchStats = { fetched: 0, skipped: 0, failed: 0, skippedFiles: [], failedFiles: [] };
  if (!customizeSection || typeof customizeSection !== 'object') return stats;
  const tasks: Array<() => Promise<void>> = [];
  for (const platform of ['desktop', 'mobile']) {
    for (const kind of ['js', 'css']) {
      const arr = customizeSection?.[platform]?.[kind];
      if (!Array.isArray(arr)) continue;
      for (const item of arr) {
        if (!item || typeof item !== 'object' || item.type !== 'FILE') continue;
        const fileKey = item?.file?.fileKey;
        const fileName = String(item?.file?.name || '');
        if (!fileKey) {
          item._bodyUnavailable = 'missing-key';
          stats.skipped += 1;
          stats.skippedFiles.push({ fileName, fileKey: '', reason: 'missing-key', detail: 'fileKey がありません' });
          continue;
        }
        if (fileName && !TEXT_LIKE_EXT.test(fileName)) {
          item._bodyUnavailable = 'unsupported';
          stats.skipped += 1;
          stats.skippedFiles.push({ fileName, fileKey, reason: 'unsupported', detail: 'テキスト形式ではないため本文比較を省略しました' });
          continue;
        }
        tasks.push(async () => {
          const result = await fetchTextFileBodyWithRetry(prefix, fileKey);
          if (result.ok === false) {
            item._bodyUnavailable = result.reason;
            const issue: CustomizeFetchFileIssue = {
              fileName,
              fileKey,
              reason: result.reason,
              detail: result.detail,
              ...(result.byteSize === undefined ? {} : { byteSize: result.byteSize })
            };
            if (result.reason === 'oversize') {
              stats.skipped += 1;
              stats.skippedFiles.push(issue);
            } else {
              stats.failed += 1;
              stats.failedFiles.push(issue);
            }
            return;
          }
          item._bodyText = result.text;
          item._bodyHash = fnv1aHashString(result.text);
          stats.fetched += 1;
        });
      }
    }
  }
  await runTaskFactoriesWithConcurrency(tasks, CUSTOMIZE_BODY_FETCH_CONCURRENCY);
  return stats;
}

export interface PluginConfigFetchStats {
  fetched: number;
  skipped: number;
  failed: number;
}

function setAuxiliaryFetchError(
  section: any,
  label: string,
  failed: number,
  error?: unknown,
  files: CustomizeFetchFileIssue[] = []
): void {
  if (!section || typeof section !== 'object') return;
  const countText = failed > 0 ? `（${failed}件）` : '';
  const detail = error instanceof Error
    ? error.message
    : (error == null ? '' : String(error));
  const fileText = files.length
    ? ` [${files.slice(0, 3).map((item) => `${item.fileName || item.fileKey || '(名称不明)'}${item.detail ? `: ${item.detail}` : ''}`).join(', ')}${files.length > 3 ? ', …' : ''}]`
    : '';
  section._fetchError = `${label}の取得に失敗したため、このセクションは比較できません${countText}${fileText}${detail ? `: ${detail}` : ''}`;
}

export async function fetchPluginConfigs(
  pluginSection: any,
  prefix: string,
  appId: string | number
): Promise<PluginConfigFetchStats> {
  const stats: PluginConfigFetchStats = { fetched: 0, skipped: 0, failed: 0 };
  if (!pluginSection || typeof pluginSection !== 'object') return stats;
  const plugins = Array.isArray(pluginSection.plugins) ? pluginSection.plugins : [];
  if (!plugins.length) return stats;
  const tasks: Array<() => Promise<void>> = [];
  for (const plugin of plugins) {
    if (!plugin || typeof plugin !== 'object') continue;
    const id = String(plugin.id || '').trim();
    if (!id) { stats.skipped += 1; continue; }
    tasks.push(async () => {
      try {
        // 1件の一過性エラー（429/5xx 等）でプラグイン全体が比較不能にならないよう、他の GET と同じ再試行を使う。
        const res = await apiGet(prefix, '/app/plugin/config.json', { app: appId, id });
        if (res && typeof res === 'object') {
          plugin._config = res?.config != null ? res.config : res;
          stats.fetched += 1;
        } else {
          stats.skipped += 1;
        }
      } catch (e) {
        if (isRunCancelledError(e)) throw e;
        stats.failed += 1;
      }
    });
  }
  await runTaskFactoriesWithConcurrency(tasks, CUSTOMIZE_BODY_FETCH_CONCURRENCY);
  return stats;
}

/** 読み取りを小さな並列数に抑え、他のツールの API 利用にも余裕を残す。 */
export const BUNDLE_FETCH_CONCURRENCY = 3;

export async function fetchBundle({ appId, guestId, preview, sections, onProgress, rawSettings = false, skipPluginConfig = false, skipCustomizeBodies = false }: FetchBundleParams): Promise<Bundle> {
  const app = String(appId || '').trim();
  if (!app) throw new Error('アプリIDが必要です');

  const bundle: Bundle = {
    appId: app,
    guestId: String(guestId || '').trim(),
    preview: !!preview,
    fetchedAt: new Date().toISOString(),
    meta: { sectionRevisions: {} },
    sections: {}
  };

  const defs = [...new Set(sections)].flatMap(sec => {
    const def = SECTION_DEFS.find(x => x.key === sec);
    return def ? [def] : [];
  });
  const results: Array<{ value: any; revision: string }> = new Array(defs.length);
  let completed = 0;
  await runTaskFactoriesWithConcurrency(defs.map((def, index) => async () => {
    try {
      const sectionPreview = def.previewEndpoint === false ? false : preview;
      const prefix = buildApiPrefix(guestId, sectionPreview);
      const params: Record<string, unknown> = typeof def.paramBuilder === 'function' ? def.paramBuilder(app) : { app };
      const res = await apiGet(prefix, def.endpoint, params);
      const revision = extractSectionRevision(res);
      results[index] = { value: rawSettings ? deepClone(res) : normalizeSettingsSection(res), revision };
    } catch (e: any) {
      // 中止は「取得失敗」のセクションとして保存せず、そのまま伝える。
      if (isRunCancelledError(e)) throw e;
      results[index] = { value: { _fetchError: e?.message || String(e) }, revision: '' };
    }
    completed += 1;
    onProgress?.(completed / defs.length, def.label);
  }), BUNDLE_FETCH_CONCURRENCY);
  // 応答順によって JSON の項目順や revision の選択が変わらないよう、入力順で格納する。
  defs.forEach((def, index) => {
    const { value, revision } = results[index];
    bundle.sections[def.key] = value;
    if (revision) bundle.meta.sectionRevisions[def.key] = revision;
  });
  // 差分比較精度向上のための補助取得。
  // 一部だけ取得できた値を通常差分として扱うと「設定追加/削除」の偽差分になるため、
  // 1 件でも失敗したセクションは既存の _fetchError 契約で比較不能として扱う。
  // 取得件数の内部統計はセクション本体へ混ぜず、設定差分のノイズにしない。
  if (!rawSettings && !skipCustomizeBodies && sections.includes('customizeSettings')) {
    const cust = bundle.sections.customizeSettings;
    if (cust && !cust._fetchError) {
      try {
        // ファイル本体 API には preview endpoint がないため、設定の取得元に関わらず通常 prefix を使う。
        const prefix = buildApiPrefix(guestId, false);
        const stats = await fetchCustomizeFileBodies(cust, prefix);
        if (stats.skippedFiles.length) {
          cust._partial = {
            kind: 'customizeBody',
            message: '一部ファイルは本文比較を省略し、fileKey で比較します',
            files: stats.skippedFiles
          };
        }
        if (stats.failed > 0) {
          setAuxiliaryFetchError(cust, 'JS/CSSファイル本文', stats.failed, undefined, stats.failedFiles);
        }
      } catch (e) {
        if (isRunCancelledError(e)) throw e;
        setAuxiliaryFetchError(cust, 'JS/CSSファイル本文', 0, e);
      }
    }
  }
  if (!rawSettings && sections.includes('pluginSettings')) {
    const plug = bundle.sections.pluginSettings;
    // 設定値を含めないことを選んだ場合（skipPluginConfig）は、設定値を取得しない。
    if (plug && !plug._fetchError && !skipPluginConfig) {
      try {
        // プラグイン設定 API は本番/preview の両方を持つため、選択環境と揃える。
        const prefix = buildApiPrefix(guestId, preview);
        const stats = await fetchPluginConfigs(plug, prefix, app);
        // ID欠落や不正な応答で skipped になった場合も設定内容は揃っていないため、
        // 差分なしと誤判定せずセクション全体を比較未完了として扱う。
        const unavailable = stats.failed + stats.skipped;
        if (unavailable > 0) setAuxiliaryFetchError(plug, 'プラグイン設定', unavailable);
      } catch (e) {
        if (isRunCancelledError(e)) throw e;
        setAuxiliaryFetchError(plug, 'プラグイン設定', 0, e);
      }
    }
  }
  return bundle;
}

export interface SpaceAppInfo {
  appId: string;
  name: string;
  spaceId: string;
}

/**
 * 指定スペースに属する全アプリを取得する（ページング対応）。
 * kintone の `/apps.json` に `spaceIds` を渡してスペース絞り込みする。
 */
export async function fetchAppsInSpace(
  spaceId: string | number,
  guestId?: string | number
): Promise<SpaceAppInfo[]> {
  const sid = String(spaceId || '').trim();
  if (!/^\d+$/.test(sid)) throw new Error('スペースIDは数値で入力してください');
  const prefix = buildApiPrefix(guestId, false);
  const apps: SpaceAppInfo[] = [];
  const seen = new Set<string>();
  const limit = 100;
  for (let offset = 0; ; offset += limit) {
    const resp = await apiGet(prefix, '/apps.json', { spaceIds: [sid], limit, offset });
    const chunk = Array.isArray(resp?.apps) ? resp.apps : [];
    for (const a of chunk) {
      const appId = String(a?.appId || '').trim();
      if (!/^\d+$/.test(appId) || seen.has(appId)) continue;
      seen.add(appId);
      apps.push({ appId, name: String(a?.name || ''), spaceId: String(a?.spaceId || sid) });
    }
    if (chunk.length < limit) break;
  }
  apps.sort((a, b) => Number(a.appId) - Number(b.appId));
  return apps;
}

/** `/apps.json` 1 回あたりの取得上限（kintone の仕様上の最大値）。 */
export const APPS_PAGE_LIMIT = 100;

/**
 * 接続先（通常スペース側、またはゲストスペース 1 つ）で閲覧できる全アプリを取得する（ページング対応）。
 * 戻り値は `/apps.json` の apps 要素そのもので、アプリIDの重複を除き、ID の昇順に並べる。
 * ゲストスペースのアプリは通常の `/k/v1/apps.json` に含まれないため、guestId を指定して別に取得する。
 */
export async function fetchAllApps(
  guestId?: string | number | null,
  onProgress?: (fetched: number) => void
): Promise<any[]> {
  const prefix = buildApiPrefix(guestId, false);
  const byId = new Map<string, any>();
  for (let offset = 0; ; offset += APPS_PAGE_LIMIT) {
    const resp = await apiGet(prefix, '/apps.json', { limit: APPS_PAGE_LIMIT, offset });
    if (!Array.isArray(resp?.apps)) throw new Error('アプリ一覧の応答が不正です。もう一度取得してください');
    for (const app of resp.apps) {
      const appId = String(app?.appId || '').trim();
      if (/^\d+$/.test(appId) && !byId.has(appId)) byId.set(appId, app);
    }
    onProgress?.(byId.size);
    if (resp.apps.length < APPS_PAGE_LIMIT) break;
  }
  // 64bit のアプリIDも丸めずに並べる
  return [...byId.entries()]
    .sort(([a], [b]) => (BigInt(a) < BigInt(b) ? -1 : BigInt(a) > BigInt(b) ? 1 : 0))
    .map(([, app]) => app);
}

export function resolveBundleRevision(bundle: any): string {
  const revisions = bundle?.meta?.sectionRevisions || {};
  for (const key of ['appSettings', 'fieldSettings', 'layoutSettings', 'viewSettings', 'processSettings']) {
    const revision = revisions[key];
    if (revision != null && revision !== '') return String(revision);
  }
  const first = Object.values(revisions).find((value) => value != null && value !== '');
  return first != null ? String(first) : '';
}
