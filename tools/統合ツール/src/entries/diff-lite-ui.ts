'use strict';

import { installWorkflowNavigation } from './liteWorkflow.js';

import { DEFAULT_APP_ID, DEFAULT_GUEST_ID, DIFF_NORMALIZATION_PRESETS, SECTION_DEFS, reprintSectionKeys } from '../constants.js';
import {
  buildDiffComparisonProfile,
  parseDiffComparisonProfile,
  serializeDiffComparisonProfile
} from '../diff/comparison-profile.js';
import { buildCharDiffHtml, isCustomizeBodyPartialIssue, partialIssueCountLabels, stringifyRowValueForDiff } from '../diff/export.js';
import {
  computeLineDiff,
  foldLineDiffRows,
  splitDiffLines,
  type LineDiffResult,
  type LineDiffRow,
  type LineDiffSegment
} from '../diff/line-diff.js';
import {
  decodeExactIgnorePathRule,
  encodeExactIgnorePathRule,
  hasIncompleteActualDiffTruncation
} from '../diff/engine.js';
import { runExportDiffXlsx, type DiffXlsxContext } from '../diff/xlsx-export.js';
import { buildDiffXlsxBatchExport } from '../diff/xlsx-batch-export.js';
import { runExportDiffMarkdown } from '../tabs/diff-markdown-export-standalone.js';
import { buildDiffMarkdownBatchExport, type DiffMarkdownContext } from '../diff/markdown-export.js';
import { decodeRow, type DecodedRow } from '../diff/path-decoder.js';
import { collectFieldDefinitions, extractFieldPathInfo, getFieldRowPayload } from '../diff/enrich.js';
import { copyTextToClipboard, downloadBlob, downloadText, esc, extractAppNameFromBundle, normalizeIdInputText, nowStamp, readTextFile, stableStringify, stripHtmlToText, withoutApiContextLines } from '../utils.js';
import { runExportDiffHtmlStandalone } from '../tabs/diff-export-standalone.js';
import {
  createLitePanel,
  makeRow,
  makeInput,
  makeButton,
  makeCheck,
  makeChip,
  makeTextarea,
  makeSelect,
  makeCard,
  makeDialog,
  attachCardHelp,
  makeNote,
  liteRun,
  type LitePanelHandle
} from './litePanelTheme.js';
import { createAppSearchControl } from './appSearchControl.js';
import {
  describeMultiTargetFill,
  multiRetainNote,
  multiTargetScaleNote,
  planMultiAutoHtml,
  planMultiTargetFill
} from '../diff/multi-targets.js';
import { readSettingsBundleFile } from '../settingsBundleImport.js';
import { stripComparisonScratchForRetention } from '../diff/retention.js';
import { DIFF_RESULT_ID_LABEL, DIFF_RESULT_ID_MATCH_NOTE, diffResultIdOf } from '../diff/result-id.js';
import { isCancelRequested, isRunCancelledError, RunCancelledError } from '../runControl.js';
import { needsAppReferenceParse, parseAppReference } from '../reflect/appReference.js';
import {
  DEFAULT_MAX_DIFF_BATCH_PAIRS,
  prepareDiffBatchPairs,
  runSequentialDiffBatch,
  type DiffBatchEndpoint,
  type DiffBatchPairInput,
  type DiffBatchPairIssue
} from '../diff/batch-comparison.js';
import {
  autoMatchDiffBatchFolderBundles,
  diffBatchFolderLimitIssue,
  parseDiffBatchFolderImport,
  type DiffBatchFolderImportFile,
  type DiffBatchFolderImportedBundle,
  type DiffBatchFolderImportResult,
  type DiffBatchFolderMatchKind
} from '../diff/batch-folder-import.js';
import { DIFF_BATCH_ZIP_MAX_BYTES, DIFF_BATCH_ZIP_TOO_LARGE_MESSAGE, readDiffBatchZipFiles } from '../diff/batch-zip-import.js';

// 取得定義を単一の正とし、新しい設定 API が UI だけから漏れるのを防ぐ。
// 初期状態では全設定を選び、未選択の設定を「差分なし」と誤解しないようにする。
export function buildLiteDiffScopeOptions(): Array<[string, string, boolean]> {
  return SECTION_DEFS.map((section) => [section.key, section.label, true]);
}

/**
 * 比較を開始する前に、結果を破棄してもよい入力かを検査する。
 * 入力不足で再比較を押したとき、直前の確認可能な結果を消さないために
 * UI と単体テストで同じ検査を使う。
 */
export function validateLiteDiffStart(options: {
  sourceAppId?: string;
  sourceGuestId?: string;
  targetAppId?: string;
  targetGuestId?: string;
  sourcePreview?: boolean;
  targetPreview?: boolean;
  scopes?: string[];
  ignoreKeys?: string;
  hasImportedSource?: boolean;
  hasImportedTarget?: boolean;
  /**
   * 1対多比較の全比較先。指定時は全件を検証し、単一比較の targetAppId チェックは行わない。
   * preview を省略した比較先は targetPreview の環境として扱う。
   */
  targets?: Array<{ appId?: string; guestId?: string; preview?: boolean; rowNumber?: number }>;
}): string {
  if (!options.scopes?.length) return '比較セクションを 1 つ以上選択してください';
  const sourceAppId = String(options.sourceAppId || '').trim();
  const sourceGuestId = String(options.sourceGuestId || '').trim();
  if (!options.hasImportedSource && !sourceAppId) return '比較元アプリIDを入力してください';
  if (sourceAppId && !/^[1-9]\d*$/.test(sourceAppId)) return '比較元アプリIDには正の整数を入力してください';
  // ゲストIDはそのまま REST の URL（/k/guest/{id}/v1）へ入るため、正の整数（半角数字）以外は取得前に止める。
  // 設定JSONを読み込んだ側は接続しないため検査しない。
  if (!options.hasImportedSource && sourceGuestId && !/^[1-9]\d*$/.test(sourceGuestId)) {
    return '比較元のゲストスペースIDは半角数字の正の整数で入力してください';
  }

  if (options.targets !== undefined) {
    // 1対多比較: 全比較先（空行除外済み）を順番に検証する
    for (const t of options.targets) {
      const rowNum = Number.isInteger(t.rowNumber) ? t.rowNumber : '?';
      const appId = String(t.appId || '').trim();
      const guestId = String(t.guestId || '').trim();
      if (appId && !/^[1-9]\d*$/.test(appId)) {
        return `比較先 ${rowNum} 行目: アプリIDには正の整数を入力してください`;
      }
      if (guestId && !/^[1-9]\d*$/.test(guestId)) {
        return `比較先 ${rowNum} 行目: ゲストIDは正の整数で入力してください`;
      }
      // 比較元と同じアプリ・ゲストID・環境を比べても、常に「一致」になるだけなので止める。
      const targetPreview = t.preview ?? options.targetPreview;
      if (
        !options.hasImportedSource
        && sourceAppId
        && appId === sourceAppId
        && guestId === sourceGuestId
        && Boolean(options.sourcePreview) === Boolean(targetPreview)
      ) {
        return `比較先 ${rowNum} 行目は比較元と同じ接続先（同じアプリID・ゲストID・環境）です`;
      }
    }
    // 重複チェック（App ID + ゲスト ID が同じ比較先）
    const seen = new Map<string, number>();
    for (const t of options.targets) {
      const appId = String(t.appId || '').trim();
      if (!appId) continue;
      const guestId = String(t.guestId || '').trim();
      const key = `${appId}::${guestId}`;
      const rowNum = Number.isInteger(t.rowNumber) ? t.rowNumber! : 0;
      const prevRow = seen.get(key);
      if (prevRow != null) {
        return `比較先 ${rowNum} 行目は ${prevRow} 行目と同じ接続先です`;
      }
      seen.set(key, rowNum);
    }
  } else {
    // 単一比較: 従来の targetAppId 検証（後方互換）
    const targetAppId = String(options.targetAppId || '').trim();
    const targetGuestId = String(options.targetGuestId || '').trim();
    if (!options.hasImportedTarget && !targetAppId) return '比較先アプリIDを入力してください';
    if (targetAppId && !/^[1-9]\d*$/.test(targetAppId)) return '比較先アプリIDには正の整数を入力してください';
    if (!options.hasImportedTarget && targetGuestId && !/^[1-9]\d*$/.test(targetGuestId)) {
      return '比較先のゲストスペースIDは半角数字の正の整数で入力してください';
    }
    if (
      !options.hasImportedSource
      && !options.hasImportedTarget
      && sourceAppId
      && sourceAppId === targetAppId
      && sourceGuestId === targetGuestId
      && Boolean(options.sourcePreview) === Boolean(options.targetPreview)
    ) {
      return '比較元と比較先に同一の接続先（同じアプリID・ゲストID・環境）は指定できません';
    }
  }

  const positionalRuleCount = summarizeLiteIgnoreRules(options.ignoreKeys || '').positionalRules;
  if (positionalRuleCount) {
    return `配列番号を含む位置依存の無視ルールが ${positionalRuleCount}件あります。並び替えで別の対象を隠すため、削除または安定したパスへ変更してください`;
  }
  return '';
}

/**
 * 比較先のアプリID欄への貼り付けを、選択範囲を置き換える形で取り込む。
 * 1件だけの貼り付け（表計算ソフトの末尾改行・空白付きを含む）は通常の貼り付けに任せ、
 * 区切りのある複数件だけを分割対象（merged）として返す。
 */
export function mergePastedTargetAppIds(
  current: string,
  selectionStart: number | null | undefined,
  selectionEnd: number | null | undefined,
  pasted: string
): { merged: string; splits: boolean } {
  // 全角数字・全角カンマ（１０１，１０２）も半角にしてから分ける
  const tokens = normalizeIdInputText(pasted || '').split(/[,、，\s]+/).filter(Boolean);
  if (tokens.length <= 1) return { merged: current, splits: false };
  const value = normalizeIdInputText(current || '');
  const start = Math.min(Math.max(0, selectionStart ?? value.length), value.length);
  const end = Math.min(Math.max(start, selectionEnd ?? start), value.length);
  const before = value.slice(0, start).replace(/[,、，\s]+$/, '').trim();
  const after = value.slice(end).replace(/^[,、，\s]+/, '').trim();
  return { merged: [before, tokens.join(','), after].filter(Boolean).join(','), splits: true };
}

const SCOPE_OPTS = buildLiteDiffScopeOptions();

const TYPE_LABEL: Record<string, string> = { added: '追加', removed: '削除', changed: '変更', moved: '移動', same: '同一' };
const FACT_LABEL: Record<string, string> = {
  added: '比較先にのみ存在',
  removed: '比較元にのみ存在',
  changed: '内容が異なる',
  moved: '並び順が異なる',
  same: '内容が一致'
};
const RESULT_PAGE_SIZE = 200;
const XLSX_EXPORT_COOLDOWN_MS = 400;
const VALUE_PREVIEW_MAX_LINES = 8;
const VALUE_PREVIEW_MAX_CHARS = 280;

const RESULT_CSS_ID = 'kus-diff-lite-result-styles';
const RESULT_CSS = `
.kus-dl-result{font:14px/1.58 ui-monospace,Menlo,monospace;color:#10253f}
.kus-dl-overview{font-family:-apple-system,"Segoe UI",sans-serif;border:1px solid #d8e0ea;border-radius:16px;background:#fff;margin-bottom:12px;overflow:hidden;box-shadow:0 16px 34px -30px rgba(15,37,63,.48)}
.kus-dl-overview:focus{outline:3px solid #2563eb;outline-offset:2px}
.kus-dl-overview__direction{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:10px;padding:10px 12px;background:#f8fafc;border-bottom:1px solid #e2e8f0}
.kus-dl-side{min-width:0}
.kus-dl-side--target{text-align:right}
.kus-dl-side__role{display:block;color:#64748b;font-size:12.5px;font-weight:700;letter-spacing:.04em}
.kus-dl-side__name{display:block;color:#0f172a;font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kus-dl-side__env{display:block;color:#64748b;font-size:12.5px}
.kus-dl-overview__arrow{color:#2563eb;font-size:18px;font-weight:800}
.kus-dl-verdict{padding:10px 12px;border-bottom:1px solid #e2e8f0;background:#eff6ff;color:#1e3a8a}
.kus-dl-verdict--same{background:#f0fdf4;color:#166534}
.kus-dl-verdict--warn{background:#fff7ed;color:#9a3412}
.kus-dl-verdict strong{display:block;font-size:14px;margin-bottom:2px}
.kus-dl-verdict span{font-size:12.5px;line-height:1.55}
.kus-dl-metrics{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;padding:10px 12px}
.kus-dl-metric{appearance:none;position:relative;overflow:hidden;border:1px solid #d8e0ea;border-radius:12px;background:#fff;color:#334155;padding:10px 8px;text-align:center;font:inherit}
.kus-dl-metric::before{content:"";position:absolute;inset:0 auto 0 0;width:3px;background:#94a3b8}
.kus-dl-metric[data-kus-dl-type-filter="added"]::before{background:#15803d}
.kus-dl-metric[data-kus-dl-type-filter="removed"]::before{background:#b91c1c}
.kus-dl-metric[data-kus-dl-type-filter="changed"]::before{background:#b45309}
.kus-dl-metric[data-kus-dl-type-filter="moved"]::before{background:#7c3aed}
button.kus-dl-metric{cursor:pointer}
button.kus-dl-metric:hover{border-color:#93c5fd;background:#eff6ff}
.kus-dl-metric__num{display:block;color:#10253f;font-size:22px;font-weight:800;font-variant-numeric:tabular-nums;line-height:1.15}
.kus-dl-metric__label{display:block;margin-top:3px;font-size:13px;font-weight:700}
.kus-dl-metric__hint{display:block;color:#64748b;font-size:12.5px;font-weight:400}
.kus-dl-section-nav{display:flex;flex-wrap:wrap;gap:5px;padding:0 12px 10px}
.kus-dl-section-nav__label{width:100%;color:#64748b;font-size:12.5px;font-weight:700}
.kus-dl-section-jump{border:1px solid #cbd5e1;border-radius:999px;background:#fff;color:#334155;padding:3px 8px;font:600 12.5px/1.4 -apple-system,Segoe UI,sans-serif;cursor:pointer}
.kus-dl-section-jump:hover{border-color:#60a5fa;background:#eff6ff;color:#1d4ed8}
.kus-dl-alert{margin:0 12px 10px;padding:8px 10px;border:1px solid #fdba74;border-radius:7px;background:#fff7ed;color:#9a3412;font:600 12.5px/1.55 -apple-system,Segoe UI,sans-serif}
.kus-dl-legend{margin:14px 12px 0;padding:11px 2px 13px;border-top:1px solid #e2e8f0;color:#475569;font:13px/1.7 -apple-system,Segoe UI,sans-serif}
.kus-dl-legend span{display:block}
.kus-dl-result-id{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;margin:0 12px 12px;padding:8px 10px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;color:#334155;font:12.5px/1.6 -apple-system,Segoe UI,sans-serif}
.kus-dl-result-id__label{font-weight:700;color:#0f172a}
.kus-dl-result-id code{font:700 12.5px/1.5 ui-monospace,Menlo,monospace;color:#0f172a}
.kus-dl-result-id__full{flex:1 1 100%;min-width:0;color:#475569;overflow-wrap:anywhere;word-break:break-all}
.kus-dl-result-id__full code{font-weight:400;user-select:all}
.kus-dl-result-id__note{flex:1 1 100%;color:#475569}
.kus-dl-overview__actions{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:0 12px 14px;padding:0 2px}
.kus-dl-overview__actions-note{flex:1 1 220px;min-width:0;color:#475569;font:12.5px/1.6 -apple-system,Segoe UI,sans-serif}
.kus-dl-result__summary{margin:0 2px 7px;font-family:-apple-system,Segoe UI,sans-serif;font-size:12.5px;color:#64748b;display:flex;flex-wrap:wrap;gap:6px 12px}
.kus-dl-sticky{position:sticky;top:-18px;z-index:4;margin:0 0 12px;padding:0;border:1px solid #cbd5e1;border-radius:0 0 12px 12px;background:#fff;box-shadow:0 8px 16px -12px rgba(15,37,63,.55)}
.kus-dl-contextbar{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:stretch;border-bottom:1px solid #e2e8f0;font-family:-apple-system,Segoe UI,sans-serif}
.kus-dl-contextlane{min-width:0;padding:7px 12px;border-left:4px solid #475569;background:#f8fafc}
.kus-dl-contextlane--after{border-left-color:#2563eb;background:#eff6ff}
.kus-dl-contextlane__role{display:block;margin-bottom:1px;color:#64748b;font-size:12.5px;font-weight:900;letter-spacing:.08em}
.kus-dl-contextlane--after .kus-dl-contextlane__role{color:#1d4ed8}
.kus-dl-contextlane__name{display:block;overflow:hidden;color:#0f172a;font-size:12.5px;font-weight:800;line-height:1.35;text-overflow:ellipsis;white-space:nowrap}
.kus-dl-progress{align-self:center;min-width:76px;padding:2px 10px;text-align:center;color:#1e3a8a;font-variant-numeric:tabular-nums}
.kus-dl-progress__numbers{display:flex;align-items:baseline;justify-content:center;gap:3px;line-height:1}
.kus-dl-progress__current{color:#1d4ed8;font-size:18px;font-weight:900}
.kus-dl-progress__total{color:#475569;font-size:12.5px;font-weight:800}
.kus-dl-progress__label{display:block;margin-top:3px;color:#64748b;font-size:12.5px;font-weight:800;letter-spacing:.04em}
.kus-dl-progress--idle .kus-dl-progress__current{color:#64748b;font-size:17px;font-weight:500}
.kus-dl-result__summary strong{color:#0f172a}
.kus-dl-section{border:1px solid #d8e0ea;border-radius:14px;margin-bottom:12px;overflow:hidden;background:#fff;box-shadow:0 12px 28px -28px rgba(15,37,63,.55)}
.kus-dl-section>summary{padding:11px 13px;background:linear-gradient(180deg,#fff,#f4f7fa);font:700 14px/1.45 -apple-system,"Segoe UI",sans-serif;cursor:pointer;list-style:none;display:flex;align-items:center;gap:7px}
.kus-dl-section>summary::-webkit-details-marker{display:none}
.kus-dl-section>summary::before{content:"▸";display:inline-block;margin-right:6px;color:#64748b;transition:transform .15s}
.kus-dl-section[open]>summary::before{transform:rotate(90deg)}
.kus-dl-section__heading{display:flex;align-items:baseline;gap:7px;min-width:100px}
.kus-dl-section__label{color:#0f172a;font-weight:800}
.kus-dl-section__count{color:#64748b;font-size:12.5px;font-weight:500}
.kus-dl-section__breakdown{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px;margin-left:auto}
.kus-dl-section__stat{padding:1px 6px;border:1px solid #dbe3ee;border-radius:999px;background:#fff;color:#475569;font-size:12.5px;font-weight:700;white-space:nowrap}
.kus-dl-section__stat--added{border-color:#bbf7d0;color:#166534}
.kus-dl-section__stat--removed{border-color:#fecaca;color:#991b1b}
.kus-dl-section__stat--changed{border-color:#bfdbfe;color:#1d4ed8}
.kus-dl-section__stat--moved{border-color:#fde68a;color:#92400e}
.kus-dl-section__body{display:grid;gap:9px;padding:10px;background:#f4f7fa}
.kus-dl-row{display:flex;flex-direction:column;gap:10px;border:1px solid #d8e0ea;border-left:4px solid #64748b;border-radius:12px;padding:14px 16px;background:#fff;font-family:-apple-system,"Segoe UI",sans-serif;font-size:14px;box-shadow:0 10px 24px -24px rgba(15,37,63,.58)}
.kus-dl-row--added{border-left-color:#15803d}
.kus-dl-row--removed{border-left-color:#b91c1c}
.kus-dl-row--changed{border-left-color:#b45309}
.kus-dl-row--moved{border-left-color:#7c3aed}
.kus-dl-row--same{border-left-color:#94a3b8}
.kus-dl-row:focus,.kus-dl-row.is-current{outline:2px solid #2563eb;outline-offset:1px;background:#f8fbff;box-shadow:0 4px 14px rgba(37,99,235,.13)}
.kus-dl-row:not(.is-open){display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:3px 10px;padding:8px 12px}
.kus-dl-row:not(.is-open) .kus-dl-row__head{display:contents}
.kus-dl-row:not(.is-open) .kus-dl-row__identity{grid-column:1;display:flex;flex-wrap:wrap;align-items:baseline;gap:1px 10px;cursor:pointer}
.kus-dl-row:not(.is-open) .kus-dl-row__headline{flex:0 1 auto;min-width:0}
.kus-dl-row:not(.is-open) .kus-dl-row__title{flex:0 1 auto;min-width:0;font-size:14px}
.kus-dl-row:not(.is-open) .kus-dl-row__subtitle{flex:0 1 auto;min-width:0;margin:0}
.kus-dl-row:not(.is-open) .kus-dl-row__toggle{grid-column:2;grid-row:1/span 2}
.kus-dl-row:not(.is-open) .kus-dl-row__brief{grid-column:1}
.kus-dl-row__head{display:flex;align-items:flex-start;gap:8px;min-width:0;cursor:pointer}
.kus-dl-row__identity{flex:1 1 0;min-width:0}
.kus-dl-row__toggle{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;gap:5px;margin:0;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#1d4ed8;padding:0 10px;font:700 13px/1.4 -apple-system,Segoe UI,sans-serif;white-space:nowrap;cursor:pointer}
.kus-dl-row__toggle::before{content:'▸';font-size:12px;transition:transform .12s}
.kus-dl-row__toggle[aria-expanded="true"]::before{transform:rotate(90deg)}
.kus-dl-row__toggle:hover{border-color:#60a5fa;background:#eff6ff}
.kus-dl-row__brief{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;min-width:0;color:#334155;font-size:13px;line-height:1.5;cursor:pointer}
.kus-dl-chip{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;max-width:100%;padding:1px 6px;border-radius:5px;background:#f1f5f9;color:#475569;font:13px/1.5 ui-monospace,Menlo,monospace;overflow-wrap:anywhere;white-space:normal}
.kus-dl-chip--before{background:#fef2f2;color:#991b1b}
.kus-dl-chip--after{background:#f0fdf4;color:#166534}
.kus-dl-chip--empty{font-family:-apple-system,Segoe UI,sans-serif;font-style:italic}
.kus-dl-arrow{color:#64748b}
.kus-dl-brief__count{padding:0 6px;border-radius:5px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
.kus-dl-brief__count--del{background:#fef2f2;color:#991b1b}
.kus-dl-brief__count--add{background:#f0fdf4;color:#166534}
.kus-dl-brief__note{color:#64748b;font-size:12.5px}
.kus-dl-row__detail{display:flex;flex-direction:column;gap:10px;min-width:0}
.kus-dl-row__detail[hidden]{display:none}
.kus-dl-row__headline{display:flex;flex-wrap:wrap;align-items:center;gap:5px 6px}
.kus-dl-row__title{min-width:150px;flex:1;color:#10253f;font-size:15px;font-weight:800;line-height:1.45}
.kus-dl-row__subtitle{margin:4px 0 0;color:#64748b;font-size:13px;line-height:1.55}
.kus-dl-row__context{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0;color:#64748b}
.kus-dl-row__chip{display:inline-flex;align-items:center;border-radius:999px;background:#e2e8f0;color:#334155;padding:1px 6px;font-size:12.5px}
.kus-dl-row__footer{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:4px 12px;padding-top:4px;border-top:1px solid #e8edf3}
.kus-dl-row__footer>.kus-dl-flag{align-self:flex-start;margin:12px 0}
.kus-dl-row__technical{flex:1 1 110px;min-width:0;margin:0;color:#64748b;font:12.5px/1.4 -apple-system,Segoe UI,sans-serif}
.kus-dl-row__technical>summary{display:inline-flex;align-items:center;gap:4px;min-height:44px;box-sizing:border-box;padding:0 8px 0 0;border-radius:4px;cursor:pointer;list-style:none;color:#64748b;font-weight:700}
.kus-dl-row__technical>summary::-webkit-details-marker{display:none}
.kus-dl-row__technical>summary::before{content:'›';font-size:13px;transition:transform .12s}
.kus-dl-row__technical[open]>summary::before{transform:rotate(90deg)}
.kus-dl-row__raw{display:block;margin-top:3px;padding:5px 7px;border:1px dashed #cbd5e1;border-radius:5px;background:#f8fafc;color:#475569;font:12.5px/1.45 ui-monospace,Menlo,monospace;word-break:break-all}
.kus-dl-row__cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;font-family:ui-monospace,Menlo,monospace;font-size:13px}
.kus-dl-value{position:relative;min-width:0}
.kus-dl-pre{box-sizing:border-box;width:100%;margin:0;padding:8px 10px;background:#f8fafc;color:#1e293b;border-radius:8px;border:1px solid #dbe3ec;white-space:pre-wrap;word-break:break-word;overflow:auto}
.kus-dl-value.is-collapsed .kus-dl-pre{max-height:126px;overflow:hidden}
.kus-dl-value__footer{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:24px;padding:3px 2px 0;color:#64748b;font:12.5px/1.3 -apple-system,Segoe UI,sans-serif}
.kus-dl-value__toggle{margin-left:auto;padding:2px 6px;border:1px solid #cbd5e1;border-radius:5px;background:#fff;color:#1d4ed8;font:700 12.5px/1.35 -apple-system,Segoe UI,sans-serif;cursor:pointer}
.kus-dl-value__toggle:hover{border-color:#60a5fa;background:#eff6ff}
.kus-dl-linediff{grid-column:1/-1;min-width:0;border:1px solid #dbe3ec;border-radius:8px;background:#fff;overflow:hidden}
.kus-dl-linediff__head{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-bottom:1px solid #dbe3ec;background:#f1f5f9;color:#475569;font:800 12.5px/1.3 -apple-system,Segoe UI,sans-serif;letter-spacing:.06em}
.kus-dl-linediff__head>span{padding:5px 10px}
.kus-dl-linediff__head>span+span{border-left:1px solid #dbe3ec}
.kus-dl-linediff__body{min-width:0;font:12.5px/1.55 ui-monospace,Menlo,monospace;color:#1e293b}
.kus-dl-linediff__note{margin:0;padding:8px 10px;color:#475569;font:13px/1.55 -apple-system,Segoe UI,sans-serif}
.kus-dl-row__cols>.kus-dl-linediff__note{grid-column:1/-1;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc}
.kus-dl-ld-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
.kus-dl-ld-cell{display:grid;grid-template-columns:3.6em 1.5em minmax(0,1fr);min-width:0;min-height:1.55em}
.kus-dl-ld-cell[data-side="after"]{border-left:1px solid #dbe3ec}
.kus-dl-ld-no{padding:0 6px;color:#64748b;text-align:right;font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none}
.kus-dl-ld-alt{display:none;padding:0 6px;color:#64748b;text-align:right;font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none}
.kus-dl-ld-mark{text-align:center;font-weight:800;-webkit-user-select:none;user-select:none}
.kus-dl-ld-text{min-width:0;padding-right:8px;white-space:pre-wrap;overflow-wrap:anywhere}
.kus-dl-ld-cell--del{background:#fef2f2;color:#7f1d1d}
.kus-dl-ld-cell--add{background:#f0fdf4;color:#14532d}
.kus-dl-ld-cell--pad{background:#f8fafc}
.kus-dl-ld-skip{padding:3px 10px;border-block:1px dashed #cbd5e1;background:#f1f5f9;color:#64748b;text-align:center;font:12.5px/1.5 -apple-system,Segoe UI,sans-serif}
.kus-dl-linediff>.kus-dl-value__footer{padding:4px 10px;border-top:1px solid #dbe3ec;background:#f8fafc}
.kus-dl-pre.del{background:#fef2f2;border-color:#fecaca;color:#7f1d1d}
.kus-dl-pre.add{background:#f0fdf4;border-color:#bbf7d0;color:#14532d}
.kus-dl-pre.empty{color:#64748b;font-style:italic}
.kus-dl-badge{display:inline-block;padding:1px 6px;border-radius:4px;font:600 12.5px/1.4 -apple-system,Segoe UI,sans-serif;letter-spacing:.02em}
.kus-dl-badge--added{background:#dcfce7;color:#166534}
.kus-dl-badge--removed{background:#fee2e2;color:#991b1b}
.kus-dl-badge--changed{background:#dbeafe;color:#1d4ed8}
.kus-dl-badge--moved{background:#fef3c7;color:#92400e}
.kus-dl-badge--same{background:#e2e8f0;color:#475569}
.kus-dl-empty{padding:14px;text-align:center;color:#64748b;font-size:13px;background:#f8fafc;border-radius:8px}
.kus-dl-flag{display:inline-block;padding:1px 6px;border-radius:999px;background:#f5f3ff;color:#5b21b6;border:1px solid #c4b5fd;font:500 12.5px/1.4 -apple-system,Segoe UI,sans-serif}
.kus-dl-row__action{flex:0 0 auto;align-self:flex-start;min-height:44px;margin-left:auto;border:1px solid transparent;border-radius:8px;background:transparent;color:#64748b;padding:0 10px;font:600 13px/1.4 -apple-system,Segoe UI,sans-serif;text-decoration:underline;text-decoration-color:#cbd5e1;text-underline-offset:3px;cursor:pointer;white-space:nowrap}
.kus-dl-row__action:hover,.kus-dl-row__action:focus-visible{border-color:#94a3b8;background:#f1f5f9;color:#10253f;text-decoration-color:transparent}
.kus-dl-reviewbar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0;padding:6px 8px;border-radius:0 0 11px 11px;background:#fff;font:600 12.5px/1.4 -apple-system,Segoe UI,sans-serif}
.kus-dl-reviewbar__nav,.kus-dl-reviewbar__tools,.kus-dl-reviewbar__filters{display:flex;flex-wrap:wrap;align-items:center;gap:4px}
.kus-dl-reviewbar__filters{min-width:120px;flex:1}
.kus-dl-reviewbar__modes{display:inline-flex;gap:0}
.kus-dl-reviewbar__modes .kus-dl-navbtn:first-child{border-radius:8px 0 0 8px}
.kus-dl-reviewbar__modes .kus-dl-navbtn:last-child{margin-left:-1px;border-radius:0 8px 8px 0}
.kus-dl-reviewbar__modes .kus-dl-navbtn[aria-pressed="true"]{border-color:#1d4ed8;background:#dbeafe;color:#1e3a8a}
.kus-dl-filter-empty{padding:2px 5px;color:#64748b;font-weight:600}
.kus-dl-filterchip{display:inline-flex;align-items:center;gap:5px;padding:2px 7px;border:1px solid #93c5fd;border-radius:999px;background:#fff;color:#1e3a8a;font:700 12.5px/1.35 -apple-system,Segoe UI,sans-serif;cursor:pointer;max-width:180px}
.kus-dl-filterchip>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kus-dl-filterchip::after{content:'×';color:#64748b;font-size:12.5px}
.kus-dl-filterchip:hover{border-color:#2563eb;background:#dbeafe}
.kus-dl-filterchip--all{border-style:dashed;color:#475569}
.kus-dl-navbtn{min-height:44px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#334155;padding:0 12px;font:700 13px/1.4 -apple-system,Segoe UI,sans-serif;cursor:pointer;white-space:nowrap}
.kus-dl-navbtn:hover:not(:disabled){border-color:#94a3b8;background:#f1f5f9}
.kus-dl-navbtn[data-kus-dl-nav="next"]{border-color:#1d4ed8;background:#1d4ed8;color:#fff}
.kus-dl-navbtn[data-kus-dl-nav="next"]:hover:not(:disabled){border-color:#1e40af;background:#1e40af}
.kus-dl-navbtn:disabled{border-color:#e2e8f0;background:#f1f5f9;color:#94a3b8;cursor:not-allowed}
.kus-dl-result--compact .kus-dl-row{gap:5px;padding:6px 7px;font-size:12px}
.kus-dl-result--compact .kus-dl-row__context{display:none}
.kus-dl-result--compact .kus-dl-row__brief{font-size:12px}
.kus-dl-result--compact .kus-dl-chip{font-size:12px}
.kus-dl-result--compact .kus-dl-linediff__body{font-size:11.5px;line-height:1.45}
.kus-dl-result--compact .kus-dl-pre{padding:4px 6px;font-size:11.5px}
.kus-dl-result--compact .kus-dl-value.is-collapsed .kus-dl-pre{max-height:92px}
.kus-dl-result--compact .kus-dl-section__body{padding:3px}
.kus-dl-result--comfortable .kus-dl-row{padding:9px 10px}
.kus-dl-result--comfortable .kus-dl-value.is-collapsed .kus-dl-pre{max-height:164px}
.kus-dl-result--stacked .kus-dl-row__cols{grid-template-columns:1fr}
.kus-dl-result--stacked .kus-dl-ld-row{grid-template-columns:minmax(0,1fr)}
.kus-dl-result--stacked .kus-dl-ld-cell{grid-template-columns:3.2em 3.2em 1.5em minmax(0,1fr)}
.kus-dl-result--stacked .kus-dl-ld-cell>*{grid-row:1}
.kus-dl-result--stacked .kus-dl-ld-cell[data-side="before"]>.kus-dl-ld-no,.kus-dl-result--stacked .kus-dl-ld-cell[data-side="after"]>.kus-dl-ld-alt{grid-column:1}
.kus-dl-result--stacked .kus-dl-ld-cell[data-side="before"]>.kus-dl-ld-alt,.kus-dl-result--stacked .kus-dl-ld-cell[data-side="after"]>.kus-dl-ld-no{grid-column:2}
.kus-dl-result--stacked .kus-dl-ld-alt{display:block}
.kus-dl-result--stacked .kus-dl-ld-mark{grid-column:3}
.kus-dl-result--stacked .kus-dl-ld-text{grid-column:4}
.kus-dl-result--stacked .kus-dl-ld-cell[data-side="after"]{border-left:0}
.kus-dl-result--stacked .kus-dl-ld-cell--pad,.kus-dl-result--stacked .kus-dl-ld-row--same .kus-dl-ld-cell[data-side="after"]{display:none}
.kus-dl-result--stacked .kus-dl-linediff__head{display:flex;gap:14px}
.kus-dl-result--stacked .kus-dl-linediff__head>span+span{border-left:0}
.kus-dl-result--stacked .kus-dl-linediff__head>span:first-child::before{content:'− '}
.kus-dl-result--stacked .kus-dl-linediff__head>span:last-child::before{content:'+ '}
.kus-dl-result--stacked .kus-dl-pre::before{content:attr(data-side-label);display:block;margin:0 0 5px;color:#64748b;font:700 12.5px/1.3 -apple-system,Segoe UI,sans-serif;letter-spacing:.04em}
.kus-dl-result mark.diff-char-del{background:#fca5a5;color:#7f1d1d;border-radius:2px;padding:0 1px;text-decoration:line-through;text-decoration-thickness:2px}
.kus-dl-result mark.diff-char-add{background:#86efac;color:#14532d;border-radius:2px;padding:0 1px;text-decoration:underline;text-decoration-thickness:2px}
.kus-dl-target-field{display:flex;flex:1 1 180px;min-width:180px;flex-direction:column}
.kus-dl-target-field .kus-lp__input{width:100%;box-sizing:border-box}
.kus-dl-target-name{min-height:1.35em;margin-top:3px;color:#64748b;font-size:12.5px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kus-dl-target-name--empty{min-height:0;margin-top:0}
.kus-dl-target-name:not(.kus-dl-target-name--empty)::before{content:'アプリ名: ';color:#334155;font-weight:600}
.kus-dl-more{display:flex;justify-content:center;padding:8px 0 2px}
.kus-dl-multi{width:100%;border-collapse:collapse;font:12.5px/1.45 -apple-system,Segoe UI,sans-serif}
.kus-dl-table-scroll{box-sizing:border-box;width:100%;max-width:100%;overflow-x:auto;overscroll-behavior-inline:contain;-webkit-overflow-scrolling:touch}
.kus-dl-table-scroll:focus-visible{outline:3px solid #2563eb;outline-offset:2px}
.kus-dl-table-scroll>.kus-dl-multi{min-width:720px}
.kus-dl-table-scroll>.kus-dl-multi--pairs{min-width:880px}
.kus-dl-multi caption{text-align:left;color:#475569;font-weight:700;padding:0 0 6px}
.kus-dl-multi th,.kus-dl-multi td{padding:6px 7px;border-bottom:1px solid #e2e8f0;text-align:right;vertical-align:top}
.kus-dl-multi th:first-child,.kus-dl-multi td:first-child{text-align:left}
.kus-dl-multi thead th{position:sticky;top:0;background:#f8fafc;color:#475569;font-size:12.5px}
.kus-dl-multi__warn{color:#9a3412;font-weight:700}
.kus-dl-multi__ok{color:#166534;font-weight:700}
.kus-dl-multi--pairs th:nth-child(2),.kus-dl-multi--pairs td:nth-child(2),.kus-dl-multi--pairs th:nth-child(3),.kus-dl-multi--pairs td:nth-child(3),.kus-dl-multi--pairs th:nth-child(5),.kus-dl-multi--pairs td:nth-child(5),.kus-dl-multi--pairs th:nth-child(6),.kus-dl-multi--pairs td:nth-child(6){text-align:left}
.kus-dl-pair-breakdown{display:block;min-width:165px}
.kus-dl-pair-breakdown strong,.kus-dl-pair-breakdown small{display:block}
.kus-dl-pair-breakdown small{margin-top:2px;color:#64748b;white-space:nowrap}
.kus-dl-pair-save{display:flex;gap:4px;justify-content:flex-end}
.kus-dl-pair-save .kus-lp__btn{min-height:36px!important;padding:5px 7px!important;font-size:12.5px}
.kus-dl-batch-save{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;margin-top:12px;padding:12px 14px;border:1px solid #bfdbfe;border-radius:11px;background:#eff6ff;font-family:-apple-system,Segoe UI,sans-serif}
.kus-dl-batch-save__text{min-width:0;color:#1e3a8a}
.kus-dl-batch-save__text strong,.kus-dl-batch-save__text small{display:block}
.kus-dl-batch-save__text strong{color:#10253f;font-size:14px}
.kus-dl-batch-save__text small{margin-top:2px;font-size:12.5px;line-height:1.45}
.kus-dl-batch-save__actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-width:0;max-width:100%}
.kus-dl-batch-save .kus-lp__btn{flex:0 1 auto;min-width:220px;max-width:100%;box-sizing:border-box}

/* Diff Lite only: human-first review workspace. Shared litePanelTheme is intentionally untouched. */
#kus-diff-lite.kus-lp{width:min(1000px,calc(100vw - 24px));max-height:min(96vh,1040px);top:max(8px,2vh);right:max(8px,1vw);border-radius:18px;background:#f4f7fa;box-shadow:0 28px 80px -32px rgba(15,37,63,.52)}
#kus-diff-lite .kus-lp__hero{position:relative;padding:17px 22px;background:linear-gradient(135deg,#0f2742 0%,#173b63 72%,#24517f 100%)}
#kus-diff-lite .kus-lp__hero::after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:linear-gradient(90deg,#60a5fa,#22d3ee,#818cf8)}
#kus-diff-lite .kus-lp__badge-row{margin-top:6px}
#kus-diff-lite .kus-lp__body{padding:18px 20px 22px}
#kus-diff-lite [hidden]{display:none!important}
#kus-diff-lite .kus-lp__hint{margin-bottom:16px;padding:0 2px;border:0;background:transparent;color:#475569}
#kus-diff-lite button,#kus-diff-lite input:not([type="checkbox"]):not([type="file"]),#kus-diff-lite select{min-height:44px}
#kus-diff-lite input[type="file"]{min-height:44px;padding:4px 0;box-sizing:border-box;color:#475569;font-size:13px}
#kus-diff-lite input[type="file"]::file-selector-button{min-height:36px;margin-right:12px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#334155;font:700 13px/1 -apple-system,Segoe UI,sans-serif;cursor:pointer}
#kus-diff-lite input[type="file"]::file-selector-button:hover{border-color:#94a3b8;background:#f1f5f9}
#kus-diff-lite .kus-lp__check{min-height:44px}
#kus-diff-lite .kus-lp__details>summary{min-height:44px;box-sizing:border-box}
#kus-diff-lite button:focus-visible,#kus-diff-lite input:focus-visible,#kus-diff-lite select:focus-visible,#kus-diff-lite textarea:focus-visible,#kus-diff-lite summary:focus-visible{outline:3px solid #2563eb;outline-offset:2px}
.kus-dl-workflow{display:grid;gap:16px}
#kus-diff-lite .kus-wf-jump{gap:8px;margin:0;padding:0;border:0;background:transparent}
#kus-diff-lite .kus-wf-jump button{display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 10px;border:1px solid #d8e0ea;border-radius:10px;background:#fff;color:#334155;font-size:13px;font-weight:700}
#kus-diff-lite .kus-wf-jump button:hover{border-color:#93c5fd;background:#eff6ff;color:#1e3a8a}
.kus-dl-jump__num{display:inline-flex;flex:0 0 22px;width:22px;height:22px;align-items:center;justify-content:center;border-radius:50%;background:#1d4ed8;color:#fff;font-size:12.5px;font-weight:800;line-height:1}
.kus-dl-step{min-width:0;padding:20px;border:1px solid #d8e0ea;border-radius:16px;background:#fff;box-shadow:0 16px 36px -32px rgba(15,37,63,.62)}
.kus-dl-step__header{display:flex;align-items:flex-start;gap:11px;margin:0 0 15px;padding:0 0 13px;border-bottom:1px solid #e2e8f0;font-family:-apple-system,Segoe UI,sans-serif}
.kus-dl-step__number{display:inline-flex;flex:0 0 30px;width:30px;height:30px;align-items:center;justify-content:center;border-radius:10px;background:linear-gradient(145deg,#16395f,#2563eb);color:#fff;font-size:13px;font-weight:800;box-shadow:0 6px 14px -8px rgba(37,99,235,.8)}
.kus-dl-step__header h2{margin:0;color:#10253f;font-size:17px;line-height:1.35}
.kus-dl-step__header p{margin:3px 0 0;color:#64748b;font-size:13px;line-height:1.5}
.kus-dl-step__empty{margin:0;padding:18px;border:1px dashed #cbd5e1;border-radius:9px;background:#f8fafc;color:#64748b;text-align:center;font-size:13px}
.kus-dl-step>.kus-lp__card,.kus-dl-disclosure__body>.kus-lp__card{margin:0;border:0;box-shadow:none;background:transparent;padding:0}
.kus-dl-target-card>.kus-lp__card-head,.kus-dl-filter-disclosure .kus-lp__card-head,.kus-dl-output-disclosure .kus-lp__card-head,.kus-dl-step[data-kus-dl-step="review"]>.kus-lp__card>.kus-lp__card-head{display:none}
.kus-dl-output-disclosure .kus-lp__card-head:has(.kus-lp__help-btn){display:flex;justify-content:flex-end;margin:0 0 8px;padding:0;border:0}
.kus-dl-output-disclosure .kus-lp__card-title{display:none}
.kus-dl-mode{display:inline-flex;gap:4px;margin:0 0 12px;padding:3px;border:1px solid #cbd5e1;border-radius:10px;background:#f1f5f9}
.kus-dl-mode .kus-lp__btn{min-width:118px;border-color:transparent;background:transparent;box-shadow:none;color:#475569}
.kus-dl-mode .kus-lp__btn.is-active{background:#fff;border-color:#cbd5e1;color:#10253f;box-shadow:0 1px 2px rgba(15,23,42,.08)}
.kus-dl-pair-editor{display:grid;gap:12px}
.kus-dl-pair-editor__intro{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:8px;padding:11px 13px;border:1px solid #bfdbfe;border-radius:10px;background:#eff6ff;color:#1e3a8a;font-family:-apple-system,Segoe UI,sans-serif}
.kus-dl-pair-editor__intro strong{display:block;color:#10253f;font-size:14px}
.kus-dl-pair-editor__intro span{display:block;margin-top:2px;color:#475569;font-size:12.5px;line-height:1.5}
.kus-dl-pair-count{flex:0 0 auto;padding:3px 8px;border:1px solid #bfdbfe;border-radius:999px;background:#fff;color:#1e3a8a;font-size:12.5px;font-weight:800;font-variant-numeric:tabular-nums}
.kus-dl-pair-list{display:grid;gap:10px}
.kus-dl-pair-row{position:relative;display:grid;grid-template-columns:34px minmax(0,1fr) 38px minmax(0,1fr) minmax(84px,auto);gap:9px;align-items:stretch;padding:12px;border:1px solid #cbd5e1;border-radius:12px;background:#fff;font-family:-apple-system,Segoe UI,sans-serif;box-shadow:0 12px 28px -28px rgba(15,37,63,.7)}
.kus-dl-pair-row.is-invalid{border-color:#f59e0b;background:#fffbeb;box-shadow:0 0 0 2px rgba(245,158,11,.12)}
.kus-dl-pair-row__number{display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9px;background:#e2e8f0;color:#334155;font-size:13px;font-weight:900;font-variant-numeric:tabular-nums}
.kus-dl-pair-side{min-width:0;padding:10px;border:1px solid #d8e0ea;border-left:4px solid #475569;border-radius:10px;background:#f8fafc}
.kus-dl-pair-side--target{border-left-color:#2563eb;background:#eff6ff}
.kus-dl-pair-side__role{display:block;margin:0 0 7px;color:#475569;font-size:12.5px;font-weight:850;letter-spacing:.05em}
.kus-dl-pair-side__fields{display:grid;grid-template-columns:minmax(125px,1fr) minmax(82px,.55fr);gap:7px;align-items:start}
.kus-dl-pair-side__fields .kus-dl-target-field{min-width:0}
.kus-dl-pair-side__fields .kus-lp__input{width:100%;box-sizing:border-box}
.kus-dl-pair-field-label{display:block;margin:0 0 4px;color:#475569;font-size:12.5px;font-weight:750;line-height:1.35}
.kus-dl-pair-guest-field{min-width:0}
.kus-dl-pair-side__preview{grid-column:1/-1;min-height:34px!important}
.kus-dl-pair-arrow{display:flex;align-items:center;justify-content:center;color:#2563eb;font-size:22px;font-weight:900}
.kus-dl-pair-actions{display:flex;flex-direction:column;gap:5px;justify-content:center}
.kus-dl-pair-actions .kus-lp__btn{width:100%;min-height:36px!important;padding:6px 8px!important;font-size:12.5px}
.kus-dl-pair-row__error{grid-column:2/-1;margin:0;padding:7px 9px;border:1px solid #fdba74;border-radius:7px;background:#fff7ed;color:#9a3412;font-size:12.5px;font-weight:700;line-height:1.5}
.kus-dl-pair-row__match{grid-column:2/-1;margin:0;padding:6px 9px;border:1px solid #bfdbfe;border-radius:7px;background:#eff6ff;color:#1e3a8a;font-size:12.5px;font-weight:700;line-height:1.5}
.kus-dl-pair-side__file{display:block;margin:8px 0 0;padding:6px 8px;border:1px solid #cbd5e1;border-radius:7px;background:#fff;color:#475569;font-size:12.5px;line-height:1.45;overflow-wrap:anywhere}
.kus-dl-pair-toolbar{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.kus-dl-pair-folder{display:grid;gap:10px;padding:13px;border:1px solid #93c5fd;border-radius:12px;background:#f8fbff;font-family:-apple-system,Segoe UI,sans-serif}
.kus-dl-pair-folder__head strong{display:block;color:#10253f;font-size:14px}
.kus-dl-pair-folder__head span{display:block;margin-top:3px;color:#475569;font-size:12.5px;line-height:1.55}
.kus-dl-pair-folder__grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.kus-dl-pair-folder__side{min-width:0;padding:10px;border:1px solid #cbd5e1;border-left:4px solid #475569;border-radius:9px;background:#fff}
.kus-dl-pair-folder__side--target{border-left-color:#2563eb;background:#eff6ff}
.kus-dl-pair-folder__side strong{display:block;margin-bottom:7px;color:#334155;font-size:12.5px}
.kus-dl-pair-folder__actions{display:flex;flex-wrap:wrap;gap:6px}
.kus-dl-pair-folder__summary{margin:7px 0 0;color:#64748b;font-size:12.5px;line-height:1.5;overflow-wrap:anywhere}
.kus-dl-pair-folder__error{margin:0;padding:8px 10px;border:1px solid #fecaca;border-radius:8px;background:#fef2f2;color:#991b1b;font-size:12.5px;font-weight:700;line-height:1.5;overflow-wrap:anywhere}
.kus-dl-pair-folder__mapping{border:1px solid #cbd5e1;border-radius:9px;background:#fff;overflow:hidden}
.kus-dl-pair-folder__mapping-scroll{max-width:100%;overflow-x:auto}
.kus-dl-pair-folder__mapping table{width:100%;min-width:700px;border-collapse:collapse;font-size:12.5px}
.kus-dl-pair-folder__mapping th,.kus-dl-pair-folder__mapping td{padding:7px 8px;border-bottom:1px solid #e2e8f0;text-align:left;vertical-align:middle}
.kus-dl-pair-folder__mapping th{background:#f1f5f9;color:#475569;font-weight:800}
.kus-dl-pair-folder__mapping select{box-sizing:border-box;width:100%;min-height:38px;border:1px solid #94a3b8;border-radius:7px;background:#fff;color:#0f172a}
.kus-dl-pair-folder__app{display:block;color:#10253f;font-weight:800}
.kus-dl-pair-folder__meta{display:block;margin-top:2px;color:#64748b;line-height:1.4;overflow-wrap:anywhere}
.kus-dl-pair-folder__badge{display:inline-flex;padding:3px 6px;border-radius:999px;background:#fee2e2;color:#991b1b;font-size:12.5px;font-weight:850;white-space:nowrap}
.kus-dl-pair-folder__badge--app-name{background:#dcfce7;color:#166534}
.kus-dl-pair-folder__badge--app-id,.kus-dl-pair-folder__badge--position{background:#fef3c7;color:#92400e}
.kus-dl-pair-folder__badge--manual{background:#dbeafe;color:#1e40af}
.kus-dl-pair-folder__foot{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:7px;padding:9px 10px;background:#f8fafc}
.kus-dl-pair-folder__review{min-width:0;color:#475569;font-size:12.5px;font-weight:700;line-height:1.5}
.kus-dl-pair-folder__unused{margin:0;padding:8px 10px;border-top:1px solid #e2e8f0;color:#9a3412;font-size:12.5px;line-height:1.5}
.kus-dl-pair-editor .kus-dl-pair-bulk{margin:0}
.kus-dl-pair-bulk__body{display:grid;gap:8px;padding:10px;border-top:1px solid #e2e8f0}
.kus-dl-pair-bulk__body textarea{box-sizing:border-box;width:100%}
.kus-dl-pair-editor .kus-as__result{background:#fff}
.kus-dl-direction-grid{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:stretch;gap:10px}
.kus-dl-app-card{min-width:0;padding:16px;border:1px solid #d8e0ea;border-left:4px solid #475569;border-radius:14px;background:#f8fafc}
.kus-dl-app-card--target{border-color:#d8e0ea;border-left-color:#2563eb;background:#eff6ff}
.kus-dl-app-card__role{margin:0 0 2px;color:#64748b;font-size:12.5px;font-weight:800;letter-spacing:.09em;text-transform:uppercase}
.kus-dl-app-card h3{margin:0;color:#10253f;font-size:14px}
.kus-dl-app-card__help{margin:3px 0 13px;color:#64748b;font-size:12.5px}
.kus-dl-app-card .kus-lp__row{align-items:flex-start;gap:4px 10px;margin-bottom:0}
.kus-dl-app-card .kus-lp__label{width:100%;min-width:0;color:#475569;font-size:12.5px}
.kus-dl-app-card .kus-lp__input{flex:1;min-width:100px;width:auto;box-sizing:border-box}
.kus-dl-app-card .kus-dl-target-field{min-width:140px}
.kus-dl-swap{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;align-self:center;justify-self:center;width:auto;min-width:104px;padding:8px 12px!important;white-space:nowrap;line-height:1.3}
.kus-dl-compare-preview-row{margin:10px 0 0!important}
.kus-dl-compare-preview-row .kus-lp__btn{max-width:100%;white-space:normal;text-align:center;line-height:1.35}
.kus-dl-target-list{display:grid;grid-template-columns:minmax(0,1fr);gap:7px;max-height:340px;margin-top:8px;padding-right:2px;overflow-y:auto;background:linear-gradient(#eff6ff 30%,rgba(239,246,255,0)) top/100% 24px no-repeat local,linear-gradient(rgba(239,246,255,0),#eff6ff 70%) bottom/100% 24px no-repeat local,radial-gradient(farthest-side at 50% 0,rgba(15,23,42,.28),rgba(15,23,42,0)) top/100% 9px no-repeat scroll,radial-gradient(farthest-side at 50% 100%,rgba(15,23,42,.28),rgba(15,23,42,0)) bottom/100% 9px no-repeat scroll}
.kus-dl-target-list-hint{margin:6px 0 0;color:#475569;font-size:12.5px;font-weight:700}
.kus-dl-multi-controls{margin-top:12px!important;padding-top:10px;border-top:1px solid #e2e8f0}
.kus-dl-common-exclusion{margin-top:12px;padding:12px 14px;border:1px solid #bfdbfe;border-left:4px solid #2563eb;border-radius:10px;background:#eff6ff;color:#10253f;font-family:-apple-system,Segoe UI,sans-serif}
.kus-dl-common-exclusion__heading{margin:0;font-size:13px;font-weight:850;letter-spacing:.04em}
.kus-dl-common-exclusion>.kus-lp__card{margin:0;padding:0;border:0;background:transparent}
.kus-dl-common-exclusion .kus-lp__card-head{margin:0 0 3px;padding:0;border:0}
.kus-dl-common-exclusion .kus-lp__help-pop{margin:4px 0 6px}
.kus-dl-common-exclusion .kus-lp__check{min-height:40px!important;color:#10253f;font-size:14px;font-weight:750}
.kus-dl-details-row{margin:12px 0 0!important;justify-content:flex-end}
.kus-dl-details-row .kus-lp__btn{min-height:40px}
.kus-dl-run-row{margin:13px 0 0!important}
.kus-dl-run-row .kus-lp__btn{width:100%}
.kus-dl-step>.kus-lp__status{margin:10px 0 0;min-height:44px;box-sizing:border-box}
.kus-dl-disclosure{margin-top:12px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;overflow:hidden}
.kus-dl-disclosure>summary{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;box-sizing:border-box;padding:9px 13px;cursor:pointer;list-style:none;color:#10253f;font-weight:750}
.kus-dl-disclosure>summary::-webkit-details-marker{display:none}
.kus-dl-disclosure>summary::after{content:'＋';margin-left:auto;color:#64748b;font-size:17px}
.kus-dl-disclosure[open]>summary::after{content:'−'}
.kus-dl-disclosure>summary small{color:#64748b;font-size:12.5px;font-weight:500;text-align:right}
.kus-dl-disclosure__body{display:grid;gap:12px;padding:13px;border-top:1px solid #e2e8f0;background:#f8fafc}
.kus-dl-disclosure__body .kus-lp__details{margin-bottom:0;background:#fff}
.kus-dl-overview{border-color:#cbd5e1;border-radius:10px;box-shadow:none}
.kus-dl-overview__direction{background:#fff}
.kus-dl-overview__arrow{color:#16395f}
.kus-dl-verdict{position:relative;padding:12px 14px 12px 18px;border-left:5px solid #2563eb;background:#f8fafc;color:#10253f}
.kus-dl-verdict--same{border-left-color:#64748b;background:#f8fafc;color:#334155}
.kus-dl-verdict--warn{border-left-color:#b45309;background:#fffbeb;color:#78350f}
.kus-dl-verdict__eyebrow{display:block;margin-bottom:2px;color:inherit;font-size:12.5px!important;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
.kus-dl-alert{position:relative;margin:9px 12px 0;padding:9px 10px 9px 32px;border-color:#d6a85c;background:#fffbeb;color:#713f12;font-weight:550}
.kus-dl-alert::before{content:'!';position:absolute;left:10px;top:9px;display:inline-flex;width:15px;height:15px;align-items:center;justify-content:center;border:1px solid currentColor;border-radius:50%;font-size:11px;font-weight:900}
.kus-dl-alert[role="note"]{border-color:#cbd5e1;background:#f8fafc;color:#475569}
.kus-dl-alert[role="note"]::before{content:'i'}
.kus-dl-metrics{grid-template-columns:repeat(auto-fit,minmax(108px,1fr));gap:6px;margin:10px 12px;padding:0}
.kus-dl-metric{min-width:0!important;min-height:66px!important;border:1px solid #dbe3ec;border-radius:8px;background:#fff}
button.kus-dl-metric:hover{background:#f1f5f9;border-color:#e2e8f0}
.kus-dl-section-jump,.kus-dl-filterchip,.kus-dl-value__toggle{min-height:44px!important}
.kus-dl-section__stat,.kus-dl-section__stat--added,.kus-dl-section__stat--removed,.kus-dl-section__stat--changed,.kus-dl-section__stat--moved{border-color:#cbd5e1;background:#fff;color:#475569}
.kus-dl-section__body{background:#f4f7fa}
.kus-dl-section>summary{min-height:44px;box-sizing:border-box}
.kus-dl-badge{display:inline-flex;align-items:center;gap:4px;border:1px solid #cbd5e1;background:#f8fafc;color:#334155;font-weight:750}
.kus-dl-badge--added{border-color:#bbf7d0;background:#ecfdf5;color:#15803d}
.kus-dl-badge--removed{border-color:#fecaca;background:#fef2f2;color:#b91c1c}
.kus-dl-badge--changed{border-color:#fde68a;background:#fffbeb;color:#b45309}
.kus-dl-badge--moved{border-color:#ddd6fe;background:#f5f3ff;color:#7c3aed}
.kus-dl-badge--same{border-color:#cbd5e1;background:#f8fafc;color:#64748b}
.kus-dl-badge--added::before{content:'＋'}
.kus-dl-badge--removed::before{content:'−'}
.kus-dl-badge--changed::before{content:'≠'}
.kus-dl-badge--moved::before{content:'↕'}
.kus-dl-badge--same::before{content:'＝'}
.kus-dl-badge__type{font-weight:850}
.kus-dl-badge__fact{display:inline-flex;align-items:center;color:#475569;font-weight:650}
.kus-dl-badge__fact::before{content:'｜';margin-right:4px;color:#94a3b8}
.kus-dl-flag{border-color:#cbd5e1;background:#f8fafc;color:#475569}
.kus-dl-value__label{display:block;margin:0 0 4px;color:#475569;font:800 12.5px/1.3 -apple-system,Segoe UI,sans-serif;letter-spacing:.06em}
.kus-dl-presence{grid-column:1/-1;display:grid;grid-template-columns:minmax(150px,.38fr) minmax(0,1fr);gap:10px;align-items:start;padding:10px;border:1px dashed #9fb2c8;border-radius:8px;background:#f8fafc}
.kus-dl-presence>p{margin:1px 0;color:#334155;font-family:-apple-system,Segoe UI,sans-serif}
.kus-dl-presence>p strong,.kus-dl-presence>p span{display:block}
.kus-dl-presence>p strong{color:#10253f;font-size:13px}
.kus-dl-presence>p span{margin-top:3px;color:#64748b;font-size:12.5px}
.kus-dl-row__raw>span{display:block;margin-bottom:2px;color:#64748b;font-family:-apple-system,Segoe UI,sans-serif;font-size:12.5px;font-weight:700}
.kus-dl-conditions strong,.kus-dl-conditions span{display:block}
.kus-dl-conditions strong{margin-bottom:2px;color:#334155}
.kus-dl-completion-row{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0 0!important}
.kus-dl-completion-row .kus-lp__btn{width:100%}
.kus-dl-filter-disclosure,.kus-dl-output-disclosure{margin:0 0 12px}
.kus-dl-filter-disclosure .kus-lp__card,.kus-dl-output-disclosure .kus-lp__card{padding:0}
.kus-dl-filter-disclosure .kus-dl-filter-row{display:grid;grid-template-columns:5.5em minmax(0,1fr);align-items:end;gap:6px 14px;margin-bottom:12px}
.kus-dl-filter-disclosure .kus-dl-filter-row:last-child{margin-bottom:0}
.kus-dl-filter-row>.kus-lp__label{display:flex;align-items:center;min-width:0;min-height:44px;color:#334155;font-size:13px;font-weight:700}
.kus-dl-filter-controls{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;align-items:end;gap:8px 10px;min-width:0}
.kus-dl-filter-controls--single{grid-template-columns:minmax(0,1fr)}
.kus-dl-filter-row--display .kus-dl-filter-controls{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.kus-dl-filter-field{display:flex;flex-direction:column;gap:3px;min-width:0}
.kus-dl-filter-field__cap{color:#64748b;font-size:12.5px;font-weight:700;line-height:1.3}
.kus-dl-filter-controls .kus-lp__select,.kus-dl-filter-controls .kus-lp__input{width:100%;min-width:0;box-sizing:border-box}
.kus-dl-filter-controls .kus-lp__check{white-space:nowrap}
.kus-dl-filter-controls .kus-lp__btn{justify-self:end}
.kus-dl-pre:empty{border-style:dashed;border-color:#cbd5e1;background:#f1f5f9;color:#526071;font-style:italic}
.kus-dl-pre:empty::after{content:'（空）'}
/* 「?」ボタンは丸いまま小さく保つ（共通の button 最小高 44px で縦長にならないようにする） */
#kus-diff-lite .kus-lp__help-btn{width:32px;height:32px;min-width:32px;min-height:32px;padding:0}
/* カード見出しの操作が収まらない幅では、見出しの下へ折り返す（「全選択」などが文字の途中で折れないようにする） */
#kus-diff-lite .kus-lp__card-head{flex-wrap:wrap}
#kus-diff-lite .kus-lp__card-title{min-width:0;flex:1 1 auto}
#kus-diff-lite .kus-lp__card-actions{flex-wrap:wrap}
#kus-diff-lite .kus-lp__card-actions .kus-lp__btn{white-space:nowrap}
/* 詳細設定を開いている間は背後のステータスが隠れるため、その内容をポップアップの下端にも映す */
.kus-dl-dialog-status{flex:1 1 12em;min-width:0;max-height:7em;overflow:auto;align-self:center;padding:6px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#f1f5f9;color:#1e293b;font-size:13px;line-height:1.5;overflow-wrap:anywhere}
.kus-dl-dialog-status[hidden]{display:none}
.kus-dl-dialog-status[data-dialog-tone="ok"]{background:#f0fdf4;border-color:#86efac;color:#166534}
.kus-dl-dialog-status[data-dialog-tone="warn"]{background:#fffbeb;border-color:#fcd34d;color:#92400e}
.kus-dl-dialog-status[data-dialog-tone="err"]{background:#fef2f2;border-color:#fca5a5;color:#991b1b}
/* 狭い画面では、実行中の「処理中 N秒」「中止」「－」「閉じる」がタイトルを押しつぶさないよう、操作を見出しの下へ回す */
@media(max-width:560px){
  #kus-diff-lite .kus-lp__hero{flex-wrap:wrap;row-gap:8px}
  #kus-diff-lite .kus-lp__hero-main{flex:1 1 100%}
  #kus-diff-lite .kus-lp__hero-actions{flex:1 1 100%;justify-content:flex-end;flex-wrap:wrap}
}
@media(max-width:768px){
  #kus-diff-lite.kus-lp{width:calc(100vw - 12px);max-height:calc(100vh - 12px);top:6px;right:6px;border-radius:10px}
  #kus-diff-lite .kus-lp__hero{padding:13px 14px}
  #kus-diff-lite .kus-lp__body{padding:13px 12px 18px}
  .kus-dl-step{padding:14px 12px}
  .kus-dl-direction-grid{grid-template-columns:1fr}
  .kus-dl-mode{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));width:100%;box-sizing:border-box}
  .kus-dl-mode .kus-lp__btn{min-width:0;padding-inline:7px!important}
  .kus-dl-pair-row{grid-template-columns:30px minmax(0,1fr) 30px minmax(0,1fr);padding:10px;gap:7px}
  .kus-dl-pair-actions{grid-column:2/-1;flex-direction:row;justify-content:flex-end}
  .kus-dl-pair-actions .kus-lp__btn{width:auto}
  .kus-dl-pair-row__error{grid-column:2/-1}
  .kus-dl-swap{flex-direction:row;width:100%;max-width:none}
  .kus-dl-row__cols{grid-template-columns:1fr}
  .kus-dl-ld-row{grid-template-columns:minmax(0,1fr)}
  .kus-dl-ld-cell{grid-template-columns:3.2em 3.2em 1.5em minmax(0,1fr)}
  .kus-dl-ld-cell>*{grid-row:1}
  .kus-dl-ld-cell[data-side="before"]>.kus-dl-ld-no,.kus-dl-ld-cell[data-side="after"]>.kus-dl-ld-alt{grid-column:1}
  .kus-dl-ld-cell[data-side="before"]>.kus-dl-ld-alt,.kus-dl-ld-cell[data-side="after"]>.kus-dl-ld-no{grid-column:2}
  .kus-dl-ld-alt{display:block}
  .kus-dl-ld-mark{grid-column:3}
  .kus-dl-ld-text{grid-column:4}
  .kus-dl-ld-cell[data-side="after"]{border-left:0}
  .kus-dl-ld-cell--pad,.kus-dl-ld-row--same .kus-dl-ld-cell[data-side="after"]{display:none}
  .kus-dl-linediff__head{display:flex;gap:14px}
  .kus-dl-linediff__head>span+span{border-left:0}
  .kus-dl-linediff__head>span:first-child::before{content:'− '}
  .kus-dl-linediff__head>span:last-child::before{content:'+ '}
  .kus-dl-presence{grid-template-columns:1fr}
  .kus-dl-sticky{top:-13px;z-index:6}
  .kus-dl-disclosure>summary{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"title mark" "desc desc";align-items:center;gap:1px 10px}
  .kus-dl-disclosure>summary>span{grid-area:title;min-width:0}
  .kus-dl-disclosure>summary small{grid-area:desc;min-width:0;text-align:left}
  .kus-dl-disclosure>summary::after{grid-area:mark;margin-left:0}
}
@media(max-width:640px){
  #kus-diff-lite .kus-lp__body{padding:13px 6px 18px}
  .kus-dl-step{padding:12px 8px}
  .kus-dl-step__header{margin-bottom:12px;padding-bottom:10px}
  .kus-dl-disclosure__body{padding:10px}
  .kus-dl-disclosure>summary{padding:9px 11px}
  .kus-dl-section__body{padding:6px 5px}
  .kus-dl-row{padding:11px 9px;border-left-width:3px}
  .kus-dl-filter-disclosure .kus-dl-filter-row{grid-template-columns:1fr;gap:2px;margin-bottom:14px}
  .kus-dl-filter-row>.kus-lp__label{min-height:0;padding:2px 2px 4px}
  .kus-dl-filter-controls{grid-template-columns:minmax(0,1fr);gap:8px}
  .kus-dl-filter-controls .kus-lp__btn{min-width:104px}
  .kus-dl-pair-folder__grid{grid-template-columns:1fr}
  .kus-dl-pair-folder__mapping-scroll{overflow-x:visible}
  .kus-dl-pair-folder__mapping table{display:block;min-width:0}
  .kus-dl-pair-folder__mapping thead{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
  .kus-dl-pair-folder__mapping tbody{display:grid;gap:8px;padding:8px}
  .kus-dl-pair-folder__mapping tr{display:grid;border:1px solid #cbd5e1;border-radius:9px;background:#fff;overflow:hidden}
  .kus-dl-pair-folder__mapping td{display:grid;grid-template-columns:88px minmax(0,1fr);gap:8px;align-items:center;padding:8px;border-bottom:1px solid #e2e8f0}
  .kus-dl-pair-folder__mapping td:last-child{border-bottom:0}
  .kus-dl-pair-folder__mapping td::before{content:attr(data-label);color:#64748b;font-size:12.5px;font-weight:800;line-height:1.35}
  .kus-dl-pair-folder__mapping select{min-width:0}
  .kus-dl-pair-folder__foot{grid-template-columns:1fr}
  .kus-dl-pair-folder__foot .kus-lp__btn{width:100%}
  .kus-dl-pair-row{grid-template-columns:30px minmax(0,1fr);gap:7px}
  .kus-dl-pair-side{grid-column:2}
  .kus-dl-pair-arrow{grid-column:2;min-height:24px;transform:rotate(90deg)}
  .kus-dl-pair-actions{grid-column:2;justify-content:stretch}
  .kus-dl-pair-actions .kus-lp__btn{flex:1}
  .kus-dl-pair-row__error{grid-column:2}
  .kus-dl-pair-side__fields{grid-template-columns:1fr}
  .kus-dl-pair-side__preview{grid-column:1}
  .kus-dl-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}
  .kus-dl-row__title{flex-basis:100%;min-width:0}
  #kus-diff-lite .kus-wf-jump{gap:5px}
  #kus-diff-lite .kus-wf-jump button{gap:5px;padding:0 4px;font-size:12.5px}
  .kus-dl-row__cols{grid-template-columns:1fr}
  .kus-dl-contextlane{padding:5px 8px}
  .kus-dl-contextlane--before{grid-column:1;grid-row:1}
  .kus-dl-contextlane--after{grid-column:3;grid-row:1}
  .kus-dl-contextlane__role{font-size:11px;letter-spacing:.04em}
  .kus-dl-contextlane__name{font-size:11.5px}
  .kus-dl-progress{grid-column:2;grid-row:1;min-width:42px;padding:2px 3px}
  .kus-dl-progress__current{font-size:15px}
  .kus-dl-progress__total{font-size:11px}
  .kus-dl-progress__label{margin-top:2px;font-size:11px;letter-spacing:0}
  .kus-dl-reviewbar{display:grid;grid-template-columns:1fr;padding:4px}
  .kus-dl-reviewbar__nav{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%;gap:5px}
  .kus-dl-reviewbar__nav .kus-dl-navbtn{width:100%;min-width:0}
  .kus-dl-reviewbar__tools,.kus-dl-reviewbar__filters{display:none}
  .kus-dl-section>summary{align-items:flex-start;flex-wrap:wrap}
  .kus-dl-section__breakdown{width:100%;justify-content:flex-start;margin-left:20px}
  .kus-dl-pre::before{content:attr(data-side-label);display:block;margin:0 0 4px;color:#64748b;font:700 12.5px/1.3 -apple-system,Segoe UI,sans-serif;letter-spacing:.03em}
  .kus-dl-value__label+.kus-dl-pre::before{content:none;display:none}
  .kus-dl-table-scroll>.kus-dl-multi{white-space:nowrap}
  .kus-dl-batch-save{align-items:stretch;flex-direction:column}
  .kus-dl-batch-save__actions{flex-direction:column;align-items:stretch;width:100%}
  .kus-dl-batch-save .kus-lp__btn{width:100%;min-width:0}
}
@media(max-width:420px){
  .kus-dl-mode{display:grid;grid-template-columns:1fr 1fr;width:100%;box-sizing:border-box}
  .kus-dl-mode .kus-lp__btn{min-width:0;padding-inline:6px}
  .kus-dl-overview__direction{grid-template-columns:1fr;gap:5px}
  .kus-dl-side--target{text-align:left}
  .kus-dl-overview__arrow{transform:rotate(90deg);justify-self:start;margin-left:12px}
  .kus-dl-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}
  .kus-dl-step__header{gap:8px}
  .kus-dl-completion-row{grid-template-columns:1fr}
  .kus-dl-row{padding:11px 9px}
}
@media(prefers-reduced-motion:reduce){
  #kus-diff-lite.kus-lp{animation:none}
  #kus-diff-lite *{scroll-behavior:auto!important;transition:none!important}
  .kus-dl-section>summary::before{transition:none}
}
@media(prefers-contrast:more){
  .kus-dl-row,.kus-dl-section,.kus-dl-pre,.kus-dl-reviewbar,.kus-dl-contextbar,.kus-dl-contextlane,.kus-dl-linediff,.kus-dl-linediff__head,.kus-dl-ld-cell[data-side="after"],.kus-dl-row__toggle{border-color:#334155}
  .kus-dl-chip--before,.kus-dl-brief__count--del,.kus-dl-ld-cell--del{color:#450a0a}
  .kus-dl-chip--after,.kus-dl-brief__count--add,.kus-dl-ld-cell--add{color:#052e16}
  .kus-dl-chip,.kus-dl-brief__note,.kus-dl-ld-no,.kus-dl-ld-skip{color:#1e293b}
  .kus-dl-row__raw,.kus-dl-filter-empty,.kus-dl-pre.empty,.kus-dl-pre:empty{color:#1e293b}
}
@media(forced-colors:active){
  .kus-dl-row,.kus-dl-contextlane{forced-color-adjust:auto;border-left-width:5px}
  .kus-dl-filterchip,.kus-dl-value__toggle,.kus-dl-navbtn,.kus-dl-row__action,.kus-dl-row__toggle{border:1px solid ButtonText}
  .kus-dl-chip,.kus-dl-brief__count{border:1px solid CanvasText}
  .kus-dl-linediff{border:1px solid CanvasText}
  .kus-dl-ld-cell--del,.kus-dl-ld-cell--add{border-left:3px solid CanvasText}
  .kus-dl-ld-cell--pad{border-left:3px dotted GrayText}
}
`;

function ensureResultStyles() {
  if (document.getElementById(RESULT_CSS_ID)) return;
  const st = document.createElement('style');
  st.id = RESULT_CSS_ID;
  st.textContent = RESULT_CSS;
  document.head.appendChild(st);
}

export interface DiffRow {
  sectionKey: string;
  section: string;
  type: string;
  severity?: string;
  path: string;
  label?: string;
  left?: any;
  right?: any;
  moved?: boolean;
  reasonSummary?: string;
  notationOnly?: boolean;
  emptyOnly?: boolean;
  _displayOnly?: boolean;
  _nonActionable?: boolean;
  _stateRenameNotice?: boolean;
  renameCandidate?: any;
  arrayKey?: string;
  arrayKeyValue?: any;
}

export interface DiffCache {
  rows: DiffRow[];
  fetchIssues: any[];
  partialIssues: any[];
  sourceBundle: any;
  targetBundle: any;
  scopes: string[];
  ignoreKeys: string;
  normalizationPresetState: any;
  comparedAt?: string | number;
  /** 差分または同一証跡の上限打ち切り情報（打ち切りなしなら null） */
  truncation: any;
  /** 配列の対応付けフォールバック通知。精度が下がった箇所の一覧 */
  matchingNotices?: { items: any[]; omitted: number };
}

export type LiteHtmlExportContentMode = 'diffOnly' | 'withCompared';

export function normalizeLiteHtmlExportContentMode(mode: unknown): LiteHtmlExportContentMode {
  return mode === 'withCompared' ? 'withCompared' : 'diffOnly';
}

export function getLiteHtmlExportContentLabel(mode: unknown): string {
  return normalizeLiteHtmlExportContentMode(mode) === 'withCompared'
    ? '比較設定込み（取扱注意）'
    : '差分行のみ（全設定は未収録）';
}

export function buildLiteDiffHtmlContext(
  cache: DiffCache,
  rows: DiffRow[],
  exportMode: string,
  exportLabel: string,
  exportContentMode: unknown = 'diffOnly'
) {
  const safeContentMode = normalizeLiteHtmlExportContentMode(exportContentMode);
  return {
    ...cache,
    rows,
    allRows: cache.rows,
    resultId: diffResultIdOf(cache),
    exportMode,
    exportLabel,
    exportContentMode: safeContentMode,
    exportContentLabel: getLiteHtmlExportContentLabel(safeContentMode)
  };
}

export function buildLiteDiffXlsxContext(
  cache: DiffCache,
  rows: DiffRow[],
  exportMode: string,
  exportLabel: string,
  filterDescription?: string,
  options?: { audience?: 'customer' | 'internal' }
): DiffXlsxContext {
  return {
    audience: options?.audience === 'internal' ? 'internal' : 'customer',
    rows,
    allRows: cache.rows,
    resultId: diffResultIdOf(cache),
    fetchIssues: cache.fetchIssues || [],
    partialIssues: cache.partialIssues || [],
    truncation: cache.truncation || null,
    sourceBundle: cache.sourceBundle,
    targetBundle: cache.targetBundle,
    scopes: cache.scopes,
    ignoreKeys: cache.ignoreKeys,
    normalizationPresetState: cache.normalizationPresetState || {},
    comparedAt: cache.comparedAt,
    exportMode,
    exportLabel,
    filterDescription: filterDescription || (exportMode === 'filtered'
      ? '画面で表示中の結果（詳細条件は未記録）'
      : 'フィルターなし（比較結果の全件）'),
    exportContentMode: 'diffOnly'
  };
}

export function buildLiteDiffMarkdownContext(
  cache: DiffCache,
  rows: DiffRow[],
  exportMode: string,
  exportLabel: string,
  filterDescription?: string
): DiffMarkdownContext {
  return {
    rows,
    allRows: cache.rows,
    resultId: diffResultIdOf(cache),
    fetchIssues: cache.fetchIssues || [],
    partialIssues: cache.partialIssues || [],
    truncation: cache.truncation || null,
    matchingNotices: cache.matchingNotices || { items: [], omitted: 0 },
    sourceBundle: cache.sourceBundle,
    targetBundle: cache.targetBundle,
    scopes: cache.scopes,
    ignoreKeys: cache.ignoreKeys,
    normalizationPresetState: cache.normalizationPresetState || {},
    comparedAt: cache.comparedAt,
    exportMode,
    exportLabel,
    filterDescription: filterDescription || (exportMode === 'filtered'
      ? '画面の絞り込み結果（比較条件は比較実行時のスナップショット）'
      : 'フィルターなし（比較結果の全件）'),
    exportContentMode: 'diffOnly'
  };
}

export function buildLiteDiffFilterDescription(input: {
  section?: string;
  sectionLabel?: string;
  type?: string;
  typeLabel?: string;
  keyword?: string;
}): string {
  const exactValue = (value: string, label: string) => (
    label && label !== value ? `${label} [${value}]` : value
  );
  const section = String(input.section || '').trim();
  const type = String(input.type || '').trim();
  const keyword = String(input.keyword || '').trim();
  const parts = [
    section ? `セクション: ${exactValue(section, String(input.sectionLabel || '').trim())}` : '',
    type ? `変更種別: ${exactValue(type, String(input.typeLabel || '').trim())}` : '',
    keyword ? `検索: ${keyword}` : ''
  ].filter(Boolean);
  return parts.length
    ? `画面の絞り込み: ${parts.join(' / ')}`
    : '画面で表示中の結果（フィルターなし）';
}

interface DiffCounts {
  total: number;
  actual: number;
  added: number;
  removed: number;
  changed: number;
  moved: number;
  same: number;
  displayOnly: number;
}

interface MultiXlsxExportItem {
  label: string;
  cache: DiffCache;
}

export function multiXlsxBatchSaveMarkup(count: number): string {
  if (count <= 0) return '';
  const xlsxLabel = `Excelをまとめて保存（${count}件・ZIP）`;
  const mdLabel = `AI向けMDをまとめて保存（${count}件・ZIP）`;
  return `<div class="kus-dl-batch-save"><span class="kus-dl-batch-save__text"><strong>一括保存（ZIP）</strong><small>成功した比較結果 ${count}件を、1つのZIPにまとめます。</small></span>`
    + `<div class="kus-dl-batch-save__actions">`
    + `<button type="button" class="kus-lp__btn kus-lp__btn--primary" data-kus-dl-multi-xlsx-all aria-label="${esc(xlsxLabel)}">${esc(xlsxLabel)}</button>`
    + `<button type="button" class="kus-lp__btn kus-lp__btn--sub" data-kus-dl-multi-md-all aria-label="${esc(mdLabel)}">${esc(mdLabel)}</button>`
    + `</div></div>`;
}

const rowSearchCache = new WeakMap<object, string>();
const SEARCH_VALUE_TEXT_LIMIT = 8000;
const SEARCH_NESTED_STRING_LIMIT = 2000;

function safeDecodeRow(row: DiffRow): DecodedRow | null {
  try { return decodeRow(row); } catch { return null; }
}

export function summarizeLiteDiffRows(rows: DiffRow[]): DiffCounts {
  const counts: DiffCounts = { total: rows.length, actual: 0, added: 0, removed: 0, changed: 0, moved: 0, same: 0, displayOnly: 0 };
  for (const row of rows) {
    if (row._displayOnly) {
      counts.displayOnly += 1;
      continue;
    }
    if (row.type === 'same') {
      counts.same += 1;
      continue;
    }
    counts.actual += 1;
    if (row.type === 'added') counts.added += 1;
    else if (row.type === 'removed') counts.removed += 1;
    else {
      counts.changed += 1;
      if (row.moved) counts.moved += 1;
    }
  }
  return counts;
}

function contentChangedCount(counts: Pick<DiffCounts, 'changed' | 'moved'>): number {
  return Math.max(0, counts.changed - counts.moved);
}

export function isIncompleteLiteDiff(result: { fetchIssues?: any[]; partialIssues?: any[]; truncation?: any } | null | undefined): boolean {
  return hasIncompleteActualDiffTruncation(result?.truncation)
    || (result?.fetchIssues || []).length > 0
    || (result?.partialIssues || []).length > 0;
}

function rowSearchText(row: DiffRow): string {
  const cached = rowSearchCache.get(row);
  if (cached !== undefined) return cached;
  const safe = (v: any) => {
    try {
      if (v === undefined) return '';
      const text = JSON.stringify(v, (_key, value) => (
        typeof value === 'string' && value.length > SEARCH_NESTED_STRING_LIMIT
          ? `${value.slice(0, SEARCH_NESTED_STRING_LIMIT)}…`
          : value
      ));
      return String(text || '').slice(0, SEARCH_VALUE_TEXT_LIMIT);
    } catch {
      return String(v).slice(0, SEARCH_VALUE_TEXT_LIMIT);
    }
  };
  const decoded = safeDecodeRow(row);
  const text = [
    row.section || '', row.sectionKey || '', row.path || '', row.label || '', row.reasonSummary || '',
    safe(row.left), safe(row.right), decoded?.oneLineSummary || '', ...(decoded?.searchableTokens || [])
  ].join('\n').toLowerCase();
  rowSearchCache.set(row, text);
  return text;
}

export function buildLiteDiffRowKey(row: Partial<DiffRow>): string {
  const stateRenameIdentity = row._stateRenameNotice
    ? stableStringify({
      id: row.renameCandidate?.id || '',
      left: row.left,
      right: row.right
    })
    : '';
  const seed = [
    row.sectionKey || '',
    row.type || '',
    row.moved ? 'moved' : '',
    row.path || '',
    row.arrayKey || '',
    stableStringify(row.arrayKeyValue),
    stateRenameIdentity
  ].join('\u001f');
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `diff-${(hash >>> 0).toString(36)}`;
}

export function rowMatchesFilters(row: DiffRow, filters: { section: string; type: string; keyword: string }): boolean {
  if (filters.section && row.sectionKey !== filters.section) return false;
  if (filters.type) {
    if (filters.type === 'moved') {
      if (!row.moved) return false;
    } else if (filters.type === 'changed') {
      if (row.type !== 'changed' || row.moved) return false;
    } else if (row.type !== filters.type) {
      return false;
    }
  }
  if (filters.keyword && !rowSearchText(row).includes(filters.keyword)) return false;
  return true;
}

export function summarizeLiteIgnoreRules(text: string): { total: number; pathRules: number; wildcardRules: number; positionalRules: number; contextualRules: number } {
  const tokens = String(text || '').split(/[\n\r,、，;；]+/).map((token) => token.trim()).filter(Boolean);
  const unique = [...new Map(tokens.map((token) => {
    const exactPath = decodeExactIgnorePathRule(token);
    return [exactPath == null ? token.toLowerCase() : `path:${exactPath}`, token] as const;
  })).values()];
  const representedPath = (token: string) => decodeExactIgnorePathRule(token) ?? token;
  const isPathRule = (token: string) => {
    if (decodeExactIgnorePathRule(token) != null) return true;
    const normalized = token.toLowerCase();
    return normalized.includes('.') || normalized.includes('[') || SCOPE_OPTS.some(([scope]) => scope.toLowerCase() === normalized);
  };
  return {
    total: unique.length,
    pathRules: unique.filter(isPathRule).length,
    wildcardRules: unique.filter((token) => decodeExactIgnorePathRule(token) == null && token.includes('*')).length,
    positionalRules: unique.filter((token) => /\[\d+\]/.test(representedPath(token))).length,
    contextualRules: unique.filter((token) => isPathRule(token) || (decodeExactIgnorePathRule(token) == null && token.includes('*'))).length
  };
}

/** フィールドコード → 表示名。比較先を優先し、比較元にしかないフィールドは比較元の表示名を使う。 */
export function buildLiteFieldLabelMap(...bundles: any[]): Map<string, string> {
  const labels = new Map<string, string>();
  for (const bundle of bundles) {
    const properties = bundle?.sections?.fieldSettings?.properties || bundle?.sections?.fieldSettings;
    const definitions = collectFieldDefinitions(properties && typeof properties === 'object' ? properties : {});
    for (const [code, definition] of Object.entries<any>(definitions)) {
      const label = stripHtmlToText(definition?.label).replace(/\s+/g, ' ').trim();
      if (label) labels.set(code, label.length > 40 ? `${label.slice(0, 39)}…` : label);
    }
  }
  return labels;
}

const fieldLabelMapCache = new WeakMap<object, Map<string, string>>();

function fieldLabelsFor(cacheValue: DiffCache | null): Map<string, string> | undefined {
  if (!cacheValue) return undefined;
  let labels = fieldLabelMapCache.get(cacheValue);
  if (!labels) {
    labels = buildLiteFieldLabelMap(cacheValue.sourceBundle, cacheValue.targetBundle);
    fieldLabelMapCache.set(cacheValue, labels);
  }
  return labels;
}

/** フィールド設定の行は場所を示す chip を持たないため、どのフィールドの差分かを見出しに含める。 */
function fieldRowIdentityText(row: DiffRow, fieldLabels?: ReadonlyMap<string, string>): string {
  if (row.sectionKey !== 'fieldSettings') return '';
  const info = extractFieldPathInfo(row.path);
  if (!info) return '';
  const payload: any = getFieldRowPayload(row);
  const payloadLabel = payload && typeof payload === 'object' && typeof payload.label === 'string'
    ? stripHtmlToText(payload.label).replace(/\s+/g, ' ').trim()
    : '';
  const label = fieldLabels?.get(info.activeCode) || payloadLabel;
  const field = label && label !== info.activeCode ? `${label}（${info.activeCode}）` : info.activeCode;
  return info.isSubField ? `テーブル「${info.rootCode}」内の ${field}` : field;
}

function rowDisplayIdentity(
  row: DiffRow,
  decoded: DecodedRow | null,
  fieldLabels?: ReadonlyMap<string, string>
): { title: string; subtitle: string } {
  const path = String(row.path || '').trim();
  const semanticTitle = String(decoded?.oneLineSummary || decoded?.propLabel || '').trim();
  const reason = String(row.reasonSummary || '').trim();
  const label = String(row.label || '').trim();
  const leaf = path.split('.').filter(Boolean).pop()?.replace(/\[\d+\]$/g, '') || '';
  const leafLabels: Record<string, string> = {
    label: '表示名', name: '名称', code: 'フィールドコード', type: '種類', required: '必須設定',
    width: '横幅', height: '高さ', index: '並び順', filterCond: '絞り込み条件', assignee: '作業者',
    enabled: '有効／無効', entities: '対象ユーザー・組織', rights: '権限', fields: '配置フィールド'
  };
  const sectionLabel = SECTION_DEFS.find((definition) => definition.key === row.sectionKey)?.label || row.section || '設定';
  const fallbackTitle = label && label !== path
    ? label
    : `${sectionLabel}の${leafLabels[leaf] || (leaf ? `「${leaf}」` : '設定項目')}`;
  // 場所と項目が分かる行は、それを見出しにする。値（「A → B」）は見出しに重ねず、
  // 閉じた行では要点、開いた行では比較元・比較先の値で示す。
  const locatedTitle = decoded && reason ? reason : '';
  const propLabel = String(decoded?.propLabel || '').trim();
  const baseTitle = locatedTitle || semanticTitle || reason || fallbackTitle;
  const fieldText = decoded ? '' : fieldRowIdentityText(row, fieldLabels);
  const title = fieldText ? `${fieldText} · ${baseTitle}` : baseTitle;
  const subtitleCandidates = [
    locatedTitle
      ? (propLabel && !locatedTitle.includes(propLabel) ? propLabel : '')
      : (semanticTitle && reason !== semanticTitle ? reason : ''),
    label && label !== path && label !== title ? label : ''
  ].filter(Boolean);
  return { title, subtitle: [...new Set(subtitleCandidates)].join(' · ') };
}

// ---- 一覧の要点（閉じた行）と行単位の差分 ----
const BRIEF_VALUE_MAX_CHARS = 120;
const BRIEF_LINE_MAX_CHARS = 80;
const BRIEF_TITLE_MAX_CHARS = 600;
const LINE_DIFF_OMITTED_NOTE = '違う行が多いため、行単位の表示を省略しました。';
const LINE_DIFF_NEWLINE_BRIEF = '改行コードだけが異なります';
const LINE_DIFF_NEWLINE_DETAIL = '行の内容は同じです。改行コード（CRLF / LF）だけが異なります。';

export type LiteRowMode = 'list' | 'detail';

type RowValueKind = 'added' | 'removed' | 'same' | 'changed';

interface RowValueView {
  kind: RowValueKind;
  leftStr: string;
  rightStr: string;
  /** changed で、左右の文字列が異なり、どちらかが複数行 */
  multiline: boolean;
  /** 複数行の値を行単位で比べる設定が有効 */
  lineDiffEnabled: boolean;
  /** 行単位の差分（multiline かつ有効で、違いが多すぎないときだけ） */
  lineDiff: LineDiffResult | null;
}

const rowLineDiffCache = new WeakMap<object, LineDiffResult | null>();
const lineDiffSummaryCache = new WeakMap<LineDiffResult, { first: LineDiffRow | undefined; count: number }>();

/** 行オブジェクトごとに 1 回だけ計算する（再描画のたびに差分を取り直さない）。 */
function cachedLineDiff(row: DiffRow, leftStr: string, rightStr: string): LineDiffResult | null {
  if (rowLineDiffCache.has(row)) return rowLineDiffCache.get(row) ?? null;
  const result = computeLineDiff(leftStr, rightStr);
  rowLineDiffCache.set(row, result);
  return result;
}

function lineDiffSummary(result: LineDiffResult): { first: LineDiffRow | undefined; count: number } {
  let summary = lineDiffSummaryCache.get(result);
  if (!summary) {
    let first: LineDiffRow | undefined;
    let count = 0;
    for (const item of result.rows) {
      if (item.type === 'same') continue;
      if (!first) first = item;
      count += 1;
    }
    summary = { first, count };
    lineDiffSummaryCache.set(result, summary);
  }
  return summary;
}

function rowValueView(row: DiffRow, decoded: DecodedRow | null, lineDiffEnabled: boolean): RowValueView {
  const leftStr = decoded?.beforeText ?? stringifyRowValueForDiff(row.left, row.path);
  const rightStr = decoded?.afterText ?? stringifyRowValueForDiff(row.right, row.path);
  const kind: RowValueKind = row.type === 'added' || row.type === 'removed' || row.type === 'same' ? row.type : 'changed';
  const multiline = kind === 'changed' && leftStr !== rightStr && (/[\r\n]/.test(leftStr) || /[\r\n]/.test(rightStr));
  const lineDiff = multiline && lineDiffEnabled ? cachedLineDiff(row, leftStr, rightStr) : null;
  return { kind, leftStr, rightStr, multiline, lineDiffEnabled, lineDiff };
}

function clipChars(text: string, max: number): string {
  if (text.length <= max) return text;
  let end = max;
  const code = text.charCodeAt(end - 1);
  if (code >= 0xd800 && code <= 0xdbff) end -= 1;
  return `${text.slice(0, end)}…`;
}

/** 空白と改行の連続を半角空白 1 つにまとめる。 */
function flattenText(text: string): string {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

function briefChipHtml(text: string, tone: 'before' | 'after' | 'same', max = BRIEF_VALUE_MAX_CHARS, emptyLabel = '（空）'): string {
  const flat = flattenText(text);
  const clipped = clipChars(flat, max);
  const title = clipped !== flat ? ` title="${esc(clipChars(flat, BRIEF_TITLE_MAX_CHARS))}"` : '';
  return `<span class="kus-dl-chip kus-dl-chip--${tone}${flat ? '' : ' kus-dl-chip--empty'}"${title}>${esc(flat ? clipped : emptyLabel)}</span>`;
}

const BRIEF_ARROW_HTML = '<span class="kus-dl-arrow" role="img" aria-label="から">→</span>';

/** 閉じた行に出す、変更の要点。出すものが無いときは空文字。 */
function rowBriefHtml(view: RowValueView): string {
  const inner = rowBriefInnerHtml(view);
  return inner ? `<div class="kus-dl-row__brief" data-kus-dl-brief>${inner}</div>` : '';
}

function rowBriefInnerHtml(view: RowValueView): string {
  const { leftStr, rightStr } = view;
  if (view.kind === 'added') return briefChipHtml(rightStr, 'after');
  if (view.kind === 'removed') return briefChipHtml(leftStr, 'before');
  if (view.kind === 'same') return briefChipHtml(leftStr, 'same');
  // 両側とも同じ表記（型だけの違い、位置だけの違いなど）は、その値を 1 つ示す。
  if (leftStr === rightStr) return briefChipHtml(leftStr, 'same');
  const pair = `${briefChipHtml(leftStr, 'before')}${BRIEF_ARROW_HTML}${briefChipHtml(rightStr, 'after')}`;
  if (!view.multiline) return pair;
  const result = view.lineDiff;
  if (!result) {
    const lines = `${splitDiffLines(leftStr).length}行 → ${splitDiffLines(rightStr).length}行`;
    return `${pair}<span class="kus-dl-brief__note">${esc(lines)}</span>`;
  }
  if (result.newlineOnly) return `<span class="kus-dl-brief__note">${LINE_DIFF_NEWLINE_BRIEF}</span>`;
  const parts: string[] = [];
  if (result.removed) parts.push(`<span class="kus-dl-brief__count kus-dl-brief__count--del" role="img" aria-label="削除 ${result.removed}行">−${result.removed}行</span>`);
  if (result.added) parts.push(`<span class="kus-dl-brief__count kus-dl-brief__count--add" role="img" aria-label="追加 ${result.added}行">+${result.added}行</span>`);
  const { first, count } = lineDiffSummary(result);
  if (first) {
    if (first.type === 'replace') {
      parts.push(`${briefChipHtml(first.left ?? '', 'before', BRIEF_LINE_MAX_CHARS, '（空行）')}${BRIEF_ARROW_HTML}${briefChipHtml(first.right ?? '', 'after', BRIEF_LINE_MAX_CHARS, '（空行）')}`);
    } else if (first.type === 'del') {
      parts.push(briefChipHtml(first.left ?? '', 'before', BRIEF_LINE_MAX_CHARS, '（空行）'));
    } else {
      parts.push(briefChipHtml(first.right ?? '', 'after', BRIEF_LINE_MAX_CHARS, '（空行）'));
    }
    if (count > 1) parts.push(`<span class="kus-dl-brief__note">ほか ${count - 1} 行</span>`);
  }
  return parts.join('');
}

/** 左右にまたがる行単位の差分。違う行とその前後だけを出し、「すべての行を表示」で全行に切り替える。 */
function lineDiffBlockHtml(
  rowKey: string,
  result: LineDiffResult,
  useCharDiff: boolean,
  expandedValueKeys: ReadonlySet<string>
): string {
  if (result.newlineOnly) {
    return `<div class="kus-dl-linediff" role="group" aria-label="行単位の差分" data-kus-dl-linediff><p class="kus-dl-linediff__note">${LINE_DIFF_NEWLINE_DETAIL}</p></div>`;
  }
  const linesKey = `${rowKey}:lines`;
  const folded = foldLineDiffRows(result.rows);
  const hasSkip = folded.some((segment) => segment.kind === 'skip');
  const showAll = hasSkip && expandedValueKeys.has(linesKey);
  const segments: LineDiffSegment[] = showAll ? [{ kind: 'rows', rows: result.rows }] : folded;
  // altNo: 1 列に積む表示（比較先側のセルを隠す）で、変更のない行に添える比較先の行番号。
  const cell = (side: 'before' | 'after', tone: '' | 'del' | 'add', no: number | undefined, mark: string, textHtml: string, altNo?: number) =>
    `<div class="kus-dl-ld-cell${tone ? ` kus-dl-ld-cell--${tone}` : ''}" data-side="${side}">${altNo === undefined ? '' : `<span class="kus-dl-ld-alt">${altNo}</span>`}<span class="kus-dl-ld-no">${no ?? ''}</span><span class="kus-dl-ld-mark">${mark}</span><span class="kus-dl-ld-text">${textHtml}</span></div>`;
  const pad = (side: 'before' | 'after') => `<div class="kus-dl-ld-cell kus-dl-ld-cell--pad" data-side="${side}" aria-hidden="true"></div>`;
  const rowHtml = (item: LineDiffRow): string => {
    if (item.type === 'same') {
      return `<div class="kus-dl-ld-row kus-dl-ld-row--same">${cell('before', '', item.leftNo, '', esc(item.left ?? ''), item.rightNo)}${cell('after', '', item.rightNo, '', esc(item.right ?? ''))}</div>`;
    }
    if (item.type === 'del') {
      return `<div class="kus-dl-ld-row kus-dl-ld-row--del">${cell('before', 'del', item.leftNo, '−', esc(item.left ?? ''))}${pad('after')}</div>`;
    }
    if (item.type === 'add') {
      return `<div class="kus-dl-ld-row kus-dl-ld-row--add">${pad('before')}${cell('after', 'add', item.rightNo, '+', esc(item.right ?? ''))}</div>`;
    }
    let leftHtml = esc(item.left ?? '');
    let rightHtml = esc(item.right ?? '');
    if (useCharDiff && item.similar) {
      const charDiff = buildCharDiffHtml(item.left ?? '', item.right ?? '');
      if (charDiff) { leftHtml = charDiff.left; rightHtml = charDiff.right; }
    }
    return `<div class="kus-dl-ld-row kus-dl-ld-row--replace">${cell('before', 'del', item.leftNo, '−', leftHtml)}${cell('after', 'add', item.rightNo, '+', rightHtml)}</div>`;
  };
  const bodyId = `kus-dl-linediff-body-${rowKey}`;
  const body = segments.map((segment) => segment.kind === 'skip'
    ? `<div class="kus-dl-ld-skip">変更のない ${segment.count} 行を省略</div>`
    : segment.rows.map(rowHtml).join('')).join('');
  const counts = `−${result.removed}行 / +${result.added}行 · 比較元 ${result.leftLines}行 → 比較先 ${result.rightLines}行`;
  const toggle = hasSkip
    ? `<button type="button" class="kus-dl-value__toggle" data-kus-dl-lines-toggle="${esc(rowKey)}" aria-expanded="${showAll ? 'true' : 'false'}" aria-controls="${esc(bodyId)}">${showAll ? '変更のある行の前後だけ表示' : 'すべての行を表示'}</button>`
    : '';
  return `<div class="kus-dl-linediff" role="group" aria-label="行単位の差分" data-kus-dl-linediff>` +
    `<div class="kus-dl-linediff__head"><span>比較元</span><span>比較先</span></div>` +
    `<div id="${esc(bodyId)}" class="kus-dl-linediff__body">${body}</div>` +
    `<div class="kus-dl-value__footer"><span>${esc(counts)}</span>${toggle}</div></div>`;
}

function rowColumnsHtml(
  row: DiffRow,
  useCharDiff: boolean,
  view: RowValueView,
  rowKey: string,
  expandedValueKeys: ReadonlySet<string>
): { left: string; right: string } {
  const { leftStr, rightStr } = view;
  const pre = (value: string, className: string, label: string, side: 'before' | 'after', rawHtml = false, measuredValue = value) => {
    const valueKey = `${rowKey}:${side}`;
    const lineCount = Math.max(1, measuredValue.split(/\r?\n/).length);
    const isLong = lineCount > VALUE_PREVIEW_MAX_LINES || measuredValue.length > VALUE_PREVIEW_MAX_CHARS;
    const expanded = isLong && expandedValueKeys.has(valueKey);
    const id = `kus-dl-value-${rowKey}-${side}`;
    const visibleLabel = side === 'before' ? '比較元' : '比較先';
    const preHtml = `<span class="kus-dl-value__label">${visibleLabel}</span><pre id="${esc(id)}" class="kus-dl-pre ${className}" aria-label="${esc(label)}" data-side-label="${esc(label)}">${rawHtml ? value : esc(value)}</pre>`;
    if (!isLong) return `<div class="kus-dl-value">${preHtml}</div>`;
    const stateClass = expanded ? 'is-expanded' : 'is-collapsed';
    const actionLabel = expanded ? '省略表示に戻す' : '全文を展開';
    return `<div class="kus-dl-value ${stateClass}" data-kus-dl-value-key="${esc(valueKey)}">${preHtml}` +
      `<div class="kus-dl-value__footer"><span>${lineCount}行 · ${measuredValue.length}文字</span>` +
      `<button type="button" class="kus-dl-value__toggle" data-kus-dl-value-toggle="${esc(valueKey)}" aria-expanded="${expanded ? 'true' : 'false'}" aria-controls="${esc(id)}">${actionLabel}</button></div></div>`;
  };
  if (row.type === 'added') {
    return {
      left: '',
      right: `<div class="kus-dl-presence" role="group" aria-label="比較先にのみ存在"><p><strong>比較先にのみ存在</strong><span>比較元にはありません</span></p>${pre(rightStr, 'add', '比較先の値', 'after')}</div>`
    };
  }
  if (row.type === 'removed') {
    return {
      left: `<div class="kus-dl-presence" role="group" aria-label="比較元にのみ存在"><p><strong>比較元にのみ存在</strong><span>比較先にはありません</span></p>${pre(leftStr, 'del', '比較元の値', 'before')}</div>`,
      right: ''
    };
  }
  if (row.type === 'same') {
    return { left: pre(leftStr, 'empty', '比較元の値', 'before'), right: pre('（同一）', 'empty', '比較先の値', 'after') };
  }
  // changed (or moved with both sides)
  if (useCharDiff) {
    const charDiff = buildCharDiffHtml(leftStr, rightStr);
    if (charDiff) {
      return { left: pre(charDiff.left, 'del', '比較元の値', 'before', true, leftStr), right: pre(charDiff.right, 'add', '比較先の値', 'after', true, rightStr) };
    }
  }
  return { left: pre(leftStr, 'del', '比較元の値', 'before'), right: pre(rightStr, 'add', '比較先の値', 'after') };
}

/** 開いた行の値。行単位の差分を出せるときはそのブロック、それ以外は比較元・比較先の値を左右に並べる。 */
function rowValuesHtml(
  row: DiffRow,
  useCharDiff: boolean,
  view: RowValueView,
  rowKey: string,
  expandedValueKeys: ReadonlySet<string>
): string {
  if (view.lineDiff) return lineDiffBlockHtml(rowKey, view.lineDiff, useCharDiff, expandedValueKeys);
  const cols = rowColumnsHtml(row, useCharDiff, view, rowKey, expandedValueKeys);
  const omittedNote = view.multiline && view.lineDiffEnabled
    ? `<p class="kus-dl-linediff__note" role="note">${LINE_DIFF_OMITTED_NOTE}</p>`
    : '';
  return `${omittedNote}${cols.left}${cols.right}`;
}

function displayBundleSide(bundle: any, fallbackRole: string): { name: string; environment: string } {
  const appId = String(bundle?.appId || '').trim();
  const appName = extractAppNameFromBundle(bundle);
  const name = appName && appId ? `${appName}（App ${appId}）` : (appName || (appId ? `App ${appId}` : fallbackRole));
  const guest = String(bundle?.guestId || '').trim();
  const environment = `${bundle?.preview ? 'プレビュー' : '本番'}${guest ? ` / ゲスト ${guest}` : ' / 通常スペース'}`;
  return { name, environment };
}

/** 比較結果の判定（概要の見出しと 1 行の説明）。画面の概要と「結果の要約をコピー」で同じ文にする。 */
function liteDiffVerdict(cache: DiffCache) {
  const counts = summarizeLiteDiffRows(cache.rows || []);
  const contentChanged = contentChangedCount(counts);
  const incomplete = isIncompleteLiteDiff(cache);
  const hasNoticeOnlyChanges = counts.actual === 0 && counts.displayOnly > 0;
  const title = incomplete
    ? '比較結果は不完全です'
    : (hasNoticeOnlyChanges
      ? `状態名の変更候補が ${counts.displayOnly} 件見つかりました`
      : (counts.actual === 0 ? '選択した設定に差分はありません' : `差分が ${counts.actual} 件見つかりました`));
  // 一部未検証（JS/CSS の本文・プラグインの設定値を含めない設定JSONなど）だけのときは、無い取得失敗・件数上限の解消を促さない
  const fixableIncomplete = (cache.fetchIssues || []).length > 0 || hasIncompleteActualDiffTruncation(cache.truncation);
  const text = incomplete
    ? (counts.actual
      ? `取得できた範囲では ${counts.actual} 件の差分があります。警告内容を確認してください。`
      : (fixableIncomplete
        ? '差分なしとは判断できません。取得失敗または件数上限を解消して再比較してください。'
        : '差分なしとは判断できません。下の注意の範囲は確認できていません。'))
    : (hasNoticeOnlyChanges
      ? '参照先の連動変更をまとめた表示用通知です。削除・追加としては数えていません。内容を確認してください。'
      : (counts.actual === 0
        ? `比較元と比較先は一致しています${counts.same ? `（同一 ${counts.same} 件）` : ''}。`
        : `追加 ${counts.added} / 削除 ${counts.removed} / 内容変更 ${contentChanged}${counts.moved ? ` / 移動 ${counts.moved}` : ''}`));
  return { counts, contentChanged, incomplete, hasNoticeOnlyChanges, title, text };
}

/** セクションごとの行（SECTION_DEFS の順。知らないセクションは後ろ）と、その件数の表示。 */
function liteDiffSections(cache: DiffCache): Array<{ key: string; label: string; rows: DiffRow[]; actual: number; countLabel: string }> {
  const bySection = new Map<string, DiffRow[]>();
  for (const row of cache.rows || []) {
    const key = row.sectionKey || '(その他)';
    if (!bySection.has(key)) bySection.set(key, []);
    bySection.get(key)!.push(row);
  }
  const orderedKeys: string[] = [];
  for (const def of SECTION_DEFS) if (bySection.has(def.key)) orderedKeys.push(def.key);
  for (const key of bySection.keys()) if (!orderedKeys.includes(key)) orderedKeys.push(key);
  return orderedKeys.map((key) => {
    const rows = bySection.get(key) || [];
    const sectionCounts = summarizeLiteDiffRows(rows);
    const label = SECTION_DEFS.find((def) => def.key === key)?.label || key;
    const countLabel = sectionCounts.actual
      ? `${sectionCounts.actual}件`
      : (sectionCounts.displayOnly ? `変更候補 ${sectionCounts.displayOnly}件` : `一致 ${sectionCounts.same}件`);
    return { key, label, rows, actual: sectionCounts.actual, countLabel };
  });
}

/** 適用した比較条件（無視ルール・正規化）の文。 */
function liteDiffConditionTexts(cache: DiffCache): { ignore: string; normalization: string } {
  const ignoreRuleSummary = summarizeLiteIgnoreRules(cache.ignoreKeys || '');
  const normalizationLabels = Object.entries(DIFF_NORMALIZATION_PRESETS)
    .filter(([key]) => cache.normalizationPresetState?.[key] === true)
    .map(([, preset]) => preset.label);
  return {
    ignore: ignoreRuleSummary.total
      ? `無視ルール ${ignoreRuleSummary.total}件を適用した後の結果です。ルールに一致した設定差分は一覧に含まれません${ignoreRuleSummary.contextualRules ? `（完全パス/パターン ${ignoreRuleSummary.contextualRules}件）` : ''}。`
      : '無視ルールは適用していません。',
    normalization: normalizationLabels.length
      ? `正規化 ${normalizationLabels.length}件を適用しています（${normalizationLabels.join('、')}）。`
      : '正規化は適用していません。'
  };
}

/** 件数上限・取得失敗・本文未検証の警告文（概要の警告と「結果の要約をコピー」で同じ文にする）。 */
function liteDiffAlertMessages(cache: DiffCache): string[] {
  const fetchIssues = cache.fetchIssues || [];
  const partialIssues = cache.partialIssues || [];
  const truncated = !!cache.truncation?.truncated;
  const actualDiffTruncated = hasIncompleteActualDiffTruncation(cache.truncation);
  const alerts: string[] = [];
  if (actualDiffTruncated) {
    const truncationSections = cache.truncation?.sections || [];
    const sections = truncationSections.map((item: any) => item?.section || item?.sectionKey).filter(Boolean);
    const unscanned = truncationSections.filter((item: any) => item?.scanned === false)
      .map((item: any) => item?.section || item?.sectionKey).filter(Boolean);
    const partial = truncationSections.filter((item: any) => item?.scanStatus === 'partial' || item?.partiallyScanned === true)
      .map((item: any) => item?.section || item?.sectionKey).filter(Boolean);
    const sectionText = sections.length ? ` 対象: ${sections.join('、')}` : '';
    const unscannedText = unscanned.length ? ` 後続の ${unscanned.join('、')} は未走査で、未検出件数も不明です。` : '';
    const partialText = partial.length ? ` ${partial.join('、')} は部分走査で、表示件数より多い差分がある可能性があります。` : '';
    alerts.push(`差分上限 ${Number(cache.truncation?.diffLimit || 0).toLocaleString()} 件に到達したため、結果の一部が表示されていません。${partialText}${unscannedText}${sectionText}`);
  } else if (truncated && Number(cache.truncation?.droppedSame || 0) > 0) {
    alerts.push(`同一証跡は上限 ${Number(cache.truncation?.sameLimit || 0).toLocaleString()} 件まで表示し、${Number(cache.truncation?.droppedSame || 0).toLocaleString()} 件を省略しました。実差分の検出結果は完全です。`);
  }
  if (fetchIssues.length) {
    const sections = [...new Set(fetchIssues.map((item: any) => item?.section || item?.sectionKey).filter(Boolean))];
    const sideLabel: Record<string, string> = { source: '比較元', target: '比較先', both: '両側' };
    const details = fetchIssues.slice(0, 3).map((item: any) => {
      const section = item?.section || item?.sectionKey || '不明なセクション';
      const side = sideLabel[String(item?.side || '')] || '取得元不明';
      const message = withoutApiContextLines(item?.message || item?.sourceError || item?.targetError || '取得できませんでした').replace(/\s+/g, ' ').slice(0, 180);
      return `${section}（${side}）: ${message}`;
    });
    const remainder = fetchIssues.length > details.length ? ` / ほか ${fetchIssues.length - details.length} 件` : '';
    alerts.push(`設定の取得に ${fetchIssues.length} 件失敗しました。${sections.length ? ` 対象: ${sections.join('、')}。` : ''} ${details.join(' / ')}${remainder}`);
  }
  // JS/CSS の本文を比べられなかったもの（fileKey で比較）と、それ以外の一部だけ比べたもの
  // （プラグインの設定値を含めない設定JSONなど）は、理由が違うので文を分ける。
  const sideLabel: Record<string, string> = { source: '比較元', target: '比較先', both: '両側' };
  const bodyIssues = partialIssues.filter(isCustomizeBodyPartialIssue);
  const otherPartialIssues = partialIssues.filter((item: any) => !isCustomizeBodyPartialIssue(item));
  if (bodyIssues.length) {
    const details = bodyIssues.slice(0, 3).map((item: any) => {
      const section = item?.section || item?.sectionKey || '不明なセクション';
      const side = sideLabel[String(item?.side || '')] || '取得元不明';
      const files = (item?.files || []).slice(0, 3).map((file: any) => file?.fileName || file?.fileKey).filter(Boolean);
      return `${section}（${side}）${files.length ? `: ${files.join('、')}` : ''}`;
    });
    const remainder = bodyIssues.length > details.length ? ` / ほか ${bodyIssues.length - details.length} 件` : '';
    alerts.push(`本文サイズまたは形式の制約により、${bodyIssues.length} 件は本文を比較できず fileKey だけで比較しました（本文内容は未検証です）。${details.join(' / ')}${remainder}`);
  }
  if (otherPartialIssues.length) {
    const details = otherPartialIssues.slice(0, 3).map((item: any) => {
      const section = item?.section || item?.sectionKey || '不明なセクション';
      const side = sideLabel[String(item?.side || '')] || '取得元不明';
      const message = withoutApiContextLines(item?.message || '一部データを取得できませんでした').replace(/\s+/g, ' ').slice(0, 180);
      return `${section}（${side}）: ${message}`;
    });
    const remainder = otherPartialIssues.length > details.length ? ` / ほか ${otherPartialIssues.length - details.length} 件` : '';
    alerts.push(`${otherPartialIssues.length} 件は設定の一部だけを比較しました（残りは未検証です）。${details.join(' / ')}${remainder}`);
  }
  return alerts;
}

/**
 * 「結果の要約をコピー」の文。チャットや課題の記録へそのまま貼れる、比較方向・判定・内訳・セクション別の件数・注意・比較条件の数行。
 * 値（設定の中身）は含めない。画面の概要と同じ数え方・同じ文を使う。
 */
export function buildLiteDiffSummaryText(cache: DiffCache): string {
  const verdict = liteDiffVerdict(cache);
  const source = displayBundleSide(cache.sourceBundle, '比較元');
  const target = displayBundleSide(cache.targetBundle, '比較先');
  const sections = liteDiffSections(cache).filter((section) => section.actual > 0);
  const conditions = liteDiffConditionTexts(cache);
  const lines = [
    '差分比較の結果',
    `比較元: ${source.name}（${source.environment}）`,
    `比較先: ${target.name}（${target.environment}）`,
    `結果: ${verdict.title}。${verdict.text}`,
    `取得: ${verdict.incomplete ? '確認が必要（下の注意を確認してください）' : '問題なし'}`
  ];
  if (sections.length) lines.push(`セクション別: ${sections.map((section) => `${section.label} ${section.countLabel}`).join('、')}`);
  liteDiffAlertMessages(cache).forEach((message) => lines.push(`注意: ${message}`));
  lines.push(`比較条件: ${conditions.ignore} ${conditions.normalization}`);
  const resultId = diffResultIdOf(cache);
  lines.push(`${DIFF_RESULT_ID_LABEL}: ${resultId.short}（完全な値: ${resultId.full}）`);
  return `${lines.join('\n')}\n`;
}

/** 概要の「比較結果ID」。短い表示と完全な値を出す（同じ比較から保存した HTML・Excel・Markdown と同じ値）。 */
function renderLiteDiffResultIdHtml(cache: DiffCache): string {
  const resultId = diffResultIdOf(cache);
  return `<div class="kus-dl-result-id" role="note" data-kus-dl-result-id="${esc(resultId.full)}">` +
    `<span class="kus-dl-result-id__label">${esc(DIFF_RESULT_ID_LABEL)}</span>` +
    `<code class="kus-dl-result-id__short">${esc(resultId.short)}</code>` +
    `<span class="kus-dl-result-id__full">完全な値: <code>${esc(resultId.full)}</code></span>` +
    `<span class="kus-dl-result-id__note">${esc(DIFF_RESULT_ID_MATCH_NOTE)}</span></div>`;
}

export function renderLiteDiffOverviewHtml(cache: DiffCache, options: { announce?: boolean } = {}): string {
  const { counts, contentChanged, incomplete, hasNoticeOnlyChanges, title: verdictTitle, text: verdictText } = liteDiffVerdict(cache);
  const source = displayBundleSide(cache.sourceBundle, '比較元');
  const target = displayBundleSide(cache.targetBundle, '比較先');
  const verdictClass = incomplete ? 'kus-dl-verdict--warn' : (counts.actual === 0 && !hasNoticeOnlyChanges ? 'kus-dl-verdict--same' : '');
  const metric = (type: string, label: string, hint: string, value: number) =>
    value > 0 ? `<button type="button" class="kus-dl-metric" data-kus-dl-type-filter="${esc(type)}" aria-label="${esc(label)} ${value}件を表示">` +
      `<span class="kus-dl-metric__num">${value}</span><span class="kus-dl-metric__label">${esc(label)}</span><span class="kus-dl-metric__hint">${esc(hint)}</span></button>`
      : '';
  const sections = liteDiffSections(cache);
  const sectionButtons = sections.map(({ key, label, countLabel }) =>
    `<button type="button" class="kus-dl-section-jump" data-kus-dl-section-filter="${esc(key)}" aria-label="${esc(`${label}で結果を絞り込む（${countLabel}）`)}">${esc(label)} ${esc(countLabel)}</button>`
  ).join('');
  const alerts = liteDiffAlertMessages(cache);

  const matchingNoticesData = cache.matchingNotices;
  let matchingNoticesHtml = '';
  if (matchingNoticesData?.items?.length || matchingNoticesData?.omitted) {
    const noticeItems: any[] = matchingNoticesData.items || [];
    const noticesOmitted = Number(matchingNoticesData.omitted || 0);
    const totalNoticeCount = noticeItems.length + noticesOmitted;
    const displayItems = noticeItems.slice(0, 5);
    const noticeLines = displayItems.map((item: any) => {
      const sectionLabel = esc(item.section || item.sectionKey || '不明なセクション');
      const pathStr = esc(item.path || '');
      const reasonText = item.reason === 'lcs-size-limit'
        ? esc(`要素数が多いため（比較元 ${item.leftLength}件 × 比較先 ${item.rightLength}件）並び替えの検出を省略し、先頭から順に比較しました。並び順が違う場合、実際とは異なる追加・削除・変更として表示されることがあります。`)
        : item.reason === 'key-missing'
          ? 'タイトル等の識別子が空の項目があるため、別の項目の値や内容の近さで対応付けました。対応付けがずれると、1件の変更が追加と削除に分かれて表示されることがあります。'
          : 'タイトル等の識別子が重複しているため、別の項目の値や内容の近さで対応付けました。対応付けがずれると、1件の変更が追加と削除に分かれて表示されることがあります。';
      return `<span>${sectionLabel} の ${pathStr}: ${reasonText}</span>`;
    }).join('');
    const remainCount = noticeItems.length - displayItems.length + noticesOmitted;
    const omittedLine = remainCount > 0 ? `<span>ほか ${remainCount} 件</span>` : '';
    matchingNoticesHtml = `<div class="kus-dl-alert" role="note"><strong>対応付けの注意 ${totalNoticeCount}件</strong>${noticeLines}${omittedLine}</div>`;
  }

  // 旧フォーム設定は、フィールド設定・レイアウト設定と一緒に比較したときは再掲。件数には含めるが、Excel の変更一覧には含めない
  // （再掲の判定は Excel・差分の上限の別枠と同じ。どちらかを比較していなければ再掲ではなく、Excel も変更一覧に載せる）。
  const formReprintCount = (sections.find((section) => section.key === 'formSettings')?.rows || []).filter((row) => !row._displayOnly && row.type !== 'same').length;
  const comparedWithOrigin = reprintSectionKeys(cache.scopes || []).has('formSettings');
  const formReprintNote = formReprintCount > 0 && comparedWithOrigin
    ? `<span>フォーム設定の ${formReprintCount} 件は、フィールド設定・レイアウト設定の変更の再掲です（Excelの変更一覧には含めません）。</span>`
    : '';
  const announceAttrs = options.announce === false ? '' : ' role="status"';
  const alertAttrs = options.announce === false ? '' : ' role="alert"';
  const completeness = incomplete ? 'incomplete' : 'complete';
  const alertsHtml = alerts.map((message) => `<div class="kus-dl-alert"${alertAttrs}>${esc(message)}</div>`).join('');
  const { ignore: ignoreCondition, normalization: normalizationCondition } = liteDiffConditionTexts(cache);
  return `<section id="kus-dl-overview" class="kus-dl-overview" data-kus-dl-overview tabindex="-1" aria-label="比較結果サマリー">` +
    `<div class="kus-dl-overview__direction"><div class="kus-dl-side"><span class="kus-dl-side__role">比較元</span><span class="kus-dl-side__name" title="${esc(source.name)}">${esc(source.name)}</span><span class="kus-dl-side__env">${esc(source.environment)}</span></div>` +
    `<span class="kus-dl-overview__arrow" aria-label="から">→</span>` +
    `<div class="kus-dl-side kus-dl-side--target"><span class="kus-dl-side__role">比較先</span><span class="kus-dl-side__name" title="${esc(target.name)}">${esc(target.name)}</span><span class="kus-dl-side__env">${esc(target.environment)}</span></div></div>` +
    `<div class="kus-dl-verdict ${verdictClass}" data-kus-dl-completeness="${completeness}"${announceAttrs}><span class="kus-dl-verdict__eyebrow">${incomplete ? '確認が必要' : '取得に問題なし'}</span><strong>${esc(verdictTitle)}</strong><span>${esc(verdictText)}</span></div>` +
    alertsHtml +
    `<div class="kus-dl-metrics"><div class="kus-dl-metric"><span class="kus-dl-metric__num">${counts.actual}</span><span class="kus-dl-metric__label">差分</span><span class="kus-dl-metric__hint">同一を除く</span></div>` +
      metric('added', '比較先のみ', '追加として検出', counts.added) + metric('removed', '比較元のみ', '削除として検出', counts.removed) +
      metric('changed', '内容が異なる', '変更として検出', contentChanged) + metric('moved', '並び順', '移動として検出', counts.moved) + '</div>' +
    (sectionButtons ? `<div class="kus-dl-section-nav"><span class="kus-dl-section-nav__label">セクションで絞り込む</span>${sectionButtons}</div>` : '') +
    matchingNoticesHtml +
    `<div class="kus-dl-alert kus-dl-conditions" role="note"><strong>適用した比較条件</strong><span>${esc(ignoreCondition)} ${esc(normalizationCondition)}</span></div>` +
    `<div class="kus-dl-legend"><span>「比較先のみ」は追加、「比較元のみ」は削除として検出しています。</span><span>比較方向は上の矢印で確認できます。</span>${formReprintNote}</div>` +
    renderLiteDiffResultIdHtml(cache) +
    `<div class="kus-dl-overview__actions"><button type="button" class="kus-lp__btn kus-lp__btn--sub" data-kus-dl-copy-summary>結果の要約をコピー</button>` +
    `<span class="kus-dl-overview__actions-note">比較方向・件数・セクション別の件数・注意を数行の文でコピーします（設定の値は含めません）。</span></div></section>`;
}

export interface LiteRowsRenderOptions {
  /** フィールドコード → 表示名。フィールド設定の行の見出しに使う。 */
  fieldLabels?: ReadonlyMap<string, string>;
  collapsedSections?: ReadonlySet<string>;
  currentRowKey?: string;
  expandedValueKeys?: ReadonlySet<string>;
  /** 差分の表示方法。list は値を閉じ、detail は値を開く。省略時は detail。 */
  rowMode?: LiteRowMode;
  /** 複数行の値を行単位で比べる。省略時は true。 */
  lineDiff?: boolean;
  /** 表示方法の既定と逆の状態にした行。 */
  toggledRowKeys?: ReadonlySet<string>;
}

export function renderRowsHtml(
  rows: DiffRow[],
  useCharDiff: boolean,
  summary: string,
  allFilteredRows: DiffRow[] = rows,
  options: LiteRowsRenderOptions = {}
): string {
  if (!rows.length) return `<div class="kus-dl-empty">該当する差分はありません${summary ? ` — ${summary}` : ''}</div>`;
  const bySection = new Map<string, DiffRow[]>();
  const allBySection = new Map<string, DiffRow[]>();
  for (const r of rows) {
    const key = r.sectionKey || '(その他)';
    if (!bySection.has(key)) bySection.set(key, []);
    bySection.get(key)!.push(r);
  }
  for (const r of allFilteredRows) {
    const key = r.sectionKey || '(その他)';
    if (!allBySection.has(key)) allBySection.set(key, []);
    allBySection.get(key)!.push(r);
  }
  // SECTION_DEFS 順を尊重
  const orderedKeys: string[] = [];
  for (const def of SECTION_DEFS) if (bySection.has(def.key)) orderedKeys.push(def.key);
  for (const k of bySection.keys()) if (!orderedKeys.includes(k)) orderedKeys.push(k);
  const expandedValueKeys = options.expandedValueKeys || new Set<string>();
  const detailByDefault = (options.rowMode ?? 'detail') === 'detail';
  const lineDiffEnabled = options.lineDiff !== false;
  const toggledRowKeys = options.toggledRowKeys || new Set<string>();

  const parts: string[] = [];
  parts.push(`<div class="kus-dl-result__summary">${summary}</div>`);
  for (const k of orderedKeys) {
    const list = bySection.get(k)!;
    const allInSection = allBySection.get(k) || list;
    const label = SECTION_DEFS.find((d) => d.key === k)?.label || k;
    const sectionCounts = summarizeLiteDiffRows(allInSection);
    const sectionContentChanged = contentChangedCount(sectionCounts);
    const breakdown = sectionCounts.actual
      ? [
        ['added', '追加', sectionCounts.added],
        ['removed', '削除', sectionCounts.removed],
        ['changed', '内容変更', sectionContentChanged],
        ['moved', '移動', sectionCounts.moved]
      ].filter((entry) => Number(entry[2]) > 0)
        .map(([tone, statLabel, value]) => `<span class="kus-dl-section__stat kus-dl-section__stat--${tone}">${statLabel} ${value}</span>`).join('')
      : `<span class="kus-dl-section__stat">${sectionCounts.same ? `一致 ${sectionCounts.same}` : `変更候補 ${sectionCounts.displayOnly}`}</span>`;
    const countLabel = list.length === allInSection.length ? `${list.length}件` : `${list.length} / ${allInSection.length}件表示`;
    const collapsed = !!options.collapsedSections?.has(k);
    parts.push(`<details class="kus-dl-section" data-kus-dl-section-key="${esc(k)}"${collapsed ? '' : ' open'}><summary><span class="kus-dl-section__heading"><span class="kus-dl-section__label">${esc(label)}</span><span class="kus-dl-section__count">${countLabel}</span></span><span class="kus-dl-section__breakdown" aria-label="差分内訳">${breakdown}</span></summary><div class="kus-dl-section__body">`);
    for (const r of list) {
      const decoded = safeDecodeRow(r);
      const rowKey = buildLiteDiffRowKey(r);
      const view = rowValueView(r, decoded, lineDiffEnabled);
      const identity = rowDisplayIdentity(r, decoded, options.fieldLabels);
      const rowOpen = detailByDefault !== toggledRowKeys.has(rowKey);
      const rowValuesId = `kus-dl-row-values-${rowKey}`;
      const rowDetailId = `kus-dl-row-detail-${rowKey}`;
      const current = rowKey === options.currentRowKey;
      const typeKey = r.moved ? 'moved' : (r.type || 'same');
      const factLabel = FACT_LABEL[typeKey] || TYPE_LABEL[typeKey] || typeKey;
      const typeLabel = TYPE_LABEL[typeKey] || typeKey;
      const typeBadge = `<span class="kus-dl-badge kus-dl-badge--${esc(typeKey)}" aria-label="変更種別: ${esc(typeLabel)}。状態: ${esc(factLabel)}"><span class="kus-dl-badge__type">${esc(typeLabel)}</span><span class="kus-dl-badge__fact">${esc(factLabel)}</span></span>`;
      const flagHtml = [
        r.notationOnly ? '<span class="kus-dl-flag" title="型・表記だけが異なり、値としては同じです（例: &quot;100&quot; と 100）">表記のみ</span>' : '',
        r.emptyOnly ? '<span class="kus-dl-flag" title="空文字・null・空配列など、空値同士の差です">空値ゆれ</span>' : ''
      ].join('');
      const contextHtml = decoded
        ? `<div class="kus-dl-row__context">${decoded.whereChips.map((chip) => `<span class="kus-dl-row__chip">${esc(`${chip.icon || ''}${chip.icon ? ' ' : ''}${chip.label}`)}</span>`).join('')}</div>`
        : '';
      const technicalHtml = r.path
        ? `<details class="kus-dl-row__technical" data-kus-dl-technical><summary>技術情報</summary><code class="kus-dl-row__raw"><span>内部パス</span>${esc(r.path)}</code></details>`
        : '';
      const positionalPath = /\[\d+\]/.test(String(r.path || ''));
      const ignoreAction = r.type !== 'same' && r.path
        ? (positionalPath
          ? '<span class="kus-dl-flag" title="並び替え後に別の対象を指す可能性があるため、自動で無視ルールには追加できません">並び順に依存（自動除外不可）</span>'
          : `<button type="button" class="kus-dl-row__action" data-kus-dl-ignore-path="${esc(r.path)}" title="この項目だけを次回比較から除外" aria-label="${esc(`${identity.title}を次回の比較から除外（無視ルールへ追加）`)}">次回から除外</button>`)
        : '';
      const footerHtml = technicalHtml || ignoreAction ? `<div class="kus-dl-row__footer">${technicalHtml}${ignoreAction}</div>` : '';
      const rowValuesAction = rowOpen ? '閉じる' : '表示';
      const headHtml = `<div class="kus-dl-row__head"><div class="kus-dl-row__identity"><div class="kus-dl-row__headline">${typeBadge}<span class="kus-dl-row__title">${esc(identity.title)}</span>${flagHtml}</div>${identity.subtitle ? `<div class="kus-dl-row__subtitle">${esc(identity.subtitle)}</div>` : ''}</div>` +
        `<button type="button" class="kus-dl-row__toggle" data-kus-dl-row-toggle="${esc(rowKey)}" aria-expanded="${rowOpen ? 'true' : 'false'}" aria-controls="${esc(rowDetailId)}" aria-label="${esc(`${identity.title}の比較元・比較先の値を${rowValuesAction}`)}">値を${rowValuesAction}</button></div>`;
      // 閉じている行は値を描画しない（件数が多くても軽くするため）。
      const bodyHtml = rowOpen
        ? `<div id="${esc(rowDetailId)}" class="kus-dl-row__detail">${contextHtml}<div id="${esc(rowValuesId)}" class="kus-dl-row__cols">${rowValuesHtml(r, useCharDiff, view, rowKey, expandedValueKeys)}</div>${footerHtml}</div>`
        : `${rowBriefHtml(view)}<div id="${esc(rowDetailId)}" class="kus-dl-row__detail" hidden></div>`;
      parts.push(`<article class="kus-dl-row kus-dl-row--${esc(typeKey)}${current ? ' is-current' : ''}${rowOpen ? ' is-open' : ''}" data-kus-dl-row-key="${esc(rowKey)}" tabindex="-1"${current ? ' aria-current="true"' : ''} aria-label="${esc(`${typeLabel}・${factLabel}: ${identity.title}`)}">${headHtml}${bodyHtml}</article>`);
    }
    parts.push('</div></details>');
  }
  return parts.join('');
}

type LiteDiffJsonSide = 'source' | 'target';

/** Only the latest read on each side may change the selected JSON or report an error. */
export function createLiteDiffJsonImporter<TBundle>(onBusyChange: () => void = () => {}) {
  const generations: Record<LiteDiffJsonSide, number> = { source: 0, target: 0 };
  const loading: Record<LiteDiffJsonSide, boolean> = { source: false, target: false };
  return {
    isLoading: (side?: LiteDiffJsonSide) => side ? loading[side] : loading.source || loading.target,
    cancel(side: LiteDiffJsonSide) {
      const wasLoading = loading[side];
      generations[side] += 1;
      loading[side] = false;
      onBusyChange();
      return wasLoading;
    },
    async load(side: LiteDiffJsonSide, read: () => Promise<TBundle>): Promise<TBundle | null> {
      const generation = ++generations[side];
      loading[side] = true;
      onBusyChange();
      try {
        const bundle = await read();
        return generation === generations[side] ? bundle : null;
      } catch (error) {
        if (generation !== generations[side]) return null;
        throw error;
      } finally {
        if (generation === generations[side]) {
          loading[side] = false;
          onBusyChange();
        }
      }
    }
  };
}

export function mountDiffLitePanel(runDiffStandalone: (opts: any) => Promise<any>) {
  ensureResultStyles();
  const panel: LitePanelHandle = createLitePanel({
    id: 'kus-diff-lite',
    title: '差分比較',
    subtitle: '2つのアプリ設定の違いを、1対1・1対多・ペア一括で比較します',
    accent: 'diff',
    badges: [{ label: '読み取り専用', tone: 'read' }],
    hint: 'アプリの設定を比べて、違いを一覧にします。複数の比較先や複数のペアもまとめて比較でき、kintone には何も書き込みません。',
    wide: true
  });
  panel.status.setAttribute('role', 'status');
  panel.status.setAttribute('aria-live', 'polite');
  panel.status.setAttribute('aria-atomic', 'true');
  panel.root.classList.add('kus-dl-workspace');

  // ---- 1. 比較対象 ----
  const srcApp = makeInput({ placeholder: 'アプリID', width: 'id', ariaLabel: '比較元アプリID', idInput: true });
  const srcGuest = makeInput({ placeholder: 'ゲストID', width: 'guest', ariaLabel: '比較元ゲストスペースID', idInput: true });
  const srcPrev = makeCheck({ label: 'プレビューで取得' });
  const tgtApp = makeInput({ placeholder: 'アプリID（カンマ区切り可）', width: 'medium', ariaLabel: '比較先1アプリID', idInput: true });
  const tgtGuest = makeInput({ placeholder: 'ゲストID', width: 'guest', ariaLabel: '比較先1ゲストスペースID', idInput: true });
  const tgtPrev = makeCheck({ label: 'プレビューで取得' });
  srcPrev.checkbox.setAttribute('aria-label', '比較元をプレビュー環境から取得');
  tgtPrev.checkbox.setAttribute('aria-label', '比較先をプレビュー環境から取得');
  type ComparisonMode = 'single' | 'multi' | 'pairs';
  let comparisonMode: ComparisonMode = 'single';
  let completionReady = false;
  let applyComparisonMode: (mode: ComparisonMode) => void = (mode) => { comparisonMode = mode; };

  interface TargetRowEntry { app: HTMLInputElement; guest: HTMLInputElement; row: HTMLElement; name: HTMLElement; appName: string }
  const cardApp = makeCard({ title: '比較するアプリ' });
  cardApp.card.classList.add('kus-dl-target-card');
  const makeTargetName = () => {
    const el = document.createElement('div');
    el.className = 'kus-dl-target-name kus-dl-target-name--empty';
    return el;
  };
  const makeTargetField = (app: HTMLInputElement, name: HTMLElement) => {
    const wrap = document.createElement('div');
    wrap.className = 'kus-dl-target-field';
    wrap.appendChild(app);
    wrap.appendChild(name);
    return wrap;
  };
  const setTargetName = (entry: TargetRowEntry, appName: string) => {
    entry.appName = String(appName || '').trim();
    entry.name.textContent = entry.appName;
    entry.name.title = entry.appName ? `アプリ名: ${entry.appName}` : '';
    entry.name.classList.toggle('kus-dl-target-name--empty', !entry.appName);
  };
  const srcName = makeTargetName();
  let sourceAppName = '';
  const setSourceName = (appName: string) => {
    sourceAppName = String(appName || '').trim();
    srcName.textContent = sourceAppName;
    srcName.title = sourceAppName ? `アプリ名: ${sourceAppName}` : '';
    srcName.classList.toggle('kus-dl-target-name--empty', !sourceAppName);
  };
  const sourceRow = makeRow([makeTargetField(srcApp, srcName), srcGuest, srcPrev.label], { label: 'アプリID・環境' });
  const tgtName = makeTargetName();
  const firstTargetRow = makeRow([makeTargetField(tgtApp, tgtName), tgtGuest, tgtPrev.label], { label: 'アプリID・環境' });
  const modeSwitch = document.createElement('div');
  modeSwitch.className = 'kus-dl-mode';
  modeSwitch.setAttribute('role', 'group');
  modeSwitch.setAttribute('aria-label', '比較方法');
  const singleModeBtn = makeButton('1対1比較', 'sub');
  singleModeBtn.dataset.kusDlMode = 'single';
  const multiModeBtn = makeButton('1対多比較', 'sub');
  multiModeBtn.dataset.kusDlMode = 'multi';
  const pairModeBtn = makeButton('ペア一括比較', 'sub');
  pairModeBtn.dataset.kusDlMode = 'pairs';
  modeSwitch.append(singleModeBtn, multiModeBtn, pairModeBtn);
  cardApp.body.appendChild(modeSwitch);

  const directionGrid = document.createElement('div');
  directionGrid.className = 'kus-dl-direction-grid';
  const sourceCard = document.createElement('section');
  sourceCard.className = 'kus-dl-app-card kus-dl-app-card--source';
  sourceCard.setAttribute('aria-labelledby', 'kus-dl-source-title');
  sourceCard.innerHTML = '<p class="kus-dl-app-card__role">比較元</p><h3 id="kus-dl-source-title">基準にするアプリ</h3><p class="kus-dl-app-card__help">変更前として扱う設定です</p>';
  sourceCard.appendChild(sourceRow);
  const targetCard = document.createElement('section');
  targetCard.className = 'kus-dl-app-card kus-dl-app-card--target';
  targetCard.setAttribute('aria-labelledby', 'kus-dl-target-title');
  targetCard.innerHTML = '<p class="kus-dl-app-card__role">比較先</p><h3 id="kus-dl-target-title">確認するアプリ</h3><p class="kus-dl-app-card__help">変更後として扱う設定です</p>';
  targetCard.appendChild(firstTargetRow);
  const swapBtn = makeButton('比較方向を入れ替え', 'ghost', { icon: '⇄' });
  swapBtn.classList.add('kus-dl-swap');
  swapBtn.dataset.kusDlSwap = '';
  directionGrid.append(sourceCard, swapBtn, targetCard);
  cardApp.body.appendChild(directionGrid);
  // 同じアプリの「本番（変更前）→ プレビュー（変更後）」を 1 回の操作で設定する（未公開の変更の確認用）。
  const comparePreviewBtn = makeButton('本番とプレビューを比較（未公開の変更を確認）', 'ghost');
  comparePreviewBtn.dataset.kusDlComparePreview = '';
  comparePreviewBtn.title = '比較元を本番、比較先を同じアプリのプレビューに設定します（比較元の入力欄が空のときは、開いているアプリを使います）';
  const comparePreviewRow = makeRow(comparePreviewBtn);
  comparePreviewRow.classList.add('kus-dl-compare-preview-row');
  cardApp.body.appendChild(comparePreviewRow);
  const targetList = document.createElement('div');
  targetList.className = 'kus-dl-target-list';
  const targetRows: TargetRowEntry[] = [{ app: tgtApp, guest: tgtGuest, row: firstTargetRow, name: tgtName, appName: '' }];
  // 比較先が多くて一覧内でスクロールするときだけ、「N 件中 M 件を表示」と下端の影で続きがあることを示す。
  const targetListHint = document.createElement('p');
  targetListHint.className = 'kus-dl-target-list-hint';
  targetListHint.hidden = true;
  const updateTargetListHint = () => {
    const overflow = !targetList.hidden && targetList.clientHeight > 0 && targetList.scrollHeight > targetList.clientHeight + 1;
    targetListHint.hidden = !overflow;
    if (!overflow) { targetListHint.textContent = ''; return; }
    const viewBottom = targetList.getBoundingClientRect().top + targetList.clientHeight;
    const visibleInList = Array.from(targetList.children)
      .filter((child) => child.getBoundingClientRect().bottom <= viewBottom + 1).length;
    // 先頭の比較先は一覧の外に固定表示されている。
    const shown = Math.min(targetRows.length, 1 + visibleInList);
    targetListHint.textContent = shown >= targetRows.length
      ? `比較先 ${targetRows.length} 件をすべて表示中。上にスクロールできます`
      : `比較先 ${targetRows.length} 件中 ${shown} 件を表示。スクロールできます`;
  };
  targetList.addEventListener('scroll', updateTargetListHint, { passive: true });
  if (typeof ResizeObserver === 'function') new ResizeObserver(updateTargetListHint).observe(targetList);
  const relabelTargetRows = () => targetRows.forEach((r, idx) => {
    const label = r.row?.querySelector?.('.kus-lp__label') as HTMLElement | null;
    if (label) label.textContent = `比較先 ${idx + 1}`;
    r.app.setAttribute('aria-label', `比較先${idx + 1}アプリID`);
    r.guest.setAttribute('aria-label', `比較先${idx + 1}ゲストスペースID`);
  });
  // container / refresh を指定すると、まとめて追加するとき行ごとの再描画（一覧の位置計算）を省ける。
  const addTargetRow = (appId = '', guestId = '', appName = '', container: ParentNode = targetList, refresh = true) => {
    const rowNumber = targetRows.length + 1;
    const app = makeInput({ placeholder: 'アプリID（カンマ区切り可）', width: 'medium', ariaLabel: `比較先${rowNumber}アプリID`, idInput: true });
    const guest = makeInput({ placeholder: 'ゲストID', width: 'guest', ariaLabel: `比較先${rowNumber}ゲストスペースID`, idInput: true });
    const name = makeTargetName();
    app.value = appId;
    guest.value = guestId;
    const copy = makeButton('行コピー', 'sub');
    const remove = makeButton('削除', 'ghost');
    const row = makeRow([makeTargetField(app, name), guest, copy, remove], { label: `比較先 ${targetRows.length + 1}` });
    const entry: TargetRowEntry = { app, guest, row, name, appName: '' };
    setTargetName(entry, appName);
    copy.addEventListener('click', async () => {
      const text = [`比較先 ${targetRows.indexOf(entry) + 1}`, app.value.trim(), guest.value.trim()].join('\t');
      try { await navigator.clipboard.writeText(text); panel.setStatus('比較先行をコピーしました', 'info'); } catch { panel.setStatus(text, 'info'); }
    });
    remove.addEventListener('click', () => {
      row.remove();
      const idx = targetRows.indexOf(entry);
      if (idx >= 0) targetRows.splice(idx, 1);
      relabelTargetRows();
      updateTargetListHint();
      invalidateResultAfterAppSelectionChange();
    });
    app.addEventListener('input', () => {
      if (entry.appName) setTargetName(entry, '');
      invalidateResultAfterAppSelectionChange();
    });
    guest.addEventListener('input', invalidateResultAfterAppSelectionChange);
    targetRows.push(entry);
    container.appendChild(row);
    attachTargetSplit(entry);
    if (refresh) updateTargetListHint();
    return entry;
  };
  const adoptDiffAppReference = (
    appInput: HTMLInputElement,
    guestInput: HTMLInputElement,
    sideLabel: string,
    clearName?: () => void,
    text = appInput.value
  ): boolean => {
    if (!needsAppReferenceParse(text)) return false;
    const reference = parseAppReference(text);
    if (!reference) return false;
    appInput.value = reference.appId;
    if (reference.guestId) guestInput.value = reference.guestId;
    clearName?.();
    invalidateResultAfterAppSelectionChange();
    panel.setStatus(
      `URLから${sideLabel}のアプリID ${reference.appId}${reference.guestId ? `（ゲストスペース ${reference.guestId}）` : ''}を読み取りました`,
      'info'
    );
    return true;
  };
  // 比較先のアプリID欄に「100, 120, 130」のようにカンマ区切りで入力したら比較先行へ分割する
  const attachTargetSplit = (entry: TargetRowEntry) => {
    const distribute = () => {
      if (adoptDiffAppReference(entry.app, entry.guest, '比較先', () => setTargetName(entry, ''))) return;
      const raw = entry.app.value;
      if (!/[,、，\s]/.test(raw)) return;
      const tokens = raw.split(/[,、，\s]+/).map((t) => t.trim()).filter(Boolean);
      if (tokens.length <= 1) { entry.app.value = tokens[0] || ''; setTargetName(entry, ''); return; }
      entry.app.value = tokens[0];
      setTargetName(entry, '');
      const guestVal = entry.guest.value.trim();
      if (entry === targetRows[0]) cancelJsonImportForAppChange('target');
      for (let k = 1; k < tokens.length; k += 1) addTargetRow(tokens[k], guestVal);
      invalidateResultAfterAppSelectionChange();
      applyComparisonMode('multi');
      panel.setStatus(`比較先を ${tokens.length} 件に分割しました`, 'info');
    };
    entry.app.addEventListener('change', distribute);
    entry.app.addEventListener('paste', (ev: ClipboardEvent) => {
      const text = ev.clipboardData?.getData('text') || '';
      if (adoptDiffAppReference(entry.app, entry.guest, '比較先', () => setTargetName(entry, ''), text)) {
        ev.preventDefault();
        return;
      }
      // 全選択して貼り付けた場合は元の値を置き換える。1件だけの貼り付けは通常動作に任せる。
      const pasted = mergePastedTargetAppIds(entry.app.value, entry.app.selectionStart, entry.app.selectionEnd, text);
      if (!pasted.splits) return;
      ev.preventDefault();
      entry.app.value = pasted.merged;
      distribute();
    });
  };
  srcApp.addEventListener('input', () => {
    if (sourceAppName) setSourceName('');
    cancelJsonImportForAppChange('source');
    invalidateResultAfterAppSelectionChange();
  });
  srcApp.addEventListener('change', () => {
    adoptDiffAppReference(srcApp, srcGuest, '比較元', () => setSourceName(''));
  });
  srcApp.addEventListener('paste', (ev: ClipboardEvent) => {
    const text = ev.clipboardData?.getData('text') || '';
    if (adoptDiffAppReference(srcApp, srcGuest, '比較元', () => setSourceName(''), text)) {
      ev.preventDefault();
    }
  });
  tgtApp.addEventListener('input', () => {
    if (targetRows[0]?.appName) setTargetName(targetRows[0], '');
    cancelJsonImportForAppChange('target');
    invalidateResultAfterAppSelectionChange();
  });
  srcGuest.addEventListener('input', () => { cancelJsonImportForAppChange('source'); invalidateResultAfterAppSelectionChange(); });
  tgtGuest.addEventListener('input', () => { cancelJsonImportForAppChange('target'); invalidateResultAfterAppSelectionChange(); });
  srcPrev.checkbox.addEventListener('change', () => { cancelJsonImportForAppChange('source'); invalidateResultAfterAppSelectionChange(); });
  tgtPrev.checkbox.addEventListener('change', () => { cancelJsonImportForAppChange('target'); invalidateResultAfterAppSelectionChange(); });
  attachTargetSplit(targetRows[0]);
  const addTargetBtn = makeButton('比較先行を追加', 'sub');
  addTargetBtn.addEventListener('click', () => { addTargetRow(); applyComparisonMode('multi'); panel.setStatus('比較先行を追加しました', 'info'); });
  const copyFirstBtn = makeButton('比較先1を複製', 'sub');
  copyFirstBtn.addEventListener('click', () => { addTargetRow(tgtApp.value.trim(), tgtGuest.value.trim(), targetRows[0]?.appName || ''); applyComparisonMode('multi'); });
  const multiAutoHtml = makeCheck({
    label: '1対多比較完了時にHTMLを自動保存',
    checked: true,
    help: 'オフにすると自動では保存しません。結果表の各行から、必要な分だけ HTML・Excel・Markdown を保存できます'
  });
  const multiControls = makeRow([addTargetBtn, copyFirstBtn, multiAutoHtml.label], { label: '比較先を増やす' });
  multiControls.classList.add('kus-dl-multi-controls');
  targetCard.appendChild(multiControls);
  const singleAppSearch = createAppSearchControl(panel, {
    targets: [
      { label: '比較元', apply: (id, name, guestId) => {
        if (diffRunActive) return { message: '比較を実行中です。完了してからアプリを設定してください', tone: 'warn' as const };
        cancelJsonImportForAppChange('source', id, guestId);
        srcApp.value = id;
        setSourceName(name);
        srcGuest.value = guestId;
        const invalidated = invalidateResultAfterAppSelectionChange();
        return { message: invalidated
          ? '前回の結果を無効にしました（比較元を変更したため）。再比較してください'
          : `App ${id} を比較元へ設定しました`, tone: invalidated ? 'warn' as const : 'ok' as const };
      } },
      { label: '比較先', apply: (id, name, guestId) => {
        if (diffRunActive) return { message: '比較を実行中です。完了してからアプリを設定してください', tone: 'warn' as const };
        const empty = comparisonMode === 'single'
          ? targetRows[0]
          : targetRows.find((r) => !r.app.value.trim()) || addTargetRow();
        if (empty === targetRows[0]) cancelJsonImportForAppChange('target', id, guestId);
        empty.app.value = id;
        setTargetName(empty, name);
        empty.guest.value = guestId;
        const invalidated = invalidateResultAfterAppSelectionChange();
        return { message: invalidated
          ? '前回の結果を無効にしました（比較先を変更したため）。再比較してください'
          : `App ${id} を比較先へ設定しました`, tone: invalidated ? 'warn' as const : 'ok' as const };
      },
      applyAll: (apps, guestId) => {
        if (diffRunActive) return { message: '比較を実行中です。完了してからアプリを設定してください', tone: 'warn' as const };
        const plan = planMultiTargetFill({
          candidates: apps,
          guestId,
          existing: targetRows.map((r) => ({ appId: r.app.value.trim(), guestId: r.guest.value.trim() })),
          source: { appId: srcApp.value.trim(), guestId: srcGuest.value.trim(), preview: srcPrev.checkbox.checked },
          targetPreview: tgtPrev.checkbox.checked
        });
        if (!plan.add.length) {
          return { message: describeMultiTargetFill(plan, targetRows.filter((r) => r.app.value.trim()).length, guestId), tone: 'warn' as const };
        }
        const hadResult = !!cache || multiXlsxExports.length > 0 || resultBox.childElementCount > 0;
        // 1対多へ切り替える（結果があれば、この切り替えで無効になる）。行ごとの再描画や無効化はここでまとめて 1 回にする。
        applyComparisonMode('multi');
        const queue = plan.add.slice();
        // 空の行から順に使い、足りない分だけ行を増やす。
        for (const entry of targetRows) {
          if (entry.app.value.trim()) continue;
          const item = queue.shift();
          if (!item) break;
          if (entry === targetRows[0]) cancelJsonImportForAppChange('target', item.appId, guestId);
          entry.app.value = item.appId;
          setTargetName(entry, item.appName);
          entry.guest.value = guestId;
        }
        const fragment = document.createDocumentFragment();
        queue.forEach((item) => addTargetRow(item.appId, guestId, item.appName, fragment, false));
        targetList.appendChild(fragment);
        updateTargetListHint();
        const invalidated = invalidateResultAfterAppSelectionChange() || hadResult;
        const total = targetRows.filter((r) => r.app.value.trim()).length;
        const scale = multiTargetScaleNote(total);
        const message = [
          describeMultiTargetFill(plan, total, guestId),
          invalidated ? '前回の結果は無効にしました。再比較してください' : '',
          scale
        ].filter(Boolean).join('。');
        return {
          message,
          tone: invalidated || plan.skippedSelf || plan.invalid || scale ? 'warn' as const : 'ok' as const,
          pickedLabel: `${plan.add.length} 件を追加済み`
        };
      },
      applyAllLabel: (count) => `候補 ${count} 件をすべて比較先に追加（1対多）`
    }
    ]
  });
  cardApp.body.appendChild(singleAppSearch);
  targetCard.append(targetList, targetListHint);

  interface PairEndpointEntry {
    app: HTMLInputElement;
    guest: HTMLInputElement;
    preview: ReturnType<typeof makeCheck>;
    name: HTMLElement;
    appName: string;
    side: HTMLElement;
    folderFile: HTMLElement;
    folderBundle: DiffBatchFolderImportedBundle | null;
  }
  interface PairRowEntry {
    row: HTMLElement;
    number: HTMLElement;
    source: PairEndpointEntry;
    target: PairEndpointEntry;
    error: HTMLElement;
    match: HTMLElement;
    duplicate: HTMLButtonElement;
    swap: HTMLButtonElement;
    remove: HTMLButtonElement;
  }

  const MAX_PAIR_ROWS = DEFAULT_MAX_DIFF_BATCH_PAIRS;
  const pairEditor = document.createElement('section');
  pairEditor.className = 'kus-dl-pair-editor';
  pairEditor.hidden = true;
  pairEditor.setAttribute('aria-labelledby', 'kus-dl-pair-editor-title');
  const pairIntro = document.createElement('div');
  pairIntro.className = 'kus-dl-pair-editor__intro';
  pairIntro.innerHTML = '<div><strong id="kus-dl-pair-editor-title">複数の1対1ペアを登録</strong><span>各行を1組として、登録順に比較します。同じアプリ・環境は比較元・比較先で1回ずつまで登録できます（共通の比較元と複数の比較先を比べるときは「1対多比較」を使います）。</span></div>';
  const pairCount = document.createElement('span');
  pairCount.className = 'kus-dl-pair-count';
  pairCount.setAttribute('aria-live', 'polite');
  pairIntro.appendChild(pairCount);
  const pairList = document.createElement('div');
  pairList.className = 'kus-dl-pair-list';
  pairList.dataset.kusDlPairList = '';
  const pairRows: PairRowEntry[] = [];

  const makePairEndpoint = (side: 'source' | 'target', rowNumber: number): PairEndpointEntry => {
    const app = makeInput({ placeholder: 'アプリID', width: 'medium', ariaLabel: `ペア${rowNumber}${side === 'source' ? '比較元' : '比較先'}アプリID`, idInput: true });
    const guest = makeInput({ placeholder: 'ゲストID', width: 'guest', ariaLabel: `ペア${rowNumber}${side === 'source' ? '比較元' : '比較先'}ゲストスペースID`, idInput: true });
    app.inputMode = 'numeric';
    guest.inputMode = 'numeric';
    const preview = makeCheck({ label: 'プレビューで取得' });
    preview.checkbox.setAttribute('aria-label', `ペア${rowNumber}${side === 'source' ? '比較元' : '比較先'}をプレビュー環境から取得`);
    preview.label.classList.add('kus-dl-pair-side__preview');
    const name = makeTargetName();
    const folderFile = document.createElement('span');
    folderFile.className = 'kus-dl-pair-side__file';
    folderFile.hidden = true;
    const endpointSide = document.createElement('section');
    endpointSide.className = `kus-dl-pair-side kus-dl-pair-side--${side}`;
    const role = document.createElement('span');
    role.className = 'kus-dl-pair-side__role';
    role.textContent = side === 'source' ? '比較元（変更前）' : '比較先（変更後）';
    const fields = document.createElement('div');
    fields.className = 'kus-dl-pair-side__fields';
    const appField = makeTargetField(app, name);
    const appFieldLabel = document.createElement('span');
    appFieldLabel.className = 'kus-dl-pair-field-label';
    appFieldLabel.textContent = 'アプリID';
    appField.prepend(appFieldLabel);
    const guestField = document.createElement('div');
    guestField.className = 'kus-dl-pair-guest-field';
    const guestFieldLabel = document.createElement('span');
    guestFieldLabel.className = 'kus-dl-pair-field-label';
    guestFieldLabel.textContent = 'ゲストスペースID（任意）';
    guestField.append(guestFieldLabel, guest);
    fields.append(appField, guestField, preview.label);
    endpointSide.append(role, fields, folderFile);
    return { app, guest, preview, name, appName: '', side: endpointSide, folderFile, folderBundle: null };
  };

  const setPairEndpointName = (endpoint: PairEndpointEntry, appName: string) => {
    endpoint.appName = String(appName || '').trim();
    endpoint.name.textContent = endpoint.appName;
    endpoint.name.title = endpoint.appName ? `アプリ名: ${endpoint.appName}` : '';
    endpoint.name.classList.toggle('kus-dl-target-name--empty', !endpoint.appName);
  };

  const setPairEndpointFolderBundle = (
    endpoint: PairEndpointEntry,
    imported: DiffBatchFolderImportedBundle | null,
    options: { clearValues?: boolean } = {}
  ) => {
    endpoint.folderBundle = imported;
    endpoint.side.classList.toggle('is-folder-imported', !!imported);
    endpoint.app.readOnly = !!imported;
    endpoint.guest.readOnly = !!imported;
    endpoint.preview.checkbox.disabled = !!imported;
    endpoint.folderFile.hidden = !imported;
    endpoint.folderFile.textContent = imported ? `設定JSON: ${imported.relativePath}` : '';
    endpoint.folderFile.title = imported?.relativePath || '';
    if (imported) {
      endpoint.app.value = imported.appId;
      endpoint.guest.value = imported.guestId;
      endpoint.preview.checkbox.checked = imported.preview;
      setPairEndpointName(endpoint, imported.appName);
    } else if (options.clearValues) {
      endpoint.app.value = '';
      endpoint.guest.value = '';
      endpoint.preview.checkbox.checked = false;
      setPairEndpointName(endpoint, '');
    }
  };

  const pairRowIsBlank = (entry: PairRowEntry) => !(
    entry.source.app.value.trim() || entry.source.guest.value.trim() || entry.source.preview.checkbox.checked ||
    entry.target.app.value.trim() || entry.target.guest.value.trim() || entry.target.preview.checkbox.checked
  );

  const clearPairRowValidation = (entry: PairRowEntry) => {
    entry.row.classList.remove('is-invalid');
    entry.error.hidden = true;
    entry.error.textContent = '';
    [entry.source.app, entry.source.guest, entry.target.app, entry.target.guest].forEach((input) => {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    });
  };
  const clearPairValidation = () => pairRows.forEach(clearPairRowValidation);

  const relabelPairRows = () => {
    pairRows.forEach((entry, index) => {
      const rowNumber = index + 1;
      entry.row.dataset.kusDlPairRow = String(rowNumber);
      entry.number.textContent = String(rowNumber);
      entry.number.setAttribute('aria-label', `ペア ${rowNumber}`);
      entry.source.app.setAttribute('aria-label', `ペア${rowNumber}比較元アプリID`);
      entry.source.guest.setAttribute('aria-label', `ペア${rowNumber}比較元ゲストスペースID`);
      entry.source.preview.checkbox.setAttribute('aria-label', `ペア${rowNumber}比較元をプレビュー環境から取得`);
      entry.target.app.setAttribute('aria-label', `ペア${rowNumber}比較先アプリID`);
      entry.target.guest.setAttribute('aria-label', `ペア${rowNumber}比較先ゲストスペースID`);
      entry.target.preview.checkbox.setAttribute('aria-label', `ペア${rowNumber}比較先をプレビュー環境から取得`);
      entry.error.id = `kus-dl-pair-error-${rowNumber}`;
      entry.duplicate.setAttribute('aria-label', `ペア${rowNumber}を複製`);
      entry.swap.setAttribute('aria-label', `ペア${rowNumber}の比較方向を入れ替え`);
      entry.remove.setAttribute('aria-label', `ペア${rowNumber}を削除`);
      entry.match.id = `kus-dl-pair-match-${rowNumber}`;
      entry.remove.disabled = pairRows.length === 1;
    });
    pairCount.textContent = `${pairRows.length} / ${MAX_PAIR_ROWS} 行`;
  };

  const readPairInputs = (): DiffBatchPairInput[] => pairRows.map((entry, index) => ({
    rowNumber: index + 1,
    source: {
      appId: entry.source.app.value,
      guestId: entry.source.guest.value,
      preview: entry.source.preview.checkbox.checked,
      appName: entry.source.appName
    },
    target: {
      appId: entry.target.app.value,
      guestId: entry.target.guest.value,
      preview: entry.target.preview.checkbox.checked,
      appName: entry.target.appName
    }
  }));

  const showPairValidationIssues = (issues: DiffBatchPairIssue[]) => {
    clearPairValidation();
    const inputsForIssue = (entry: PairRowEntry, issue: DiffBatchPairIssue): HTMLInputElement[] => {
      if (issue.code === 'invalid-source-guest') return [entry.source.guest];
      if (issue.code === 'invalid-target-guest') return [entry.target.guest];
      if (issue.code === 'invalid-source-app' || issue.code === 'duplicate-source') return [entry.source.app];
      if (issue.code === 'invalid-target-app' || issue.code === 'duplicate-target') return [entry.target.app];
      if (issue.code === 'incomplete') return issue.side === 'target' ? [entry.target.app] : [entry.source.app];
      return [entry.source.app, entry.target.app];
    };
    const byRow = new Map<number, DiffBatchPairIssue[]>();
    issues.forEach((issue) => {
      const list = byRow.get(issue.rowNumber) || [];
      list.push(issue);
      byRow.set(issue.rowNumber, list);
    });
    byRow.forEach((rowIssues, rowNumber) => {
      const entry = pairRows[rowNumber - 1];
      if (!entry) return;
      entry.row.classList.add('is-invalid');
      entry.error.hidden = false;
      entry.error.textContent = rowIssues.map((issue) => issue.message).join(' / ');
      rowIssues.forEach((issue) => {
        inputsForIssue(entry, issue).forEach((input) => {
          input.setAttribute('aria-invalid', 'true');
          input.setAttribute('aria-describedby', entry.error.id);
        });
      });
    });
    const first = issues[0];
    const firstRow = first ? pairRows[first.rowNumber - 1] : null;
    const focusTarget = firstRow && first ? inputsForIssue(firstRow, first)[0] : null;
    focusTarget?.focus();
  };

  const addPairRow = (initial: Partial<{ source: Partial<DiffBatchEndpoint>; target: Partial<DiffBatchEndpoint> }> = {}, focus = false): PairRowEntry | null => {
    if (pairRows.length >= MAX_PAIR_ROWS) {
      panel.setStatus(`一度に登録できるペアは ${MAX_PAIR_ROWS} 件までです`, 'warn');
      return null;
    }
    const rowNumber = pairRows.length + 1;
    const source = makePairEndpoint('source', rowNumber);
    const target = makePairEndpoint('target', rowNumber);
    const row = document.createElement('article');
    row.className = 'kus-dl-pair-row';
    const number = document.createElement('span');
    number.className = 'kus-dl-pair-row__number';
    const arrow = document.createElement('span');
    arrow.className = 'kus-dl-pair-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '→';
    const duplicate = makeButton('複製', 'sub');
    const swap = makeButton('入替', 'ghost');
    const remove = makeButton('削除', 'ghost');
    const actions = document.createElement('div');
    actions.className = 'kus-dl-pair-actions';
    actions.append(duplicate, swap, remove);
    const error = document.createElement('p');
    error.className = 'kus-dl-pair-row__error';
    error.setAttribute('role', 'alert');
    error.hidden = true;
    const match = document.createElement('p');
    match.className = 'kus-dl-pair-row__match';
    match.hidden = true;
    row.append(number, source.side, arrow, target.side, actions, error, match);
    const entry: PairRowEntry = { row, number, source, target, error, match, duplicate, swap, remove };
    const applyEndpointInitial = (endpointEntry: PairEndpointEntry, value: Partial<DiffBatchEndpoint> | undefined) => {
      endpointEntry.app.value = String(value?.appId || '');
      endpointEntry.guest.value = String(value?.guestId || '');
      endpointEntry.preview.checkbox.checked = value?.preview === true;
      setPairEndpointName(endpointEntry, String(value?.appName || ''));
    };
    applyEndpointInitial(source, initial.source);
    applyEndpointInitial(target, initial.target);

    const onEndpointInput = (endpoint: PairEndpointEntry) => {
      if (endpoint.appName) setPairEndpointName(endpoint, '');
      clearPairRowValidation(entry);
      invalidateResultAfterPairConditionChange();
    };
    source.app.addEventListener('input', () => onEndpointInput(source));
    target.app.addEventListener('input', () => onEndpointInput(target));
    source.app.addEventListener('change', () => {
      adoptDiffAppReference(source.app, source.guest, '比較元', () => setPairEndpointName(source, ''));
    });
    source.app.addEventListener('paste', (ev: ClipboardEvent) => {
      const text = ev.clipboardData?.getData('text') || '';
      if (adoptDiffAppReference(source.app, source.guest, '比較元', () => setPairEndpointName(source, ''), text)) {
        ev.preventDefault();
      }
    });
    target.app.addEventListener('change', () => {
      adoptDiffAppReference(target.app, target.guest, '比較先', () => setPairEndpointName(target, ''));
    });
    target.app.addEventListener('paste', (ev: ClipboardEvent) => {
      const text = ev.clipboardData?.getData('text') || '';
      if (adoptDiffAppReference(target.app, target.guest, '比較先', () => setPairEndpointName(target, ''), text)) {
        ev.preventDefault();
      }
    });
    [source.guest, target.guest].forEach((input) => input.addEventListener('input', () => {
      clearPairRowValidation(entry);
      invalidateResultAfterPairConditionChange();
    }));
    [source.preview.checkbox, target.preview.checkbox].forEach((checkbox) => checkbox.addEventListener('change', () => {
      clearPairRowValidation(entry);
      invalidateResultAfterPairConditionChange();
    }));
    duplicate.addEventListener('click', () => {
      if (pairFolderModeActive()) {
        panel.setStatus('フォルダ比較中は対応確認表からペアを作り直してください', 'warn');
        return;
      }
      const copy = addPairRow({
        source: { appId: source.app.value.trim(), guestId: source.guest.value.trim(), preview: source.preview.checkbox.checked, appName: source.appName },
        target: { appId: target.app.value.trim(), guestId: target.guest.value.trim(), preview: target.preview.checkbox.checked, appName: target.appName }
      }, true);
      if (copy) {
        const invalidated = invalidateResultAfterPairConditionChange();
        if (!invalidated) panel.setStatus(`ペア ${pairRows.indexOf(entry) + 1} を末尾へ複製しました。重複箇所を変更してください`, 'info');
      }
    });
    swap.addEventListener('click', () => {
      if (pairFolderModeActive()) {
        panel.setStatus('フォルダ比較中は対応確認表で比較元と比較先を選び直してください', 'warn');
        return;
      }
      const sourceValue = { appId: source.app.value, guestId: source.guest.value, preview: source.preview.checkbox.checked, appName: source.appName };
      applyEndpointInitial(source, { appId: target.app.value, guestId: target.guest.value, preview: target.preview.checkbox.checked, appName: target.appName });
      applyEndpointInitial(target, sourceValue);
      clearPairRowValidation(entry);
      const invalidated = invalidateResultAfterPairConditionChange();
      if (!invalidated) panel.setStatus(`ペア ${pairRows.indexOf(entry) + 1} の比較方向を入れ替えました`, 'info');
      source.app.focus();
    });
    remove.addEventListener('click', () => {
      if (pairFolderModeActive()) {
        panel.setStatus('フォルダ比較中はペア表から削除できません。対応確認表で対象チェックを外して再反映してください', 'warn');
        return;
      }
      const index = pairRows.indexOf(entry);
      if (index < 0 || pairRows.length === 1) return;
      row.remove();
      pairRows.splice(index, 1);
      clearPairValidation();
      relabelPairRows();
      const invalidated = invalidateResultAfterPairConditionChange();
      if (!invalidated) panel.setStatus(`ペア ${index + 1} を削除しました`, 'info');
      pairRows[Math.min(index, pairRows.length - 1)]?.source.app.focus();
    });
    pairRows.push(entry);
    pairList.appendChild(row);
    relabelPairRows();
    if (focus) source.app.focus();
    return entry;
  };

  const seedFirstPairFromSingle = () => {
    const first = pairRows[0];
    if (!first || !pairRowIsBlank(first)) return;
    first.source.app.value = srcApp.value.trim();
    first.source.guest.value = srcGuest.value.trim();
    first.source.preview.checkbox.checked = srcPrev.checkbox.checked;
    setPairEndpointName(first.source, sourceAppName);
    first.target.app.value = tgtApp.value.trim().split(/[,、，\s]+/)[0] || '';
    first.target.guest.value = tgtGuest.value.trim();
    first.target.preview.checkbox.checked = tgtPrev.checkbox.checked;
    setPairEndpointName(first.target, targetRows[0]?.appName || '');
  };

  addPairRow();
  const addPairBtn = makeButton('ペアを追加', 'sub', { icon: '＋' });
  addPairBtn.dataset.kusDlPairAdd = '';
  addPairBtn.addEventListener('click', () => {
    if (pairFolderModeActive()) {
      panel.setStatus('フォルダ比較中は対応確認表からペアを作成してください。手入力へ戻す場合は両側の読込を解除してください', 'warn');
      return;
    }
    const entry = addPairRow({}, true);
    if (!entry) return;
    const invalidated = invalidateResultAfterPairConditionChange();
    if (!invalidated) panel.setStatus(`ペア ${pairRows.length} を追加しました`, 'info');
  });
  const pairToolbar = document.createElement('div');
  pairToolbar.className = 'kus-dl-pair-toolbar';
  const pairClearImportBtn = makeButton('設定JSON読込を解除', 'ghost');
  pairClearImportBtn.dataset.kusDlPairClearImport = '';
  pairClearImportBtn.disabled = true;
  pairClearImportBtn.hidden = true;
  pairToolbar.append(addPairBtn, pairClearImportBtn);

  type PairFolderSide = 'source' | 'target';
  /** 何から読み込んだか（展開したフォルダ、または設定取得の ZIP）。読み方・安全策はどちらも同じ。 */
  type PairFolderSourceKind = 'folder' | 'zip';
  interface PairFolderState {
    folderName: string;
    kind: PairFolderSourceKind;
    /** ZIP のときだけ: ファイル名・大きさ・更新日時（比較元と比較先に同じ ZIP を選んだかを見る） */
    fingerprint?: string;
    result: DiffBatchFolderImportResult;
  }
  interface PairFolderDraftRow {
    source: DiffBatchFolderImportedBundle;
    targetKey: string;
    included: boolean;
    confirmed: boolean;
    matchKind: DiffBatchFolderMatchKind | 'manual' | 'position';
  }

  const pairFolderStates: Record<PairFolderSide, PairFolderState | null> = { source: null, target: null };
  const pairFolderLoadGeneration: Record<PairFolderSide, number> = { source: 0, target: 0 };
  let pairFolderDraftRows: PairFolderDraftRow[] = [];
  let pairFolderDraftDirty = false;
  let pairFolderApplied = false;
  let pairFolderIgnoreUnusedTargets = false;
  const pairFolderActiveLoads: Record<PairFolderSide, number> = { source: 0, target: 0 };
  /** 読み込み中の表示に使う、最後に選んだもの（フォルダか ZIP か） */
  const pairFolderLoadingKind: Record<PairFolderSide, PairFolderSourceKind> = { source: 'folder', target: 'folder' };
  const pairFolderLoadActive = () => pairFolderActiveLoads.source > 0 || pairFolderActiveLoads.target > 0;
  const pairFolderSideLabel = (side: PairFolderSide) => side === 'source' ? '比較元' : '比較先';
  const pairFolderSideLongLabel = (side: PairFolderSide) => side === 'source' ? '比較元（変更前）' : '比較先（変更後）';
  const pairFolderKindLabel = (kind: PairFolderSourceKind) => kind === 'zip' ? 'ZIP' : 'フォルダ';

  const pairFolder = document.createElement('section');
  pairFolder.className = 'kus-dl-pair-folder';
  pairFolder.setAttribute('aria-labelledby', 'kus-dl-pair-folder-title');
  const pairFolderHead = document.createElement('div');
  pairFolderHead.className = 'kus-dl-pair-folder__head';
  pairFolderHead.innerHTML = '<strong id="kus-dl-pair-folder-title">設定フォルダからペアを作成</strong><span>設定取得の「設定をZIPで保存」で保存したZIP（展開したフォルダでも可）を、変更前・変更後の両側で選びます。対応を確認して反映すると現在のペア表を置き換え、比較には設定JSONだけを使います（kintone からは取得しません）。</span>';
  const pairFolderGrid = document.createElement('div');
  pairFolderGrid.className = 'kus-dl-pair-folder__grid';

  const makePairFolderSide = (side: PairFolderSide) => {
    const box = document.createElement('section');
    box.className = `kus-dl-pair-folder__side kus-dl-pair-folder__side--${side}`;
    const title = document.createElement('strong');
    title.id = `kus-dl-pair-folder-${side}-title`;
    title.textContent = `${pairFolderSideLongLabel(side)}フォルダ・ZIP`;
    box.setAttribute('aria-labelledby', title.id);
    const actions = document.createElement('div');
    actions.className = 'kus-dl-pair-folder__actions';
    const select = makeButton('フォルダを選択', 'sub', { icon: '↑' });
    select.dataset.kusDlPairFolderSelect = side;
    select.setAttribute('aria-label', `${pairFolderSideLongLabel(side)}フォルダを選択`);
    const zipSelect = makeButton('ZIPを選択', 'sub', { icon: '↑' });
    zipSelect.dataset.kusDlPairZipSelect = side;
    zipSelect.setAttribute('aria-label', `${pairFolderSideLongLabel(side)}ZIPを選択`);
    const clear = makeButton('解除', 'ghost');
    clear.dataset.kusDlPairFolderClear = side;
    clear.setAttribute('aria-label', `${pairFolderSideLongLabel(side)}フォルダの読込を解除`);
    clear.disabled = true;
    const summary = document.createElement('p');
    summary.className = 'kus-dl-pair-folder__summary';
    summary.dataset.kusDlPairFolderSummary = side;
    summary.setAttribute('aria-live', 'polite');
    summary.textContent = '未選択';
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = '.json,application/json';
    input.hidden = true;
    input.setAttribute('webkitdirectory', '');
    input.setAttribute('directory', '');
    input.setAttribute('aria-label', `${side === 'source' ? '比較元' : '比較先'}設定フォルダ`);
    input.dataset.kusDlPairFolderInput = side;
    // 設定取得の ZIP をそのまま読む（展開したフォルダを選んだときと同じに読む）
    const zipInput = document.createElement('input');
    zipInput.type = 'file';
    zipInput.accept = '.zip,application/zip,application/x-zip-compressed';
    zipInput.hidden = true;
    zipInput.setAttribute('aria-label', `${pairFolderSideLabel(side)}設定ZIP`);
    zipInput.dataset.kusDlPairZipInput = side;
    actions.append(select, zipSelect, clear);
    box.append(title, actions, summary, input, zipInput);
    return { box, select, zipSelect, clear, summary, input, zipInput };
  };
  const sourceFolderUi = makePairFolderSide('source');
  const targetFolderUi = makePairFolderSide('target');
  pairFolderGrid.append(sourceFolderUi.box, targetFolderUi.box);
  const pairFolderAlert = document.createElement('p');
  pairFolderAlert.className = 'kus-dl-pair-folder__error';
  pairFolderAlert.setAttribute('role', 'alert');
  pairFolderAlert.hidden = true;

  const pairFolderMapping = document.createElement('section');
  pairFolderMapping.className = 'kus-dl-pair-folder__mapping';
  pairFolderMapping.hidden = true;
  pairFolderMapping.setAttribute('aria-label', 'フォルダ内アプリの対応確認');
  const pairFolderMappingScroll = document.createElement('div');
  pairFolderMappingScroll.className = 'kus-dl-pair-folder__mapping-scroll';
  const pairFolderMappingTable = document.createElement('div');
  pairFolderMappingScroll.appendChild(pairFolderMappingTable);
  const pairFolderUnused = document.createElement('p');
  pairFolderUnused.className = 'kus-dl-pair-folder__unused';
  pairFolderUnused.hidden = true;
  const pairFolderFoot = document.createElement('div');
  pairFolderFoot.className = 'kus-dl-pair-folder__foot';
  const pairFolderReview = document.createElement('span');
  pairFolderReview.className = 'kus-dl-pair-folder__review';
  pairFolderReview.setAttribute('aria-live', 'polite');
  const pairFolderOrderBtn = makeButton('未対応をフォルダ順で候補化', 'ghost');
  pairFolderOrderBtn.dataset.kusDlPairFolderOrder = '';
  const pairFolderApplyBtn = makeButton('確認済みペアで現在の表を置き換える', 'primary');
  pairFolderApplyBtn.dataset.kusDlPairFolderApply = '';
  pairFolderApplyBtn.disabled = true;
  pairFolderFoot.append(pairFolderReview, pairFolderOrderBtn, pairFolderApplyBtn);
  pairFolderMapping.append(pairFolderMappingScroll, pairFolderUnused, pairFolderFoot);
  pairFolder.append(pairFolderHead, pairFolderGrid, pairFolderAlert, pairFolderMapping);

  const pairFolderModeActive = () => !!(
    pairFolderStates.source || pairFolderStates.target ||
    pairRows.some((entry) => entry.source.folderBundle || entry.target.folderBundle)
  );

  const folderBundleLabel = (item: DiffBatchFolderImportedBundle) => {
    const name = item.appName || `App ${item.appId}`;
    const env = `${item.guestId ? `ゲスト ${item.guestId}` : '通常スペース'} / ${item.preview ? 'プレビュー' : '本番'}`;
    return `${name}（App ${item.appId} / ${env}）`;
  };

  const folderBundleOptionLabel = (item: DiffBatchFolderImportedBundle) =>
    `${folderBundleLabel(item)} — ${item.relativePath}`;

  const folderMatchLabel = (kind: PairFolderDraftRow['matchKind']) => {
    if (kind === 'app-name') return 'アプリ名一致';
    if (kind === 'app-id') return 'App ID一致・要確認';
    if (kind === 'position') return 'フォルダ順・要確認';
    if (kind === 'manual') return '手動指定';
    return '未対応';
  };

  const pairFolderMatchNeedsConfirmation = (row: PairFolderDraftRow) =>
    row.matchKind === 'app-id' || row.matchKind === 'position';

  const updatePairFolderSummaries = () => {
    const update = (side: PairFolderSide, ui: ReturnType<typeof makePairFolderSide>) => {
      const state = pairFolderStates[side];
      const loading = pairFolderActiveLoads[side] > 0;
      const resetsPairTable = pairFolderApplied || pairRows.some((entry) => entry.source.folderBundle || entry.target.folderBundle);
      ui.box.setAttribute('aria-busy', loading ? 'true' : 'false');
      ui.clear.disabled = !state || loading;
      ui.clear.textContent = resetsPairTable ? '解除して表を初期化' : '解除';
      ui.clear.setAttribute('aria-label', `${pairFolderSideLongLabel(side)}${pairFolderKindLabel(state?.kind || 'folder')}の読込を解除${resetsPairTable ? 'してペア表を初期化' : ''}`);
      ui.summary.textContent = loading
        ? `${state ? `${state.folderName} — ` : ''}新しい${pairFolderKindLabel(pairFolderLoadingKind[side])}を読み込み中…`
        : state
        ? `${state.folderName} — ${state.result.bundles.length}アプリ / JSON ${state.result.jsonFileCount}ファイル${state.result.ignoredFileCount ? ` / JSON以外 ${state.result.ignoredFileCount}件を除外` : ''}`
        : '未選択';
    };
    update('source', sourceFolderUi);
    update('target', targetFolderUi);
  };

  const renderPairFolderMapping = () => {
    const sourceState = pairFolderStates.source;
    const targetState = pairFolderStates.target;
    const ready = !!sourceState && !!targetState;
    pairFolderMapping.hidden = !ready;
    if (!ready) {
      pairFolderMappingTable.innerHTML = '';
      pairFolderReview.textContent = '比較元と比較先の両方で、フォルダかZIPを選択してください';
      pairFolderApplyBtn.disabled = true;
      return;
    }

    const targets = targetState.result.bundles;
    const activeRows = pairFolderDraftRows.filter((row) => row.included);
    const mappedTargetKeys = activeRows.map((row) => row.targetKey).filter(Boolean);
    const usedTargetKeys = new Set(mappedTargetKeys);
    const targetUseCounts = new Map<string, number>();
    mappedTargetKeys.forEach((key) => targetUseCounts.set(key, (targetUseCounts.get(key) || 0) + 1));
    const duplicateTargetKeys = new Set([...targetUseCounts].filter(([, count]) => count > 1).map(([key]) => key));
    const unmapped = activeRows.filter((row) => !row.targetKey).length;
    const needsConfirmation = activeRows.filter((row) => row.targetKey && pairFolderMatchNeedsConfirmation(row) && !row.confirmed).length;
    const selectedTargetKeys = new Set(activeRows.map((row) => row.targetKey).filter(Boolean));
    const unusedTargets = targets.filter((target) => !selectedTargetKeys.has(target.endpointKey));

    const rowsHtml = pairFolderDraftRows.map((row, index) => {
      const sourceLabel = folderBundleLabel(row.source);
      const options = [
        '<option value="">比較先を選択してください</option>',
        ...targets.map((target) => {
          const selected = target.endpointKey === row.targetKey;
          const usedElsewhere = !selected && usedTargetKeys.has(target.endpointKey);
          return `<option value="${esc(target.endpointKey)}"${selected ? ' selected' : ''}${usedElsewhere ? ' disabled' : ''}>${esc(folderBundleOptionLabel(target))}</option>`;
        })
      ].join('');
      const duplicateTarget = row.included && !!row.targetKey && duplicateTargetKeys.has(row.targetKey);
      const requiresConfirmation = row.included && !!row.targetKey && pairFolderMatchNeedsConfirmation(row);
      const selectedTarget = targets.find((target) => target.endpointKey === row.targetKey) || null;
      const confirmationLabel = selectedTarget
        ? `${sourceLabel}から${folderBundleLabel(selectedTarget)}への対応を確認`
        : `${sourceLabel}の対応を確認`;
      const state = !row.included
        ? '対象外'
        : !row.targetKey
          ? '比較先未選択'
          : duplicateTarget
            ? '比較先が重複'
            : requiresConfirmation
              ? `<label><input type="checkbox" data-kus-dl-folder-confirm="${index}" aria-label="${esc(confirmationLabel)}"${row.confirmed ? ' checked' : ''}> 対応を確認</label>`
              : '確認済み';
      const warning = row.included && (!row.targetKey || duplicateTarget || (requiresConfirmation && !row.confirmed));
      return `<tr><td data-label="比較対象"><input type="checkbox" data-kus-dl-folder-include="${index}" aria-label="${esc(`${sourceLabel}を比較対象にする`)}"${row.included ? ' checked' : ''}></td>` +
        `<td data-label="比較元（変更前）"><span class="kus-dl-pair-folder__app">${esc(row.source.appName || `App ${row.source.appId}`)}</span><span class="kus-dl-pair-folder__meta">App ${esc(row.source.appId)} / ${esc(row.source.guestId ? `ゲスト ${row.source.guestId}` : '通常スペース')} / ${row.source.preview ? 'プレビュー' : '本番'}<br>${esc(row.source.relativePath)}</span></td>` +
        `<td data-label="対応根拠"><span class="kus-dl-pair-folder__badge kus-dl-pair-folder__badge--${esc(row.matchKind)}">${esc(folderMatchLabel(row.matchKind))}</span></td>` +
        `<td data-label="比較先（変更後）"><select data-kus-dl-folder-target="${index}" aria-label="${esc(`${sourceLabel}の比較先`)}"${row.included ? '' : ' disabled'}>${options}</select></td>` +
        `<td data-label="確認状態" class="${warning ? 'kus-dl-multi__warn' : ''}">${state}</td></tr>`;
    }).join('');
    pairFolderMappingTable.innerHTML = `<table><thead><tr><th>対象</th><th>比較元（変更前）</th><th>対応根拠</th><th>比較先（変更後）</th><th>状態</th></tr></thead><tbody>${rowsHtml}</tbody></table>`;

    pairFolderUnused.hidden = !unusedTargets.length;
    pairFolderUnused.innerHTML = unusedTargets.length
      ? `<label><input type="checkbox" data-kus-dl-folder-ignore-unused${pairFolderIgnoreUnusedTargets ? ' checked' : ''}> 未使用の比較先 ${unusedTargets.length}件を今回の比較対象外にする</label><br>${esc(unusedTargets.map(folderBundleLabel).join(' / '))}`
      : '';
    const unusedNotConfirmed = unusedTargets.length > 0 && !pairFolderIgnoreUnusedTargets;
    const invalid = !activeRows.length || unmapped > 0 || duplicateTargetKeys.size > 0 || needsConfirmation > 0 || activeRows.length > MAX_PAIR_ROWS || unusedNotConfirmed || pairFolderLoadActive();
    pairFolderApplyBtn.disabled = invalid;
    pairFolderOrderBtn.disabled = pairFolderLoadActive() || !unmapped || !unusedTargets.length;
    const problems = [
      unmapped ? `未対応 ${unmapped}件` : '',
      duplicateTargetKeys.size ? `比較先重複 ${duplicateTargetKeys.size}件` : '',
      needsConfirmation ? `要確認 ${needsConfirmation}件` : '',
      unusedNotConfirmed ? `対象外未確認 ${unusedTargets.length}件` : '',
      pairFolderLoadActive() ? 'フォルダ読込中' : ''
    ].filter(Boolean);
    pairFolderReview.textContent = `比較対象 ${activeRows.length}件 / 未対応 ${unmapped}件 / 要確認 ${needsConfirmation}件 / 未使用の比較先 ${unusedTargets.length}件${invalid ? ` — ${problems.join(' / ') || '比較対象を選択してください'}` : ' — 確認済みペアで現在のペア表を置き換えます'}`;
  };

  const resetPairFolderDraft = () => {
    pairFolderIgnoreUnusedTargets = false;
    const sourceBundles = pairFolderStates.source?.result.bundles || [];
    const targetBundles = pairFolderStates.target?.result.bundles || [];
    if (!sourceBundles.length || !targetBundles.length) {
      pairFolderDraftRows = [];
      renderPairFolderMapping();
      return;
    }
    pairFolderDraftRows = autoMatchDiffBatchFolderBundles(sourceBundles, targetBundles)
      .filter((row): row is typeof row & { source: DiffBatchFolderImportedBundle } => !!row.source)
      .map((row) => ({
        source: row.source,
        targetKey: row.target?.endpointKey || '',
        included: true,
        confirmed: row.matchKind === 'app-name',
        matchKind: row.target ? row.matchKind : 'unpaired'
      }));
    pairFolderDraftDirty = true;
    renderPairFolderMapping();
  };

  const clearPairRowsForFolderReset = () => {
    pairRows.forEach((entry) => entry.row.remove());
    pairRows.length = 0;
    addPairRow();
    pairFolderApplied = false;
  };

  const refreshPairFolderControlState = () => {
    const active = pairFolderModeActive();
    const loading = pairFolderLoadActive();
    addPairBtn.disabled = active;
    pairBulkTextarea.disabled = active;
    pairBulkApply.disabled = active;
    runBtn.disabled = loading || diffRunActive || profileIoActive || jsonImporter.isLoading();
    runAllBtn.disabled = loading || diffRunActive || profileIoActive || jsonImporter.isLoading();
    runPairsBtn.disabled = loading || diffRunActive || profileIoActive || jsonImporter.isLoading();
    pairRows.forEach((entry) => {
      entry.duplicate.disabled = active;
      entry.swap.disabled = active;
      entry.remove.disabled = active || pairRows.length === 1;
      entry.duplicate.title = active ? 'フォルダ比較中は対応確認表からペアを作り直してください' : '';
      entry.swap.title = active ? 'フォルダ比較中は比較元・比較先フォルダを入れ替えてください' : '';
      entry.remove.title = active ? 'フォルダ比較中は対応確認表で対象チェックを外して再反映してください' : '';
      [entry.source, entry.target].forEach((endpoint) => {
        endpoint.app.readOnly = active || !!endpoint.folderBundle;
        endpoint.guest.readOnly = active || !!endpoint.folderBundle;
        endpoint.preview.checkbox.disabled = active || !!endpoint.folderBundle;
      });
    });
  };

  const rootFolderName = (files: File[]) => {
    const path = String(files[0]?.webkitRelativePath || files[0]?.name || '').replace(/\\/g, '/');
    return path.includes('/') ? path.split('/')[0] : (path || '選択フォルダ');
  };

  /**
   * 読み込んだファイル（フォルダ・ZIP のどちらでも同じ形）を解析し、その側の選択として採用する。
   * 1 件でも問題があれば、前の選択とペア表を変えずに止める。
   */
  const adoptPairFolderImport = (
    side: PairFolderSide,
    kind: PairFolderSourceKind,
    name: string,
    entries: readonly DiffBatchFolderImportFile[],
    invalidatedBeforeLoad: boolean,
    fingerprint = ''
  ) => {
    const label = `${pairFolderSideLabel(side)}${pairFolderKindLabel(kind)}`;
    const parsed = parseDiffBatchFolderImport(entries, { side });
    if (parsed.issues.length) {
      const shown = parsed.issues.slice(0, 3).map((issue) => issue.message).join(' / ');
      throw new Error(`${label}を取り込めません: ${shown}${parsed.issues.length > 3 ? `（ほか ${parsed.issues.length - 3}件）` : ''}`);
    }
    if (!parsed.bundles.length) throw new Error(`選択した${pairFolderKindLabel(kind)}にアプリ設定JSONがありません`);
    if (parsed.bundles.length > MAX_PAIR_ROWS) throw new Error(`${kind === 'zip' ? '1つのZIP' : '1フォルダ'}から取り込めるアプリは ${MAX_PAIR_ROWS}件までです`);
    pairFolderStates[side] = { folderName: name, kind, ...(fingerprint ? { fingerprint } : {}), result: parsed };
    pairFolderDraftDirty = true;
    updatePairFolderSummaries();
    resetPairFolderDraft();
    refreshPairFolderControlState();
    const invalidated = invalidateResultAfterPairConditionChange() || invalidatedBeforeLoad;
    // 同じ ZIP を両側に選ぶと、すべてのペアが「差分なし」になる。止めはしないが、取り違えを疑えるように知らせる。
    const sameZip = !!fingerprint && pairFolderStates[side === 'source' ? 'target' : 'source']?.fingerprint === fingerprint;
    const next = sameZip
      ? '比較元と比較先が同じZIP（名前・大きさ・更新日時が同じ）です。取り違えていないか確かめてください'
      : pairFolderStates.source && pairFolderStates.target ? '対応付けを確認してペア表へ反映してください' : '反対側のフォルダかZIPも選択してください';
    panel.setStatus(`${label}から ${parsed.bundles.length}アプリを読み込みました。${next}${invalidated ? '。前回の結果は無効です' : ''}`, invalidated || sameZip ? 'warn' : 'ok');
  };

  const loadPairFolder = async (side: PairFolderSide, input: HTMLInputElement, invalidatedBeforeLoad: boolean) => {
    const generation = ++pairFolderLoadGeneration[side];
    const files = Array.from(input.files || []);
    if (!files.length) throw new Error('選択したフォルダにファイルがありません');
    input.value = '';
    const jsonFiles = files.filter((file) => /\.json$/i.test(file.name));
    const totalJsonBytes = jsonFiles.reduce((sum, file) => sum + Number(file.size || 0), 0);
    const limitIssue = diffBatchFolderLimitIssue({ files: files.length, jsonFiles: jsonFiles.length, jsonBytes: totalJsonBytes }, '選択したフォルダ');
    if (limitIssue) throw new Error(limitIssue);
    const entries: DiffBatchFolderImportFile[] = [];
    const sideLabel = pairFolderSideLabel(side);
    let jsonRead = 0;
    try {
      // 1ファイルずつ読み、ファイルの合間で「中止」を確認する（途中まで読んだ内容は破棄する）。
      for (const file of files) {
        if (isCancelRequested()) {
          const error: any = new Error(`中止しました。${sideLabel}フォルダの読み込みを JSON ${jsonRead}/${jsonFiles.length}件目で止めました。${pairFolderStates[side] ? 'フォルダの選択は前の状態のままです' : 'フォルダは未選択のままです'}`);
          error.cancelReport = true;
          throw error;
        }
        const isJson = /\.json$/i.test(file.name);
        entries.push({
          name: file.name,
          relativePath: file.webkitRelativePath || file.name,
          text: isJson ? await file.text() : ''
        });
        if (isJson) jsonRead += 1;
        if (generation !== pairFolderLoadGeneration[side]) return;
      }
    } catch (error) {
      if (generation !== pairFolderLoadGeneration[side]) return;
      throw error;
    }
    if (generation !== pairFolderLoadGeneration[side]) return;
    adoptPairFolderImport(side, 'folder', rootFolderName(files), entries, invalidatedBeforeLoad);
  };

  /** 設定取得の ZIP を、展開したフォルダを選んだときと同じファイルの並びにして読む（diff/batch-zip-import.ts）。 */
  const loadPairZip = async (side: PairFolderSide, input: HTMLInputElement, invalidatedBeforeLoad: boolean) => {
    const generation = ++pairFolderLoadGeneration[side];
    const file = input.files?.[0];
    if (!file) throw new Error('ZIPファイルが選択されていません');
    input.value = '';
    const sideLabel = pairFolderSideLabel(side);
    // 読み込みの合間で「中止」を確かめる（途中まで読んだ内容は使わない）
    const stopIfCancelled = () => {
      if (!isCancelRequested()) return;
      const error: any = new Error(`中止しました。${sideLabel}ZIPの読み込みを止めました。${pairFolderStates[side] ? '選択は前の状態のままです' : 'ZIPは未選択のままです'}`);
      error.cancelReport = true;
      throw error;
    };
    try {
      // ZIP 全体をメモリへ読むので、読む前に大きさを確かめる
      if (Number(file.size || 0) > DIFF_BATCH_ZIP_MAX_BYTES) throw new Error(DIFF_BATCH_ZIP_TOO_LARGE_MESSAGE);
      stopIfCancelled();
      let bytes: Uint8Array;
      try {
        bytes = new Uint8Array(await file.arrayBuffer());
      } catch {
        throw new Error(`${sideLabel}ZIP「${file.name}」を読み取れませんでした。ファイルを選び直してください`);
      }
      if (generation !== pairFolderLoadGeneration[side]) return;
      stopIfCancelled();
      const zip = await readDiffBatchZipFiles(bytes, file.name);
      if (generation !== pairFolderLoadGeneration[side]) return;
      stopIfCancelled();
      adoptPairFolderImport(side, 'zip', file.name, zip.files, invalidatedBeforeLoad, [file.name, file.size, file.lastModified].join('/'));
    } catch (error) {
      if (generation !== pairFolderLoadGeneration[side]) return;
      if ((error as any)?.cancelReport === true) throw error;
      const message = error instanceof Error ? error.message : String(error);
      // ZIP の読み取り自体の失敗（壊れた ZIP など）は、どちらの ZIP かを先頭に付ける
      throw new Error(message.startsWith(`${sideLabel}ZIP`) ? message : `${sideLabel}ZIPを取り込めません: ${message}`);
    }
  };

  /** フォルダ・ZIP の読み込みを始める（読み込み中は比較・保存を止め、前回の結果を無効にする）。 */
  const startPairFolderLoad = (
    side: PairFolderSide,
    kind: PairFolderSourceKind,
    load: (invalidatedBeforeLoad: boolean) => Promise<void>
  ) => {
    pairFolderAlert.hidden = true;
    pairFolderAlert.textContent = '';
    const invalidatedBeforeLoad = invalidateResultAfterPairConditionChange();
    pairFolderDraftDirty = true;
    pairFolderApplied = false;
    pairFolderActiveLoads[side] += 1;
    pairFolderLoadingKind[side] = kind;
    updatePairFolderSummaries();
    renderPairFolderMapping();
    refreshPairFolderControlState();
    void liteRun(panel, `${pairFolderSideLabel(side)}${pairFolderKindLabel(kind)}を読み込み中…`, async () => {
      try {
        await load(invalidatedBeforeLoad);
      } catch (error) {
        // 中止は失敗ではないので、赤い警告枠は出さずステータスだけで伝える。
        if ((error as any)?.cancelReport !== true) {
          pairFolderAlert.textContent = error instanceof Error ? error.message : String(error);
          pairFolderAlert.hidden = false;
        }
        throw error;
      } finally {
        pairFolderActiveLoads[side] = Math.max(0, pairFolderActiveLoads[side] - 1);
        updatePairFolderSummaries();
        renderPairFolderMapping();
        refreshPairFolderControlState();
      }
    });
  };

  ([['source', sourceFolderUi], ['target', targetFolderUi]] as const).forEach(([side, ui]) => {
    ui.select.addEventListener('click', () => {
      if (multiXlsxExportActive) {
        panel.setStatus('Excelの生成が完了してからフォルダを選択してください', 'warn');
        return;
      }
      ui.input.click();
    });
    ui.zipSelect.addEventListener('click', () => {
      if (multiXlsxExportActive) {
        panel.setStatus('Excelの生成が完了してからZIPを選択してください', 'warn');
        return;
      }
      ui.zipInput.click();
    });
    ui.input.addEventListener('change', () => {
      if (!ui.input.files?.length) {
        ui.input.value = '';
        panel.setStatus('選択したフォルダにファイルがありません', 'warn');
        return;
      }
      startPairFolderLoad(side, 'folder', (invalidatedBeforeLoad) => loadPairFolder(side, ui.input, invalidatedBeforeLoad));
    });
    ui.zipInput.addEventListener('change', () => {
      if (!ui.zipInput.files?.length) {
        ui.zipInput.value = '';
        return;
      }
      startPairFolderLoad(side, 'zip', (invalidatedBeforeLoad) => loadPairZip(side, ui.zipInput, invalidatedBeforeLoad));
    });
    ui.clear.addEventListener('click', () => {
      const resetAppliedPairs = pairFolderApplied || pairRows.some((entry) => entry.source.folderBundle || entry.target.folderBundle);
      const clearedKind = pairFolderStates[side]?.kind || 'folder';
      pairFolderLoadGeneration[side] += 1;
      pairFolderStates[side] = null;
      ui.input.value = '';
      ui.zipInput.value = '';
      pairFolderAlert.hidden = true;
      pairFolderAlert.textContent = '';
      if (resetAppliedPairs) clearPairRowsForFolderReset();
      pairFolderDraftRows = [];
      pairFolderDraftDirty = !!(pairFolderStates.source || pairFolderStates.target);
      updatePairFolderSummaries();
      resetPairFolderDraft();
      refreshPairFolderControlState();
      const invalidated = invalidateResultAfterPairConditionChange();
      panel.setStatus(`${pairFolderSideLabel(side)}${pairFolderKindLabel(clearedKind)}の読込を解除しました${resetAppliedPairs ? '。フォルダ由来のペア表を初期化しました' : ''}${invalidated ? '。前回の結果は無効です' : ''}`, invalidated || resetAppliedPairs ? 'warn' : 'info');
    });
  });

  const focusPairFolderMappingControl = (selector: string) => {
    pairFolderMapping.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
  };

  pairFolderMapping.addEventListener('change', (event) => {
    const target = event.target as HTMLInputElement | HTMLSelectElement | null;
    if (!target) return;
    const includeIndex = Number(target.dataset.kusDlFolderInclude);
    if (Number.isInteger(includeIndex) && pairFolderDraftRows[includeIndex] && target instanceof HTMLInputElement) {
      pairFolderDraftRows[includeIndex].included = target.checked;
      pairFolderIgnoreUnusedTargets = false;
      pairFolderDraftDirty = true;
      renderPairFolderMapping();
      focusPairFolderMappingControl(`[data-kus-dl-folder-include="${includeIndex}"]`);
      invalidateResultAfterPairConditionChange();
      return;
    }
    if (target.dataset.kusDlFolderIgnoreUnused != null && target instanceof HTMLInputElement) {
      pairFolderIgnoreUnusedTargets = target.checked;
      pairFolderDraftDirty = true;
      renderPairFolderMapping();
      focusPairFolderMappingControl('[data-kus-dl-folder-ignore-unused]');
      invalidateResultAfterPairConditionChange();
      return;
    }
    const confirmIndex = Number(target.dataset.kusDlFolderConfirm);
    if (Number.isInteger(confirmIndex) && pairFolderDraftRows[confirmIndex] && target instanceof HTMLInputElement) {
      pairFolderDraftRows[confirmIndex].confirmed = target.checked;
      pairFolderDraftDirty = true;
      renderPairFolderMapping();
      focusPairFolderMappingControl(`[data-kus-dl-folder-confirm="${confirmIndex}"]`);
      invalidateResultAfterPairConditionChange();
      return;
    }
    const targetIndex = Number(target.dataset.kusDlFolderTarget);
    if (Number.isInteger(targetIndex) && pairFolderDraftRows[targetIndex] && target instanceof HTMLSelectElement) {
      pairFolderDraftRows[targetIndex].targetKey = target.value;
      pairFolderDraftRows[targetIndex].matchKind = target.value ? 'manual' : 'unpaired';
      pairFolderDraftRows[targetIndex].confirmed = !!target.value;
      pairFolderIgnoreUnusedTargets = false;
      pairFolderDraftDirty = true;
      renderPairFolderMapping();
      focusPairFolderMappingControl(`[data-kus-dl-folder-target="${targetIndex}"]`);
      invalidateResultAfterPairConditionChange();
    }
  });

  pairFolderOrderBtn.addEventListener('click', () => {
    if (pairFolderLoadActive()) {
      panel.setStatus('フォルダの読込が完了してから候補を作成してください', 'warn');
      return;
    }
    const targets = pairFolderStates.target?.result.bundles || [];
    const used = new Set(pairFolderDraftRows.filter((row) => row.included).map((row) => row.targetKey).filter(Boolean));
    const remainingTargets = targets.filter((target) => !used.has(target.endpointKey));
    let targetIndex = 0;
    pairFolderDraftRows.forEach((row) => {
      if (!row.included || row.targetKey || targetIndex >= remainingTargets.length) return;
      row.targetKey = remainingTargets[targetIndex].endpointKey;
      row.matchKind = 'position';
      row.confirmed = false;
      targetIndex += 1;
    });
    pairFolderIgnoreUnusedTargets = false;
    pairFolderDraftDirty = true;
    renderPairFolderMapping();
    invalidateResultAfterPairConditionChange();
    panel.setStatus('未対応の組み合わせをフォルダ内の順番で候補化しました。誤対応を防ぐため、左右のアプリ名を確認してから反映してください', 'warn');
  });

  pairFolderApplyBtn.addEventListener('click', () => {
    if (pairFolderLoadActive()) {
      panel.setStatus('フォルダの読込が完了してからペア表を置き換えてください', 'warn');
      return;
    }
    const targets = pairFolderStates.target?.result.bundles || [];
    const targetByKey = new Map(targets.map((target) => [target.endpointKey, target]));
    const selections = pairFolderDraftRows.filter((row) => row.included).map((row) => ({
      ...row,
      target: targetByKey.get(row.targetKey) || null
    }));
    if (!selections.length || selections.some((row) => !row.target)) {
      panel.setStatus('比較対象のすべての行で比較先を選択してください', 'warn');
      return;
    }
    if (selections.some((row) => pairFolderMatchNeedsConfirmation(row) && !row.confirmed)) {
      panel.setStatus('「要確認」の対応を各行で確認してからペア表を置き換えてください', 'warn');
      return;
    }
    if (new Set(selections.map((row) => row.targetKey)).size !== selections.length) {
      panel.setStatus('同じ比較先を複数の比較元へ対応付けることはできません', 'warn');
      return;
    }
    if (selections.length > MAX_PAIR_ROWS) {
      panel.setStatus(`一度に比較できるペアは ${MAX_PAIR_ROWS}件までです`, 'warn');
      return;
    }

    pairRows.forEach((entry) => entry.row.remove());
    pairRows.length = 0;
    selections.forEach((selection) => {
      const entry = addPairRow();
      if (!entry || !selection.target) return;
      setPairEndpointFolderBundle(entry.source, selection.source);
      setPairEndpointFolderBundle(entry.target, selection.target);
      entry.match.hidden = false;
      entry.match.textContent = `フォルダ取込 / ${folderMatchLabel(selection.matchKind)}。比較元・比較先の設定JSONを固定して比較します。`;
    });
    pairFolderApplied = true;
    pairFolderDraftDirty = false;
    clearPairValidation();
    relabelPairRows();
    updatePairFolderSummaries();
    refreshPairFolderControlState();
    const invalidated = invalidateResultAfterPairConditionChange();
    panel.setStatus(`${selections.length}組をペア表へ反映しました。アプリ名・方向を確認して一括比較してください${invalidated ? '。前回の結果は無効です' : ''}`, invalidated ? 'warn' : 'ok');
  });

  updatePairFolderSummaries();

  const pairBulk = document.createElement('details');
  pairBulk.className = 'kus-lp__details kus-dl-pair-bulk';
  pairBulk.innerHTML = '<summary>表から複数ペアをまとめて入力</summary>';
  const pairBulkBody = document.createElement('div');
  pairBulkBody.className = 'kus-dl-pair-bulk__body';
  const pairBulkTextarea = makeTextarea({ rows: 5, code: true, placeholder: '比較元App ID\t比較先App ID\nまたは\n比較元App ID\t比較元ゲストスペースID\t比較先App ID\t比較先ゲストスペースID' });
  pairBulkTextarea.setAttribute('aria-label', '一括登録する比較ペア');
  const pairBulkApply = makeButton('入力したペアを追加', 'sub');
  pairBulkBody.append(
    makeNote('Excelなどからコピーして貼り付けます。2列（比較元App ID・比較先App ID）または4列（比較元App ID・比較元ゲストスペースID・比較先App ID・比較先ゲストスペースID）に対応します。'),
    pairBulkTextarea,
    pairBulkApply
  );
  pairBulk.appendChild(pairBulkBody);
  pairBulkApply.addEventListener('click', () => {
    if (pairFolderModeActive()) {
      panel.setStatus('フォルダ比較中は表の一括貼り付けを使用できません。両側の読込を解除すると手入力へ戻ります', 'warn');
      return;
    }
    const parsed: Array<{ source: Partial<DiffBatchEndpoint>; target: Partial<DiffBatchEndpoint> }> = [];
    const invalidLines: number[] = [];
    pairBulkTextarea.value.split(/\r?\n/).forEach((rawLine, index) => {
      if (!rawLine.trim()) return;
      // 全角数字・全角カンマ（１０１，２０２）も半角にしてから列に分ける
      const line = normalizeIdInputText(rawLine.replace(/\r$/, ''));
      const columns = (line.includes('\t') ? line.split('\t') : line.split(/[,、，]/)).map((value) => value.trim());
      if (columns.length === 2) parsed.push({ source: { appId: columns[0] }, target: { appId: columns[1] } });
      else if (columns.length === 4) parsed.push({ source: { appId: columns[0], guestId: columns[1] }, target: { appId: columns[2], guestId: columns[3] } });
      else invalidLines.push(index + 1);
    });
    if (invalidLines.length) {
      panel.setStatus(`一括入力の ${invalidLines.join(', ')} 行目は2列または4列ではありません`, 'warn');
      return;
    }
    if (!parsed.length) {
      panel.setStatus('追加する比較ペアを入力してください', 'warn');
      return;
    }
    if (pairRows.filter((entry) => !pairRowIsBlank(entry)).length + parsed.length > MAX_PAIR_ROWS) {
      panel.setStatus(`一度に登録できるペアは ${MAX_PAIR_ROWS} 件までです`, 'warn');
      return;
    }
    let added = 0;
    parsed.forEach((value) => {
      const blank = pairRows.find(pairRowIsBlank);
      if (blank) {
        blank.source.app.value = String(value.source.appId || '');
        blank.source.guest.value = String(value.source.guestId || '');
        blank.target.app.value = String(value.target.appId || '');
        blank.target.guest.value = String(value.target.guestId || '');
        added += 1;
        return;
      }
      if (addPairRow(value)) added += 1;
    });
    pairBulkTextarea.value = '';
    pairBulk.open = false;
    clearPairValidation();
    const invalidated = invalidateResultAfterPairConditionChange();
    if (!invalidated) panel.setStatus(`${added} 件の比較ペアを追加しました`, 'ok');
  });

  const pairAppSearch = createAppSearchControl(panel, {
    title: 'ペアへアプリ名で設定',
    targets: [
      { label: '空いている比較元', apply: (id, name, guestId) => {
        if (diffRunActive) return { message: '比較を実行中です。完了してからアプリを設定してください', tone: 'warn' as const };
        if (pairFolderModeActive()) return { message: 'フォルダ比較中は対応確認表からアプリを選択してください', tone: 'warn' as const };
        const entry = pairRows.find((row) => !row.source.app.value.trim()) || addPairRow();
        if (!entry) return { message: `登録上限 ${MAX_PAIR_ROWS} 件に達しています`, tone: 'warn' as const };
        entry.source.app.value = id;
        if (guestId && !entry.source.guest.value.trim()) entry.source.guest.value = guestId;
        setPairEndpointName(entry.source, name);
        clearPairRowValidation(entry);
        const invalidated = invalidateResultAfterPairConditionChange();
        return { message: invalidated
          ? '前回の一括結果を無効にしました（比較ペアを変更したため）。再比較してください'
          : `App ${id} をペア ${pairRows.indexOf(entry) + 1} の比較元へ設定しました`, tone: invalidated ? 'warn' as const : 'ok' as const };
      } },
      { label: '空いている比較先', apply: (id, name, guestId) => {
        if (diffRunActive) return { message: '比較を実行中です。完了してからアプリを設定してください', tone: 'warn' as const };
        if (pairFolderModeActive()) return { message: 'フォルダ比較中は対応確認表からアプリを選択してください', tone: 'warn' as const };
        const entry = pairRows.find((row) => !row.target.app.value.trim()) || addPairRow();
        if (!entry) return { message: `登録上限 ${MAX_PAIR_ROWS} 件に達しています`, tone: 'warn' as const };
        entry.target.app.value = id;
        if (guestId && !entry.target.guest.value.trim()) entry.target.guest.value = guestId;
        setPairEndpointName(entry.target, name);
        clearPairRowValidation(entry);
        const invalidated = invalidateResultAfterPairConditionChange();
        return { message: invalidated
          ? '前回の一括結果を無効にしました（比較ペアを変更したため）。再比較してください'
          : `App ${id} をペア ${pairRows.indexOf(entry) + 1} の比較先へ設定しました`, tone: invalidated ? 'warn' as const : 'ok' as const };
      } }
    ]
  });
  pairEditor.append(pairIntro, pairFolder, pairList, pairToolbar, pairBulk, pairAppSearch, makeNote('手入力したペアは kintone から設定を取得し、フォルダ・ZIPから作成したペアは設定JSONだけを使います。1対1比較用の設定JSONを読み込んだままのときは、「設定JSON読込を解除」を押してください。'));
  cardApp.body.appendChild(pairEditor);
  panel.body.insertBefore(cardApp.card, panel.status);

  // ---- 詳細設定ポップアップ（比較セクション・設定JSON読込・高度な比較設定）。表面には出さない ----
  const detailsDialog = makeDialog({ title: '詳細設定', id: 'kus-dl-details-dialog' });
  panel.root.appendChild(detailsDialog.dialog);
  // ポップアップが開いている間は背後のステータス（読込エラー・保存結果・結果の無効化など）が隠れるため、
  // ポップアップが開いてから変わったステータスだけを下端にも映す。
  const dialogStatus = document.createElement('div');
  dialogStatus.className = 'kus-dl-dialog-status';
  dialogStatus.setAttribute('role', 'status');
  dialogStatus.setAttribute('aria-live', 'polite');
  dialogStatus.setAttribute('aria-atomic', 'true');
  dialogStatus.hidden = true;
  detailsDialog.dialog.querySelector('.kus-lp__dialog-foot')?.prepend(dialogStatus);
  const clearDialogStatus = () => { dialogStatus.hidden = true; dialogStatus.textContent = ''; delete dialogStatus.dataset.dialogTone; };
  if (typeof MutationObserver === 'function') {
    new MutationObserver(() => {
      if (!detailsDialog.dialog.open) return;
      const text = (panel.status.querySelector('.kus-lp__status-text')?.textContent || '').trim();
      const tone = panel.status.dataset.tone || 'neutral';
      if (!text || tone === 'neutral') { clearDialogStatus(); return; }
      dialogStatus.textContent = text;
      dialogStatus.dataset.dialogTone = tone;
      dialogStatus.hidden = false;
    }).observe(panel.status, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-tone'] });
  }
  detailsDialog.dialog.addEventListener('close', clearDialogStatus);

  // ---- セクション ----
  const cardScope = makeCard({ title: '比較セクション' });
  cardScope.body.appendChild(makeNote(`${SCOPE_OPTS.length} セクションすべてを比較対象にしています。比較しないセクションだけ選択を外してください。`, 'help'));
  const chipBox = document.createElement('div');
  chipBox.className = 'kus-lp__chips';
  const chips = SCOPE_OPTS.map(([key, label, def]) => makeChip({ label, value: key, checked: def }));
  chips.forEach((c) => chipBox.appendChild(c.label));
  cardScope.body.appendChild(chipBox);
  const allBtn = makeButton('全選択', 'sub');
  const noneBtn = makeButton('全解除', 'sub');
  cardScope.actions.appendChild(allBtn);
  cardScope.actions.appendChild(noneBtn);
  allBtn.addEventListener('click', () => {
    chips.forEach((c) => { c.checkbox.checked = true; });
    invalidateResultAfterGeneralConditionChange();
  });
  noneBtn.addEventListener('click', () => {
    chips.forEach((c) => { c.checkbox.checked = false; });
    invalidateResultAfterGeneralConditionChange();
  });
  detailsDialog.body.appendChild(cardScope.card);

  // 環境ごとに変わる内部IDは、詳細設定を開かなくても選べるようにする。
  // 比較結果そのものを変える条件なので既定はオフとし、再比較が必要なことも常時表示する。
  const nAppRefs = makeCheck({
    label: '環境固有ID（アプリ・一覧・グラフ・アクション）を比較から除外',
    checked: false,
    help: '比較対象・参照先のアプリIDと、一覧・グラフ・アクション自身の内部IDだけを除外します'
  });
  nAppRefs.checkbox.dataset.kusDlExcludeAppReferences = '';
  const appReferenceExclusion = document.createElement('section');
  appReferenceExclusion.className = 'kus-dl-common-exclusion';
  appReferenceExclusion.setAttribute('aria-labelledby', 'kus-dl-common-exclusion-heading');
  const appReferenceExclusionHeading = document.createElement('h3');
  appReferenceExclusionHeading.id = 'kus-dl-common-exclusion-heading';
  appReferenceExclusionHeading.className = 'kus-dl-common-exclusion__heading';
  appReferenceExclusionHeading.textContent = 'よく使う除外';
  // 説明は見出しの「?」の吹き出しへ移す（チェックボックスからは aria-describedby で引き続き参照される）。
  const appReferenceExclusionDescription = makeNote('比較対象・参照先のアプリIDと、一覧・グラフ・アクション自身の内部IDだけを除外します。フィールドコード、一覧条件、アクションの対応付け、プラグインIDは比較します。', 'help');
  appReferenceExclusionDescription.id = 'kus-dl-common-exclusion-description';
  const appReferenceExclusionNote = makeNote('初期状態はオフです。切り替えたあとは再比較してください（差分件数・画面の結果・Excelに反映されます）。', 'help');
  appReferenceExclusionNote.id = 'kus-dl-common-exclusion-note';
  nAppRefs.checkbox.setAttribute('aria-describedby', `${appReferenceExclusionDescription.id} ${appReferenceExclusionNote.id}`);
  const cardExclusion = makeCard();
  const exclusionTitle = document.createElement('div');
  exclusionTitle.className = 'kus-lp__card-title';
  exclusionTitle.appendChild(appReferenceExclusionHeading);
  cardExclusion.card.querySelector(':scope > .kus-lp__card-head')?.prepend(exclusionTitle);
  cardExclusion.body.append(nAppRefs.label, appReferenceExclusionDescription, appReferenceExclusionNote);
  appReferenceExclusion.appendChild(cardExclusion.card);

  // ---- 設定JSON読込 ----
  const cardImport = makeCard({ title: '設定JSON読込（任意）', soft: true });
  cardImport.body.appendChild(makeNote('指定した側は kintone から取得せず、JSONの内容で比較します（設定出力の単体JSON・設定一括取得JSON・差分バンドルJSONに対応）。比較先JSONは1対1比較専用です。', 'help'));
  const srcFile = document.createElement('input');
  srcFile.type = 'file';
  srcFile.accept = '.json,application/json';
  srcFile.className = 'kus-lp__file';
  srcFile.setAttribute('aria-label', '比較元設定JSON');
  const tgtFile = document.createElement('input');
  tgtFile.type = 'file';
  tgtFile.accept = '.json,application/json';
  tgtFile.className = 'kus-lp__file';
  tgtFile.setAttribute('aria-label', '比較先設定JSON');
  const clearImportBtn = makeButton('読込解除', 'ghost');
  cardImport.body.appendChild(makeRow(srcFile, { label: '比較元JSON' }));
  cardImport.body.appendChild(makeRow(tgtFile, { label: '比較先JSON' }));
  cardImport.body.appendChild(makeRow(clearImportBtn));
  detailsDialog.body.appendChild(cardImport.card);

  // ---- 詳細オプション ----
  const cardAdv = makeCard({ title: '高度な比較設定' });
  const ignTa = makeTextarea({ rows: 2, code: true, placeholder: 'キー / 完全パス / * ワイルドカード（改行・カンマ区切り）' });
  ignTa.setAttribute('aria-label', '比較から除外する無視キーまたは設定パス');
  cardAdv.body.appendChild(makeRow(ignTa, { label: '無視キー', block: true }));
  cardAdv.body.appendChild(makeNote('キー名、fieldSettings.properties.code.label のような完全パス、* を使ったパターンを指定できます。結果行の「次回から除外」を押すと、その1項目だけを path: 形式で追加します。', 'help'));
  // 比較結果を静かに変える注意なので、「?」には畳まず見える位置に残す。
  cardAdv.body.appendChild(makeNote('⚠ 完全パスとワイルドカードは別のアプリにも同じように適用され、一致した差分は結果から除外されます。比較条件を読み込んだあとと再比較の前に、内容を確認してください。', 'warn'));

  const includeSame = makeCheck({ label: '同一の項目も一覧に含める' });
  const showResultList = makeCheck({ label: '差分の明細を画面に表示（200件ずつ）', checked: true, help: '差分が多くても重くならないよう、200件ずつ表示します' });
  const nAction = makeCheck({
    label: 'アプリアクションの並び順を無視',
    checked: false,
    help: 'アクションの設定内容は比較し、並び順の違いだけを差分から除外します'
  });
  const nView = makeCheck({ label: '一覧・グラフ・アクションの並び順を無視', checked: false });
  const nPerm = makeCheck({ label: '権限・通知・カテゴリの並び順を無視', checked: false });
  const nAll = makeCheck({ label: 'すべての並び順を無視', checked: false });
  const nField = makeCheck({ label: 'フィールド・レイアウトの並び順を無視', checked: false });
  const nProcess = makeCheck({ label: 'プロセスの並び順を無視', checked: false });
  const nAudit = makeCheck({ label: '監査・リビジョン情報を無視', checked: false });
  const nText = makeCheck({ label: 'ラベル・説明文・ヘルプを無視', checked: false });
  const nAppearance = makeCheck({ label: '見た目・幅・座標を無視', checked: false });
  const nFileKeys = makeCheck({ label: '添付・JS/CSSの fileKey を無視', checked: false });
  const nEnabled = makeCheck({ label: '有効・無効の設定を無視', checked: false });
  const normalizationControls: Record<string, HTMLInputElement> = {
    actionOrder: nAction.checkbox,
    viewOrder: nView.checkbox,
    permissionOrder: nPerm.checkbox,
    generalArrayOrder: nAll.checkbox,
    fieldOrder: nField.checkbox,
    processOrder: nProcess.checkbox,
    appReferences: nAppRefs.checkbox,
    auditMeta: nAudit.checkbox,
    labelsAndText: nText.checkbox,
    appearance: nAppearance.checkbox,
    fileKeys: nFileKeys.checkbox,
    enabledFlags: nEnabled.checkbox
  };
  const normGrid = document.createElement('div');
  normGrid.className = 'kus-lp__check-grid';
  [
    includeSame.label,
    showResultList.label,
    nAction.label,
    nView.label,
    nPerm.label,
    nAll.label,
    nField.label,
    nProcess.label,
    nAudit.label,
    nText.label,
    nAppearance.label,
    nFileKeys.label,
    nEnabled.label
  ].forEach((el) => normGrid.appendChild(el));
  cardAdv.body.appendChild(normGrid);

  const profileName = makeInput({ placeholder: '例: 権限を除く標準比較', width: 'medium', noSubmit: true, ariaLabel: '比較条件プロファイル名' });
  const profileSaveBtn = makeButton('比較条件を保存', 'sub', { icon: '↓' });
  const profileLoadBtn = makeButton('比較条件を読込', 'sub', { icon: '↑' });
  profileSaveBtn.dataset.kusDlProfile = 'save';
  profileLoadBtn.dataset.kusDlProfile = 'load';
  const profileFile = document.createElement('input');
  profileFile.type = 'file';
  profileFile.accept = '.json,application/json';
  profileFile.hidden = true;
  profileFile.dataset.kusDlProfileFile = 'load';
  const cardProfile = makeCard({ title: '比較条件の保存・読込' });
  cardProfile.body.appendChild(makeRow(profileName, { label: '比較条件名' }));
  cardProfile.body.appendChild(makeRow([profileSaveBtn, profileLoadBtn]));
  cardProfile.body.appendChild(makeNote('JSONに保存されるのは、比較セクション・無視ルール・各種の「無視」設定・表示設定だけです。アプリIDや設定値、認証情報は含まれません。', 'help'));
  cardProfile.body.appendChild(profileFile);
  detailsDialog.body.append(cardAdv.card, cardProfile.card);

  // ---- 実行 ----
  const runBtn = makeButton('差分比較を実行', 'run', { icon: '→' });
  const runAllBtn = makeButton('複数の比較を実行', 'run', { icon: '→' });
  const runPairsBtn = makeButton('登録したペアを一括比較', 'run', { icon: '→' });
  runPairsBtn.dataset.kusDlRunPairs = '';
  const runRow = makeRow([runBtn, runAllBtn, runPairsBtn]);
  runRow.classList.add('kus-dl-run-row');
  panel.body.insertBefore(runRow, panel.status);
  // 表面に出さない比較条件（セクション・設定JSON・無視ルールなど）は、実行ボタンの直前のボタンからポップアップで開く。
  const detailsBtn = makeButton('詳細設定…', 'ghost');
  detailsBtn.dataset.kusDlDetails = '';
  detailsBtn.setAttribute('aria-haspopup', 'dialog');
  detailsBtn.addEventListener('click', () => { clearDialogStatus(); detailsDialog.open(); });
  const detailsRow = makeRow(detailsBtn);
  detailsRow.classList.add('kus-dl-details-row');
  // 比較セクションは詳細設定の中にあるため、未選択の案内にも場所を添える
  const withDetailsHint = (message: string) => (message.startsWith('比較セクション') ? `${message}（「詳細設定…」で選べます）` : message);
  const completionReviewBtn = makeButton('結果を確認', 'sub', { icon: '↓' });
  const completionXlsxBtn = makeButton('Excelを保存（全件）', 'primary', { icon: '↓' });
  completionReviewBtn.dataset.kusDlCompletion = 'review';
  completionXlsxBtn.dataset.kusDlCompletion = 'xlsx';
  completionReviewBtn.setAttribute('aria-controls', 'kus-dl-overview');
  const completionRow = makeRow([completionReviewBtn, completionXlsxBtn]);
  completionRow.classList.add('kus-dl-completion-row');
  completionRow.hidden = true;
  const setCompletionActionsVisible = (visible: boolean) => {
    completionReady = visible;
    completionRow.hidden = !completionReady || comparisonMode !== 'single';
  };
  // 入力欄で Enter を押すと差分比較を実行（読み取り専用なので安全）
  panel.setPrimaryAction(runBtn);
  applyComparisonMode = (mode) => {
    const changed = comparisonMode !== mode;
    comparisonMode = mode;
    panel.root.dataset.kusDlMode = mode;
    singleModeBtn.setAttribute('aria-pressed', mode === 'single' ? 'true' : 'false');
    multiModeBtn.setAttribute('aria-pressed', mode === 'multi' ? 'true' : 'false');
    pairModeBtn.setAttribute('aria-pressed', mode === 'pairs' ? 'true' : 'false');
    singleModeBtn.classList.toggle('is-active', mode === 'single');
    multiModeBtn.classList.toggle('is-active', mode === 'multi');
    pairModeBtn.classList.toggle('is-active', mode === 'pairs');
    multiControls.hidden = mode !== 'multi';
    targetList.hidden = mode !== 'multi';
    updateTargetListHint();
    directionGrid.hidden = mode === 'pairs';
    comparePreviewRow.hidden = mode !== 'single';
    singleAppSearch.hidden = mode === 'pairs';
    pairEditor.hidden = mode !== 'pairs';
    cardImport.card.hidden = mode === 'pairs';
    runBtn.hidden = mode !== 'single';
    runAllBtn.hidden = mode !== 'multi';
    runPairsBtn.hidden = mode !== 'pairs';
    completionRow.hidden = !completionReady || mode !== 'single';
    swapBtn.disabled = mode !== 'single';
    swapBtn.title = mode !== 'single' ? '1対1比較に切り替えると方向を入れ替えられます' : '';
    if (mode === 'pairs') seedFirstPairFromSingle();
    panel.setPrimaryAction(mode === 'multi' ? runAllBtn : (mode === 'pairs' ? runPairsBtn : runBtn));
    if (changed) invalidateResultAfterComparisonModeChange();
  };
  singleModeBtn.addEventListener('click', () => applyComparisonMode('single'));
  multiModeBtn.addEventListener('click', () => applyComparisonMode('multi'));
  pairModeBtn.addEventListener('click', () => applyComparisonMode('pairs'));
  applyComparisonMode('single');

  // ---- 結果フィルタ ----
  const cardFilter = makeCard({ title: '結果の絞り込み', soft: true });
  cardFilter.card.style.display = 'none';
  const filterSection = makeSelect([['', '全セクション']]);
  filterSection.setAttribute('aria-label', '結果のセクション絞り込み');
  const filterType = makeSelect([
    ['', '全種別'],
    ['added', '追加｜比較先のみ'],
    ['removed', '削除｜比較元のみ'],
    ['changed', '変更｜内容が異なる'],
    ['moved', '移動｜並び順が異なる'],
    ['same', '同一｜内容が一致']
  ]);
  filterType.setAttribute('aria-label', '結果の種別絞り込み');
  const filterSearch = makeInput({ placeholder: '項目名・値で検索', width: 'wide', noSubmit: true, ariaLabel: '差分結果を検索' });
  const filterClear = makeButton('クリア', 'ghost');
  const makeFilterRow = (label: string, controls: HTMLElement[], single = false) => {
    const controlBox = document.createElement('div');
    controlBox.className = 'kus-dl-filter-controls' + (single ? ' kus-dl-filter-controls--single' : '');
    controls.forEach((control) => controlBox.appendChild(control));
    const row = makeRow(controlBox, { label });
    row.classList.add('kus-dl-filter-row');
    return row;
  };
  const makeFilterField = (caption: string, control: HTMLElement) => {
    const field = document.createElement('label');
    field.className = 'kus-dl-filter-field';
    const cap = document.createElement('span');
    cap.className = 'kus-dl-filter-field__cap';
    cap.textContent = caption;
    field.append(cap, control);
    return field;
  };
  cardFilter.body.appendChild(makeFilterRow('フィルタ', [filterSection, filterType, filterClear]));
  cardFilter.body.appendChild(makeFilterRow('検索', [filterSearch], true));
  const charDiffCb = makeCheck({ label: '文字単位ハイライト', checked: true, help: '変更行で「どこが変わったか」を文字単位で強調表示します' });
  const densitySelect = makeSelect([
    ['compact', 'コンパクト'],
    ['standard', '標準'],
    ['comfortable', 'ゆったり']
  ], 'standard');
  densitySelect.setAttribute('aria-label', '差分一覧の表示密度');
  const layoutSelect = makeSelect([
    ['split', '左右に比較'],
    ['stacked', '上下に比較（長文向け）']
  ], 'split');
  layoutSelect.setAttribute('aria-label', '差分一覧の比較レイアウト');
  const rowModeSelect = makeSelect([
    ['list', '一覧（要点だけ）'],
    ['detail', '詳細（値も表示）']
  ], 'list');
  rowModeSelect.setAttribute('aria-label', '差分の表示方法');
  const lineDiffCb = makeCheck({ label: '行単位の差分', checked: true, help: '複数行の値（JS/CSS の本文、長い設定値）を行ごとに比べ、違う行とその前後だけを表示します' });
  const displayRow = makeFilterRow('表示', [makeFilterField('表示方法', rowModeSelect), makeFilterField('表示密度', densitySelect), makeFilterField('並べ方', layoutSelect), charDiffCb.label, lineDiffCb.label]);
  displayRow.classList.add('kus-dl-filter-row--display');
  cardFilter.body.appendChild(displayRow);
  let filterRenderTimer: number | undefined;
  const resetResultPage = () => { resultLimit = RESULT_PAGE_SIZE; };
  const rerenderFromFilter = () => {
    if (!cache) return;
    resetResultPage();
    currentRowKey = '';
    rerender();
  };
  filterClear.addEventListener('click', () => {
    filterSection.value = '';
    filterType.value = '';
    filterSearch.value = '';
    rerenderFromFilter();
  });
  [filterSection, filterType].forEach((el) => el.addEventListener('change', rerenderFromFilter));
  filterSearch.addEventListener('input', () => {
    if (filterRenderTimer !== undefined) window.clearTimeout(filterRenderTimer);
    filterRenderTimer = window.setTimeout(rerenderFromFilter, 160);
  });
  // 複数比較の結果表は cache を使わず描画するため、単一比較の結果がある時だけ再描画する。
  charDiffCb.checkbox.addEventListener('change', () => { if (cache) rerender(); });
  lineDiffCb.checkbox.addEventListener('change', () => { if (cache) rerender(); });
  rowModeSelect.addEventListener('change', () => {
    toggledRowKeys.clear();
    if (cache) rerender();
  });
  densitySelect.addEventListener('change', () => { if (cache) rerender(); });
  layoutSelect.addEventListener('change', () => { if (cache) rerender(); });
  showResultList.checkbox.addEventListener('change', () => { if (cache) rerender(); });
  panel.body.insertBefore(cardFilter.card, panel.status);

  // ---- 結果表示エリア（HTMLテーブル） ----
  const cardResult = makeCard({ title: '結果', soft: true });
  cardResult.card.style.display = 'none';
  const resultBox = document.createElement('div');
  resultBox.className = 'kus-dl-result';
  resultBox.dataset.kusDlResult = '';
  cardResult.body.appendChild(resultBox);
  panel.body.insertBefore(cardResult.card, panel.status);

  // ---- 出力（再出力用。初回は比較実行時に自動保存される） ----
  const cardOut = makeCard({ title: '出力', soft: true });
  cardOut.body.appendChild(makeNote('HTML は人が確認するレビュー用で、1対1・1対多の比較が終わると自動保存されます。Excel は一覧・共有用で、全件または画面で絞り込んだ範囲を保存できます（長い値もセルの上限 32,767 文字まで収録します）。', 'help'));
  cardOut.body.appendChild(makeNote('AI向け Markdown は、比較方向・条件・取得の完全性・変更前後の値と型を含み、差分の事実をAIへ渡す用途で使います。', 'help'));
  cardOut.body.appendChild(makeNote('「レビュー用（変更箇所のみ）」の HTML にも比較元・比較先の値は含まれます。「社内用」の HTML はフィールド詳細や反映 JSON も収録するため、取り扱いに注意してください。', 'help'));
  const htmlContentMode = makeSelect([
    ['diffOnly', 'レビュー用（変更箇所のみ）'],
    ['withCompared', '社内用（比較設定を含む・取扱注意）']
  ], 'diffOnly');
  htmlContentMode.setAttribute('aria-label', 'HTMLに含める内容');
  cardOut.body.appendChild(makeRow(htmlContentMode, { label: 'HTML内容' }));
  const xlsxAudience = makeSelect([
    ['customer', 'レビュー用（標準）'],
    ['internal', '社内・技術明細込み']
  ], 'customer');
  xlsxAudience.setAttribute('aria-label', 'Excelの出力構成');
  cardOut.body.appendChild(makeRow(xlsxAudience, { label: 'Excel構成' }));
  const expRange = makeSelect([
    ['all', '全件'],
    ['filtered', '表示中（フィルタ適用後）']
  ], 'all');
  expRange.setAttribute('aria-label', 'ファイルへ出力する差分の範囲');
  cardOut.body.appendChild(makeRow(expRange, { label: '範囲' }));
  const currentXlsxOptions = (): { audience: 'customer' | 'internal' } => ({
    audience: xlsxAudience.value === 'internal' ? 'internal' : 'customer'
  });

  const grid = document.createElement('div');
  grid.className = 'kus-lp__btn-grid';
  const bXlsx = makeButton('Excel を保存 (.xlsx)', 'primary', { icon: '↓' });
  // 「HTML内容」で選んだ内容（レビュー用・社内用）で出力するため、ボタン名には内容を書かない
  const bHtml = makeButton('HTML を再出力', 'sub', { icon: '↓' });
  const bMd = makeButton('AI向け Markdown を保存 (.md)', 'sub', { icon: '↓' });
  bXlsx.dataset.kusDlExport = 'xlsx';
  bHtml.dataset.kusDlExport = 'html';
  bMd.dataset.kusDlExport = 'md';
  grid.appendChild(bXlsx);
  grid.appendChild(bHtml);
  grid.appendChild(bMd);
  cardOut.body.appendChild(grid);
  let forceFullXlsxExport = false;
  let forceFullMarkdownExport = false;
  completionReviewBtn.addEventListener('click', () => {
    const overview = resultBox.querySelector<HTMLElement>('[data-kus-dl-overview]');
    if (!overview) return;
    overview.focus({ preventScroll: true });
    overview.scrollIntoView({ block: 'start', behavior: 'auto' });
  });
  const completionMdBtn = makeButton('AI向け Markdownを保存（全件）', 'sub', { icon: '↓' });
  completionMdBtn.dataset.kusDlCompletion = 'md';
  completionMdBtn.setAttribute('aria-label', '比較結果全件のAI向けMarkdownを保存');
  completionRow.appendChild(completionMdBtn);
  completionMdBtn.addEventListener('click', () => {
    if (bMd.disabled) return;
    forceFullMarkdownExport = true;
    bMd.click();
  });
  completionXlsxBtn.addEventListener('click', () => {
    if (bXlsx.disabled) return;
    forceFullXlsxExport = true;
    bXlsx.click();
  });
  // 出力カードは結果カードの前に挿入し、差分件数が多くても結果リストの下までスクロールせず
  // 出力ボタンへすぐ届くようにする
  panel.body.insertBefore(cardOut.card, cardResult.card);

  // ---- 白紙から組み直したワークフロー ----
  const workflow = document.createElement('div');
  workflow.className = 'kus-dl-workflow';
  workflow.setAttribute('role', 'region');
  workflow.setAttribute('aria-label', '差分比較の手順');
  const makeWorkflowStep = (key: 'target' | 'review' | 'export', number: string, title: string, description: string) => {
    const section = document.createElement('section');
    section.className = 'kus-dl-step';
    section.dataset.kusDlStep = key;
    const headingId = `kus-dl-step-${key}`;
    section.setAttribute('aria-labelledby', headingId);
    section.innerHTML = `<header class="kus-dl-step__header"><span class="kus-dl-step__number" aria-hidden="true">${number}</span><div><h2 id="${headingId}">${title}</h2><p>${description}</p></div></header>`;
    return section;
  };
  const targetStep = makeWorkflowStep('target', '1', '比較するアプリを選ぶ', '比較元（変更前）と比較先（変更後）を指定して、比較を実行します。');
  const reviewStep = makeWorkflowStep('review', '2', '差分を確認する', '取得に失敗した設定がないか確かめてから、差分を順に見ていきます。');
  const exportStep = makeWorkflowStep('export', '3', '結果を保存する', '確認用の HTML・Excel と、AI向け Markdown を保存できます。');

  const filterDetails = document.createElement('details');
  filterDetails.className = 'kus-dl-disclosure kus-dl-filter-disclosure';
  filterDetails.open = true;
  filterDetails.style.display = 'none';
  filterDetails.innerHTML = '<summary><span>絞り込みと表示</span><small>セクション、種別、検索、表示方法</small></summary>';
  const filterBody = document.createElement('div');
  filterBody.className = 'kus-dl-disclosure__body';
  filterBody.appendChild(cardFilter.card);
  filterDetails.appendChild(filterBody);

  const outputDetails = document.createElement('details');
  outputDetails.className = 'kus-dl-disclosure kus-dl-output-disclosure';
  outputDetails.innerHTML = '<summary><span>出力設定と保存ボタン</span><small>比較後に利用できます</small></summary>';
  const outputBody = document.createElement('div');
  outputBody.className = 'kus-dl-disclosure__body';
  outputBody.appendChild(cardOut.card);
  outputDetails.appendChild(outputBody);

  const reviewEmpty = document.createElement('p');
  reviewEmpty.className = 'kus-dl-step__empty';
  reviewEmpty.dataset.kusDlResultEmpty = '';
  reviewEmpty.textContent = '比較を実行すると、ここに取得結果の確認と差分の一覧が表示されます。';

  targetStep.append(cardApp.card, appReferenceExclusion, detailsRow, runRow, completionRow, panel.status);
  reviewStep.append(reviewEmpty, filterDetails, cardResult.card);
  exportStep.appendChild(outputDetails);
  workflow.append(targetStep, reviewStep, exportStep);
  [targetStep, reviewStep, exportStep].forEach(step => { step.style.scrollMarginTop = '80px'; });
  installWorkflowNavigation(panel, [
    { label: 'アプリを選ぶ', element: targetStep },
    { label: '差分を確認', element: reviewStep },
    { label: '結果を保存', element: exportStep, open: () => { outputDetails.open = true; } }
  ]);
  workflow.querySelectorAll<HTMLButtonElement>(':scope > .kus-wf-jump > button').forEach((button) => {
    const text = String(button.textContent || '').trim();
    const match = /^(\d+)\s+(.+)$/.exec(text);
    if (!match) return;
    const number = document.createElement('span');
    number.className = 'kus-dl-jump__num';
    number.setAttribute('aria-hidden', 'true');
    number.textContent = match[1];
    const label = document.createElement('span');
    label.textContent = match[2];
    button.setAttribute('aria-label', text);
    button.replaceChildren(number, label);
  });
  panel.body.insertBefore(workflow, panel.result);
  // 補足説明（help の注記）を各カードの「?」ボタンの吹き出しへ移す。詳細設定のポップアップ内も同様。
  attachCardHelp(panel.body);
  attachCardHelp(detailsDialog.body);

  const setExportControlsEnabled = (enabled: boolean) => {
    expRange.disabled = !enabled;
    bXlsx.disabled = !enabled;
    bHtml.disabled = !enabled;
    bMd.disabled = !enabled;
    completionReviewBtn.disabled = !enabled;
    completionXlsxBtn.disabled = !enabled;
    completionMdBtn.disabled = !enabled;
  };
  setExportControlsEnabled(false);

  // ---- 状態 ----
  let cache: DiffCache | null = null;
  let multiXlsxExports: MultiXlsxExportItem[] = [];
  let multiXlsxExportActive = false;
  let markdownExportActive = false;
  let diffRunActive = false;
  let profileIoActive = false;
  let summaryText = '';
  let resultLimit = RESULT_PAGE_SIZE;
  let currentRowKey = '';
  let announceResultOverview = false;
  const collapsedSections = new Set<string>();
  const expandedValueKeys = new Set<string>();
  const toggledRowKeys = new Set<string>();
  let importedSourceBundle: any = null;
  let importedTargetBundle: any = null;
  const jsonImporter = createLiteDiffJsonImporter<any>(syncJsonImportControls);

  function syncJsonImportControls() {
    const busy = jsonImporter.isLoading() || diffRunActive || profileIoActive || pairFolderLoadActive();
    runBtn.disabled = busy;
    runAllBtn.disabled = busy;
    runPairsBtn.disabled = busy;
    panel.setBusy(busy);
  }

  function syncImportedBundleControls() {
    const hasImportedBundle = !!(importedSourceBundle || importedTargetBundle);
    pairClearImportBtn.disabled = !hasImportedBundle;
    pairClearImportBtn.hidden = !hasImportedBundle;
  }

  function cancelJsonImportForAppChange(side: LiteDiffJsonSide, selectedAppId?: string, selectedGuestId?: string) {
    const bundle = side === 'source' ? importedSourceBundle : importedTargetBundle;
    const keepBundle = selectedAppId !== undefined && String(bundle?.appId || '') === selectedAppId &&
      String(bundle?.guestId || '') === selectedGuestId;
    const cancelledRead = jsonImporter.cancel(side);
    if (cancelledRead) {
      const otherSide = side === 'source' ? 'target' : 'source';
      if (jsonImporter.isLoading(otherSide)) {
        panel.setStatus(`${otherSide === 'source' ? '比較元' : '比較先'}JSONを読み込み中…`, 'busy');
      } else {
        panel.setStatus('アプリまたは環境を変更したため、設定JSONの読込を取り消しました', 'info');
      }
    }
    if (keepBundle) return;
    if (side === 'source') { importedSourceBundle = null; srcFile.value = ''; }
    else { importedTargetBundle = null; tgtFile.value = ''; }
    syncImportedBundleControls();
  }

  function invalidateComparisonResult(statusMessage: string): boolean {
    const hadResult = !!cache || multiXlsxExports.length > 0 || resultBox.childElementCount > 0;
    if (!hadResult) return false;
    cache = null;
    multiXlsxExports = [];
    currentRowKey = '';
    collapsedSections.clear();
    expandedValueKeys.clear();
    toggledRowKeys.clear();
    summaryText = '';
    resetResultPage();
    setCompletionActionsVisible(false);
    setExportControlsEnabled(false);
    resultBox.innerHTML = '';
    cardResult.card.style.display = 'none';
    cardFilter.card.style.display = 'none';
    filterDetails.style.display = 'none';
    reviewEmpty.textContent = '比較条件が変わりました。再比較すると、新しい条件の結果が表示されます。';
    reviewEmpty.style.display = '';
    panel.setStatus(statusMessage, 'warn');
    return true;
  }

  function invalidateResultAfterAppReferenceConditionChange() {
    invalidateComparisonResult('前回の結果と保存機能を無効にしました（環境固有IDの除外条件を変更したため）。新しい条件で再比較してください');
  }

  function invalidateResultAfterPairConditionChange(): boolean {
    return invalidateComparisonResult('前回の一括結果と保存機能を無効にしました（比較ペアを変更したため）。新しいペアで再比較してください');
  }

  function invalidateResultAfterComparisonModeChange(): boolean {
    return invalidateComparisonResult('前回の結果と保存機能を無効にしました（比較方法を変更したため）。選択した方法で再比較してください');
  }

  function invalidateResultAfterGeneralConditionChange(): boolean {
    return invalidateComparisonResult('前回の結果と保存機能を無効にしました（比較範囲または比較条件を変更したため）。新しい条件で再比較してください');
  }

  function invalidateResultAfterAppSelectionChange(): boolean {
    return invalidateComparisonResult('前回の結果と保存機能を無効にしました（比較するアプリまたは環境を変更したため）。新しい対象で再比較してください');
  }

  nAppRefs.checkbox.addEventListener('change', invalidateResultAfterAppReferenceConditionChange);
  chipBox.addEventListener('change', invalidateResultAfterGeneralConditionChange);
  ignTa.addEventListener('input', invalidateResultAfterGeneralConditionChange);
  includeSame.checkbox.addEventListener('change', invalidateResultAfterGeneralConditionChange);
  Object.entries(normalizationControls).forEach(([key, checkbox]) => {
    if (key !== 'appReferences') checkbox.addEventListener('change', invalidateResultAfterGeneralConditionChange);
  });

  swapBtn.addEventListener('click', () => {
    if (comparisonMode !== 'single') {
      panel.setStatus('このボタンでの比較方向の入れ替えは、1対1比較で利用できます', 'warn');
      return;
    }
    if (importedSourceBundle || importedTargetBundle || jsonImporter.isLoading()) {
      panel.setStatus('設定JSONを読み込んでいる間は方向を入れ替えられません。読込を解除してから実行してください', 'warn');
      return;
    }
    const source = {
      appId: srcApp.value,
      guestId: srcGuest.value,
      preview: srcPrev.checkbox.checked,
      appName: sourceAppName
    };
    srcApp.value = tgtApp.value;
    srcGuest.value = tgtGuest.value;
    srcPrev.checkbox.checked = tgtPrev.checkbox.checked;
    setSourceName(targetRows[0]?.appName || '');
    tgtApp.value = source.appId;
    tgtGuest.value = source.guestId;
    tgtPrev.checkbox.checked = source.preview;
    setTargetName(targetRows[0], source.appName);
    const invalidated = invalidateResultAfterAppSelectionChange();
    if (!invalidated) panel.setStatus('比較元と比較先を入れ替えました。矢印の向きを確認して比較してください', 'info');
  });

  comparePreviewBtn.addEventListener('click', () => {
    if (comparisonMode !== 'single') return;
    if (diffRunActive || profileIoActive || pairFolderLoadActive()) {
      panel.setStatus('比較を実行中です。完了してから設定してください', 'warn');
      return;
    }
    if (importedSourceBundle || importedTargetBundle || jsonImporter.isLoading()) {
      panel.setStatus('設定JSONを読み込んでいる間は設定できません。読込を解除してから実行してください', 'warn');
      return;
    }
    // 比較元の入力（URL の貼り付け可）を優先し、空なら開いているアプリを使う。
    let appId = srcApp.value.trim();
    let guestId = srcGuest.value.trim();
    const reference = needsAppReferenceParse(appId) ? parseAppReference(appId) : null;
    if (reference) { appId = reference.appId; guestId = reference.guestId || guestId; }
    if (!appId) {
      appId = String(DEFAULT_APP_ID || '').trim();
      guestId = appId ? String(DEFAULT_GUEST_ID || '').trim() : guestId;
    }
    if (!appId) {
      panel.setStatus('比較元にアプリIDを入力してください（kintone のアプリの画面で開くと、そのアプリを使えます）', 'warn');
      srcApp.focus();
      return;
    }
    if (!/^[1-9]\d*$/.test(appId)) {
      panel.setStatus('比較元アプリIDには正の整数を入力してください', 'warn');
      srcApp.focus();
      return;
    }
    if (guestId && !/^[1-9]\d*$/.test(guestId)) {
      panel.setStatus('比較元のゲストスペースIDは半角数字の正の整数で入力してください', 'warn');
      srcGuest.focus();
      return;
    }
    const keepName = appId === srcApp.value.trim() && guestId === srcGuest.value.trim() ? sourceAppName : '';
    srcApp.value = appId;
    srcGuest.value = guestId;
    srcPrev.checkbox.checked = false;
    setSourceName(keepName);
    tgtApp.value = appId;
    tgtGuest.value = guestId;
    tgtPrev.checkbox.checked = true;
    setTargetName(targetRows[0], keepName);
    const invalidated = invalidateResultAfterAppSelectionChange();
    panel.setStatus(
      `App ${appId}${guestId ? `（ゲストスペース ${guestId}）` : ''} の本番を比較元、同じアプリのプレビューを比較先に設定しました${invalidated ? '（前回の結果は無効にしました）' : ''}。「差分比較を実行」で、未公開の変更を確認できます`,
      invalidated ? 'warn' : 'ok'
    );
    runBtn.focus();
  });

  async function loadImportedBundle(side: LiteDiffJsonSide) {
    const input = side === 'source' ? srcFile : tgtFile;
    const app = side === 'source' ? srcApp : tgtApp;
    const file = input.files?.[0];
    if (!file) return;
    if (diffRunActive || profileIoActive || pairFolderLoadActive()) {
      input.value = '';
      panel.setStatus('現在の処理が完了してから設定JSONを読み込んでください', 'warn');
      return;
    }
    const appId = app.value.trim();
    if (side === 'source') importedSourceBundle = null;
    else importedTargetBundle = null;
    syncImportedBundleControls();
    setCompletionActionsVisible(false);
    // 読込前に前回の JSON 由来のアプリ名を消し、失敗時に古い名前が残らないようにする。
    if (side === 'source') setSourceName('');
    else setTargetName(targetRows[0], '');
    const invalidated = invalidateResultAfterAppSelectionChange();
    const label = side === 'source' ? '比較元' : '比較先';
    panel.setStatus(`${label}JSONを読み込み中…`, 'busy');
    try {
      const bundle = await jsonImporter.load(side, async () => {
        const read = await readSettingsBundleFile(file, { side, appId });
        // 読み込み中に「中止」が押されたら、読み込んだ内容を採用しない。
        if (isCancelRequested()) throw new RunCancelledError();
        return read;
      });
      if (!bundle) return;
      if (!app.value.trim() && bundle.appId) app.value = String(bundle.appId);
      if (side === 'source') {
        importedSourceBundle = bundle;
        srcGuest.value = String(bundle.guestId || '');
        srcPrev.checkbox.checked = !!bundle.preview;
        setSourceName(extractAppNameFromBundle(bundle));
      } else {
        importedTargetBundle = bundle;
        tgtGuest.value = String(bundle.guestId || '');
        tgtPrev.checkbox.checked = !!bundle.preview;
        setTargetName(targetRows[0], extractAppNameFromBundle(bundle));
      }
      syncImportedBundleControls();
      panel.setStatus(`${label}JSONを読み込みました: App ${bundle.appId || '-'}${invalidated ? '。結果を更新するため再比較してください' : ''}`, invalidated ? 'warn' : 'ok');
    } catch (error: any) {
      input.value = '';
      if (isRunCancelledError(error)) {
        panel.setStatus(`中止しました。${label}JSONの読み込みを止めました（JSONは選択されていません）`, 'warn');
        return;
      }
      panel.setStatus(`エラー: ${error?.message || String(error)}`, 'err');
    }
  }
  srcFile.addEventListener('change', () => { void loadImportedBundle('source'); });
  tgtFile.addEventListener('change', () => { void loadImportedBundle('target'); });
  const clearImportedBundles = () => {
    jsonImporter.cancel('source');
    jsonImporter.cancel('target');
    importedSourceBundle = null;
    importedTargetBundle = null;
    srcFile.value = '';
    tgtFile.value = '';
    pairClearImportBtn.disabled = true;
    pairClearImportBtn.hidden = true;
    setCompletionActionsVisible(false);
    const invalidated = invalidateResultAfterAppSelectionChange();
    panel.setStatus(invalidated ? '設定JSONの読込を解除し、前回の結果を無効にしました。再比較してください' : '設定JSONの読込を解除しました', invalidated ? 'warn' : 'info');
  };
  clearImportBtn.addEventListener('click', clearImportedBundles);
  pairClearImportBtn.addEventListener('click', clearImportedBundles);

  function readTargets() {
    // 行番号は表示順（空行を含む）と一致させるため、filter 前のインデックスを保持する。
    // 重複除外は validateLiteDiffStart の targets 検証で行番号付きエラーとして報告する。
    return targetRows
      .map((r, i) => ({ appId: r.app.value.trim(), guestId: r.guest.value.trim(), preview: tgtPrev.checkbox.checked, appName: r.appName, rowNumber: i + 1 }))
      .filter((t) => t.appId);
  }

  function readForm() {
    return {
      source: { appId: srcApp.value.trim(), guestId: srcGuest.value.trim(), preview: srcPrev.checkbox.checked, appName: sourceAppName },
      target: { appId: tgtApp.value.trim(), guestId: tgtGuest.value.trim(), preview: tgtPrev.checkbox.checked, appName: targetRows[0]?.appName || '' },
      scopes: chips.filter((c) => c.checkbox.checked).map((c) => c.checkbox.value),
      ignoreKeys: ignTa.value,
      includeSame: includeSame.checkbox.checked,
      normalizationPresetState: {
        actionOrder: nAction.checkbox.checked,
        viewOrder: nView.checkbox.checked,
        permissionOrder: nPerm.checkbox.checked,
        generalArrayOrder: nAll.checkbox.checked,
        fieldOrder: nField.checkbox.checked,
        processOrder: nProcess.checkbox.checked,
        appReferences: nAppRefs.checkbox.checked,
        auditMeta: nAudit.checkbox.checked,
        labelsAndText: nText.checkbox.checked,
        appearance: nAppearance.checkbox.checked,
        fileKeys: nFileKeys.checkbox.checked,
        enabledFlags: nEnabled.checkbox.checked
      }
    };
  }

  profileSaveBtn.addEventListener('click', () => {
    if (diffRunActive || profileIoActive || jsonImporter.isLoading()) {
      panel.setStatus('比較または設定JSON・比較条件の読込が完了してから保存してください', 'warn');
      return;
    }
    try {
      const form = readForm();
      const profile = buildDiffComparisonProfile({
        name: profileName.value.trim() || '比較条件',
        savedAt: new Date().toISOString(),
        scopes: form.scopes,
        ignoreKeys: form.ignoreKeys,
        includeSame: form.includeSame,
        normalizationPresetState: form.normalizationPresetState,
        display: {
          charDiff: charDiffCb.checkbox.checked,
          showResultList: showResultList.checkbox.checked,
          density: densitySelect.value,
          layout: layoutSelect.value,
          rowMode: rowModeSelect.value,
          lineDiff: lineDiffCb.checkbox.checked
        }
      });
      downloadText(`差分比較条件_${nowStamp()}.json`, serializeDiffComparisonProfile(profile), 'application/json;charset=utf-8');
      panel.setStatus(`比較条件「${profile.name}」を保存しました（アプリID・設定値は含みません）`, 'ok');
    } catch (error: any) {
      panel.setStatus(`比較条件の保存に失敗しました: ${error?.message || String(error)}`, 'err');
    }
  });
  profileLoadBtn.addEventListener('click', () => {
    if (diffRunActive || profileIoActive || jsonImporter.isLoading()) {
      panel.setStatus('比較または設定JSONの読込が完了してから比較条件を読み込んでください', 'warn');
      return;
    }
    profileFile.click();
  });
  profileFile.addEventListener('change', async () => {
    const file = profileFile.files?.[0];
    if (!file) return;
    if (diffRunActive || profileIoActive || jsonImporter.isLoading()) {
      profileFile.value = '';
      panel.setStatus('比較が完了してから比較条件を読み込んでください', 'warn');
      return;
    }
    profileIoActive = true;
    profileSaveBtn.disabled = true;
    profileLoadBtn.disabled = true;
    runBtn.disabled = true;
    runAllBtn.disabled = true;
    runPairsBtn.disabled = true;
    try {
      await liteRun(panel, '比較条件を読み込み中…', async () => {
        const profile = parseDiffComparisonProfile(await readTextFile(file));
        const selectedScopes = new Set(profile.scopes);
        chips.forEach((chip) => { chip.checkbox.checked = selectedScopes.has(chip.checkbox.value); });
        ignTa.value = profile.ignoreKeys;
        includeSame.checkbox.checked = profile.includeSame;
        for (const [key, checkbox] of Object.entries(normalizationControls)) {
          checkbox.checked = profile.normalizationPresetState[key] === true;
        }
        profileName.value = profile.name;
        charDiffCb.checkbox.checked = profile.display.charDiff;
        showResultList.checkbox.checked = profile.display.showResultList;
        densitySelect.value = profile.display.density;
        layoutSelect.value = profile.display.layout;
        rowModeSelect.value = profile.display.rowMode;
        lineDiffCb.checkbox.checked = profile.display.lineDiff;
        cache = null;
        multiXlsxExports = [];
        currentRowKey = '';
        collapsedSections.clear();
        expandedValueKeys.clear();
        toggledRowKeys.clear();
        setCompletionActionsVisible(false);
        summaryText = '';
        resetResultPage();
        setExportControlsEnabled(false);
        resultBox.innerHTML = '';
        cardResult.card.style.display = 'none';
        cardFilter.card.style.display = 'none';
        filterDetails.style.display = 'none';
        reviewEmpty.style.display = '';
        const ruleSummary = summarizeLiteIgnoreRules(profile.ignoreKeys);
        const pathWarning = ruleSummary.positionalRules
          ? ` 配列番号を含む位置依存ルール ${ruleSummary.positionalRules}件は、並び替え後に別の対象を隠す可能性があります。削除または見直してから再比較してください。`
          : (ruleSummary.contextualRules
            ? ` 完全パス/パターン ${ruleSummary.contextualRules}件を含むため、再比較前に無視ルールを確認してください。`
            : '');
        const appReferenceMigrationNote = profile.normalizationPresetState.appReferences
          ? ' 「環境固有ID（アプリ・一覧・グラフ・アクション）」は意味が確定する内部IDだけを除外します。以前保存した条件でも一般的な app / id キーやプラグインIDは除外しません。'
          : '';
        panel.setStatus(`比較条件「${profile.name}」を読み込みました（対象 ${profile.scopes.length}セクション / 無視 ${ruleSummary.total}件）。アプリと環境は変更していません。結果を更新するため再比較してください。${appReferenceMigrationNote}${pathWarning}`, 'warn');
      });
    } finally {
      profileFile.value = '';
      profileIoActive = false;
      profileSaveBtn.disabled = false;
      profileLoadBtn.disabled = false;
      runBtn.disabled = diffRunActive || pairFolderLoadActive() || jsonImporter.isLoading();
      runAllBtn.disabled = diffRunActive || pairFolderLoadActive() || jsonImporter.isLoading();
      runPairsBtn.disabled = diffRunActive || pairFolderLoadActive() || jsonImporter.isLoading();
    }
  });

  function currentFilters() {
    return {
      section: filterSection.value,
      type: filterType.value,
      keyword: filterSearch.value.trim().toLowerCase()
    };
  }

  function filteredRows(): DiffRow[] {
    if (!cache) return [];
    const f = currentFilters();
    return cache.rows.filter((r) => rowMatchesFilters(r, f));
  }

  function attachKnownAppName(bundle: any, appName: string) {
    const name = String(appName || '').trim();
    if (!bundle || !name || extractAppNameFromBundle(bundle)) return;
    if (!bundle.meta || typeof bundle.meta !== 'object') bundle.meta = {};
    bundle.meta.appName = name;
  }

  function refreshFilterSectionOptions() {
    if (!cache) return;
    const set = new Set(cache.rows.map((r) => r.sectionKey).filter(Boolean));
    const prev = filterSection.value;
    filterSection.innerHTML = '';
    const optAll = document.createElement('option');
    optAll.value = ''; optAll.textContent = '全セクション';
    filterSection.appendChild(optAll);
    for (const def of SECTION_DEFS) {
      if (set.has(def.key)) {
        const o = document.createElement('option');
        o.value = def.key; o.textContent = def.label;
        filterSection.appendChild(o);
      }
    }
    if ([...filterSection.options].some((o) => o.value === prev)) filterSection.value = prev;
  }

  function navigableRows(rows: DiffRow[] = filteredRows()): DiffRow[] {
    return rows.filter((row) => row.type !== 'same' && !row._displayOnly);
  }

  function activeFilters(): Array<{ key: 'section' | 'type' | 'keyword'; label: string }> {
    const filters: Array<{ key: 'section' | 'type' | 'keyword'; label: string }> = [];
    if (filterSection.value) filters.push({ key: 'section', label: filterSection.selectedOptions[0]?.textContent || filterSection.value });
    if (filterType.value) filters.push({ key: 'type', label: filterType.selectedOptions[0]?.textContent || filterType.value });
    const keyword = filterSearch.value.trim();
    if (keyword) filters.push({ key: 'keyword', label: `検索: ${keyword.length > 28 ? `${keyword.slice(0, 28)}…` : keyword}` });
    return filters;
  }

  function exportFilterDescription(isAll: boolean): string {
    if (isAll) return 'フィルターなし（比較結果の全件）';
    return buildLiteDiffFilterDescription({
      section: filterSection.value,
      sectionLabel: filterSection.selectedOptions[0]?.textContent || '',
      type: filterType.value,
      typeLabel: filterType.selectedOptions[0]?.textContent || '',
      keyword: filterSearch.value.trim()
    });
  }

  function renderActiveFilterChipsHtml(): string {
    const filters = activeFilters();
    if (!filters.length) return '<span class="kus-dl-filter-empty">フィルタなし · 全差分</span>';
    const chipsHtml = filters.map((filter) =>
      `<button type="button" class="kus-dl-filterchip" data-kus-dl-clear-filter="${filter.key}" aria-label="フィルタ「${esc(filter.label)}」を解除"><span>${esc(filter.label)}</span></button>`
    ).join('');
    const clearAll = filters.length > 1
      ? '<button type="button" class="kus-dl-filterchip kus-dl-filterchip--all" data-kus-dl-clear-filter="all" aria-label="すべてのフィルタを解除"><span>すべて解除</span></button>'
      : '';
    return chipsHtml + clearAll;
  }

  function renderReviewBarHtml(
    rows: DiffRow[],
    source: { name: string; environment: string },
    target: { name: string; environment: string }
  ): string {
    const queue = navigableRows(rows);
    const currentIndex = currentRowKey ? queue.findIndex((row) => buildLiteDiffRowKey(row) === currentRowKey) : -1;
    const position = currentIndex >= 0 ? currentIndex + 1 : 0;
    const prevDisabled = !queue.length || currentIndex === 0;
    const nextDisabled = !queue.length || currentIndex === queue.length - 1;
    const incomplete = isIncompleteLiteDiff(cache);
    const progressLabel = position ? `${position} / 全${queue.length}件目` : `未選択 / 全${queue.length}件`;
    return `<div class="kus-dl-contextbar" role="group" aria-label="比較方向と確認位置">` +
      `<div class="kus-dl-contextlane kus-dl-contextlane--before" title="${esc(`${source.name} · ${source.environment}`)}"><span class="kus-dl-contextlane__role">BEFORE · 比較元</span><strong class="kus-dl-contextlane__name">${esc(source.name)}</strong></div>` +
      `<div class="kus-dl-progress${position ? '' : ' kus-dl-progress--idle'} kus-dl-reviewbar__count" role="status" aria-live="polite" aria-atomic="true" aria-label="${esc(progressLabel + (incomplete ? '・比較不完全' : ''))}"><span class="kus-dl-progress__numbers"><strong class="kus-dl-progress__current">${position || '–'}</strong><span class="kus-dl-progress__total">/ ${queue.length}</span></span><span class="kus-dl-progress__label">${incomplete ? '比較不完全' : (position ? '確認位置' : '未選択')}</span></div>` +
      `<div class="kus-dl-contextlane kus-dl-contextlane--after" title="${esc(`${target.name} · ${target.environment}`)}"><span class="kus-dl-contextlane__role">AFTER · 比較先</span><strong class="kus-dl-contextlane__name">${esc(target.name)}</strong></div></div>` +
      `<nav class="kus-dl-reviewbar" aria-label="差分レビュー操作">` +
      `<span class="kus-dl-reviewbar__nav"><button type="button" class="kus-dl-navbtn" data-kus-dl-nav="prev" aria-keyshortcuts="K"${prevDisabled ? ' disabled' : ''}>↑ 前 (K)</button>` +
      `<button type="button" class="kus-dl-navbtn" data-kus-dl-nav="next" aria-keyshortcuts="J"${nextDisabled ? ' disabled' : ''}>次 (J) ↓</button></span>` +
      `<span class="kus-dl-reviewbar__tools"><span class="kus-dl-reviewbar__modes" role="group" aria-label="差分の表示方法">` +
      `<button type="button" class="kus-dl-navbtn" data-kus-dl-row-mode="list" aria-pressed="${rowModeSelect.value === 'detail' ? 'false' : 'true'}">一覧</button>` +
      `<button type="button" class="kus-dl-navbtn" data-kus-dl-row-mode="detail" aria-pressed="${rowModeSelect.value === 'detail' ? 'true' : 'false'}">詳細</button></span>` +
      `<button type="button" class="kus-dl-navbtn" data-kus-dl-sections="collapse">セクションを閉じる</button>` +
      `<button type="button" class="kus-dl-navbtn" data-kus-dl-sections="expand">セクションを開く</button></span>` +
      `<span class="kus-dl-reviewbar__filters" aria-label="有効なフィルタ">${renderActiveFilterChipsHtml()}</span></nav>`;
  }

  function focusAppliedFilter(key: 'type' | 'section') {
    window.requestAnimationFrame(() => {
      const chip = resultBox.querySelector<HTMLButtonElement>(`[data-kus-dl-clear-filter="${key}"]`);
      const input = key === 'type' ? filterType : filterSection;
      const summary = filterDetails.querySelector<HTMLElement>('summary');
      const candidates: Array<HTMLElement | null> = [chip, input, summary];
      const target = candidates.find((element) => {
        if (!element || element.hidden || element.getClientRects().length === 0) return false;
        const style = window.getComputedStyle(element);
        return style.display !== 'none' && style.visibility !== 'hidden';
      });
      target?.focus({ preventScroll: true });
    });
  }

  function focusRenderedRow(rowKey: string) {
    window.requestAnimationFrame(() => {
      const row = resultBox.querySelector<HTMLElement>(`[data-kus-dl-row-key="${rowKey}"]`);
      if (!row) return;
      row.focus({ preventScroll: true });
      row.scrollIntoView({ block: 'center', behavior: 'auto' });
    });
  }

  function moveResultFocus(delta: number) {
    if (!cache) return;
    const rows = filteredRows();
    const queue = navigableRows(rows);
    if (!queue.length) {
      panel.setStatus('現在のフィルタに移動できる差分がありません', 'info');
      return;
    }
    const currentIndex = currentRowKey ? queue.findIndex((row) => buildLiteDiffRowKey(row) === currentRowKey) : -1;
    const nextIndex = currentIndex < 0 ? (delta < 0 ? queue.length - 1 : 0) : currentIndex + delta;
    if (nextIndex < 0 || nextIndex >= queue.length) {
      panel.setStatus(nextIndex < 0 ? '最初の差分です' : '最後の差分です', 'info');
      return;
    }
    const nextRow = queue[nextIndex];
    currentRowKey = buildLiteDiffRowKey(nextRow);
    collapsedSections.delete(nextRow.sectionKey || '(その他)');
    const filteredIndex = rows.indexOf(nextRow);
    if (filteredIndex >= resultLimit) {
      resultLimit = Math.ceil((filteredIndex + 1) / RESULT_PAGE_SIZE) * RESULT_PAGE_SIZE;
    }
    rerender();
    focusRenderedRow(currentRowKey);
  }

  function rerender() {
    if (!cache) {
      resultBox.innerHTML = '';
      cardResult.card.style.display = 'none';
      cardFilter.card.style.display = 'none';
      filterDetails.style.display = 'none';
      reviewEmpty.style.display = '';
      return;
    }
    const overview = renderLiteDiffOverviewHtml(cache, { announce: announceResultOverview });
    announceResultOverview = false;
    cardResult.card.style.display = 'block';
    reviewEmpty.style.display = 'none';
    if (!showResultList.checkbox.checked) {
      resultBox.innerHTML = overview;
      cardFilter.card.style.display = 'none';
      filterDetails.style.display = 'none';
      return;
    }
    const rows = filteredRows();
    if (currentRowKey && !navigableRows(rows).some((row) => buildLiteDiffRowKey(row) === currentRowKey)) currentRowKey = '';
    const visibleRows = rows.slice(0, resultLimit);
    const summary = `<strong>${visibleRows.length}</strong> / ${rows.length}件を表示${rows.length !== cache.rows.length ? `（比較結果全体 ${cache.rows.length}件）` : ''}`;
    const source = displayBundleSide(cache.sourceBundle, '比較元');
    const target = displayBundleSide(cache.targetBundle, '比較先');
    const more = rows.length > visibleRows.length
      ? `<div class="kus-dl-more"><button type="button" class="kus-lp__btn kus-lp__btn--sub" data-kus-dl-more>さらに ${Math.min(RESULT_PAGE_SIZE, rows.length - visibleRows.length)} 件表示（残り ${rows.length - visibleRows.length} 件）</button></div>`
      : '';
    resultBox.className = `kus-dl-result kus-dl-result--${densitySelect.value} kus-dl-result--${layoutSelect.value}`;
    resultBox.innerHTML = overview + `<div class="kus-dl-sticky">${renderReviewBarHtml(rows, source, target)}</div>` + renderRowsHtml(visibleRows, charDiffCb.checkbox.checked, summary, rows, { collapsedSections, currentRowKey, expandedValueKeys, rowMode: rowModeSelect.value === 'detail' ? 'detail' : 'list', lineDiff: lineDiffCb.checkbox.checked, toggledRowKeys, fieldLabels: fieldLabelsFor(cache) }) + more;
    cardFilter.card.style.display = 'block';
    filterDetails.style.display = '';
  }

  resultBox.addEventListener('click', async (event) => {
    const target = event.target as HTMLElement | null;
    const clearFilterButton = target?.closest<HTMLButtonElement>('[data-kus-dl-clear-filter]');
    if (clearFilterButton) {
      const key = clearFilterButton.dataset.kusDlClearFilter || '';
      if (key === 'all' || key === 'section') filterSection.value = '';
      if (key === 'all' || key === 'type') filterType.value = '';
      if (key === 'all' || key === 'keyword') filterSearch.value = '';
      if (filterRenderTimer !== undefined) {
        window.clearTimeout(filterRenderTimer);
        filterRenderTimer = undefined;
      }
      rerenderFromFilter();
      window.requestAnimationFrame(() => {
        (resultBox.querySelector<HTMLButtonElement>('[data-kus-dl-clear-filter]') ||
          resultBox.querySelector<HTMLButtonElement>('[data-kus-dl-nav="next"]'))?.focus();
      });
      return;
    }
    const rowModeButton = target?.closest<HTMLButtonElement>('[data-kus-dl-row-mode]');
    if (rowModeButton) {
      const mode = rowModeButton.dataset.kusDlRowMode === 'detail' ? 'detail' : 'list';
      rowModeSelect.value = mode;
      toggledRowKeys.clear();
      rerender();
      window.requestAnimationFrame(() => {
        resultBox.querySelector<HTMLButtonElement>(`[data-kus-dl-row-mode="${mode}"]`)?.focus({ preventScroll: true });
      });
      return;
    }
    const toggleRowValues = (rowKey: string) => {
      if (!rowKey) return;
      if (toggledRowKeys.has(rowKey)) toggledRowKeys.delete(rowKey);
      else toggledRowKeys.add(rowKey);
      rerender();
      window.requestAnimationFrame(() => {
        resultBox.querySelector<HTMLButtonElement>(`[data-kus-dl-row-toggle="${rowKey}"]`)?.focus({ preventScroll: true });
      });
    };
    const rowToggle = target?.closest<HTMLButtonElement>('[data-kus-dl-row-toggle]');
    if (rowToggle) {
      toggleRowValues(rowToggle.dataset.kusDlRowToggle || '');
      return;
    }
    const linesToggle = target?.closest<HTMLButtonElement>('[data-kus-dl-lines-toggle]');
    if (linesToggle) {
      const rowKey = linesToggle.dataset.kusDlLinesToggle || '';
      if (!rowKey) return;
      const linesKey = `${rowKey}:lines`;
      if (expandedValueKeys.has(linesKey)) expandedValueKeys.delete(linesKey);
      else expandedValueKeys.add(linesKey);
      rerender();
      window.requestAnimationFrame(() => {
        resultBox.querySelector<HTMLButtonElement>(`[data-kus-dl-lines-toggle="${rowKey}"]`)?.focus({ preventScroll: true });
      });
      return;
    }
    // 行の見出し・要点の部分を押しても開閉する（操作要素の上と、文字を選択中の押下は除く）。
    const headArea = target?.closest<HTMLElement>('.kus-dl-row__head, .kus-dl-row__brief');
    const interactive = target?.closest('button, a, summary, details, input, select, textarea, label');
    if (headArea && !(interactive && headArea.contains(interactive))) {
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed && selection.toString().trim()) return;
      toggleRowValues(headArea.closest<HTMLElement>('[data-kus-dl-row-key]')?.dataset.kusDlRowKey || '');
      return;
    }
    const valueToggle = target?.closest<HTMLButtonElement>('[data-kus-dl-value-toggle]');
    if (valueToggle) {
      const valueKey = valueToggle.dataset.kusDlValueToggle || '';
      const wrapper = valueToggle.closest<HTMLElement>('.kus-dl-value');
      if (!valueKey || !wrapper) return;
      const expanded = valueToggle.getAttribute('aria-expanded') !== 'true';
      wrapper.classList.toggle('is-expanded', expanded);
      wrapper.classList.toggle('is-collapsed', !expanded);
      valueToggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      valueToggle.textContent = expanded ? '省略表示に戻す' : '全文を展開';
      if (expanded) expandedValueKeys.add(valueKey);
      else expandedValueKeys.delete(valueKey);
      return;
    }
    const navButton = target?.closest<HTMLButtonElement>('[data-kus-dl-nav]');
    if (navButton) {
      moveResultFocus(navButton.dataset.kusDlNav === 'prev' ? -1 : 1);
      return;
    }
    const sectionControl = target?.closest<HTMLButtonElement>('[data-kus-dl-sections]');
    if (sectionControl) {
      const action = sectionControl.dataset.kusDlSections || '';
      if (sectionControl.dataset.kusDlSections === 'collapse') {
        for (const row of filteredRows()) collapsedSections.add(row.sectionKey || '(その他)');
      } else {
        collapsedSections.clear();
      }
      rerender();
      window.requestAnimationFrame(() => {
        resultBox.querySelector<HTMLButtonElement>(`[data-kus-dl-sections="${action}"]`)?.focus();
      });
      return;
    }
    const ignorePathButton = target?.closest<HTMLButtonElement>('[data-kus-dl-ignore-path]');
    if (ignorePathButton) {
      const path = String(ignorePathButton.dataset.kusDlIgnorePath || '').trim();
      if (!path) return;
      if (/\[\d+\]/.test(path)) {
        panel.setStatus('配列番号を含むパスは並び替えで別の対象を指すため、自動では無視できません', 'warn');
        return;
      }
      const exactRule = encodeExactIgnorePathRule(path);
      if (!exactRule) return;
      const existing = ignTa.value.split(/[\n\r,、，;；]+/).map((token) => token.trim()).filter(Boolean);
      if (!existing.some((token) => decodeExactIgnorePathRule(token) === path || token === path)) {
        ignTa.value = `${ignTa.value.trim()}${ignTa.value.trim() ? '\n' : ''}${exactRule}`;
      }
      panel.setStatus('この項目だけを無視ルールへ追加しました。現在の結果は変えず、次回比較から適用します（「詳細設定…」の無視キーで確認できます）', 'warn');
      return;
    }
    const multiXlsxAllButton = target?.closest<HTMLButtonElement>('[data-kus-dl-multi-xlsx-all]');
    if (multiXlsxAllButton) {
      if (pairFolderLoadActive()) {
        panel.setStatus('フォルダの読込が完了してから前回結果を保存してください', 'warn');
        return;
      }
      if (multiXlsxAllButton.disabled || multiXlsxExportActive || multiXlsxExports.length === 0) return;
      const exportStartedAt = Date.now();
      const sourceItems = multiXlsxExports;
      const snapshot = sourceItems.slice();
      const buttons = [...resultBox.querySelectorAll<HTMLButtonElement>('[data-kus-dl-multi-html], [data-kus-dl-multi-md], [data-kus-dl-multi-xlsx], [data-kus-dl-multi-xlsx-all], [data-kus-dl-multi-md-all]')];
      multiXlsxExportActive = true;
      buttons.forEach((button) => { button.disabled = true; });
      try {
        panel.setStatus(`一括Excelを生成中… 0/${snapshot.length}件`, 'busy');
        await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
        const result = await buildDiffXlsxBatchExport(
          snapshot.map((item) => ({
            label: item.label,
            context: buildLiteDiffXlsxContext(
              item.cache,
              item.cache.rows,
              'all',
              '全件',
              'フィルターなし（比較結果の全件）',
              currentXlsxOptions()
            )
          })),
          {
            onProgress: (progress) => {
              if (progress.stage === 'building') {
                panel.setStatus(`一括Excelを生成中… ${progress.current}/${progress.total}件${progress.label ? ` — ${progress.label}` : ''}`, 'busy');
              } else {
                panel.setStatus(`Excel ${progress.total}件をZIPにまとめています…`, 'busy');
              }
            }
          }
        );
        if (multiXlsxExports !== sourceItems) {
          panel.setStatus('比較結果が更新されたため、生成した一括Excelは保存しませんでした。最新の結果からもう一度保存してください', 'warn');
          return;
        }
        downloadBlob(result.filename, result.blob);
        const incomplete = snapshot.filter((item) => isIncompleteLiteDiff(item.cache)).length;
        const notes = [
          result.failures.length ? `Excel生成失敗 ${result.failures.length}件` : '',
          incomplete ? `要確認 ${incomplete}件` : ''
        ].filter(Boolean).join(' / ');
        panel.setStatus(
          `一括Excelのダウンロードを開始しました: ${result.filename}（${result.entries.length}件）${notes ? ` — ${notes}` : ''}`,
          result.failures.length || incomplete ? 'warn' : 'ok'
        );
      } catch (e: any) {
        panel.setStatus(`一括Excel出力エラー: ${e?.message || String(e)}`, 'err');
      } finally {
        const cooldown = XLSX_EXPORT_COOLDOWN_MS - (Date.now() - exportStartedAt);
        if (cooldown > 0) await new Promise<void>((resolve) => window.setTimeout(resolve, cooldown));
        multiXlsxExportActive = false;
        buttons.forEach((button) => {
          if (button.isConnected) button.disabled = false;
        });
      }
      return;
    }
    const multiMdAllButton = target?.closest<HTMLButtonElement>('[data-kus-dl-multi-md-all]');
    if (multiMdAllButton) {
      if (pairFolderLoadActive()) {
        panel.setStatus('フォルダの読込が完了してから前回結果を保存してください', 'warn');
        return;
      }
      if (multiMdAllButton.disabled || multiXlsxExportActive || multiXlsxExports.length === 0) return;
      const exportStartedAt = Date.now();
      const sourceItems = multiXlsxExports;
      const snapshot = sourceItems.slice();
      const buttons = [...resultBox.querySelectorAll<HTMLButtonElement>('[data-kus-dl-multi-html], [data-kus-dl-multi-md], [data-kus-dl-multi-xlsx], [data-kus-dl-multi-xlsx-all], [data-kus-dl-multi-md-all]')];
      multiXlsxExportActive = true;
      buttons.forEach((button) => { button.disabled = true; });
      try {
        panel.setStatus(`一括AI向けMarkdownを生成中… 0/${snapshot.length}件`, 'busy');
        await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
        const result = await buildDiffMarkdownBatchExport(
          snapshot.map((item) => ({
            label: item.label,
            context: buildLiteDiffMarkdownContext(
              item.cache,
              item.cache.rows,
              'all',
              '全件',
              'フィルターなし（比較結果の全件）'
            )
          })),
          {
            onProgress: (progress) => {
              if (progress.stage === 'building') {
                panel.setStatus(`一括AI向けMarkdownを生成中… ${progress.current}/${progress.total}件${progress.label ? ` — ${progress.label}` : ''}`, 'busy');
              } else {
                panel.setStatus(`AI向けMarkdown ${progress.total}件をZIPにまとめています…`, 'busy');
              }
            }
          }
        );
        if (multiXlsxExports !== sourceItems) {
          panel.setStatus('比較結果が更新されたため、生成した一括Markdownは保存しませんでした。最新の結果からもう一度保存してください', 'warn');
          return;
        }
        downloadBlob(result.filename, result.blob);
        const incomplete = snapshot.filter((item) => isIncompleteLiteDiff(item.cache)).length;
        const notes = [
          result.failures.length ? `Markdown生成失敗 ${result.failures.length}件` : '',
          incomplete ? `要確認 ${incomplete}件` : ''
        ].filter(Boolean).join(' / ');
        panel.setStatus(
          `一括AI向けMarkdownのダウンロードを開始しました: ${result.filename}（${result.entries.length}件）${notes ? ` — ${notes}` : ''}`,
          result.failures.length || incomplete ? 'warn' : 'ok'
        );
      } catch (e: any) {
        panel.setStatus(`一括Markdown出力エラー: ${e?.message || String(e)}`, 'err');
      } finally {
        const cooldown = XLSX_EXPORT_COOLDOWN_MS - (Date.now() - exportStartedAt);
        if (cooldown > 0) await new Promise<void>((resolve) => window.setTimeout(resolve, cooldown));
        multiXlsxExportActive = false;
        buttons.forEach((button) => {
          if (button.isConnected) button.disabled = false;
        });
      }
      return;
    }
    const multiHtmlButton = target?.closest<HTMLButtonElement>('[data-kus-dl-multi-html]');
    if (multiHtmlButton) {
      if (pairFolderLoadActive()) {
        panel.setStatus('フォルダの読込が完了してから前回結果を保存してください', 'warn');
        return;
      }
      const index = Number(multiHtmlButton.dataset.kusDlMultiHtml);
      const item = Number.isInteger(index) ? multiXlsxExports[index] : null;
      if (!item || multiHtmlButton.disabled || multiXlsxExportActive) return;
      multiXlsxExportActive = true;
      multiHtmlButton.disabled = true;
      try {
        const result = runExportDiffHtmlStandalone(buildLiteDiffHtmlContext(
          item.cache,
          item.cache.rows,
          'all',
          '全差分',
          htmlContentMode.value
        ));
        const incomplete = isIncompleteLiteDiff(item.cache);
        panel.setStatus(`${item.label} の差分 HTML のダウンロードを開始しました: ${result.filename}${incomplete ? ' — 比較結果は不完全です' : ''}`, incomplete ? 'warn' : 'ok');
      } catch (e: any) {
        panel.setStatus(`HTML出力エラー: ${e?.message || String(e)}`, 'err');
      } finally {
        multiXlsxExportActive = false;
        multiHtmlButton.disabled = false;
      }
      return;
    }
    const multiMarkdownButton = target?.closest<HTMLButtonElement>('[data-kus-dl-multi-md]');
    if (multiMarkdownButton) {
      if (pairFolderLoadActive()) {
        panel.setStatus('フォルダの読込が完了してから前回結果を保存してください', 'warn');
        return;
      }
      const index = Number(multiMarkdownButton.dataset.kusDlMultiMd);
      const item = Number.isInteger(index) ? multiXlsxExports[index] : null;
      if (!item || multiMarkdownButton.disabled || multiXlsxExportActive) return;
      multiXlsxExportActive = true;
      multiMarkdownButton.disabled = true;
      try {
        const result = runExportDiffMarkdown(buildLiteDiffMarkdownContext(
          item.cache,
          item.cache.rows,
          'all',
          '全件',
          'フィルターなし（比較結果の全件）'
        ));
        const incomplete = isIncompleteLiteDiff(item.cache);
        panel.setStatus(`${item.label} の AI向け Markdown のダウンロードを開始しました: ${result.filename}${incomplete ? ' — 比較結果は不完全です' : ''}`, incomplete ? 'warn' : 'ok');
      } catch (e: any) {
        panel.setStatus(`Markdown出力エラー: ${e?.message || String(e)}`, 'err');
      } finally {
        multiXlsxExportActive = false;
        multiMarkdownButton.disabled = false;
      }
      return;
    }
    const multiXlsxButton = target?.closest<HTMLButtonElement>('[data-kus-dl-multi-xlsx]');
    if (multiXlsxButton) {
      if (pairFolderLoadActive()) {
        panel.setStatus('フォルダの読込が完了してから前回結果を保存してください', 'warn');
        return;
      }
      const index = Number(multiXlsxButton.dataset.kusDlMultiXlsx);
      const item = Number.isInteger(index) ? multiXlsxExports[index] : null;
      if (!item || multiXlsxButton.disabled || multiXlsxExportActive) return;
      const exportStartedAt = Date.now();
      multiXlsxExportActive = true;
      multiXlsxButton.disabled = true;
      try {
        panel.setStatus(`${item.label} の差分一覧 Excel を生成中…`, 'busy');
        await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
        const result = runExportDiffXlsx(buildLiteDiffXlsxContext(
          item.cache,
          item.cache.rows,
          'all',
          '全件',
          'フィルターなし（比較結果の全件）',
          currentXlsxOptions()
        ));
        const incomplete = isIncompleteLiteDiff(item.cache);
        panel.setStatus(`${item.label} の差分一覧 Excel のダウンロードを開始しました: ${result.filename}${incomplete ? ' — 比較結果は不完全です' : ''}`, incomplete ? 'warn' : 'ok');
      } catch (e: any) {
        panel.setStatus(`Excel出力エラー: ${e?.message || String(e)}`, 'err');
      } finally {
        const cooldown = XLSX_EXPORT_COOLDOWN_MS - (Date.now() - exportStartedAt);
        if (cooldown > 0) await new Promise<void>((resolve) => window.setTimeout(resolve, cooldown));
        multiXlsxExportActive = false;
        multiXlsxButton.disabled = false;
      }
      return;
    }
    if (target?.closest('[data-kus-dl-copy-summary]')) {
      if (!cache) return;
      const copied = await copyTextToClipboard(buildLiteDiffSummaryText(cache));
      panel.setStatus(copied
        ? '結果の要約をクリップボードにコピーしました'
        : '結果の要約をコピーできませんでした。ブラウザのクリップボードの権限を確認してください', copied ? 'ok' : 'err');
      return;
    }
    const typeButton = target?.closest<HTMLElement>('[data-kus-dl-type-filter]');
    if (typeButton) {
      showResultList.checkbox.checked = true;
      filterType.value = typeButton.dataset.kusDlTypeFilter || '';
      rerenderFromFilter();
      focusAppliedFilter('type');
      return;
    }
    const sectionButton = target?.closest<HTMLElement>('[data-kus-dl-section-filter]');
    if (sectionButton) {
      showResultList.checkbox.checked = true;
      filterSection.value = sectionButton.dataset.kusDlSectionFilter || '';
      rerenderFromFilter();
      focusAppliedFilter('section');
      return;
    }
    if (target?.closest('[data-kus-dl-more]')) {
      resultLimit += RESULT_PAGE_SIZE;
      rerender();
    }
  });

  resultBox.addEventListener('toggle', (event) => {
    const details = event.target as HTMLDetailsElement | null;
    if (!details?.matches?.('[data-kus-dl-section-key]')) return;
    const key = details.dataset.kusDlSectionKey || '';
    if (!key) return;
    if (details.open) collapsedSections.delete(key);
    else collapsedSections.add(key);
  }, true);

  panel.body.addEventListener('keydown', (event) => {
    if (!cache || !showResultList.checkbox.checked || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as HTMLElement | null;
    if (target?.matches('input, textarea, select, [contenteditable="true"]')) return;
    const key = event.key.toLowerCase();
    if (key !== 'j' && key !== 'k') return;
    event.preventDefault();
    moveResultFocus(key === 'j' ? 1 : -1);
  });

  function exportCtx(forceAll = false) {
    if (!cache) throw new Error('先に差分比較を実行してください');
    const isAll = forceAll || expRange.value === 'all';
    const rows = isAll ? cache.rows : filteredRows();
    const htmlContext = buildLiteDiffHtmlContext(
      cache,
      rows,
      isAll ? 'all' : 'filtered',
      isAll ? '全差分' : '表示中（フィルタ適用後）',
      htmlContentMode.value
    );
    return {
      ...htmlContext,
      rawRows: rows,
      filterDescription: exportFilterDescription(isAll)
    };
  }

  let runControlSnapshot: Array<[HTMLButtonElement | HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, boolean]> = [];
  function lockComparisonControls() {
    // 詳細設定のポップアップ内の入力も、実行中は変更できないようにそろえる（「?」の説明は実行中も開ける）
    const controlSelector = 'button, input, textarea, select';
    runControlSnapshot = [
      ...panel.body.querySelectorAll<HTMLButtonElement | HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(controlSelector),
      ...detailsDialog.body.querySelectorAll<HTMLButtonElement | HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(controlSelector)
    ].filter((control) => !control.classList.contains('kus-lp__help-btn'))
      .map((control) => [control, control.disabled]);
    runControlSnapshot.forEach(([control]) => { control.disabled = true; });
  }
  function unlockComparisonControls() {
    runControlSnapshot.forEach(([control, wasDisabled]) => {
      if (control.isConnected) control.disabled = wasDisabled;
    });
    runControlSnapshot = [];
  }

  async function runDiffTask(busyMessage: string, task: () => Promise<void>) {
    if (jsonImporter.isLoading()) {
      panel.setStatus('設定JSONの読込が完了してから比較してください', 'warn');
      return;
    }
    if (pairFolderLoadActive()) {
      panel.setStatus('フォルダの読込が完了してから比較してください', 'warn');
      return;
    }
    if (profileIoActive) {
      panel.setStatus('比較条件の読込が完了してから比較してください', 'warn');
      return;
    }
    if (diffRunActive) {
      panel.setStatus('比較を実行中です。完了までお待ちください', 'warn');
      return;
    }
    diffRunActive = true;
    lockComparisonControls();
    runBtn.disabled = true;
    runAllBtn.disabled = true;
    runPairsBtn.disabled = true;
    htmlContentMode.disabled = true;
    profileSaveBtn.disabled = true;
    profileLoadBtn.disabled = true;
    setExportControlsEnabled(false);
    try {
      await liteRun(panel, busyMessage, task);
    } finally {
      diffRunActive = false;
      unlockComparisonControls();
      runBtn.disabled = pairFolderLoadActive();
      runAllBtn.disabled = pairFolderLoadActive();
      runPairsBtn.disabled = pairFolderLoadActive();
      htmlContentMode.disabled = false;
      profileSaveBtn.disabled = profileIoActive;
      profileLoadBtn.disabled = profileIoActive;
      setExportControlsEnabled(!!cache);
    }
  }

  runPairsBtn.addEventListener('click', () => {
    if (pairFolderLoadActive()) {
      panel.setStatus('比較元・比較先フォルダの読込が完了してから一括比較してください', 'warn');
      return;
    }
    clearPairValidation();
    const folderMode = pairFolderModeActive();
    if (folderMode) {
      if (!pairFolderStates.source || !pairFolderStates.target) {
        panel.setStatus('フォルダ比較では比較元と比較先の両方で、フォルダかZIPを選択してください。片側だけをAPIで補うことはありません', 'warn');
        (pairFolderStates.source ? targetFolderUi.select : sourceFolderUi.select).focus();
        return;
      }
      if (pairFolderDraftDirty || !pairFolderApplied) {
        panel.setStatus('フォルダ内アプリの対応付けを確認し、「確認済みペアで現在の表を置き換える」を押してください', 'warn');
        pairFolderMapping.scrollIntoView({ block: 'nearest', behavior: 'auto' });
        const activeDraftRows = pairFolderDraftRows.filter((row) => row.included);
        const targetCounts = new Map<string, number>();
        activeDraftRows.forEach((row) => {
          if (row.targetKey) targetCounts.set(row.targetKey, (targetCounts.get(row.targetKey) || 0) + 1);
        });
        const problemIndex = pairFolderDraftRows.findIndex((row) => row.included && (
          !row.targetKey ||
          (targetCounts.get(row.targetKey) || 0) > 1 ||
          (pairFolderMatchNeedsConfirmation(row) && !row.confirmed)
        ));
        if (problemIndex >= 0) {
          const problem = pairFolderDraftRows[problemIndex];
          focusPairFolderMappingControl(!problem.targetKey || (targetCounts.get(problem.targetKey) || 0) > 1
            ? `[data-kus-dl-folder-target="${problemIndex}"]`
            : `[data-kus-dl-folder-confirm="${problemIndex}"]`);
        } else {
          const usedTargets = new Set(activeDraftRows.map((row) => row.targetKey).filter(Boolean));
          const hasUnusedTarget = (pairFolderStates.target?.result.bundles || []).some((target) => !usedTargets.has(target.endpointKey));
          if (!activeDraftRows.length) {
            focusPairFolderMappingControl('[data-kus-dl-folder-include]');
          } else if (hasUnusedTarget && !pairFolderIgnoreUnusedTargets) {
            focusPairFolderMappingControl('[data-kus-dl-folder-ignore-unused]');
          } else {
            pairFolderApplyBtn.focus();
          }
        }
        return;
      }
      const incompleteFolderRow = pairRows.find((entry) => !entry.source.folderBundle || !entry.target.folderBundle);
      if (incompleteFolderRow) {
        panel.setStatus('フォルダ比較の全ペアで、比較元と比較先の設定JSONが必要です。APIへの自動切替は行いません', 'warn');
        incompleteFolderRow.source.app.focus({ preventScroll: true });
        return;
      }
    }
    const prepared = prepareDiffBatchPairs(readPairInputs(), {
      maxPairs: MAX_PAIR_ROWS,
      requireOneToOne: true,
      allowSameEndpoint: folderMode
    });
    if (prepared.issues.length) {
      showPairValidationIssues(prepared.issues);
      panel.setStatus(`${prepared.issues[0].message}${prepared.issues.length > 1 ? `（ほか ${prepared.issues.length - 1}件）` : ''}`, 'warn');
      return;
    }
    if (!prepared.pairs.length) {
      panel.setStatus('比較元と比較先を入力したペアを 1 件以上登録してください', 'warn');
      pairRows[0]?.source.app.focus();
      return;
    }
    if (importedSourceBundle || importedTargetBundle) {
      panel.setStatus('設定JSON読込は1対1比較専用です。読込を解除してからペア一括比較を実行してください', 'warn');
      return;
    }
    const base = readForm();
    if (!base.scopes.length) {
      panel.setStatus(withDetailsHint('比較セクションを 1 つ以上選択してください'), 'warn');
      return;
    }
    const positionalRuleCount = summarizeLiteIgnoreRules(base.ignoreKeys).positionalRules;
    if (positionalRuleCount) {
      panel.setStatus(`配列番号を含む位置依存の無視ルールが ${positionalRuleCount}件あります。並び替えで別の対象を隠すため、削除または安定したパスへ変更してください`, 'warn');
      return;
    }

    cache = null;
    multiXlsxExports = [];
    currentRowKey = '';
    collapsedSections.clear();
    expandedValueKeys.clear();
    toggledRowKeys.clear();
    setCompletionActionsVisible(false);
    setExportControlsEnabled(false);
    summaryText = '';
    resetResultPage();
    resultBox.innerHTML = '';
    cardResult.card.style.display = 'none';
    cardFilter.card.style.display = 'none';
    filterDetails.style.display = 'none';
    reviewEmpty.style.display = '';

    runDiffTask('比較ペアを一括比較中…', async () => {
      let activeIndex = 0;
      const results = await runSequentialDiffBatch(
        prepared.pairs,
        async (pair, context) => {
          const position = activeIndex + 1;
          const sourceText = pair.source.appName || `App ${pair.source.appId}`;
          const targetText = pair.target.appName || `App ${pair.target.appId}`;
          const pairEntry = pairRows[pair.rowNumber - 1];
          const folderSourceBundle = folderMode ? pairEntry?.source.folderBundle?.bundle : null;
          const folderTargetBundle = folderMode ? pairEntry?.target.folderBundle?.bundle : null;
          if (folderMode && (!folderSourceBundle || !folderTargetBundle)) {
            throw new Error(`入力ペア ${pair.rowNumber}: フォルダ設定JSONが不足しています`);
          }
          const out = await runDiffStandalone({
            source: pair.source,
            target: pair.target,
            scopes: base.scopes,
            ignoreKeys: base.ignoreKeys,
            includeSame: base.includeSame,
            normalizationPresetState: base.normalizationPresetState,
            importedSourceBundle: folderMode ? folderSourceBundle : context.importedSourceBundle,
            importedTargetBundle: folderMode ? folderTargetBundle : context.importedTargetBundle,
            onSourceBundle: (bundle: any) => {
              attachKnownAppName(bundle, pair.source.appName);
              if (!folderMode) context.onSourceBundle(bundle);
            },
            onProgress: (side: 'source' | 'target', progress: number, label: string) =>
              panel.setStatus(
                `比較 ${position}/${prepared.pairs.length}・入力ペア ${pair.rowNumber}（${sourceText} → ${targetText}）: ${side === 'source' ? '比較元' : '比較先'}を取得中 (${Math.round(progress * 100)}%: ${label})`,
                'busy'
              ),
            onStatus: (message: string) => panel.setStatus(`比較 ${position}/${prepared.pairs.length}・入力ペア ${pair.rowNumber}（${sourceText} → ${targetText}）: ${message}`, 'busy')
          });
          attachKnownAppName(out.sourceBundle, pair.source.appName);
          attachKnownAppName(out.targetBundle, pair.target.appName);
          return out;
        },
        (pair, index, total) => {
          activeIndex = index;
          panel.setStatus(`比較 ${index + 1}/${total}・入力ペア ${pair.rowNumber}: App ${pair.source.appId} → App ${pair.target.appId}`, 'busy');
        }
      );

      const resultRows: string[] = [];
      let succeeded = 0;
      let failed = 0;
      let incomplete = 0;
      let cancelledPairs = 0;
      results.forEach((result) => {
        const sourceEnv = `${result.pair.source.guestId ? `ゲスト ${result.pair.source.guestId}` : '通常スペース'} / ${result.pair.source.preview ? 'プレビュー' : '本番'}`;
        const targetEnv = `${result.pair.target.guestId ? `ゲスト ${result.pair.target.guestId}` : '通常スペース'} / ${result.pair.target.preview ? 'プレビュー' : '本番'}`;
        if (result.status === 'cancelled') {
          // 利用者の中止。失敗とは数えず、比較していないペアとして残す。
          cancelledPairs += 1;
          const sourceLabel = result.pair.source.appName ? `${result.pair.source.appName}（App ${result.pair.source.appId}）` : `App ${result.pair.source.appId}`;
          const targetLabel = result.pair.target.appName ? `${result.pair.target.appName}（App ${result.pair.target.appId}）` : `App ${result.pair.target.appId}`;
          resultRows.push(`<tr><td>${result.pair.rowNumber}</td><td>${esc(sourceLabel)}<br><small>${esc(sourceEnv)}</small></td><td>${esc(targetLabel)}<br><small>${esc(targetEnv)}</small></td><td class="kus-dl-multi__warn">未実行（中止）<br><small>${result.started ? '取得の途中で中止しました' : '中止により比較していません'}</small></td><td>—</td><td>—</td><td>—</td></tr>`);
          return;
        }
        if (result.status === 'rejected') {
          failed += 1;
          const errorMessage = (result.error as any)?.message || String(result.error);
          const sourceLabel = result.pair.source.appName ? `${result.pair.source.appName}（App ${result.pair.source.appId}）` : `App ${result.pair.source.appId}`;
          const targetLabel = result.pair.target.appName ? `${result.pair.target.appName}（App ${result.pair.target.appId}）` : `App ${result.pair.target.appId}`;
          resultRows.push(`<tr><td>${result.pair.rowNumber}</td><td>${esc(sourceLabel)}<br><small>${esc(sourceEnv)}</small></td><td>${esc(targetLabel)}<br><small>${esc(targetEnv)}</small></td><td class="kus-dl-multi__warn">失敗<br><small>${esc(errorMessage)}</small></td><td>—</td><td>—</td><td>—</td></tr>`);
          return;
        }

        succeeded += 1;
        const out = result.value;
        const sourceName = extractAppNameFromBundle(out.sourceBundle) || result.pair.source.appName;
        const targetName = extractAppNameFromBundle(out.targetBundle) || result.pair.target.appName;
        const sourceLabel = sourceName ? `${sourceName}（App ${result.pair.source.appId}）` : `App ${result.pair.source.appId}`;
        const targetLabel = targetName ? `${targetName}（App ${result.pair.target.appId}）` : `App ${result.pair.target.appId}`;
        const counts = summarizeLiteDiffRows(out.rows || []);
        const changed = contentChangedCount(counts);
        const issueCount = (out.fetchIssues || []).length;
        const needsReview = isIncompleteLiteDiff(out);
        const incompleteReasons = [
          issueCount ? `取得失敗 ${issueCount}件` : '',
          ...partialIssueCountLabels(out.partialIssues),
          hasIncompleteActualDiffTruncation(out.truncation || null)
            ? `差分上限 ${Number(out.truncation?.diffLimit || 0).toLocaleString()}件に到達`
            : ''
        ].filter(Boolean);
        if (needsReview) incomplete += 1;
        const comparedAt = new Date().toISOString();
        const pairNoticeCount = (out.matchingNotices?.items?.length || 0) + (out.matchingNotices?.omitted || 0);
        if (pairNoticeCount > 0) incompleteReasons.push(`対応付けの注意 ${pairNoticeCount}件`);
        const multiExportIndex = multiXlsxExports.push({
          label: `ペア ${result.pair.rowNumber}: ${sourceLabel} → ${targetLabel}`,
          cache: {
            rows: out.rows || [],
            fetchIssues: out.fetchIssues || [],
            partialIssues: out.partialIssues || [],
            sourceBundle: stripComparisonScratchForRetention(out.sourceBundle),
            targetBundle: stripComparisonScratchForRetention(out.targetBundle),
            scopes: base.scopes,
            ignoreKeys: base.ignoreKeys,
            normalizationPresetState: base.normalizationPresetState,
            comparedAt,
            truncation: out.truncation || null,
            matchingNotices: out.matchingNotices || { items: [], omitted: 0 }
          }
        }) - 1;
        const stateLabel = needsReview ? '要確認' : (counts.actual ? '差分あり' : '一致');
        const pairActionLabel = `ペア ${result.pair.rowNumber}・${sourceLabel}から${targetLabel}`;
        resultRows.push(`<tr><td>${result.pair.rowNumber}</td><td>${esc(sourceLabel)}<br><small>${esc(sourceEnv)}</small></td><td>${esc(targetLabel)}<br><small>${esc(targetEnv)}</small></td>` +
          `<td class="${needsReview ? 'kus-dl-multi__warn' : 'kus-dl-multi__ok'}">${stateLabel}</td>` +
          `<td><span class="kus-dl-pair-breakdown"><strong>差分 ${counts.actual}</strong><small>追加 ${counts.added} / 削除 ${counts.removed} / 内容変更 ${changed} / 移動 ${counts.moved}</small></span></td>` +
          `<td>${incompleteReasons.length ? incompleteReasons.map((reason) => esc(reason)).join('<br>') : 'なし'}</td>` +
          `<td><span class="kus-dl-pair-save"><button type="button" class="kus-lp__btn kus-lp__btn--sub" data-kus-dl-multi-html="${multiExportIndex}" aria-label="${esc(`${pairActionLabel}のHTMLを保存`)}">HTML</button><button type="button" class="kus-lp__btn kus-lp__btn--sub" data-kus-dl-multi-xlsx="${multiExportIndex}" aria-label="${esc(`${pairActionLabel}のExcelを保存`)}">Excel</button><button type="button" class="kus-lp__btn kus-lp__btn--sub" data-kus-dl-multi-md="${multiExportIndex}" aria-label="${esc(`${pairActionLabel}のAI向けMarkdownを保存`)}">AI向けMD</button></span></td></tr>`);
      });

      cardResult.card.style.display = '';
      reviewEmpty.style.display = 'none';
      resultBox.innerHTML = `<div class="kus-dl-result"><div class="kus-dl-table-scroll" role="region" aria-label="ペア一括比較結果。横にスクロールできます" tabindex="0"><table class="kus-dl-multi kus-dl-multi--pairs"><caption>ペア一括比較の結果（登録順）</caption><thead><tr><th>No.</th><th>比較元<br><small>変更前</small></th><th>比較先<br><small>変更後</small></th><th>状態</th><th>差分内訳</th><th>確認事項<br><small>不完全な理由</small></th><th>保存</th></tr></thead><tbody>${resultRows.join('')}</tbody></table></div>${multiXlsxBatchSaveMarkup(multiXlsxExports.length)}</div>`;
      const note = [failed ? `失敗 ${failed}件` : '', incomplete ? `要確認 ${incomplete}件` : ''].filter(Boolean).join(' / ');
      if (cancelledPairs) {
        panel.setStatus(`中止しました（${succeeded}/${prepared.pairs.length} 件を比較、残り ${cancelledPairs} 件は未実行）${note ? ` / ${note}` : ''}。比較できた分はExcelなどを各行または一括ボタンから保存できます`, 'warn');
        return;
      }
      panel.setStatus(`${prepared.pairs.length}組中 ${succeeded}組を比較しました${note ? `（${note}）` : ''}。HTML・Excel・Markdown は各行または一括ボタンから保存できます`, failed || incomplete ? 'warn' : 'ok');
    });
  });

  runAllBtn.addEventListener('click', () => {
    const targets = readTargets();
    if (!targets.length) {
      panel.setStatus('比較先アプリIDを 1 件以上入力してください', 'warn');
      return;
    }
    if (importedTargetBundle) {
      panel.setStatus('比較先JSONは単一比較専用です。「差分比較を実行」を使うか、比較先JSONの読込を解除してください', 'warn');
      return;
    }
    const base = readForm();
    if (!base.scopes.length) {
      panel.setStatus(withDetailsHint('比較セクションを 1 つ以上選択してください'), 'warn');
      return;
    }
    const commonValidation = validateLiteDiffStart({
      sourceAppId: base.source.appId,
      sourceGuestId: base.source.guestId,
      scopes: base.scopes,
      ignoreKeys: base.ignoreKeys,
      hasImportedSource: !!importedSourceBundle,
      sourcePreview: base.source.preview,
      targetPreview: base.target.preview,
      targets
    });
    if (commonValidation) {
      panel.setStatus(withDetailsHint(commonValidation), 'warn');
      return;
    }
    cache = null;
    multiXlsxExports = [];
    currentRowKey = '';
    collapsedSections.clear();
    expandedValueKeys.clear();
    toggledRowKeys.clear();
    setCompletionActionsVisible(false);
    setExportControlsEnabled(false);
    summaryText = '';
    resetResultPage();
    resultBox.innerHTML = '';
    cardResult.card.style.display = 'none';
    cardFilter.card.style.display = 'none';
    filterDetails.style.display = 'none';
    reviewEmpty.style.display = '';
    runDiffTask('全比較先を比較中…', async () => {
      const resultRows: string[] = [];
      let sharedSourceBundle = importedSourceBundle;
      // 比較元を再利用した比較では、比較元の内容はどの比較先でも同じになる。結果の保持では 1 つを共有し、
      // 比較先が多いとき（環境内の全アプリなど）に比較元の複製が件数分たまらないようにする。
      let retainedSourceBundle: any = null;
      const autoHtmlPlan = planMultiAutoHtml(targets.length, multiAutoHtml.checkbox.checked);
      const autoExportHtml = autoHtmlPlan.enabled;
      let exported = 0;
      let succeeded = 0;
      let failed = 0;
      let exportFailed = 0;
      let incomplete = 0;
      let cancelledTargets = 0;
      // 中止された比較先（i 以降すべて）を「未実行（中止）」の行として残す。
      const markCancelledTargets = (from: number, interruptedAt: number) => {
        for (let j = from; j < targets.length; j += 1) {
          const rest = targets[j];
          const restLabel = rest.appName ? `${rest.appName}（App ${rest.appId}）` : `App ${rest.appId}`;
          resultRows.push(`<tr><td>${esc(restLabel)}</td><td class="kus-dl-multi__warn">未実行（中止）<br><small>${j === interruptedAt ? '取得の途中で中止しました' : '中止により比較していません'}</small></td><td colspan="6">—</td><td>—</td></tr>`);
        }
        cancelledTargets = targets.length - from;
      };
      for (let i = 0; i < targets.length; i += 1) {
        const t = targets[i];
        if (isCancelRequested()) { markCancelledTargets(i, -1); break; }
        panel.setStatus(`比較中 (${i + 1}/${targets.length}) App:${t.appId}${t.guestId ? ` / Guest:${t.guestId}` : ''}`, 'busy');
        try {
          const reusedSource = !!sharedSourceBundle;
          const out = await runDiffStandalone({
            source: base.source,
            target: t,
            scopes: base.scopes,
            ignoreKeys: base.ignoreKeys,
            includeSame: base.includeSame,
            normalizationPresetState: base.normalizationPresetState,
            importedSourceBundle: sharedSourceBundle,
            onSourceBundle: (bundle: any) => {
              attachKnownAppName(bundle, base.source.appName);
              sharedSourceBundle = bundle;
            },
            onProgress: (side: 'source' | 'target', progress: number, label: string) =>
              panel.setStatus(
                `比較中 (${i + 1}/${targets.length}) ${side === 'source' ? '比較元' : '比較先'}を取得中 (${Math.round(progress * 100)}%: ${label})`,
                'busy'
              ),
            onStatus: (m: string) => panel.setStatus(m, 'busy')
          });
          if (!sharedSourceBundle) sharedSourceBundle = out.sourceBundle;
          attachKnownAppName(out.sourceBundle, base.source.appName);
          attachKnownAppName(out.targetBundle, t.appName);
          // 結果を保持する前に、出力で使わない作業用の値（JS/CSS の本文など）を取り除く。
          // 比較元は再利用する 1 つ（sharedSourceBundle とは別の複製）だけを保持する。
          if (reusedSource && !retainedSourceBundle) retainedSourceBundle = stripComparisonScratchForRetention(out.sourceBundle);
          const sourceForResult = reusedSource ? retainedSourceBundle : stripComparisonScratchForRetention(out.sourceBundle);
          stripComparisonScratchForRetention(out.targetBundle);
          succeeded += 1;
          const counts = summarizeLiteDiffRows(out.rows || []);
          const contentChanged = contentChangedCount(counts);
          const issueCount = (out.fetchIssues || []).length;
          const partialIssueCount = (out.partialIssues || []).length;
          const needsReview = isIncompleteLiteDiff(out);
          const comparedAt = new Date().toISOString();
          if (needsReview) incomplete += 1;

          let exportNote = '';
          const targetCache: DiffCache = {
            rows: out.rows || [],
            fetchIssues: out.fetchIssues || [],
            partialIssues: out.partialIssues || [],
            sourceBundle: sourceForResult,
            targetBundle: out.targetBundle,
            scopes: base.scopes,
            ignoreKeys: base.ignoreKeys,
            normalizationPresetState: base.normalizationPresetState,
            comparedAt,
            truncation: out.truncation || null,
            matchingNotices: out.matchingNotices || { items: [], omitted: 0 }
          };
          if (autoExportHtml) {
            try {
              runExportDiffHtmlStandalone(buildLiteDiffHtmlContext(
                targetCache,
                targetCache.rows,
                'all',
                '全差分',
                htmlContentMode.value
              ));
              exported += 1;
            } catch (e: any) {
              exportNote = ` / HTML出力失敗: ${e?.message || String(e)}`;
              exportFailed += 1;
            }
          }
          const targetLabel = t.appName ? `${t.appName}（App ${t.appId}）` : `App ${t.appId}`;
          const multiNoticeCount = (out.matchingNotices?.items?.length || 0) + (out.matchingNotices?.omitted || 0);
          const multiExportIndex = multiXlsxExports.push({
            label: targetLabel,
            cache: targetCache
          }) - 1;
          resultRows.push(`<tr><td>${esc(targetLabel)}<br><small>${esc(t.guestId ? `ゲスト ${t.guestId}` : '通常スペース')} / ${t.preview ? 'プレビュー' : '本番'}</small></td>` +
            `<td class="${needsReview || exportNote ? 'kus-dl-multi__warn' : 'kus-dl-multi__ok'}">${exportNote ? '出力失敗' : (needsReview ? '要確認' : (counts.actual ? '差分あり' : '一致'))}${esc(exportNote)}</td>` +
            `<td>${counts.actual}</td><td>${counts.added}</td><td>${counts.removed}</td><td>${contentChanged}</td><td>${counts.moved}</td><td>${issueCount}${partialIssueCount ? ` / 未検証 ${partialIssueCount}` : ''}${multiNoticeCount ? ` / 注意 ${multiNoticeCount}` : ''}</td>` +
            `<td><span class="kus-dl-pair-save"><button type="button" class="kus-lp__btn kus-lp__btn--sub" data-kus-dl-multi-html="${multiExportIndex}" aria-label="${esc(`${targetLabel}のHTMLを保存`)}">HTML保存</button><button type="button" class="kus-lp__btn kus-lp__btn--sub" data-kus-dl-multi-xlsx="${multiExportIndex}" aria-label="${esc(`${targetLabel}のExcelを保存`)}">Excel保存</button><button type="button" class="kus-lp__btn kus-lp__btn--sub" data-kus-dl-multi-md="${multiExportIndex}" aria-label="${esc(`${targetLabel}のAI向けMarkdownを保存`)}">AI向けMD保存</button></span></td></tr>`);
        } catch (e: any) {
          if (isRunCancelledError(e)) {
            // 利用者の中止。この比較先を失敗とは数えず、以降の比較先は取得しない。
            markCancelledTargets(i, i);
            break;
          }
          failed += 1;
          const targetLabel = t.appName ? `${t.appName}（App ${t.appId}）` : `App ${t.appId}`;
          resultRows.push(`<tr><td>${esc(targetLabel)}</td><td class="kus-dl-multi__warn">失敗: ${esc(e?.message || String(e))}</td><td colspan="6">—</td><td>—</td></tr>`);
        }
      }
      cardResult.card.style.display = '';
      reviewEmpty.style.display = 'none';
      resultBox.innerHTML = `<div class="kus-dl-result"><div class="kus-dl-table-scroll" role="region" aria-label="1対多比較結果。横にスクロールできます" tabindex="0"><table class="kus-dl-multi"><caption>複数比較の結果（比較元は最初の取得結果を再利用）</caption><thead><tr><th>比較先</th><th>取得状態<br><small>件数より先に確認</small></th><th>差分</th><th>追加<br><small>比較先のみ</small></th><th>削除<br><small>比較元のみ</small></th><th>内容変更</th><th>移動</th><th>取得失敗<br><small>一部未検証</small></th><th>保存</th></tr></thead><tbody>${resultRows.join('')}</tbody></table></div>${multiXlsxBatchSaveMarkup(multiXlsxExports.length)}</div>`;
      const tone = failed || exportFailed || incomplete || cancelledTargets || autoHtmlPlan.suppressedByCount || (autoExportHtml && exported !== targets.length) ? 'warn' : 'ok';
      const note = [failed ? `比較失敗 ${failed}件` : '', exportFailed ? `HTML出力失敗 ${exportFailed}件` : '', incomplete ? `要確認 ${incomplete}件` : ''].filter(Boolean).join(' / ');
      const exportSummary = autoExportHtml
        ? `HTMLの保存を ${exported}/${targets.length}件開始（${getLiteHtmlExportContentLabel(htmlContentMode.value)}）`
        : (autoHtmlPlan.suppressedByCount ? autoHtmlPlan.note : 'HTMLの自動保存はオフです');
      const retainNote = multiRetainNote(succeeded);
      if (cancelledTargets) {
        panel.setStatus(`中止しました（${succeeded}/${targets.length} 件を比較、残り ${cancelledTargets} 件は未実行）${note ? ` / ${note}` : ''}。${exportSummary}。比較できた分は各行または一括ボタンから保存できます${retainNote ? `。${retainNote}` : ''}`, 'warn');
        return;
      }
      panel.setStatus(`${targets.length}件中 ${succeeded}件を比較しました${note ? `（${note}）` : ''}。${exportSummary}。HTML・Excel・Markdown は各行または一括ボタンから保存できます${retainNote ? `。${retainNote}` : ''}`, tone);
    });
  });

  runBtn.addEventListener('click', () => {
    const f = readForm();
    const validation = validateLiteDiffStart({
      sourceAppId: f.source.appId,
      sourceGuestId: f.source.guestId,
      targetAppId: f.target.appId,
      targetGuestId: f.target.guestId,
      sourcePreview: f.source.preview,
      targetPreview: f.target.preview,
      scopes: f.scopes,
      ignoreKeys: f.ignoreKeys,
      hasImportedSource: !!importedSourceBundle,
      hasImportedTarget: !!importedTargetBundle
    });
    if (validation) {
      panel.setStatus(withDetailsHint(validation), 'warn');
      return;
    }
    cache = null;
    multiXlsxExports = [];
    currentRowKey = '';
    collapsedSections.clear();
    expandedValueKeys.clear();
    toggledRowKeys.clear();
    setCompletionActionsVisible(false);
    setExportControlsEnabled(false);
    summaryText = '';
    resetResultPage();
    resultBox.innerHTML = '';
    cardResult.card.style.display = 'none';
    cardFilter.card.style.display = 'none';
    filterDetails.style.display = 'none';
    reviewEmpty.style.display = '';
    runDiffTask('差分比較を実行中…', async () => {
      const out = await runDiffStandalone({
        source: f.source,
        target: f.target,
        scopes: f.scopes,
        ignoreKeys: f.ignoreKeys,
        includeSame: f.includeSame,
        normalizationPresetState: f.normalizationPresetState,
        importedSourceBundle,
        importedTargetBundle,
        onProgress: (side: 'source' | 'target', progress: number, label: string) =>
          panel.setStatus(
            `${side === 'source' ? '比較元' : '比較先'}を取得中 (${Math.round(progress * 100)}%: ${label})`,
            'busy'
          ),
        onStatus: (m: string) => panel.setStatus(m, 'busy')
      });
      attachKnownAppName(out.sourceBundle, f.source.appName);
      attachKnownAppName(out.targetBundle, f.target.appName);
      cache = {
        rows: out.rows,
        fetchIssues: out.fetchIssues || [],
        partialIssues: out.partialIssues || [],
        sourceBundle: out.sourceBundle,
        targetBundle: out.targetBundle,
        scopes: f.scopes,
        ignoreKeys: f.ignoreKeys,
        normalizationPresetState: f.normalizationPresetState,
        comparedAt: new Date().toISOString(),
        truncation: out.truncation || null,
        matchingNotices: out.matchingNotices || { items: [], omitted: 0 }
      };
      announceResultOverview = true;
      summaryText = out.summary?.text || '比較しました';
      refreshFilterSectionOptions();
      rerender();
      setCompletionActionsVisible(true);
      // 比較が終わったらそのまま HTML レポートを保存する（出力ボタンを押す手間を省く）
      try {
        runExportDiffHtmlStandalone(exportCtx(true));
        const incomplete = isIncompleteLiteDiff(out);
        panel.setStatus(`${summaryText} — 差分 HTML レポートのダウンロードを開始しました（${getLiteHtmlExportContentLabel(htmlContentMode.value)}）`, incomplete ? 'warn' : 'ok');
      } catch (e: any) {
        panel.setStatus(`${summaryText} — HTML出力に失敗: ${e?.message || String(e)}`, 'warn');
      }
    });
  });

  bHtml.addEventListener('click', () => {
    try {
      const ctx = exportCtx();
      if (!ctx.rows.length && cache?.rows.length) {
        panel.setStatus('現在のフィルタに該当する行がありません。範囲を「全件」に戻すか、フィルタを見直してください', 'warn');
        return;
      }
      runExportDiffHtmlStandalone(ctx);
      const incomplete = isIncompleteLiteDiff(cache);
      panel.setStatus(`差分 HTML のダウンロードを開始しました（${expRange.value === 'all' ? '全件' : '表示中'} / ${getLiteHtmlExportContentLabel(htmlContentMode.value)}）${incomplete ? ' — 元の比較結果は不完全です' : ''}`, incomplete ? 'warn' : 'ok');
    } catch (e: any) {
      panel.setStatus(`エラー: ${e?.message || String(e)}`, 'err');
    }
  });

  bMd.addEventListener('click', () => {
    if (markdownExportActive || multiXlsxExportActive) return;
    markdownExportActive = true;
    setExportControlsEnabled(false);
    try {
      const snapshot = cache;
      if (!snapshot) throw new Error('先に差分比較を実行してください');
      const ctx = exportCtx(forceFullMarkdownExport);
      const result = runExportDiffMarkdown(buildLiteDiffMarkdownContext(
        snapshot,
        ctx.rawRows,
        ctx.exportMode,
        ctx.exportLabel,
        ctx.filterDescription
      ));
      const incomplete = isIncompleteLiteDiff(snapshot);
      panel.setStatus(`AI向け Markdown のダウンロードを開始しました（${ctx.exportLabel} / ${ctx.rawRows.length}件）: ${result.filename}${incomplete ? ' — 元の比較結果は不完全です' : ''}`, incomplete ? 'warn' : 'ok');
    } catch (e: any) {
      panel.setStatus(`Markdown出力エラー: ${e?.message || String(e)}`, 'err');
    } finally {
      markdownExportActive = false;
      forceFullMarkdownExport = false;
      setExportControlsEnabled(!!cache);
    }
  });

  let xlsxExportActive = false;
  bXlsx.addEventListener('click', async () => {
    if (xlsxExportActive) return;
    const exportStartedAt = Date.now();
    xlsxExportActive = true;
    setExportControlsEnabled(false);
    try {
      const snapshot = cache;
      if (!snapshot) throw new Error('先に差分比較を実行してください');
      const ctx = exportCtx(forceFullXlsxExport);
      if (!ctx.rawRows.length && snapshot.rows.length) {
        panel.setStatus('現在のフィルタに該当する行がありません。範囲を「全件」に戻すか、フィルタを見直してください', 'warn');
        return;
      }
      panel.setStatus('差分一覧 Excel を生成中…', 'busy');
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      const result = runExportDiffXlsx(buildLiteDiffXlsxContext(
        snapshot,
        ctx.rawRows,
        ctx.exportMode,
        ctx.exportLabel,
        ctx.filterDescription,
        currentXlsxOptions()
      ));
      const incomplete = isIncompleteLiteDiff(snapshot);
      panel.setStatus(`差分一覧 Excel のダウンロードを開始しました（${ctx.exportLabel} / ${ctx.rows.length}件）: ${result.filename}${incomplete ? ' — 元の比較結果は不完全です' : ''}`, incomplete ? 'warn' : 'ok');
    } catch (e: any) {
      panel.setStatus(`Excel出力エラー: ${e?.message || String(e)}`, 'err');
    } finally {
      const cooldown = XLSX_EXPORT_COOLDOWN_MS - (Date.now() - exportStartedAt);
      if (cooldown > 0) await new Promise<void>((resolve) => window.setTimeout(resolve, cooldown));
      xlsxExportActive = false;
      forceFullXlsxExport = false;
      setExportControlsEnabled(!!cache);
    }
  });
}
