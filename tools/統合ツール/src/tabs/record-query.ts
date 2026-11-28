'use strict';

import { hasKintoneOrderByClause, hasKintonePagingClause } from '../kintone-query.js';
import { UNSAFE_FILENAME_CHARS } from '../utils.js';
import { isRunCancelledError } from '../runControl.js';
import { isKintoneRejection } from '../settingsWrite.js';
import { KINTONE_ERROR_LIST_LIMIT, collectKintoneErrors, formatKintoneError, kintoneErrorOverflowLine, withoutKintoneErrorLines } from '../kintoneErrorDetail.js';

/**
 * レコード一括取得・CSV・ZIP 命名の純粋ヘルパー。
 * 旧統合 UI（tabs/record.ts）と lite 版（tabs/record-standalone.ts）の両方から参照する。
 * DOM や kintone API に依存しないので、そのまま vitest で回帰固定できる。
 */

/** kintone REST の records.json が 1 リクエストで返せる最大件数 */
export const RECORDS_FETCH_LIMIT = 500;
/** 一括登録・更新・ステータス変更の 1 リクエストあたり最大件数 */
export const RECORDS_WRITE_CHUNK = 100;

export function hasOrderByClause(query: unknown): boolean {
  return hasKintoneOrderByClause(query);
}

export function hasPagingClause(query: unknown): boolean {
  return hasKintonePagingClause(query);
}

const PAGING_CONFLICT_MESSAGE =
  'クエリ内の limit/offset はページング動作と競合します。limit/offset を取り除いて再実行してください。';

export function buildPagedRecordsQuery(
  query: unknown,
  offset: unknown,
  options: { includeOrder?: boolean; limit?: number } = {}
): string {
  const base = String(query || '').trim();
  if (hasPagingClause(base)) throw new Error(PAGING_CONFLICT_MESSAGE);
  const parts: string[] = [];
  if (base) parts.push(base);
  if (options.includeOrder !== false && !hasOrderByClause(base)) parts.push('order by $id asc');
  parts.push(`limit ${Number(options.limit || RECORDS_FETCH_LIMIT)}`);
  parts.push(`offset ${Number(offset || 0)}`);
  return parts.join(' ');
}

/**
 * $id シークによるページングクエリ。利用者クエリが独自の order by を持つ場合は
 * $id 順に並べ替えられないため null を返す（呼び出し側は cursor API へ切り替える）。
 */
export function buildKeysetRecordsQuery(query: unknown, lastRecordId: unknown, limit: unknown = RECORDS_FETCH_LIMIT): string | null {
  const base = String(query || '').trim();
  if (hasPagingClause(base)) throw new Error(PAGING_CONFLICT_MESSAGE);
  const idCond = `$id > ${Number(lastRecordId || 0)}`;
  const lim = Number(limit || RECORDS_FETCH_LIMIT);
  if (!base) return `${idCond} order by $id asc limit ${lim}`;
  if (hasOrderByClause(base)) return null;
  return `(${base}) and ${idCond} order by $id asc limit ${lim}`;
}

/**
 * cursor API へ渡すクエリ。limit/offset は cursor 側の size で制御するため禁止。
 * order by は利用者指定をそのまま尊重する。
 */
export function buildCursorRecordsQuery(query: unknown): string {
  const base = String(query || '').trim();
  if (hasPagingClause(base)) throw new Error(PAGING_CONFLICT_MESSAGE);
  return base;
}

export function csvEscape(val: unknown): string {
  const s = String(val == null ? '' : val);
  return (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r'))
    ? '"' + s.replace(/"/g, '""') + '"'
    : s;
}

// 日本語版の Excel は全角の ＝ ＋ － ＠ で始まる値も式にする（レコードの値は、レコードを登録できる利用者なら誰でも入れられる）。
const CSV_FORMULA_RE = /^[\s\uFEFF]*[=+\-@\uff1d\uff0b\uff0d\uff20]/;
const CSV_CONTROL_RE = /^[\t\r\n]/;
const CSV_NUMERIC_RE = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;

/**
 * Excel の数式実行を防ぐため、= + - @（全角を含む）やタブ・CR・LF で始まる文字列の先頭に
 * アポストロフィを付ける。ただし値全体が数値として読める場合は無害化しない。
 * （負の数値フィールドにアポストロフィが付くと集計用データが壊れるため）
 */
export function neutralizeCsvFormula(text: string): string {
  if (CSV_NUMERIC_RE.test(text)) return text;
  if (CSV_FORMULA_RE.test(text) || CSV_CONTROL_RE.test(text)) return "'" + text;
  return text;
}

export function extractRecordCsvValue(rec: any, code: string): string {
  const f = rec?.[code];
  if (!f) return '';
  const type = String(f.type || '');
  if (type === 'USER_SELECT' || type === 'ORGANIZATION_SELECT' || type === 'GROUP_SELECT' || type === 'STATUS_ASSIGNEE') {
    return (Array.isArray(f.value) ? f.value : []).map((v: any) => v?.code || v?.name || '').join(',');
  }
  // 作成者・更新者は配列ではなく {code, name} 1件で返る。JSON 文字列のまま出力しない。
  if (type === 'CREATOR' || type === 'MODIFIER') return f.value?.code || f.value?.name || '';
  if (type === 'CHECK_BOX' || type === 'MULTI_SELECT' || type === 'CATEGORY') return (Array.isArray(f.value) ? f.value : []).join(',');
  if (type === 'FILE') return (Array.isArray(f.value) ? f.value : []).map((file: any) => file?.name || '').join(',');
  if (type === 'SUBTABLE') return `${(Array.isArray(f.value) ? f.value : []).length}行`;
  if (typeof f.value === 'object' && f.value !== null) return JSON.stringify(f.value);
  return f.value == null ? '' : String(f.value);
}

export interface BuildRecordsCsvOptions {
  headers?: string[];
  lineEnding?: '\n' | '\r\n';
  neutralizeFormula?: boolean;
}

/** BOM 付き UTF-8 の CSV テキスト。Excel でそのまま開ける。 */
export function buildRecordsCsvText(records: any[], propKeys: string[], options?: BuildRecordsCsvOptions): string {
  const headers = Array.isArray(options?.headers) && options.headers.length === propKeys.length ? options.headers : propKeys;
  const lineEnding = options?.lineEnding === '\r\n' ? '\r\n' : '\n';
  const neutralize = options?.neutralizeFormula !== false;
  const norm = (val: string) => (neutralize ? neutralizeCsvFormula(val) : val);
  const lines = [headers.map((h) => csvEscape(norm(h))).join(',')];
  for (const rec of records) lines.push(propKeys.map((k) => csvEscape(norm(extractRecordCsvValue(rec, k)))).join(','));
  return '\uFEFF' + lines.join(lineEnding);
}

export function sanitizeZipSegment(value: unknown, fallback = 'item'): string {
  const cleaned = String(value == null ? '' : value)
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(UNSAFE_FILENAME_CHARS, '')
    .trim();
  return !cleaned || /^\.+$/.test(cleaned) ? fallback : cleaned;
}

/** ZIP 内で衝突しないファイル名を払い出す（fileKey 先頭 12 文字を接頭辞にする）。 */
export function uniqueZipName(used: Set<string>, raw: string, fileKey: string, idx: number): string {
  const safeName = sanitizeZipSegment(raw || 'file.bin', 'file.bin');
  const safePrefix = sanitizeZipSegment(String(fileKey || '').slice(0, 12) || String(idx + 1), 'file');
  return uniqueZipEntryName(used, `${safePrefix}_${safeName}`);
}

/** 既存名と衝突する場合に `_2`, `_3` … を拡張子の前へ付けて一意化する。 */
export function uniqueZipEntryName(used: Set<string>, base: string): string {
  let cand = base;
  let n = 2;
  while (used.has(cand)) {
    const dot = base.lastIndexOf('.');
    cand = dot > 0 ? `${base.slice(0, dot)}_${n}${base.slice(dot)}` : `${base}_${n}`;
    n++;
  }
  used.add(cand);
  return cand;
}

export interface BatchWriteFailure {
  /** 失敗したチャンク以前に確定した件数 */
  done: number;
  /** 応答が届かなかったため、失敗したチャンクが kintone に書き込まれたか確認できない */
  unconfirmed?: boolean;
  /** 失敗したチャンクの先頭（1 始まり） */
  from: number;
  /** 失敗したチャンクの末尾（1 始まり） */
  to: number;
  total: number;
  /** unconfirmed のとき、再実行の前に kintone 画面で確かめるもの（既定は「対象アプリのレコード件数」） */
  checkBeforeRetry?: string;
  /** unconfirmed のとき、失敗チャンクに入っていたレコード（行）の呼び名。先頭と末尾（1 件ならその 1 つ）。「101～200件目」の位置だけでは何を確かめるか分からないため */
  chunkSpan?: { first: string; last: string };
  /**
   * レコードを新しく追加する書き込み（CSV取込・コピー）か。追加は冪等ではないため、確定済みの分があるまま同じ内容で再実行すると二重に追加される。
   * true のとき、確定済みの分（doneSpan）を除いてから再実行するよう案内する。ステータス更新は対象を取り直すため付けない。
   */
  appends?: boolean;
  /** appends のとき、確定済みのレコード（行）の呼び名。先頭と末尾（1 件ならその 1 つ） */
  doneSpan?: { first: string; last: string };
}

const DEFAULT_CHECK_BEFORE_RETRY = '対象アプリのレコード件数';

const spanText = (span: { first: string; last: string }) => (span.first === span.last ? span.first : `${span.first} 〜 ${span.last}`);

/**
 * 追加の書き込み（CSV取込・コピー）が途中で止まったとき（失敗・中止）の、再実行で二重に追加しないための案内。確定済みが 0 件なら空文字。
 * 確定済みの分を除かずに同じ CSV・同じ条件で実行し直すと、確定済みの分が二重に登録される（自動では見分けられない）。
 */
export function describeAppendedBeforeStop(done: number, doneSpan?: { first: string; last: string }): string {
  if (done <= 0) return '';
  return `確定済みの ${done}件${doneSpan ? `（${spanText(doneSpan)}）` : ''}は追加済みです。同じ内容のまま再実行すると二重に追加されるため、確定済みの分を除いてから再実行してください。`;
}

/**
 * kintone のレコード登録・更新エラー（`errors: { "records[3].title.value": { messages } }`）から、
 * どのレコードのどのフィールドが原因かを取り出す。一括リクエストは全体が取り消されるため、
 * この詳細が無いと利用者は 100 件のどれが不正か分からない。
 * キーの言い換えは設定の書き込みと共通（kintoneErrorDetail.ts）。全件（上限 KINTONE_ERROR_LIST_LIMIT）を返し、画面では先頭の数件にする。
 * @param offset 失敗したチャンク先頭の、全体での 0 始まり位置
 * @param describeItem 全体での 0 始まり位置を利用者向けの呼び名（CSV の行番号など）にする
 * @param describeField フィールドのコードを利用者向けの呼び名（フィールド名［コード］など）にする。tableCode はテーブル内のフィールドのとき、そのテーブルのコード
 */
export function describeKintoneRecordErrors(
  error: unknown,
  offset = 0,
  describeItem: (index: number) => string = (index) => `${index + 1}件目`,
  describeField: (code: string, tableCode?: string) => string = (code) => code
): string[] {
  const lines = collectKintoneErrors(error, { record: (index) => describeItem(offset + index), recordField: describeField }).map(formatKintoneError);
  return lines.length > KINTONE_ERROR_LIST_LIMIT
    ? [...lines.slice(0, KINTONE_ERROR_LIST_LIMIT), kintoneErrorOverflowLine(lines.length - KINTONE_ERROR_LIST_LIMIT)]
    : lines;
}

/**
 * 書き込みの失敗が「kintone が拒否した」のではなく「応答が届かなかった」ためか。
 * kintone が拒否した（エラー応答に kintone のエラーコードがある。isKintoneRejection）なら、その塊は書き込まれていない。
 * それ以外（通信エラー・タイムアウト・応答の無い 5xx、中継装置の HTML など形の分からない失敗）は、サーバー側で確定したか分からない。
 * 形が分からない失敗を「書き込まれていない」と言い切ると、利用者が再実行して二重に登録するため、確認できないものとして扱う。
 * 中止（送る前に止めた）と、失敗の内容が無いものは除く。
 */
export function isUnconfirmedWriteFailure(error: unknown): boolean {
  if (error == null || isRunCancelledError(error)) return false;
  return !isKintoneRejection(error);
}

/**
 * 100 件単位の書き込みが途中で失敗したとき、どこまで確定しどこから未処理かを
 * 利用者に伝えるメッセージ。部分成功を隠さない。
 */
export function describeBatchWriteFailure(label: string, failure: BatchWriteFailure, error: unknown, details: string[] = []): string {
  const message = error instanceof Error ? error.message : String(error ?? '');
  // 項目ごとの行は details（全体での行番号・フィールド名つき）で示す。API 層が文に入れた行（塊の中の位置「50件目」）は重ねない。
  const reason = details.length ? withoutKintoneErrorLines(message, error) : message;
  const remaining = Math.max(0, failure.total - failure.done);
  return [
    `${label}が途中で失敗しました。`,
    `確定済み: ${failure.done}件 / 失敗チャンク: ${failure.from}～${failure.to}件目 / 未処理: ${remaining}件（全${failure.total}件）`,
    failure.unconfirmed ? `失敗チャンク（${failure.from}～${failure.to}件目）は、応答が届かなかったため、kintone に書き込まれたかどうか確認できません。再実行する前に、kintone 画面で${failure.checkBeforeRetry || DEFAULT_CHECK_BEFORE_RETRY}を確認してください。` : '',
    failure.unconfirmed && failure.chunkSpan
      ? `この塊の ${failure.to - failure.from + 1}件: ${spanText(failure.chunkSpan)}`
      : '',
    failure.appends ? describeAppendedBeforeStop(failure.done, failure.doneSpan) : '',
    reason ? `原因: ${reason}` : '',
    ...(details.length ? ['エラーの詳細（このチャンクは全体が取り消されています）:', ...details] : [])
  ].filter(Boolean).join('\n');
}

/**
 * 100 件ずつ順に書き込み、失敗時は確定件数付きのエラーにして再送出する。
 * @param checkBeforeRetry 応答が届かなかった塊があるとき、再実行の前に kintone 画面で確かめるもの（既定は「対象アプリのレコード件数」）
 * @param options.appends レコードを新しく追加する書き込み（CSV取込・コピー）なら true。途中で止まったとき、確定済みの分を除いてから再実行するよう案内する
 * @returns 書き込んだ件数
 */
export async function writeInChunks<T>(
  items: T[],
  label: string,
  writeChunk: (chunk: T[], chunkIndex: number) => Promise<void>,
  onProgress?: (done: number, total: number) => void,
  chunkSize: number = RECORDS_WRITE_CHUNK,
  describeItem?: (index: number) => string,
  describeField?: (code: string, tableCode?: string) => string,
  checkBeforeRetry?: string,
  options: { appends?: boolean } = {}
): Promise<number> {
  const size = Math.max(1, Math.floor(chunkSize) || RECORDS_WRITE_CHUNK);
  let done = 0;
  for (let i = 0; i < items.length; i += size) {
    const chunk = items.slice(i, i + size);
    try {
      await writeChunk(chunk, Math.floor(i / size));
    } catch (error) {
      const unconfirmed = isUnconfirmedWriteFailure(error);
      // 行ごとの拒否の詳細は、kintone が拒否した（塊が取り消された）ときだけ示す。kintone のエラーコードの無い失敗（中継装置の JSON の errors など）を
      // 「このチャンクは全体が取り消されています」と並べると、「書き込まれたかどうか確認できません」と食い違う。
      const details = unconfirmed ? [] : describeKintoneRecordErrors(error, i, describeItem, describeField);
      const chunkSpan = unconfirmed && describeItem ? { first: describeItem(i), last: describeItem(i + chunk.length - 1) } : undefined;
      const appends = !!options.appends;
      const doneSpan = appends && done > 0 && describeItem ? { first: describeItem(0), last: describeItem(done - 1) } : undefined;
      const wrapped = new Error(describeBatchWriteFailure(label, { done, from: i + 1, to: i + chunk.length, total: items.length, unconfirmed, checkBeforeRetry, chunkSpan, ...(appends ? { appends, doneSpan } : {}) }, error, details));
      (wrapped as any).partial = { done, from: i + 1, to: i + chunk.length, total: items.length, ...(unconfirmed ? { unconfirmed } : {}) };
      (wrapped as any).original = error;
      // 画面（ステータス）に先頭の数件を出すための、全体での行番号・フィールド名つきの行（kintoneErrorDetail.ts の kintoneErrorDetailsOf）。
      // 空でも持たせる（kintoneErrorDetailsOf が元のエラーの errors まで降りて、確認できない塊の errors を拒否の行として出さないように）。
      (wrapped as any).kintoneErrorDetails = details;
      throw wrapped;
    }
    done += chunk.length;
    if (onProgress) onProgress(done, items.length);
  }
  return done;
}
