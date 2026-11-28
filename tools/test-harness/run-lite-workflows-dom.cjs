#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const TOOL = path.join(ROOT, 'tools/統合ツール');
const OUT = path.join(ROOT, '.iter-shots/lite-workflows');
const esbuild = require(path.join(TOOL, 'node_modules/esbuild'));
const { checkIdInputsNormalize } = require('./id-input-check.cjs');

const MODULES = {
  design: ['runDesignCopyAiMdStandalone', 'runDesignCopyMdStandalone', 'runDesignDiffMdStandalone', 'runDesignExportStandalone', 'runDesignExportXlsxStandalone', 'runBatchDesignExportXlsxZipStandalone', 'runBatchDesignExportMdZipStandalone'],
  'settings-export': ['runSettingsExportSearchStandalone', 'runSettingsExportStandalone', 'runSettingsExportListSpaceAppsStandalone'],
  er: ['runGenerateERDiagramStandalone', 'runExportERDiagramHtmlStandalone', 'runExportERMarkdownStandalone', 'runExportERMermaidStandalone', 'runExportERRelationsCsvStandalone'],
  process: ['runRenderProcessFlowStandalone', 'runProcessBatchZipStandalone'],
  field: ['runFieldApplyStandalone', 'runLoadFieldsStandalone', 'runBulkRenameFieldStandalone', 'runFieldApplyMultiStandalone'],
  jsconfig: ['runApplyJsConfigStandalone', 'runFetchJsConfigStandalone', 'runBatchJsConfigDownloadStandalone', 'runApplyJsConfigMultiStandalone'],
  record: ['runCsvExportBatchStandalone', 'runCsvImportStandalone', 'runCsvImportBatchStandalone', 'runPreviewCsvImportStandalone', 'runBatchProcessStandalone', 'runRecordCopyStandalone', 'runAttachmentDownloadStandalone', 'runRecordBackupStandalone', 'runLoadStatusActionsStandalone', 'runLoadViewsStandalone', 'runLoadAttachmentFieldsStandalone']
};
const CASES = [
  ['design', 'mountDesignLitePanel', '設計書', 'Excel設計書を保存'],
  ['settings-export', 'mountSettingsExportLitePanel', '設定取得', '設定をJSONで保存'],
  ['er', 'mountErLitePanel', 'ER図', 'ER図を開く'],
  ['process', 'mountProcessLitePanel', 'プロセス図', 'プロセス図を表示'],
  ['csv-export', 'mountCsvExportLitePanel', 'CSV出力', 'CSVを出力'],
  ['field', 'mountFieldLitePanel', 'フィールド追加', '反映先プレビューへ反映'],
  ['jsconfig', 'mountJsconfigLitePanel', 'JS/CSS設定', 'JS/CSS設定を取得'],
  ['record', 'mountRecordLitePanel', 'レコード管理', 'CSVを出力']
];
// アプリID・ゲストスペースID・スペースIDの欄の全角数字（12 ツールすべて）。上の 8 つに、差分比較・プレビュー反映・本番反映・データ品質チェックを加える。
// 数は画面にある ID 欄の最小数（欄を足したら増やしてよい。減ったら欄の付け忘れを疑う）。
const ID_INPUT_CASES = [
  ...CASES.map(([id, mount, title]) => [id, mount, title]),
  ['diff', 'mountDiffLitePanel', '差分比較'],
  ['reflect', 'mountReflectLitePanel', 'プレビュー反映'],
  ['deploy', 'mountDeployLitePanel', '本番反映'],
  ['record-quality', 'mountRecordQualityLitePanel', 'データ品質チェック']
];
const ID_INPUT_MIN = { design: 2, 'settings-export': 4, er: 4, process: 2, 'csv-export': 2, field: 4, jsconfig: 5, record: 4, diff: 4, reflect: 5, deploy: 3, 'record-quality': 2 };

function fixtures() {
  const config = { desktop: { js: [{ type: 'URL', url: 'https://example.invalid/app.js' }], css: [] }, mobile: { js: [], css: [] }, scope: 'ALL' };
  window.__workflowFixture = {
    calls: [], fail: false,
    async invoke(name, args) {
      // 設定一括取得は第 2 引数の保存オプション（JS/CSSファイルの有無・フォルダ分け）も残す
      // 設計書の単一出力は第 2 引数の対象（アプリID・読み込んだ設定JSON）、設定一括取得は対象アプリも残す
      const designSource = name === 'runDesignExportStandalone' && args[1] ? { appId: args[1].appId, guestId: args[1].guestId, imported: !!args[1].importedBundle } : null;
      this.calls.push({ name, input: args[0], ...(designSource ? { source: designSource } : {}), ...(name === 'runSettingsExportStandalone' ? { apps: (args[1]?.apps || []).map(app => [app.appId, app.guestId || '']), options: { includeCustomizeFiles: args[1]?.includeCustomizeFiles, customizeFileLayout: args[1]?.customizeFileLayout, excludePluginConfig: args[1]?.excludePluginConfig, customizeFileOrderPrefix: args[1]?.customizeFileOrderPrefix } } : {}) });
      const status = args.find(arg => typeof arg === 'function');
      status?.('サンプルデータを処理中…');
      await new Promise(resolve => setTimeout(resolve, 130));
      if (this.fail) throw new Error('サンプル取得失敗');
      if (name === 'runFetchJsConfigStandalone') {
        // withFile: 取得した JSON にアップロード済みファイル（FILE 形式）が含まれる場合
        const fetched = this.withFile ? { ...config, desktop: { js: [...config.desktop.js, { type: 'FILE', file: { fileKey: 'src-1', name: 'app.js', contentType: 'text/javascript', size: '120' } }], css: [] } } : config;
        args[2].setJson(JSON.stringify(fetched, null, 2));
        args[2].setCustomizeHtml('<p>サンプルのJSファイルが1件あります。</p>');
      }
      if (name === 'runRenderProcessFlowStandalone') {
        const ui = args[2];
        ui.textEl.value = 'graph LR; 新規 --> 完了';
        ui.viewEl.innerHTML = '<div style="padding:24px;text-align:center;font-size:20px">新規 → 確認中 → 完了</div>';
        ui.simUi.container.style.display = 'block';
        ui.simUi.current.textContent = '新規';
        ui.simUi.select.innerHTML = '<option value="done">完了にする</option>';
        ui.simUi.startBtn.onclick = () => { ui.simUi.current.textContent = '新規'; };
        ui.simUi.execBtn.onclick = () => { ui.simUi.current.textContent = '完了'; };
      }
      status?.('サンプル処理が完了しました。実アプリへの書き込みはありません。', false);
      if (name === 'runLoadFieldsStandalone') return { memo: { type: 'SINGLE_LINE_TEXT', code: 'memo', label: 'メモ' } };
      if (name === 'runFieldApplyStandalone') return ['サンプル: フィールド1件の反映が完了'];
      if (name === 'runFieldApplyMultiStandalone') return { headline: `サンプル: ${args[0].targets.length} 件の反映先への反映が完了`, tone: 'ok', lines: args[0].targets.map(t => `成功\tApp ${t.appId}`), results: [] };
      if (name === 'runApplyJsConfigMultiStandalone') {
        const total = args[0].targets.length;
        const res = { declined: false, cancelled: false, results: [], counts: { total, success: total, failed: 0, conflict: 0, notExecuted: 0 }, headline: `サンプル: ${total} 件の反映先への反映が完了`, tone: 'ok' };
        // 結果は結果のオブジェクトで渡す（画面が renderJsConfigMultiResult で要素にする）
        args[2](res);
        return res;
      }
      if (name === 'runProcessBatchZipStandalone') return {
        rows: args[0].apps.map(app => ({ appId: app.appId, guestId: app.guestId || '', appName: app.appName || '', outcome: 'enabled', stateCount: 2, actionCount: 1, warnings: [], reason: '', file: `diagrams/${app.appId}.mmd` })),
        counts: { enabled: args[0].apps.length, disabled: 0, failed: 0, notRun: 0 }, stoppedAt: -1, zipName: 'sample.zip', zipEntries: []
      };
      if (name === 'runApplyJsConfigStandalone') args[2]('<p>サンプル: JS/CSS反映が完了</p>');
      // retryApps: 取り直す対象（結果画面の「取得できなかったアプリだけを対象に残す」）。既定は全アプリ取得できた
      if (name === 'runSettingsExportStandalone') return { summaryHtml: '<p>対象1アプリの設定取得が完了しました。</p>', retryApps: this.retryApps || [] };
      if (name === 'runRenderProcessFlowStandalone') return { states: { new: {}, done: {} }, actions: [{ name: '完了' }] };
      if (name === 'runBulkRenameFieldStandalone') return { properties: { renamed: { type: 'SINGLE_LINE_TEXT' } }, renamePairs: [{ from: 'memo', to: 'renamed' }] };
      if (name === 'runLoadStatusActionsStandalone') return { actions: [{ name: '完了にする', from: '新規', to: '完了' }] };
      if (name === 'runLoadViewsStandalone') return [
        { id: '11', name: '全件', type: 'LIST', filter: '', sort: '', query: '' },
        { id: '12', name: '新しい順', type: 'LIST', filter: 'status = "新規"', sort: '更新日時 desc', query: 'status = "新規" order by 更新日時 desc' }
      ];
      if (name === 'runLoadAttachmentFieldsStandalone') return [];
      if (name.includes('Search') || name.includes('Space')) return [];
      return {};
    }
  };
  window.kintone = { app: { getId: () => 202 }, api: Object.assign(async () => ({}), { url: p => p }) };
}

async function makeBundle(entry) {
  const result = await esbuild.build({
    absWorkingDir: TOOL, entryPoints: [`src/entries/${entry}-lite-ui.ts`], bundle: true, write: false,
    format: 'iife', globalName: 'ToolHarness', platform: 'browser', target: ['chrome110'], logLevel: 'silent',
    plugins: [require(path.join(TOOL, 'rawTextPlugin.js')).rawTextPlugin, { name: 'workflow-mocks', setup(build) {
      build.onResolve({ filter: /tabs\/[\w-]+-standalone\.js$/ }, args => {
        const key = args.path.match(/\/([\w-]+)-standalone\.js$/)[1];
        return MODULES[key] ? { path: key, namespace: 'fixture' } : null;
      });
      build.onLoad({ filter: /.*/, namespace: 'fixture' }, args => {
        const actualStandalone = path.join(TOOL, 'src/tabs', `${args.path}-standalone.ts`);
        let contents = `export * from ${JSON.stringify(actualStandalone)};\n`;
        contents += MODULES[args.path].map(name => `export const ${name} = (...args) => window.__workflowFixture.invoke('${name}', args);`).join('\n');
        if (args.path === 'settings-export') contents += '\nexport function renderSettingsExportSearchResultsHtml(){ return ""; }';
        if (args.path === 'jsconfig') contents += '\nexport function runExportJsConfigStandalone(text, app, status){window.__workflowFixture.calls.push({name:"runExportJsConfigStandalone",input:text});status("JSON保存完了");}';
        if (args.path === 'record') contents += `
          export function parseRecordAppIds(value){const ids=String(value).split(/[\\s,、，]+/).filter(Boolean);if(ids.some(id=>!/^\\d+$/.test(id)))throw new Error('アプリIDは数値で指定してください。');return [...new Set(ids)];}
          export async function runRecordAppBatchStandalone(value, fn, status){for(const id of parseRecordAppIds(value))await fn(id);status('全アプリの処理が完了しました。');}
        `;
        return { contents, loader: 'js', resolveDir: TOOL };
      });
    } }]
  });
  return result.outputFiles[0].text;
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true, channel: process.argv.includes('--browser') ? process.argv[process.argv.indexOf('--browser') + 1] : 'chrome' });
  const results = [];
  try {
    for (const [id, mount, title, defaultAction] of CASES) {
      const script = await makeBundle(id);
      const demo = '<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title + ' · 操作デモ</title><body style="background:#e8edf3"><script>(' + fixtures.toString() + ')();\n' + script.replace(/<\/script/gi, '<\\/script') + `\nToolHarness.${mount}();document.querySelector('.kus-lp__subtitle').textContent='操作デモ · サンプルデータのみ。実アプリには通信しません。';</script></body></html>`;
      fs.writeFileSync(path.join(OUT, id + '-demo.html'), demo);
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
      await page.route('**/*', route => route.abort());
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const button = name => page.getByRole('button', { name, exact: true });
      const stage = n => page.locator('.kus-wf-stage').nth(n);
      const idle = () => page.waitForFunction(() => document.querySelector('.kus-wf')?.getAttribute('aria-busy') !== 'true');
      // 詳細設定・ほかの操作はポップアップ内にあるので、開いて操作し、閉じて戻る
      const openAdvanced = async () => { await button('詳細設定…').click(); assert.equal(await page.locator('dialog[open]').count(), 1, id + ': 詳細設定のポップアップを開く'); };
      const closeAdvanced = async () => { await page.getByRole('button', { name: '詳細設定を閉じる', exact: true }).click(); assert.equal(await page.locator('dialog[open]').count(), 0, id + ': 詳細設定のポップアップを閉じる'); };
      const chooseAction = async name => {
        const radio = page.getByRole('radio', { name, exact: true });
        if (!(await radio.isVisible())) await page.locator('.kus-wf-action--more').click();
        await radio.check();
        assert.equal(await page.locator('dialog[open]').count(), 0, id + ': 操作を選ぶとポップアップが閉じる');
      };
      try {
        await page.setContent(demo);
        assert.equal(await stage(0).isVisible(), true, id + ': 初期状態');
        assert.equal(await page.evaluate(() => window.__workflowFixture.calls.length), 0);
        if (id === 'design') {
          const appId = page.getByRole('textbox', { name: 'アプリID', exact: true }).first();
          const guestId = page.getByRole('textbox', { name: 'ゲストスペースID', exact: true }).first();
          await appId.fill('bad');
          assert.equal(await button('内容を確認する').isDisabled(), true, '設計書: 不正なアプリIDを確認前に止める');
          await appId.fill('202');
          await guestId.fill('bad');
          assert.equal(await button('内容を確認する').isDisabled(), true, '設計書: 不正なゲストIDを確認前に止める');
          await guestId.fill('');
          // 表面の操作は 3 つまで。残りは「ほかの操作…」のポップアップで選ぶ
          assert.equal(await stage(0).locator('input[type=radio]:visible').count(), 3, '設計書: 表面の操作は3つまで');
          const more = page.locator('.kus-wf-action--more');
          assert.match(await more.innerText(), /ほかの操作…（10 件）/);
          await more.click();
          assert.equal(await page.locator('#kus-design-lite-more-actions').isVisible(), true, '設計書: ほかの操作を開く');
          assert.equal(await page.locator('#kus-design-lite-more-actions input[type=radio]:visible').count(), 10);
          await page.getByRole('radio', { name: 'AI向けMarkdownをコピー', exact: true }).check();
          assert.equal(await page.locator('#kus-design-lite-more-actions').isVisible(), false, '設計書: 選ぶと閉じる');
          assert.equal(await more.getAttribute('aria-pressed'), 'true');
          assert.match(await more.innerText(), /AI向けMarkdownをコピー/);
          await page.getByRole('radio', { name: 'Excel設計書を保存', exact: true }).check();
          assert.equal(await more.getAttribute('aria-pressed'), 'false');
          // 設定JSON読込は詳細設定のポップアップ内
          assert.equal(await page.getByText('設定JSON: 未読込').isVisible(), false, '設計書: 設定JSON読込は表面に出さない');
          await openAdvanced();
          assert.equal(await page.getByText('設定JSON: 未読込').isVisible(), true);
          await closeAdvanced();
        }
        if (id === 'er') {
          const appId = page.getByRole('textbox', { name: '起点アプリID', exact: true });
          const guestId = page.getByRole('textbox', { name: 'ゲストスペースID', exact: true });
          const depth = page.getByPlaceholder('0=無制限', { exact: true });
          assert.equal(await depth.isVisible(), false, 'ER図: 詳細オプションは表面に出さない');
          await appId.fill('bad');
          assert.equal(await button('内容を確認する').isDisabled(), true, 'ER図: 不正なアプリIDを確認前に止める');
          // 日本語入力のまま入れた全角数字は半角にして受け付ける
          await appId.fill('');
          await appId.focus();
          await page.keyboard.insertText('２０２');
          assert.equal(await appId.inputValue(), '202', 'ER図: 全角数字の起点アプリIDを半角にする');
          assert.equal(await button('内容を確認する').isDisabled(), false, 'ER図: 全角数字で入れた起点アプリIDを受け付ける');
          await guestId.fill('bad');
          assert.equal(await button('内容を確認する').isDisabled(), true, 'ER図: 不正なゲストIDを確認前に止める');
          await guestId.fill('');
          await openAdvanced();
          await depth.fill('1.5');
          assert.equal(await button('内容を確認する').isDisabled(), true, 'ER図: 探索深さの小数を確認前に止める');
          await depth.fill('0');
          await page.getByPlaceholder('カンマ区切り (例: 100, 120)', { exact: true }).fill('303, 404');
          await closeAdvanced();
          // ポップアップ内の入力は確認画面にも反映される
          await button('内容を確認する').click();
          assert.match(await stage(1).innerText(), /追加起点[\s\S]*303, 404/, 'ER図: 詳細設定の入力を確認画面に反映する');
          await button('対象・条件を変更').click();
          // 起点が 50 以上のときの注意は、どの区切り（「,」「、」「，」・空白）でも出す
          for (const separator of [', ', '、', '，', ' ']) {
            await appId.fill(Array.from({ length: 60 }, (_, i) => String(1000 + i)).join(separator));
            await button('内容を確認する').click();
            assert.match(await stage(1).innerText(), /起点\s*60アプリ[\s\S]*起点が多い場合\s*60アプリを起点に/, 'ER図: 起点 60 件の件数と注意（区切り ' + JSON.stringify(separator) + '）');
            await button('対象・条件を変更').click();
          }
          await appId.fill('202');
          // 狭い画面でもポップアップが画面内に収まる
          for (const [width, height] of [[390, 844], [320, 640]]) {
            await page.setViewportSize({ width, height });
            await openAdvanced();
            const box = await page.locator('dialog[open]').evaluate(el => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; });
            assert.ok(box.left >= 0 && box.right <= width + 1 && box.top >= 0 && box.bottom <= height + 1, 'ER図: ポップアップが画面内 ' + width + ' ' + JSON.stringify(box));
            await closeAdvanced();
          }
          await page.setViewportSize({ width: 1440, height: 1000 });
        }
        if (id === 'process') {
          const appId = page.getByRole('textbox', { name: '対象アプリID', exact: true });
          const guestId = page.getByRole('textbox', { name: 'ゲストスペースID', exact: true });
          await appId.fill('bad');
          assert.equal(await button('内容を確認する').isDisabled(), true, 'プロセス図: 不正なアプリIDを確認前に止める');
          await appId.fill('202');
          await guestId.fill('bad');
          assert.equal(await button('内容を確認する').isDisabled(), true, 'プロセス図: 不正なゲストIDを確認前に止める');
          await guestId.fill('');
        }
        if (id === 'csv-export') {
          const appId = page.locator('.kus-lp__apptable input[aria-label="アプリID"]').first();
          const guestId = page.locator('.kus-lp__apptable input[aria-label="ゲストスペースID"]').first();
          await appId.fill('bad');
          assert.equal(await button('内容を確認する').isDisabled(), true, 'CSV出力: 不正なアプリIDを確認前に止める');
          await appId.fill('202');
          await guestId.fill('bad');
          assert.equal(await button('内容を確認する').isDisabled(), true, 'CSV出力: 不正なゲストIDを確認前に止める');
          await guestId.fill('');
          const csvQuery = page.getByRole('textbox', { name: '全対象アプリの絞り込み条件', exact: true });
          await csvQuery.fill('status = "新規" limit 10');
          assert.equal(await button('内容を確認する').isDisabled(), true, 'CSV出力: limit/offset を含む条件を確認前に止める');
          await csvQuery.fill('');
          await page.locator('details').filter({ hasText: '一覧の条件を利用する' }).locator('summary').click();
          const viewSource = page.getByPlaceholder('一覧取得元アプリID', { exact: true });
          const viewSourceValue = await viewSource.inputValue();
          await viewSource.fill('');
          await button('一覧読込').click(); await idle();
          assert.match(await page.locator('.kus-lp__status-text').first().innerText(), /一覧取得元のアプリIDを入力/, 'CSV出力: 一覧取得元が空なら入力を促す');
          await viewSource.fill(viewSourceValue);
          await button('一覧読込').click(); await idle();
          const viewSelect = page.getByRole('combobox', { name: '一覧の条件', exact: true });
          await viewSelect.selectOption('12');
          await button('▼ 条件へ反映').click();
          assert.equal(await page.getByRole('textbox', { name: '全対象アプリの絞り込み条件', exact: true }).inputValue(), 'status = "新規" order by 更新日時 desc', 'CSV出力: 一覧の絞り込みと並び順を保持する');
          await page.evaluate(() => { window.__workflowFixture.calls = []; });
          // 出力形式は「詳細設定…」のポップアップにある
          const csvFilename = page.getByRole('textbox', { name: '出力ファイル名', exact: true });
          assert.equal(await csvFilename.isVisible(), false, 'CSV出力: 出力形式は表面に出さない');
          await openAdvanced();
          await csvFilename.fill('売上');
          await closeAdvanced();
          await page.getByRole('button', { name: '「出力条件」の説明を表示', exact: true }).click();
          assert.match(await page.locator('.kus-lp__help-pop:visible').innerText(), /10,000 件を超えても全件取得します/, 'CSV出力: 補足説明を「?」から読む');
          await page.getByRole('button', { name: '「出力条件」の説明を表示', exact: true }).click();
          await button('内容を確認する').click();
          assert.match(await stage(1).innerText(), /ファイル名\s*売上/, 'CSV出力: 詳細設定の入力を確認画面に反映する');
          await button('対象・条件を変更').click();
          // アプリIDの先頭の 0: 対象表の「7, 07」は App 7 の 1 件。確認画面も 1 件（ZIP ではなく CSV）で、出力にも「7」を 1 件だけ渡す
          await appId.fill('7, 07');
          await appId.dispatchEvent('change');
          await button('内容を確認する').click();
          const zeroCsv = await stage(1).innerText();
          assert.match(zeroCsv, /対象\s*#7 · 本番\s*絞り込み条件/, 'CSV出力: 「7, 07」は確認画面の対象で 1 件');
          assert.doesNotMatch(zeroCsv, /#07/, 'CSV出力: 確認画面に「07」を別のアプリとして出さない');
          assert.match(zeroCsv, /保存形式\s*CSV（/, 'CSV出力: 「7, 07」は 1 アプリの CSV として保存する');
          await button(defaultAction).click(); await idle();
          assert.deepEqual((await page.evaluate(() => window.__workflowFixture.calls.at(-1))).input.apps.map(app => app.appId), ['7'], 'CSV出力: 「7, 07」は App 7 を 1 回だけ出力する');
          await page.evaluate(() => { window.__workflowFixture.calls = []; });
          await button('対象・条件を変更').click();
          for (const input of (await page.locator('.kus-lp__apptable input[aria-label="アプリID"]').all()).slice(1)) await input.fill('');
          await appId.fill('202');
        }
        if (id === 'field') {
          assert.equal(await button('内容を確認する').isDisabled(), true);
          await page.getByRole('textbox', { name: '反映先アプリID', exact: true }).fill('303');
          await button('反映元から読込').click(); await idle();
          assert.equal(await stage(0).isVisible(), true, '補助取得で勝手に結果画面へ進まない');
          assert.equal(await button('内容を確認する').isEnabled(), true);
          // マージ・反映オプション・リネームは詳細設定のポップアップ内。入力は確認画面に反映される
          const overwrite = page.getByRole('checkbox', { name: '既存フィールドを上書き更新', exact: true });
          assert.equal(await overwrite.isVisible(), false, 'フィールド追加: 反映オプションは表面に出さない');
          await openAdvanced();
          assert.match(await page.locator('dialog[open]').innerText(), /反映元からフィールドを選んでマージ[\s\S]*反映オプション・参照先変換[\s\S]*プレフィックス一括リネーム/);
          await overwrite.check();
          await closeAdvanced();
          await button('内容を確認する').click();
          assert.match(await stage(1).innerText(), /上書き更新する/, 'フィールド追加: 詳細設定の入力を確認画面に反映する');
          await button('対象・条件を変更').click();
          await page.evaluate(() => { window.__workflowFixture.calls = []; });
        }
        for (const [width, height] of [[1440,1000],[1024,1000],[768,1000],[390,844],[320,640],[720,450]]) {
          await page.setViewportSize({width,height});
          await page.screenshot({path:path.join(OUT, `${id}-setup-${width}.png`)});
          const geometry = await page.evaluate(() => {
            const canvas = document.querySelector('.kus-wf-canvas');
            const root = document.querySelector('.kus-wf').getBoundingClientRect();
            const footer = document.querySelector('.kus-wf-footer').getBoundingClientRect();
            return {overflow:canvas.scrollWidth-canvas.clientWidth,left:root.left,right:root.right,bottom:root.bottom,canvasHeight:canvas.clientHeight,canvasBottom:canvas.getBoundingClientRect().bottom,footerTop:footer.top};
          });
          assert.ok(geometry.overflow <= 1, id + ': 横はみ出し ' + width + ' ' + JSON.stringify(geometry));
          assert.ok(geometry.left >= 0 && geometry.right <= width+1 && geometry.bottom <= height+1);
          assert.ok(geometry.canvasBottom <= geometry.footerTop+1 && geometry.canvasHeight > 50);
          // 対象アプリ表（設計書・設定取得など）は「×」を含めて横にはみ出さない
          const tableOverflow = await page.evaluate(() => Array.from(document.querySelectorAll('.kus-lp__apptable-scroll')).filter(el => el.getClientRects().length).map(el => ({scrollWidth:el.scrollWidth,clientWidth:el.clientWidth})));
          for (const measured of tableOverflow) assert.ok(measured.scrollWidth <= measured.clientWidth, id + ': 対象アプリ表の横はみ出し ' + width + ' ' + JSON.stringify(measured));
          // 文字は補足でも 12.5px 以上（機能説明「文字は本文 14px・補足 12.5〜13px を下限」）。操作の説明・バッジ・見出しのボタンを含む
          const smallText = await page.evaluate(() => {
            const out = [];
            const walker = document.createTreeWalker(document.querySelector('.kus-lp'), NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) {
              const node = walker.currentNode; const parent = node.parentElement;
              if (!node.textContent.trim() || !parent || !parent.getClientRects().length || parent.closest('[hidden],dialog:not([open])')) continue;
              const size = parseFloat(getComputedStyle(parent).fontSize);
              if (size > 0 && size < 12.5) out.push(`${size}px ${parent.className || parent.tagName}: ${node.textContent.trim().slice(0, 20)}`);
            }
            return [...new Set(out)].slice(0, 5);
          });
          assert.deepEqual(smallText, [], id + ': 12.5px 未満の文字 ' + width);
        }
        await page.setViewportSize({width:1440,height:1000});
        await button('内容を確認する').click();
        assert.equal(await stage(1).isVisible(), true);
        assert.equal(await page.evaluate(() => window.__workflowFixture.calls.length), 0, '確認操作ではエンジンを呼ばない');
        assert.match(await stage(1).innerText(), /#202|#303/);
        await page.screenshot({path:path.join(OUT, `${id}-review.png`)});
        await button(defaultAction).evaluate(b => { b.click(); b.click(); });
        await idle();
        assert.equal(await page.evaluate(() => window.__workflowFixture.calls.length), 1, id + ': 二重実行を防ぐ');
        assert.equal(await stage(2).isVisible(), true);
        assert.match(await stage(2).innerText(), /完了/);
        assert.equal(await page.locator('.kus-lp__close').isEnabled(), true);
        await page.screenshot({path:path.join(OUT, `${id}-result.png`)});
        if (id === 'process') {
          await page.getByRole('button', { name: /アクション実行/ }).click();
          assert.match(await stage(2).innerText(), /完了/);
          await button('対象・条件を変更').click();
          const appId = page.getByRole('textbox', { name: '対象アプリID', exact: true });
          await appId.fill('303');
          assert.equal(await page.locator('textarea[aria-label="プロセス図のMermaidソース"]').evaluate(el => el.value), '', 'プロセス図: アプリ変更時に古いソースを消す');
          assert.equal(await page.locator('.kus-lp__card').filter({ hasText: 'シミュレーション' }).first().isHidden(), true, 'プロセス図: アプリ変更時にシミュレーションを隠す');
          assert.equal(await page.locator('select[aria-label="シミュレーションのアクション"]').evaluate(el => el.disabled), true, 'プロセス図: アプリ変更時に古いシミュレーションを無効化する');
          assert.match(await page.locator('.kus-lp__card').filter({ hasText: 'プロセス図' }).first().innerText(), /再描画してください/);
          await appId.fill('202');
          // 複数アプリ（環境内の全アプリも可）のプロセス図を ZIP で保存する
          await chooseAction('複数アプリのプロセス図をZIPで保存');
          const batchApp = page.locator('.kus-lp__apptable input[aria-label="アプリID"]:visible').first();
          await batchApp.fill('bad');
          assert.equal(await button('内容を確認する').isDisabled(), true, 'プロセス図: 一括出力の不正なアプリIDを確認前に止める');
          await batchApp.fill('202, 303');
          await batchApp.dispatchEvent('change');
          await button('内容を確認する').click();
          assert.match(await stage(1).innerText(), /#202[\s\S]*#303/, 'プロセス図: 一括出力の対象を確認画面に示す');
          const batchBefore = await page.evaluate(() => window.__workflowFixture.calls.length);
          await button('複数アプリのプロセス図をZIPで保存').click(); await idle();
          const batchCall = await page.evaluate(() => window.__workflowFixture.calls.at(-1));
          assert.equal(await page.evaluate(() => window.__workflowFixture.calls.length), batchBefore + 1);
          assert.equal(batchCall.name, 'runProcessBatchZipStandalone');
          assert.deepEqual(batchCall.input.apps.map(app => app.appId), ['202', '303'], 'プロセス図: 表の全行を一括出力へ渡す');
          assert.match(await stage(2).innerText(), /結果 2件: プロセス管理あり 2/);
          // アプリIDの先頭の 0: 対象表の「7, 07」は App 7 の 1 件。確認画面も 1 件で、取得にも「7」を 1 件だけ渡す
          await button('対象・条件を変更').click();
          for (const input of (await page.locator('.kus-lp__apptable input[aria-label="アプリID"]:visible').all()).slice(1)) await input.fill('');
          await batchApp.fill('7, 07');
          await batchApp.dispatchEvent('change');
          assert.equal(await button('内容を確認する').isEnabled(), true, 'プロセス図: 一括出力の「07」も App 7 として受け付ける');
          await button('内容を確認する').click();
          const zeroProcess = await stage(1).innerText();
          assert.match(zeroProcess, /対象アプリ\s*1件\s*#7/, 'プロセス図: 「7, 07」は確認画面で 1 件');
          assert.doesNotMatch(zeroProcess, /#07/, 'プロセス図: 確認画面に「07」を別のアプリとして出さない');
          await button('複数アプリのプロセス図をZIPで保存').click(); await idle();
          assert.deepEqual((await page.evaluate(() => window.__workflowFixture.calls.at(-1))).input.apps.map(app => app.appId), ['7'], 'プロセス図: 「7, 07」は App 7 を 1 件だけ取得する');
          await button('対象・条件を変更').click();
          await batchApp.fill('202');
          await chooseAction(defaultAction);
        }
        if (id === 'field') {
          // 同じフィールド定義を複数の反映先プレビューへ反映する
          await button('対象・条件を変更').click();
          await chooseAction('複数の反映先プレビューへ反映');
          assert.equal(await page.locator('.kus-lp__card').filter({ hasText: 'まとめて反映する反映先' }).first().isVisible(), true, 'フィールド追加: 複数反映を選ぶと反映先の表を出す');
          const multiApp = page.locator('.kus-lp__apptable input[aria-label="アプリID"]:visible').first();
          assert.equal(await button('内容を確認する').isDisabled(), true, 'フィールド追加: 反映先の表が空なら確認へ進めない');
          await multiApp.fill('401, 402');
          await multiApp.dispatchEvent('change');
          await button('内容を確認する').click();
          assert.match(await stage(1).innerText(), /2 件のアプリ · プレビュー[\s\S]*#401[\s\S]*#402/, 'フィールド追加: 反映先の件数と一覧を確認画面に示す');
          const multiBefore = await page.evaluate(() => window.__workflowFixture.calls.length);
          await button('複数の反映先プレビューへ反映').evaluate(b => { b.click(); b.click(); }); await idle();
          assert.equal(await page.evaluate(() => window.__workflowFixture.calls.length), multiBefore + 1, 'フィールド追加: 複数反映を二重実行しない');
          const multiCall = await page.evaluate(() => window.__workflowFixture.calls.at(-1));
          assert.equal(multiCall.name, 'runFieldApplyMultiStandalone');
          assert.deepEqual(multiCall.input.targets.map(t => t.appId), ['401', '402']);
          assert.match(await stage(2).innerText(), /2 件の反映先への反映が完了/);
          // アプリIDの先頭の 0: 反映先の表の「7, 07」は App 7 の 1 件。確認画面の反映先と件数も、書き込みに渡す反映先も「7」の 1 件
          await button('対象・条件を変更').click();
          for (const input of (await page.locator('.kus-lp__apptable input[aria-label="アプリID"]:visible').all()).slice(1)) await input.fill('');
          await multiApp.fill('7, 07');
          await multiApp.dispatchEvent('change');
          await button('内容を確認する').click();
          const zeroField = await stage(1).innerText();
          assert.match(zeroField, /1 件のアプリ · プレビュー\s*#7 · プレビュー/, 'フィールド追加: 「7, 07」は確認画面の反映先で 1 件');
          assert.doesNotMatch(zeroField, /#07/, 'フィールド追加: 確認画面に「07」を別の反映先として出さない');
          await button('複数の反映先プレビューへ反映').click(); await idle();
          assert.deepEqual((await page.evaluate(() => window.__workflowFixture.calls.at(-1))).input.targets.map(t => t.appId), ['7'], 'フィールド追加: 「7, 07」は App 7 へ 1 回だけ反映する');
          await button('対象・条件を変更').click();
          await chooseAction(defaultAction);
        }
        if (id === 'jsconfig') {
          await button('対象・条件を変更').click();
          await page.getByRole('radio', {name:'反映先プレビューへ反映',exact:true}).check();
          assert.equal(await button('内容を確認する').isDisabled(), true);
          await page.getByRole('textbox', { name: '反映先アプリID', exact: true }).fill('303');
          const jsonInput = page.getByRole('textbox', {name:'カスタマイズJSON',exact:true});
          const validJson = await jsonInput.inputValue();
          for (const invalidJson of ['null', '[]', '{']) {
            await jsonInput.fill(invalidJson);
            assert.equal(await button('内容を確認する').isDisabled(), true);
          }
          await jsonInput.fill(validJson);
          await button('内容を確認する').click();
          assert.match(await stage(1).innerText(), /すべて置き換え/);
          const before = await page.evaluate(() => window.__workflowFixture.calls.length);
          await page.getByRole('button', {name:'反映先プレビューへ反映',exact:true}).click(); await idle();
          assert.equal(await page.evaluate(() => window.__workflowFixture.calls.length), before+1);
          const singleCall = await page.evaluate(() => window.__workflowFixture.calls.at(-1));
          assert.deepEqual(singleCall.input.fileSource.knownFileKeys, [], 'JS/CSS: 取得した JSON のファイルの取得元（なし）を反映に渡す');
          // 同じ JSON を複数の反映先プレビューへ反映する。FILE 形式を含む JSON も反映できるが、取得元が分からないファイルは確認画面で警告する
          await button('対象・条件を変更').click();
          await chooseAction('複数の反映先プレビューへ反映');
          const multiApp = page.locator('.kus-lp__apptable input[aria-label="アプリID"]:visible').first();
          await multiApp.fill('401, 402');
          await multiApp.dispatchEvent('change');
          await jsonInput.fill(JSON.stringify({ desktop: { js: [{ type: 'FILE', file: { fileKey: 'k1', name: 'a.js' } }], css: [] }, mobile: { js: [], css: [] } }));
          assert.equal(await button('内容を確認する').isEnabled(), true, 'JS/CSS: 複数の反映先へ FILE 形式を含む JSON も反映できる');
          await button('内容を確認する').click();
          assert.match(await stage(1).innerText(), /ファイル（FILE）[\s\S]*1件[\s\S]*アップロード/, 'JS/CSS: FILE 形式の扱いを確認画面に示す');
          assert.match(await stage(1).innerText(), /取得元が分からないファイル[\s\S]*「a\.js」[\s\S]*取得元アプリで「取得」してから反映してください/, 'JS/CSS: 取得元が分からないファイルは確認画面で警告する');
          assert.doesNotMatch(await stage(1).innerText(), /FILE タイプを含む JSON は反映できません/);
          await page.screenshot({ path: path.join(OUT, 'jsconfig-multi-file-unknown-review.png') });
          await button('対象・条件を変更').click();
          // 取得したときの JSON にあるファイルは取得元が分かる。取得元と fileKey を実行に渡す
          await page.evaluate(() => { window.__workflowFixture.withFile = true; });
          await jsonInput.fill(validJson);
          await chooseAction('JS/CSS設定を取得');
          await button('内容を確認する').click();
          await button('JS/CSS設定を取得').click(); await idle();
          await button('対象・条件を変更').click();
          await chooseAction('複数の反映先プレビューへ反映');
          assert.match(await jsonInput.inputValue(), /"fileKey": "src-1"/, 'JS/CSS: 取得した JSON に FILE 形式が含まれる');
          await button('内容を確認する').click();
          const fileReview = await stage(1).innerText();
          assert.match(fileReview, /ファイル（FILE）[\s\S]*1件[\s\S]*取得元（[^）]*）から取得して反映先へアップロード/, 'JS/CSS: 取得元からアップロードする旨を示す');
          assert.doesNotMatch(fileReview, /取得元が分からないファイル/, 'JS/CSS: 取得した JSON のファイルは取得元が分かる');
          await page.screenshot({ path: path.join(OUT, 'jsconfig-multi-file-review.png') });
          await button('対象・条件を変更').click();
          await page.evaluate(() => { window.__workflowFixture.withFile = false; });
          await jsonInput.fill(validJson);
          await button('内容を確認する').click();
          assert.match(await stage(1).innerText(), /#401[\s\S]*#402/, 'JS/CSS: 反映先の一覧を確認画面に示す');
          const multiBefore = await page.evaluate(() => window.__workflowFixture.calls.length);
          await page.getByRole('button', {name:'複数の反映先プレビューへ反映',exact:true}).click(); await idle();
          const multiCall = await page.evaluate(() => window.__workflowFixture.calls.at(-1));
          assert.equal(await page.evaluate(() => window.__workflowFixture.calls.length), multiBefore + 1);
          assert.equal(multiCall.name, 'runApplyJsConfigMultiStandalone');
          assert.deepEqual(multiCall.input.targets.map(t => t.appId), ['401', '402']);
          assert.deepEqual(multiCall.input.fileSource.knownFileKeys, ['src-1'], 'JS/CSS: 取得元のファイル（fileKey）を複数反映に渡す');
          assert.match(await stage(2).innerText(), /2 件の反映先への反映が完了/);
          // アプリIDの先頭の 0: 反映先の表の「7, 07」は App 7 の 1 件。確認画面の反映先と件数も、書き込みに渡す反映先も「7」の 1 件
          await button('対象・条件を変更').click();
          for (const input of (await page.locator('.kus-lp__apptable input[aria-label="アプリID"]:visible').all()).slice(1)) await input.fill('');
          await multiApp.fill('7, 07');
          await multiApp.dispatchEvent('change');
          await button('内容を確認する').click();
          const zeroJs = await stage(1).innerText();
          assert.match(zeroJs, /1件のプレビュー\s*・#7 · プレビュー/, 'JS/CSS: 「7, 07」は確認画面の反映先で 1 件');
          assert.doesNotMatch(zeroJs, /#07/, 'JS/CSS: 確認画面に「07」を別の反映先として出さない');
          await page.getByRole('button', {name:'複数の反映先プレビューへ反映',exact:true}).click(); await idle();
          assert.deepEqual((await page.evaluate(() => window.__workflowFixture.calls.at(-1))).input.targets.map(t => t.appId), ['7'], 'JS/CSS: 「7, 07」は App 7 へ 1 回だけ反映する');
        }
        if (id === 'er') {
          // 設定JSON・ZIP から作る: 詳細設定で読み込むと、起点を読み込んだアプリにし、kintone に問い合わせずに作ることを確認画面と 1 画面目に示す
          const settingsFile = path.join(OUT, 'er-settings.json');
          const bundle = (appId, sections) => ({ appId, guestId: '', preview: false, fetchedAt: '2026-11-20T01:39:00.000Z', meta: { sectionRevisions: {} }, sections });
          fs.writeFileSync(settingsFile, JSON.stringify({ apps: [
            bundle('202', { appInfo: { name: '案件' }, fieldSettings: { properties: { c: { type: 'SINGLE_LINE_TEXT', code: 'c', label: '顧客', lookup: { relatedApp: { app: '303' }, relatedKeyField: 'k', fieldMappings: [] } } } }, actionSettings: { actions: {} } }),
            bundle('303', { appInfo: { name: '顧客' }, actionSettings: { actions: {} } })
          ] }), 'utf8');
          await button('対象・条件を変更').click();
          const offlineBadge = page.locator('[data-er-offline]');
          assert.equal(await offlineBadge.isVisible(), false, 'ER図: 設定JSONを読み込む前は取得元の表示を出さない');
          await openAdvanced();
          await page.locator('input[type=file][aria-label="設定JSON・ZIP を読み込む"]').setInputFiles(settingsFile);
          await page.waitForSelector('[data-import-status="loaded"]');
          assert.match(await page.locator('[data-import-status]').innerText(), /読込中: er-settings\.json（2アプリ）/);
          assert.match(await page.locator('.kus-lp__status-text').first().innerText(), /設定JSON「er-settings\.json」から2アプリの設定を読み込みました。起点を読み込んだ2アプリにしました.*注意: 1アプリの設定にフィールド設定が含まれていない/);
          await closeAdvanced();
          assert.equal(await page.getByRole('textbox', { name: '起点アプリID', exact: true }).inputValue(), '202, 303', 'ER図: 起点を読み込んだアプリにする');
          assert.match(await offlineBadge.innerText(), /設定JSON「er-settings\.json」の 2アプリから作ります（kintone に問い合わせません）/);
          assert.equal(await page.getByRole('checkbox', { name: 'プレビュー環境を参照', exact: true }).isDisabled(), true, 'ER図: 設定JSONから作るときはプレビューの切り替えを使わない');
          await page.screenshot({ path: path.join(OUT, 'er-offline-setup.png') });
          await button('内容を確認する').click();
          await page.screenshot({ path: path.join(OUT, 'er-offline-review.png') });
          assert.match(await stage(1).innerText(), /取得元[\s\S]*読み込んだ設定JSON「er-settings\.json」（2アプリ）。kintone には問い合わせません/);
          assert.match(await stage(1).innerText(), /参照環境[\s\S]*設定JSONのとおり（通常空間 \/ 本番）/);
          await button(defaultAction).click(); await idle();
          const offlineCall = await page.evaluate(() => { const call = window.__workflowFixture.calls.at(-1); return { name: call.name, appIds: call.input.offlineSource && call.input.offlineSource.appIds, fileName: call.input.offlineSource && call.input.offlineSource.fileName, ids: call.input.appIds }; });
          assert.deepEqual(offlineCall, { name: 'runGenerateERDiagramStandalone', appIds: [202, 303], fileName: 'er-settings.json', ids: ['202', '303'] }, 'ER図: 読み込んだ設定を渡して作る');
          await button('対象・条件を変更').click();
          await openAdvanced();
          await button('読込解除').click();
          assert.match(await page.locator('.kus-lp__status-text').first().innerText(), /設定JSONの読込を解除しました/);
          await closeAdvanced();
          assert.equal(await offlineBadge.isVisible(), false, 'ER図: 解除したら取得元の表示を消す');
          assert.equal(await page.getByRole('checkbox', { name: 'プレビュー環境を参照', exact: true }).isDisabled(), false);
          await page.getByRole('textbox', { name: '起点アプリID', exact: true }).fill('202');
        }
        if (id === 'settings-export') {
          // 全アプリ取得できたときは、取り直しの操作を出さない
          const retry = button('取得できなかったアプリだけを対象に残す');
          assert.equal(await retry.isVisible(), false, '設定一括取得: 全アプリ取得できたら取り直しの操作を出さない');
          // 一部のアプリを取得できなかったら、そのアプリだけを対象アプリ表に残して最初の段階へ戻れる（ゲストスペースと表の名前を残す）
          await button('対象・条件を変更').click();
          const tableApp = page.locator('.kus-lp__apptable input[aria-label="アプリID"]:visible');
          await tableApp.first().fill('202, 303, 404');
          await tableApp.first().dispatchEvent('change');
          assert.deepEqual(await tableApp.evaluateAll(inputs => inputs.map(input => input.value)), ['202', '303', '404']);
          await page.locator('.kus-lp__apptable input[aria-label="ゲストスペースID"]:visible').nth(1).fill('5');
          await page.evaluate(() => { window.__workflowFixture.retryApps = [{ appId: '303', guestId: '5', appName: '', reason: 'failed' }, { appId: '404', guestId: '', appName: '', reason: 'notRun' }]; });
          await button('内容を確認する').click();
          await button(defaultAction).click(); await idle();
          assert.equal(await stage(2).isVisible(), true);
          assert.equal(await retry.isVisible(), true, '設定一括取得: 取得できなかったアプリがあれば取り直しの操作を結果画面に出す');
          await retry.click();
          assert.equal(await stage(0).isVisible(), true, '設定一括取得: 取り直しの操作で最初の段階へ戻る');
          assert.deepEqual(await tableApp.evaluateAll(inputs => inputs.map(input => input.value)), ['303', '404'], '設定一括取得: 取得できなかったアプリだけを表に残す');
          assert.deepEqual(await page.locator('.kus-lp__apptable input[aria-label="ゲストスペースID"]:visible').evaluateAll(inputs => inputs.map(input => input.value)), ['5', ''], '設定一括取得: ゲストスペースIDを残す');
          assert.match(await page.locator('.kus-lp__status-text').first().innerText(), /取得に失敗した 1 アプリと中止で未実行の 1 アプリを対象アプリ表に残しました/);
          await page.evaluate(() => { window.__workflowFixture.retryApps = []; });
          await button('内容を確認する').click();
          await button(defaultAction).click(); await idle();
          assert.equal(await retry.isVisible(), false, '設定一括取得: 取り直して全アプリ取得できたら操作を消す');
          // アプリIDの先頭の 0: 「7, 07」は同じアプリ。確認画面も 1 件にし、取得に渡すアプリIDも「7」にそろえる。
          // 取り直しの表にも、実行前の表のアプリ名を引き継ぐ（「07」と入れた行でも）
          await button('対象・条件を変更').click();
          for (const input of await page.locator('.kus-lp__apptable input[aria-label="ゲストスペースID"]:visible').all()) await input.fill('');
          for (const input of (await tableApp.all()).slice(1)) await input.fill('');
          await tableApp.first().fill('7, 07');
          await tableApp.first().dispatchEvent('change');
          await page.evaluate(() => { window.__workflowFixture.retryApps = [{ appId: '7', guestId: '', appName: '', reason: 'failed' }]; });
          await button('内容を確認する').click();
          const zeroReview = await stage(1).innerText();
          assert.match(zeroReview, /対象アプリ\s*#7 · 本番/, '設定一括取得: 確認画面は先頭の 0 を外したアプリID');
          assert.doesNotMatch(zeroReview, /#07/, '設定一括取得: 「7, 07」を 2 件として示さない');
          await button(defaultAction).click(); await idle();
          assert.deepEqual((await page.evaluate(() => window.__workflowFixture.calls.at(-1))).apps, [['7', '']], '設定一括取得: 「7, 07」は App 7 を 1 件だけ渡す');
          await page.evaluate(() => { window.__workflowFixture.retryApps = []; });
          await button('対象・条件を変更').click();
          await tableApp.first().fill('202');
          await page.locator('.kus-lp__apptable input[aria-label="ゲストスペースID"]:visible').first().fill('');
          await tableApp.nth(1).fill('');
          assert.equal(await page.getByRole('button', { name: '全解除', exact: true }).isVisible(), false, '設定一括取得: 個別選択は表面に出さない');
          await openAdvanced(); await button('全解除').click(); await closeAdvanced();
          assert.equal(await button('内容を確認する').isDisabled(), true, '設定0件では実行しない');
          assert.match(await stage(0).innerText(), /選択 0 \/ \d+/, '設定一括取得: 選択数を表面に出す');
          await button('基本のみ').click();
          assert.equal(await button('内容を確認する').isEnabled(), true, '設定一括取得: プリセットで再選択できる');
          await openAdvanced(); await button('全選択').click(); await closeAdvanced();
          // JS/CSSファイルも ZIP に入れる操作は、JS/CSS設定を取得しないと進めない。フォルダ分けと読み込み順は詳細設定で選ぶ
          await button('基本のみ').click();
          await chooseAction('設定とJS/CSSファイルをZIPで保存');
          assert.equal(await button('内容を確認する').isDisabled(), true, '設定一括取得: JS/CSS設定を選ばずにファイルを保存しない');
          await button('カスタマイズのみ').click();
          const fileLayout = page.getByRole('combobox', { name: 'JS/CSSファイルのフォルダ分け', exact: true });
          const fileOrder = page.getByRole('combobox', { name: 'JS/CSSファイルの読み込み順', exact: true });
          assert.equal(await fileLayout.isVisible(), false, '設定一括取得: フォルダ分けは表面に出さない');
          await openAdvanced();
          assert.equal(await fileOrder.inputValue(), 'none', '設定一括取得: 読み込み順は既定で付けない');
          await fileLayout.selectOption('app'); await fileOrder.selectOption('prefix');
          await closeAdvanced();
          await button('内容を確認する').click();
          assert.match(await stage(1).innerText(), /JS\/CSSファイルのフォルダ分け\s*フォルダを分けない[\s\S]*JS\/CSSファイルの読み込み順\s*ファイル名の先頭に付ける/, '設定一括取得: フォルダ分けと読み込み順を確認画面に示す');
          const filesBefore = await page.evaluate(() => window.__workflowFixture.calls.length);
          await button('設定とJS/CSSファイルをZIPで保存').click(); await idle();
          const filesCall = await page.evaluate(() => window.__workflowFixture.calls.at(-1));
          assert.equal(await page.evaluate(() => window.__workflowFixture.calls.length), filesBefore + 1);
          assert.equal(filesCall.name, 'runSettingsExportStandalone');
          assert.equal(filesCall.input, 'zip');
          assert.deepEqual(filesCall.options, { includeCustomizeFiles: true, customizeFileLayout: 'app', customizeFileOrderPrefix: true, excludePluginConfig: false }, '設定一括取得: JS/CSSファイル・フォルダ分け・読み込み順・プラグイン設定値の扱い（既定は含める）を渡す');
          // プラグインの設定値を含めない選択は詳細設定にあり、確認画面に示して実行へ渡す
          await button('対象・条件を変更').click();
          await chooseAction('設定をJSONで保存');
          await openAdvanced();
          await page.getByRole('checkbox', { name: 'プラグインの設定値を含めない', exact: true }).check();
          await closeAdvanced();
          await button('内容を確認する').click();
          assert.match(await stage(1).innerText(), /プラグインの設定値\s*含めない（プラグインの一覧だけを保存）/, '設定一括取得: プラグインの設定値を含めないことを確認画面に示す');
          await button('設定をJSONで保存').click(); await idle();
          assert.equal((await page.evaluate(() => window.__workflowFixture.calls.at(-1))).options.excludePluginConfig, true, '設定一括取得: プラグインの設定値を含めない指定を渡す');
          await button('対象・条件を変更').click();
          await openAdvanced();
          await page.getByRole('checkbox', { name: 'プラグインの設定値を含めない', exact: true }).uncheck();
          await closeAdvanced();
          await button('内容を確認する').click();
          assert.match(await stage(1).innerText(), /プラグインの設定値\s*含める（API キーなどの機微な値を含む場合があります）/, '設定一括取得: 既定は含めることと、機微な値を含み得ることを示す');
          await button('対象・条件を変更').click();
          await chooseAction(defaultAction);
          await openAdvanced(); await button('全選択').click(); await closeAdvanced();
        }
        if (id === 'design') {
          await button('対象・条件を変更').click();
          await chooseAction('2アプリの設計差分を保存');
          assert.equal(await button('内容を確認する').isDisabled(), true);
          await chooseAction('全対象をExcel ZIPで保存');
          await page.getByRole('checkbox', {name:'プレビュー環境から取得',exact:true}).check();
          await button('内容を確認する').click();
          assert.match(await stage(1).innerText(), /#202 · プレビュー/, '設計書: Excel ZIP もプレビュー環境から取得する');
          await button('対象・条件を変更').click();
          await chooseAction(defaultAction);
          await chooseAction('AI向けMarkdownを保存');
          await button('内容を確認する').click();
          const aiCallsBefore = await page.evaluate(() => window.__workflowFixture.calls.length);
          await button('AI向けMarkdownを保存').click(); await idle();
          assert.equal(await page.evaluate(() => window.__workflowFixture.calls.length), aiCallsBefore + 1, '設計書: AI向けMarkdown保存を実行する');
          assert.equal(await page.evaluate(() => window.__workflowFixture.calls.at(-1).input), 'ai-md', '設計書: AI向けMarkdown形式を渡す');
          await button('対象・条件を変更').click();
          await chooseAction('AI向けMarkdownをコピー');
          await button('内容を確認する').click();
          const aiCopyCallsBefore = await page.evaluate(() => window.__workflowFixture.calls.length);
          await button('AI向けMarkdownをコピー').click(); await idle();
          assert.equal(await page.evaluate(() => window.__workflowFixture.calls.length), aiCopyCallsBefore + 1, '設計書: AI向けMarkdownコピーを実行する');
          // HTML 設計書（1 行目のアプリ）
          await button('対象・条件を変更').click();
          await chooseAction('HTML設計書を保存');
          await button('内容を確認する').click();
          assert.match(await stage(1).innerText(), /出力形式\s*HTML（ブラウザで読む設計書）/, '設計書: HTML の確認画面');
          await button('HTML設計書を保存').click(); await idle();
          const htmlCall = await page.evaluate(() => window.__workflowFixture.calls.at(-1));
          assert.equal(htmlCall.name, 'runDesignExportStandalone', '設計書: HTML設計書を保存を実行する');
          assert.equal(htmlCall.input, 'html', '設計書: HTML 形式を渡す');
          for (const [label, format] of [['全対象をMarkdown ZIPで保存', 'md'], ['全対象をAI向けMarkdown ZIPで保存', 'ai-md'], ['全対象をMarkdownとAI向けのZIPで保存', 'both'], ['全対象をHTML ZIPで保存', 'html']]) {
            await button('対象・条件を変更').click();
            await chooseAction(label);
            await button('内容を確認する').click();
            assert.match(await stage(1).innerText(), /#202 · プレビュー/, `設計書: ${label} の確認画面にプレビュー取得を示す`);
            if (format === 'both') assert.match(await stage(1).innerText(), /取得が2回/, '設計書: 両形式では取得回数を示す');
            await button(label).click(); await idle();
            const call = await page.evaluate(() => window.__workflowFixture.calls.at(-1));
            assert.equal(call.name, 'runBatchDesignExportMdZipStandalone', `設計書: ${label} を実行する`);
            assert.equal(call.input.format, format, `設計書: ${label} の形式を渡す`);
            assert.equal(call.input.preview, true, `設計書: ${label} にプレビュー取得を渡す`);
          }
          // アプリIDの先頭の 0: 「0202」も App 202。読み込んだ設定JSONを使い、kintone に「0202」を問い合わせない
          // （設定取得・ER図・設計書の一括出力と同じく、7 と 07 を同じアプリにする）
          await button('対象・条件を変更').click();
          const designJson = path.join(OUT, 'design-settings.json');
          fs.writeFileSync(designJson, JSON.stringify({ apps: [{ appId: '202', guestId: '', preview: false, fetchedAt: '2026-11-20T01:39:00.000Z', meta: { sectionRevisions: {} }, sections: { appSettings: { name: '案件' } } }] }), 'utf8');
          await openAdvanced();
          await page.locator('input.kus-lp__file').setInputFiles(designJson);
          await page.waitForSelector('[data-import-status="loaded"]');
          await closeAdvanced();
          const zeroApp = page.getByRole('textbox', { name: 'アプリID', exact: true }).first();
          await zeroApp.fill('0202');
          await chooseAction('HTML設計書を保存');
          await button('内容を確認する').click();
          assert.match(await stage(1).innerText(), /対象\s*#202 · 読込済みJSON[\s\S]*取得元\s*読み込んだ設定JSON/, '設計書: 「0202」も読み込んだ App 202 の設定JSONを使う（確認画面）');
          await button('HTML設計書を保存').click(); await idle();
          assert.deepEqual((await page.evaluate(() => window.__workflowFixture.calls.at(-1))).source, { appId: '202', guestId: '', imported: true }, '設計書: 「0202」も App 202 として、読み込んだ設定JSONで作る');
          await button('対象・条件を変更').click();
          await chooseAction('全対象をHTML ZIPで保存');
          await button('内容を確認する').click();
          assert.match(await stage(1).innerText(), /対象\s*#202 · 読込済みJSON/, '設計書: 一括出力の確認画面も「0202」を読み込んだ App 202 にする');
          await button('対象・条件を変更').click();
          await openAdvanced(); await button('読込解除').click(); await closeAdvanced();
          await zeroApp.fill('202');
          await chooseAction(defaultAction);
        }
        if (id === 'record') {
          await button('対象・条件を変更').click();
          await button('一覧読込').click(); await idle();
          const viewSelect = page.getByRole('combobox', { name: '取得した一覧', exact: true });
          const recordQuery = page.getByPlaceholder('空欄で全件（例: 更新日時 >= "2026-01-01T00:00:00Z"）', { exact: true });
          await recordQuery.fill('古い条件 = "残る"');
          await viewSelect.selectOption('12');
          await page.getByRole('button', { name: '▼ 一覧から', exact: true }).click();
          assert.equal(await recordQuery.inputValue(), 'status = "新規" order by 更新日時 desc', 'レコード管理: 一覧の並び順をクエリへ反映する');
          await viewSelect.selectOption('11');
          await page.getByRole('button', { name: '▼ 一覧から', exact: true }).click();
          assert.equal(await recordQuery.inputValue(), '', 'レコード管理: 全件一覧で古いクエリを消す');
          await viewSelect.selectOption('12');
          await page.getByRole('button', { name: '▼ 一覧から', exact: true }).click();
          await page.getByRole('textbox', { name: '対象アプリID', exact: true }).fill('303');
          assert.equal(await viewSelect.inputValue(), '', 'レコード管理: 取得元変更時に古い一覧選択を消す');
          await page.getByRole('textbox', { name: '対象アプリID', exact: true }).fill('202');
          // 補足説明は「?」、操作ごとのオプションは「オプション…」のポップアップにある
          await page.getByRole('button', { name: '「対象アプリ」の説明を表示', exact: true }).click();
          assert.match(await page.locator('.kus-lp__help-pop:visible').innerText(), /カンマ・改行・空白で区切ります/, 'レコード管理: 補足説明を「?」から読む');
          await page.getByRole('button', { name: '「対象アプリ」の説明を表示', exact: true }).click();
          const csvFilename = page.getByPlaceholder('空欄で自動命名（CSV / テーブルあり・複数アプリはZIP）', { exact: true });
          assert.equal(await csvFilename.isVisible(), false, 'レコード管理: CSV出力のオプションは表面に出さない');
          await page.locator('.kus-lp__tab-panel:not([hidden])').getByRole('button', { name: 'オプション…', exact: true }).click();
          await csvFilename.fill('月次');
          await page.locator('#kus-record-lite-options-csv-export').getByRole('button', { name: '閉じる', exact: true }).click();
          await button('内容を確認する').click();
          assert.match(await stage(1).innerText(), /ファイル名\s*月次/, 'レコード管理: オプションの入力を確認画面に反映する');
          await button('対象・条件を変更').click();
          await button('内容を確認する').click();
          for (const action of ['CSVからレコードを追加','ステータスを一括更新','添付ファイルを保存','レコードをコピー','バックアップを保存']) {
            await button('対象・条件を変更').click();
            await chooseAction(action);
            const fields = page.locator('.kus-lp__tab-panel:not([hidden])');
            if (action.includes('CSVから')) await fields.locator('input[type=file]').setInputFiles({name:'sample.csv',mimeType:'text/csv',buffer:Buffer.from('memo\nhello')});
            if (action.includes('ステータス')) await fields.getByPlaceholder('アクション名',{exact:true}).fill('完了にする');
            if (action.includes('添付')) await fields.getByPlaceholder('例: attached_file',{exact:true}).fill('files');
            if (action.includes('コピー')) await fields.getByPlaceholder('コピー元アプリID',{exact:true}).fill('101');
            await button('内容を確認する').click();
            const before = await page.evaluate(() => window.__workflowFixture.calls.length);
            await button(action).click(); await idle();
            assert.equal(await page.evaluate(() => window.__workflowFixture.calls.length), before+1, action);
            assert.equal(await stage(2).isVisible(), true);
          }
        }
        if (await stage(2).isVisible()) await button('対象・条件を変更').click();
        await button('内容を確認する').click();
        await page.evaluate(() => { const input=document.querySelector('.kus-wf-stage input:not([type=radio])'); if(input){input.value='999';input.dispatchEvent(new Event('input',{bubbles:true}));} });
        await page.waitForTimeout(0);
        assert.equal(await page.locator('.kus-wf-footer-buttons button').last().isDisabled(), true, '確認後の変更は再確認が必要');
        await button('対象・条件を変更').click();
        await button('内容を確認する').click();
        await page.evaluate(() => { window.__workflowFixture.fail = true; });
        await page.locator('.kus-wf-footer-buttons button').last().click(); await idle();
        assert.equal(await stage(2).isVisible(), true);
        assert.match(await stage(2).innerText(), /サンプル取得失敗/);
        assert.doesNotMatch(await stage(2).innerText(), /サンプル: .*反映が完了|対象1アプリの設定取得が完了/);
        if (id === 'process') assert.equal(await page.locator('textarea[aria-label="プロセス図のMermaidソース"]').inputValue(), '');
        assert.equal(await page.locator('.kus-lp__close').isEnabled(), true);
        assert.deepEqual(errors, []);
        results.push({id,title,passed:true});
        console.log('PASS ' + title);
      } catch(error) {
        await page.screenshot({path:path.join(OUT,id+'-failure.png')});
        console.error(id, await page.locator('.kus-lp').innerText());
        console.error('pageerrors',errors);
        throw error;
      } finally { await page.close(); }
    }
    // 12 ツールのアプリID・ゲストスペースID・スペースIDの欄が、全角数字・全角カンマを半角に直すこと（ツールごとに新しい画面で調べる）
    const idInputs = [];
    for (const [id, mount, title] of ID_INPUT_CASES) {
      const script = await makeBundle(id);
      const demo = '<!doctype html><html lang="ja"><meta charset="utf-8"><title>' + title + '</title><body><script>(' + fixtures.toString() + ')();\n' + script.replace(/<\/script/gi, '<\\/script') + `\nToolHarness.${mount}();</script></body></html>`;
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
      await page.route('**/*', route => route.abort());
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      try {
        await page.setContent(demo);
        const { checked, failed } = await checkIdInputsNormalize(page);
        assert.deepEqual(failed, [], title + ': 全角数字・全角カンマを半角に直さないID欄がある');
        assert.ok(checked.length >= ID_INPUT_MIN[id], `${title}: ID欄が ${ID_INPUT_MIN[id]} 個以上ある（${checked.length} 個: ${checked.join(' / ')}）`);
        assert.deepEqual(errors, [], title + ': ID欄の確認で例外を出さない');
        idInputs.push({ id, title, checked });
      } finally { await page.close(); }
    }
    console.log('PASS full-width ID inputs in ' + idInputs.length + ' tools (' + idInputs.reduce((sum, tool) => sum + tool.checked.length, 0) + ' inputs)');
    fs.writeFileSync(path.join(OUT,'results.json'),JSON.stringify({passed:true,viewports:[1440,390,320,720],tools:results,idInputs},null,2));
    console.log('PASS all 8 workflows; read-only review, duplicate guard, validation, JSON, record modes, failure recovery, responsive layout');
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
