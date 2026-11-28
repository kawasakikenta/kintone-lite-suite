'use strict';

/**
 * JS/CSS 設定の反映前の保存（DOM 非依存）。
 *
 * JS/CSS 設定の反映は全置換のため、外れるファイル（FILE 形式）の本体は、反映後は反映先のプレビューから取り出せなくなる。
 * 書き込みの前に、反映先の今の設定（GET /preview/app/customize.json の応答）を、FILE 形式のファイルの本体（base64。file._content）ごと
 * JSON にする。本体を埋め込んだ JSON は、JS/CSS 設定の「ファイル読込」で読み込めば、取得元のアプリが分からなくても反映できる
 * （planJsConfigFiles が埋め込んだ本体を使い、反映先へアップロードする）。
 *
 * 保存の単位: 反映先が 1 件なら JSON 1 つ。複数の反映先なら反映先ごとの JSON を ZIP 1 つにまとめ、一覧（INDEX.md・manifest.json）を入れる。
 */

import { buildAppFilenameLabel, buildExportFilename, summarizeList } from '../utils.js';
import { embedCustomizeFileContents, type CustomizeFileDownloader } from '../reflect/customizeFiles.js';
import { LiteZip } from '../archive/lite-zip.js';

export const JS_CONFIG_BACKUP_KIND = 'kintone-jsconfig-backup';
export const JS_CONFIG_BACKUP_SET_KIND = 'kintone-jsconfig-backup-set';

/**
 * 保存した JSON・ZIP に入れる取扱注意（設定取得・設計書と同じ言い回し。CUSTOMIZE_BODY_SENSITIVE_NOTE を含む。単体テストで確かめる）。
 * 文字列だけで書く（式にすると、このモジュールを読むだけのほかのツールの配布物にも残るため）。
 */
export const JS_CONFIG_BACKUP_NOTICE = '取扱注意: JS/CSSファイルの本文を含みます（API トークンなどが書かれている場合があります）。共有する前に内容を確認してください';

const PLATFORMS = ['desktop', 'mobile'] as const;
const KINDS = ['js', 'css'] as const;

export interface JsConfigBackupTarget { appId: string; guestId: string; appName?: string }

export interface JsConfigBackupUnavailableFile {
  name: string;
  /** 使っている枠（「PC JS」など。同じファイルを PC とモバイルで使うときは 2 つ） */
  slots: string[];
  reason: string;
  /** この反映で設定から外れる（反映後は反映先から取り出せなくなる）。false なら反映後も反映先に残る */
  removedByApply: boolean;
}

export interface JsConfigBackupCounts {
  /** JS/CSS の件数（PC・モバイル × JS・CSS の合計） */
  entries: number;
  /** FILE 形式の件数（枠ごと） */
  files: number;
  /** 本体を保存できた FILE 形式の件数（枠ごと） */
  savedFiles: number;
  /** URL 形式の件数 */
  urls: number;
}

/** 反映先 1 件分の反映前の保存。blob が保存する JSON（file._content に本体を埋め込んだ customize.json の応答と、_backup の説明）。 */
export interface JsConfigBackup {
  target: JsConfigBackupTarget;
  revision: string;
  /** ISO 8601 */
  savedAt: string;
  /** 単独で保存するときのファイル名。ZIP の中でも同じ名前にする */
  fileName: string;
  blob: Blob;
  counts: JsConfigBackupCounts;
  unavailable: JsConfigBackupUnavailableFile[];
}

/** 保存した JSON の先頭に入れる説明（_backup）。読み込んだ JSON が反映前の保存かどうかの判定にも使う。 */
export interface JsConfigBackupMeta {
  kind: typeof JS_CONFIG_BACKUP_KIND;
  version: 1;
  savedAt: string;
  target: { appId: string; guestId: string; appName: string; environment: 'preview' };
  revision: string;
  counts: JsConfigBackupCounts;
  unavailableFiles: JsConfigBackupUnavailableFile[];
  notice: string;
  howToRestore: string;
}

export function jsConfigBackupSlotLabel(platform: string, kind: string): string {
  return `${platform === 'desktop' ? 'PC' : 'モバイル'} ${String(kind).toUpperCase()}`;
}

/** 反映先の表示（「App 201（営業管理A） / ゲストスペース 7」）。 */
export function jsConfigBackupTargetLabel(target: JsConfigBackupTarget): string {
  return `App ${target.appId}${target.appName ? `（${target.appName}）` : ''}${target.guestId ? ` / ゲストスペース ${target.guestId}` : ''}`;
}

/** 戻し方（JSON 1 つ）。結果の画面と、保存した JSON の _backup に入れる。 */
export function jsConfigBackupRestoreGuide(target: JsConfigBackupTarget): string {
  return `戻し方: このファイルを「JSONの読込・整形・保存」の「ファイル読込」で読み込み、「反映先プレビューへ反映」で App ${target.appId}${target.guestId ? `（ゲストスペース ${target.guestId}）` : ' '}へ反映します。ファイルの本体を含むため、取得元のアプリが分からなくても戻せます。`;
}

/** 戻し方（複数の反映先の ZIP）。 */
export const JS_CONFIG_BACKUP_SET_RESTORE_GUIDE = '戻し方: ZIP を展開し、戻したい反映先の JSON を「JSONの読込・整形・保存」の「ファイル読込」で読み込んで、「反映先プレビューへ反映」でその反映先へ反映します。';

const pad = (n: number) => String(n).padStart(2, '0');
/** ファイル名の日時（utils の nowStamp と同じ YYYYMMDD_HHMMSS）。保存の内容を取った時刻にそろえる。 */
function stampOf(date: Date): string {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}
function localDateTime(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/** ファイル名に入れる反映先（ゲストスペースは先頭に guestN_）。 */
function targetFileLabel(target: JsConfigBackupTarget): string {
  return `${target.guestId ? `guest${target.guestId}_` : ''}${buildAppFilenameLabel(target.appId, target.appName)}`;
}

/** 反映先 1 件分のファイル名: JS_CSS設定_反映前_app201_プレビュー_20261129_101500.json */
export function jsConfigBackupFileName(target: JsConfigBackupTarget, savedAt: Date): string {
  return buildExportFilename('JS_CSS設定_反映前', 'json', { appLabel: targetFileLabel(target), suffix: 'プレビュー', timestamp: stampOf(savedAt) });
}

/** 複数の反映先の ZIP のファイル名: JS_CSS設定_反映前_app201ほか4件_プレビュー_20261129_101500.zip */
export function jsConfigBackupZipName(targets: JsConfigBackupTarget[], savedAt: Date): string {
  const first = targets[0] ? targetFileLabel(targets[0]) : '';
  const label = targets.length > 1 ? `${first}ほか${targets.length - 1}件` : first;
  return buildExportFilename('JS_CSS設定_反映前', 'zip', { appLabel: label, suffix: 'プレビュー', timestamp: stampOf(savedAt) });
}

interface ListedEntry { platform: string; kind: string; item: any }
function listEntries(section: any): ListedEntry[] {
  const entries: ListedEntry[] = [];
  for (const platform of PLATFORMS) for (const kind of KINDS) {
    const list = section?.[platform]?.[kind];
    if (Array.isArray(list)) for (const item of list) entries.push({ platform, kind, item });
  }
  return entries;
}
const isFileEntry = (item: any) => String(item?.type || '').toUpperCase() === 'FILE' && typeof item?.file?.fileKey === 'string' && item.file.fileKey !== '';

/**
 * 反映先の今の設定（customize.json の応答）から、反映前の保存を作る。FILE 形式のファイルの本体を取得して埋め込む（読み取りのみ）。
 * 本体を取得できなかったファイルは、名前と理由（file._contentUnavailable）だけを残し、unavailable に返す（書き込むかは呼び出し側が利用者に確かめる）。
 *
 * @param opts.cached 取得済みの反映先のファイル本体（fileKey → Blob）。同じファイルを取得し直さない
 * @param opts.keptFileKeys 反映後も反映先の設定に残る fileKey（取得できなかったファイルが、この反映で外れるかの判定に使う）
 */
export async function buildJsConfigBackup(
  current: any,
  target: JsConfigBackupTarget,
  opts: { cached?: Map<string, Blob>; keptFileKeys?: ReadonlySet<string>; savedAt?: Date; download?: CustomizeFileDownloader } = {}
): Promise<JsConfigBackup> {
  const savedAt = opts.savedAt || new Date();
  const base = current && typeof current === 'object' && !Array.isArray(current) ? current : {};
  const embedded = await embedCustomizeFileContents(base, { guestId: target.guestId, cached: opts.cached, download: opts.download });
  const section = embedded.section;
  const entries = listEntries(section);
  const files = entries.filter(entry => isFileEntry(entry.item));
  const counts: JsConfigBackupCounts = {
    entries: entries.length,
    files: files.length,
    savedFiles: files.filter(entry => entry.item.file._content && typeof entry.item.file._content === 'object').length,
    urls: entries.filter(entry => String(entry.item?.type || '').toUpperCase() === 'URL').length
  };
  const kept = opts.keptFileKeys || new Set<string>();
  const unavailable: JsConfigBackupUnavailableFile[] = embedded.unavailable.map(item => ({
    name: item.name,
    slots: files.filter(entry => entry.item.file.fileKey === item.fileKey).map(entry => jsConfigBackupSlotLabel(entry.platform, entry.kind)),
    reason: item.reason,
    removedByApply: !kept.has(item.fileKey)
  }));
  const revision = String(base.revision ?? '');
  const meta: JsConfigBackupMeta = {
    kind: JS_CONFIG_BACKUP_KIND,
    version: 1,
    savedAt: savedAt.toISOString(),
    target: { appId: target.appId, guestId: target.guestId, appName: target.appName || '', environment: 'preview' },
    revision,
    counts,
    unavailableFiles: unavailable,
    notice: JS_CONFIG_BACKUP_NOTICE,
    howToRestore: jsConfigBackupRestoreGuide(target)
  };
  // 説明を先頭に置く（開いたときに最初に読める）。続けて kintone の応答（scope・desktop・mobile・revision）をそのまま入れる。
  let text: string;
  try {
    text = JSON.stringify({ _backup: meta, ...section }, null, 2);
  } catch (error) {
    // ブラウザが 1 つの文字列にできる長さ（数百 MB）を超えた。書き込む前に止める
    if (!(error instanceof RangeError)) throw error;
    const bytes = files.reduce((sum, entry) => sum + Number(entry.item.file._content?.byteSize || 0), 0);
    throw new Error(`反映前の設定が大きすぎて 1 つの JSON にできないため、反映を中止しました。まだ書き込んでいません（ファイルの本体 合計 ${formatJsConfigBackupSize(bytes)}）。`);
  }
  return {
    target, revision, savedAt: meta.savedAt,
    fileName: jsConfigBackupFileName(target, savedAt),
    blob: new Blob([text], { type: 'application/json' }),
    counts, unavailable
  };
}

/** 読み込んだ JSON が反映前の保存なら、その説明（_backup）。そうでなければ null。 */
export function readJsConfigBackupMeta(parsed: any): JsConfigBackupMeta | null {
  const meta = parsed && typeof parsed === 'object' ? parsed._backup : null;
  if (!meta || typeof meta !== 'object' || meta.kind !== JS_CONFIG_BACKUP_KIND) return null;
  if (!meta.target || typeof meta.target !== 'object' || !/^\d+$/.test(String(meta.target.appId || ''))) return null;
  return meta as JsConfigBackupMeta;
}

/** 反映前の保存の日時（読み込んだときの表示用。読めなければ空）。 */
export function formatJsConfigBackupTime(iso: unknown): string {
  const date = new Date(String(iso || ''));
  return Number.isNaN(date.getTime()) ? '' : localDateTime(date);
}

export function formatJsConfigBackupSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * 本体を取得できなかったファイルがあるときの確認の文（書き込みの前に止めて選ばせる）。
 * この反映で外れるファイルは、反映後は取り出せなくなることを示す。
 */
export function describeIncompleteJsConfigBackups(backups: JsConfigBackup[]): string {
  const incomplete = backups.filter(backup => backup.unavailable.length);
  const total = incomplete.reduce((sum, backup) => sum + backup.unavailable.length, 0);
  const removed = incomplete.reduce((sum, backup) => sum + backup.unavailable.filter(item => item.removedByApply).length, 0);
  const multi = backups.length > 1;
  const lines: string[] = [];
  for (const backup of incomplete) {
    if (multi) lines.push(`${jsConfigBackupTargetLabel(backup.target)}:`);
    for (const item of backup.unavailable) {
      lines.push(`${multi ? '  ' : ''}・${item.slots.join('・') || 'JS/CSS'}: ${item.name}（${item.reason}）: ${item.removedByApply ? 'この反映で外れるため、反映後は取り出せなくなります' : '反映後も反映先に残ります'}`);
    }
  }
  return [
    `反映前の設定を保存するために、JS/CSS ファイル ${total}件の本体を取得しようとしましたが、取得できませんでした${multi ? `（${incomplete.length}件の反映先）` : ''}。`,
    summarizeList(lines, 30),
    removed ? `この反映で外れる ${removed}件は、保存したファイルからも戻せません（名前だけを保存します）。` : '保存するファイルには、このファイルの名前だけが入ります（本体は入りません）。',
    '時間をおいて実行し直すと取得できることがあります。',
    'それでも反映しますか？（「キャンセル」を選ぶと、保存も書き込みもせずに止めます）'
  ].join('\n');
}

/** 最終確認に示す、反映前の保存の 1 行（反映先 1 件）。 */
export function describeJsConfigBackupLine(backup: JsConfigBackup): string {
  const c = backup.counts;
  const missing = backup.unavailable.length ? `。本体を取得できなかった ${backup.unavailable.length}件は名前だけを保存します` : '';
  return `反映前の設定を保存します: ${backup.fileName}（反映先の今の JS/CSS ${c.entries}件・FILE ${c.savedFiles}件の本体を含む・${formatJsConfigBackupSize(backup.blob.size)}${missing}）`;
}

/** 最終確認に示す、反映前の保存の 1 行（複数の反映先の ZIP）。 */
export function describeJsConfigBackupSetLine(backups: JsConfigBackup[], zipName: string): string {
  const files = backups.reduce((sum, backup) => sum + backup.counts.savedFiles, 0);
  const missing = backups.reduce((sum, backup) => sum + backup.unavailable.length, 0);
  const bytes = backups.reduce((sum, backup) => sum + backup.blob.size, 0);
  return `反映前の設定を保存します: ${zipName}（${backups.length}件の反映先の今の設定を反映先ごとの JSON にして ZIP 1 つにまとめます。FILE ${files}件の本体を含む・圧縮前 ${formatJsConfigBackupSize(bytes)}${missing ? `。本体を取得できなかった ${missing}件は名前だけを保存します` : ''}）`;
}

export interface JsConfigBackupSetManifest {
  kind: typeof JS_CONFIG_BACKUP_SET_KIND;
  version: 1;
  savedAt: string;
  environment: 'preview';
  notice: string;
  howToRestore: string;
  targetCount: number;
  targets: Array<{ entry: string; appId: string; guestId: string; appName: string; revision: string; counts: JsConfigBackupCounts; unavailableFiles: JsConfigBackupUnavailableFile[] }>;
}

/** ZIP に入れる INDEX.md（反映先・revision・ファイル数・取得できなかったファイル）。 */
export function buildJsConfigBackupIndexMarkdown(manifest: JsConfigBackupSetManifest): string {
  // アプリ名・ファイル名・理由の HTML のタグ・リンクの記法（[）・表の区切りが、表示したときに働かないよう逃がす（バックスラッシュを先に逃がす）
  const cell = (v: unknown) => String(v ?? '-').replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\[/g, '\\[').replace(/</g, '&lt;').replace(/\r?\n/g, ' ');
  const savedAt = formatJsConfigBackupTime(manifest.savedAt) || manifest.savedAt;
  const label = (t: { appId: string; appName: string }) => `App ${t.appId}${t.appName ? ` ${t.appName}` : ''}`;
  const lines = [
    '# JS/CSS 設定 反映前の保存',
    '',
    `- 保存日時: ${savedAt}`,
    `- 反映先: ${manifest.targetCount}件（いずれもプレビュー）`,
    `- ${manifest.notice}`,
    `- ${manifest.howToRestore}`,
    '',
    '## 反映先ごとの保存',
    '',
    '| 反映先 | ゲストスペースID | revision | JS/CSS の件数 | FILE（本体を保存 / 全体） | 取得できなかったファイル | 保存したファイル |',
    '| --- | --- | --- | --- | --- | --- | --- |'
  ];
  for (const t of manifest.targets) {
    lines.push(`| ${cell(label(t))} | ${cell(t.guestId || '-')} | ${cell(t.revision || '-')} | ${t.counts.entries} | ${t.counts.savedFiles} / ${t.counts.files} | ${t.unavailableFiles.length} | ${cell(t.entry)} |`);
  }
  const missing = manifest.targets.flatMap(t => t.unavailableFiles.map(item => ({ t, item })));
  if (missing.length) {
    lines.push('', '## 本体を取得できなかったファイル', '', '名前だけを保存しています。この反映で外れるファイルは、このZIPからは戻せません。', '', '| 反映先 | 枠 | ファイル名 | 理由 | この反映で |', '| --- | --- | --- | --- | --- |');
    for (const { t, item } of missing) {
      lines.push(`| ${cell(label(t))} | ${cell(item.slots.join('・') || '-')} | ${cell(item.name)} | ${cell(item.reason)} | ${item.removedByApply ? '外れる' : '残る'} |`);
    }
  }
  return lines.join('\n') + '\n';
}

/** 複数の反映先の反映前の保存を、ZIP 1 つにまとめる（反映先ごとの JSON と INDEX.md・manifest.json）。 */
export async function buildJsConfigBackupZip(backups: JsConfigBackup[], opts: { savedAt: Date; fileName?: string }): Promise<{ fileName: string; blob: Blob; manifest: JsConfigBackupSetManifest }> {
  const used = new Set<string>();
  const targets: JsConfigBackupSetManifest['targets'] = backups.map(backup => {
    // 反映先ごとの名前はアプリIDとゲストスペースIDを含むので重ならないが、念のため大文字小文字の違いも含めて避ける
    let entry = backup.fileName;
    for (let n = 2; used.has(entry.toLowerCase()); n++) entry = backup.fileName.replace(/\.json$/, `_${n}.json`);
    used.add(entry.toLowerCase());
    return { entry, appId: backup.target.appId, guestId: backup.target.guestId, appName: backup.target.appName || '', revision: backup.revision, counts: backup.counts, unavailableFiles: backup.unavailable };
  });
  const manifest: JsConfigBackupSetManifest = {
    kind: JS_CONFIG_BACKUP_SET_KIND,
    version: 1,
    savedAt: opts.savedAt.toISOString(),
    environment: 'preview',
    notice: JS_CONFIG_BACKUP_NOTICE,
    howToRestore: JS_CONFIG_BACKUP_SET_RESTORE_GUIDE,
    targetCount: backups.length,
    targets
  };
  // 一覧を先頭に置く（展開しなくても最初に読める）
  const zip = new LiteZip();
  zip.file('INDEX.md', buildJsConfigBackupIndexMarkdown(manifest));
  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  backups.forEach((backup, index) => zip.file(targets[index].entry, backup.blob));
  const blob = await zip.generateAsync({ type: 'blob' });
  return { fileName: opts.fileName || jsConfigBackupZipName(backups.map(backup => backup.target), opts.savedAt), blob, manifest };
}
