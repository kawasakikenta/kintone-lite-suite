'use strict';

import { SYSTEM_FIELD_TYPES } from '../constants.js';
import { canonicalAppId, deepClone, kusConfirm, normalizeIdInputText, summarizeList } from '../utils.js';
import { apiGet, buildApiPrefix, decorateRevisionConflict, isRevisionConflictError, pickRevision } from '../api.js';
import { isSettingsWriteUnconfirmed, writeSettingsWithRevision } from '../settingsWrite.js';
import { isCancelRequested, isRunCancelledError } from '../runControl.js';
import { createCancelReport, isCancelReportError, isCancelStop } from './run-cancel-summary.js';
import { collectFormulaRefs, rewriteFormulaRefs } from './field.js';
import { KINTONE_ERROR_SCREEN_LIMIT, abbreviateKintoneErrorMessage, kintoneErrorDetailsOf } from '../kintoneErrorDetail.js';

/** アプリID・ゲストIDは数値のみ。URL パスに組み込まれるため、空でも数値でもない値は呼び出し前に止める。 */
function assertNumericIds(appId: unknown, guestId: unknown, appLabel: string) {
  if (!/^\d+$/.test(String(appId ?? '').trim())) throw new Error(`${appLabel}アプリIDは半角数字で入力してください`);
  if (String(guestId ?? '').trim() && !/^\d+$/.test(String(guestId).trim())) throw new Error(`${appLabel}ゲストスペースIDは半角数字で入力してください`);
}

const hasOwn = (obj: unknown, key: string) => Object.prototype.hasOwnProperty.call(obj ?? {}, key);

function filterWritable(props: any) {
  const out: Record<string, any> = {};
  for (const [k, def] of Object.entries(props || {}) as Array<[string, any]>) {
    if (!def || typeof def !== 'object') continue;
    if (SYSTEM_FIELD_TYPES.has(def.type)) continue;
    const cloned = deepClone(def);
    if (cloned.type === 'SUBTABLE' && cloned.fields && typeof cloned.fields === 'object') {
      const writableChildren: Record<string, any> = {};
      for (const [ck, cdef] of Object.entries(cloned.fields) as Array<[string, any]>) {
        if (!cdef || typeof cdef !== 'object') continue;
        if (SYSTEM_FIELD_TYPES.has(cdef.type)) continue;
        writableChildren[ck] = cdef;
      }
      cloned.fields = writableChildren;
    }
    out[k] = cloned;
  }
  return out;
}

function convertLookup(fieldDef: any, map: Record<string, any>) {
  const def: any = deepClone(fieldDef || ({} as any));
  if (!Object.keys(map).length) return { def, changed: false };
  let changed = false;
  const walk = (node: any) => {
    if (!node || typeof node !== 'object') return;
    const lookupRel = node.lookup?.relatedApp;
    if (lookupRel?.app != null) {
      const after = hasOwn(map, String(lookupRel.app)) ? map[String(lookupRel.app)] : undefined;
      if (after && String(after) !== String(lookupRel.app)) {
        node.lookup.relatedApp.app = String(after);
        delete node.lookup.relatedApp.code;
        changed = true;
      }
    }
    const refRel = node.referenceTable?.relatedApp;
    if (refRel?.app != null) {
      const after = hasOwn(map, String(refRel.app)) ? map[String(refRel.app)] : undefined;
      if (after && String(after) !== String(refRel.app)) {
        node.referenceTable.relatedApp.app = String(after);
        delete node.referenceTable.relatedApp.code;
        changed = true;
      }
    }
    if (node.type === 'SUBTABLE' && node.fields) Object.values(node.fields).forEach(walk);
  };
  walk(def);
  return { def, changed };
}

function validateNumericId(value: unknown, label: string, required = false): string {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    if (required) throw new Error(`${label}を入力してください`);
    return '';
  }
  if (!/^\d+$/.test(trimmed)) {
    throw new Error(`${label}は半角数字で入力してください: ${trimmed}`);
  }
  return trimmed;
}

/**
 * テキストエリアの JSON を properties マップへ正規化する。
 * `{ "properties": {...} }` と `{ code: def, ... }` の両形式を受け付け、
 * JSON.parse の生メッセージではなく利用者向けの説明を返す。
 */
export function parseFieldJsonInput(text: unknown): Record<string, any> {
  const raw = String(text ?? '').trim();
  if (!raw) throw new Error('フィールドJSONを入力してください');
  let parsed: any;
  try {
    parsed = JSON.parse(raw);
  } catch (e: any) {
    throw new Error(`フィールドJSONを解析できません（「整形」ボタンで位置を確認してください）: ${e?.message || String(e)}`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('フィールドJSONは { "properties": { ... } } 形式のオブジェクトで入力してください');
  }
  const props = parsed.properties && typeof parsed.properties === 'object' ? parsed.properties : parsed;
  if (!Object.keys(props).length) throw new Error('フィールドJSONに反映対象のフィールドがありません');
  for (const [code, definition] of Object.entries(props) as Array<[string, any]>) {
    if (!definition || typeof definition !== 'object' || Array.isArray(definition)) {
      throw new Error(`フィールドコード「${code}」の定義がオブジェクトではありません`);
    }
    if (!String(definition.type || '').trim()) {
      throw new Error(`フィールドコード「${code}」の定義に type がありません`);
    }
  }
  return props;
}

const POSITIVE_APP_ID = /^[1-9]\d*$/;

/** 参照先変換のアプリIDを理由の文に出すときの書き方。空は「（空）」、文字列・数値以外は JSON の書き方で示す。 */
function lookupMapIdLabel(value: unknown): string {
  if (value == null) return '（空）';
  if (typeof value === 'string' || typeof value === 'number') return normalizeIdInputText(value).trim() || '（空）';
  const text = JSON.stringify(value) ?? String(value);
  return text.length > 40 ? `${text.slice(0, 40)}…` : text;
}

/**
 * 参照先変換（ルックアップ・関連レコード一覧の参照先アプリIDの付け替え）の JSON を読む。
 * キーと値は全角数字を半角にしてから（normalizeIdInputText）、正の整数かを確かめる。
 * 正の整数でないもの（空・数字でない・0 や 0 始まり・文字列と数値以外）があれば、反映の前に理由を示して止める
 * （黙って捨てたりそのまま使ったりすると、参照先が変換されないまま反映先へ書き込まれるため）。
 */
export function parseLookupMapInput(text: unknown): Record<string, string> {
  // 全角カンマは JSON の区切りとしても読めるよう、解析の前に半角にする（キー・値の全角数字は 1 つずつ半角にする）
  const raw = String(text ?? '').replace(/，/g, ',').trim();
  const out: Record<string, string> = {};
  if (!raw) return out;
  let parsed: any;
  try {
    parsed = JSON.parse(raw);
  } catch (e: any) {
    throw new Error(`Lookup AppID 変換 JSON を解析できません: ${e?.message || String(e)}`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Lookup AppID 変換 JSON は {"旧AppID":"新AppID"} 形式で入力してください');
  }
  for (const [k, v] of Object.entries(parsed) as Array<[string, unknown]>) {
    const from = normalizeIdInputText(k).trim();
    const to = typeof v === 'string' || typeof v === 'number' ? normalizeIdInputText(v).trim() : '';
    if (!POSITIVE_APP_ID.test(from) || !POSITIVE_APP_ID.test(to)) {
      throw new Error(`参照先変換のアプリIDには正の整数を指定してください（「${lookupMapIdLabel(k)}」→「${lookupMapIdLabel(v)}」）`);
    }
    // 全角と半角で同じ旧アプリIDを書いたときは 1 つにまとめる。変換先が違えばどちらを使うか決められないので止める
    if (hasOwn(out, from) && out[from] !== to) {
      throw new Error(`参照先変換で旧アプリID ${from} が複数の変換先（${out[from]}、${to}）に指定されています`);
    }
    out[from] = to;
  }
  return out;
}

function withPartialNotice(error: any, notice: string): any {
  const wrapped = new Error(`${notice}\n${error?.message != null ? String(error.message) : String(error)}`) as any;
  for (const key of ['revisionConflict', 'writeUnconfirmed', 'original', 'code', 'id', '__apiDiag', 'stack']) {
    if (error && error[key] !== undefined) wrapped[key] = error[key];
  }
  return wrapped;
}

/**
 * 反映前の入力検査。実行時に失敗する入力（数値でないID・type の無い定義・不正な変換 JSON など）を
 * 確認画面へ進む前に利用者へ示すための純粋関数。問題が無ければ空文字を返す。
 */
export function findFieldApplyProblem(input: { targetAppId: string; targetGuestId: string; fieldJson: string; lookupMapJson: string }): string {
  const appId = String(input.targetAppId ?? '').trim();
  if (!appId) return '反映先アプリIDを指定してください。';
  try {
    assertNumericIds(appId, input.targetGuestId, '反映先');
    parseFieldJsonInput(input.fieldJson);
    parseLookupMapInput(input.lookupMapJson);
  } catch (e: any) {
    return String(e?.message || e);
  }
  return '';
}

export interface FieldApplyPlan {
  adds: Record<string, any>;
  updates: Record<string, any>;
  skippedSystem: string[];
  skippedExisting: string[];
  lookupConverted: string[];
  logs: string[];
}

/**
 * 反映前の計画。API には触れないので、確認ダイアログと単体テストで同じ結果を使える。
 */
export function planFieldApply(
  incoming: Record<string, any>,
  currentProps: Record<string, any>,
  lookupMap: Record<string, string>,
  overwrite: boolean
): FieldApplyPlan {
  const plan: FieldApplyPlan = { adds: {}, updates: {}, skippedSystem: [], skippedExisting: [], lookupConverted: [], logs: [] };
  const currentMap = currentProps || {};
  const existingSubtableOwnerByChildCode = new Map<string, string>();
  for (const [tblCode, tblDef] of Object.entries(currentMap) as Array<[string, any]>) {
    if (tblDef?.type === 'SUBTABLE' && tblDef.fields && typeof tblDef.fields === 'object') {
      for (const [childKey, childDef] of Object.entries(tblDef.fields) as Array<[string, any]>) {
        existingSubtableOwnerByChildCode.set(childKey, tblCode);
        if (childDef?.code) existingSubtableOwnerByChildCode.set(String(childDef.code), tblCode);
      }
    }
  }

  // トップレベル同士のコード重複（コード変更の連鎖・入れ替えを含む）は findFieldCodeConflicts が
  // 最終状態で判定する。ここではサブテーブルの子フィールドが絡む階層をまたいだ重複だけを止める。
  const seenTopLevelCodes = new Map<string, string>();
  const seenChildOwnerByCode = new Map<string, string>();
  for (const [code, rawDef] of Object.entries(incoming || {}) as Array<[string, any]>) {
    const writable = filterWritable({ [code]: rawDef });
    if (!writable[code]) {
      plan.skippedSystem.push(code);
      plan.logs.push(`SKIP ${code} (system)`);
      continue;
    }
    const { def, changed } = convertLookup(writable[code], lookupMap);
    if (changed) plan.lookupConverted.push(code);
    if (!def.code) def.code = code;

    const targetCode = String(def.code || code).trim();
    for (const tCode of new Set([code, targetCode])) {
      const childOwner = seenChildOwnerByCode.get(tCode);
      if (childOwner) {
        throw new Error(`フィールドコード「${tCode}」が入力JSON内の「${childOwner}」と重複しています`);
      }
      const subOwner = existingSubtableOwnerByChildCode.get(tCode);
      if (subOwner) {
        throw new Error(`フィールドコード「${tCode}」は既存のサブテーブル「${subOwner}」内の子フィールドと重複しています`);
      }
    }
    seenTopLevelCodes.set(code, code);
    seenTopLevelCodes.set(targetCode, code);

    if (def.type === 'SUBTABLE' && def.fields && typeof def.fields === 'object') {
      for (const [childKey, childDef] of Object.entries(def.fields) as Array<[string, any]>) {
        if (!childDef || typeof childDef !== 'object') continue;
        if (!childDef.code) childDef.code = childKey;
        const childTarget = String(childDef.code || childKey).trim();
        for (const cCode of new Set([childKey, childTarget])) {
          const prevOwner = seenChildOwnerByCode.get(cCode) || seenTopLevelCodes.get(cCode);
          if (prevOwner) {
            throw new Error(`サブテーブル「${code}」の子フィールドコード「${cCode}」が入力JSON内の「${prevOwner}」と重複しています`);
          }
          if (hasOwn(currentMap, cCode) && currentMap[cCode] && cCode !== code && cCode !== targetCode) {
            throw new Error(`サブテーブル「${code}」の子フィールドコード「${cCode}」が既存のトップレベルフィールドと重複しています`);
          }
          const otherSub = existingSubtableOwnerByChildCode.get(cCode);
          if (otherSub && otherSub !== code && otherSub !== targetCode) {
            throw new Error(`サブテーブル「${code}」の子フィールドコード「${cCode}」が別サブテーブル「${otherSub}」内の子フィールドと重複しています`);
          }
        }
        seenChildOwnerByCode.set(childKey, `${code}.${childKey}`);
        seenChildOwnerByCode.set(childTarget, `${code}.${childTarget}`);
      }
    }

    if (hasOwn(currentMap, code) && currentMap[code]) {
      if (overwrite) {
        const curType = String(currentMap[code]?.type || '').trim();
        const nextType = String(def.type || '').trim();
        if (curType && nextType && curType !== nextType) {
          throw new Error(`フィールド「${code}」の type が一致しません（既存: ${curType} / 入力: ${nextType}）。既存フィールドの型変更はできません`);
        }
        if (def.type === 'SUBTABLE' && def.fields && currentMap[code]?.fields) {
          for (const [childKey, childDef] of Object.entries(def.fields) as Array<[string, any]>) {
            const existingChild = hasOwn(currentMap[code].fields, childKey) ? currentMap[code].fields[childKey] : undefined;
            const curChildType = String(existingChild?.type || '').trim();
            const nextChildType = String(childDef?.type || '').trim();
            if (curChildType && nextChildType && curChildType !== nextChildType) {
              throw new Error(`サブテーブル「${code}」内の子フィールド「${childKey}」の type が一致しません（既存: ${curChildType} / 入力: ${nextChildType}）`);
            }
          }
        }
        plan.updates[code] = def;
        plan.logs.push(`UPDATE ${code}${changed ? ' (参照先AppID変換)' : ''}`);
      } else {
        plan.skippedExisting.push(code);
        plan.logs.push(`SKIP ${code} (exists)`);
      }
    } else {
      plan.adds[code] = def;
      plan.logs.push(`ADD ${code}${changed ? ' (参照先AppID変換)' : ''}`);
    }
  }
  return plan;
}

function listCodes(map: Record<string, any>, limit = 10): string {
  const keys = Object.keys(map);
  const shown = keys.slice(0, limit).map((key) => (map[key]?.code && map[key].code !== key ? `${key} → ${map[key].code}` : key));
  return shown.join('、') + (keys.length > limit ? ` ほか${keys.length - limit}件` : '');
}

/**
 * 反映すると同じフィールドコードが複数できる組み合わせを、書き込み前に洗い出す。
 * 追加（POST）は更新（PUT）より先に実行されるので、追加するコードは「現在の」フィールドと、
 * 更新後のコード（コード変更を含む）は追加分を含めた最終状態と照合する。
 * API 側で拒否されても、追加だけが反映された状態で止まってしまうため。
 */
export function findFieldCodeConflicts(plan: FieldApplyPlan, currentProps: Record<string, any>): string[] {
  const current = currentProps || {};
  const conflicts: string[] = [];
  const finalCount = new Map<string, number>();
  const count = (code: string) => finalCount.set(code, (finalCount.get(code) || 0) + 1);
  for (const key of Object.keys(current)) count(hasOwn(plan.updates, key) ? String(plan.updates[key]?.code || key) : key);
  for (const [key, def] of Object.entries(plan.adds)) count(String(def?.code || key));
  for (const [key, def] of Object.entries(plan.adds)) {
    const code = String(def?.code || key);
    // 現在のフィールドと重なる追加、または入力内の別の追加・コード変更と同じコードになる追加
    if (hasOwn(current, code) || (finalCount.get(code) || 0) > 1) conflicts.push(`${key}${code !== key ? ` → ${code}` : ''}`);
  }
  for (const [key, def] of Object.entries(plan.updates)) {
    const code = String(def?.code || key);
    if (code !== key && (finalCount.get(code) || 0) > 1) conflicts.push(`${key} → ${code}`);
  }
  return conflicts;
}

export interface FieldMissingReference {
  /** 参照している側のフィールドコード（テーブルの中は「テーブル.子」） */
  field: string;
  kind: 'calc' | 'lookup' | 'reference' | 'renamed';
  /** 反映後のフォームに無いコード */
  missing: string[];
}

const MISSING_REFERENCE_KIND_LABEL: Record<FieldMissingReference['kind'], string> = {
  calc: '計算式',
  lookup: 'ルックアップのコピー先',
  reference: '関連レコード一覧の条件',
  renamed: '計算式・コピー先など（コードを変更するフィールドを参照）'
};

/** 反映後のフォームにあるフィールドコード（現在の設定にコード変更を適用し、追加分を加えたもの）と、コード変更で無くなるコード。 */
function finalFieldCodes(plan: FieldApplyPlan, current: Record<string, any>): { codes: Set<string>; renamedAway: Set<string> } {
  const codes = new Set<string>();
  const renamedAway = new Set<string>();
  const addDef = (key: string, def: any, update: any) => {
    const code = String(update?.code || def?.code || key);
    codes.add(code);
    if (code !== key) renamedAway.add(key);
    if (def?.type === 'SUBTABLE') {
      for (const [childKey, childDef] of Object.entries(def.fields || {}) as Array<[string, any]>) {
        const childCode = String(update?.fields?.[childKey]?.code || childDef?.code || childKey);
        codes.add(childCode);
        if (childCode !== childKey) renamedAway.add(childKey);
      }
    }
  };
  for (const [key, def] of Object.entries(current)) addDef(key, def, hasOwn(plan.updates, key) ? plan.updates[key] : undefined);
  for (const [key, def] of Object.entries(plan.adds)) addDef(key, def, undefined);
  // 同じコードが別のフィールドに付け直された場合（入れ替え）は、無くなったことにしない
  for (const code of codes) renamedAway.delete(code);
  return { codes, renamedAway };
}

/** 1 つのフィールド定義が参照する、この JSON のアプリ内のフィールドコード。 */
function referencedFieldCodes(def: any): Array<{ kind: FieldMissingReference['kind']; codes: string[] }> {
  const out: Array<{ kind: FieldMissingReference['kind']; codes: string[] }> = [];
  // 計算フィールドに加えて、文字列（1行）の自動計算も expression でフィールドを参照する
  if (typeof def?.expression === 'string' && def.expression) out.push({ kind: 'calc', codes: collectFormulaRefs(def.expression) });
  if (def?.lookup && Array.isArray(def.lookup.fieldMappings)) out.push({ kind: 'lookup', codes: def.lookup.fieldMappings.map((item: any) => String(item?.field || '')).filter(Boolean) });
  const condition = def?.referenceTable?.condition?.field;
  if (typeof condition === 'string' && condition) out.push({ kind: 'reference', codes: [condition] });
  return out;
}

/**
 * 反映後のフォームに無いフィールドを参照する定義（計算式の参照先、ルックアップのコピー先、関連レコード一覧の条件）を洗い出す。
 * kintone は存在しないフィールドを参照する定義を拒否するため、書き込む前に確認画面で示す。
 * 追加・更新するフィールドは反映後のフォームと照合し、反映しない既存のフィールドは、コード変更で無くなるコードを参照している場合だけ示す。
 */
export function findMissingFieldReferences(plan: FieldApplyPlan, currentProps: Record<string, any>): FieldMissingReference[] {
  const current = currentProps || {};
  const { codes, renamedAway } = finalFieldCodes(plan, current);
  const found: FieldMissingReference[] = [];
  const check = (field: string, def: any, onlyRenamed: boolean) => {
    for (const { kind, codes: refs } of referencedFieldCodes(def)) {
      const selfCode = String(def?.code || '');
      const missing = [...new Set(refs)].filter((code) => (onlyRenamed ? renamedAway.has(code) : !codes.has(code)) && code !== selfCode);
      if (missing.length) found.push({ field, kind: onlyRenamed ? 'renamed' : kind, missing });
    }
  };
  const visit = (key: string, def: any, onlyRenamed: boolean) => {
    check(key, def, onlyRenamed);
    if (def?.type === 'SUBTABLE') for (const [childKey, childDef] of Object.entries(def.fields || {})) check(`${key}.${childKey}`, childDef, onlyRenamed);
  };
  for (const [key, def] of Object.entries(plan.adds)) visit(key, def, false);
  for (const [key, def] of Object.entries(plan.updates)) visit(key, def, false);
  if (renamedAway.size) {
    for (const [key, def] of Object.entries(current)) {
      if (hasOwn(plan.updates, key)) continue;
      visit(key, def, true);
    }
  }
  return found;
}

/** 最終確認に示す、参照先が無いフィールドの警告（無ければ空）。 */
export function describeMissingFieldReferences(missing: FieldMissingReference[], limit = 8): string[] {
  if (!missing.length) return [];
  const shown = missing.slice(0, limit).map((item) => `・${item.field}（${MISSING_REFERENCE_KIND_LABEL[item.kind]}）: ${item.missing.join('、')}`);
  return [
    '⚠ 次のフィールドは、反映後のフォームに無いフィールドを参照しています。kintone に拒否される可能性があります:',
    ...shown,
    ...(missing.length > limit ? [`…ほか ${missing.length - limit} 件`] : []),
    '参照先のフィールドも JSON に加えるか、反映先に作ってから反映してください。'
  ];
}

export function buildFieldApplyConfirmText(targetAppId: string, targetGuestId: string, plan: FieldApplyPlan, missing: FieldMissingReference[] = []): string {
  const addCount = Object.keys(plan.adds).length;
  const updateCount = Object.keys(plan.updates).length;
  const skipCount = plan.skippedSystem.length + plan.skippedExisting.length;
  return [
    `反映先 App ${targetAppId}${targetGuestId ? `（ゲストスペース ${targetGuestId}）` : ''} のプレビューへフィールドを反映します。`,
    `追加 ${addCount}件 / 更新 ${updateCount}件 / スキップ ${skipCount}件${plan.lookupConverted.length ? ` / 参照先AppID変換 ${plan.lookupConverted.length}件` : ''}`,
    addCount ? `追加: ${listCodes(plan.adds)}` : '',
    updateCount ? `更新: ${listCodes(plan.updates)}` : '',
    '削除 0件（このツールはフィールドを削除しません）',
    updateCount ? '更新対象は、反映先の既存の定義を反映元の内容で置き換えます。' : '',
    ...describeMissingFieldReferences(missing),
    '本番は変わりません（公開は kintone の設定画面で行います）。実行しますか？'
  ].filter(Boolean).join('\n');
}

function attachLogsToError(err: unknown, logs: string[]): Error {
  const baseMessage = err instanceof Error ? err.message : String(err || 'エラーが発生しました');
  const combined = logs.length ? `${baseMessage}\n${logs.join('\n')}` : baseMessage;
  const wrapped = new Error(combined);
  if (err && typeof err === 'object') {
    Object.assign(wrapped, err);
    wrapped.message = combined;
  }
  return wrapped;
}

interface FieldTargetInspection {
  prefix: string;
  current: any;
  plan: FieldApplyPlan;
  addCount: number;
  updateCount: number;
  skipCount: number;
  /** 反映後にフィールドコードが重複する組み合わせ（空なら問題なし） */
  conflicts: string[];
  /** GET で得た revision（無ければ空文字） */
  revision: string;
  /** 反映後のフォームに無いフィールドを参照する定義（空なら問題なし） */
  missingRefs: FieldMissingReference[];
}

/** 反映先プレビューのフィールド設定と revision を取得し、反映計画を作る（書き込みはしない）。 */
async function inspectFieldTarget(
  tgtApp: string,
  tgtGuest: string,
  incoming: Record<string, any>,
  lookupMap: Record<string, string>,
  overwrite: boolean
): Promise<FieldTargetInspection> {
  const prefix = buildApiPrefix(tgtGuest, true);
  const current = await apiGet(prefix, '/app/form/fields.json', { app: tgtApp });
  const plan = planFieldApply(incoming, current.properties || ({} as any), lookupMap, overwrite);
  return {
    prefix,
    current,
    plan,
    addCount: Object.keys(plan.adds).length,
    updateCount: Object.keys(plan.updates).length,
    skipCount: plan.skippedSystem.length + plan.skippedExisting.length,
    conflicts: findFieldCodeConflicts(plan, current.properties || ({} as any)),
    revision: pickRevision(current),
    missingRefs: findMissingFieldReferences(plan, current.properties || ({} as any))
  };
}

const FIELD_CODE_CONFLICT_MESSAGE = (conflicts: string[]) =>
  `反映後のフィールドコードが既存のフィールドと重複するため、何も反映せずに中止しました: ${conflicts.join('、')}`;
const FIELD_REVISION_MISSING_MESSAGE = '反映先のフィールド設定の revision を確認できないため反映を中止しました。最新の設定を取得し直してください';
/** 応答が届かず反映されたか分からないときの、確かめ方。 */
const FIELD_ADD_UNCONFIRMED_CHECK = '以降の書き込みはしていません。kintone で反映先アプリのフォームの設定を開き、追加するフィールドがあるか確認してから再実行してください。';
const FIELD_UPDATE_UNCONFIRMED_CHECK = 'kintone で反映先アプリのフォームの設定を開き、更新するフィールドが反映元の内容になっているか確認してください。';

/**
 * 計画の追加（POST）→更新（PUT）を、事前に取得した revision を添えて順に送る。
 * 競合・中止・失敗は logs に記録したうえで例外にして呼び出し元へ返す（部分成功を隠さない）。
 */
async function writeFieldPlan(
  ctx: { prefix: string; tgtApp: string; plan: FieldApplyPlan; revision: string; logs: string[] },
  setStatus: (message: string, isError?: boolean) => void
): Promise<void> {
  const { prefix, tgtApp, plan, logs } = ctx;
  let revision = ctx.revision;
  const addCount = Object.keys(plan.adds).length;
  const updateCount = Object.keys(plan.updates).length;
  const withRevision = (body: Record<string, unknown>) => (revision ? { ...body, revision } : body);
  if (addCount) {
    setStatus(`フィールド追加中... (${addCount}件)`);
    try {
      // 応答が届かなかったときは、読み直して反映されていないと確かめたときだけ送り直す（settingsWrite.ts）。
      const res = await writeSettingsWithRevision('POST', prefix, '/app/form/fields.json', withRevision({ app: tgtApp, properties: plan.adds }), { subject: 'フィールド追加', howToCheck: FIELD_ADD_UNCONFIRMED_CHECK });
      const nextRevision = pickRevision(res);
      if (!/^\d+$/.test(nextRevision)) {
        logs.push(`OK フィールド追加 ${addCount}件 (revision 不明)`);
        throw new Error('フィールド追加は完了しましたが、更新後の revision を確認できないため以降の反映を中止しました。差分を取得し直して状態を確認してください');
      }
      revision = nextRevision;
      logs.push(`OK フィールド追加 ${addCount}件${revision ? ` (revision ${revision})` : ''}`);
    } catch (e) {
      if (isRunCancelledError(e)) {
        // 追加のリクエストは送る前に止まっている。更新も未実行であることを件数つきで伝える。
        logs.push(`未実行（中止） フィールド追加 ${addCount}件${updateCount ? ` / フィールド更新 ${updateCount}件` : ''}`);
        throw createCancelReport(0, addCount + updateCount, logs);
      }
      if (isSettingsWriteUnconfirmed(e)) {
        logs.push(`不明 フィールド追加 ${addCount}件（反映されたか分かりません）${updateCount ? ` / 未実行 フィールド更新 ${updateCount}件` : ''}`);
      } else if (!logs.some((l) => l.startsWith('OK フィールド追加'))) {
        logs.push(`NG フィールド追加 ${addCount}件`);
      }
      throw attachLogsToError(decorateRevisionConflict(e, 'フィールド追加'), logs);
    }
  }
  if (updateCount) {
    setStatus(`フィールド更新中... (${updateCount}件)`);
    try {
      const res = await writeSettingsWithRevision('PUT', prefix, '/app/form/fields.json', withRevision({ app: tgtApp, properties: plan.updates }), { subject: 'フィールド更新', howToCheck: FIELD_UPDATE_UNCONFIRMED_CHECK });
      const nextRevision = pickRevision(res);
      if (!/^\d+$/.test(nextRevision)) {
        logs.push(`OK フィールド更新 ${updateCount}件 (revision 不明)`);
        throw new Error('フィールド更新は完了しましたが、更新後の revision を確認できません。差分を取得し直して状態を確認してください');
      }
      revision = nextRevision;
      logs.push(`OK フィールド更新 ${updateCount}件${revision ? ` (revision ${revision})` : ''}`);
    } catch (e) {
      if (isRunCancelledError(e)) {
        logs.push(`未実行（中止） フィールド更新 ${updateCount}件${addCount ? '（追加 ' + addCount + '件は反映済み）' : ''}`);
        throw createCancelReport(addCount, addCount + updateCount, logs);
      }
      const unconfirmed = isSettingsWriteUnconfirmed(e);
      if (unconfirmed) {
        logs.push(`不明 フィールド更新 ${updateCount}件（反映されたか分かりません）${addCount ? '（追加 ' + addCount + '件は反映済み）' : ''}`);
      } else if (!logs.some((l) => l.startsWith('OK フィールド更新'))) {
        logs.push(`NG フィールド更新 ${updateCount}件${addCount ? '（追加 ' + addCount + '件は反映済み）' : ''}`);
      }
      let failure = decorateRevisionConflict(e, 'フィールド更新');
      // 例外ではログが渡らないため、追加が反映済みであることをエラー文面の先頭に含める（部分成功を隠さない）
      if (addCount) failure = withPartialNotice(failure, unconfirmed
        ? `フィールド追加 ${addCount}件は反映済みです。フィールド更新 ${updateCount}件は反映されたか分かりません。`
        : `フィールド追加 ${addCount}件は反映済みですが、フィールド更新 ${updateCount}件は反映されませんでした。`);
      // 完了済みの処理があるときだけログを添える（何も反映されていなければ元のエラーのまま）
      throw logs.some((l) => l.startsWith('OK ')) ? attachLogsToError(failure, logs) : failure;
    }
  }
}

/**
 * フィールド定義 JSON を反映先プレビューへ追加・更新する。
 * - GET で得た revision を POST/PUT に添え、競合時は上書きせず利用者へ通知する
 * - 反映前に対象アプリと件数を最終確認する（opts.skipConfirm で省略可）
 */
export async function runFieldApplyStandalone(opts, setStatus) {
  const { targetAppId, targetGuestId, fieldJson, lookupMapJson, overwrite } = opts;
  const tgtApp = validateNumericId(targetAppId, '反映先アプリID', true);
  const tgtGuest = validateNumericId(targetGuestId, '反映先ゲストスペースID', false);
  const incoming = parseFieldJsonInput(fieldJson);
  const lookupMap = parseLookupMapInput(lookupMapJson);

  setStatus('反映先のフィールド設定を取得中...');
  const { prefix, plan, addCount, updateCount, skipCount, conflicts, revision, missingRefs } = await inspectFieldTarget(tgtApp, tgtGuest, incoming, lookupMap, !!overwrite);
  const logs = [...plan.logs];

  if (!addCount && !updateCount) {
    setStatus(`追加・更新対象がありません（スキップ ${skipCount}件）`, true);
    logs.push('反映対象なし');
    return logs;
  }
  if (conflicts.length) throw new Error(FIELD_CODE_CONFLICT_MESSAGE(conflicts));
  if (!/^\d+$/.test(revision)) throw new Error(FIELD_REVISION_MISSING_MESSAGE);
  if (!opts.skipConfirm && !kusConfirm(buildFieldApplyConfirmText(tgtApp, tgtGuest, plan, missingRefs))) {
    setStatus('フィールド反映をキャンセルしました');
    logs.push('キャンセル');
    return logs;
  }

  await writeFieldPlan({ prefix, tgtApp, plan, revision, logs }, setStatus);

  setStatus(`反映先プレビューへフィールドを反映しました（追加 ${addCount}件 / 更新 ${updateCount}件 / スキップ ${skipCount}件）`);
  return logs;
}

// ---------------------------------------------------------------------------
// 複数の反映先（環境内の全アプリを含む）へまとめて反映
// ---------------------------------------------------------------------------

/** まとめて反映する反映先 1 件（アプリごとにゲストスペースを変えられる）。 */
export interface FieldMultiTarget {
  appId: string;
  guestId?: string;
  appName?: string;
}

/** unconfirmed: 書き込みの応答が届かず、反映されたか分からない（成功とも失敗とも数えない） */
export type FieldMultiStatus = 'success' | 'unchanged' | 'failed' | 'conflict' | 'unconfirmed' | 'not-run';

export const FIELD_MULTI_STATUS_LABEL: Record<FieldMultiStatus, string> = {
  success: '成功',
  unchanged: 'スキップ（変更なし）',
  failed: '失敗',
  conflict: '競合',
  unconfirmed: '反映されたか不明',
  'not-run': '未実行（中止）'
};

export interface FieldMultiTargetResult {
  appId: string;
  guestId: string;
  appName: string;
  status: FieldMultiStatus;
  /** 事前確認の計画件数（失敗した事前確認では 0） */
  add: number;
  update: number;
  skip: number;
  /** 事前確認で止まったか、反映中に止まったか */
  phase: 'precheck' | 'apply';
  /** 利用者向けの説明（失敗理由・競合・中止時に反映済みだった内容など） */
  message: string;
  /** 反映後のフォームに無いフィールドを参照する定義（事前確認の結果。最終確認に警告として示す） */
  missingRefs?: FieldMissingReference[];
  /** kintone が受け付けなかった項目（入力エラーの errors。どのフィールドの何かを言葉にした全件）。message には先頭の数件だけ入る */
  errorDetails?: string[];
}

export interface FieldMultiApplyReport {
  results: FieldMultiTargetResult[];
  counts: Record<FieldMultiStatus, number>;
  totals: { add: number; update: number; skip: number };
  /** 最終確認で「いいえ」を選んだ（何も書き込んでいない） */
  declined: boolean;
  /** 反映中に中止された */
  cancelled: boolean;
  /** ステータス欄に出す 1 行 */
  headline: string;
  tone: 'ok' | 'warn' | 'err' | 'info';
  /** 結果欄に出す、対象ごとの行 */
  lines: string[];
}

interface NormalizedFieldMultiTarget { appId: string; guestId: string; appName: string }

function fieldMultiLabel(t: { appId: string; guestId: string; appName: string }): string {
  return `App ${t.appId}${t.appName ? `「${t.appName}」` : ''}${t.guestId ? `（ゲストスペース ${t.guestId}）` : ''}`;
}

/** 数値でない ID は例外で止める。同じアプリ・ゲストスペースの重複は 1 件にまとめる（「07」と「7」も同じアプリとしてまとめ、同じアプリへ 2 回書き込まない）。 */
function normalizeFieldMultiTargets(targets: unknown): NormalizedFieldMultiTarget[] {
  const list = Array.isArray(targets) ? targets : [];
  const seen = new Set<string>();
  const out: NormalizedFieldMultiTarget[] = [];
  list.forEach((raw: any, index) => {
    const appId = String(raw?.appId ?? '').trim();
    const guestId = String(raw?.guestId ?? '').trim();
    if (!appId && !guestId) return;
    const label = `まとめて反映する反映先の${index + 1}件目の`;
    const app = canonicalAppId(validateNumericId(appId, `${label}アプリID`, true));
    const guest = validateNumericId(guestId, `${label}ゲストスペースID`, false);
    const key = `${app}::${guest}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ appId: app, guestId: guest, appName: String(raw?.appName ?? '').trim() });
  });
  if (!out.length) throw new Error('まとめて反映する反映先を 1 件以上指定してください');
  return out;
}

/**
 * まとめて反映する前の入力検査。実行時に失敗する入力を確認画面へ進む前に利用者へ示す純粋関数。
 * 問題が無ければ空文字を返す。
 */
export function findFieldMultiApplyProblem(input: { targets: FieldMultiTarget[]; fieldJson: string; lookupMapJson: string }): string {
  try {
    normalizeFieldMultiTargets(input.targets);
    parseFieldJsonInput(input.fieldJson);
    parseLookupMapInput(input.lookupMapJson);
  } catch (e: any) {
    return String(e?.message || e);
  }
  return '';
}

function singleLineMessage(error: unknown): string {
  // kintone が受け付けなかった項目ごとの行は、先頭の数件と「ほか N 件」にする（全件は errorDetails。kintoneErrorDetail.ts）
  const message = abbreviateKintoneErrorMessage(error instanceof Error ? error.message : String((error as any)?.message ?? error ?? 'エラーが発生しました'), error);
  // 内部ログの「NG …」「不明 …」行は説明の重複になるので除き、反映済みの内訳（OK …）は残す。通信の詳細（[API] GET …）は利用者向けの結果に出さない。
  return message.split('\n').map((line) => line.trim()).filter((line) => line && !line.startsWith('NG ') && !line.startsWith('不明 ') && !line.startsWith('[API]')).join(' / ');
}

/** kintone が受け付けなかった項目（全件）。無ければ空のオブジェクト（結果に項目を足さない）。 */
function errorDetailsOf(error: unknown): { errorDetails?: string[] } {
  const details = kintoneErrorDetailsOf(error);
  return details.length ? { errorDetails: details } : {};
}

function countByStatus(results: FieldMultiTargetResult[]): Record<FieldMultiStatus, number> {
  const counts: Record<FieldMultiStatus, number> = { success: 0, unchanged: 0, failed: 0, conflict: 0, unconfirmed: 0, 'not-run': 0 };
  for (const r of results) counts[r.status] += 1;
  return counts;
}

function describePlanCounts(r: { add: number; update: number; skip: number }): string {
  return `追加 ${r.add} / 更新 ${r.update} / スキップ ${r.skip}`;
}

/** 事前確認の結果から、最終確認ダイアログに出す文面を作る。事前確認に失敗したアプリを先頭に示す。 */
export function buildFieldMultiConfirmText(prechecks: FieldMultiTargetResult[]): string {
  const ready = prechecks.filter((r) => r.status === 'success');
  const failed = prechecks.filter((r) => r.status === 'failed' || r.status === 'conflict');
  const unchanged = prechecks.filter((r) => r.status === 'unchanged');
  const sum = (key: 'add' | 'update' | 'skip') => ready.reduce((n, r) => n + r[key], 0);
  const lines = [
    ...failed.map((r) => `× ${fieldMultiLabel(r)}: 事前確認に失敗（${r.message}）`),
    ...ready.map((r) => `○ ${fieldMultiLabel(r)}: ${describePlanCounts(r)}${r.missingRefs?.length ? `\n   ⚠ 反映後のフォームに無いフィールドを参照: ${r.missingRefs.slice(0, 3).map((item) => `${item.field} → ${item.missing.join('、')}`).join(' / ')}${r.missingRefs.length > 3 ? ` ほか${r.missingRefs.length - 3}件` : ''}` : ''}`),
    ...unchanged.map((r) => `－ ${fieldMultiLabel(r)}: 変更なし（スキップ ${r.skip}）`)
  ];
  return [
    `${prechecks.length} 件の反映先のプレビューへフィールドを反映します。`,
    `反映する ${ready.length}件 / 変更なし ${unchanged.length}件 / 事前確認に失敗 ${failed.length}件（失敗したアプリには反映しません）`,
    `合計: 追加 ${sum('add')}件 / 更新 ${sum('update')}件 / スキップ ${sum('skip')}件`,
    '削除 0件（このツールはフィールドを削除しません）',
    ...(ready.some((r) => r.missingRefs?.length) ? ['⚠ 参照先のフィールドが反映後のフォームに無い反映先は、kintone に拒否される可能性があります。参照先のフィールドも JSON に加えるか、反映先に作ってから反映してください。'] : []),
    '',
    summarizeList(lines),
    '',
    '中止すると、まだ反映していないアプリは「未実行」になります（反映済みの分は取り消しません）。',
    '本番は変わりません（公開は kintone の設定画面で行います）。実行しますか？'
  ].join('\n');
}

function finishFieldMultiReport(results: FieldMultiTargetResult[], flags: { declined: boolean; cancelled: boolean }): FieldMultiApplyReport {
  const counts = countByStatus(results);
  const totals = results.filter((r) => r.status === 'success').reduce(
    (acc, r) => ({ add: acc.add + r.add, update: acc.update + r.update, skip: acc.skip + r.skip }),
    { add: 0, update: 0, skip: 0 }
  );
  const lines = results.flatMap((r) => {
    const detail = r.status === 'success' ? describePlanCounts(r) : r.status === 'unchanged' ? `スキップ ${r.skip}` : '';
    const row = `[${FIELD_MULTI_STATUS_LABEL[r.status]}] ${fieldMultiLabel(r)}${detail ? `: ${detail}` : ''}${r.message ? `${detail ? ' / ' : ': '}${r.message}` : ''}`;
    // 行には kintone が受け付けなかった項目の先頭の数件だけが入る。残りも読めるよう、行の下に全件を並べる（結果欄はコピー・保存できる）
    const all = r.errorDetails && r.errorDetails.length > KINTONE_ERROR_SCREEN_LIMIT
      ? [`    kintone が受け付けなかった項目（${r.errorDetails.length} 件）:`, ...r.errorDetails.map((line) => `    ・${line}`)]
      : [];
    return [row, ...all];
  });
  const problems = results.filter((r) => r.status === 'failed' || r.status === 'conflict' || r.status === 'unconfirmed');
  const parts: string[] = [];
  if (counts.unchanged) parts.push(`変更なし ${counts.unchanged} 件`);
  if (counts.unconfirmed) parts.push(`反映されたか分からない ${counts.unconfirmed} 件`);
  if (counts.conflict) parts.push(`競合 ${counts.conflict} 件`);
  if (counts.failed) parts.push(`失敗 ${counts.failed} 件`);
  if (counts['not-run']) parts.push(`未実行（中止） ${counts['not-run']} 件`);
  // 見出しは 1 行に収める。kintone が受け付けなかった項目があれば、1 行目の後ろに最初の項目だけを添える
  const reasonOf = (r: FieldMultiTargetResult) => (r.errorDetails?.length ? `${r.message.split(' / ')[0]} / ${r.errorDetails[0]}` : r.message);
  const firstProblem = problems[0] ? `（${fieldMultiLabel(problems[0])}: ${reasonOf(problems[0])}${problems.length > 1 ? ` ほか${problems.length - 1}件` : ''}）` : '';
  const total = results.length;
  let headline: string;
  let tone: FieldMultiApplyReport['tone'];
  if (flags.declined) {
    headline = `フィールド反映をキャンセルしました（何も書き込んでいません。${total} 件の反映先のうち ${counts.failed + counts.conflict} 件は事前確認に失敗）`;
    tone = 'info';
  } else if (flags.cancelled) {
    const done = counts.success + counts.unchanged + counts.failed + counts.conflict + counts.unconfirmed;
    headline = `中止しました（${done}/${total} 件を処理、残り ${counts['not-run']} 件は未実行）。成功 ${counts.success} 件${parts.filter((p) => !p.startsWith('未実行')).length ? `、${parts.filter((p) => !p.startsWith('未実行')).join('、')}` : ''}。反映済みの分は取り消していません${firstProblem}`;
    tone = 'warn';
  } else if (!counts.success && !problems.length && !counts['not-run']) {
    headline = `反映する変更がありませんでした（${total} 件すべて変更なし）`;
    tone = 'info';
  } else if (!counts.success && problems.length) {
    headline = `${total} 件のうち${counts.unconfirmed ? '反映を確かめられた' : '反映できた'}アプリはありません。${parts.join('、')}${firstProblem}`;
    tone = 'err';
  } else {
    headline = `${total} 件中 ${counts.success} 件を反映しました（追加 ${totals.add} / 更新 ${totals.update}）${parts.length ? `。${parts.join('、')}` : ''}${firstProblem}`;
    tone = problems.length || counts['not-run'] ? 'warn' : 'ok';
  }
  return { results, counts, totals, declined: flags.declined, cancelled: flags.cancelled, headline, tone, lines };
}

/**
 * 同じフィールド定義 JSON を、複数の反映先プレビューへ順に反映する。
 * 1. 全対象の現在の設定と revision を取得して反映計画を作る（失敗した対象は失敗として残す）
 * 2. 最終確認は 1 回だけ（対象数・合計・事前確認の失敗・アプリごとの内訳）
 * 3. 事前確認の revision を添えて 1 件ずつ反映する。競合・失敗した対象があっても次へ進む
 * 4. 中止すると以降の対象は「未実行（中止）」にして止める。本番へは公開しない
 */
export async function runFieldApplyMultiStandalone(
  opts: {
    targets: FieldMultiTarget[];
    fieldJson: string;
    lookupMapJson: string;
    overwrite?: boolean;
    skipConfirm?: boolean;
  },
  setStatus: (message: string, isError?: boolean) => void
): Promise<FieldMultiApplyReport> {
  const targets = normalizeFieldMultiTargets(opts.targets);
  const incoming = parseFieldJsonInput(opts.fieldJson);
  const lookupMap = parseLookupMapInput(opts.lookupMapJson);
  const overwrite = !!opts.overwrite;
  const total = targets.length;

  type Ready = { target: NormalizedFieldMultiTarget; inspection: FieldTargetInspection; entry: FieldMultiTargetResult };
  const results: FieldMultiTargetResult[] = [];
  const ready: Ready[] = [];
  const baseResult = (t: NormalizedFieldMultiTarget) => ({ appId: t.appId, guestId: t.guestId, appName: t.appName });

  // ---- 1. 事前確認（書き込みなし）。中止はここで止める（まだ何も書いていない） ----
  for (let i = 0; i < targets.length; i++) {
    const target = targets[i];
    setStatus(`反映先の現在の設定を確認中... (${i + 1}/${total}) ${fieldMultiLabel(target)}`);
    try {
      const inspection = await inspectFieldTarget(target.appId, target.guestId, incoming, lookupMap, overwrite);
      const counts = { add: inspection.addCount, update: inspection.updateCount, skip: inspection.skipCount };
      if (!inspection.addCount && !inspection.updateCount) {
        results.push({ ...baseResult(target), ...counts, status: 'unchanged', phase: 'precheck', message: '' });
      } else if (inspection.conflicts.length) {
        results.push({ ...baseResult(target), add: 0, update: 0, skip: inspection.skipCount, status: 'failed', phase: 'precheck', message: FIELD_CODE_CONFLICT_MESSAGE(inspection.conflicts) });
      } else if (!/^\d+$/.test(inspection.revision)) {
        results.push({ ...baseResult(target), add: 0, update: 0, skip: inspection.skipCount, status: 'failed', phase: 'precheck', message: FIELD_REVISION_MISSING_MESSAGE });
      } else {
        const entry: FieldMultiTargetResult = { ...baseResult(target), ...counts, status: 'success', phase: 'precheck', message: '', ...(inspection.missingRefs.length ? { missingRefs: inspection.missingRefs } : {}) };
        results.push(entry);
        // 書き込みに使うのは計画と revision だけ。全アプリを対象にしても各アプリのフィールド設定全体を持ち続けない。
        ready.push({ target, inspection: { ...inspection, current: null }, entry });
      }
    } catch (e) {
      if (isRunCancelledError(e)) throw e;
      results.push({ ...baseResult(target), add: 0, update: 0, skip: 0, status: 'failed', phase: 'precheck', message: singleLineMessage(e), ...errorDetailsOf(e) });
    }
  }

  const prechecks = results.map((r) => ({ ...r }));
  if (!ready.length) {
    const report = finishFieldMultiReport(results, { declined: false, cancelled: false });
    setStatus(report.headline, report.tone === 'err');
    return report;
  }

  // ---- 2. 最終確認（1 回だけ）。「いいえ」なら何も書き込まない ----
  if (!opts.skipConfirm && !kusConfirm(buildFieldMultiConfirmText(prechecks))) {
    const declined = results.map((r) => (r.status === 'success'
      ? { ...r, status: 'not-run' as const, message: '最終確認でキャンセルしたため反映していません' }
      : r));
    const report = finishFieldMultiReport(declined, { declined: true, cancelled: false });
    setStatus(report.headline);
    return report;
  }

  // ---- 3. 1 件ずつ反映（プレビューのみ）。事前確認の revision を添えて競合を検出する ----
  let cancelled = false;
  let doneCount = 0;
  const markNotRun = (entry: FieldMultiTargetResult, message: string) => {
    entry.status = 'not-run';
    entry.message = message;
  };
  for (const { target, inspection, entry } of ready) {
    if (cancelled || isCancelRequested()) {
      cancelled = true;
      markNotRun(entry, '中止したため反映していません');
      continue;
    }
    setStatus(`フィールドを反映中... (${doneCount + 1}/${ready.length}) ${fieldMultiLabel(target)}`);
    const logs: string[] = [];
    try {
      await writeFieldPlan({ prefix: inspection.prefix, tgtApp: target.appId, plan: inspection.plan, revision: inspection.revision, logs }, () => undefined);
      entry.status = 'success';
    } catch (e: any) {
      if (isCancelStop(e)) {
        cancelled = true;
        const applied = isCancelReportError(e) ? e.done : 0;
        markNotRun(entry, applied
          ? `追加 ${applied}件は反映済みですが、残りは中止したため反映していません`
          : '中止したため反映していません');
      } else if (isSettingsWriteUnconfirmed(e)) {
        // 応答が届かず反映されたか分からない。この反映先は確かめてもらい、次の反映先へ進む（反映先ごとに revision は別）。
        entry.status = 'unconfirmed';
        entry.message = singleLineMessage(e);
      } else if (e?.revisionConflict || isRevisionConflictError(e)) {
        entry.status = 'conflict';
        entry.message = `取得後に別の更新が入ったため上書きせず中止しました（revision 競合）${logs.some((l) => l.startsWith('OK ')) ? `。${logs.filter((l) => l.startsWith('OK ')).join('、')}` : ''}`;
      } else {
        entry.status = 'failed';
        entry.phase = 'apply';
        entry.message = singleLineMessage(e);
        Object.assign(entry, errorDetailsOf(e));
      }
      entry.phase = 'apply';
    }
    doneCount++;
  }

  const report = finishFieldMultiReport(results, { declined: false, cancelled });
  setStatus(report.headline, report.tone === 'err');
  return report;
}

export async function runLoadFieldsStandalone(opts, setStatus) {
  const { appId, guestId, preview } = opts;
  const id = validateNumericId(appId, 'アプリID', true);
  const guest = validateNumericId(guestId, 'ゲストスペースID', false);
  const prefix = buildApiPrefix(guest, !!preview);
  setStatus('フィールド取得中...');
  const res = await apiGet(prefix, '/app/form/fields.json', { app: id });
  setStatus('フィールド設定を取得しました');
  return res.properties || ({} as any);
}

const RENAME_EXCLUDED_TYPES = new Set([
  'RECORD_NUMBER', 'CREATOR', 'CREATED_TIME', 'MODIFIER', 'UPDATED_TIME',
  'STATUS', 'STATUS_ASSIGNEE', 'CATEGORY'
]);

export type BulkRenameMode = 'put-rename' | 'new-keys';

/**
 * フィールドコードにプレフィックスを一括付与/除去した properties を返す（純粋関数）。
 * サブテーブル内の子フィールドも同じ規則で書き換える。
 * - renameMode === 'put-rename'（既定）: 既存フィールドのコード変更用。反映時に「既存フィールドのコード変更」(PUT)
 *   として扱われるよう、キーは変更前のコード、`code` に変更後のコードを入れる。
 * - renameMode === 'new-keys': 新規フィールド追加用（プロパティキーも内部 code も新コードへ）
 * フィールドコードはアプリ内で一意なので、変更後のコードがサブテーブルの子や対象外フィールドを
 * 含めて重複する場合は collisions に載せる。
 */
export function planBulkRename(
  props: Record<string, any>,
  prefixText: string,
  removeMode: boolean,
  options?: { renameMode?: BulkRenameMode } | BulkRenameMode
) {
  const renameMode: BulkRenameMode = typeof options === 'string'
    ? options
    : (options?.renameMode || 'put-rename');
  const trimmed = String(prefixText || '').trim();
  const rename = (code: string): string => {
    if (removeMode) return code.startsWith(trimmed) ? code.slice(trimmed.length) : code;
    return code.startsWith(trimmed) ? code : trimmed + code;
  };
  let modifiedCount = 0;
  const newProps: Record<string, any> = {};
  const renamePairs: Array<{ from: string; to: string }> = [];
  const collisions: string[] = [];
  const entries = Object.entries(props || {}) as Array<[string, any]>;
  // 変更後のコード（子フィールド・対象外フィールドを含む）の出現数。空になる変更は変更前のコードのまま数える。
  const finalCodes = new Map<string, number>();
  const countCode = (code: string) => finalCodes.set(code, (finalCodes.get(code) || 0) + 1);
  for (const [code, field] of entries) {
    if (!field) continue;
    countCode(RENAME_EXCLUDED_TYPES.has(field.type) ? code : rename(code) || code);
    if (!RENAME_EXCLUDED_TYPES.has(field.type) && field.type === 'SUBTABLE' && field.fields && typeof field.fields === 'object') {
      for (const [childCode, childDef] of Object.entries(field.fields) as Array<[string, any]>) {
        if (!childDef) continue;
        countCode(RENAME_EXCLUDED_TYPES.has(childDef.type) ? childCode : rename(childCode) || childCode);
      }
    }
  }
  const checkDuplicate = (from: string, to: string, toCode: string) => {
    if ((finalCodes.get(toCode) || 0) > 1) collisions.push(`${from} → ${to}`);
  };
  // コードを変えるフィールド（旧 → 新）。計算式・ルックアップのコピー先・関連レコード一覧の条件が参照するコードも、同じ規則で書き換える。
  const codeMap = new Map<string, string>();
  for (const [code, field] of entries) {
    if (!field || RENAME_EXCLUDED_TYPES.has(field.type)) continue;
    const next = rename(code);
    if (next && next !== code) codeMap.set(code, next);
    if (field.type === 'SUBTABLE' && field.fields && typeof field.fields === 'object') {
      for (const [childCode, childDef] of Object.entries(field.fields) as Array<[string, any]>) {
        if (!childDef || RENAME_EXCLUDED_TYPES.has(childDef.type)) continue;
        const nextChild = rename(childCode);
        if (nextChild && nextChild !== childCode) codeMap.set(childCode, nextChild);
      }
    }
  }
  /** 定義の中の参照を新しいコードへ書き換える。書き換えたら true */
  const rewriteReferences = (def: any): boolean => {
    let changed = false;
    // 計算フィールドと、文字列（1行）の自動計算の式
    if (typeof def.expression === 'string' && def.expression) {
      const next = rewriteFormulaRefs(def.expression, codeMap);
      if (next !== def.expression) { def.expression = next; changed = true; }
    }
    for (const mapping of Array.isArray(def.lookup?.fieldMappings) ? def.lookup.fieldMappings : []) {
      if (mapping && typeof mapping.field === 'string' && codeMap.has(mapping.field)) { mapping.field = codeMap.get(mapping.field); changed = true; }
    }
    const condition = def.referenceTable?.condition;
    if (condition && typeof condition.field === 'string' && codeMap.has(condition.field)) { condition.field = codeMap.get(condition.field); changed = true; }
    return changed;
  };
  for (const [code, field] of entries) {
    if (!field || RENAME_EXCLUDED_TYPES.has(field.type)) continue;
    const newCode = rename(code);
    const cloned = deepClone(field);
    let touched = false;
    // 反映先のほかのフィールドを参照する定義は、新しいコードに合わせて書き換える（コードは変えなくても、参照先が変わるなら出力に含める）。
    if (rewriteReferences(cloned)) touched = true;
    if (newCode !== code) {
      if (!newCode) { collisions.push(`${code} → (空)`); continue; }
      checkDuplicate(code, newCode, newCode);
      cloned.code = newCode;
      touched = true;
      renamePairs.push({ from: code, to: newCode });
    }
    if (cloned.type === 'SUBTABLE' && cloned.fields && typeof cloned.fields === 'object') {
      const children: Record<string, any> = {};
      for (const [childCode, childDef] of Object.entries(cloned.fields) as Array<[string, any]>) {
        if (!childDef || RENAME_EXCLUDED_TYPES.has(childDef.type)) continue;
        const newChild = rename(childCode);
        const childClone = deepClone(childDef);
        if (rewriteReferences(childClone)) touched = true;
        if (newChild !== childCode) {
          if (!newChild) {
            collisions.push(`${code}.${childCode} → (空)`);
          } else {
            checkDuplicate(`${code}.${childCode}`, `${newCode}.${newChild}`, newChild);
            childClone.code = newChild;
            touched = true;
            renamePairs.push({ from: `${code}.${childCode}`, to: `${newCode}.${newChild}` });
          }
        }
        const childPropKey = renameMode === 'put-rename' ? childCode : (newChild || childCode);
        children[childPropKey] = childClone;
      }
      cloned.fields = children;
    }
    if (!touched) continue;
    newProps[renameMode === 'put-rename' ? code : newCode] = cloned;
    modifiedCount++;
  }
  return { properties: newProps, modifiedCount, renamePairs, collisions, renameMode };
}

/**
 * 反映先プレビューのフィールドコードに対し、プレフィックスを一括付与/除去した
 * 新しい properties JSON を返す（書き換え結果はテキストエリアに反映する想定。
 * 反映自体は別途 runFieldApplyStandalone で実行）。
 */
export async function runBulkRenameFieldStandalone(opts, setStatus) {
  const { targetAppId, targetGuestId, prefix, removeMode, renameMode } = opts;
  const tgtApp = validateNumericId(targetAppId, '反映先アプリID', true);
  const tgtGuest = validateNumericId(targetGuestId, '反映先ゲストスペースID', false);
  if (!prefix || !String(prefix).trim()) throw new Error('プレフィックス文字列を入力してください');
  const apiPrefix = buildApiPrefix(tgtGuest, true);
  setStatus('反映先のフィールド設定を取得中...');
  const fieldsResp = await apiGet(apiPrefix, '/app/form/fields.json', { app: tgtApp });
  const result = planBulkRename(fieldsResp.properties || ({} as any), String(prefix), !!removeMode, { renameMode });
  if (result.collisions.length) {
    throw new Error(`リネーム後のフィールドコードが重複または空になります: ${result.collisions.join(', ')}`);
  }
  setStatus(`プレフィックス${removeMode ? '除去' : '付与'}完了: ${result.modifiedCount}件`);
  return { properties: result.properties, modifiedCount: result.modifiedCount, renamePairs: result.renamePairs, renameMode: result.renameMode };
}

export interface FieldApplyMarkdownInput {
  generatedAt?: string;
  targetAppId?: string;
  targetGuestId?: string;
  targetAppName?: string;
  overwrite?: boolean;
  lookupMap?: Record<string, string>;
  plan?: FieldApplyPlan;
  logs?: string[];
  multiReport?: FieldMultiApplyReport;
  results?: FieldMultiTargetResult[];
  counts?: Partial<Record<FieldMultiStatus, number>>;
  totals?: { add: number; update: number; skip: number };
  headline?: string;
  declined?: boolean;
  cancelled?: boolean;
  lines?: string[];
}

/**
 * フィールド追加（単一アプリまたは複数アプリ一括 runFieldApplyMultiStandalone）の計画・結果を
 * Markdown レポートとして整形する純粋関数。
 */
export function buildFieldApplyReportMarkdown(
  input: FieldApplyMarkdownInput | FieldMultiApplyReport | string[]
): string {
  const escMd = (val: unknown) => String(val ?? '-').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
  if (Array.isArray(input)) {
    const lines = [
      '# フィールド追加・更新 実行レポート',
      '',
      '## 実行ログ',
      '',
      ...input.map((line) => `- ${line}`)
    ];
    return lines.join('\n') + '\n';
  }
  const raw = (input || {}) as FieldApplyMarkdownInput;
  const multi: FieldMultiApplyReport | null = raw.multiReport
    || (Array.isArray(raw.results) ? (raw as unknown as FieldMultiApplyReport) : null);
  const lines: string[] = [
    '# フィールド追加・更新 実行レポート',
    ''
  ];
  if (raw.generatedAt) {
    lines.push(`- 出力日時: ${raw.generatedAt}`);
  }
  if (typeof raw.overwrite === 'boolean') {
    lines.push(`- 既存フィールド上書き: ${raw.overwrite ? '有効（UPDATE）' : '無効（SKIP）'}`);
  }
  const lookupEntries = Object.entries(raw.lookupMap || {});
  if (lookupEntries.length) {
    lines.push(`- Lookup AppID変換: ${lookupEntries.map(([from, to]) => `${from} → ${to}`).join('、')}`);
  }

  if (multi) {
    const results = Array.isArray(multi.results) ? multi.results : [];
    const totals = multi.totals || { add: 0, update: 0, skip: 0 };
    if (multi.headline) {
      lines.push(`- 概要: ${multi.headline}`);
    }
    lines.push(
      `- 対象アプリ数: ${results.length}件`,
      `- 反映合計: 追加 ${totals.add}件 / 更新 ${totals.update}件 / スキップ ${totals.skip}件`,
      '- 書き込み先はプレビューです。本番への公開は各アプリの設定画面で行います。',
      '',
      '## 反映先アプリ別結果',
      '',
      '| 反映先アプリID | アプリ名 | ゲストスペース | 状態 | 追加 | 更新 | スキップ | フェーズ | 詳細 |',
      '| --- | --- | --- | --- | ---: | ---: | ---: | --- | --- |'
    );
    for (const r of results) {
      const statusLabel = FIELD_MULTI_STATUS_LABEL[r.status] || r.status;
      lines.push(
        `| ${escMd(r.appId)} | ${escMd(r.appName || '-')} | ${escMd(r.guestId || '通常')} | ${escMd(statusLabel)} | ${Number(r.add ?? 0)} | ${Number(r.update ?? 0)} | ${Number(r.skip ?? 0)} | ${escMd(r.phase || '-')} | ${escMd(r.message || 'OK')} |`
      );
    }
    if (Array.isArray(multi.lines) && multi.lines.length) {
      lines.push('', '## 詳細ログ', '');
      for (const l of multi.lines) lines.push(`- ${l}`);
    }
    return lines.join('\n') + '\n';
  }

  const targetLabel = raw.targetAppId
    ? `App ${raw.targetAppId}${raw.targetAppName ? `（${raw.targetAppName}）` : ''}${raw.targetGuestId ? ` / ゲストスペース ${raw.targetGuestId}` : ''}`
    : '-';
  lines.push(`- 反映先: ${targetLabel}`);
  lines.push('- 書き込み先はプレビューです。本番への公開はアプリの設定画面で行います。');
  if (raw.plan) {
    const addKeys = Object.keys(raw.plan.adds || {});
    const updateKeys = Object.keys(raw.plan.updates || {});
    const skipSystem = raw.plan.skippedSystem || [];
    const skipExisting = raw.plan.skippedExisting || [];
    lines.push(
      `- 件数: 追加 ${addKeys.length}件 / 更新 ${updateKeys.length}件 / スキップ ${skipSystem.length + skipExisting.length}件`,
      '',
      '## フィールド内訳',
      '',
      '| 区分 | 件数 | フィールドコード |',
      '| --- | ---: | --- |',
      `| 追加 (ADD) | ${addKeys.length} | ${escMd(addKeys.join(', ') || 'なし')} |`,
      `| 更新 (UPDATE) | ${updateKeys.length} | ${escMd(updateKeys.join(', ') || 'なし')} |`,
      `| スキップ (既存) | ${skipExisting.length} | ${escMd(skipExisting.join(', ') || 'なし')} |`,
      `| スキップ (システム) | ${skipSystem.length} | ${escMd(skipSystem.join(', ') || 'なし')} |`
    );
  }
  const logLines = raw.logs || raw.plan?.logs || [];
  if (logLines.length) {
    lines.push('', '## 実行ログ', '');
    for (const l of logLines) lines.push(`- ${l}`);
  }
  return lines.join('\n') + '\n';
}
