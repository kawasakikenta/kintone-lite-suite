'use strict';

import { fetchBundle } from '../api.js';
import { pickSettingsBundle } from '../settingsBundleImport.js';
import {
  computeDiffRows,
  countActualDiffRows,
  hasIncompleteActualDiffTruncation,
  summarizeRows
} from '../diff/engine.js';
import { enrichDiffRows } from '../diff/enrich.js';
import { partialIssueCountLabels } from '../diff/export.js';
import { deepClone } from '../utils.js';
import { SECTION_DEFS } from '../constants.js';

function warningInfoForStandalone(rows, fetchIssues, partialIssues: any[] = []) {
  const diffCount = countActualDiffRows(rows || []);
  const issueCount = (fetchIssues || []).length;
  const partialIssueCount = partialIssues.length;
  const total = diffCount + issueCount + partialIssueCount;
  return { threshold: 0, diffCount, issueCount, partialIssueCount, total, exceeded: false };
}

export function collectPartialComparisonIssues(sourceBundle: any, targetBundle: any) {
  const issues: any[] = [];
  const addSide = (bundle: any, side: 'source' | 'target') => {
    Object.entries(bundle?.sections || {}).forEach(([sectionKey, section]: [string, any]) => {
      // どちらかの取得失敗でセクション全体が比較不能なら、未検証を重複計上しない。
      if (sourceBundle?.sections?.[sectionKey]?._fetchError || targetBundle?.sections?.[sectionKey]?._fetchError) return;
      const partial = section?._partial;
      const files: any[] = Array.isArray(partial?.files) ? [...partial.files] : [];
      const fileIds = new Set(files.map((file) => JSON.stringify([String(file?.fileKey || ''), String(file?.fileName || '')])));
      if (sectionKey === 'customizeSettings') {
        // 旧形式やREST応答由来の設定JSONは _partial を持たないため、実際のFILEも調べる。
        for (const platform of ['desktop', 'mobile']) {
          for (const kind of ['js', 'css']) {
            const items = section?.[platform]?.[kind];
            if (!Array.isArray(items)) continue;
            for (const item of items) {
              if (item?.type !== 'FILE' || typeof item._bodyText === 'string') continue;
              const fileName = String(item?.file?.name || '');
              const fileKey = String(item?.file?.fileKey || '');
              const fileId = JSON.stringify([fileKey, fileName]);
              if (fileIds.has(fileId)) continue;
              fileIds.add(fileId);
              files.push({
                fileName,
                fileKey,
                reason: String(item?._bodyUnavailable || 'missing-body'),
                detail: 'ファイル本文を取得・読込できていないため、本文内容を比較できません',
                byteSize: Number(item?.file?.size || 0)
              });
            }
          }
        }
      }
      if (!partial && !files.length) return;
      const sectionLabel = SECTION_DEFS.find((def) => def.key === sectionKey)?.label || sectionKey;
      issues.push({
        sectionKey,
        section: sectionLabel,
        side,
        message: String(partial?.message || '一部データを取得できず、代替情報で比較しました'),
        files: files.map((file: any) => ({
          fileName: String(file?.fileName || ''),
          fileKey: String(file?.fileKey || ''),
          reason: String(file?.reason || ''),
          detail: String(file?.detail || ''),
          byteSize: Number(file?.byteSize || 0)
        }))
      });
    });
  };
  addSide(sourceBundle, 'source');
  addSide(targetBundle, 'target');
  return issues;
}

/**
 * 統合ツールの DOM（ui）に依存せず差分計算だけ行う API。
 * 軽量な単体 UI（差分比較.js）から利用する。
 *
 * @param {{
 *   source: { appId: string, guestId?: string, preview?: boolean },
 *   target: { appId: string, guestId?: string, preview?: boolean },
 *   scopes: string[],
 *   ignoreKeys?: string,
 *   includeSame?: boolean,
 *   normalizationPresetState?: { viewOrder?: boolean, permissionOrder?: boolean, generalArrayOrder?: boolean },
 *   importedSourceBundle?: object,
 *   importedTargetBundle?: object,
 *   onSourceBundle?: (bundle: object) => void,
 *   onStatus?: (msg: string) => void,
 *   onProgress?: (side: 'source'|'target', progress: number, label: string) => void
 * }} opts
 */
export async function runDiffStandalone(opts) {
  const onStatus = typeof opts.onStatus === 'function' ? opts.onStatus : () => {};
  const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : () => {};

  const source = opts.source || ({} as any);
  const target = opts.target || ({} as any);
  const scopes = opts.scopes || [];
  const ignoreKeys = opts.ignoreKeys != null ? String(opts.ignoreKeys) : '';
  const includeSame = !!opts.includeSame;
  const normalizationPresetState = opts.normalizationPresetState || {
    viewOrder: false,
    permissionOrder: false,
    generalArrayOrder: false
  };

  if (!scopes.length) throw new Error('比較セクションを選択してください');
  if (!opts.importedSourceBundle && !String(source.appId || '').trim()) {
    throw new Error('比較元アプリIDを入力してください');
  }
  if (!opts.importedTargetBundle && !String(target.appId || '').trim()) {
    throw new Error('比較先アプリIDを入力してください');
  }

  async function resolveSide(side) {
    const imported = side === 'source' ? opts.importedSourceBundle : opts.importedTargetBundle;
    const params = side === 'source' ? source : target;
    if (imported) {
      return pickSettingsBundle(imported, {
        side,
        appId: String(params.appId || '').trim(),
        sections: scopes
      });
    }
    return fetchBundle({
      appId: String(params.appId || '').trim(),
      guestId: String(params.guestId || '').trim(),
      preview: !!params.preview,
      sections: scopes,
      onProgress: onProgress
        ? (progress, label) => {
            onProgress(side, progress, label);
          }
        : undefined
    });
  }

  onStatus('比較元を取得中...');
  const sourceBundle = deepClone(await resolveSide('source'));
  if (typeof opts.onSourceBundle === 'function') {
    opts.onSourceBundle(deepClone(sourceBundle));
  }
  onStatus('比較先を取得中...');
  const targetBundle = deepClone(await resolveSide('target'));

  onStatus('差分計算中...');
  const diffResult = computeDiffRows(sourceBundle, targetBundle, scopes, ignoreKeys, {
    normalizationPresetState,
    includeSame
  });
  const rows = enrichDiffRows(diffResult.rows, sourceBundle, targetBundle);
  const fetchIssues = diffResult.fetchIssues || [];
  const partialIssues = collectPartialComparisonIssues(sourceBundle, targetBundle);

  // summarizeRows の changed は移動（moved）を含む。画面の概要と同じく、内容変更と移動は重ならない数で示す。
  const s = summarizeRows(rows);
  const warning = warningInfoForStandalone(rows, fetchIssues, partialIssues);
  const truncation = diffResult.truncation?.truncated ? diffResult.truncation : null;
  const actualDiffTruncated = hasIncompleteActualDiffTruncation(truncation);
  const matchingNotices = diffResult.matchingNotices || { items: [], omitted: 0 };
  const noticeCount = matchingNotices.items.length + matchingNotices.omitted;
  const incompleteNotes = [
    actualDiffTruncated ? `差分上限 ${truncation?.diffLimit}件に到達` : '',
    ...partialIssueCountLabels(partialIssues)
  ].filter(Boolean);
  const incompleteNote = incompleteNotes.length ? ` / ⚠ 結果は不完全（${incompleteNotes.join(' / ')}）` : '';
  const droppedSame = Number(truncation?.droppedSame || 0);
  const sameOmissionNote = droppedSame > 0
    ? ` / 同一証跡 ${droppedSame}件を上限により省略${actualDiffTruncated ? '' : '（実差分の走査は完了）'}`
    : '';
  const noticeNote = noticeCount > 0 ? ` / 対応付けの注意 ${noticeCount}件` : '';
  const statusLine = `差分比較完了: 差分 ${countActualDiffRows(rows)}件 / 同一 ${s.same}件 / 取得失敗 ${fetchIssues.length}件 / 一部未検証 ${partialIssues.length}件${warning.exceeded ? ` / 警告 ${warning.total}>=${warning.threshold}` : ''}${incompleteNote}${sameOmissionNote}${noticeNote} (追加:${s.added} / 削除:${s.removed} / 内容変更:${s.changed - s.moved} / 移動:${s.moved})`;
  onStatus(statusLine);

  return {
    rows,
    fetchIssues,
    partialIssues,
    sourceBundle,
    targetBundle,
    truncation,
    matchingNotices,
    summary: {
      text: statusLine,
      counts: s,
      warning
    }
  };
}
