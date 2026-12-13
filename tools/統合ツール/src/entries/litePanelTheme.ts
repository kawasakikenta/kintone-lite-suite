'use strict';

/**
 * 全 lite パネル（差分／反映／フィールド／JS設定／設定取得／設計書／ER／プロセス／レコード）が
 * 共有する統一テーマ＆コンポーネントファクトリ。
 *
 * - スタイルは 1 回だけ <style> 注入（id=`kus-lp-theme-styles`）
 * - 機能ごとのアクセント色は `createLitePanel({ accent })` で切替
 * - 旧 `liteMount.ts` / `litePanelHelpers.ts` の API はこのファイル経由で再エクスポート
 */

import { extractAppIdFromInput, extractGuestIdFromInput } from '../handlers/diffFocus.js';
import { setComponentUi } from '../ui/components.js';
import { setRootElement } from '../ui/dialog.js';
import { activeRun, beginRun, endRun, isRunCancelledError, requestCancel as requestRunCancel, type RunToken } from '../runControl.js';
import { canonicalAppId, copyTextToClipboard, downloadText, normalizeIdInputText, nowStamp, sanitizeFilenamePart } from '../utils.js';
import { kintoneErrorDetailsOf, summarizeKintoneErrorDetails } from '../kintoneErrorDetail.js';

export { copyTextToClipboard };

const STYLE_ID = 'kus-lp-theme-styles';

const ACCENTS: Record<string, { from: string; via: string; to: string; chip: string; ring: string }> = {
  diff:    { from: '#1d4ed8', via: '#2563eb', to: '#0ea5e9', chip: '#dbeafe', ring: 'rgba(37,99,235,.16)' },
  reflect: { from: '#b91c1c', via: '#dc2626', to: '#f97316', chip: '#fee2e2', ring: 'rgba(220,38,38,.18)' },
  deploy:  { from: '#4c0519', via: '#881337', to: '#be123c', chip: '#ffe4e6', ring: 'rgba(136,19,55,.22)' },
  field:   { from: '#6d28d9', via: '#7c3aed', to: '#a855f7', chip: '#ede9fe', ring: 'rgba(124,58,237,.18)' },
  jsconfig:{ from: '#0f766e', via: '#0d9488', to: '#22d3ee', chip: '#ccfbf1', ring: 'rgba(13,148,136,.18)' },
  settings:{ from: '#0369a1', via: '#0284c7', to: '#22d3ee', chip: '#e0f2fe', ring: 'rgba(2,132,199,.18)' },
  design:  { from: '#854d0e', via: '#a16207', to: '#facc15', chip: '#fef9c3', ring: 'rgba(161,98,7,.18)' },
  er:      { from: '#0f766e', via: '#15803d', to: '#84cc16', chip: '#dcfce7', ring: 'rgba(21,128,61,.18)' },
  process: { from: '#9a3412', via: '#ea580c', to: '#f59e0b', chip: '#ffedd5', ring: 'rgba(234,88,12,.18)' },
  record:  { from: '#1e293b', via: '#334155', to: '#64748b', chip: '#e2e8f0', ring: 'rgba(51,65,85,.18)' }
};

export type AccentKey = keyof typeof ACCENTS;

const THEME_CSS = `
@keyframes kus-lp-spin { to { transform: rotate(360deg); } }
@keyframes kus-lp-fade-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
@keyframes kus-lp-indeterminate { from { transform: translateX(-100%); } to { transform: translateX(350%); } }

.kus-lp{
  --c-bg:#ffffff;
  --c-surface:#f8fafc;
  --c-surface-2:#f1f5f9;
  --c-border:#e2e8f0;
  --c-border-strong:#cbd5e1;
  --c-text:#0f172a;
  --c-text-2:#334155;
  --c-muted:#475569;
  --c-link:#2563eb;
  --c-ok-bg:#ecfdf5;
  --c-ok-fg:#065f46;
  --c-ok-bd:#a7f3d0;
  --c-err-bg:#fef2f2;
  --c-err-fg:#991b1b;
  --c-err-bd:#fecaca;
  --c-warn-bg:#fffbeb;
  --c-warn-fg:#92400e;
  --c-warn-bd:#fde68a;
  --c-info-bg:#eff6ff;
  --c-info-fg:#1e3a8a;
  --c-info-bd:#bfdbfe;
  --c-accent-from:#1d4ed8;
  --c-accent-via:#2563eb;
  --c-accent-to:#0ea5e9;
  --c-accent-chip:#dbeafe;
  --c-accent-ring:rgba(37,99,235,.16);

  position:fixed;
  z-index:999999;
  top:max(16px,2vh);
  right:max(16px,2vw);
  box-sizing:border-box;
  width:min(560px,calc(100vw - max(32px,4vw)));
  max-height:min(92vh,920px);
  overflow:hidden;
  display:flex;
  flex-direction:column;
  background:var(--c-bg);
  border:1px solid var(--c-border);
  border-radius:18px;
  box-shadow:0 4px 6px -1px rgba(15,23,42,.08),0 28px 60px -12px rgba(15,23,42,.30);
  font:14px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI","Hiragino Sans","Noto Sans JP",sans-serif;
  color:var(--c-text);
  animation:kus-lp-fade-in .18s ease-out;
}
/* ドラッグ移動中は文字選択と遷移を止める。animation は触らない（none から戻すと、開いたときのフェードインがドラッグのたびにやり直される） */
.kus-lp--dragging{user-select:none;transition:none}
.kus-lp--dragging .kus-lp__hero{cursor:grabbing}
/* 最小化: ヒーローだけ残して本文を畳む（kintone 画面を確認しやすくする） */
.kus-lp--collapsed .kus-lp__body{display:none!important}
.kus-lp--collapsed .kus-lp__hero{padding-bottom:16px}

.kus-lp__hero{
  flex-shrink:0;
  position:relative;
  padding:16px 18px 18px;
  color:#fff;
  background:linear-gradient(125deg,var(--c-accent-from) 0%,var(--c-accent-via) 45%,var(--c-accent-to) 100%);
  display:flex;
  align-items:flex-start;
  justify-content:space-between;
  gap:12px;
  cursor:grab;
  touch-action:none;
}
.kus-lp__hero-main{min-width:0;flex:1}
.kus-lp__hero-actions{display:flex;align-items:center;gap:6px;flex-shrink:0;cursor:auto}
/* 狭い画面では経過時間の文字を隠し（スピナーは残す）ボタンを詰めて、タイトルが 1 文字ずつ折り返すのを防ぐ */
@media(max-width:560px){.kus-lp__elapsed{font-size:0;gap:0}.kus-lp__hero-actions{gap:4px}.kus-lp__close,.kus-lp__toggle,.kus-lp__cancel{padding:6px 8px;font-size:12.5px}.kus-lp__toggle{min-width:30px}}
.kus-lp__elapsed{
  font-size:12.5px;font-weight:600;color:rgba(255,255,255,.9);white-space:nowrap;
  font-variant-numeric:tabular-nums;display:inline-flex;align-items:center;gap:5px;
}
.kus-lp__elapsed::before{
  content:'';display:inline-block;width:9px;height:9px;border-radius:50%;
  border:2px solid rgba(255,255,255,.85);border-top-color:transparent;animation:kus-lp-spin .8s linear infinite;
}
.kus-lp__elapsed--done{font-weight:500;color:rgba(255,255,255,.8)}
/* 完了後の「前回 …」表示ではスピナーを出さない */
.kus-lp__elapsed--done::before{display:none;animation:none}
/* 実行中の進捗ストリップ（ヒーロー下端） */
.kus-lp__progress{position:absolute;left:0;right:0;bottom:0;height:3px;overflow:hidden;background:rgba(255,255,255,.22);display:none;z-index:1}
.kus-lp[aria-busy="true"] .kus-lp__progress{display:block}
.kus-lp__progress::after{content:'';position:absolute;top:0;bottom:0;left:0;width:30%;background:#fff;opacity:.95;animation:kus-lp-indeterminate 1.4s ease-in-out infinite}
.kus-lp__title{margin:0;font-size:18px;font-weight:700;line-height:1.25;letter-spacing:.01em;display:flex;align-items:center;gap:8px}
.kus-lp__title-icon{display:inline-flex;width:22px;height:22px;align-items:center;justify-content:center;background:rgba(255,255,255,.22);border-radius:7px}
.kus-lp__subtitle{margin:4px 0 0;font-size:13px;color:rgba(255,255,255,.85);line-height:1.45}
.kus-lp__badge-row{margin-top:8px;display:flex;flex-wrap:wrap;gap:5px}
.kus-lp__badge{
  display:inline-flex;align-items:center;gap:4px;
  font-size:12.5px;font-weight:700;letter-spacing:.02em;
  background:rgba(255,255,255,.22);padding:3px 9px;border-radius:999px;color:#fff;
}
/* 影響範囲のバッジ: 読み取り専用（緑）/ プレビューへ書き込み（橙）/ 本番データを変更（赤） */
.kus-lp__badge--read{background:#047857;border:1px solid rgba(255,255,255,.35)}
.kus-lp__badge--preview{background:#c2410c;border:1px solid rgba(255,255,255,.35)}
.kus-lp__badge--production{background:#b91c1c;border:1px solid rgba(255,255,255,.45)}
.kus-lp__close,.kus-lp__toggle,.kus-lp__cancel{
  flex-shrink:0;border:1px solid rgba(255,255,255,.45);background:rgba(255,255,255,.12);
  color:#fff;border-radius:10px;padding:6px 12px;font-size:13px;font-weight:600;cursor:pointer;
  font-family:inherit;line-height:1.3;
  transition:background .12s ease;
}
.kus-lp__toggle{padding:6px 9px;min-width:34px}
.kus-lp__cancel{background:rgba(254,202,202,.30);border-color:rgba(254,226,226,.85)}
.kus-lp__close:hover,.kus-lp__toggle:hover{background:rgba(255,255,255,.24)}
.kus-lp__cancel:hover{background:rgba(254,202,202,.48)}
.kus-lp__close:disabled,.kus-lp__toggle:disabled,.kus-lp__cancel:disabled{opacity:.55;cursor:not-allowed}

/* キーボード操作の現在位置をすべての lite パネルで見えるようにする */
.kus-lp :is(button,input,select,textarea,summary,a,[tabindex]):focus-visible{outline:3px solid var(--c-accent-via);outline-offset:2px}
.kus-lp__hero :is(button):focus-visible{outline-color:#fff}
@media(prefers-reduced-motion:reduce){
  .kus-lp,.kus-lp *,.kus-lp *::before,.kus-lp *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
  .kus-lp__progress::after{width:100%;opacity:.6}
}

.kus-lp__body{padding:16px 18px 18px;overflow-y:auto;flex:1;min-height:0}
.kus-lp__body::-webkit-scrollbar{width:10px;height:10px}
.kus-lp__body::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:8px;border:2px solid transparent;background-clip:padding-box}
.kus-lp__body::-webkit-scrollbar-thumb:hover{background:#94a3b8;background-clip:padding-box;border:2px solid transparent}

.kus-lp__hint{
  font-size:13px;color:var(--c-muted);line-height:1.55;margin:0 0 14px;
  padding:10px 12px;background:var(--c-surface);border-radius:10px;border:1px solid var(--c-border);
}
.kus-lp__hint strong{color:var(--c-text-2)}

/* ===== Tab bar (lite 内タブ) ===== */
.kus-lp__tabs{
  display:flex;flex-wrap:wrap;gap:4px;border-bottom:1px solid var(--c-border);
  margin:0 0 14px;padding:0;
}
.kus-lp__tab{
  position:relative;background:transparent;border:none;cursor:pointer;
  padding:8px 12px 9px;font-size:13px;font-weight:600;color:var(--c-muted);
  border-radius:8px 8px 0 0;
}
.kus-lp__tab:hover{color:var(--c-text-2);background:var(--c-surface)}
.kus-lp__tab[aria-selected="true"]{color:var(--c-accent-via);background:transparent}
.kus-lp__tab[aria-selected="true"]::after{
  content:'';position:absolute;left:8px;right:8px;bottom:-1px;height:2px;border-radius:2px;
  background:linear-gradient(90deg,var(--c-accent-via),var(--c-accent-to));
}
.kus-lp [hidden]{display:none!important}

/* ===== Card ===== */
.kus-lp__card{
  background:var(--c-bg);
  border:1px solid var(--c-border);
  border-radius:12px;
  padding:14px 16px;
  margin-bottom:12px;
}
.kus-lp__card--soft{background:var(--c-surface)}
.kus-lp__card-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:-2px 0 10px;padding-bottom:8px;border-bottom:1px solid var(--c-border)}
.kus-lp__card-title{font-size:13px;font-weight:700;color:var(--c-text-2);text-transform:uppercase;letter-spacing:.06em;margin:0;display:flex;align-items:center;gap:6px}
.kus-lp__card-num{
  display:inline-flex;width:18px;height:18px;align-items:center;justify-content:center;
  background:var(--c-accent-chip);color:var(--c-accent-via);font-size:12.5px;font-weight:700;border-radius:999px;
}
.kus-lp__card-actions{display:flex;gap:6px}

/* ===== Row (label + control) ===== */
.kus-lp__row{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin-bottom:10px}
.kus-lp__row:last-child{margin-bottom:0}
.kus-lp__row--block{display:block}
.kus-lp__row--block > .kus-lp__label{display:block;margin-bottom:5px}
.kus-lp__label{font-size:13px;font-weight:600;color:var(--c-text-2);min-width:5em}

/* ===== Inputs ===== */
.kus-lp__input,.kus-lp__textarea,.kus-lp__select{
  appearance:none;
  border:1px solid var(--c-border);
  border-radius:8px;padding:7px 10px;font-size:14px;
  background:var(--c-bg);color:var(--c-text);
  outline:none;transition:border-color .15s,box-shadow .15s;
  font-family:inherit;
}
.kus-lp__input:focus,.kus-lp__textarea:focus,.kus-lp__select:focus{
  border-color:var(--c-accent-via);box-shadow:0 0 0 3px var(--c-accent-ring);
}
.kus-lp__input--id{width:min(120px,36vw)}
.kus-lp__input--guest{width:min(110px,32vw)}
.kus-lp__input--narrow{width:min(120px,40vw)}
.kus-lp__input--medium{width:min(180px,52vw)}
.kus-lp__input--wide{flex:1;min-width:160px}
.kus-lp__input--full{width:100%;box-sizing:border-box}
.kus-lp__textarea{width:100%;box-sizing:border-box;min-height:60px;resize:vertical}
.kus-lp__textarea--code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px;background:var(--c-surface)}
.kus-lp__file{font-size:13px;padding:5px 0}

/* ===== Checkbox / chip ===== */
.kus-lp__check{font-size:13px;color:var(--c-text-2);display:inline-flex;align-items:center;gap:6px;cursor:pointer;user-select:none}
.kus-lp__check input{width:14px;height:14px;accent-color:var(--c-accent-via);margin:0}
.kus-lp__check-grid{display:flex;flex-wrap:wrap;gap:8px 12px;margin-bottom:10px}

.kus-lp__chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.kus-lp__chip{
  display:inline-flex;align-items:center;gap:6px;
  font-size:13px;color:var(--c-text-2);
  background:var(--c-bg);border:1px solid var(--c-border-strong);
  border-radius:999px;padding:4px 10px 4px 7px;cursor:pointer;user-select:none;
  transition:background .12s,border-color .12s;
}
.kus-lp__chip:hover{background:var(--c-surface);border-color:#94a3b8}
.kus-lp__chip input{accent-color:var(--c-accent-via);width:13px;height:13px;margin:0}
.kus-lp__chip:has(input:checked){background:var(--c-accent-chip);border-color:var(--c-accent-via);color:var(--c-accent-from);font-weight:600}

/* ===== Buttons ===== */
.kus-lp__btn{
  appearance:none;border:1px solid transparent;border-radius:10px;
  font-family:inherit;font-size:14px;font-weight:600;cursor:pointer;
  padding:8px 14px;display:inline-flex;align-items:center;justify-content:center;gap:6px;
  transition:filter .12s,transform .04s,background .12s,border-color .12s;
}
.kus-lp__btn:active{transform:scale(.98)}
.kus-lp__btn[disabled],.kus-lp__btn:disabled{opacity:.55;cursor:not-allowed}

.kus-lp__btn--primary{background:linear-gradient(180deg,var(--c-accent-via),var(--c-accent-from));color:#fff;box-shadow:0 2px 4px var(--c-accent-ring)}
.kus-lp__btn--primary:hover:not(:disabled){filter:brightness(1.06)}

.kus-lp__btn--run{width:100%;padding:11px 16px;font-size:14px;font-weight:700;background:linear-gradient(180deg,var(--c-accent-via),var(--c-accent-from));color:#fff;box-shadow:0 2px 6px var(--c-accent-ring)}
.kus-lp__btn--run:hover:not(:disabled){filter:brightness(1.07)}

.kus-lp__btn--ghost{background:var(--c-surface);color:var(--c-text-2);border-color:var(--c-border-strong)}
.kus-lp__btn--ghost:hover:not(:disabled){background:#fff;border-color:#94a3b8}

.kus-lp__btn--sub{background:linear-gradient(180deg,#fff,var(--c-surface-2));color:var(--c-text-2);border-color:var(--c-border-strong);font-size:13px;padding:7px 10px}
.kus-lp__btn--sub:hover:not(:disabled){background:#fff;border-color:#94a3b8}

.kus-lp__btn--danger{background:linear-gradient(180deg,#ef4444,#b91c1c);color:#fff;box-shadow:0 2px 4px rgba(220,38,38,.25)}
.kus-lp__btn--danger:hover:not(:disabled){filter:brightness(1.05)}

.kus-lp__btn-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}
.kus-lp__btn-row--stack{flex-direction:column}
.kus-lp__btn-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
@media(max-width:380px){.kus-lp__btn-grid{grid-template-columns:1fr}}

/* ===== Status ===== */
.kus-lp__status{
  margin-top:12px;padding:10px 12px;border-radius:10px;font-size:13px;line-height:1.5;
  border:1px solid var(--c-border);background:var(--c-surface-2);color:var(--c-text-2);
  min-height:2.6em;display:flex;align-items:flex-start;gap:8px;
}
.kus-lp__status--ok{background:var(--c-ok-bg);color:var(--c-ok-fg);border-color:var(--c-ok-bd)}
.kus-lp__status--err{background:var(--c-err-bg);color:var(--c-err-fg);border-color:var(--c-err-bd)}
.kus-lp__status--warn{background:var(--c-warn-bg);color:var(--c-warn-fg);border-color:var(--c-warn-bd)}
.kus-lp__status--info{background:var(--c-info-bg);color:var(--c-info-fg);border-color:var(--c-info-bd)}
.kus-lp__status--busy{background:#eff6ff;color:#1e40af;border-color:#bfdbfe}
.kus-lp__status-icon{font-size:14px;line-height:1.2;flex:0 0 auto}
/* 部分成功や API コンテキストなど複数行のメッセージを改行のまま表示する */
.kus-lp__status-text{min-width:0;white-space:pre-wrap;word-break:break-word}
.kus-lp__status-busy::before{
  content:'';display:inline-block;width:10px;height:10px;border-radius:50%;
  border:2px solid var(--c-muted);border-top-color:transparent;animation:kus-lp-spin .8s linear infinite;
}

/* ===== Result / Log ===== */
.kus-lp__result{
  margin-top:10px;padding:11px 13px;background:#0f172a;color:#e2e8f0;border-radius:10px;
  font:12.5px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
  white-space:pre-wrap;word-break:break-word;max-height:240px;overflow:auto;
  border:1px solid #1e293b;
}
.kus-lp__result--empty{display:none}
/* ログ右上に貼り付くコピー／保存操作（ログ本文の選択・スクロールを妨げない） */
.kus-lp__result-tools{float:right;position:sticky;top:0;margin:-4px -6px 4px 8px;display:flex;gap:4px}
.kus-lp__result-copy,.kus-lp__result-save{
  padding:3px 8px;font:600 12px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI","Hiragino Sans","Noto Sans JP",sans-serif;
  color:#cbd5e1;background:rgba(30,41,59,.92);border:1px solid #334155;border-radius:7px;cursor:pointer;white-space:nowrap;
}
.kus-lp__result-copy:hover,.kus-lp__result-save:hover{color:#fff;background:#334155}
.kus-lp__result-copy[data-copied="true"],.kus-lp__result-save[data-copied="true"]{color:#bbf7d0;border-color:#166534}
.kus-lp__panel-html{
  margin-top:10px;border:1px solid var(--c-border);border-radius:10px;
  background:var(--c-surface);max-height:240px;overflow:auto;font-size:13px;
}
.kus-lp__panel-html--empty{display:none}
.kus-lp__panel-html table{border-collapse:collapse;width:100%}
.kus-lp__panel-html th,.kus-lp__panel-html td{padding:6px 8px;border-bottom:1px solid var(--c-border);text-align:left}
.kus-lp__panel-html th{background:var(--c-surface-2);font-weight:600;font-size:12.5px;color:var(--c-text-2)}
/* 結果の表が長いとき、スクロールしても列の見出しを残す（border-collapse では見出しの下線が一緒に動かないため影で引く） */
.kus-lp__panel-html thead th{position:sticky;top:0;z-index:1;box-shadow:inset 0 -1px 0 var(--c-border)}

/* ===== Misc ===== */
.kus-lp__note{font-size:13px;color:var(--c-muted);line-height:1.5;margin:-4px 0 10px}
.kus-lp__note--warn{color:var(--c-warn-fg);padding:7px 10px;background:var(--c-warn-bg);border:1px solid var(--c-warn-bd);border-radius:8px;margin:6px 0}
/* ===== カードの「?」ヘルプ（補足説明の吹き出し） ===== */
.kus-lp__help-btn{flex-shrink:0;width:26px;height:26px;border-radius:50%;border:1px solid var(--c-border-strong);background:#fff;color:var(--c-text-2);font:700 13px/1 inherit;font-family:inherit;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.kus-lp__help-btn:hover,.kus-lp__help-btn--open{background:var(--c-accent-chip);border-color:var(--c-accent-via);color:var(--c-accent-from)}
.kus-lp__help-pop{margin:-4px 0 12px;padding:10px 12px;border:1px solid var(--c-info-bd);background:var(--c-info-bg);border-radius:10px;color:var(--c-text-2);font-size:13px;line-height:1.55;animation:kus-lp-fade-in .12s ease-out}
.kus-lp__help-pop[hidden]{display:none}
.kus-lp__help-item{margin:0 0 6px;color:var(--c-text-2);font-size:13px;line-height:1.55}
.kus-lp__help-item:last-child{margin-bottom:0}
/* ===== ポップアップ（詳細設定・ほかの操作） ===== */
.kus-lp__dialog{box-sizing:border-box;width:min(640px,calc(100vw - 32px));max-height:min(88vh,860px);padding:0;border:1px solid var(--c-border);border-radius:16px;background:var(--c-bg);color:var(--c-text);box-shadow:0 28px 60px -12px rgba(15,23,42,.45);font:14px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI","Hiragino Sans","Noto Sans JP",sans-serif;display:none;flex-direction:column;overflow:hidden}
.kus-lp__dialog[open]{display:flex}
.kus-lp__dialog--wide{width:min(880px,calc(100vw - 32px))}
.kus-lp__dialog::backdrop{background:rgba(15,23,42,.45)}
.kus-lp__dialog-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 18px;border-bottom:1px solid var(--c-border);background:var(--c-surface)}
.kus-lp__dialog-title{margin:0;font-size:16px;font-weight:700;color:var(--c-text)}
.kus-lp__dialog-close{flex-shrink:0;white-space:nowrap;border:1px solid var(--c-border-strong);background:#fff;color:var(--c-text-2);border-radius:9px;padding:6px 12px;font:600 13px/1.3 inherit;font-family:inherit;cursor:pointer}
.kus-lp__dialog-close:hover{background:var(--c-surface-2)}
.kus-lp__dialog-body{padding:16px 18px;overflow:auto;min-height:0;flex:1}
.kus-lp__dialog-body>.kus-lp__card{margin-bottom:12px}
.kus-lp__dialog-foot{display:flex;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:1px solid var(--c-border);background:var(--c-surface)}
.kus-lp__dialog :is(button,input,select,textarea,summary):focus-visible{outline:3px solid var(--c-accent-via);outline-offset:2px}
@media(max-width:720px){.kus-lp__dialog{width:calc(100vw - 16px);max-height:calc(100dvh - 16px)}.kus-lp__dialog-body{padding:12px}}
.kus-lp__divider{margin:12px 0;border:none;border-top:1px solid var(--c-border)}
.kus-lp__small{font-size:12.5px;color:var(--c-muted)}
.kus-lp__kbd{display:inline-block;padding:1px 6px;border:1px solid var(--c-border-strong);border-radius:4px;background:var(--c-surface);font:11px ui-monospace,monospace;color:var(--c-text-2)}

/* ===== Toolbar / Count / Pill ===== */
.kus-lp__toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 8px}
.kus-lp__toolbar-spacer{flex:1;min-width:8px}
.kus-lp__count{
  display:inline-flex;align-items:center;gap:4px;font-size:12.5px;font-weight:700;white-space:nowrap;
  color:var(--c-accent-from);background:var(--c-accent-chip);padding:2px 9px;border-radius:999px;font-variant-numeric:tabular-nums;
}
.kus-lp__pill{
  display:inline-flex;align-items:center;gap:6px;padding:4px 11px;font-size:13px;font-weight:600;border-radius:999px;
  background:var(--c-surface-2);color:var(--c-text);border:1px solid var(--c-border);line-height:1.4;max-width:100%;
}
.kus-lp__pill--ok{background:var(--c-ok-bg);color:var(--c-ok-fg);border-color:var(--c-ok-bd)}
.kus-lp__pill--accent{background:var(--c-accent-chip);color:var(--c-accent-from);border-color:transparent}

/* ===== Pick list（絞り込み付きチェック一覧） ===== */
.kus-lp__picklist{border:1px solid var(--c-border);border-radius:10px;background:var(--c-bg);overflow:hidden}
.kus-lp__picklist-head{
  display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:7px 8px;
  background:var(--c-surface);border-bottom:1px solid var(--c-border);
}
.kus-lp__picklist-head .kus-lp__input{flex:1;min-width:120px;padding:5px 8px;font-size:13px}
.kus-lp__picklist-head .kus-lp__btn{padding:4px 8px;font-size:12.5px;border-radius:7px}
.kus-lp__picklist-body{max-height:220px;overflow:auto;padding:4px}
.kus-lp__picklist-item{
  display:flex;align-items:center;gap:8px;padding:5px 7px;border-radius:7px;font-size:13px;color:var(--c-text);
  cursor:pointer;user-select:none;min-width:0;
}
.kus-lp__picklist-item:hover{background:var(--c-surface)}
.kus-lp__picklist-item:has(input:checked){background:var(--c-accent-chip)}
.kus-lp__picklist-item input{accent-color:var(--c-accent-via);width:14px;height:14px;margin:0;flex-shrink:0}
.kus-lp__picklist-main{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kus-lp__picklist-sub{flex-shrink:0;max-width:45%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--c-muted);font-size:12.5px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.kus-lp__picklist-empty{padding:10px 8px;color:var(--c-muted);font-size:13px}
.kus-lp__picklist-foot{padding:6px 8px;border-top:1px solid var(--c-border);background:var(--c-surface);font-size:12.5px;color:var(--c-muted);line-height:1.5;overflow-wrap:anywhere}

/* セクション折りたたみ (details) */
.kus-lp__details{
  border:1px solid var(--c-border);border-radius:10px;background:var(--c-bg);
  margin-bottom:10px;overflow:hidden;
}
.kus-lp__details > summary{
  list-style:none;cursor:pointer;padding:10px 14px;
  font-size:14px;font-weight:600;color:var(--c-text-2);
  display:flex;align-items:center;gap:8px;
}
.kus-lp__details > summary::-webkit-details-marker{display:none}
.kus-lp__details > summary::before{
  content:'';width:8px;height:8px;border-right:2px solid var(--c-muted);border-bottom:2px solid var(--c-muted);
  transform:rotate(-45deg);transition:transform .15s;display:inline-block;
}
.kus-lp__details[open] > summary::before{transform:rotate(45deg)}
.kus-lp__details > summary:hover{background:var(--c-surface)}
.kus-lp__details-body{padding:0 14px 12px}

/* Wide variant (一部 lite 用に幅広にしたい場合) */
.kus-lp--wide{width:min(640px,calc(100vw - max(32px,4vw)))}

/* ===== App table (複数アプリ × per-app ゲストスペース入力) ===== */
.kus-lp__apptable{border:1px solid var(--c-border);border-radius:10px;overflow:hidden;background:var(--c-bg)}
.kus-lp__apptable-scroll{max-height:220px;overflow:auto}
.kus-lp__apptable table{width:100%;border-collapse:collapse;table-layout:fixed}
.kus-lp__apptable th{background:var(--c-surface-2);font-size:12.5px;font-weight:600;color:var(--c-text-2);text-align:left;padding:6px 8px;border-bottom:1px solid var(--c-border)}
.kus-lp__apptable-scroll th{position:sticky;top:0;z-index:1}
.kus-lp__apptable td{padding:5px 8px;border-bottom:1px solid var(--c-border);vertical-align:middle}
.kus-lp__apptable tbody tr:last-child td{border-bottom:none}
.kus-lp__apptable .kus-lp__input{width:100%;box-sizing:border-box}
.kus-lp__apptable-name{min-height:1.35em;margin-top:3px;color:var(--c-muted);font-size:12.5px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kus-lp__apptable-name:not(.kus-lp__apptable-name--empty)::before{content:'アプリ名: ';color:var(--c-text-2);font-weight:600}
.kus-lp__apptable-no{width:36px;padding-left:4px;padding-right:4px;text-align:center;color:var(--c-muted);font-size:12.5px;font-variant-numeric:tabular-nums}
.kus-lp__apptable-acts-h{width:136px}
.kus-lp__apptable th.kus-lp__apptable-acts-h,.kus-lp__apptable td.kus-lp__apptable-acts{padding-left:4px;padding-right:4px}
.kus-lp__apptable-acts{white-space:nowrap}
.kus-lp__apptable-acts .kus-lp__btn{padding:4px 6px;font-size:12.5px;border-radius:7px}
.kus-lp__apptable-acts .kus-lp__btn + .kus-lp__btn{margin-left:3px}
.kus-lp__apptable-foot{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px;background:var(--c-surface);border-top:1px solid var(--c-border)}
.kus-lp__apptable-count{font-size:12.5px;color:var(--c-muted);margin-left:auto;font-weight:600}
.kus-lp__apptable-hint{font-size:12.5px;line-height:1.5;color:var(--c-muted);padding:6px 10px;border-top:1px solid var(--c-border);background:var(--c-surface)}
@media(max-width:420px){
  .kus-lp__apptable table,.kus-lp__apptable thead,.kus-lp__apptable tbody,.kus-lp__apptable th,.kus-lp__apptable td,.kus-lp__apptable tr{display:block}
  .kus-lp__apptable thead{display:none}
  .kus-lp__apptable tbody tr{border-bottom:1px solid var(--c-border);padding:6px 4px}
  .kus-lp__apptable td{border:none;padding:3px 6px}
  .kus-lp__apptable-no{text-align:left;font-weight:600}
}
`;

function ensureThemeStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = THEME_CSS;
  document.head.appendChild(s);
}

function applyAccentVars(root: HTMLElement, accentKey: AccentKey) {
  const a = ACCENTS[accentKey] || ACCENTS.diff;
  root.style.setProperty('--c-accent-from', a.from);
  root.style.setProperty('--c-accent-via', a.via);
  root.style.setProperty('--c-accent-to', a.to);
  root.style.setProperty('--c-accent-chip', a.chip);
  root.style.setProperty('--c-accent-ring', a.ring);
}

// ===== Public types =====

export type StatusTone = 'neutral' | 'ok' | 'err' | 'warn' | 'info' | 'busy';

export interface LitePanelOptions {
  id: string;
  title: string;
  subtitle?: string;
  accent: AccentKey;
  /**
   * 見出しのバッジ。影響範囲を示す tone（read: 読み取り専用 / preview: プレビューへ書き込み / production: 本番データを変更）を
   * 1 つだけ付ける（docs/ui-writing-guide.md）。省略時はバッジを表示しない。
   */
  badges?: Array<{ label: string; tone?: 'primary' | 'neutral' | 'read' | 'preview' | 'production' }>;
  hint?: string;
  wide?: boolean;
}

export interface LitePanelHandle {
  root: HTMLElement;
  body: HTMLElement;
  status: HTMLElement;
  result: HTMLElement;
  setStatus: (msg: string, tone?: StatusTone) => void;
  setResult: (text: string) => void;
  setResultHtml: (html: string) => void;
  /** 組み立てた要素を結果欄に置く（kintone が返した文を含む結果は、HTML の文字列にせず textContent で入れた要素で渡す）。 */
  setResultNode: (node: Node) => void;
  setBusy: (busy: boolean) => void;
  close: () => void;
  /** 本文を畳んでヒーローだけにする／戻す（kintone 画面を確認したいとき用）。 */
  setCollapsed: (collapsed: boolean) => void;
  /** ドラッグで動かした位置を初期位置（右上）へ戻す。 */
  resetPosition: () => void;
  /**
   * パネルの主アクション（実行ボタン）を登録する。
   * 登録すると、入力欄で Enter（テキストエリアは Ctrl/Cmd+Enter）を押したときに
   * このボタンが押される。IME 変換確定の Enter は無視する。
   */
  setPrimaryAction: (btn: HTMLButtonElement) => void;
  /** 実行中の処理に中止を要求する（ヒーローの「中止」ボタンと同じ）。受け付けたら true。 */
  requestCancel: () => boolean;
  /** 実行中の処理に中止が要求済みか。 */
  isCancelRequested: () => boolean;
}

/** 実行中のパネルがあるため再起動しなかったことを示す。エントリの kintoneGuard が握りつぶす。 */
export class LitePanelBusyError extends Error {
  readonly panelBusy = true;
  constructor(id: string) {
    super(`パネル ${id} は実行中のため再起動しません`);
    this.name = 'LitePanelBusyError';
  }
}

// ===== Panel factory =====

/** 実行中に再起動されたパネルへ、折りたたみを解除するよう伝えるイベント。 */
const EXPAND_EVENT = 'kus-lite-expand';

export function createLitePanel(opts: LitePanelOptions): LitePanelHandle {
  ensureThemeStyles();
  const old = document.getElementById(opts.id);
  // 実行中に同じツールを再起動しても、見えなくなった旧パネルの書き込みが続かないよう、実行中のパネルを維持する
  if (old instanceof HTMLElement && old.getAttribute('aria-busy') === 'true') {
    // 折りたたみボタンの表示もそろえるため、パネル自身の setCollapsed(false) で展開する
    old.dispatchEvent(new Event(EXPAND_EVENT));
    const statusText = old.querySelector<HTMLElement>('.kus-lp__status-text');
    const hint = '実行中のため再起動しません。終わるのを待つか、「中止」を押してください。';
    if (statusText && !statusText.textContent?.includes(hint)) statusText.textContent = `${hint} ${statusText.textContent || ''}`.trim();
    try { old.querySelector<HTMLElement>('.kus-lp__cancel')?.focus({ preventScroll: true } as any); } catch { /* noop */ }
    throw new LitePanelBusyError(opts.id);
  }
  // 再実行しても、利用者がドラッグで動かした位置を引き継ぐ（折りたたみ状態は引き継がない）
  let carriedPosition: { left: number; top: number } | null = null;
  if (old instanceof HTMLElement && old.dataset.kusPlaced === '1') {
    const left = parseFloat(old.style.left);
    const top = parseFloat(old.style.top);
    if (Number.isFinite(left) && Number.isFinite(top)) carriedPosition = { left, top };
  }
  if (old) {
    old.dispatchEvent(new Event('kus-lite-dispose'));
    old.remove();
  }
  const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;

  const root = document.createElement('div');
  root.id = opts.id;
  root.className = `kus-lp${opts.wide ? ' kus-lp--wide' : ''}`;
  // ダイアログ的なフローティングパネルとして読み上げ環境に伝える（ページ操作は妨げないので非モーダル）
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'false');
  applyAccentVars(root, opts.accent);

  const hero = document.createElement('div');
  hero.className = 'kus-lp__hero';
  const heroMain = document.createElement('div');
  heroMain.className = 'kus-lp__hero-main';

  const titleId = `${opts.id}-title`;
  const titleEl = document.createElement('h1');
  titleEl.className = 'kus-lp__title';
  titleEl.id = titleId;
  titleEl.textContent = opts.title;
  root.setAttribute('aria-labelledby', titleId);
  heroMain.appendChild(titleEl);

  if (opts.subtitle) {
    const subEl = document.createElement('p');
    subEl.className = 'kus-lp__subtitle';
    subEl.textContent = opts.subtitle;
    heroMain.appendChild(subEl);
  }

  const badgesEl = document.createElement('div');
  badgesEl.className = 'kus-lp__badge-row';
  const badges = opts.badges || [];
  if (!badges.length) badgesEl.hidden = true;
  for (const b of badges) {
    const span = document.createElement('span');
    span.className = `kus-lp__badge${b.tone === 'read' || b.tone === 'preview' || b.tone === 'production' ? ` kus-lp__badge--${b.tone}` : ''}`;
    span.textContent = b.label;
    badgesEl.appendChild(span);
  }
  heroMain.appendChild(badgesEl);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'kus-lp__close';
  closeBtn.textContent = '閉じる';

  // 実行中の経過時間（読み上げ領域の外に置き、毎秒の更新を通知しない）
  const elapsedEl = document.createElement('span');
  elapsedEl.className = 'kus-lp__elapsed';
  elapsedEl.setAttribute('aria-hidden', 'true');
  elapsedEl.hidden = true;

  // 実行中だけ表示する「中止」ボタン（次のリクエストの前で処理を止める）
  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'kus-lp__cancel';
  cancelBtn.textContent = '中止';
  cancelBtn.setAttribute('aria-label', '処理を中止');
  cancelBtn.title = '次のリクエストの前で処理を止めます（送信済みの書き込みは取り消しません）';
  cancelBtn.hidden = true;

  const bodyId = `${opts.id}-body`;
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'kus-lp__toggle';
  toggleBtn.setAttribute('aria-controls', bodyId);
  toggleBtn.setAttribute('aria-expanded', 'true');
  toggleBtn.setAttribute('aria-label', '折りたたむ');
  toggleBtn.title = '折りたたむ（ヒーローだけ残して kintone 画面を確認）';
  toggleBtn.textContent = '－';

  const heroActions = document.createElement('div');
  heroActions.className = 'kus-lp__hero-actions';
  heroActions.appendChild(elapsedEl);
  heroActions.appendChild(cancelBtn);
  heroActions.appendChild(toggleBtn);
  heroActions.appendChild(closeBtn);

  const progress = document.createElement('div');
  progress.className = 'kus-lp__progress';
  progress.setAttribute('aria-hidden', 'true');

  hero.appendChild(heroMain);
  hero.appendChild(heroActions);
  hero.appendChild(progress);
  root.appendChild(hero);

  const body = document.createElement('div');
  body.className = 'kus-lp__body';
  body.id = bodyId;

  if (opts.hint) {
    const hint = document.createElement('div');
    hint.className = 'kus-lp__hint';
    hint.innerHTML = opts.hint;
    body.appendChild(hint);
  }

  const status = document.createElement('div');
  status.className = 'kus-lp__status';
  status.dataset.tone = 'neutral';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.setAttribute('aria-atomic', 'true');
  status.innerHTML = '<span class="kus-lp__status-icon">·</span><span class="kus-lp__status-text">準備完了</span>';

  const result = document.createElement('pre');
  result.className = 'kus-lp__result kus-lp__result--empty';

  root.appendChild(body);
  document.body.appendChild(root);

  // status & result はパネル下部に「常にあとから」追加されるが、各 lite-ui の
  // body に直接 append する形でも良い。 ここでは body の末尾に追加せず、利用側で
  // 任意位置に挿入できるよう参照のみ返す。デフォルトは body 末尾に置きたい場合に
  // appendStatusAndResult() を呼ぶ。
  body.appendChild(status);
  body.appendChild(result);

  function setStatus(msg: string, tone: StatusTone = 'neutral') {
    // 色が同じまま文言だけが変わるとき（処理中の進捗など）は、文言だけを書き換える。
    // アイコンごと作り直すと、処理中のスピナーが書き換えのたびに最初から回り直し、そのための描画も増える
    // （対象が 1000 アプリの画面で、1 回の書き換えにかかる描画が約 2 倍になる）。
    const currentText = status.querySelector<HTMLElement>(':scope > .kus-lp__status-text');
    if (currentText && status.dataset.tone === tone) {
      currentText.textContent = msg || '';
      currentText.scrollTop = 0; // 長い文言を途中まで送っていても、次の文言は先頭から見せる（作り直していたときと同じ）
      return;
    }
    status.dataset.tone = tone;
    status.className = 'kus-lp__status' + (tone !== 'neutral' ? ` kus-lp__status--${tone}` : '');
    const icon = tone === 'ok' ? '✓' :
                 tone === 'err' ? '⚠' :
                 tone === 'warn' ? '!' :
                 tone === 'info' ? 'i' :
                 tone === 'busy' ? '' : '·';
    const iconCls = tone === 'busy' ? 'kus-lp__status-icon kus-lp__status-busy' : 'kus-lp__status-icon';
    status.innerHTML = `<span class="${iconCls}">${icon}</span><span class="kus-lp__status-text"></span>`;
    (status.querySelector('.kus-lp__status-text') as HTMLElement).textContent = msg || '';
  }

  // ===== 結果ログのコピー／ファイル保存 =====
  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'kus-lp__result-copy';
  copyBtn.textContent = 'コピー';
  copyBtn.setAttribute('aria-label', 'ログをコピー');
  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.className = 'kus-lp__result-save';
  saveBtn.textContent = '保存';
  saveBtn.setAttribute('aria-label', 'ログをファイルに保存');
  const resultTools = document.createElement('span');
  resultTools.className = 'kus-lp__result-tools';
  resultTools.appendChild(copyBtn);
  resultTools.appendChild(saveBtn);
  let copyResetTimer = 0;
  let saveResetTimer = 0;
  function resultText(): string {
    const clone = result.cloneNode(true) as HTMLElement;
    clone.querySelector('.kus-lp__result-tools')?.remove();
    return (clone.innerText || clone.textContent || '').replace(/^\s+|\s+$/g, '');
  }
  function flashCopy(label: string, copied: boolean) {
    copyBtn.textContent = label;
    copyBtn.dataset.copied = String(copied);
    window.clearTimeout(copyResetTimer);
    copyResetTimer = window.setTimeout(() => { copyBtn.textContent = 'コピー'; delete copyBtn.dataset.copied; }, 1600);
  }
  function flashSave(label: string, saved: boolean) {
    saveBtn.textContent = label;
    saveBtn.dataset.copied = String(saved);
    window.clearTimeout(saveResetTimer);
    saveResetTimer = window.setTimeout(() => { saveBtn.textContent = '保存'; delete saveBtn.dataset.copied; }, 1600);
  }
  copyBtn.addEventListener('click', () => {
    const text = resultText();
    if (!text) return;
    void copyTextToClipboard(text).then((ok) => flashCopy(ok ? 'コピー済み' : 'コピー失敗', ok));
  });
  saveBtn.addEventListener('click', () => {
    const text = resultText();
    if (!text) return;
    try {
      downloadText(`${sanitizeFilenamePart(opts.title)}_ログ_${nowStamp()}.txt`, text, 'text/plain;charset=utf-8');
      flashSave('保存済み', true);
    } catch {
      flashSave('保存失敗', false);
    }
  });

  function setResult(text: string) {
    if (!text) {
      result.textContent = '';
      result.classList.add('kus-lp__result--empty');
      return;
    }
    result.textContent = text;
    result.prepend(resultTools);
    result.classList.remove('kus-lp__result--empty');
  }

  function setResultNode(node: Node) {
    result.replaceChildren(resultTools, node);
    result.classList.remove('kus-lp__result--empty');
  }

  function setResultHtml(html: string) {
    if (!html) {
      result.innerHTML = '';
      result.classList.add('kus-lp__result--empty');
      return;
    }
    result.innerHTML = html;
    result.prepend(resultTools);
    result.classList.remove('kus-lp__result--empty');
  }

  // ===== 実行中の経過時間 =====
  let busyTimer = 0;
  let busyStartedAt = 0;
  function formatElapsed(ms: number): string {
    const total = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return m ? `${m}分${s}秒` : `${s}秒`;
  }
  function tickElapsed() {
    elapsedEl.textContent = `処理中 ${formatElapsed(Date.now() - busyStartedAt)}`;
  }
  function startElapsed() {
    busyStartedAt = Date.now();
    elapsedEl.classList.remove('kus-lp__elapsed--done');
    tickElapsed();
    elapsedEl.hidden = false;
    busyTimer = window.setInterval(tickElapsed, 1000);
  }
  /** タイマーを止める。keepLast が true なら、かかった時間を「前回 …」として残す。 */
  function stopElapsed(keepLast: boolean) {
    const wasRunning = !!busyTimer;
    if (busyTimer) window.clearInterval(busyTimer);
    busyTimer = 0;
    if (keepLast && wasRunning) {
      elapsedEl.classList.add('kus-lp__elapsed--done');
      elapsedEl.textContent = `前回 ${formatElapsed(Date.now() - busyStartedAt)}`;
      elapsedEl.hidden = false;
    } else if (!keepLast) {
      elapsedEl.classList.remove('kus-lp__elapsed--done');
      elapsedEl.hidden = true;
      elapsedEl.textContent = '';
    }
  }

  // ===== 中止 =====
  let runToken: RunToken | null = null;
  function requestCancel(): boolean {
    if (!runToken) return false;
    const accepted = requestRunCancel(runToken);
    if (accepted) {
      cancelBtn.disabled = true;
      cancelBtn.textContent = '中止中…';
      handle.setStatus('中止しています。実行中のリクエストが終わり次第、次のリクエストの前で止めます…', 'busy');
    }
    return accepted;
  }
  function isCancelRequested(): boolean {
    return !!runToken && runToken.cancelled;
  }
  cancelBtn.addEventListener('click', () => { requestCancel(); });

  function setBusy(busy: boolean) {
    closeBtn.disabled = busy;
    root.setAttribute('aria-busy', String(busy));
    root.style.cursor = busy ? 'progress' : '';
    if (busy) {
      if (!runToken) {
        runToken = beginRun();
        cancelBtn.textContent = '中止';
        cancelBtn.disabled = false;
        // 別の場所（進捗オーバーレイなど）から中止された場合も、ボタンとステータスを「中止中」に揃える
        runToken.controller.signal.addEventListener('abort', () => {
          if (!cancelBtn.hidden && !cancelBtn.disabled) {
            cancelBtn.disabled = true;
            cancelBtn.textContent = '中止中…';
            handle.setStatus('中止しています。実行中のリクエストが終わり次第、次のリクエストの前で止めます…', 'busy');
          }
        }, { once: true });
      } else if (!runToken.cancelled) {
        cancelBtn.disabled = false;
      }
      cancelBtn.hidden = false;
      if (!busyTimer) startElapsed();
    } else {
      endRun(runToken);
      runToken = null;
      cancelBtn.hidden = true;
      cancelBtn.disabled = false;
      cancelBtn.textContent = '中止';
      stopElapsed(true);
    }
    root.dispatchEvent(new Event('kus-lite-busy-change'));
  }

  // ===== 折りたたみ =====
  function setCollapsed(collapsed: boolean) {
    root.classList.toggle('kus-lp--collapsed', collapsed);
    toggleBtn.setAttribute('aria-expanded', String(!collapsed));
    toggleBtn.setAttribute('aria-label', collapsed ? '展開する' : '折りたたむ');
    toggleBtn.title = collapsed ? '展開する' : '折りたたむ（ヒーローだけ残して kintone 画面を確認）';
    toggleBtn.textContent = collapsed ? '＋' : '－';
    if (!collapsed) clampIntoViewport();
  }
  toggleBtn.addEventListener('click', () => setCollapsed(!root.classList.contains('kus-lp--collapsed')));
  root.addEventListener(EXPAND_EVENT, () => setCollapsed(false));

  // ===== ヒーローをつかんで移動 =====
  let customPlaced = false;
  function clampIntoViewport() {
    if (!customPlaced || !root.isConnected) return;
    const rect = root.getBoundingClientRect();
    place(rect.left, rect.top);
  }
  function place(left: number, top: number) {
    const w = root.offsetWidth;
    const h = root.offsetHeight;
    const maxLeft = Math.max(0, window.innerWidth - w);
    const maxTop = Math.max(0, window.innerHeight - h);
    const nextLeft = Math.min(Math.max(0, left), maxLeft);
    const nextTop = Math.min(Math.max(0, top), maxTop);
    root.style.left = `${Math.round(nextLeft)}px`;
    root.style.top = `${Math.round(nextTop)}px`;
    root.style.right = 'auto';
    customPlaced = true;
    root.dataset.kusPlaced = '1';
  }
  function resetPosition() {
    customPlaced = false;
    delete root.dataset.kusPlaced;
    root.style.left = '';
    root.style.top = '';
    root.style.right = '';
  }
  let drag: { pointerId: number; x: number; y: number; left: number; top: number; moved: boolean } | null = null;
  hero.addEventListener('pointerdown', (e: PointerEvent) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (!target || target.closest('button,a,input,select,textarea,[contenteditable]')) return;
    const rect = root.getBoundingClientRect();
    drag = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, left: rect.left, top: rect.top, moved: false };
    try { hero.setPointerCapture(e.pointerId); } catch { /* noop */ }
  });
  hero.addEventListener('pointermove', (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      root.classList.add('kus-lp--dragging');
    }
    e.preventDefault();
    place(drag.left + dx, drag.top + dy);
  });
  function endDrag(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    drag = null;
    root.classList.remove('kus-lp--dragging');
    try { hero.releasePointerCapture(e.pointerId); } catch { /* noop */ }
  }
  hero.addEventListener('pointerup', endDrag);
  hero.addEventListener('pointercancel', endDrag);
  // ダブルクリックで位置を右上へ戻す（誤って画面端へ寄せた場合の復帰手段）
  hero.addEventListener('dblclick', (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && target.closest('button,a,input,select,textarea')) return;
    resetPosition();
  });
  const onWindowResize = () => clampIntoViewport();
  window.addEventListener('resize', onWindowResize);
  if (carriedPosition) place(carriedPosition.left, carriedPosition.top);

  function dispose() {
    // 実行中に同じツールを再起動したときは、見えなくなった旧パネルの処理を続けさせない
    if (runToken && !runToken.cancelled) requestRunCancel(runToken);
    document.removeEventListener('keydown', onDocKeydown);
    window.removeEventListener('resize', onWindowResize);
    stopElapsed(false);
    endRun(runToken);
    runToken = null;
    window.clearTimeout(copyResetTimer);
    window.clearTimeout(saveResetTimer);
  }

  function close() {
    if (closeBtn.disabled) return;
    const restoreFocus = root.contains(document.activeElement);
    dispose();
    root.remove();
    setRootElement(null);
    if (restoreFocus && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  }

  closeBtn.addEventListener('click', close);

  // ===== 主アクション（実行ボタン）と Enter 送信 =====
  let primaryBtn: HTMLButtonElement | null = null;
  function setPrimaryAction(btn: HTMLButtonElement) {
    primaryBtn = btn;
  }
  function triggerPrimary() {
    if (primaryBtn && !primaryBtn.disabled) primaryBtn.click();
  }
  body.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key !== 'Enter' || e.isComposing || (e as any).keyCode === 229) return;
    const t = e.target as HTMLElement | null;
    if (!t) return;
    const tag = t.tagName;
    if (tag === 'TEXTAREA') {
      // 複数行入力中の誤送信を防ぐため、テキストエリアは Ctrl/Cmd+Enter のみ実行
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); triggerPrimary(); }
      return;
    }
    if (tag === 'INPUT') {
      const type = (t as HTMLInputElement).type;
      if (type === 'checkbox' || type === 'radio' || type === 'file' || type === 'button') return;
      // フィルタ／検索など、独自の Enter 挙動を持つ入力は data-lp-no-submit で除外できる
      if (t.hasAttribute('data-lp-no-submit') || type === 'search') return;
      e.preventDefault();
      triggerPrimary();
    }
  });

  // ===== 操作中のパネルだけ Esc で閉じる（IME・子コントロールの処理を優先）=====
  function onDocKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || e.keyCode === 229) return;
    if (closeBtn.disabled || !root.isConnected || !(e.target instanceof Node) || !root.contains(e.target)) return;
    // 詳細設定などのポップアップが開いていれば、Esc はそのポップアップだけを閉じる（native dialog が処理）
    if (root.querySelector('dialog[open]')) return;
    e.preventDefault();
    e.stopPropagation();
    close();
  }
  document.addEventListener('keydown', onDocKeydown);
  root.addEventListener('kus-lite-dispose', dispose, { once: true });

  setRootElement(root);

  // 既存 components.ts の setStatus() を lite から流用できるように
  setComponentUi({ status, result, busyText: document.createElement('span') });

  // 開いた直後に最初の入力欄へフォーカスし、キーボードだけで操作を始められるようにする。
  // フォーカスは次の描画で移すので、それまでに利用者がパネルの外（kintone 側の入力欄など）へ移っていたら奪わない
  // （奪うと、続けて打ったキーや Esc がこのパネルへ届く）。パネルの中での移動（手順のタブなど）はこれまでどおり。
  const focusAtOpen = document.activeElement;
  requestAnimationFrame(() => {
    const active = document.activeElement;
    if (active && active !== document.body && active !== focusAtOpen && !root.contains(active)) return;
    const first = body.querySelector<HTMLElement>(
      'input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled])'
    );
    try { first?.focus({ preventScroll: true } as any); } catch { /* noop */ }
  });

  const handle: LitePanelHandle = { root, body, status, result, setStatus, setResult, setResultHtml, setResultNode, setBusy, close, setCollapsed, resetPosition, setPrimaryAction, requestCancel, isCancelRequested };
  return handle;
}

// ===== Element factories =====

export interface RowOptions { label?: string; block?: boolean; help?: string }

export function makeRow(child: HTMLElement | HTMLElement[], opts: RowOptions = {}): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'kus-lp__row' + (opts.block ? ' kus-lp__row--block' : '');
  if (opts.label) {
    const lab = document.createElement('span');
    lab.className = 'kus-lp__label';
    lab.textContent = opts.label;
    wrap.appendChild(lab);
  }
  if (Array.isArray(child)) child.forEach((c) => wrap.appendChild(c));
  else wrap.appendChild(child);
  if (opts.help) {
    const h = document.createElement('div');
    h.className = 'kus-lp__small';
    h.style.width = '100%';
    h.textContent = opts.help;
    wrap.appendChild(h);
  }
  return wrap;
}

export interface InputOptions {
  value?: string;
  width?: 'id' | 'guest' | 'narrow' | 'medium' | 'wide' | 'full';
  type?: string;
  placeholder?: string;
  ariaLabel?: string;
  /** Enter で主アクションを実行させたくない入力（検索・フィルタ等）に true */
  noSubmit?: boolean;
  /** アプリID・ゲストスペースID・スペースIDの入力欄に true。全角数字と全角カンマを半角にそろえる（installIdInputNormalizer） */
  idInput?: boolean;
}

/** 入力欄の全角数字・全角カンマを半角にする。変えたら true。1 文字を 1 文字に置き換えるので、カーソル位置はそのまま保つ。 */
export function normalizeIdInputValue(el: HTMLInputElement | HTMLTextAreaElement): boolean {
  const next = normalizeIdInputText(el.value);
  if (next === el.value) return false;
  const start = el.selectionStart;
  const end = el.selectionEnd;
  el.value = next;
  if (start !== null && el.ownerDocument?.activeElement === el) {
    try { el.setSelectionRange(start, end ?? start); } catch { /* 選択範囲を持たない種類の入力欄 */ }
  }
  return true;
}

/**
 * アプリIDなどの入力欄で、全角数字（１０１）・全角カンマ（，）を入れた・貼り付けたときに半角へ直す。
 * 日本語入力の変換中は触らず、確定（compositionend）してから直す。ほかの input の処理より先に登録し、
 * 後の処理が直した値を読むようにする（確定のときは直した後に input を送り直す）。
 */
export function installIdInputNormalizer(el: HTMLInputElement | HTMLTextAreaElement): void {
  el.addEventListener('input', (ev) => {
    if ((ev as InputEvent).isComposing) return;
    normalizeIdInputValue(el);
  });
  el.addEventListener('compositionend', () => {
    if (normalizeIdInputValue(el)) el.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

export function makeInput(opts: InputOptions = {}): HTMLInputElement {
  const inp = document.createElement('input');
  inp.type = opts.type || 'text';
  if (opts.placeholder) inp.placeholder = opts.placeholder;
  if (opts.value) inp.value = opts.value;
  if (opts.ariaLabel) inp.setAttribute('aria-label', opts.ariaLabel);
  if (opts.noSubmit) inp.setAttribute('data-lp-no-submit', '');
  if (opts.idInput) installIdInputNormalizer(inp);
  inp.className = 'kus-lp__input' + (opts.width ? ` kus-lp__input--${opts.width}` : '');
  return inp;
}

export function makeTextarea(opts: { rows?: number; placeholder?: string; value?: string; code?: boolean } = {}): HTMLTextAreaElement {
  const t = document.createElement('textarea');
  t.className = 'kus-lp__textarea' + (opts.code ? ' kus-lp__textarea--code' : '');
  if (opts.rows) t.rows = opts.rows;
  if (opts.placeholder) t.placeholder = opts.placeholder;
  if (opts.value) t.value = opts.value;
  return t;
}

export function makeSelect(options: Array<[string, string]>, defaultValue?: string): HTMLSelectElement {
  const sel = document.createElement('select');
  sel.className = 'kus-lp__select';
  for (const [v, t] of options) {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = t;
    if (defaultValue !== undefined && v === defaultValue) o.selected = true;
    sel.appendChild(o);
  }
  return sel;
}

export type ButtonVariant = 'primary' | 'run' | 'ghost' | 'sub' | 'danger';

export function makeButton(label: string, variant: ButtonVariant = 'primary', opts: { icon?: string } = {}): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `kus-lp__btn kus-lp__btn--${variant}`;
  if (opts.icon) {
    const i = document.createElement('span');
    i.textContent = opts.icon;
    i.setAttribute('aria-hidden', 'true');
    i.style.cssText = 'font-size:14px;line-height:1';
    b.appendChild(i);
  }
  const t = document.createElement('span');
  t.textContent = label;
  b.appendChild(t);
  return b;
}

export interface CheckOptions { label: string; checked?: boolean; help?: string; value?: string }

export function makeCheck(opts: CheckOptions): { label: HTMLLabelElement; checkbox: HTMLInputElement } {
  const lab = document.createElement('label');
  lab.className = 'kus-lp__check';
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  if (opts.checked) cb.checked = true;
  if (opts.value !== undefined) cb.value = opts.value;
  lab.appendChild(cb);
  lab.appendChild(document.createTextNode(opts.label));
  if (opts.help) lab.title = opts.help;
  return { label: lab, checkbox: cb };
}

export function makeChip(opts: CheckOptions): { label: HTMLLabelElement; checkbox: HTMLInputElement } {
  const lab = document.createElement('label');
  lab.className = 'kus-lp__chip';
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  if (opts.checked) cb.checked = true;
  if (opts.value !== undefined) cb.value = opts.value;
  lab.appendChild(cb);
  lab.appendChild(document.createTextNode(opts.label));
  if (opts.help) lab.title = opts.help;
  return { label: lab, checkbox: cb };
}

export interface CardOptions { title?: string; number?: number; subtitle?: string; soft?: boolean }

export function makeCard(opts: CardOptions = {}): { card: HTMLElement; body: HTMLElement; actions: HTMLElement } {
  const card = document.createElement('div');
  card.className = 'kus-lp__card' + (opts.soft ? ' kus-lp__card--soft' : '');
  const head = document.createElement('div');
  head.className = 'kus-lp__card-head';
  if (opts.title || opts.number) {
    const t = document.createElement('div');
    t.className = 'kus-lp__card-title';
    if (opts.number) {
      const n = document.createElement('span');
      n.className = 'kus-lp__card-num';
      n.textContent = String(opts.number);
      t.appendChild(n);
    }
    if (opts.title) t.appendChild(document.createTextNode(opts.title));
    head.appendChild(t);
  }
  const actions = document.createElement('div');
  actions.className = 'kus-lp__card-actions';
  head.appendChild(actions);
  card.appendChild(head);

  const body = document.createElement('div');
  card.appendChild(body);

  if (opts.subtitle) {
    const s = document.createElement('div');
    s.className = 'kus-lp__small';
    s.style.cssText = 'margin:-4px 0 8px';
    s.textContent = opts.subtitle;
    body.appendChild(s);
  }
  return { card, body, actions };
}

/**
 * 注記。kind='help' は補足説明で、attachCardHelp() を通すとカードの「?」ボタンの吹き出しへ移り、表面には出ない。
 * attachCardHelp() を通さない場合は通常の注記として表示される（説明が消えないようにする）。
 */
export function makeNote(text: string, kind: 'plain' | 'warn' | 'help' = 'plain'): HTMLElement {
  const n = document.createElement('div');
  n.className = kind === 'warn' ? 'kus-lp__note--warn' : kind === 'help' ? 'kus-lp__note kus-lp__note--help' : 'kus-lp__note';
  n.textContent = text;
  return n;
}

/**
 * scope 内の各カードについて、kind='help' の注記を見出しの「?」ボタンで開く吹き出しへ移す。
 * 複雑な補足を表面から外し、必要なときだけ読めるようにする。何度呼んでも二重には処理しない。
 */
export function attachCardHelp(scope: ParentNode): void {
  const cards = Array.from(scope.querySelectorAll<HTMLElement>('.kus-lp__card'));
  if (scope instanceof HTMLElement && scope.classList.contains('kus-lp__card')) cards.unshift(scope);
  for (const card of cards) {
    const notes = Array.from(card.querySelectorAll<HTMLElement>('.kus-lp__note--help')).filter((note) => note.closest('.kus-lp__card') === card);
    if (!notes.length) continue;
    const head = card.querySelector<HTMLElement>(':scope > .kus-lp__card-head');
    if (!head) continue;
    let pop = card.querySelector<HTMLElement>(':scope > .kus-lp__help-pop');
    let btn = head.querySelector<HTMLButtonElement>('.kus-lp__help-btn');
    if (!pop) {
      pop = document.createElement('div');
      pop.className = 'kus-lp__help-pop';
      pop.hidden = true;
      pop.setAttribute('role', 'note');
      head.insertAdjacentElement('afterend', pop);
    }
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kus-lp__help-btn';
      btn.textContent = '?';
      const titleEl = head.querySelector('.kus-lp__card-title');
      const title = titleEl ? Array.from(titleEl.childNodes).filter((node) => !(node instanceof HTMLElement && node.classList.contains('kus-lp__card-num'))).map((node) => node.textContent || '').join('').trim() : '';
      btn.setAttribute('aria-label', `${title ? `「${title}」の` : ''}説明を表示`);
      btn.title = '説明を表示';
      btn.setAttribute('aria-expanded', 'false');
      const popEl = pop;
      const setOpen = (next: boolean) => {
        popEl.hidden = !next;
        btn!.setAttribute('aria-expanded', String(next));
        btn!.classList.toggle('kus-lp__help-btn--open', next);
      };
      btn.addEventListener('click', () => setOpen(popEl.hidden));
      // 吹き出しが開いているときの Esc は吹き出しだけを閉じる（パネルやポップアップは閉じない）
      const onEsc = (e: KeyboardEvent) => {
        if (e.key !== 'Escape' || popEl.hidden || e.isComposing) return;
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        try { btn!.focus({ preventScroll: true } as any); } catch { /* noop */ }
      };
      btn.addEventListener('keydown', onEsc);
      const actions = head.querySelector('.kus-lp__card-actions');
      if (actions) actions.insertAdjacentElement('afterbegin', btn); else head.appendChild(btn);
    }
    for (const note of notes) {
      note.classList.remove('kus-lp__note--help');
      note.classList.add('kus-lp__help-item');
      pop.appendChild(note);
    }
  }
}

/** ポップアップ（モーダル）。詳細設定やほかの操作など、表面に出さない内容を入れる。 */
export function makeDialog(opts: { title: string; id?: string; wide?: boolean }): { dialog: HTMLDialogElement; body: HTMLElement; open: () => void; close: () => void } {
  const dialog = document.createElement('dialog');
  dialog.className = `kus-lp__dialog${opts.wide ? ' kus-lp__dialog--wide' : ''}`;
  if (opts.id) dialog.id = opts.id;
  const titleId = `${opts.id || `kus-dialog-${Math.random().toString(36).slice(2, 8)}`}-title`;
  dialog.setAttribute('aria-labelledby', titleId);
  const head = document.createElement('div');
  head.className = 'kus-lp__dialog-head';
  const title = document.createElement('h2');
  title.className = 'kus-lp__dialog-title';
  title.id = titleId;
  title.textContent = opts.title;
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'kus-lp__dialog-close';
  closeBtn.textContent = '閉じる';
  closeBtn.setAttribute('aria-label', `${opts.title}を閉じる`);
  head.append(title, closeBtn);
  const body = document.createElement('div');
  body.className = 'kus-lp__dialog-body';
  const foot = document.createElement('div');
  foot.className = 'kus-lp__dialog-foot';
  const doneBtn = document.createElement('button');
  doneBtn.type = 'button';
  doneBtn.className = 'kus-lp__btn kus-lp__btn--sub';
  doneBtn.textContent = '閉じる';
  foot.appendChild(doneBtn);
  dialog.append(head, body, foot);
  let opener: HTMLElement | null = null;
  function close() {
    if (!dialog.open) return;
    dialog.close();
  }
  function open() {
    if (dialog.open) return;
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (typeof (dialog as any).showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
    const first = body.querySelector<HTMLElement>('input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled]),button:not([disabled])');
    try { (first || closeBtn).focus({ preventScroll: true } as any); } catch { /* noop */ }
  }
  closeBtn.addEventListener('click', close);
  doneBtn.addEventListener('click', close);
  // 背景（::backdrop）のクリックで閉じる
  // 背景（::backdrop）のクリックで閉じる。内側で押し始めて背景で離したドラッグ選択では閉じない
  let pressedOnBackdrop = false;
  dialog.addEventListener('pointerdown', (e: PointerEvent) => { pressedOnBackdrop = e.target === dialog; });
  dialog.addEventListener('click', (e: MouseEvent) => { if (e.target === dialog && pressedOnBackdrop) close(); pressedOnBackdrop = false; });
  // 閉じたら、開いたボタンへフォーカスを戻す。showModal() で開いたポップアップは、閉じた時点でブラウザが戻している。
  // close イベントは閉じた直後ではなく次の描画のときに届くので、それまでに利用者が別の入力欄へ移っていたら、
  // フォーカスを奪わない（奪うと、続けて打ったキーが入力欄ではなく開いたボタンへ届く）。
  dialog.addEventListener('close', () => {
    const active = document.activeElement;
    const movedElsewhere = !!active && active !== document.body && active !== opener && !dialog.contains(active);
    if (movedElsewhere || !opener?.isConnected) return;
    try { opener.focus({ preventScroll: true } as any); } catch { /* noop */ }
  });
  return { dialog, body, open, close };
}

export function makeDetails(title: string, opts: { open?: boolean } = {}): { details: HTMLDetailsElement; body: HTMLElement } {
  const d = document.createElement('details');
  d.className = 'kus-lp__details';
  if (opts.open) d.open = true;
  const s = document.createElement('summary');
  s.textContent = title;
  const b = document.createElement('div');
  b.className = 'kus-lp__details-body';
  d.appendChild(s);
  d.appendChild(b);
  return { details: d, body: b };
}

// ===== Pick list（絞り込み・全選択付きのチェック一覧） =====

export interface PickListItem {
  value: string;
  /** 主表示（アプリ名・フィールドコードなど） */
  label: string;
  /** 右側の補足（ID・型など） */
  sub?: string;
  checked?: boolean;
}

export interface PickListOptions {
  /** グループのアクセシブル名（例: 起点にするアプリ） */
  ariaLabel: string;
  /** 絞り込み入力のプレースホルダ。空文字で絞り込みを出さない */
  filterPlaceholder?: string;
  /** 全選択／全解除ボタンを出す（既定 true） */
  bulk?: boolean;
  /** 一覧が空のときの文言 */
  emptyText?: string;
  /** 選択件数などを表示する下部の説明。未指定なら「選択 n / N 件」 */
  footer?: (selected: number, total: number) => string;
  onChange?: (selected: string[]) => void;
}

export interface PickListHandle {
  element: HTMLElement;
  /** 一覧を置き換える（選択状態は items の checked に従う） */
  setItems(items: PickListItem[]): void;
  /** 選択中の value（一覧の並び順） */
  selected(): string[];
  /** 表示中（絞り込み後）の項目をまとめて選択／解除 */
  setAllVisible(on: boolean): void;
  /** 一覧を空にして非表示にする */
  clear(): void;
  /** 項目数 */
  count(): number;
}

/**
 * 「読み込んだ候補から選ぶ」UI を共通化する（ER 図のスペース内アプリ、フィールド追加の候補など）。
 * - 絞り込みは表示だけを変え、選択状態は保持する
 * - 全選択／全解除は表示中の項目にだけ効く（絞り込みと組み合わせて部分選択できる）
 * - 空のときは要素ごと隠す
 */
export function makePickList(opts: PickListOptions): PickListHandle {
  const wrap = document.createElement('div');
  wrap.className = 'kus-lp__picklist';
  wrap.hidden = true;

  const head = document.createElement('div');
  head.className = 'kus-lp__picklist-head';
  const filter = opts.filterPlaceholder === '' ? null : makeInput({ placeholder: opts.filterPlaceholder || '名前・コードで絞り込み', noSubmit: true, ariaLabel: `${opts.ariaLabel}の絞り込み` });
  if (filter) head.appendChild(filter);
  const count = document.createElement('span');
  count.className = 'kus-lp__count';
  head.appendChild(count);
  const allBtn = makeButton('全選択', 'sub');
  const noneBtn = makeButton('全解除', 'sub');
  if (opts.bulk !== false) {
    head.appendChild(allBtn);
    head.appendChild(noneBtn);
  }

  const list = document.createElement('div');
  list.className = 'kus-lp__picklist-body';
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', opts.ariaLabel);

  const foot = document.createElement('div');
  foot.className = 'kus-lp__picklist-foot';

  wrap.appendChild(head);
  wrap.appendChild(list);
  wrap.appendChild(foot);

  let items: PickListItem[] = [];
  const checked = new Set<string>();
  let visible: PickListItem[] = [];

  function selected(): string[] {
    return items.filter((item) => checked.has(item.value)).map((item) => item.value);
  }
  function refreshSummary() {
    const n = selected().length;
    count.textContent = `選択 ${n} / ${items.length}`;
    foot.textContent = opts.footer ? opts.footer(n, items.length) : `${items.length}件中 ${n}件を選択${filter && filter.value.trim() ? `（表示 ${visible.length}件）` : ''}`;
    allBtn.disabled = !visible.length;
    noneBtn.disabled = !visible.length;
  }
  function emit() {
    refreshSummary();
    opts.onChange?.(selected());
  }
  function render() {
    const q = (filter?.value || '').trim().toLowerCase();
    visible = q ? items.filter((item) => `${item.label} ${item.sub || ''} ${item.value}`.toLowerCase().includes(q)) : items.slice();
    list.replaceChildren();
    if (!visible.length) {
      const empty = document.createElement('div');
      empty.className = 'kus-lp__picklist-empty';
      empty.textContent = items.length ? '一致する項目がありません。絞り込みの語を変えてください。' : (opts.emptyText || '項目がありません。');
      list.appendChild(empty);
    }
    for (const item of visible) {
      const lab = document.createElement('label');
      lab.className = 'kus-lp__picklist-item';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.value = item.value;
      cb.checked = checked.has(item.value);
      cb.setAttribute('aria-label', item.sub ? `${item.label} ${item.sub}` : item.label);
      cb.addEventListener('change', () => {
        if (cb.checked) checked.add(item.value); else checked.delete(item.value);
        emit();
      });
      const main = document.createElement('span');
      main.className = 'kus-lp__picklist-main';
      main.textContent = item.label;
      main.title = item.label;
      lab.appendChild(cb);
      lab.appendChild(main);
      if (item.sub) {
        const sub = document.createElement('span');
        sub.className = 'kus-lp__picklist-sub';
        sub.textContent = item.sub;
        sub.title = item.sub;
        lab.appendChild(sub);
      }
      list.appendChild(lab);
    }
    refreshSummary();
  }
  filter?.addEventListener('input', render);
  function setAllVisible(on: boolean) {
    for (const item of visible) { if (on) checked.add(item.value); else checked.delete(item.value); }
    list.querySelectorAll<HTMLInputElement>('input[type=checkbox]').forEach((cb) => { cb.checked = on; });
    emit();
  }
  allBtn.addEventListener('click', () => setAllVisible(true));
  noneBtn.addEventListener('click', () => setAllVisible(false));

  return {
    element: wrap,
    setItems(next) {
      items = next.slice();
      checked.clear();
      for (const item of items) if (item.checked) checked.add(item.value);
      if (filter) filter.value = '';
      wrap.hidden = false;
      render();
      opts.onChange?.(selected());
    },
    selected,
    setAllVisible,
    clear() {
      items = [];
      visible = [];
      checked.clear();
      list.replaceChildren();
      wrap.hidden = true;
      refreshSummary();
    },
    count: () => items.length
  };
}

// ===== App table（複数アプリ × アプリごとのゲストスペース入力） =====

export interface AppTableRow { appId: string; guestId: string; appName?: string }
export interface AppTablePutResult { action: 'added' | 'filled' | 'existing' | 'ignored'; index: number }
export interface AppTableBulkPutResult { added: number; filled: number; existing: number; ignored: number }

export interface AppTableOptions {
  /** 初期行。未指定なら空の 1 行を表示する */
  initial?: AppTableRow[];
  /** 「現在のアプリ」ボタンに入れる既定アプリ ID（指定時のみボタン表示） */
  currentAppId?: string;
  /** 「現在のアプリ」ボタンで一緒に入れるゲスト ID（ゲストスペースの画面のとき） */
  currentGuestId?: string;
  appPlaceholder?: string;
  guestPlaceholder?: string;
  /** 常に表示しておく最小行数（既定 1）。これ以下は削除せずクリアする */
  minRows?: number;
  /** 行の追加・削除・編集が起きたら呼ばれる */
  onChange?: (rows: AppTableRow[]) => void;
}

export interface AppTableHandle {
  element: HTMLElement;
  /** appId が入力済みの行のみ（appId+guestId の重複は除去） */
  getApps(): AppTableRow[];
  /** 空行を含む全行 */
  getAllRows(): AppTableRow[];
  /** 先頭行（単一アプリ用途）。空でも空文字で返す */
  first(): AppTableRow;
  /** 末尾に 1 行追加して返す */
  addRow(appId?: string, guestId?: string, opts?: { focus?: boolean; appName?: string }): void;
  /** 空行を優先してセットし、同じ appId+guestId が既にあれば行を増やさない */
  putApp(appId?: string, guestId?: string, opts?: { focus?: boolean; appName?: string }): AppTablePutResult;
  /** putApp と同じ規則で複数件をまとめて入れる（変更通知は最後に 1 回だけ） */
  putApps(list: AppTableRow[]): AppTableBulkPutResult;
  /** 既存行をすべて置き換える（rows が空なら空 1 行） */
  setApps(rows: AppTableRow[]): void;
  /** 全行を空にする（最小行数は残す） */
  clear(): void;
  /** appId が入力済みの行数 */
  count(): number;
}

interface AppTableRowEntry {
  tr: HTMLTableRowElement;
  app: HTMLInputElement;
  guest: HTMLInputElement;
  name: HTMLElement;
  appName: string;
  copyBtn: HTMLButtonElement;
}

/**
 * 「アプリID + ゲストスペース」を表形式で 1〜N 件入力するコンポーネント。
 * - 1 行だけ使えば単一アプリ指定、複数行で一括処理に使える（単一/複数を分けない）
 * - アプリごとに異なるゲストスペースを指定できる
 * - 各行に「↑コピー」（上の行の内容をコピー）「複製」「×（削除）」を備える
 */
export function makeAppTable(opts: AppTableOptions = {}): AppTableHandle {
  const minRows = Math.max(1, opts.minRows ?? 1);
  const wrap = document.createElement('div');
  wrap.className = 'kus-lp__apptable';

  const tableScroll = document.createElement('div');
  tableScroll.className = 'kus-lp__apptable-scroll';
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  thead.innerHTML =
    '<tr><th class="kus-lp__apptable-no" scope="col">#</th>' +
    '<th scope="col">アプリID</th>' +
    '<th scope="col">ゲストスペースID</th>' +
    '<th class="kus-lp__apptable-acts-h" scope="col">操作</th></tr>';
  table.appendChild(thead);
  const tbody = document.createElement('tbody');
  table.appendChild(tbody);
  tableScroll.appendChild(table);
  wrap.appendChild(tableScroll);

  const foot = document.createElement('div');
  foot.className = 'kus-lp__apptable-foot';
  const addBtn = makeButton('＋ 行を追加', 'sub');
  foot.appendChild(addBtn);
  if (opts.currentAppId && /^\d+$/.test(String(opts.currentAppId).trim())) {
    const curBtn = makeButton('現在のアプリ', 'sub');
    curBtn.title = '今開いているアプリのIDを空き行に入れます';
    curBtn.addEventListener('click', () => {
      const id = String(opts.currentAppId).trim();
      const guest = String(
        opts.currentGuestId ?? (typeof location !== 'undefined' ? extractGuestIdFromInput(location.pathname || '') : '')
      ).trim();
      // 「07」の行があれば App 7 は入力済み（getApps と同じく先頭の 0 を外して比べる）
      if (rows.some((r) => rowAppId(r) === canonicalAppId(id) && r.guest.value.trim() === guest)) return;
      const empty = rows.find((r) => !r.app.value.trim());
      if (empty) {
        empty.app.value = id;
        empty.guest.value = guest;
        setAppName(empty, '');
        empty.app.focus();
      } else {
        insertRow(rows.length, id, guest, true);
      }
      emitChange();
    });
    foot.appendChild(curBtn);
  }
  const count = document.createElement('span');
  count.className = 'kus-lp__apptable-count';
  foot.appendChild(count);
  wrap.appendChild(foot);

  const hint = document.createElement('div');
  hint.className = 'kus-lp__apptable-hint';
  hint.textContent = 'アプリIDは「100, 120, 130」のようにカンマ区切りでまとめて入力・貼り付けすると自動で行に分割されます。アプリURLの貼り付けにも対応しています。';
  wrap.appendChild(hint);

  const rows: AppTableRowEntry[] = [];

  /**
   * 行のアプリID。全角数字は半角に、数字だけなら先頭の 0 を外す（「07」は App 7。kintone はアプリIDを数値として読む）。
   * 確認画面・取得・書き込み・読み込んだ設定JSONとの対応・重複の判定で、「7」と「07」を同じアプリにする。入力欄の文字は変えない。
   */
  function rowAppId(r: AppTableRowEntry): string {
    return canonicalAppId(normalizeIdInputText(r.app.value).trim());
  }

  function getApps(): AppTableRow[] {
    const seen = new Set<string>();
    const out: AppTableRow[] = [];
    for (const r of rows) {
      const appId = rowAppId(r);
      if (!appId) continue;
      const guestId = normalizeIdInputText(r.guest.value).trim();
      const key = `${appId}::${guestId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const row: AppTableRow = { appId, guestId };
      if (r.appName) row.appName = r.appName;
      out.push(row);
    }
    return out;
  }
  function getAllRows(): AppTableRow[] {
    return rows.map((r) => {
      const row: AppTableRow = { appId: rowAppId(r), guestId: normalizeIdInputText(r.guest.value).trim() };
      if (r.appName) row.appName = r.appName;
      return row;
    });
  }
  function setAppName(entry: AppTableRowEntry, appName: string) {
    entry.appName = String(appName || '').trim();
    entry.name.textContent = entry.appName;
    entry.name.title = entry.appName ? `アプリ名: ${entry.appName}` : '';
    entry.name.classList.toggle('kus-lp__apptable-name--empty', !entry.appName);
  }
  function setRowValues(entry: AppTableRowEntry, appId: string, guestId: string, appName: string) {
    entry.app.value = appId;
    entry.guest.value = guestId;
    setAppName(entry, appName);
  }
  function refresh() {
    rows.forEach((r, i) => {
      const no = r.tr.querySelector('.kus-lp__apptable-no') as HTMLElement | null;
      if (no) no.textContent = String(i + 1);
      r.copyBtn.disabled = i === 0;
    });
    const n = getApps().length;
    count.textContent = n ? `${n} アプリ` : '未入力';
  }
  function emitChange() {
    refresh();
    opts.onChange?.(getApps());
  }
  function parseAppToken(token: string, fallbackGuest: string): { appId: string; guestId: string } {
    const trimmed = normalizeIdInputText(token).trim();
    if (!trimmed || /^\d+$/.test(trimmed)) return { appId: trimmed, guestId: fallbackGuest };
    const extractedApp = extractAppIdFromInput(trimmed);
    if (!extractedApp) return { appId: trimmed, guestId: fallbackGuest };
    const extractedGuest = extractGuestIdFromInput(trimmed);
    const guestId = extractedGuest || (/\/k\/\d+(?:[/?#]|$)/i.test(trimmed) ? '' : fallbackGuest);
    return { appId: extractedApp, guestId };
  }
  /**
   * 1 つのアプリID入力欄に「100, 120, 130」のようにカンマ区切りで入力された値を、
   * 先頭をその行に残し、残りを直後の行へ分割展開する。URL 貼り付け時は AppID/GuestID を抽出する。
   * @returns 分割またはURL抽出が発生したら true
   */
  function distributeAppTokens(entry: AppTableRowEntry): boolean {
    // 全角数字・全角カンマ（１０１，１０２）は半角にしてから分ける（貼り付けは input を通らないため、ここでも直す）
    normalizeIdInputValue(entry.guest);
    const raw = normalizeIdInputText(entry.app.value);
    const guestVal = entry.guest.value.trim();
    if (!/[,、，\s]/.test(raw)) {
      const parsed = parseAppToken(raw, guestVal);
      if (parsed.appId !== entry.app.value || parsed.guestId !== guestVal) {
        entry.app.value = parsed.appId;
        entry.guest.value = parsed.guestId;
        setAppName(entry, '');
        return true;
      }
      return false;
    }
    const tokens = raw.split(/[,、，\s]+/).map((t) => t.trim()).filter(Boolean);
    if (tokens.length <= 1) {
      // 区切り文字だけ / 末尾カンマなどは正規化（先頭トークンのみ残す）
      const parsed = parseAppToken(tokens[0] || '', guestVal);
      if (entry.app.value !== parsed.appId || entry.guest.value.trim() !== parsed.guestId) {
        entry.app.value = parsed.appId;
        entry.guest.value = parsed.guestId;
        setAppName(entry, '');
        return true;
      }
      return false;
    }
    const first = parseAppToken(tokens[0], guestVal);
    entry.app.value = first.appId;
    entry.guest.value = first.guestId;
    setAppName(entry, '');
    const start = rows.indexOf(entry);
    let last = entry;
    for (let k = 1; k < tokens.length; k += 1) {
      const next = parseAppToken(tokens[k], guestVal);
      last = insertRow(start + k, next.appId, next.guestId, false);
    }
    try { last.app.focus(); } catch { /* noop */ }
    return true;
  }
  function removeRow(entry: AppTableRowEntry) {
    if (rows.length <= minRows) {
      entry.app.value = '';
      entry.guest.value = '';
      setAppName(entry, '');
      emitChange();
      return;
    }
    const idx = rows.indexOf(entry);
    if (idx >= 0) rows.splice(idx, 1);
    entry.tr.remove();
    emitChange();
  }
  function insertRow(index: number, appId = '', guestId = '', focus = false, appName = ''): AppTableRowEntry {
    const tr = document.createElement('tr');
    const tdNo = document.createElement('td');
    tdNo.className = 'kus-lp__apptable-no';
    const tdApp = document.createElement('td');
    const tdGuest = document.createElement('td');
    const tdAct = document.createElement('td');
    tdAct.className = 'kus-lp__apptable-acts';

    const app = makeInput({ placeholder: opts.appPlaceholder || 'アプリID（カンマ区切りで複数可）', ariaLabel: 'アプリID', idInput: true });
    const guest = makeInput({ placeholder: opts.guestPlaceholder || '空欄=通常スペース', ariaLabel: 'ゲストスペースID', idInput: true });
    app.value = appId;
    guest.value = guestId;
    const name = document.createElement('div');
    name.className = 'kus-lp__apptable-name';

    const copyBtn = makeButton('↑コピー', 'sub');
    copyBtn.title = '上の行のアプリID・ゲストスペースIDをこの行へコピー';
    const dupBtn = makeButton('複製', 'sub');
    dupBtn.title = 'この行を下に複製';
    const delBtn = makeButton('×', 'ghost');
    delBtn.title = 'この行を削除';

    tdApp.appendChild(app);
    tdApp.appendChild(name);
    tdGuest.appendChild(guest);
    tdAct.appendChild(copyBtn);
    tdAct.appendChild(dupBtn);
    tdAct.appendChild(delBtn);
    tr.appendChild(tdNo);
    tr.appendChild(tdApp);
    tr.appendChild(tdGuest);
    tr.appendChild(tdAct);

    const entry: AppTableRowEntry = { tr, app, guest, name, appName: '', copyBtn };
    setAppName(entry, appName);

    copyBtn.addEventListener('click', () => {
      const idx = rows.indexOf(entry);
      if (idx <= 0) return;
      const prev = rows[idx - 1];
      app.value = prev.app.value;
      guest.value = prev.guest.value;
      setAppName(entry, prev.appName);
      app.focus();
      emitChange();
    });
    dupBtn.addEventListener('click', () => {
      const idx = rows.indexOf(entry);
      const ne = insertRow(idx + 1, app.value.trim(), guest.value.trim(), true, entry.appName);
      ne.app.focus();
      emitChange();
    });
    delBtn.addEventListener('click', () => removeRow(entry));
    app.addEventListener('input', () => { if (entry.appName) setAppName(entry, ''); emitChange(); });
    guest.addEventListener('input', emitChange);
    // カンマ（,／、／，）・空白・改行区切りで複数アプリIDをまとめて入力したら自動で行へ分割する。
    // 入力途中の誤分割を避けるため、確定（change/blur）時とペースト時にのみ分割する。
    app.addEventListener('change', () => { if (distributeAppTokens(entry)) emitChange(); });
    app.addEventListener('paste', (ev: ClipboardEvent) => {
      const text = ev.clipboardData?.getData('text') || '';
      const hasUrl = Boolean(extractAppIdFromInput(text.trim())) && !/^\d+$/.test(text.trim());
      if (!/[,、，\s]/.test(text) && !hasUrl) return;
      ev.preventDefault();
      const start = app.selectionStart ?? app.value.length;
      const end = app.selectionEnd ?? start;
      const combined = app.value.slice(0, start) + text + app.value.slice(end);
      app.value = combined;
      if (distributeAppTokens(entry)) emitChange();
    });

    const at = Math.min(Math.max(index, 0), rows.length);
    if (at >= rows.length) tbody.appendChild(tr);
    else tbody.insertBefore(tr, rows[at].tr);
    rows.splice(at, 0, entry);
    // 呼び出し側の emitChange() でまとめて更新し、一括入力時の全行走査を避ける。
    if (focus) app.focus();
    return entry;
  }

  addBtn.addEventListener('click', () => {
    const e = insertRow(rows.length, '', '', true);
    e.app.focus();
    emitChange();
  });

  function putApp(appId = '', guestId = '', o: { focus?: boolean; appName?: string } = {}): AppTablePutResult {
    const id = String(appId || '').trim();
    if (!id) return { action: 'ignored', index: -1 };
    const guest = String(guestId || '').trim();
    const appName = String(o.appName || '').trim();
    const empty = rows.find((r) => !r.app.value.trim());
    // 空文字は通常スペース。空き行に残った別のゲストIDを流用しない。「07」の行があれば App 7 は追加済み。
    const targetGuest = guest;
    const existing = rows.find((r) => rowAppId(r) === canonicalAppId(id) && r.guest.value.trim() === targetGuest);
    if (existing) {
      if (appName && existing.appName !== appName) {
        setAppName(existing, appName);
        emitChange();
      }
      if (o.focus) existing.app.focus();
      return { action: 'existing', index: rows.indexOf(existing) };
    }
    if (empty) {
      setRowValues(empty, id, targetGuest, appName);
      if (o.focus) empty.app.focus();
      emitChange();
      return { action: 'filled', index: rows.indexOf(empty) };
    }
    const entry = insertRow(rows.length, id, guest, !!o.focus, appName);
    emitChange();
    return { action: 'added', index: rows.indexOf(entry) };
  }

  function putApps(list: AppTableRow[]): AppTableBulkPutResult {
    const result: AppTableBulkPutResult = { added: 0, filled: 0, existing: 0, ignored: 0 };
    // 数千件でも行ごとに全行を走査しないよう、既存行と空き行を先に索引化する。
    const keyOf = (appId: string, guestId: string) => `${canonicalAppId(appId)}::${guestId}`;
    const existingByKey = new Map<string, AppTableRowEntry>();
    for (const r of rows) {
      const id = rowAppId(r);
      const key = keyOf(id, r.guest.value.trim());
      if (id && !existingByKey.has(key)) existingByKey.set(key, r);
    }
    const empties = rows.filter((r) => !r.app.value.trim());
    let changed = false;
    for (const item of Array.isArray(list) ? list : []) {
      const id = String(item?.appId || '').trim();
      if (!id) { result.ignored += 1; continue; }
      const guest = String(item?.guestId || '').trim();
      const appName = String(item?.appName || '').trim();
      const existing = existingByKey.get(keyOf(id, guest));
      if (existing) {
        if (appName && existing.appName !== appName) { setAppName(existing, appName); changed = true; }
        result.existing += 1;
        continue;
      }
      const empty = empties.shift();
      const entry = empty || insertRow(rows.length, id, guest, false, appName);
      if (empty) setRowValues(empty, id, guest, appName);
      existingByKey.set(keyOf(id, guest), entry);
      if (empty) result.filled += 1; else result.added += 1;
      changed = true;
    }
    if (changed) emitChange();
    return result;
  }

  function setApps(list: AppTableRow[]) {
    rows.splice(0).forEach((r) => r.tr.remove());
    tbody.innerHTML = '';
    const src = Array.isArray(list) && list.length ? list : [{ appId: '', guestId: '' }];
    src.forEach((r) => insertRow(
      rows.length,
      String(r.appId || '').trim(),
      String(r.guestId || '').trim(),
      false,
      String(r.appName || '').trim()
    ));
    while (rows.length < minRows) insertRow(rows.length, '', '');
    emitChange();
  }

  // 初期化
  setApps(opts.initial || []);

  return {
    element: wrap,
    getApps,
    getAllRows,
    first: () => {
      const r = rows[0];
      if (!r) return { appId: '', guestId: '' };
      const row: AppTableRow = { appId: rowAppId(r), guestId: normalizeIdInputText(r.guest.value).trim() };
      if (r.appName) row.appName = r.appName;
      return row;
    },
    addRow: (appId = '', guestId = '', o = {}) => { insertRow(rows.length, appId, guestId, !!o.focus, String(o.appName || '').trim()); emitChange(); },
    putApp,
    putApps,
    setApps,
    clear: () => setApps([]),
    count: () => getApps().length
  };
}

// ===== Tab bar =====

export interface TabSpec { id: string; label: string; build: (panel: HTMLElement) => void }

let tabSequence = 0;

export function makeTabs(specs: TabSpec[], opts: { initial?: string } = {}): { bar: HTMLElement; panels: HTMLElement } {
  const bar = document.createElement('div');
  bar.className = 'kus-lp__tabs';
  bar.setAttribute('role', 'tablist');
  const panels = document.createElement('div');
  panels.className = 'kus-lp__tab-panels';

  const tabBtns: HTMLButtonElement[] = [];
  const tabPanels: HTMLElement[] = [];

  function activate(id: string) {
    specs.forEach((spec, i) => {
      const on = spec.id === id;
      tabBtns[i].setAttribute('aria-selected', on ? 'true' : 'false');
      tabBtns[i].tabIndex = on ? 0 : -1;
      tabPanels[i].hidden = !on;
    });
  }

  specs.forEach((spec) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'kus-lp__tab';
    btn.setAttribute('role', 'tab');
    btn.textContent = spec.label;
    btn.dataset.tab = spec.id;
    let tabId: string;
    do { tabId = `kus-lite-tab-${++tabSequence}`; } while (document.getElementById(tabId));
    btn.id = tabId;
    btn.setAttribute('aria-controls', `${tabId}-panel`);
    btn.addEventListener('click', () => activate(spec.id));
    btn.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const index = specs.indexOf(spec);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? specs.length - 1
        : (index + (event.key === 'ArrowRight' ? 1 : specs.length - 1)) % specs.length;
      activate(specs[next].id);
      tabBtns[next].focus();
    });
    bar.appendChild(btn);
    tabBtns.push(btn);

    const panel = document.createElement('div');
    panel.className = 'kus-lp__tab-panel';
    panel.setAttribute('role', 'tabpanel');
    panel.id = `${tabId}-panel`;
    panel.setAttribute('aria-labelledby', tabId);
    panel.hidden = true;
    spec.build(panel);
    panels.appendChild(panel);
    tabPanels.push(panel);
  });

  const initial = specs.find(spec => spec.id === opts.initial)?.id || specs[0]?.id;
  if (initial) activate(initial);
  return { bar, panels };
}

// ===== Async wrapper =====

/** lite-ui の非同期処理共通ラッパー。エラーは setStatus(..., 'err') に流す */
export async function liteRun<T>(
  panel: LitePanelHandle,
  busyMsg: string,
  fn: () => Promise<T>,
  okMsg?: string
): Promise<T | undefined> {
  panel.setStatus(busyMsg, 'busy');
  panel.setBusy(true);
  const token = activeRun();
  try {
    const out = await fn();
    const tone = panel.status.dataset.tone;
    const currentText = panel.status.querySelector('.kus-lp__status-text')?.textContent || '';
    const cancelled = /キャンセルしました/.test(currentText);
    if (cancelled && (tone === 'busy' || tone === 'ok')) {
      panel.setStatus(currentText, 'info');
    } else if (okMsg && tone !== 'err' && tone !== 'warn' && tone !== 'info') {
      // 部分成功・比較未完了の警告やキャンセル案内を成功メッセージで上書きしない。
      panel.setStatus(okMsg, 'ok');
    } else if (tone === 'busy') {
      // 処理側の最終メッセージ（「…完了」など）がスピナー付きのまま残らないよう成功トーンへ切り替える
      panel.setStatus(currentText || '完了', 'ok');
    }
    if (token?.cancelled && !cancelled && panel.status.dataset.tone !== 'err') {
      // 中止を要求したが最後まで終わった場合も、止めた項目があるかもしれないことを知らせる
      let base = panel.status.querySelector('.kus-lp__status-text')?.textContent || '';
      if (/^中止しています/.test(base)) base = okMsg || '処理が終わりました';
      // 処理側がすでに中止の内訳（未実行の件数など）を伝えていれば、同じ注意を重ねない
      panel.setStatus(/中止/.test(base) ? base : `${base}（中止を要求したため、途中で止めた項目があるかもしれません。結果を確認してください）`, 'warn');
    }
    return out;
  } catch (e: any) {
    if (isRunCancelledError(e)) {
      // 既存のログは消さない。API 層は次のリクエストの前で止めるので、実行済みの書き込みは取り消されていない。
      panel.setStatus(token && token.writes > 0
        ? '中止しました。次のリクエストの前で止めました。途中まで書き込んだ内容は取り消していません。'
        : '中止しました。次のリクエストの前で止めました（書き込みは行っていません）。', 'warn');
      return undefined;
    }
    const message = String(e?.message || e || '不明なエラー');
    const lines = message.split('\n').map((line) => line.trim()).filter(Boolean);
    const [first, ...rest] = lines.length ? lines : [message];
    // kintone が受け付けなかった項目（入力エラーの errors）は、どのフィールドの何かが 1 行目だけでは分からないため、
    // 先頭の数件と「ほか N 件」をステータスにも出す（全件は下のログ。kintoneErrorDetail.ts）。
    const details = summarizeKintoneErrorDetails(kintoneErrorDetailsOf(e));
    const withDetails = (text: string) => (details.length ? `${text}\n${details.map((line) => `・${line}`).join('\n')}` : text);
    if (e?.partialSuccess === true || e?.writeUnconfirmed === true) {
      // 一部だけ成功した結果（ファイルは保存済みなど）と、書き込みの応答が届かず反映されたか分からない結果（settingsWrite.ts）:
      // 失敗と言い切らず、要点を警告色で、内訳はログへ
      // 要点が括弧で終わるときは括弧を重ねない
      const logNote = rest.length ? (/[）)]$/.test(first) ? '。詳細は下のログを確認してください' : '（詳細は下のログ）') : '';
      panel.setStatus(withDetails(`${first}${logNote}`), 'warn');
      if (rest.length) panel.setResult(lines.join('\n'));
      return undefined;
    }
    if (token?.cancelled && (e?.cancelReport === true || /^中止しました/.test(first))) {
      // 中止後に残りの項目などを報告する件数つきの報告。1 行目を要点に、内訳はログへ出す
      panel.setStatus(`${first}${rest.length ? '（詳細は下のログ）' : ''}`, 'warn');
      if (rest.length) panel.setResult(lines.join('\n'));
      return undefined;
    }
    if (token?.cancelled) {
      // 中止を要求した後に起きた本物の失敗は、中止ではなくエラーとして示す
      panel.setStatus(withDetails(`エラー: ${first}（中止の要求後に失敗しました${rest.length ? '。詳細は下のログ' : ''}）`), 'err');
      if (rest.length) panel.setResult(lines.join('\n'));
      return undefined;
    }
    // 1 行目（要点）と kintone が受け付けなかった項目の先頭の数件はステータスへ、部分成功の内訳や API コンテキストは下のログへ出す
    panel.setStatus(withDetails(`エラー: ${first}${rest.length ? '（詳細は下のログ）' : ''}`), 'err');
    if (rest.length) panel.setResult(lines.join('\n'));
    return undefined;
  } finally {
    panel.setBusy(false);
  }
}
