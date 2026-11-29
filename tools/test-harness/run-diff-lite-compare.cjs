#!/usr/bin/env node
'use strict';

/**
 * 差分比較.js のコミット済み版（before）と作業ツリー版（after）を、同じ
 * モック kintone REST API 上で起動して比較する Playwright ハーネス。
 *
 * 前提:
 *   1. tools/統合ツール で npm run build を実行し、tools/差分比較.js を更新する
 *   2. リポジトリ直下で次を実行する
 *
 *     node tools/test-harness/run-diff-lite-compare.cjs
 *
 * 既定では before を `git show HEAD:tools/差分比較.js`、after を作業ツリーの
 * `tools/差分比較.js` から読み込む。スクリーンショット、ダウンロードされた
 * HTML レポート、after版のExcel一覧、DOM 検証結果 JSON、比較用 index.html を .iter-shots 配下へ保存する。
 * after版は見た目のCSSクラスではなく、ARIA名と data-kus-dl-* の操作契約を使い、
 * 完全性、レビュー、技術情報、出力、狭幅、ブラウザ倍率相当も確認する。
 *
 * 主なオプション:
 *   --before-ref <ref>   before の Git ref（既定: HEAD）
 *   --before-file <path> Git ではなく指定ファイルを before に使う
 *   --after-file <path>  after のファイル（既定: tools/差分比較.js）
 *   --out <dir>          出力先ディレクトリ
 *   --browser <name>     chrome / msedge / chromium（既定: chrome）
 *   --headed             ブラウザを表示する
 */

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const DEFAULT_AFTER = path.resolve(ROOT, 'tools', '差分比較.js');
const DEFAULT_OUT = path.resolve(ROOT, '.iter-shots', 'diff-lite-compare');
const GIT_BUNDLE_PATH = 'tools/差分比較.js';
const SOURCE_APP_ID = '101';
const TARGET_APP_ID = '202';
const RESPONSIVE_VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 768, height: 900 },
  { width: 1024, height: 900 },
  { width: 1440, height: 1000 }
];
const BROWSER_ZOOM_LEVELS = [80, 100, 125, 150, 200];
const BROWSER_ZOOM_BASE_VIEWPORT = { width: 1440, height: 900 };

function argValue(name, fallback = '') {
  const index = process.argv.indexOf(name);
  if (index < 0 || index + 1 >= process.argv.length) return fallback;
  return process.argv[index + 1];
}

function hasFlag(name) {
  return process.argv.includes(name);
}

// 比較セクション・設定JSON読込・高度な比較設定は「詳細設定…」のポップアップに入っている。
async function openDetailsDialog(page) {
  const dialog = page.locator('#kus-dl-details-dialog');
  if (!(await dialog.evaluate((element) => element.open))) {
    await page.getByRole('button', { name: '詳細設定…' }).click();
  }
  await dialog.waitFor({ state: 'visible' });
  return dialog;
}

async function closeDetailsDialog(page) {
  const dialog = page.locator('#kus-dl-details-dialog');
  if (!(await dialog.evaluate((element) => element.open))) return;
  await page.getByRole('button', { name: '詳細設定を閉じる' }).click();
  await dialog.waitFor({ state: 'hidden' });
}

function extractMarkdownAppIds(markdown) {
  return [...String(markdown || '').matchAll(/^\s*-\s*appId:\s*`\s*([^`\r\n]*?)\s*`/gm)]
    .map((match) => match[1]);
}

function printHelp() {
  console.log(`Usage: node tools/test-harness/run-diff-lite-compare.cjs [options]

Options:
  --before-ref <ref>   Git ref for before bundle (default: HEAD)
  --before-file <path> Read before bundle from a file instead of Git
  --after-file <path>  Worktree bundle (default: tools/差分比較.js)
  --out <dir>          Output directory
  --browser <name>     chrome, msedge, or chromium (default: chrome)
  --headed             Run with a visible browser
  --help               Show this help`);
}

function resolveFromRoot(value, fallback) {
  const raw = value || fallback;
  return path.isAbsolute(raw) ? raw : path.resolve(ROOT, raw);
}

function readBeforeBundle(beforeRef, beforeFile) {
  if (beforeFile) return fs.readFileSync(resolveFromRoot(beforeFile), 'utf8');
  const spec = `${beforeRef}:${GIT_BUNDLE_PATH}`;
  return execFileSync('git', ['show', spec], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    windowsHide: true
  });
}

function bundleHash(source) {
  return crypto.createHash('sha256').update(source).digest('hex').slice(0, 12);
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function containsObjectKey(value, forbiddenKeys) {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some((item) => containsObjectKey(item, forbiddenKeys));
  return Object.keys(value).some((key) => forbiddenKeys.has(key) || containsObjectKey(value[key], forbiddenKeys));
}

function buildMockFixture() {
  const field = (type, code, label, extra = {}) => ({ type, code, label, ...extra });
  const fixture = {
    apps: {
      [SOURCE_APP_ID]: {
        '/app/settings.json': {
          name: '顧客管理（開発）', description: '開発環境の設定', icon: { type: 'PRESET', key: 'APP72' }, revision: '31'
        },
        '/app/form/fields.json': {
          properties: {
            customer_name: field('SINGLE_LINE_TEXT', 'customer_name', '顧客名', { required: true, unique: true, defaultValue: '' }),
            amount: field('NUMBER', 'amount', '見積金額', { required: false, digit: true, unit: '円', unitPosition: 'AFTER' }),
            notes: field('MULTI_LINE_TEXT', 'notes', '備考', { required: false, defaultValue: '' })
          },
          revision: '31'
        },
        '/app/form/layout.json': {
          layout: [
            { type: 'ROW', fields: [{ type: 'SINGLE_LINE_TEXT', code: 'customer_name', size: { width: '300' } }] },
            { type: 'ROW', fields: [{ type: 'NUMBER', code: 'amount', size: { width: '180' } }] },
            { type: 'ROW', fields: [{ type: 'MULTI_LINE_TEXT', code: 'notes', size: { width: '500', innerHeight: '100' } }] }
          ],
          revision: '31'
        },
        '/app/views.json': {
          views: {
            '案件一覧': {
              type: 'LIST', name: '案件一覧', index: '0', fields: ['customer_name', 'amount'],
              filterCond: 'amount > 0', sort: 'amount desc'
            }
          },
          revision: '31'
        },
        '/app/status.json': {
          enable: true,
          states: {
            '未対応': { name: '未対応', index: '0', assignee: { type: 'ONE', entities: [] } },
            '対応中': { name: '対応中', index: '1', assignee: { type: 'ONE', entities: [] } },
            '完了': { name: '完了', index: '2', assignee: { type: 'ONE', entities: [] } }
          },
          actions: [
            { name: '着手', from: '未対応', to: '対応中', filterCond: '' },
            { name: '完了する', from: '対応中', to: '完了', filterCond: 'amount > 0' }
          ],
          revision: '31'
        },
        '/app.json': { appId: SOURCE_APP_ID, name: '顧客管理（開発）', description: '開発環境の設定' }
      },
      [TARGET_APP_ID]: {
        '/app/settings.json': {
          name: '顧客管理（本番）', description: '本番環境の設定', icon: { type: 'PRESET', key: 'APP72' }, revision: '44'
        },
        '/app/form/fields.json': {
          properties: {
            customer_name: field('SINGLE_LINE_TEXT', 'customer_name', '取引先名', { required: false, unique: true, defaultValue: '' }),
            priority: field('DROP_DOWN', 'priority', '優先度', {
              required: true,
              defaultValue: '通常',
              options: { '高': { label: '高', index: '0' }, '通常': { label: '通常', index: '1' } }
            }),
            notes: field('MULTI_LINE_TEXT', 'notes', '備考', { required: false, defaultValue: '引継ぎ事項を記入' })
          },
          revision: '44'
        },
        '/app/form/layout.json': {
          layout: [
            { type: 'ROW', fields: [{ type: 'SINGLE_LINE_TEXT', code: 'customer_name', size: { width: '360' } }] },
            { type: 'ROW', fields: [{ type: 'DROP_DOWN', code: 'priority', size: { width: '180' } }] },
            { type: 'ROW', fields: [{ type: 'MULTI_LINE_TEXT', code: 'notes', size: { width: '500', innerHeight: '140' } }] }
          ],
          revision: '44'
        },
        '/app/views.json': {
          views: {
            '案件一覧': {
              type: 'LIST', name: '案件一覧', index: '0', fields: ['priority', 'customer_name'],
              filterCond: 'priority in ("高")', sort: 'customer_name asc'
            },
            '優先案件': {
              type: 'LIST', name: '優先案件', index: '1', fields: ['customer_name', 'priority'],
              filterCond: 'priority in ("高")', sort: 'customer_name asc'
            }
          },
          revision: '44'
        },
        '/app/status.json': {
          enable: true,
          states: {
            '未対応': { name: '未対応', index: '0', assignee: { type: 'ONE', entities: [] } },
            '対応中': { name: '対応中', index: '1', assignee: { type: 'ONE', entities: [] } },
            '完了': { name: '完了', index: '2', assignee: { type: 'ONE', entities: [] } }
          },
          actions: [
            { name: '着手', from: '未対応', to: '対応中', filterCond: 'priority in ("高", "通常")' },
            { name: '完了する', from: '対応中', to: '完了', filterCond: '' }
          ],
          revision: '44'
        },
        '/app.json': { appId: TARGET_APP_ID, name: '顧客管理（本番）', description: '本番環境の設定' }
      }
    }
  };
  // 現行の全比較セクションを正常系の fixture に含める。未定義 API は引き続き失敗させる。
  const extraSections = {
    '/form.json': { properties: {} },
    '/app/reports.json': { reports: {} },
    '/app/plugins.json': { plugins: [] },
    '/app/customize.json': { desktop: { js: [], css: [] }, mobile: { js: [], css: [] }, scope: 'ALL' },
    '/app/actions.json': { actions: {} },
    '/app/acl.json': { rights: [] },
    '/field/acl.json': { rights: [] },
    '/record/acl.json': { rights: [] },
    '/app/notifications/general.json': { notifications: [] },
    '/app/notifications/perRecord.json': { notifications: [] },
    '/app/notifications/reminder.json': { reminders: [] },
    '/app/categories.json': { categories: [] }
  };
  for (const app of Object.values(fixture.apps)) Object.assign(app, clone(extraSections));
  return fixture;
}

async function installMockKintone(page, fixture) {
  await page.evaluate(({ mock, currentAppId }) => {
    const calls = [];
    const api = async (url, method, params = {}) => {
      const rawUrl = String(url || '');
      const resource = rawUrl.replace(/^.*\/k(?:\/guest\/[^/]+)?\/v1(?:\/preview)?/, '') || '/';
      const appId = String(params.app ?? params.id ?? currentAppId);
      calls.push({ url: rawUrl, resource, method: String(method || ''), appId, params: { ...params } });
      if (String(method || '').toUpperCase() !== 'GET') {
        const error = new Error(`mock API は GET のみ対応です: ${method} ${resource}`);
        error.code = 'MOCK_METHOD';
        throw error;
      }
      const response = mock.apps?.[appId]?.[resource];
      if (response === undefined) {
        const error = new Error(`mock response 未定義: App ${appId} ${resource}`);
        error.code = 'MOCK_NOT_FOUND';
        throw error;
      }
      return JSON.parse(JSON.stringify(response));
    };
    api.url = (resource, preview) => `/k/v1${preview ? '/preview' : ''}${resource}`;

    window.__KUS_MOCK_CALLS__ = calls;
    window.__KUS_MOCK_FIXTURE__ = mock;
    window.kintone = {
      api,
      app: { getId: () => Number(currentAppId) },
      mobile: { app: { getId: () => Number(currentAppId) } },
      getLoginUser: () => ({ code: 'mock-user', name: 'Mock User' })
    };
    window.alert = (message) => { window.__KUS_LAST_ALERT__ = String(message || ''); };
    window.confirm = () => true;
    window.prompt = () => '';
    try {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: async () => {} }
      });
    } catch (_) {
      // Clipboard is not needed for the main comparison flow.
    }
  }, { mock: fixture, currentAppId: SOURCE_APP_ID });
}

function collectPageErrors(page, label) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(`${label}: pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`${label}: console: ${message.text()}`);
  });
  return errors;
}

/** 読み上げに出ている（Chrome のアクセシビリティツリーで無視されていない）見出し・操作のうち、selector の外にあるもの。 */
async function exposedOutside(page, selector) {
  const cdp = await page.context().newCDPSession(page);
  try {
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const roles = new Set(['heading', 'button', 'link', 'textbox', 'searchbox', 'checkbox', 'radio', 'combobox', 'tab']);
    const outside = [];
    for (const node of nodes) {
      if (node.ignored || !node.backendDOMNodeId || !roles.has(node.role?.value)) continue;
      const { object } = await cdp.send('DOM.resolveNode', { backendNodeId: node.backendDOMNodeId });
      const { result } = await cdp.send('Runtime.callFunctionOn', { objectId: object.objectId, functionDeclaration: 'function (selector) { return !this.closest || !this.closest(selector); }', arguments: [{ value: selector }], returnByValue: true });
      if (result.value) outside.push(`${node.role.value}: ${String(node.name?.value || '').slice(0, 24)}`);
    }
    return outside;
  } finally {
    await cdp.detach();
  }
}

async function firstVisibleLocator(locator) {
  const count = await locator.count();
  for (let index = 0; index < count; index += 1) {
    const candidate = locator.nth(index);
    if (await candidate.isVisible().catch(() => false)) return candidate;
  }
  return null;
}

async function firstContractLocator(candidates, { visible = true } = {}) {
  for (const locator of candidates) {
    const count = await locator.count();
    for (let index = 0; index < count; index += 1) {
      const candidate = locator.nth(index);
      if (!visible || await candidate.isVisible().catch(() => false)) return candidate;
    }
  }
  return null;
}

async function fillComparisonForm(page) {
  const root = page.locator('#kus-diff-lite');
  const sourceInput = await firstContractLocator([
    root.getByLabel(/^比較元アプリID$/),
    root.locator('input[aria-label="比較元アプリID"]')
  ]);
  const targetInput = await firstContractLocator([
    root.getByLabel(/^比較先1アプリID$/),
    root.locator('input[aria-label="比較先1アプリID"]')
  ]);
  assert.ok(sourceInput, '比較元アプリID入力が見つかりません');
  assert.ok(targetInput, '比較先1アプリID入力が見つかりません');
  await sourceInput.fill(SOURCE_APP_ID);
  await targetInput.fill(TARGET_APP_ID);

  // 基準版の既定セクションに関わらず、アプリ設定を比較対象に含める。
  const appSettings = root.locator('input[type="checkbox"][value="appSettings"]').first();
  if (await appSettings.count()) {
    if (!(await appSettings.isChecked())) {
      await appSettings.evaluate((element) => {
        element.checked = true;
        element.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }
  }

  // 現行版は「詳細設定…」のポップアップ、基準版（HEAD）は折りたたみ details に入っている。
  const detailsButton = page.getByRole('button', { name: '詳細設定…' });
  if (await detailsButton.count()) {
    const dialog = await openDetailsDialog(page);
    const showResult = dialog.locator('label')
      .filter({ hasText: /(?:画面に(?:比較結果一覧|差分明細)|差分の明細を画面に)を?表示/ })
      .locator('input[type="checkbox"]')
      .first();
    assert.equal(await showResult.count(), 1, '詳細設定に差分の明細表示の設定がありません');
    if (!(await showResult.isChecked())) await showResult.check();
    await closeDetailsDialog(page);
  }
  const advanced = await firstContractLocator([
    root.locator('details').filter({ hasText: /詳細オプション|高度な比較設定/ })
  ], { visible: false });
  if (advanced) {
    await advanced.evaluate((element) => {
      let current = element;
      while (current) {
        if (current instanceof HTMLDetailsElement) current.open = true;
        current = current.parentElement;
      }
    });
    const showResult = advanced.locator('label')
      .filter({ hasText: /(?:画面に(?:比較結果一覧|差分明細)|差分の明細を画面に)を?表示/ })
      .locator('input[type="checkbox"]')
      .first();
    if ((await showResult.count()) && !(await showResult.isChecked())) {
      await showResult.evaluate((element) => {
        element.checked = true;
        element.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }
  }
}

async function inspectPanel(page) {
  return page.locator('#kus-diff-lite').evaluate((root) => {
    const normalize = (value) => String(value || '').replace(/\s+/g, ' ').trim();
    const status = [...root.querySelectorAll('[data-tone]')]
      .find((element) => ['neutral', 'info', 'busy', 'ok', 'warn', 'err'].includes(element.getAttribute('data-tone') || ''));
    const result = root.querySelector('[data-kus-dl-result],.kus-dl-result');
    const completenessElement = root.querySelector('[data-kus-dl-completeness]');
    const overview = root.querySelector('[aria-label="比較結果サマリー"]') || completenessElement;
    const controls = [...root.querySelectorAll('select,input,button,[role="button"]')];
    const subjectiveControls = controls.filter((element) => {
      const labelledBy = element.getAttribute('aria-labelledby');
      const labelledText = labelledBy
        ? labelledBy.split(/\s+/).map((id) => document.getElementById(id)?.textContent || '').join(' ')
        : '';
      const text = [
        element.getAttribute('aria-label'),
        element.getAttribute('name'),
        labelledText,
        element.closest('label')?.textContent
      ].map(normalize).join(' ');
      return /影響度|重要度/.test(text);
    });
    const technicalDetails = [...root.querySelectorAll('details[data-kus-dl-technical]')];
    return {
      title: normalize(root.querySelector('h1')?.textContent),
      statusTone: status?.dataset?.tone || '',
      statusText: normalize(status?.textContent),
      resultRows: root.querySelectorAll('[data-kus-dl-row-key]').length,
      resultSections: root.querySelectorAll('details[data-kus-dl-section-key]').length,
      hasOverview: !!overview,
      completeness: completenessElement?.getAttribute('data-kus-dl-completeness') || '',
      overviewText: normalize(overview?.textContent || result?.textContent),
      workflowSteps: [...root.querySelectorAll('[data-kus-dl-step]')]
        .map((element) => element.getAttribute('data-kus-dl-step') || ''),
      technicalDetails: technicalDetails.length,
      technicalDetailsCollapsed: technicalDetails.filter((element) => !element.open).length,
      rowToggles: root.querySelectorAll('[data-kus-dl-row-toggle]').length,
      rowTogglesOpen: root.querySelectorAll('[data-kus-dl-row-toggle][aria-expanded="true"]').length,
      rowBriefs: root.querySelectorAll('.kus-dl-row__brief').length,
      valueBlocks: root.querySelectorAll('.kus-dl-row__cols').length,
      rowMode: root.querySelector('select[aria-label="差分の表示方法"]')?.value || '',
      reviewActions: root.querySelectorAll('[data-kus-dl-nav="prev"],[data-kus-dl-nav="next"]').length,
      exportActions: root.querySelectorAll('[data-kus-dl-export="xlsx"],[data-kus-dl-export="html"],[data-kus-dl-export="md"]').length,
      markdownExportActions: root.querySelectorAll('[data-kus-dl-export="md"]').length,
      subjectiveControls: subjectiveControls.length,
      horizontalOverflow: root.scrollWidth > root.clientWidth + 2,
      resultHorizontalOverflow: !!result && result.scrollWidth > result.clientWidth + 2
    };
  });
}

async function inspectPanelLayout(page) {
  return page.locator('#kus-diff-lite').evaluate((root) => {
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const rectOf = (element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height };
    };
    const visible = (element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.display !== 'none'
        && style.visibility !== 'hidden' && Number(style.opacity || 1) > 0;
    };
    const overlaps = (left, right) => (
      Math.min(left.right, right.right) - Math.max(left.left, right.left) > 2
      && Math.min(left.bottom, right.bottom) - Math.max(left.top, right.top) > 2
    );
    const rootRect = rectOf(root);
    const result = root.querySelector('[data-kus-dl-result],.kus-dl-result');
    const sticky = root.querySelector('.kus-dl-sticky');
    const anchored = [...root.querySelectorAll('*')].filter((element) => {
      if (!visible(element)) return false;
      // 開いている詳細設定のポップアップは最前面のモーダルで、追従UIと重なる対象ではない
      if (element.closest('dialog')) return false;
      const position = getComputedStyle(element).position;
      return position === 'fixed' || position === 'sticky';
    });
    const fixedOverlaps = [];
    for (let leftIndex = 0; leftIndex < anchored.length; leftIndex += 1) {
      for (let rightIndex = leftIndex + 1; rightIndex < anchored.length; rightIndex += 1) {
        const left = anchored[leftIndex];
        const right = anchored[rightIndex];
        if (left.contains(right) || right.contains(left)) continue;
        if (overlaps(rectOf(left), rectOf(right))) {
          fixedOverlaps.push(`${left.getAttribute('aria-label') || left.tagName}/${right.getAttribute('aria-label') || right.tagName}`);
        }
      }
    }
    const focusables = [...root.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')]
      .filter(visible);
    // 追従バーの背後へスクロールした未選択要素は、フォーカス時にブラウザが再配置する。
    // 実際のキーボード利用で問題になる「現在フォーカス中の要素」が覆われていないかを検査する。
    const obscuredFocusables = focusables.filter((element) => element === document.activeElement).filter((element) => {
      const rect = element.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      if (rect.right <= 0 || rect.left >= viewport.width || rect.bottom <= 0 || rect.top >= viewport.height) return false;
      if (x < 0 || x >= viewport.width || y < 0 || y >= viewport.height) return false;
      const hit = document.elementFromPoint(x, y);
      return !!hit && hit !== element && !element.contains(hit) && !hit.contains(element);
    }).map((element) => element.getAttribute('aria-label') || String(element.textContent || '').trim().slice(0, 40) || element.tagName);
    const valuePair = [...root.querySelectorAll('[data-kus-dl-row-key]')].map((row) => {
      const before = row.querySelector('[aria-label="比較元の値"],[data-side="before"]');
      const after = row.querySelector('[aria-label="比較先の値"],[data-side="after"]');
      if (!before || !after || !visible(before) || !visible(after)) return null;
      return { before: rectOf(before), after: rectOf(after) };
    }).find(Boolean);
    const rowsOutsideRoot = [...root.querySelectorAll('[data-kus-dl-row-key]')]
      .filter(visible)
      .filter((row) => {
        const rect = row.getBoundingClientRect();
        return rect.left < rootRect.left - 2 || rect.right > rootRect.right + 2;
      }).length;
    return {
      viewport,
      devicePixelRatio: window.devicePixelRatio,
      rootRect,
      rootWithinViewport: rootRect.left >= -2 && rootRect.right <= viewport.width + 2 && rootRect.width > 0,
      documentHorizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
      rootHorizontalOverflow: root.scrollWidth > root.clientWidth + 2,
      resultHorizontalOverflow: !!result && result.scrollWidth > result.clientWidth + 2,
      rowsOutsideRoot,
      stickyHeight: sticky && visible(sticky) ? rectOf(sticky).height : 0,
      fixedOverlaps,
      obscuredFocusables,
      valuePair,
      focusedInsidePanel: !document.activeElement || document.activeElement === document.body || root.contains(document.activeElement)
    };
  });
}

function assertPanelLayout(state, label) {
  assert.equal(state.rootWithinViewport, true, `${label}: パネルが画面幅内に収まりません`);
  assert.equal(state.documentHorizontalOverflow, false, `${label}: ページ全体に横スクロールがあります`);
  assert.equal(state.rootHorizontalOverflow, false, `${label}: パネルに横スクロールがあります`);
  assert.equal(state.resultHorizontalOverflow, false, `${label}: 差分結果に横スクロールがあります`);
  assert.equal(state.rowsOutsideRoot, 0, `${label}: 差分行がパネル外へはみ出しています`);
  assert.deepEqual(state.fixedOverlaps, [], `${label}: 固定・追従UIが重なっています`);
  assert.deepEqual(state.obscuredFocusables, [], `${label}: 操作要素が別UIに覆われています`);
  assert.equal(state.focusedInsidePanel, true, `${label}: フォーカスが差分パネル外へ失われました`);
  if (state.viewport.width <= 390 && state.valuePair) {
    assert.ok(state.valuePair.after.top >= state.valuePair.before.bottom - 2,
      `${label}: 狭幅でも比較元・比較先の値が横並びのままです`);
  }
  if (state.viewport.width <= 390 && state.stickyHeight) {
    assert.ok(state.stickyHeight <= 140,
      `${label}: 追従レビュー領域が高すぎます（${Math.round(state.stickyHeight)}px）`);
  }
}

// 詳細設定のポップアップを開いた状態でも、画面内に収まり、横にはみ出さず、他のレイアウト検査を壊さないことを確かめる。
async function captureDetailsDialogLayout(page, label, screenshotFile) {
  const dialog = await openDetailsDialog(page);
  await page.waitForTimeout(100);
  const dialogState = await dialog.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const body = element.querySelector('.kus-lp__dialog-body');
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const overflowing = [...element.querySelectorAll('*')].filter((child) => {
      const childRect = child.getBoundingClientRect();
      if (childRect.width === 0 || childRect.height === 0) return false;
      if (child.closest('.kus-lp__chips') && child.classList.contains('kus-lp__chip')) return false;
      return childRect.right > rect.right + 2 || childRect.left < rect.left - 2;
    }).slice(0, 5).map((child) => `${child.tagName}.${String(child.className).slice(0, 40)}`);
    const closeButtons = [...element.querySelectorAll('button')].filter((button) => /^閉じる$/.test((button.textContent || '').trim()));
    return {
      viewport,
      rect: { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height },
      withinViewport: rect.left >= -2 && rect.right <= viewport.width + 2 && rect.top >= -2 && rect.bottom <= viewport.height + 2,
      dialogHorizontalOverflow: element.scrollWidth > element.clientWidth + 2,
      bodyHorizontalOverflow: !!body && body.scrollWidth > body.clientWidth + 2,
      overflowing,
      closeButtonsVisible: closeButtons.length === 2 && closeButtons.every((button) => {
        const buttonRect = button.getBoundingClientRect();
        return buttonRect.width > 0 && buttonRect.height > 0 && buttonRect.bottom <= viewport.height + 2 && buttonRect.right <= viewport.width + 2;
      }),
      focusInside: element.contains(document.activeElement),
      cards: [...element.querySelectorAll('.kus-lp__card-title')].map((title) => (title.textContent || '').trim())
    };
  });
  assert.equal(dialogState.withinViewport, true, `${label}: 詳細設定のポップアップが画面内に収まりません`);
  assert.equal(dialogState.dialogHorizontalOverflow, false, `${label}: 詳細設定のポップアップに横スクロールがあります`);
  assert.equal(dialogState.bodyHorizontalOverflow, false, `${label}: 詳細設定の本文に横スクロールがあります`);
  assert.deepEqual(dialogState.overflowing, [], `${label}: 詳細設定の要素がポップアップ外へはみ出しています`);
  assert.equal(dialogState.closeButtonsVisible, true, `${label}: 詳細設定の閉じるボタンが画面内に見えません`);
  assert.equal(dialogState.focusInside, true, `${label}: 詳細設定を開いてもフォーカスがポップアップ内へ移りません`);
  assert.deepEqual(dialogState.cards, ['比較セクション', '設定JSON読込（任意）', '高度な比較設定', '比較条件の保存・読込'],
    `${label}: 詳細設定の内容が想定と異なります`);
  const openLayout = await inspectPanelLayout(page);
  assertPanelLayout(openLayout, `${label}（詳細設定を開いた状態）`);
  if (screenshotFile) await page.screenshot({ path: screenshotFile, fullPage: false, animations: 'disabled' });
  await closeDetailsDialog(page);
  return dialogState;
}

async function captureResponsivePanelMatrix(page, outDir) {
  const levels = [];
  for (const viewport of RESPONSIVE_VIEWPORTS) {
    await page.setViewportSize(viewport);
    const result = page.locator('#kus-diff-lite [data-kus-dl-result],#kus-diff-lite .kus-dl-result').first();
    if (await result.count()) await result.scrollIntoViewIfNeeded();
    {
      const rowToggle = page.locator('#kus-diff-lite [data-kus-dl-row-toggle]').first();
      assert.equal(await rowToggle.count(), 1, `${viewport.width}px: 差分値の開閉ボタンがありません`);
      await rowToggle.scrollIntoViewIfNeeded();
      assert.equal(await rowToggle.isVisible(), true, `${viewport.width}px: 差分値の開閉ボタンが見えません`);
      assert.equal(await rowToggle.getAttribute('aria-expanded'), 'false', `${viewport.width}px: 差分値が初期展開されています`);
      const touchTarget = await rowToggle.boundingBox();
      assert.ok(touchTarget && touchTarget.height >= 43.5 && touchTarget.width >= 43.5, `${viewport.width}px: 差分値の開閉ボタンが 44px 未満です`);
      const controlledId = await rowToggle.getAttribute('aria-controls');
      assert.ok(controlledId, `${viewport.width}px: 差分値の展開先が関連付けられていません`);
      assert.equal(await page.locator(`#${controlledId}`).isVisible(), false, `${viewport.width}px: 折りたたみ中の差分値が見えています`);
      assert.equal(await page.locator(`#${controlledId} *`).count(), 0, `${viewport.width}px: 閉じた行が値を描画しています`);
      await rowToggle.click();
      // The rerendered control receives focus on the next animation frame.
      await page.waitForFunction(() => document.querySelector('#kus-diff-lite [data-kus-dl-row-toggle]') === document.activeElement, null, { timeout: 5000 });
      assert.equal(await rowToggle.getAttribute('aria-expanded'), 'true', `${viewport.width}px: 差分値を展開できません`);
      assert.equal(await page.locator(`#${controlledId}`).isVisible(), true, `${viewport.width}px: 展開した比較元・比較先の値が見えません`);
      assertPanelLayout(await inspectPanelLayout(page), `after: ${viewport.width}px（行を開いた状態）`);
      await rowToggle.click();
      await page.waitForFunction(() => document.querySelector('#kus-diff-lite [data-kus-dl-row-toggle]') === document.activeElement, null, { timeout: 5000 });
      assert.equal(await rowToggle.getAttribute('aria-expanded'), 'false', `${viewport.width}px: 差分値を閉じられません`);
    }
    if (viewport.width === 390) {
      const changedMetric = page.locator('#kus-diff-lite [data-kus-dl-type-filter="changed"]').first();
      assert.equal(await changedMetric.count(), 1, '390px: 変更件数から絞り込む操作がありません');
      await changedMetric.click();
      // focusAppliedFilter restores focus after the result DOM has been replaced.
      await page.waitForFunction(() => !!document.activeElement?.closest('#kus-diff-lite'), null, { timeout: 5000 });
      const mobileFilterFocus = await page.evaluate(() => {
        const active = document.activeElement;
        if (!(active instanceof HTMLElement)) return { inside: false, visible: false, label: '' };
        const rect = active.getBoundingClientRect();
        return {
          inside: !!active.closest('#kus-diff-lite'),
          visible: rect.width > 0 && rect.height > 0 && getComputedStyle(active).display !== 'none',
          label: active.getAttribute('aria-label') || active.textContent || ''
        };
      });
      assert.equal(mobileFilterFocus.inside, true, '390px: 件数から絞り込んだ後にフォーカスがパネル外へ失われました');
      assert.equal(mobileFilterFocus.visible, true, '390px: 件数から絞り込んだ後に非表示要素へフォーカスしました');
      assert.match(mobileFilterFocus.label, /種別|変更/, '390px: 絞り込み後のフォーカス先が条件を説明していません');
      await page.locator('#kus-diff-lite select[aria-label="結果の種別絞り込み"]').selectOption('');
    }
    await page.waitForTimeout(100);
    const state = await inspectPanelLayout(page);
    assertPanelLayout(state, `after: ${viewport.width}px`);
    const screenshot = path.join(outDir, `after-panel-width-${viewport.width}.png`);
    await page.screenshot({ path: screenshot, fullPage: false, animations: 'disabled' });
    const detailsDialog = await captureDetailsDialogLayout(page, `after: ${viewport.width}px`, path.join(outDir, `after-details-dialog-${viewport.width}.png`));
    levels.push({ ...state, screenshot: path.basename(screenshot), detailsDialog });
  }
  await page.setViewportSize({ width: 1365, height: 900 });
  return levels;
}

function buildZeroDifferenceFixture(fixture) {
  const zero = clone(fixture);
  zero.apps[TARGET_APP_ID] = clone(zero.apps[SOURCE_APP_ID]);
  if (zero.apps[TARGET_APP_ID]['/app.json']) zero.apps[TARGET_APP_ID]['/app.json'].appId = TARGET_APP_ID;
  return zero;
}

function buildPartialFixture(fixture) {
  const partial = clone(fixture);
  delete partial.apps[TARGET_APP_ID]['/app/views.json'];
  return partial;
}

async function runPanelScenario(context, label, bundleSource, fixture, screenshotFile) {
  const page = await context.newPage();
  const errors = collectPageErrors(page, `after-${label}`);
  await page.setContent('<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>Mock kintone</title></head><body><main id="mock-kintone-portal"></main></body></html>');
  await installMockKintone(page, fixture);
  await page.addScriptTag({ content: bundleSource });
  await page.waitForSelector('#kus-diff-lite[role="dialog"]', { timeout: 15000 });
  await fillComparisonForm(page);
  // 別アプリのIDは仕様上初期状態で比較する。同一設定のケースでは明示的に除外する。
  if (label === 'zero') {
    await page.getByRole('checkbox', { name: '環境固有ID（アプリ・一覧・グラフ・アクション）を比較から除外', exact: true }).check();
  }
  const downloadPromise = page.waitForEvent('download', { timeout: 30000 });
  await page.getByRole('button', { name: /差分比較を実行/ }).click();
  await downloadPromise;
  await page.waitForFunction(() => {
    const status = [...document.querySelectorAll('#kus-diff-lite [data-tone]')]
      .find((element) => ['ok', 'warn', 'err'].includes(element.getAttribute('data-tone') || ''));
    return !!status;
  }, null, { timeout: 30000 });
  await page.waitForSelector('#kus-diff-lite [data-kus-dl-completeness]', { timeout: 10000 });
  const panel = await inspectPanel(page);
  const layout = await inspectPanelLayout(page);
  await page.screenshot({ path: screenshotFile, fullPage: false, animations: 'disabled' });
  const detailsDialog = await captureDetailsDialogLayout(page, `after: ${label}`, null);
  let markdown = null;
  if (label === 'partial') {
    const outputDisclosure = page.locator('#kus-diff-lite [data-kus-dl-step="export"] details').first();
    if ((await outputDisclosure.count()) && !(await outputDisclosure.getAttribute('open'))) {
      await outputDisclosure.locator('summary').click();
    }
    const markdownButton = page.locator('#kus-diff-lite [data-kus-dl-export="md"]');
    assert.equal(await markdownButton.count(), 1, 'after: 不完全比較のMarkdown保存ボタンが見つかりません');
    const markdownDownloadPromise = page.waitForEvent('download', { timeout: 30000 });
    await markdownButton.click();
    const markdownDownload = await markdownDownloadPromise;
    const markdownFile = path.join(path.dirname(screenshotFile), 'after-diff-partial.md');
    await markdownDownload.saveAs(markdownFile);
    const markdownText = fs.readFileSync(markdownFile, 'utf8');
    assert.match(markdownDownload.suggestedFilename(), /\.md$/i, 'after: 不完全比較Markdownの拡張子が.mdではありません');
    assert.deepEqual(extractMarkdownAppIds(markdownText), [SOURCE_APP_ID, TARGET_APP_ID],
      'after: 不完全比較Markdownの比較元・比較先App IDが不正です');
    assert.match(markdownText, /comparisonComplete:\s*false/,
      'after: 不完全比較Markdownに完全性の判断保留が記録されていません');
    markdown = { suggestedFilename: markdownDownload.suggestedFilename(), bytes: Buffer.byteLength(markdownText), file: path.basename(markdownFile) };
  }
  await page.close();
  return { panel, layout, detailsDialog, errors, markdown };
}

async function captureObjectiveStateScenarios(browser, bundleSource, fixture, outDir) {
  const partialContext = await browser.newContext({ viewport: { width: 1024, height: 900 }, acceptDownloads: true });
  const partial = await runPanelScenario(
    partialContext,
    'partial',
    bundleSource,
    buildPartialFixture(fixture),
    path.join(outDir, 'after-panel-partial.png')
  );
  await partialContext.close();
  assert.equal(partial.panel.completeness, 'incomplete', 'after: 取得失敗時に比較の不完全性がDOMへ明示されません');
  assert.equal(partial.panel.statusTone, 'warn', `after: 不完全比較が警告状態ではありません: ${partial.panel.statusText}`);
  assert.match(`${partial.panel.overviewText} ${partial.panel.statusText}`, /不完全|差分なしとは判断できません|取得失敗|未検証/,
    'after: 不完全比較で判断保留の説明が見つかりません');
  assert.equal(partial.panel.technicalDetailsCollapsed, partial.panel.technicalDetails,
    'after: 不完全比較の技術情報が初期状態で展開されています');
  assert.ok(partial.markdown?.bytes > 0, 'after: 不完全比較Markdownの保存結果が空です');
  assertPanelLayout(partial.layout, 'after: 不完全比較');
  assert.deepEqual(partial.errors, [], 'after: 不完全比較でブラウザエラーが発生しました');

  const zeroContext = await browser.newContext({ viewport: { width: 1024, height: 900 }, acceptDownloads: true });
  const zero = await runPanelScenario(
    zeroContext,
    'zero',
    bundleSource,
    buildZeroDifferenceFixture(fixture),
    path.join(outDir, 'after-panel-zero.png')
  );
  await zeroContext.close();
  assert.equal(zero.panel.completeness, 'complete', 'after: 差分0件の完全比較がcompleteになりません');
  assert.equal(zero.panel.statusTone, 'ok', `after: 差分0件の完全比較が正常完了しません: ${zero.panel.statusText}`);
  assert.equal(zero.panel.resultRows, 0, 'after: 同一設定なのに差分行が表示されました');
  assert.match(`${zero.panel.overviewText} ${zero.panel.statusText}`, /差分なし|一致|0件/,
    'after: 完全取得の差分0件が明示されません');
  assertPanelLayout(zero.layout, 'after: 差分0件');
  assert.deepEqual(zero.errors, [], 'after: 差分0件でブラウザエラーが発生しました');
  return { partial, zero };
}

// 差分の表示方法（一覧／詳細）と、行ごとの値の開閉を確かめる。終了時は「詳細」にする（後続の検査は値が開いている前提）。
async function assertRowListMode(page, outDir) {
  const root = '#kus-diff-lite';
  const focusIsRowToggle = () => page.waitForFunction(() => document.activeElement?.hasAttribute('data-kus-dl-row-toggle'), null, { timeout: 5000 });
  await page.locator(`${root} [data-kus-dl-result]`).first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(outDir, 'after-panel-list.png'), fullPage: false, animations: 'disabled' });

  const modeGroup = page.locator(`${root} [role="group"][aria-label="差分の表示方法"]`);
  assert.equal(await modeGroup.count(), 1, 'after: 確認バーに表示方法の切り替えグループがありません');
  assert.equal(await page.locator(`${root} [data-kus-dl-row-mode="list"]`).getAttribute('aria-pressed'), 'true', 'after: 一覧ボタンが押下状態ではありません');
  assert.equal(await page.locator(`${root} [data-kus-dl-row-mode="detail"]`).getAttribute('aria-pressed'), 'false', 'after: 詳細ボタンが押下状態です');
  assert.ok(await page.locator(`${root} .kus-dl-chip--before`).count() > 0, 'after: 閉じた行に比較元の要点（赤系のチップ）がありません');
  assert.ok(await page.locator(`${root} .kus-dl-chip--after`).count() > 0, 'after: 閉じた行に比較先の要点（緑系のチップ）がありません');
  const chipColors = await page.evaluate(() => {
    const color = (selector) => getComputedStyle(document.querySelector(selector)).backgroundColor;
    return { before: color('#kus-diff-lite .kus-dl-chip--before'), after: color('#kus-diff-lite .kus-dl-chip--after') };
  });
  assert.notEqual(chipColors.before, chipColors.after, 'after: 比較元・比較先のチップが同じ色です');

  const firstToggle = page.locator(`${root} [data-kus-dl-row-toggle]`).first();
  const firstRow = firstToggle.locator('xpath=ancestor::*[@data-kus-dl-row-key][1]');
  assert.equal(await firstRow.locator('.kus-dl-row__cols').count(), 0, 'after: 閉じた行が値を描画しています');
  await firstToggle.click();
  await focusIsRowToggle();
  assert.equal(await firstToggle.getAttribute('aria-expanded'), 'true', 'after: 値を開けません');
  assert.match(await firstToggle.textContent(), /値を閉じる/, 'after: 開いた行のボタン名が「値を閉じる」ではありません');
  assert.equal(await firstRow.locator('.kus-dl-row__cols').isVisible(), true, 'after: 開いた行の値が見えません');
  assert.equal(await firstRow.locator('.kus-dl-row__brief').count(), 0, 'after: 開いた行に要点が残っています');
  assert.ok(await firstRow.locator('details[data-kus-dl-technical]').count() > 0, 'after: 開いた行に技術情報がありません');
  assert.equal(await firstRow.locator('details[data-kus-dl-technical][open]').count(), 0, 'after: 技術情報が初期状態で展開されています');
  assert.ok(await firstRow.locator('[data-kus-dl-ignore-path],.kus-dl-flag').count() > 0, 'after: 開いた行に「次回から除外」の操作がありません');
  await page.screenshot({ path: path.join(outDir, 'after-panel-list-row-open.png'), fullPage: false, animations: 'disabled' });
  // 開いた行の中の操作要素（技術情報）を押しても、行は閉じない
  await firstRow.locator('details[data-kus-dl-technical] summary').first().click();
  assert.equal(await firstToggle.getAttribute('aria-expanded'), 'true', 'after: 技術情報を開く操作で行が閉じました');
  await firstRow.locator('details[data-kus-dl-technical] summary').first().click();
  await firstToggle.click();
  await focusIsRowToggle();
  assert.equal(await firstToggle.getAttribute('aria-expanded'), 'false', 'after: 値を閉じられません');
  assert.equal(await firstRow.locator('.kus-dl-row__cols').count(), 0, 'after: 閉じた行が値を残しています');

  // 見出しの文字を押しても開閉する。操作要素（ボタン・リンク・details）の上では開閉しない。
  await firstRow.locator('.kus-dl-row__title').click();
  assert.equal(await firstToggle.getAttribute('aria-expanded'), 'true', 'after: 見出しの押下で値が開きません');
  await firstRow.locator('.kus-dl-row__title').click();
  assert.equal(await firstToggle.getAttribute('aria-expanded'), 'false', 'after: 見出しの再押下で値が閉じません');
  if (await firstRow.locator('.kus-dl-row__brief').count()) {
    await firstRow.locator('.kus-dl-row__brief').click({ position: { x: 3, y: 3 } });
    assert.equal(await firstToggle.getAttribute('aria-expanded'), 'true', 'after: 要点の押下で値が開きません');
    await firstToggle.click();
  }

  // 表示方法の切り替え。切り替えると行ごとの開閉はやり直し、押したボタンへフォーカスを戻す。
  await firstToggle.click();
  const listButton = page.locator(`${root} [data-kus-dl-row-mode="list"]`);
  const detailButton = page.locator(`${root} [data-kus-dl-row-mode="detail"]`);
  const modeSelect = page.locator(`${root} select[aria-label="差分の表示方法"]`);
  await listButton.click();
  assert.equal((await inspectPanel(page)).rowTogglesOpen, 0, 'after: 「一覧」へ切り替えても個別に開いた行が残っています');
  await detailButton.click();
  await page.waitForFunction(() => document.activeElement?.getAttribute('data-kus-dl-row-mode') === 'detail', null, { timeout: 5000 });
  let panel = await inspectPanel(page);
  assert.equal(panel.rowTogglesOpen, panel.rowToggles, 'after: 「詳細」へ切り替えても値が開きません');
  assert.equal(panel.rowBriefs, 0, 'after: 詳細で要点が残っています');
  assert.equal(panel.rowMode, 'detail', 'after: ボタンの切り替えが表示方法の選択に同期されません');
  assert.equal(await detailButton.getAttribute('aria-pressed'), 'true', 'after: 詳細ボタンが押下状態になりません');
  assert.equal(await listButton.getAttribute('aria-pressed'), 'false', 'after: 一覧ボタンの押下状態が残っています');
  assert.ok(panel.technicalDetails > 0, 'after: 技術情報の折りたたみ詳細が見つかりません');
  assert.equal(panel.technicalDetailsCollapsed, panel.technicalDetails, 'after: 技術情報が初期状態で展開されています');
  assertPanelLayout(await inspectPanelLayout(page), 'after: 詳細');
  await page.screenshot({ path: path.join(outDir, 'after-panel-detail.png'), fullPage: false, animations: 'disabled' });
  await modeSelect.selectOption('list');
  assert.equal(await listButton.getAttribute('aria-pressed'), 'true', 'after: 選択の変更が一覧ボタンへ同期されません');
  assert.equal((await inspectPanel(page)).rowTogglesOpen, 0, 'after: 選択を「一覧」にしても値が開いたままです');
  await modeSelect.selectOption('detail');
  assert.equal(await detailButton.getAttribute('aria-pressed'), 'true', 'after: 選択の変更が詳細ボタンへ同期されません');
}

// 複数行の値（JS/CSS の本文）を行単位で比べる表示を、専用の fixture で確かめる。
// 本文は fileKey ごとに window.fetch で返す（kintone.api は本文を扱えないため）。
function buildMultilineFixture(fixture) {
  const multiline = clone(fixture);
  const lines = (count, replaced = {}) => Array.from({ length: count }, (_, index) => replaced[index + 1] ?? `line ${index + 1}: value=${index + 1}`);
  const longSource = lines(40);
  const longTarget = lines(40, { 12: 'line 12: value=CHANGED', 30: 'line 30: value=<b>30</b>' });
  longTarget.splice(20, 0, 'line 20.5: inserted');
  const file = (fileKey, name) => ({ type: 'FILE', file: { fileKey, name, contentType: 'text/javascript', size: '800' } });
  multiline.apps[SOURCE_APP_ID]['/app/customize.json'].desktop.js = [file('src-main-js', 'main.js'), file('src-legacy-js', 'legacy.js')];
  multiline.apps[TARGET_APP_ID]['/app/customize.json'].desktop.js = [file('dst-main-js', 'main.js'), file('dst-legacy-js', 'legacy.js')];
  multiline.fileBodies = {
    'src-main-js': longSource.join('\n'),
    'dst-main-js': longTarget.join('\n'),
    'src-legacy-js': ['a', 'b', 'c'].join('\r\n'),
    'dst-legacy-js': ['a', 'b', 'c'].join('\n')
  };
  return multiline;
}

async function installMockFileBodies(page, bodies) {
  await page.evaluate((files) => {
    window.fetch = async (url) => {
      const match = /^\/k(?:\/guest\/\d+)?\/v1\/file\.json\?fileKey=([^&]+)$/.exec(String(url));
      const key = match ? decodeURIComponent(match[1]) : '';
      if (!match || files[key] === undefined) return new Response('', { status: 404 });
      return new Response(new Blob([files[key]], { type: 'text/plain' }));
    };
  }, bodies);
}

async function captureLineDiffScenario(browser, bundleSource, fixture, outDir) {
  const context = await browser.newContext({ viewport: { width: 1365, height: 900 }, deviceScaleFactor: 1, acceptDownloads: true });
  const page = await context.newPage();
  const errors = collectPageErrors(page, 'after-line-diff');
  await page.setContent('<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>Mock kintone</title></head><body><main id="mock-kintone-portal"></main></body></html>');
  const multilineFixture = buildMultilineFixture(fixture);
  await installMockKintone(page, multilineFixture);
  await installMockFileBodies(page, multilineFixture.fileBodies);
  await page.addScriptTag({ content: bundleSource });
  await page.waitForSelector('#kus-diff-lite[role="dialog"]', { timeout: 15000 });
  await fillComparisonForm(page);
  const downloadPromise = page.waitForEvent('download', { timeout: 30000 });
  await page.getByRole('button', { name: /差分比較を実行/ }).click();
  await downloadPromise;
  await page.waitForSelector('#kus-diff-lite [data-kus-dl-completeness]', { timeout: 15000 });

  const root = '#kus-diff-lite';
  const rowByBrief = (selector) => page.locator(`${root} [data-kus-dl-row-key]`).filter({ has: page.locator(`.kus-dl-row__brief ${selector}`) });
  const bodyRowByBrief = rowByBrief('[aria-label="削除 2行"]');
  assert.equal(await bodyRowByBrief.count(), 1, 'after: 複数行の値の変更が「−2行」の要点つきで一覧に出ません');
  // 開くと要点が消えるため、行の識別子で選び直す
  const bodyRowKey = await bodyRowByBrief.getAttribute('data-kus-dl-row-key');
  const bodyRow = page.locator(`${root} [data-kus-dl-row-key="${bodyRowKey}"]`);
  const brief = bodyRow.locator('.kus-dl-row__brief');
  const briefText = (await brief.innerText()).replace(/\s+/g, ' ');
  assert.match(briefText, /−2行/, 'after: 要点に削除行数がありません');
  assert.match(briefText, /\+3行/, 'after: 要点に追加行数がありません');
  assert.match(briefText, /line 12: value=12/, 'after: 要点に最初の違う行（比較元）がありません');
  assert.match(briefText, /line 12: value=CHANGED/, 'after: 要点に最初の違う行（比較先）がありません');
  assert.match(briefText, /ほか 2 行/, 'after: 要点に残りの違う行数がありません');
  assert.equal(await brief.locator('.kus-dl-chip--before').count(), 1, 'after: 要点の比較元チップがありません');
  assert.equal(await brief.locator('[aria-label="削除 2行"]').getAttribute('role'), 'img', 'after: 行数の読み上げ名が支援技術に伝わりません');
  assert.equal(await bodyRow.locator('[data-kus-dl-linediff]').count(), 0, 'after: 閉じた行が行単位の差分を描画しています');
  const newlineRow = rowByBrief('.kus-dl-brief__note').filter({ hasText: '改行コードだけが異なります' });
  assert.equal(await newlineRow.count(), 1, 'after: 改行コードだけの違いが要点に出ません');
  const newlineRowKey = await newlineRow.getAttribute('data-kus-dl-row-key');
  await bodyRowByBrief.scrollIntoViewIfNeeded();
  await page.locator(root).screenshot({ path: path.join(outDir, 'after-panel-linediff-list.png'), animations: 'disabled' });

  // 開くと、左右にそろえた行単位の差分が出る
  const toggle = bodyRow.locator('[data-kus-dl-row-toggle]');
  await toggle.click();
  await page.waitForFunction(() => document.activeElement?.hasAttribute('data-kus-dl-row-toggle'), null, { timeout: 5000 });
  const block = bodyRow.locator('[data-kus-dl-linediff]');
  assert.equal(await block.count(), 1, 'after: 開いた行に行単位の差分がありません');
  assert.equal(await block.getAttribute('role'), 'group');
  assert.equal(await block.getAttribute('aria-label'), '行単位の差分');
  assert.equal(await block.locator('.kus-dl-ld-row--replace').count(), 2, 'after: 置き換えの行が 2 行になりません');
  assert.equal(await block.locator('.kus-dl-ld-row--add').count(), 1, 'after: 追加だけの行が 1 行になりません');
  assert.ok(await block.locator('.kus-dl-ld-skip').count() >= 2, 'after: 変更のない行の省略が示されません');
  assert.match(await block.locator('.kus-dl-ld-skip').first().innerText(), /変更のない \d+ 行を省略/);
  const cells = await block.evaluate((element) => {
    const rect = (node) => { const box = node.getBoundingClientRect(); return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height }; };
    const replace = element.querySelector('.kus-dl-ld-row--replace');
    const add = element.querySelector('.kus-dl-ld-row--add');
    return {
      before: rect(replace.querySelector('[data-side="before"]')),
      after: rect(replace.querySelector('[data-side="after"]')),
      addPad: getComputedStyle(add.querySelector('[data-side="before"]')).display,
      addBeforeRect: rect(add.querySelector('[data-side="before"]')),
      addAfterRect: rect(add.querySelector('[data-side="after"]')),
      marks: [...replace.querySelectorAll('.kus-dl-ld-mark')].map((mark) => mark.textContent),
      numbers: [...replace.querySelectorAll('.kus-dl-ld-no')].map((no) => no.textContent),
      sameBackground: getComputedStyle(element.querySelector('.kus-dl-ld-row--same .kus-dl-ld-cell')).backgroundColor,
      delBackground: getComputedStyle(replace.querySelector('[data-side="before"]')).backgroundColor,
      addBackground: getComputedStyle(replace.querySelector('[data-side="after"]')).backgroundColor,
      overflow: element.scrollWidth > element.clientWidth + 1
    };
  });
  assert.ok(cells.before.right <= cells.after.left + 2 && Math.abs(cells.before.top - cells.after.top) < 2, 'after: 「左右に比較」で比較元・比較先が横に並びません');
  assert.equal(cells.addPad, 'grid', 'after: 左右に比較で空のセルが消えて行がそろいません');
  assert.ok(Math.abs(cells.addBeforeRect.top - cells.addAfterRect.top) < 2, 'after: 追加行の左右がそろっていません');
  assert.ok(cells.marks.includes('−') && cells.marks.includes('+'), 'after: 色だけでなく「−」「+」の印がありません');
  assert.deepEqual(cells.numbers, ['12', '12'], 'after: 行番号が示されません');
  assert.notEqual(cells.delBackground, cells.sameBackground, 'after: 削除行が変更のない行と区別できません');
  assert.notEqual(cells.addBackground, cells.delBackground, 'after: 削除行と追加行が区別できません');
  assert.equal(cells.overflow, false, 'after: 行単位の差分が横にはみ出します');
  const footerText = (await block.locator('.kus-dl-value__footer').innerText()).replace(/\s+/g, ' ');
  assert.match(footerText, /−2行 \/ \+3行/, 'after: 行数の要約がありません');
  assert.match(footerText, /比較元 40行 → 比較先 41行/, 'after: 比較元・比較先の行数がありません');
  assert.equal(await block.locator('.kus-dl-ld-text', { hasText: '<b>30</b>' }).count(), 1, 'after: 値の文字がそのまま表示されません');
  assert.equal(await block.locator('b').count(), 0, 'after: 値の HTML が解釈されています');
  assertPanelLayout(await inspectPanelLayout(page), 'after: 行単位の差分（デスクトップ）');
  await block.locator('.kus-dl-ld-row--replace').first().scrollIntoViewIfNeeded();
  await page.locator(root).screenshot({ path: path.join(outDir, 'after-panel-linediff-split.png'), animations: 'disabled' });

  // すべての行を表示 / 前後だけに戻す
  const linesToggle = block.locator('[data-kus-dl-lines-toggle]');
  assert.equal(await linesToggle.getAttribute('aria-expanded'), 'false');
  const foldedRows = await block.locator('.kus-dl-ld-row').count();
  await linesToggle.click();
  await page.waitForFunction(() => document.activeElement?.hasAttribute('data-kus-dl-lines-toggle'), null, { timeout: 5000 });
  assert.equal(await linesToggle.getAttribute('aria-expanded'), 'true', 'after: すべての行の表示に切り替わりません');
  assert.equal(await block.locator('.kus-dl-ld-skip').count(), 0, 'after: すべての行を表示しても省略が残っています');
  assert.equal(await block.locator('.kus-dl-ld-row').count(), 41, 'after: すべての行（41 行）が表示されません');
  assert.match(await linesToggle.textContent(), /変更のある行の前後だけ表示/);
  assert.ok(foldedRows < 41, 'after: 初期表示が前後だけに絞られていません');
  await linesToggle.click();
  await page.waitForFunction(() => document.activeElement?.hasAttribute('data-kus-dl-lines-toggle'), null, { timeout: 5000 });
  assert.equal(await block.locator('.kus-dl-ld-row').count(), foldedRows, 'after: 前後だけの表示に戻りません');

  // 改行コードだけの違い
  const newlineDetail = page.locator(`${root} [data-kus-dl-row-key="${newlineRowKey}"]`);
  await newlineDetail.locator('[data-kus-dl-row-toggle]').click();
  assert.match(await newlineDetail.innerText(), /行の内容は同じです。改行コード（CRLF \/ LF）だけが異なります。/, 'after: 改行コードだけの注記が出ません');
  assert.equal(await newlineDetail.locator('.kus-dl-ld-row').count(), 0, 'after: 改行コードだけなのに行を並べています');

  // 上下に比較: 1 列に積み、空のセルと変更のない行の比較先側の重複を隠す
  await page.locator(`${root} select[aria-label="差分一覧の比較レイアウト"]`).selectOption('stacked');
  const stacked = await block.evaluate((element) => {
    const replace = element.querySelector('.kus-dl-ld-row--replace');
    const before = replace.querySelector('[data-side="before"]').getBoundingClientRect();
    const after = replace.querySelector('[data-side="after"]').getBoundingClientRect();
    const add = element.querySelector('.kus-dl-ld-row--add');
    return {
      stackedAfterBelow: after.top >= before.bottom - 1 && Math.abs(after.left - before.left) < 2,
      padDisplay: getComputedStyle(add.querySelector('.kus-dl-ld-cell--pad')).display,
      sameAfterDisplay: getComputedStyle(element.querySelector('.kus-dl-ld-row--same [data-side="after"]')).display,
      sameBeforeDisplay: getComputedStyle(element.querySelector('.kus-dl-ld-row--same [data-side="before"]')).display
    };
  });
  assert.equal(stacked.stackedAfterBelow, true, 'after: 「上下に比較」で比較先が比較元の下に積まれません');
  assert.equal(stacked.padDisplay, 'none', 'after: 上下に比較で空のセルが残っています');
  assert.equal(stacked.sameAfterDisplay, 'none', 'after: 上下に比較で変更のない行の比較先側が重複しています');
  assert.notEqual(stacked.sameBeforeDisplay, 'none', 'after: 変更のない行が消えています');
  assertPanelLayout(await inspectPanelLayout(page), 'after: 行単位の差分（上下に比較）');
  await page.locator(root).screenshot({ path: path.join(outDir, 'after-panel-linediff-stacked.png'), animations: 'disabled' });
  await page.locator(`${root} select[aria-label="差分一覧の比較レイアウト"]`).selectOption('split');

  // 狭い画面では左右に比較でも 1 列。320〜768px ではみ出さない。
  for (const width of [768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(100);
    const narrow = await block.evaluate((element) => {
      const replace = element.querySelector('.kus-dl-ld-row--replace');
      const before = replace.querySelector('[data-side="before"]').getBoundingClientRect();
      const after = replace.querySelector('[data-side="after"]').getBoundingClientRect();
      return { stacked: after.top >= before.bottom - 1, overflow: element.scrollWidth > element.clientWidth + 1 };
    });
    assert.equal(narrow.stacked, true, `after: ${width}px で行単位の差分が 1 列に積まれません`);
    assert.equal(narrow.overflow, false, `after: ${width}px で行単位の差分が横にはみ出します`);
    assertPanelLayout(await inspectPanelLayout(page), `after: 行単位の差分（${width}px）`);
    await block.locator('.kus-dl-ld-row--replace').first().scrollIntoViewIfNeeded();
    await page.locator(root).screenshot({ path: path.join(outDir, `after-panel-linediff-${width}.png`), animations: 'disabled' });
  }
  await page.setViewportSize({ width: 1365, height: 900 });

  // 「行単位の差分」をオフにすると、従来の左右 2 つの値に戻る
  const lineDiffToggle = page.locator(`${root} label`).filter({ hasText: /^行単位の差分/ }).locator('input[type="checkbox"]');
  await lineDiffToggle.uncheck();
  assert.equal(await bodyRow.locator('[data-kus-dl-linediff]').count(), 0, 'after: 行単位の差分をオフにしても残っています');
  assert.equal(await bodyRow.locator('[aria-label="比較元の値"]').count(), 1, 'after: オフのとき比較元の値が表示されません');
  assert.equal(await bodyRow.locator('[aria-label="比較先の値"]').count(), 1, 'after: オフのとき比較先の値が表示されません');
  await lineDiffToggle.check();
  assert.equal(await bodyRow.locator('[data-kus-dl-linediff]').count(), 1, 'after: 行単位の差分をオンに戻せません');

  // 一覧へ戻しても行単位の状態で壊れない
  await page.locator(`${root} [data-kus-dl-row-mode="list"]`).click();
  assert.equal(await bodyRow.locator('[data-kus-dl-linediff]').count(), 0);
  assert.deepEqual(errors, [], 'after: 行単位の差分でブラウザエラーが発生しました');
  await context.close();
  return { ok: true };
}

async function captureBrowserZoomMatrix(browser, bundleSource, fixture, outDir) {
  const levels = [];
  for (const percent of BROWSER_ZOOM_LEVELS) {
    const scale = percent / 100;
    const viewport = {
      width: Math.round(BROWSER_ZOOM_BASE_VIEWPORT.width / scale),
      height: Math.round(BROWSER_ZOOM_BASE_VIEWPORT.height / scale)
    };
    const context = await browser.newContext({
      viewport,
      screen: BROWSER_ZOOM_BASE_VIEWPORT,
      deviceScaleFactor: scale,
      acceptDownloads: true
    });
    const result = await runPanelScenario(
      context,
      `zoom-${percent}`,
      bundleSource,
      clone(fixture),
      path.join(outDir, `after-panel-zoom-${String(percent).padStart(3, '0')}.png`)
    );
    await context.close();
    assert.equal(result.panel.statusTone, 'ok', `after: ${percent}%相当で比較が正常完了しません`);
    assert.equal(result.panel.completeness, 'complete', `after: ${percent}%相当で完全性表示が失われました`);
    assertPanelLayout(result.layout, `after: ${percent}%相当`);
    assert.ok(Math.abs(result.layout.devicePixelRatio - scale) <= 0.02,
      `after: ${percent}%相当のdevicePixelRatioが不正です: ${result.layout.devicePixelRatio}`);
    assert.deepEqual(result.errors, [], `after: ${percent}%相当でブラウザエラーが発生しました`);
    levels.push({ percent, cssViewport: viewport, ...result });
  }
  return { physicalViewport: BROWSER_ZOOM_BASE_VIEWPORT, levels };
}

async function inspectReport(page) {
  return page.evaluate(() => ({
    total: Number(document.getElementById('stat-total')?.textContent || 0),
    added: Number(document.getElementById('stat-added')?.textContent || 0),
    removed: Number(document.getElementById('stat-removed')?.textContent || 0),
    changed: Number(document.getElementById('stat-changed')?.textContent || 0),
    moved: Number(document.getElementById('stat-moved')?.textContent || 0),
    appHeader: document.querySelector('.topbar-apps,[data-compare-header],.topbar')?.textContent?.replace(/\s+/g, ' ').trim() || '',
    tabs: [...document.querySelectorAll('[data-report-tab]')].map((element) => element.textContent?.trim() || ''),
    sections: document.querySelectorAll('#main .sec').length,
    rows: document.querySelectorAll('#main .drow').length,
    hasViewSideControl: !!document.querySelector('input[name="viewSide"]'),
    horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
  }));
}

async function captureReport(context, variant, reportFile, outDir) {
  const page = await context.newPage();
  await page.setViewportSize({ width: 1440, height: 1000 });
  const errors = collectPageErrors(page, `${variant}-report`);
  await page.goto(pathToFileURL(reportFile).href, { waitUntil: 'load' });
  await page.waitForSelector('#main .sec', { timeout: 15000 });
  await page.waitForTimeout(150);
  const dom = await inspectReport(page);
  assert.ok(dom.total > 0, `${variant}: HTMLレポートの差分件数が0です`);
  assert.ok(dom.sections > 0, `${variant}: HTMLレポートにセクションがありません`);
  assert.match(dom.appHeader, new RegExp(SOURCE_APP_ID), `${variant}: 比較元App IDがレポート見出しにありません`);
  assert.match(dom.appHeader, new RegExp(TARGET_APP_ID), `${variant}: 比較先App IDがレポート見出しにありません`);
  await page.screenshot({ path: path.join(outDir, `${variant}-report.png`), fullPage: false, animations: 'disabled' });

  if (variant === 'after') {
    const reportContract = await page.evaluate(() => {
      const overview = document.querySelector('[data-report-overview]');
      const completeness = document.querySelector('[data-comparison-status]');
      const overviewRect = overview?.getBoundingClientRect();
      const completenessRect = completeness?.getBoundingClientRect();
      const subjectiveControls = [...document.querySelectorAll('select,input,button')].filter((element) => {
        const text = `${element.id || ''} ${element.getAttribute('aria-label') || ''} ${element.closest('label')?.textContent || ''}`;
        return /影響度|重要度|diffSeverity|priority-filter/i.test(text);
      });
      return {
        overview: document.querySelectorAll('[data-report-overview]').length,
        completeness: completeness?.getAttribute('data-comparison-status') || '',
        completenessWidth: completenessRect?.width || 0,
        overviewWidth: overviewRect?.width || 0,
        completenessWidthRatio: overviewRect?.width ? (completenessRect?.width || 0) / overviewRect.width : 0,
        objectiveCounts: document.querySelectorAll('[data-objective-counts]').length,
        reportWorkspace: document.querySelectorAll('[data-report-workspace]').length,
        reviewWorkspace: document.querySelectorAll('[data-review-workspace]').length,
        existenceChips: document.querySelectorAll('[data-row-existence]').length,
        differenceChips: document.querySelectorAll('[data-row-difference]').length,
        disclosureText: document.querySelector('[data-content-disclosure="diffOnly"]')?.textContent?.replace(/\s+/g, ' ').trim() || '',
        comparedOnlyControls: document.querySelectorAll('#rawJson,#reflectJsonBtn,#reflectJsonCopyBtn,#srcJsonBtn,#tgtJsonBtn,[data-report-tab="settingsLike"],#settingsLikeRoot,#fieldDetailModal').length,
        comparisonConditions: [...document.querySelectorAll('[data-applied-ignore],[data-applied-normalization]')]
          .map((element) => element.textContent?.replace(/\s+/g, ' ').trim() || '').join(' '),
        subjectiveControls: subjectiveControls.length
      };
    });
    assert.equal(reportContract.overview, 1, 'after: HTMLレポートの概要契約がありません');
    assert.equal(reportContract.completeness, 'complete', 'after: HTMLレポートの完全性がcompleteではありません');
    assert.ok(reportContract.completenessWidthRatio >= 0.8,
      `after: 完全性帯が概要の横幅を十分に使っていません: ${reportContract.completenessWidth}px / ${reportContract.overviewWidth}px`);
    assert.equal(reportContract.objectiveCounts, 1, 'after: HTMLレポートの客観件数領域がありません');
    assert.equal(reportContract.reportWorkspace, 1, 'after: HTMLレポートの全体workspace契約がありません');
    assert.equal(reportContract.reviewWorkspace, 1, 'after: HTMLレポートのレビューworkspace契約がありません');
    assert.equal(reportContract.comparedOnlyControls, 0, 'after: 差分行のみHTMLに比較設定専用の操作が残っています');
    assert.match(reportContract.disclosureText, /全設定.*未収録[\s\S]*変更された差分行[\s\S]*共有前に内容を確認/, 'after: 差分行のみHTMLの収録範囲と共有前確認の案内が不足しています');
    assert.match(reportContract.comparisonConditions, /無視[\s\S]*正規化/, 'after: HTMLに適用済み比較条件が常時表示されません');
    assert.ok(reportContract.existenceChips > 0, 'after: HTMLレポートに存在状況の表示がありません');
    assert.ok(reportContract.differenceChips > 0, 'after: HTMLレポートに差分内容の表示がありません');
    assert.equal(reportContract.subjectiveControls, 0, 'after: HTMLレポートに影響度・重要度の操作UIが残っています');

    const reportTopbar = await firstVisibleLocator(page.locator('[data-compare-header],.topbar'));
    assert.ok(reportTopbar, 'after: 比較コンテキストの topbar が見つかりません');
    const desktopHeader = await reportTopbar.evaluate((topbar, ids) => {
      const visible = (element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
      };
      const descendants = [...topbar.querySelectorAll('*')].filter(visible);
      const lane = (side, label, ownId, otherId) => {
        const explicit = topbar.querySelector(
          '[data-compare-side="' + side + '"],[data-compare-lane="' + side + '"],[aria-label="' + label + 'アプリ"]'
        );
        const explicitText = String(explicit?.textContent || '').replace(/\s+/g, ' ').trim();
        if (explicit && visible(explicit) && explicitText.includes(ownId) && !explicitText.includes(otherId)) return explicit;
        return descendants.find((element) => {
          const text = String(element.textContent || '').replace(/\s+/g, ' ').trim();
          return text.includes(label) && text.includes(ownId) && !text.includes(otherId);
        });
      };
      const before = lane('before', '比較元', ids.source, ids.target);
      const after = lane('after', '比較先', ids.target, ids.source);
      return {
        before: !!before,
        after: !!after,
        beforeEnvironment: before?.textContent?.replace(/\s+/g, ' ').trim() || '',
        afterEnvironment: after?.textContent?.replace(/\s+/g, ' ').trim() || '',
        order: !!before && !!after && (before.compareDocumentPosition(after) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
      };
    }, { source: SOURCE_APP_ID, target: TARGET_APP_ID });
    assert.equal(desktopHeader.before, true, 'after: topbar に構造化された比較元レーンがありません');
    assert.equal(desktopHeader.after, true, 'after: topbar に構造化された比較先レーンがありません');
    assert.equal(desktopHeader.order, true, 'after: topbar の比較元/比較先の順序が逆です');
    assert.match(desktopHeader.beforeEnvironment, /本番[\s\S]*通常スペース/, 'after: 比較元カードが実際の取得環境を表示していません');
    assert.match(desktopHeader.afterEnvironment, /本番[\s\S]*通常スペース/, 'after: 比較先カードが実際の取得環境を表示していません');

    const progressbar = await firstVisibleLocator(page.locator('[role="progressbar"]'));
    assert.ok(progressbar, 'after: レビュー進捗の progressbar が見つかりません');
    const initialProgress = {
      now: Number(await progressbar.getAttribute('aria-valuenow')),
      max: Number(await progressbar.getAttribute('aria-valuemax'))
    };
    assert.ok(Number.isFinite(initialProgress.now) && initialProgress.now >= 0, 'after: progressbar の aria-valuenow が不正です');
    assert.ok(Number.isFinite(initialProgress.max) && initialProgress.max > 0, 'after: progressbar の aria-valuemax が不正です');

    const firstDesktopRow = await firstVisibleLocator(page.locator('#main [data-diff-row-key], #main .drow'));
    assert.ok(firstDesktopRow, 'after: HTMLレポートに差分行がありません');
    const reviewEntry = await firstContractLocator([
      page.locator('[data-review-start]'),
      page.getByRole('button', { name: /未確認レビューを開始|レビューを開始|レビュー開始|確認を開始/ }),
      page.locator('#reviewQueueHost')
    ]);
    assert.ok(reviewEntry, 'after: デスクトップ初期表示にレビュー開始の導線がありません');
    const reviewEntryInViewport = await reviewEntry.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return rect.top < window.innerHeight && rect.bottom > 0;
    });
    assert.equal(reviewEntryInViewport, true, 'after: デスクトップ初期viewportでレビュー開始の導線が見えません');
    await page.screenshot({ path: path.join(outDir, 'after-report-v3.png'), fullPage: false, animations: 'disabled' });

    // 0件になっても適用条件を画面内から解除でき、一覧へ復帰できること。
    const searchInput = await firstVisibleLocator(page.locator('#search,[role="searchbox"],input[type="search"]'));
    assert.ok(searchInput, 'after: HTMLレポートの検索欄が見つかりません');
    const filterStatus = page.locator('#reportFilterStatus');
    assert.equal(await filterStatus.count(), 1, 'after: 永続的な検索結果live regionがありません');
    await page.evaluate(() => {
      const main = document.getElementById('main');
      const input = document.getElementById('search');
      window.__codexReportRenderBatches = 0;
      if (window.__codexReportObserver) window.__codexReportObserver.disconnect();
      window.__codexReportObserver = new MutationObserver(() => { window.__codexReportRenderBatches += 1; });
      window.__codexReportObserver.observe(main, { childList: true });
      const finalValue = '__codex_no_matching_diff__';
      for (let index = 1; index <= finalValue.length; index += 1) {
        input.value = finalValue.slice(0, index);
        input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: finalValue[index - 1] }));
      }
    });
    await page.waitForFunction(() => document.getElementById('main')?.getAttribute('aria-busy') === 'false'
      && /^表示 0件、/.test(document.getElementById('reportFilterStatus')?.textContent || ''), null, { timeout: 5000 });
    const renderBatches = await page.evaluate(() => window.__codexReportRenderBatches);
    assert.ok(renderBatches >= 1 && renderBatches <= 2, `after: 連続検索入力が${renderBatches}回のDOM再描画を発生させました`);
    await page.waitForFunction(() => ![...document.querySelectorAll('#main [data-diff-row-key],#main .drow')].some((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
    }), null, { timeout: 5000 });
    const noResultClear = await firstVisibleLocator(page.locator('[data-clear-filter="search"],[data-clear-filter="all"]'))
      || await firstVisibleLocator(page.getByRole('button', { name: /検索.*解除|一覧条件.*解除|条件.*解除|すべて解除/ }));
    assert.ok(noResultClear, 'after: 0件表示から条件を解除する操作がありません');
    await noResultClear.click();
    await page.waitForFunction(() => [...document.querySelectorAll('#main [data-diff-row-key],#main .drow')].some((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
    }), null, { timeout: 5000 });
    assert.equal(await searchInput.inputValue(), '', 'after: 条件解除後も検索語が残っています');
    assert.match(await filterStatus.textContent(), /^表示 \d+件、全体 \d+件、未確認 \d+件$/, 'after: 条件解除後のlive region文言が不正です');

    // 概要件数から、検索0件や追加の一覧条件を解除して該当種別へ移動できること。
    const overviewCards = await page.locator('button[data-report-kind]').evaluateAll((cards) => cards.map((card) => ({
      kind: card.getAttribute('data-report-kind'),
      count: Number(card.querySelector('strong')?.textContent || 0)
    })));
    assert.ok(overviewCards.length > 0, 'after: 概要件数から差分へ移動するボタンがありません');
    assert.ok(overviewCards.every((card) => ['added', 'removed', 'changed', 'moved', 'same'].includes(card.kind)
      && card.count > 0), 'after: 概要件数ボタンの種別または件数が不正です');
    const overviewNavigationInitial = await page.evaluate(() => ({
      scrollX: window.scrollX,
      scrollY: window.scrollY,
      focusId: document.activeElement?.id || '',
      rows: [...document.querySelectorAll('#main [data-diff-row-key]')].map((row) => row.getAttribute('data-diff-row-key')).sort()
    }));
    const overviewNavigationViewport = page.viewportSize();
    for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(viewport);
      for (let cardIndex = 0; cardIndex < overviewCards.length; cardIndex += 1) {
        const { kind, count } = overviewCards[cardIndex];
        const label = `after: ${viewport.width}px 概要 ${kind}`;
        await page.evaluate(() => {
          const section = document.getElementById('diffSectionSel');
          const sectionOption = [...section.options].find((option) => option.value !== 'all');
          if (sectionOption) {
            section.value = sectionOption.value;
            section.dispatchEvent(new Event('change', { bubbles: true }));
          }
          for (const id of ['hideSame', 'hideReviewed']) {
            const input = document.getElementById(id);
            input.checked = true;
            input.dispatchEvent(new Event('change', { bubbles: true }));
          }
          const extraIgnore = document.getElementById('extraIgnoreKeys');
          if (extraIgnore) {
            extraIgnore.value = 'label';
            extraIgnore.dispatchEvent(new Event('input', { bubbles: true }));
          }
          const preset = document.querySelector('[data-preset-toggle]:not(:disabled)');
          if (preset) {
            preset.checked = true;
            preset.dispatchEvent(new Event('change', { bubbles: true }));
          }
          const search = document.getElementById('search');
          search.value = '__codex_no_matching_overview_diff__';
          search.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await page.waitForFunction(() => document.getElementById('main')?.getAttribute('aria-busy') === 'false'
          && /^表示 0件、/.test(document.getElementById('reportFilterStatus')?.textContent || ''), null, { timeout: 5000 });
        const card = page.locator(`button[data-report-kind="${kind}"]`);
        assert.equal(Number(await card.locator('strong').textContent()), count, `${label}: 検索0件で概要の客観件数が変わりました`);
        assert.equal(await card.getAttribute('aria-pressed'), 'false', `${label}: 種別指定前から押下状態です`);
        if (cardIndex === 0) {
          await card.focus();
          await card.press('Enter');
        } else {
          await card.click();
        }
        await page.waitForFunction((expected) => {
          const review = document.getElementById('reportReview');
          const rect = review?.getBoundingClientRect();
          return document.getElementById('main')?.getAttribute('aria-busy') === 'false'
            && document.activeElement === review && rect.top < window.innerHeight && rect.bottom > 0
            && Number(document.getElementById('stat-total')?.textContent || 0) === expected;
        }, count, { timeout: 5000 });
        const selectedState = await page.evaluate((selectedKind) => {
          const review = document.getElementById('reportReview');
          const rect = review.getBoundingClientRect();
          return {
            pressed: [...document.querySelectorAll('button[data-report-kind]')]
              .filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.getAttribute('data-report-kind')),
            toolbarPressed: document.querySelector('[data-type-chip="' + selectedKind + '"]')?.getAttribute('aria-pressed'),
            diffSelected: document.querySelector('[data-report-tab="diff"]')?.getAttribute('aria-selected'),
            reviewVisible: rect.top < window.innerHeight && rect.bottom > 0,
            search: document.getElementById('search').value,
            section: document.getElementById('diffSectionSel').value,
            hideSame: document.getElementById('hideSame').checked,
            hideReviewed: document.getElementById('hideReviewed').checked,
            extraIgnore: document.getElementById('extraIgnoreKeys')?.value || '',
            presets: document.querySelectorAll('[data-preset-toggle]:not(:disabled):checked').length
          };
        }, kind);
        assert.deepEqual(selectedState, {
          pressed: [kind], toolbarPressed: 'true', diffSelected: 'true', reviewVisible: true,
          search: '', section: 'all', hideSame: false, hideReviewed: false, extraIgnore: '', presets: 0
        }, `${label}: 種別の選択・一覧への移動・既存条件の解除が揃っていません`);
        assert.match(await filterStatus.textContent(), new RegExp(`^表示 ${count}件、`), `${label}: 概要件数と移動先の表示件数が一致しません`);
        const clearOverview = viewport.width > 390
          ? page.locator('[data-type-chip="all"]')
          : page.locator('[data-clear-filter="all"]').first();
        await clearOverview.click();
        await page.waitForFunction(() => document.querySelector('[data-type-chip="all"]')?.getAttribute('aria-pressed') === 'true'
          && !document.querySelector('button[data-report-kind][aria-pressed="true"]'), null, { timeout: 5000 });
        const restoredRows = await page.locator('#main [data-diff-row-key]').evaluateAll((rows) => rows.map((row) => row.getAttribute('data-diff-row-key')).sort());
        assert.deepEqual(restoredRows, overviewNavigationInitial.rows, `${label}: 解除後に元の全差分一覧へ復帰しません`);
      }
    }
    await page.setViewportSize(overviewNavigationViewport);
    await page.evaluate(({ scrollX, scrollY, focusId }) => {
      if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
      window.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
    }, overviewNavigationInitial);

    // レビュー対象へ移動して「確認して次へ」が確認済み化とフォーカス移動を同時に行うこと。
    let focusedRow = await firstVisibleLocator(page.locator('#main [data-diff-row-key][aria-current="true"],#main .drow--focus'));
    if (!focusedRow) {
      const startReview = await firstVisibleLocator(page.getByRole('button', { name: /レビューを開始|レビュー開始|確認を開始|最初の差分へ/ }));
      if (startReview) {
        await startReview.click();
      } else {
        const nextReview = await firstVisibleLocator(page.locator('[data-review-start],[data-diff-nav="next"]'))
          || await firstVisibleLocator(page.getByRole('button', { name: /次の差分|最初の差分へ/ }));
        assert.ok(nextReview, 'after: レビュー対象へ移動する操作がありません');
        await nextReview.click();
      }
      await page.waitForFunction(() => !!document.querySelector('#main [data-diff-row-key][aria-current="true"],#main .drow--focus'), null, { timeout: 5000 });
      focusedRow = await firstVisibleLocator(page.locator('#main [data-diff-row-key][aria-current="true"],#main .drow--focus'));
    }
    assert.ok(focusedRow, 'after: レビュー開始後も現在行が設定されません');
    let confirmNext = await firstVisibleLocator(focusedRow.locator('[data-review-next]'))
      || await firstVisibleLocator(focusedRow.getByRole('button', { name: /確認して次へ/ }));
    if (!confirmNext) confirmNext = await firstVisibleLocator(page.getByRole('button', { name: /確認して次へ/ }));
    assert.ok(confirmNext, 'after: 「確認して次へ」操作が見つかりません');
    const reviewActionRow = confirmNext.locator('xpath=ancestor::*[@data-diff-row-key or contains(concat(" ", normalize-space(@class), " "), " drow ")][1]');
    const focusedKeyBefore = await reviewActionRow.getAttribute('data-diff-row-key');
    assert.ok(focusedKeyBefore, 'after: 「確認して次へ」の対象行に安定した data-diff-row-key がありません');
    const reviewedStat = page.locator('[data-reviewed-count],#stat-reviewed').first();
    assert.equal(await reviewedStat.count(), 1, 'after: 確認済み件数の表示が見つかりません');
    const reviewedBefore = Number(await reviewedStat.textContent()) || 0;
    const progressBeforeConfirm = Number(await progressbar.getAttribute('aria-valuenow')) || 0;
    await confirmNext.click();
    await page.waitForFunction(({ key, reviewed }) => {
      const current = document.querySelector('#main [data-diff-row-key][aria-current="true"],#main .drow--focus');
      const previous = [...document.querySelectorAll('#main [data-diff-row-key],#main .drow')]
        .find((element) => element.getAttribute('data-diff-row-key') === key);
      const previousReviewed = !!previous && (
        previous.classList.contains('drow--reviewed') ||
        !!previous.querySelector('[data-review-toggle]:checked,[aria-checked="true"]')
      );
      const reviewedCount = Number(document.querySelector('[data-reviewed-count],#stat-reviewed')?.textContent || 0);
      return previousReviewed && reviewedCount > reviewed && current?.getAttribute('data-diff-row-key') !== key;
    }, { key: focusedKeyBefore, reviewed: reviewedBefore }, { timeout: 5000 });
    const focusedKeyAfter = await page.locator('#main [data-diff-row-key][aria-current="true"],#main .drow--focus').first().getAttribute('data-diff-row-key');
    assert.notEqual(focusedKeyAfter, focusedKeyBefore, 'after: 「確認して次へ」で次の行へ移動しません');
    assert.ok((Number(await progressbar.getAttribute('aria-valuenow')) || 0) >= progressBeforeConfirm, 'after: 確認後にレビュー進捗が後退しました');
    // 大文字の J / K（Shift・Caps Lock）でも移動する（パネルの結果明細と同じ。説明は「J / K」と書いている）
    const currentRowKey = () => page.evaluate(() => document.querySelector('#main [data-diff-row-key][aria-current="true"]')?.getAttribute('data-diff-row-key') || '');
    const keyBeforeUpper = await currentRowKey();
    await page.keyboard.press('Shift+J');
    await page.waitForFunction((key) => (document.querySelector('#main [data-diff-row-key][aria-current="true"]')?.getAttribute('data-diff-row-key') || '') !== key, keyBeforeUpper, { timeout: 5000 })
      .catch(() => {});
    assert.notEqual(await currentRowKey(), keyBeforeUpper, 'after: 大文字の J で次の差分へ移動しません');
    await page.keyboard.press('Shift+K');
    await page.waitForFunction((key) => (document.querySelector('#main [data-diff-row-key][aria-current="true"]')?.getAttribute('data-diff-row-key') || '') === key, keyBeforeUpper, { timeout: 5000 })
      .catch(() => {});
    assert.equal(await currentRowKey(), keyBeforeUpper, 'after: 大文字の K で前の差分へ戻りません');

    // 確認状態をJSONへ保存し、解除後に読み戻せること。別レポート用JSONは原子的に拒否すること。
    const reviewStateTools = page.locator('details.review-state-tools');
    if (await reviewStateTools.count() && !(await reviewStateTools.getAttribute('open'))) {
      await reviewStateTools.locator('summary').click();
    }
    const reviewStateSave = page.locator('#reviewStateSaveBtn');
    const reviewStateFile = page.locator('#reviewStateFile');
    assert.equal(await reviewStateSave.count(), 1, 'after: レビュー状態JSON保存ボタンがありません');
    assert.equal(await reviewStateFile.count(), 1, 'after: レビュー状態JSON読込inputがありません');
    const savedReviewCount = Number(await reviewedStat.textContent()) || 0;
    assert.ok(savedReviewCount > 0, 'after: レビュー状態保存前の確認済み件数が0です');
    const reviewStatePath = path.join(outDir, 'after-review-state.json');
    const reviewDownloadPromise = page.waitForEvent('download', { timeout: 10000 });
    await reviewStateSave.click();
    const reviewDownload = await reviewDownloadPromise;
    await reviewDownload.saveAs(reviewStatePath);
    const reviewPayload = JSON.parse(fs.readFileSync(reviewStatePath, 'utf8'));
    assert.equal(reviewPayload.kind, 'kintone-diff-review-state', 'after: レビュー状態JSONのkindが不正です');
    assert.equal(reviewPayload.version, 1, 'after: レビュー状態JSONのversionが不正です');
    assert.equal(reviewPayload.reviewedKeys.length, savedReviewCount, 'after: レビュー状態JSONの確認済み件数が画面と一致しません');
    assert.ok(reviewPayload.reviewedKeys.every((key) => /^review-v1-/.test(key) && !/^d\d+$/.test(key)), 'after: レビュー状態JSONが順番依存_idを保存しています');

    const checkedReview = page.locator('#main [data-review-toggle]:checked').first();
    assert.equal(await checkedReview.count(), 1, 'after: 保存後に解除できる確認済み行がありません');
    await checkedReview.click();
    await page.waitForFunction((count) => Number(document.querySelector('#stat-reviewed')?.textContent || 0) < count, savedReviewCount, { timeout: 5000 });
    await reviewStateFile.setInputFiles(reviewStatePath);
    await page.waitForFunction((count) => Number(document.querySelector('#stat-reviewed')?.textContent || 0) === count, savedReviewCount, { timeout: 5000 });
    await page.waitForFunction(() => /読み込みました/.test(document.querySelector('#reviewStateStatus')?.textContent || ''), null, { timeout: 5000 });

    const mismatchPath = path.join(outDir, 'after-review-state-mismatch.json');
    fs.writeFileSync(mismatchPath, JSON.stringify({ ...reviewPayload, reportFingerprint: `${reviewPayload.reportFingerprint}-mismatch` }, null, 2));
    await reviewStateFile.setInputFiles(mismatchPath);
    await page.waitForFunction(() => /別の差分レポート/.test(document.querySelector('#reviewStateStatus')?.textContent || ''), null, { timeout: 5000 });
    assert.equal(Number(await reviewedStat.textContent()) || 0, savedReviewCount, 'after: 不一致JSONで現在のレビュー状態が変更されました');
    await reviewStateFile.setInputFiles(reviewStatePath);
    await page.waitForFunction(() => /読み込みました/.test(document.querySelector('#reviewStateStatus')?.textContent || ''), null, { timeout: 5000 });
    await page.waitForFunction(() => !document.querySelector('#reportToast.is-visible'), null, { timeout: 5000 });

    // 集中表示は現在行だけへ絞り、解除すると一覧へ戻ること。
    const focusToggle = await firstVisibleLocator(page.getByRole('button', { name: /集中表示/ }));
    assert.ok(focusToggle, 'after: 集中表示の切替が見つかりません');
    const visibleRowsBeforeFocus = await page.locator('#main [data-diff-row-key]:visible,#main .drow:visible').count();
    await focusToggle.click();
    await page.waitForTimeout(50);
    const focusState = await page.evaluate(() => {
      const control = [...document.querySelectorAll('button,[role="button"]')].find((element) => /集中表示|一覧表示/.test(element.textContent || ''));
      const root = document.querySelector('#main')?.closest('[data-focus-mode],.focus-mode,.is-focus-mode') || document.body;
      const context = document.querySelector('.focus-context');
      const contextRect = context?.getBoundingClientRect();
      const contextStyle = context ? getComputedStyle(context) : null;
      const workspace = document.querySelector('[data-report-workspace]');
      const reviewWorkspace = document.querySelector('[data-review-workspace]');
      const workspaceRect = workspace?.getBoundingClientRect();
      const reviewRect = reviewWorkspace?.getBoundingClientRect();
      return {
        pressed: control?.getAttribute('aria-pressed') || '',
        marker: `${root.getAttribute('data-focus-mode') || ''} ${root.className || ''}`,
        contextVisible: !!context && !!contextRect && contextRect.width > 0 && contextRect.height > 0
          && contextStyle?.display !== 'none' && contextStyle?.visibility !== 'hidden',
        contextText: String(context?.textContent || '').replace(/\s+/g, ' ').trim(),
        workspaceWidth: workspaceRect?.width || 0,
        reviewWidth: reviewRect?.width || 0,
        reviewWidthRatio: workspaceRect?.width ? (reviewRect?.width || 0) / workspaceRect.width : 0,
        visibleRows: [...document.querySelectorAll('#main [data-diff-row-key],#main .drow')].filter((element) => {
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
        }).length
      };
    });
    assert.ok(focusState.pressed === 'true' || /focus|集中|true/i.test(focusState.marker), 'after: 集中表示を有効にしても状態がDOMへ反映されません');
    assert.equal(focusState.contextVisible, true, 'after: 集中表示で比較対象の文脈帯が見えません');
    assert.match(focusState.contextText, /→/, 'after: 集中表示の文脈帯に比較方向がありません');
    assert.ok(focusState.visibleRows >= 1 && focusState.visibleRows < visibleRowsBeforeFocus, 'after: 集中表示で現在行へ絞られません');
    assert.ok(focusState.reviewWidthRatio >= 0.8,
      `after: 集中表示でもレビュー領域が十分な幅へ広がりません: ${focusState.reviewWidth}px / ${focusState.workspaceWidth}px`);
    await page.screenshot({ path: path.join(outDir, 'after-report-v3-focus.png'), fullPage: false, animations: 'disabled' });
    const focusExit = await firstVisibleLocator(page.getByRole('button', { name: /一覧表示|集中表示を終了|集中表示/ }));
    assert.ok(focusExit, 'after: 集中表示を解除する操作がありません');
    await focusExit.click();
    await page.waitForFunction((minimum) => [...document.querySelectorAll('#main [data-diff-row-key],#main .drow')].filter((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
    }).length >= minimum, Math.min(2, visibleRowsBeforeFocus), { timeout: 5000 });

    // 表示密度を compact へ切り替え、行の余白またはDOM状態が縮小側へ変わること。
    const densitySelect = await firstVisibleLocator(page.getByRole('combobox', { name: /密度/ }));
    const firstRowForDensity = page.locator('#main [data-diff-row-key],#main .drow').first();
    const paddingBeforeDensity = await firstRowForDensity.evaluate((element) => parseFloat(getComputedStyle(element).paddingTop) || 0);
    let restoreDensity = async () => {};
    let compactControl = null;
    if (densitySelect) {
      const originalDensity = await densitySelect.inputValue();
      const compactValue = await densitySelect.locator('option').evaluateAll((options) => {
        const option = options.find((item) => /compact|コンパクト/i.test(`${item.value} ${item.textContent || ''}`));
        return option?.value || '';
      });
      assert.ok(compactValue, 'after: 密度選択にコンパクト設定がありません');
      await densitySelect.selectOption(compactValue);
      restoreDensity = async () => { await densitySelect.selectOption(originalDensity); };
    } else {
      const compactButton = await firstVisibleLocator(page.locator('[data-density-toggle],[data-density="compact"]'))
        || await firstVisibleLocator(page.getByRole('button', { name: /密度.*(?:標準|コンパクト)|コンパクト/ }));
      assert.ok(compactButton, 'after: コンパクト密度へ切り替える操作がありません');
      compactControl = compactButton;
      await compactButton.click();
      restoreDensity = async () => {
        if (await compactButton.isVisible().catch(() => false)) await compactButton.click();
      };
    }
    await page.waitForTimeout(50);
    const compactState = await page.evaluate(() => `${document.body.getAttribute('data-density') || ''} ${document.body.className || ''} ${document.querySelector('#main')?.className || ''}`);
    const paddingAfterDensity = await firstRowForDensity.evaluate((element) => parseFloat(getComputedStyle(element).paddingTop) || 0);
    const compactPressed = compactControl ? await compactControl.getAttribute('aria-pressed') : '';
    assert.ok(compactPressed === 'true' || /compact|コンパクト/i.test(compactState) || paddingAfterDensity < paddingBeforeDensity, 'after: コンパクト密度がDOMまたは行余白へ反映されません');
    await page.screenshot({ path: path.join(outDir, 'after-report-v3-compact.png'), fullPage: false, animations: 'disabled' });
    await restoreDensity();

    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo({ left: 0, top: 0, behavior: 'instant' }));
    await page.waitForTimeout(100);
    const mobileReport = await page.evaluate(() => {
      const toggle = document.querySelector('#mobileSidebarToggle');
      const panels = document.querySelector('#sidebarPanels');
      const lanes = document.querySelector('.val-inline--lanes');
      const header = [...document.querySelectorAll('[data-mobile-header],aside .sb-head,.topbar')].find((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
      });
      const firstSection = document.querySelector('#main .sec-head');
      const firstSectionRect = firstSection?.getBoundingClientRect();
      const headerRect = header?.getBoundingClientRect();
      const reportTitle = document.getElementById('reportTitle');
      const reportTitleRect = reportTitle?.getBoundingClientRect();
      const toast = document.querySelector('#reportToast.is-visible');
      const toastRect = toast?.getBoundingClientRect();
      const toggleRect = toggle?.getBoundingClientRect();
      const overlaps = (a, b) => !!a && !!b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      const reviewCandidates = [
        ...document.querySelectorAll('#main .path-main,#main [data-row-heading],#main .drow-title'),
        ...[...document.querySelectorAll('button')].filter((button) => /レビューを開始|レビュー開始|確認を開始/.test(button.textContent || ''))
      ];
      return {
        toggleVisible: !!toggle && getComputedStyle(toggle).display !== 'none',
        expanded: toggle?.getAttribute('aria-expanded') || '',
        panelsVisible: !!panels && (() => {
          const rect = panels.getBoundingClientRect();
          const style = getComputedStyle(panels);
          return rect.width > 0 && rect.height > 0 && rect.right > 0 && rect.left < window.innerWidth
            && rect.bottom > 0 && rect.top < window.innerHeight
            && style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity || 1) > 0;
        })(),
        laneColumns: lanes ? getComputedStyle(lanes).gridTemplateColumns : '',
        headerHeight: headerRect?.height || 0,
        headerWithinViewport: !!headerRect && headerRect.left >= -2 && headerRect.right <= window.innerWidth + 2,
        titleVisible: !!reportTitleRect && reportTitleRect.top < window.innerHeight && reportTitleRect.bottom > 0,
        overviewPresent: !!document.querySelector('[data-report-overview]'),
        reviewWorkspacePresent: !!document.querySelector('[data-review-workspace]'),
        firstSectionAttached: !!firstSectionRect,
        toastOverlapsHeaderControl: overlaps(toastRect, toggleRect),
        reviewTargetAttached: reviewCandidates.length > 0,
        horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2 || document.body.scrollWidth > document.body.clientWidth + 2
      };
    });
    // Keep a visual artifact even when a responsive assertion below fails.
    await page.screenshot({ path: path.join(outDir, 'after-report-mobile.png'), fullPage: false, animations: 'disabled' });
    await page.screenshot({ path: path.join(outDir, 'after-report-v3-mobile.png'), fullPage: false, animations: 'disabled' });
    assert.equal(mobileReport.toggleVisible, true, 'after: mobile filter/output toggle is not visible');
    assert.equal(mobileReport.expanded, 'false', 'after: mobile sidebar starts expanded');
    assert.equal(mobileReport.panelsVisible, false, 'after: mobile drawer is visually open initially');
    assert.ok(mobileReport.headerHeight > 0, 'after: mobileで比較概要が表示されません');
    assert.equal(mobileReport.headerWithinViewport, true, 'after: mobileで比較概要が画面幅からはみ出します');
    assert.equal(mobileReport.titleVisible, true, 'after: mobile初期viewportでレポート名が見えません');
    assert.equal(mobileReport.overviewPresent, true, 'after: mobileで比較概要の意味契約が失われています');
    assert.equal(mobileReport.reviewWorkspacePresent, true, 'after: mobileでレビュー領域の意味契約が失われています');
    assert.equal(mobileReport.firstSectionAttached, true, 'after: mobileに最初のセクション見出しがありません');
    assert.equal(mobileReport.toastOverlapsHeaderControl, false, 'after: mobileトーストが絞り込み操作を覆っています');
    assert.equal(mobileReport.reviewTargetAttached, true, 'after: mobileにレビュー開始CTAまたは差分行がありません');
    assert.equal(mobileReport.horizontalOverflow, false, 'after: mobile HTML report has horizontal overflow');
    if (mobileReport.laneColumns) assert.ok(!mobileReport.laneColumns.includes(' '), `after: mobile comparison values are not single-column: ${mobileReport.laneColumns}`);
    // scroll-behavior:smooth の移動途中をドロワーによるレイアウト移動と誤判定しない。
    const drawerStartScrollY = await page.evaluate(() => {
      const top = Math.max(0, Math.min(120, document.documentElement.scrollHeight - window.innerHeight));
      window.scrollTo({ left: 0, top, behavior: 'instant' });
      return top;
    });
    await page.waitForFunction((expected) => window.scrollY === expected, drawerStartScrollY, { timeout: 5000 });
    const contentFrameBeforeDrawer = await page.locator('.settings-shell').evaluate((element) => ({
      top: element.getBoundingClientRect().top,
      scrollY: window.scrollY,
      innerWidth: window.innerWidth,
      clientWidth: document.documentElement.clientWidth
    }));
    const mobileDrawerToggle = page.locator('#mobileSidebarToggle');
    await mobileDrawerToggle.evaluate((element) => element.click());
    await page.waitForFunction(() => document.querySelector('#mobileSidebarToggle')?.getAttribute('aria-expanded') === 'true');
    const drawerState = await page.evaluate(() => {
      const panels = document.querySelector('#sidebarPanels');
      let drawer = panels?.closest('[role="dialog"],[data-mobile-drawer],.mobile-drawer,aside') || panels;
      for (let candidate = panels; candidate; candidate = candidate.parentElement) {
        if (getComputedStyle(candidate).position === 'fixed') {
          drawer = candidate;
          break;
        }
      }
      const rect = drawer?.getBoundingClientRect();
      const style = drawer ? getComputedStyle(drawer) : null;
      const toast = document.querySelector('#reportToast.is-visible');
      const toastZ = toast ? Number(getComputedStyle(toast).zIndex || 0) : 0;
      const drawerZ = drawer ? Number(style?.zIndex || 0) : 0;
      return {
        overlay: !!drawer && style?.position === 'fixed' && !!rect && rect.width > 0 && rect.height > 0
          && rect.left < window.innerWidth && rect.right > 0 && rect.top < window.innerHeight && rect.bottom > 0,
        coversViewportEdge: !!rect && rect.top <= 1 && rect.right >= window.innerWidth - 1,
        horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2 || document.body.scrollWidth > document.body.clientWidth + 2,
        toastAboveDrawer: !!toast && toastZ >= drawerZ
      };
    });
    const contentFrameAfterDrawer = await page.locator('.settings-shell').evaluate((element) => ({
      top: element.getBoundingClientRect().top,
      scrollY: window.scrollY,
      innerWidth: window.innerWidth,
      clientWidth: document.documentElement.clientWidth
    }));
    await page.waitForTimeout(100);
    await page.screenshot({ path: path.join(outDir, 'after-report-v3-mobile-drawer.png'), fullPage: false, animations: 'disabled' });
    assert.equal(drawerState.overlay, true, 'after: mobile sidebar is not a fixed overlay/drawer');
    assert.equal(drawerState.coversViewportEdge, true, 'after: mobile drawer does not cover the viewport edge');
    assert.equal(drawerState.toastAboveDrawer, false, 'after: mobileトーストが開いたドロワーより前面に出ています');
    assert.equal(drawerState.horizontalOverflow, false, 'after: opened mobile drawer creates horizontal overflow');
    // 開いている間は、引き出しの外（見出し・本文・引き出しの見出しの行）が読み上げに出ない（背景の幕の「閉じる」だけは残る）
    const exposedBehindDrawer = await exposedOutside(page, '#sidebarPanels, #sidebarBackdrop');
    assert.deepEqual(exposedBehindDrawer, [], `after: 開いた引き出しの外が読み上げに出ています（${exposedBehindDrawer.length} 件: ${exposedBehindDrawer.slice(0, 5).join(' / ')}）`);
    const drawerContentShift = contentFrameAfterDrawer.top - contentFrameBeforeDrawer.top;
    assert.ok(Math.abs(drawerContentShift) <= 2, `after: drawer open moved report content by ${drawerContentShift}px (${JSON.stringify({ before: contentFrameBeforeDrawer, after: contentFrameAfterDrawer })})`);
    const mobileDrawerClose = await firstVisibleLocator(page.locator('#mobileSidebarToggle'))
      || await firstVisibleLocator(page.getByRole('button', { name: /絞り込みを閉じる|閉じる/ }));
    assert.ok(mobileDrawerClose, 'after: mobile drawer を閉じる操作がありません');
    await mobileDrawerClose.evaluate((element) => element.click());
    await page.waitForFunction(() => document.querySelector('#mobileSidebarToggle')?.getAttribute('aria-expanded') === 'false');
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.waitForTimeout(100);
    dom.v3 = {
      structuredHeader: desktopHeader,
      overviewCardNavigation: { widths: [1440, 390], kinds: overviewCards.map((card) => card.kind), keyboard: true },
      progressMax: initialProgress.max,
      confirmNext: true,
      reviewStateRoundTrip: true,
      focusMode: true,
      compactDensity: true,
      mobileHeaderHeight: mobileReport.headerHeight,
      mobileDrawerOverlay: drawerState.overlay
    };
  }

  const fieldTab = page.locator('[data-report-tab="settingsLike"]');
  if ((await fieldTab.count()) && (await fieldTab.isEnabled())) {
    await fieldTab.click();
    await page.waitForSelector('#settingsLikeRoot', { state: 'visible', timeout: 10000 });
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(outDir, `${variant}-report-fields.png`), fullPage: false, animations: 'disabled' });
    dom.fieldCards = await page.locator('#settingsLikeRoot .sl-item').count();
  } else {
    // 差分行のみ(diffOnly)では比較設定本文を収録しないため、フィールド単位タブも生成しない。
    // 比較indexの画像参照を切らさないため、現在の差分一覧画面を代替保存する。
    await page.screenshot({ path: path.join(outDir, `${variant}-report-fields.png`), fullPage: false, animations: 'disabled' });
    dom.fieldCards = 0;
  }

  await page.close();
  assert.deepEqual(errors, [], `${variant}: HTMLレポートでブラウザエラーが発生しました`);
  return { ...dom, errors };
}

async function runVariant(browser, variant, bundleSource, fixture, outDir) {
  const context = await browser.newContext({
    viewport: { width: 1365, height: 900 },
    deviceScaleFactor: 1,
    acceptDownloads: true
  });
  const page = await context.newPage();
  const errors = collectPageErrors(page, `${variant}-panel`);
  await page.setContent('<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>Mock kintone</title></head><body><main id="mock-kintone-portal"></main></body></html>');
  await installMockKintone(page, fixture);
  await page.addScriptTag({ content: bundleSource });
  await page.waitForSelector('#kus-diff-lite[role="dialog"]', { timeout: 15000 });
  await fillComparisonForm(page);

  const downloadPromise = page.waitForEvent('download', { timeout: 30000 });
  await page.getByRole('button', { name: /差分比較を実行/ }).click();
  const download = await downloadPromise;
  await page.waitForFunction(() => {
    const status = [...document.querySelectorAll('#kus-diff-lite [data-tone]')]
      .find((element) => ['ok', 'warn', 'err'].includes(element.getAttribute('data-tone') || ''));
    return !!status;
  }, null, { timeout: 30000 });

  const reportFile = path.join(outDir, `${variant}-report.html`);
  await download.saveAs(reportFile);
  const result = page.locator('#kus-diff-lite [data-kus-dl-result],#kus-diff-lite .kus-dl-result').first();
  await result.scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  await page.locator('#kus-diff-lite').screenshot({
    path: path.join(outDir, `${variant}-panel.png`),
    animations: 'disabled'
  });

  const panelDom = await inspectPanel(page);
  const apiCalls = await page.evaluate(() => window.__KUS_MOCK_CALLS__ || []);
  assert.equal(panelDom.title, '差分比較', `${variant}: liteパネルが正しく起動していません`);
  assert.equal(panelDom.statusTone, 'ok', `${variant}: 差分比較が正常完了していません: ${panelDom.statusText}`);
  assert.ok(panelDom.resultRows > 0, `${variant}: 画面内の差分行が0件です`);
  assert.ok(apiCalls.length >= 10, `${variant}: 想定よりAPI呼び出しが少なすぎます`);
  assert.deepEqual(errors, [], `${variant}: liteパネルでブラウザエラーが発生しました`);

  let xlsx = null;
  let markdown = null;
  let profile = null;
  let responsive = null;
  let objectiveStates = null;
  let browserZoom = null;
  let lineDiff = null;
  let internalReport = null;
  if (variant === 'after') {
    assert.equal(panelDom.completeness, 'complete', 'after: 正常取得した比較の完全性がcompleteではありません');
    assert.deepEqual([...new Set(panelDom.workflowSteps)].sort(), ['export', 'review', 'target'],
      'after: 比較対象・レビュー・出力のワークフロー区分が揃っていません');
    assert.equal(panelDom.subjectiveControls, 0, 'after: 人が判断すべき影響度・重要度の操作UIが残っています');
    assert.ok(panelDom.reviewActions >= 2, 'after: 前後の差分レビュー操作が揃っていません');
    assert.ok(panelDom.exportActions >= 3, 'after: HTML/Excel/Markdownの出力操作契約が揃っていません');
    assert.equal(panelDom.markdownExportActions, 1, 'after: Markdown保存ボタンが一意に見つかりません');
    // 既定は「一覧」: 行は閉じていて、値・技術情報・除外操作はまだ描画しない。要点（brief）だけを出す。
    assert.equal(panelDom.rowMode, 'list', 'after: 差分の表示方法の既定が一覧ではありません');
    assert.equal(panelDom.rowToggles, panelDom.resultRows, 'after: すべての行に値の開閉ボタンがありません');
    assert.equal(panelDom.rowTogglesOpen, 0, 'after: 一覧の初期状態で値が開いています');
    assert.equal(panelDom.valueBlocks, 0, 'after: 一覧の初期状態で値の領域を描画しています');
    assert.equal(panelDom.technicalDetails, 0, 'after: 閉じた行の技術情報を描画しています');
    assert.ok(panelDom.rowBriefs > 0, 'after: 閉じた行に変更の要点が表示されません');

    const contextHeader = await firstContractLocator([
      page.locator('#kus-diff-lite [aria-label*="比較方向"]'),
      page.locator('#kus-diff-lite [aria-label="比較結果サマリー"]')
    ]);
    assert.ok(contextHeader, 'after: 比較元・比較先の方向を示す領域が見つかりません');
    assert.match(await contextHeader.textContent(), /比較元[\s\S]*比較先/, 'after: 比較方向が客観的な比較元/比較先として表示されません');
    const resultOverview = page.locator('#kus-diff-lite [aria-label="比較結果サマリー"]');
    assert.equal(await resultOverview.count(), 1, 'after: 比較結果サマリーが一意に見つかりません');
    assert.match(await resultOverview.textContent(), /適用した比較条件/, 'after: 実行時の無視・正規化条件が結果に常時表示されません');
    const completionReview = page.locator('#kus-diff-lite [data-kus-dl-completion="review"]');
    const completionXlsx = page.locator('#kus-diff-lite [data-kus-dl-completion="xlsx"]');
    assert.equal(await completionReview.isVisible(), true, 'after: 比較完了後の「結果を確認」が見えません');
    assert.equal(await completionXlsx.isVisible(), true, 'after: 比較完了後のExcel導線が見えません');
    await completionReview.click();
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-kus-dl-overview') || false), true,
      'after: 「結果を確認」で完全性サマリーへフォーカスできません');
    assertPanelLayout(await inspectPanelLayout(page), 'after: デスクトップ');
    await assertRowListMode(page, outDir);

    const typeFilter = page.locator('#kus-diff-lite select[aria-label="結果の種別絞り込み"]');
    await typeFilter.selectOption('changed');
    const changedFilterChip = page.locator('#kus-diff-lite [data-kus-dl-clear-filter="type"]');
    assert.equal(await changedFilterChip.count(), 1, 'after: 有効な種別フィルタが解除可能なチップになっていません');
    assert.match(await changedFilterChip.textContent(), /変更/, 'after: フィルタチップに現在の条件が表示されません');
    await changedFilterChip.click();
    assert.equal(await typeFilter.inputValue(), '', 'after: フィルタチップの1クリック解除が反映されません');
    const activeFilters = await firstContractLocator([
      page.locator('#kus-diff-lite [aria-label="有効なフィルタ"]')
    ]);
    assert.ok(activeFilters, 'after: 有効なフィルタを伝える領域が見つかりません');
    assert.match(await activeFilters.textContent(), /フィルタなし|条件なし|すべて/, 'after: フィルタ解除後の状態が明示されません');

    const technicalPath = page.locator('#kus-diff-lite details[data-kus-dl-technical]').first();
    assert.equal(await technicalPath.count(), 1, 'after: 内部パスの折りたたみ詳細が見つかりません');
    assert.equal(await technicalPath.getAttribute('open'), null, 'after: 内部パスが初期状態で展開されています');
    const longValueToggle = page.locator('#kus-diff-lite [data-kus-dl-value-toggle]').first();
    assert.equal(await longValueToggle.count(), 1, 'after: 長い値の明示的な全文展開ボタンが見つかりません');
    const longValueWrapper = longValueToggle.locator('xpath=ancestor::*[@data-kus-dl-value-key][1]');
    const collapsedHeight = (await longValueWrapper.boundingBox())?.height || 0;
    await longValueToggle.click();
    assert.equal(await longValueToggle.getAttribute('aria-expanded'), 'true', 'after: 長い値の展開状態が支援技術へ伝わりません');
    assert.match(await longValueToggle.textContent(), /省略表示に戻す/, 'after: 展開後の戻す操作が表示されません');
    const expandedHeight = (await longValueWrapper.boundingBox())?.height || 0;
    assert.ok(expandedHeight > collapsedHeight, 'after: 全文展開後も値領域の高さが増えていません');
    await page.locator('#kus-diff-lite').screenshot({
      path: path.join(outDir, 'after-panel-long-value.png'),
      animations: 'disabled'
    });
    await longValueToggle.click();

    const nextDiffButton = page.locator('#kus-diff-lite [data-kus-dl-nav="next"]');
    assert.equal(await nextDiffButton.count(), 1, 'after: 次の差分ナビゲーションが見つかりません');
    await nextDiffButton.click();
    await page.waitForFunction(() => {
      const active = document.activeElement;
      return !!active?.matches?.('#kus-diff-lite [data-kus-dl-row-key][aria-current="true"]');
    }, null, { timeout: 5000 });
    const focusedDiff = await page.evaluate(() => ({
      current: document.querySelectorAll('#kus-diff-lite [data-kus-dl-row-key][aria-current="true"]').length,
      activeIsRow: document.activeElement?.hasAttribute('data-kus-dl-row-key') || false,
      counter: document.querySelector('#kus-diff-lite [role="status"][aria-label*="件目"]')?.getAttribute('aria-label') || ''
    }));
    assert.equal(focusedDiff.current, 1, 'after: 現在差分が1行に絞られていません');
    assert.equal(focusedDiff.activeIsRow, true, 'after: 差分移動後に行へ実フォーカスされていません');
    assert.match(focusedDiff.counter, /^1 \/ 全\d+件目/, 'after: 差分位置カウンタが更新されていません');

    assert.equal((await page.locator('#kus-diff-lite [data-kus-dl-sections="collapse"]').textContent()).trim(), 'セクションを閉じる',
      'after: セクションの開閉ボタンが行の開閉と紛れる名前のままです');
    assert.equal((await page.locator('#kus-diff-lite [data-kus-dl-sections="expand"]').textContent()).trim(), 'セクションを開く',
      'after: セクションの開閉ボタンが行の開閉と紛れる名前のままです');
    await page.locator('#kus-diff-lite [data-kus-dl-sections="collapse"]').click();
    assert.equal(await page.locator('#kus-diff-lite details[data-kus-dl-section-key][open]').count(), 0, 'after: 全セクションを折りたためません');
    await page.waitForFunction(() => document.activeElement?.getAttribute('data-kus-dl-sections') === 'collapse', null, { timeout: 5000 });
    await page.keyboard.press('j');
    await page.waitForFunction(() => /^2 \/ 全\d+件目/.test(document.querySelector('#kus-diff-lite [role="status"][aria-label*="件目"]')?.getAttribute('aria-label') || ''), null, { timeout: 5000 });
    assert.ok(await page.locator('#kus-diff-lite details[data-kus-dl-section-key][open]').count() >= 1, 'after: 差分移動先のセクションが自動展開されません');

    await page.locator('#kus-diff-lite [data-kus-dl-sections="expand"]').click();
    const currentIgnore = page.locator('#kus-diff-lite [data-kus-dl-ignore-path]:visible').first();
    const ignoredPath = await currentIgnore.getAttribute('data-kus-dl-ignore-path');
    assert.ok(ignoredPath, 'after: 安定パスを持つ差分に無視操作がありません');
    await currentIgnore.click();
    const ignoreTextarea = page.locator('#kus-diff-lite textarea[placeholder*="完全パス"],#kus-diff-lite textarea[aria-label*="無視"]').first();
    assert.ok((await ignoreTextarea.inputValue()).includes(ignoredPath || ''), 'after: 行の完全パスが無視ルールへ追加されません');

    await page.locator('#kus-diff-lite [data-kus-dl-row-mode="list"]').click();
    // J/K の移動は行を自動では開かない
    await page.keyboard.press('j');
    await page.waitForFunction(() => !!document.querySelector('#kus-diff-lite [data-kus-dl-row-key][aria-current="true"]'), null, { timeout: 5000 });
    assert.equal(await page.locator('#kus-diff-lite [data-kus-dl-row-key][aria-current="true"] [data-kus-dl-row-toggle]').getAttribute('aria-expanded'), 'false',
      'after: J/K の移動で行の値が自動で開きます');
    responsive = await captureResponsivePanelMatrix(page, outDir);

    const density = page.locator('#kus-diff-lite select[aria-label="差分一覧の表示密度"]');
    await density.selectOption('comfortable');
    assert.equal(await density.inputValue(), 'comfortable', 'after: 表示密度の選択が反映されません');
    const layout = page.locator('#kus-diff-lite select[aria-label="差分一覧の比較レイアウト"]');
    await layout.selectOption('stacked');
    assert.equal(await layout.inputValue(), 'stacked', 'after: 上下比較レイアウトの選択が反映されません');
    const rowModeSelect = page.locator('#kus-diff-lite select[aria-label="差分の表示方法"]');
    const lineDiffToggle = page.locator('#kus-diff-lite label').filter({ hasText: /^行単位の差分/ }).locator('input[type="checkbox"]');
    assert.equal(await lineDiffToggle.isChecked(), true, 'after: 「行単位の差分」の既定がオンではありません');
    await rowModeSelect.selectOption('detail');
    await lineDiffToggle.uncheck();
    assert.equal(await page.locator('#kus-diff-lite [data-kus-dl-row-mode="detail"]').getAttribute('aria-pressed'), 'true',
      'after: 表示方法の選択が確認バーのボタンに同期されません');

    await openDetailsDialog(page);
    const profileName = page.locator('#kus-diff-lite input[aria-label="比較条件プロファイル名"]');
    await profileName.fill('レビュー用');
    const profileDownloadPromise = page.waitForEvent('download', { timeout: 10000 });
    await page.locator('#kus-diff-lite [data-kus-dl-profile="save"]').click();
    const profileDownload = await profileDownloadPromise;
    await closeDetailsDialog(page);
    const profileFile = path.join(outDir, 'after-comparison-profile.json');
    await profileDownload.saveAs(profileFile);
    const profilePayload = JSON.parse(fs.readFileSync(profileFile, 'utf8'));
    assert.equal(profilePayload.kind, 'kintone-diff-comparison-profile', 'after: 比較条件プロファイル種別が不正です');
    assert.equal(profilePayload.name, 'レビュー用', 'after: 比較条件名が保存されません');
    assert.equal(profilePayload.display.density, 'comfortable', 'after: 表示密度がプロファイルへ保存されません');
    assert.equal(profilePayload.display.layout, 'stacked', 'after: 比較レイアウトがプロファイルへ保存されません');
    assert.equal(profilePayload.display.rowMode, 'detail', 'after: 差分の表示方法がプロファイルへ保存されません');
    assert.equal(profilePayload.display.lineDiff, false, 'after: 行単位の差分の設定がプロファイルへ保存されません');
    assert.equal(profilePayload.version, 1, 'after: 表示項目の追加で比較条件の version を変えてはいけません');
    assert.equal(Object.prototype.hasOwnProperty.call(profilePayload, 'source'), false, 'after: 比較条件に比較元情報が混入しています');
    assert.equal(containsObjectKey(profilePayload, new Set(['appId', 'guestId', 'source', 'target', 'sourceBundle', 'targetBundle', 'sections', 'rows'])), false, 'after: 比較条件にアプリ・設定情報が混入しています');
    profile = { suggestedFilename: profileDownload.suggestedFilename(), file: path.basename(profileFile) };

    const outputDisclosure = page.locator('#kus-diff-lite [data-kus-dl-step="export"] details').first();
    if ((await outputDisclosure.count()) && !(await outputDisclosure.getAttribute('open'))) {
      await outputDisclosure.locator('summary').click();
    }
    // 出力の補足説明は見出しの「?」の吹き出しにあり、開くまでは表面に出さない
    const outputHelp = page.getByRole('button', { name: '「出力」の説明を表示' });
    const outputNotes = [/AI向け Markdown は、比較方向・条件・取得の完全性/, /「社内用」の HTML はフィールド詳細や反映 JSON も収録するため/, /HTML は人が確認するレビュー用で/];
    for (const note of outputNotes) {
      assert.equal(await page.getByText(note).isVisible(), false, `after: 出力の補足説明が「?」を開く前から表面に出ています: ${note}`);
    }
    await outputHelp.click();
    for (const note of outputNotes) {
      assert.equal(await page.getByText(note).isVisible(), true, `after: 出力の補足説明が「?」から読めません: ${note}`);
    }
    await outputHelp.click();
    const xlsxButton = page.locator('#kus-diff-lite [data-kus-dl-export="xlsx"]');
    assert.equal(await xlsxButton.count(), 1, 'after: Excel保存ボタンが見つかりません');
    assert.equal(await xlsxButton.isEnabled(), true, 'after: 比較完了後もExcel保存ボタンが無効です');
    const exportRange = page.locator('#kus-diff-lite select[aria-label="ファイルへ出力する差分の範囲"]');
    await exportRange.selectOption('filtered');
    await typeFilter.selectOption('changed');
    const filteredRows = await page.locator('#kus-diff-lite [data-kus-dl-row-key]').count();
    assert.ok(filteredRows > 0 && filteredRows < panelDom.resultRows, 'after: 完了CTAの全件出力を検証する絞り込み状態を作れません');
    const completionXlsxDownloadPromise = page.waitForEvent('download', { timeout: 30000 });
    await completionXlsx.click();
    const completionXlsxDownload = await completionXlsxDownloadPromise;
    const completionXlsxFile = path.join(outDir, 'after-diff-list-completion-full.xlsx');
    await completionXlsxDownload.saveAs(completionXlsxFile);
    await page.waitForFunction(total => [...document.querySelectorAll('#kus-diff-lite [data-tone]')]
      .some((element) => /Excel/.test(element.textContent || '') && (element.textContent || '').includes(`全差分 / ${total}件`)), panelDom.resultRows, { timeout: 10000 });
    assert.equal(await exportRange.inputValue(), 'filtered', 'after: 完了CTAが利用者の出力範囲選択を書き換えました');
    await xlsxButton.waitFor({ state: 'visible' });
    await page.waitForFunction(() => !document.querySelector('#kus-diff-lite [data-kus-dl-export="xlsx"]')?.hasAttribute('disabled'), null, { timeout: 10000 });
    const markdownButton = page.locator('#kus-diff-lite [data-kus-dl-export="md"]');
    assert.equal(await markdownButton.count(), 1, 'after: Markdown保存ボタンが見つかりません');
    assert.equal(await markdownButton.isEnabled(), true, 'after: 比較完了後もMarkdown保存ボタンが無効です');
    const markdownFilteredDownloadPromise = page.waitForEvent('download', { timeout: 30000 });
    await markdownButton.click();
    const markdownFilteredDownload = await markdownFilteredDownloadPromise;
    const markdownFilteredFile = path.join(outDir, 'after-diff-list-filtered.md');
    await markdownFilteredDownload.saveAs(markdownFilteredFile);
    const markdownFiltered = fs.readFileSync(markdownFilteredFile, 'utf8');
    assert.match(markdownFilteredDownload.suggestedFilename(), /\.md$/i, 'after: Markdownの拡張子が.mdではありません');
    assert.deepEqual(extractMarkdownAppIds(markdownFiltered), [SOURCE_APP_ID, TARGET_APP_ID],
      'after: Markdownの比較元・比較先App IDが不正です');
    assert.match(markdownFiltered, /- exportMode:\s*`\s*filtered\s*`/, 'after: Markdownにフィルタ出力のモードがありません');
    assert.match(markdownFiltered, /- exportRange: 表示中（フィルタ適用後）/, 'after: Markdownに出力範囲の記録がありません');
    assert.match(markdownFiltered, /- selectedRealDiffs: [1-9]\d*/, 'after: フィルタで残した実差分件数がMarkdownにありません');
    assert.match(markdownFiltered, /### 参考：比較結果全体/, 'after: フィルタ済みMarkdownに比較結果全体の件数参照がありません');
    await typeFilter.selectOption('');
    await exportRange.selectOption('all');
    const markdownAllDownloadPromise = page.waitForEvent('download', { timeout: 30000 });
    await markdownButton.click();
    const markdownAllDownload = await markdownAllDownloadPromise;
    const markdownAllFile = path.join(outDir, 'after-diff-list.md');
    await markdownAllDownload.saveAs(markdownAllFile);
    const markdownAll = fs.readFileSync(markdownAllFile, 'utf8');
    assert.match(markdownAllDownload.suggestedFilename(), /\.md$/i, 'after: 全件Markdownの拡張子が.mdではありません');
    assert.match(markdownAll, /- exportMode:\s*`\s*all\s*`/, 'after: 全件Markdownの出力モードが不正です');
    const filteredRealDiffs = Number(markdownFiltered.match(/- selectedRealDiffs: (\d+)/)?.[1] || 0);
    const allRealDiffs = Number(markdownAll.match(/- selectedRealDiffs: (\d+)/)?.[1] || 0);
    assert.ok(allRealDiffs > filteredRealDiffs, 'after: 全件Markdownの実差分件数がフィルタ済み出力を上回りません');
    assert.notEqual(markdownAll, markdownFiltered, 'after: Markdownが出力範囲の変更を反映していません');
    markdown = {
      filtered: { suggestedFilename: markdownFilteredDownload.suggestedFilename(), bytes: Buffer.byteLength(markdownFiltered), file: path.basename(markdownFiltered) },
      all: { suggestedFilename: markdownAllDownload.suggestedFilename(), bytes: Buffer.byteLength(markdownAll), file: path.basename(markdownAllFile) }
    };
    const xlsxDownloadPromise = page.waitForEvent('download', { timeout: 30000 });
    await xlsxButton.click();
    const xlsxDownload = await xlsxDownloadPromise;
    const xlsxFile = path.join(outDir, 'after-diff-list.xlsx');
    await xlsxDownload.saveAs(xlsxFile);
    const xlsxBytes = fs.readFileSync(xlsxFile);
    assert.ok(xlsxBytes.length > 1000, 'after: Excelファイルが小さすぎます');
    assert.equal(xlsxBytes.readUInt32LE(0), 0x04034b50, 'after: ExcelファイルがZIP形式ではありません');
    assert.match(xlsxDownload.suggestedFilename(), /\.xlsx$/i, 'after: Excelの拡張子が.xlsxではありません');
    await page.waitForFunction(() => {
      const status = [...document.querySelectorAll('#kus-diff-lite [data-tone]')]
        .find((element) => /Excel/.test(element.textContent || ''));
      return !!status;
    }, null, { timeout: 10000 });
    xlsx = {
      suggestedFilename: xlsxDownload.suggestedFilename(),
      bytes: xlsxBytes.length,
      file: path.basename(xlsxFile)
    };
    internalReport = await captureInternalReport(page, context, outDir);

    const profileInput = page.locator('#kus-diff-lite input[data-kus-dl-profile-file="load"]');
    assert.equal(await profileInput.count(), 1, 'after: 比較条件プロファイル読込inputが見つかりません');
    await profileInput.setInputFiles(profileFile);
    await page.waitForFunction(() => [...document.querySelectorAll('#kus-diff-lite [data-tone]')]
      .some((element) => /再比較してください/.test(element.textContent || '')), null, { timeout: 10000 });
    assert.equal(await layout.inputValue(), 'stacked', 'after: 比較条件読込で比較レイアウトが復元されません');
    assert.equal(await rowModeSelect.inputValue(), 'detail', 'after: 比較条件読込で差分の表示方法が復元されません');
    assert.equal(await lineDiffToggle.isChecked(), false, 'after: 比較条件読込で行単位の差分の設定が復元されません');
    assert.equal(await page.locator('#kus-diff-lite [data-kus-dl-row-key]').count(), 0, 'after: プロファイル読込後に古い差分結果が残っています');
    assert.equal(await xlsxButton.isDisabled(), true, 'after: プロファイル読込後も古い結果をExcel出力できます');
    assert.deepEqual(errors, [], 'after: 新規レビュー/プロファイル/Excel操作でブラウザエラーが発生しました');
  }

  const reportDom = await captureReport(context, variant, reportFile, outDir);
  await context.close();
  if (variant === 'after') {
    objectiveStates = await captureObjectiveStateScenarios(browser, bundleSource, fixture, outDir);
    browserZoom = await captureBrowserZoomMatrix(browser, bundleSource, fixture, outDir);
    lineDiff = await captureLineDiffScenario(browser, bundleSource, fixture, outDir);
  }
  return {
    hash: bundleHash(bundleSource),
    bytes: Buffer.byteLength(bundleSource),
    downloadSuggestedFilename: download.suggestedFilename(),
    panel: panelDom,
    report: reportDom,
    xlsx,
    markdown,
    profile,
    responsive,
    objectiveStates,
    browserZoom,
    lineDiff,
    internalReport,
    apiCalls,
    errors
  };
}

// 「HTML内容」を社内用（比較設定を含む）にして HTML を再出力し、フィールド単位の「フィールドの設定差分」のダイアログを確かめる。
// 開くと中へ移り、Tab・Shift+Tab が中で回り、開いている間は背面が読み上げ（Chrome のアクセシビリティツリー）に出ない（通知は残る）。
// Esc・閉じる・背景で閉じると、開いたボタンへ戻り、開いている間に付けた inert が残らない
async function captureInternalReport(page, context, outDir) {
  const contentMode = page.locator('#kus-diff-lite select[aria-label="HTMLに含める内容"]');
  assert.equal(await contentMode.count(), 1, 'after: 「HTML内容」の選択が見つかりません');
  await contentMode.selectOption('withCompared');
  const downloadPromise = page.waitForEvent('download', { timeout: 30000 });
  await page.locator('#kus-diff-lite [data-kus-dl-export="html"]').click();
  const download = await downloadPromise;
  const file = path.join(outDir, 'after-report-internal.html');
  await download.saveAs(file);
  await contentMode.selectOption('diffOnly');

  const report = await context.newPage();
  const errors = collectPageErrors(report, 'after-report-internal');
  try {
    await report.setViewportSize({ width: 1440, height: 1000 });
    await report.goto(pathToFileURL(file).href, { waitUntil: 'load' });
    await report.waitForSelector('#main .sec', { timeout: 15000 });
    await report.locator('[data-report-tab="settingsLike"]').click();
    await report.waitForSelector('#settingsLikeRoot [data-field-select]', { timeout: 10000 });
    const dialog = '#fieldDetailModal [role="dialog"]';
    const modalOpen = () => report.evaluate(() => document.getElementById('fieldDetailModal')?.hidden === false);
    const focusInDialog = () => report.evaluate((selector) => !!document.activeElement?.closest?.(selector), dialog);
    const focusedField = () => report.evaluate(() => document.activeElement?.getAttribute('data-field-select') ?? `(${document.activeElement?.tagName || ''})`);
    const inertLeft = () => report.evaluate(() => [...document.querySelectorAll('[inert]')].map((element) => element.id || element.tagName.toLowerCase()));
    const trigger = report.locator('#settingsLikeRoot [data-field-select]').first();
    const code = await trigger.getAttribute('data-field-select');
    const openDetail = async () => {
      await report.locator(`#settingsLikeRoot [data-field-select="${code}"]`).first().focus();
      await report.keyboard.press('Enter');
      await report.waitForFunction(() => document.getElementById('fieldDetailModal')?.hidden === false, null, { timeout: 5000 });
    };
    await openDetail();
    assert.equal(await focusInDialog(), true, 'after: 社内用HTML: フィールドの設定差分を開いても、ダイアログの中へ移りません');
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < 4; i += 1) {
        await report.keyboard.press(key);
        assert.equal(await focusInDialog(), true, `after: 社内用HTML: フィールドの設定差分を開いている間に、${key} でダイアログの外へ移りました`);
      }
    }
    const exposed = await exposedOutside(report, '#fieldDetailModal, #reportToast');
    await report.screenshot({ path: path.join(outDir, 'after-report-internal-field-detail.png'), fullPage: false, animations: 'disabled' });
    assert.deepEqual(exposed, [], `after: 社内用HTML: フィールドの設定差分を開いている間に、背面が読み上げに出ています（${exposed.length} 件: ${exposed.slice(0, 5).join(' / ')}）`);
    const toastLive = await report.evaluate(() => !document.getElementById('reportToast')?.closest('[inert]'));
    assert.equal(toastLive, true, 'after: 社内用HTML: フィールドの設定差分を開いている間に、通知が読み上げに出ません');
    const closeWays = [
      ['Esc', () => report.keyboard.press('Escape')],
      ['閉じる', () => report.locator('#fieldDetailModal [data-modal-close]').click()],
      ['背景', () => report.mouse.click(4, 4)]
    ];
    for (const [how, close] of closeWays) {
      if (!(await modalOpen())) await openDetail();
      await close();
      await report.waitForFunction(() => document.getElementById('fieldDetailModal')?.hidden === true, null, { timeout: 5000 });
      assert.equal(await focusedField(), code, `after: 社内用HTML: フィールドの設定差分を ${how} で閉じたあと、開いたボタンへ戻りません`);
      assert.deepEqual(await inertLeft(), [], `after: 社内用HTML: フィールドの設定差分を ${how} で閉じたあと、背面の inert が残っています`);
    }
    assert.deepEqual(errors, [], 'after: 社内用HTMLでブラウザエラーが発生しました');
    return { file: path.basename(file), field: code, exposedWhileOpen: exposed.length };
  } finally {
    await report.close();
  }
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function writeComparisonIndex(outDir, summary) {
  const json = escapeHtml(JSON.stringify(summary, null, 2));
  const html = `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>差分比較.js before / after</title><style>
body{margin:0;padding:24px;background:#eef2f7;color:#0f172a;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
h1{margin:0 0 8px;font-size:24px}.meta{margin:0 0 20px;color:#475569}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-bottom:22px}
article{min-width:0;padding:14px;border:1px solid #cbd5e1;border-radius:14px;background:#fff;box-shadow:0 8px 24px rgba(15,23,42,.08)}
h2{margin:0 0 10px;font-size:17px}img{display:block;width:100%;height:auto;border:1px solid #e2e8f0;border-radius:8px;background:#fff}
pre{overflow:auto;padding:14px;border-radius:10px;background:#0f172a;color:#e2e8f0;font:12px/1.5 ui-monospace,Consolas,monospace}
@media(max-width:900px){.grid{grid-template-columns:1fr}}
</style></head><body><h1>差分比較.js before / after</h1>
<p class="meta">同じモック kintone API（App ${SOURCE_APP_ID} → App ${TARGET_APP_ID}）で取得・比較した結果です。</p>
<div class="grid"><article><h2>Before: パネル</h2><img src="before-panel.png" alt="変更前パネル"></article><article><h2>After: パネル</h2><img src="after-panel.png" alt="変更後パネル"></article></div>
<div class="grid"><article><h2>Before: HTMLレポート</h2><img src="before-report.png" alt="変更前レポート"></article><article><h2>After: HTMLレポート</h2><img src="after-report.png" alt="変更後レポート"></article></div>
<div class="grid"><article><h2>Before: フィールド単位</h2><img src="before-report-fields.png" alt="変更前フィールド単位"></article><article><h2>After: フィールド単位</h2><img src="after-report-fields.png" alt="変更後フィールド単位"></article></div>
<h2>DOM検証結果</h2><pre>${json}</pre></body></html>`;
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
}

async function launchBrowser(browserName, headed) {
  const options = { headless: !headed };
  if (browserName && browserName !== 'chromium') options.channel = browserName;
  try {
    return await chromium.launch(options);
  } catch (error) {
    if (!options.channel) throw error;
    console.warn(`[harness] browser channel fallback: ${browserName}: ${String(error.message || error).split('\n')[0]}`);
    return chromium.launch({ headless: !headed });
  }
}

async function main() {
  if (hasFlag('--help')) {
    printHelp();
    return;
  }

  const beforeRef = argValue('--before-ref', 'HEAD');
  const beforeFile = argValue('--before-file', '');
  const afterFile = resolveFromRoot(argValue('--after-file', ''), DEFAULT_AFTER);
  const outDir = resolveFromRoot(argValue('--out', ''), DEFAULT_OUT);
  const browserName = argValue('--browser', process.env.KUS_DIFF_BROWSER || 'chrome');
  const headed = hasFlag('--headed');

  const beforeBundle = readBeforeBundle(beforeRef, beforeFile);
  const afterBundle = fs.readFileSync(afterFile, 'utf8');
  assert.ok(beforeBundle.includes('kus-diff-lite'), 'before bundle が差分比較 lite バンドルではありません');
  assert.ok(afterBundle.includes('kus-diff-lite'), 'after bundle が差分比較 lite バンドルではありません。先に npm run build を実行してください');

  fs.mkdirSync(outDir, { recursive: true });
  const beforeHash = bundleHash(beforeBundle);
  const afterHash = bundleHash(afterBundle);
  console.log(`[harness] before ${beforeRef}:${GIT_BUNDLE_PATH} ${beforeHash} (${Buffer.byteLength(beforeBundle)} bytes)`);
  console.log(`[harness] after  ${path.relative(ROOT, afterFile)} ${afterHash} (${Buffer.byteLength(afterBundle)} bytes)`);
  if (beforeHash === afterHash) console.warn('[harness] before / after bundle hashes are identical');

  const browser = await launchBrowser(browserName, headed);
  let summary;
  try {
    const fixture = buildMockFixture();
    const before = await runVariant(browser, 'before', beforeBundle, clone(fixture), outDir);
    const after = await runVariant(browser, 'after', afterBundle, clone(fixture), outDir);
    summary = {
      generatedAt: new Date().toISOString(),
      beforeSource: beforeFile ? path.relative(ROOT, resolveFromRoot(beforeFile)) : `${beforeRef}:${GIT_BUNDLE_PATH}`,
      afterSource: path.relative(ROOT, afterFile),
      fixture: { sourceAppId: SOURCE_APP_ID, targetAppId: TARGET_APP_ID },
      before,
      after
    };
  } finally {
    await browser.close();
  }

  fs.writeFileSync(path.join(outDir, 'diff-lite-comparison.json'), JSON.stringify(summary, null, 2), 'utf8');
  writeComparisonIndex(outDir, summary);
  console.log(`[harness] output: ${outDir}`);
  console.log(`[harness] comparison: ${path.join(outDir, 'index.html')}`);
}

main().catch((error) => {
  console.error(error.stack || error.message || error);
  process.exitCode = 1;
});
