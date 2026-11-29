import { describe, expect, it } from 'vitest';
import {
  bundleToMarkdown,
  buildDiffExportPayload,
  buildDiffHtml,
  buildDiffHtmlHumanOverview,
  buildDiffWarningInfo,
  buildPatchPayload,
  computeDiffHtmlReviewIdentity,
  getDiffExportContentLabel,
  selectDiffHtmlRowsForExport
} from '../../src/diff/export';
import { buildDiffHtmlStandaloneExport } from '../../src/tabs/diff-export-standalone';
import { computeDiffRows } from '../../src/diff/engine';
import { enrichDiffRows } from '../../src/diff/enrich';
import { encodeExactIgnorePathRule } from '../../src/diff/engine';

function extractInlineScript(html: string): string {
  const match = html.match(/<script>([\s\S]*)<\/script>/);
  if (!match) throw new Error('inline report script was not found');
  return match[1];
}

function extractInlineJsonConst(html: string, name: string): any {
  const script = extractInlineScript(html);
  const match = script.match(new RegExp(`\\bconst ${name} = (.+);\\r?\\n`));
  if (!match) throw new Error(`${name} was not found in inline report script`);
  return JSON.parse(match[1]);
}


function buildFieldReflectRequestsFromHtml(
  sourceProperties: Record<string, any>,
  targetProperties: Record<string, any>,
  options: { paths?: string[]; fieldCodes?: string[] } = {}
): any[] {
  const sourceBundle = { appId: '1', sections: { fieldSettings: { properties: sourceProperties } }, meta: {} };
  const targetBundle = { appId: '2', sections: { fieldSettings: { properties: targetProperties } }, meta: {} };
  const comparison = computeDiffRows(sourceBundle, targetBundle, ['fieldSettings'], '');
  const rows = enrichDiffRows(comparison.rows, sourceBundle, targetBundle);
  const html = buildDiffHtml(sourceBundle, targetBundle, rows, ['fieldSettings'], '', {
    exportContentMode: 'withCompared', truncation: null
  });
  const script = extractInlineScript(html);
  const declarations = [
    'REPORT_ROWS', 'FIELD_PROPS_SRC', 'FIELD_PROPS_TGT', 'SECTION_LABEL_MAP', 'REPORT_META', 'TARGET_PREVIEW_API_PREFIX'
  ].map((name) => `const ${name} = ${JSON.stringify(extractInlineJsonConst(html, name))};`).join('\n');
  const functions = [
    'withReflectRequestSafety', 'buildFieldReflectRequests', 'fieldCodeHasActualDiff',
    'relativePathFromRow', 'tokenizePath', 'extractFieldPathInfo', 'jsonEq', 'collectFlatFieldMap'
  ].map((name) => {
    const start = script.indexOf(`  function ${name}(`);
    if (start < 0) throw new Error(`${name} was not found in generated HTML`);
    const end = script.indexOf('\n  function ', start + 1);
    return script.slice(start, end < 0 ? undefined : end);
  }).join('\n');
  const selectedRows = options.fieldCodes
    ? []
    : options.paths ? rows.filter((row) => options.paths!.includes(row.path)) : rows;
  return new Function('fieldRows', 'fieldCodes', `${declarations}
    const FIELD_SECTION_KEY = 'fieldSettings';
    const selectedFieldCodes = new Set(fieldCodes);
    const INCOMPLETE_COMPARISON_WARNINGS = REPORT_META.comparisonWarnings;
    ${functions}
    const FLAT_FIELD_PROPS_SRC = collectFlatFieldMap(FIELD_PROPS_SRC);
    const FLAT_FIELD_PROPS_TGT = collectFlatFieldMap(FIELD_PROPS_TGT);
    const requests = [];
    buildFieldReflectRequests(fieldRows, REPORT_META.target.appId, requests);
    return requests;
  `)(selectedRows, options.fieldCodes || []);
}

const reflectTextField = (code: string, label = code) => ({ code, type: 'SINGLE_LINE_TEXT', label });
const reflectTable = (fields: Record<string, any>) => ({ code: 'T', type: 'SUBTABLE', fields });

describe('diff/html export', () => {
  it('preserves partial comparison issues in warning totals and JSON metadata', () => {
    const partialIssues = [{
      sectionKey: 'customizeSettings',
      section: 'JS/CSS',
      side: 'source',
      message: '一部ファイルは本文比較を省略し、fileKey で比較します',
      files: [{ fileName: 'large.js', fileKey: 'large-key', reason: 'oversize', byteSize: 2 * 1024 * 1024 }]
    }];
    const warning = buildDiffWarningInfo([], [], partialIssues);

    expect(warning).toMatchObject({
      diffCount: 0,
      issueCount: 0,
      partialIssueCount: 1,
      total: 1
    });

    const payload = buildDiffExportPayload({
      sourceBundle: { appId: '1', sections: {} },
      targetBundle: { appId: '2', sections: {} },
      rows: [],
      fetchIssues: [],
      partialIssues
    });

    expect(payload.summary).toMatchObject({
      fetchIssueCount: 0,
      partialIssueCount: 1,
      incompleteComparison: true
    });
    expect(payload.partialIssues).toEqual(partialIssues);
    expect(payload.sectionSummaries).toContainEqual(expect.objectContaining({
      sectionKey: 'customizeSettings',
      partialIssueCount: 1
    }));
  });

  it('redacts identical plugin settings and customize bodies from JSON and HTML exports', () => {
    const rows = [{
      sectionKey: 'pluginSettings', section: 'プラグイン', type: 'same', path: 'pluginSettings',
      left: { plugins: [{ id: 'plugin-1', config: { token: 'PLUGIN_SAME_SECRET' } }] },
      right: { plugins: [{ id: 'plugin-1', config: { token: 'PLUGIN_SAME_SECRET' } }] }
    }, {
      sectionKey: 'customizeSettings', section: 'JS/CSS', type: 'same', path: 'customizeSettings.desktop.js[0].file._body',
      left: 'CUSTOM_SAME_SECRET', right: 'CUSTOM_SAME_SECRET'
    }];
    const sourceBundle = { appId: '1', sections: { pluginSettings: {}, customizeSettings: {} } };
    const targetBundle = { appId: '2', sections: { pluginSettings: {}, customizeSettings: {} } };

    const payload = buildDiffExportPayload({ sourceBundle, targetBundle, rows });
    const html = buildDiffHtml(sourceBundle, targetBundle, rows, ['pluginSettings', 'customizeSettings'], '', {
      fetchIssues: [], truncation: null
    });
    const serializedPayload = JSON.stringify(payload);

    expect(serializedPayload).not.toContain('PLUGIN_SAME_SECRET');
    expect(serializedPayload).not.toContain('CUSTOM_SAME_SECRET');
    expect(serializedPayload).toContain('同一の機密値は安全のため省略しました');
    expect(html).not.toContain('PLUGIN_SAME_SECRET');
    expect(html).not.toContain('CUSTOM_SAME_SECRET');
    expect(html).toContain('同一の機密値は安全のため省略しました');
    expect(html).toContain('機密値を重複収録しないため値を省略しています');
  });

  it('emits syntactically valid inline script for the standalone report', () => {
    const sourceBundle = {
      appId: '1',
      guestId: '',
      preview: false,
      sections: {
        fieldSettings: {
          properties: {
            field_a: { code: 'field_a', label: '旧ラベル', type: 'SINGLE_LINE_TEXT' }
          }
        },
        layoutSettings: { layout: [] }
      },
      meta: { sectionRevisions: { fieldSettings: '1' } }
    };
    const targetBundle = {
      appId: '2',
      guestId: '',
      preview: false,
      sections: {
        fieldSettings: {
          properties: {
            field_a: { code: 'field_a', label: '新ラベル', type: 'SINGLE_LINE_TEXT' }
          }
        },
        layoutSettings: { layout: [] }
      },
      meta: { sectionRevisions: { fieldSettings: '2' } }
    };
    const rows = [{
      _id: 'row-1',
      sectionKey: 'fieldSettings',
      section: 'フィールド',
      type: 'changed',
      path: 'fieldSettings.properties.field_a.label',
      left: '旧ラベル',
      right: '新ラベル',
      severity: 'low'
    }];

    const html = buildDiffHtml(sourceBundle, targetBundle, rows, ['fieldSettings'], '', {});

    expect(() => new Function(extractInlineScript(html))).not.toThrow();
  });

  it('coalesces report search, caches row text, and exposes stable rendering status', () => {
    const bundle = {
      appId: '1', guestId: '', preview: false,
      sections: { appSettings: { name: 'アプリ' } }, meta: {}
    };
    const rows = [{
      _id: 'search-row', sectionKey: 'appSettings', section: 'アプリ設定', type: 'changed',
      path: 'appSettings.name', left: '旧名称', right: '新名称', severity: 'medium'
    }];
    const html = buildDiffHtml(bundle, { ...bundle, appId: '2' }, rows, ['appSettings'], '', {});
    const script = extractInlineScript(html);

    expect(() => new Function(script)).not.toThrow();
    expect(script).toContain('const ROW_SEARCH_TEXT_CACHE = new WeakMap();');
    expect(script).toContain('const REPORT_SEARCH_DEBOUNCE_MS = 150;');
    expect(script).toContain('function rowSearchText(row)');
    expect(script).toContain('ROW_SEARCH_TEXT_CACHE.get(row)');
    expect(script).toContain('ROW_SEARCH_TEXT_CACHE.set(row, text)');
    expect(script).toContain('function scheduleReportSearchRender()');
    expect(script).toContain('reportSearchFrame = window.requestAnimationFrame');
    expect(script).toContain("searchInput.addEventListener('compositionstart'");
    expect(script).toContain("searchInput.addEventListener('compositionend'");
    expect(script).toContain('searchCompositionActive || event.isComposing');
    expect(script).toContain("main.setAttribute('aria-busy', busy ? 'true' : 'false')");
    expect(script).toContain("'件、未確認 ' + viewState.progress.pending + '件'");

    expect(html).toContain('id="reportFilterStatus" class="report-filter-status" role="status" aria-live="polite" aria-atomic="true"');
    expect(html).toContain('id="main" aria-busy="false"');
    expect(html.indexOf('id="reportFilterStatus"')).toBeLessThan(html.indexOf('id="main"'));
    expect(html).toContain('@supports (content-visibility:auto)');
    expect(html).toContain('.drow,.fj-block,.fc-card{content-visibility:auto;contain-intrinsic-size:auto 180px}');
    expect(html).toContain('.drow[aria-current="true"]');
    expect(html).toContain('.fc-card:focus-within{content-visibility:visible}');
  });

  it('exposes objective review facts and the comparison controls without judgment labels', () => {
    const sourceBundle = {
      appId: '1', guestId: '', preview: false,
      sections: { fieldSettings: { properties: {} }, layoutSettings: { layout: [] } },
      meta: { sectionRevisions: { fieldSettings: '1' } }
    };
    const targetBundle = {
      appId: '2', guestId: '', preview: false,
      sections: { fieldSettings: { properties: {} }, layoutSettings: { layout: [] } },
      meta: { sectionRevisions: { fieldSettings: '2' } }
    };
    const html = buildDiffHtml(sourceBundle, targetBundle, [], ['fieldSettings'], '', {});

    // 人が判断できるよう、存在状況と差分内容だけを表示し、重要度UIは持たない
    expect(html).toContain('data-report-overview');
    expect(html).toContain('data-comparison-status="complete"');
    expect(html).toContain('data-objective-counts');
    expect(html).toContain('data-row-existence');
    expect(html).toContain('data-row-difference');
    expect(html).not.toContain('data-severity-chip');
    expect(html).not.toContain('id="diffSeveritySel"');
    expect(html).not.toContain('data-priority-filter');
    expect(html).not.toContain('重要度が高い順（高→中→低）');
    expect(html.indexOf('aria-label="比較方向"')).toBeLessThan(html.indexOf('data-comparison-status='));
    expect(html.indexOf('data-comparison-status=')).toBeLessThan(html.indexOf('data-objective-counts'));
    expect(html.indexOf('data-objective-counts')).toBeLessThan(html.indexOf('data-report-workspace'));

    // 素のJSON比較・確認済み・CSV/MD 出力・確認済み統計を追加
    expect(html).toContain('id="rawJson"');
    expect(html).toContain('id="hideReviewed"');
    expect(html).toContain('id="csvBtn"');
    expect(html).toContain('id="mdBtn"');
    expect(html).toContain('id="stat-reviewed"');

    // 選択差分→反映JSON・比較元/比較先JSON出力・選択統計
    expect(html).toContain('id="reflectJsonBtn"');
    expect(html).toContain('id="reflectJsonCopyBtn"');
    expect(html).toContain('id="srcJsonBtn"');
    expect(html).toContain('id="tgtJsonBtn"');
    expect(html).toContain('id="stat-selected"');

    // KV差分色付けと関連レコード一覧設定の日本語キーラベル
    const script = extractInlineScript(html);
    expect(html).toContain('tr.kv-add>td');
    expect(script).toContain('SETTING_KEY_LABELS');
    expect(script).toContain('renderSettingKvTable');

    // 英語見出しの日本語化
    expect(html).not.toContain('Visual Diff / Settings Review');
    expect(html).not.toContain('Kintone Settings Diff');
    expect(html).not.toContain('Field Detail Popup');
  });

  it('summarizes bounded section changes without counting display-only expansion rows', () => {
    const sourceBundle = {
      appId: '1',
      sections: {
        fieldSettings: { properties: { customer_name: { code: 'customer_name', label: '顧客名', type: 'SINGLE_LINE_TEXT' } } }
      }
    };
    const targetBundle = {
      appId: '2',
      sections: {
        fieldSettings: { properties: { customer_name: { code: 'customer_name', label: '顧客氏名', type: 'SINGLE_LINE_TEXT' } } }
      }
    };
    const rows = [
      {
        sectionKey: 'fieldSettings', section: 'フィールド', type: 'changed',
        path: 'fieldSettings.properties.customer_name.label', left: '旧値', right: '新値'
      },
      {
        sectionKey: 'fieldSettings', section: 'フィールド', type: 'added', _displayOnly: true,
        path: 'fieldSettings.properties.customer_name.fields.child', left: undefined, right: { label: '展開行' }
      },
      {
        sectionKey: 'viewSettings', section: '一覧', type: 'changed', moved: true,
        path: 'viewSettings.views.一覧.index', left: '0', right: '1',
        entityKind: 'view', entityLabel: '一覧', entityPropLabel: '表示順'
      },
      {
        sectionKey: 'fieldSettings', section: 'フィールド', type: 'same',
        path: 'fieldSettings.properties.customer_name.type', left: 'TEXT', right: 'TEXT'
      }
    ];

    const overview = buildDiffHtmlHumanOverview(rows, {
      sourceBundle,
      targetBundle,
      exampleRows: rows
    });

    expect(overview).toMatchObject({
      diffCount: 2,
      added: 0,
      removed: 0,
      changed: 1,
      moved: 1,
      same: 1
    });
    expect(overview.sections).toHaveLength(2);
    expect(overview.sections[0]).toMatchObject({
      sectionKey: 'fieldSettings',
      diffCount: 1,
      changed: 1,
      renderedDiffCount: 1
    });
    expect(overview.sections[0].examples[0]).toMatchObject({
      label: '顧客名 / フィールド名',
      kindLabel: '内容変更'
    });
    expect(JSON.stringify(overview)).not.toContain('旧値');
    expect(JSON.stringify(overview)).not.toContain('新値');

    const html = buildDiffHtml(sourceBundle, targetBundle, rows, ['fieldSettings', 'viewSettings'], '', {
      exportContentMode: 'diffOnly',
      exportMode: 'filtered',
      exportLabel: '表示中'
    });
    expect(html).toContain('data-diff-human-overview');
    expect(html).toContain('data-overview-section="fieldSettings"');
    expect(html).toContain('件数は設定・プロパティの差分行です');
    expect(html).toContain('表示中の出力範囲のみです');
    expect(html).not.toContain('data-overview-section-key="undefined"');
    expect(() => new Function(extractInlineScript(html))).not.toThrow();
  });

  it('bounds the first section overview cards and discloses the remainder', () => {
    const sections = ['appSettings', 'fieldSettings', 'layoutSettings', 'viewSettings', 'reportSettings', 'processSettings', 'pluginSettings'];
    const rows = sections.map((sectionKey, index) => ({
      sectionKey,
      section: sectionKey,
      type: 'changed',
      path: `${sectionKey}.example`,
      left: `old-${index}`,
      right: `new-${index}`
    }));
    const bundle = { appId: '1', sections: {} };
    const html = buildDiffHtml(bundle, { ...bundle, appId: '2' }, rows, sections, '', {});

    expect(html).toContain('class="diff-human-overview-more"');
    expect(html).toContain('残り 3セクションを表示');
    expect(html).toContain('data-overview-section-key="appSettings"');
    expect(html).toContain('data-overview-section-key="pluginSettings"');
  });

  it('keeps objective section/type filtering and sticky focus treatment explicit in the generated report', () => {
    const bundle = {
      appId: '1', guestId: '', preview: false,
      sections: { fieldSettings: { properties: {} } }, meta: {}
    };
    const rows = [{
      _id: 'high-row', sectionKey: 'fieldSettings', section: 'フィールド', type: 'changed',
      path: 'fieldSettings.properties.critical.required', left: false, right: true, severity: 'high',
      impactCount: 1,
      impactRefs: [{ section: '一覧', kind: '表示項目', label: '重要項目一覧', path: 'viewSettings.views.list.fields' }]
    }, {
      _id: 'medium-row', sectionKey: 'fieldSettings', section: 'フィールド', type: 'changed',
      path: 'fieldSettings.properties.notice.label', left: '旧', right: '新', severity: 'medium'
    }, {
      _id: 'low-row', sectionKey: 'fieldSettings', section: 'フィールド', type: 'changed',
      path: 'fieldSettings.properties.memo.defaultValue', left: '', right: '任意', severity: 'low'
    }];
    const html = buildDiffHtml(bundle, { ...bundle, appId: '2' }, rows, ['fieldSettings'], '', {});
    const script = extractInlineScript(html);

    expect(() => new Function(script)).not.toThrow();
    expect(script).toContain("let sectionFilterValue = 'all';");
    expect(script).toContain('function sectionFilterMatches(row)');
    expect(script).toContain('filterBaseRows.filter(sectionFilterMatches).filter(typeFilterMatches)');
    expect(script).toContain('function renderRowFacts(row)');
    expect(script).toContain('data-row-existence');
    expect(script).toContain('data-row-difference');
    expect(script).toContain('関連している設定 ');
    expect(script).toContain('row.impactRefs || []');
    expect(script).not.toContain('row.impactSummary ||');
    expect(script).not.toContain('severityFilterValue');
    expect(script).not.toContain('severityRank(');
    expect(script).not.toContain('data-severity=');
    expect(script).not.toContain('data-priority-filter');
    expect(script).toContain("style.setProperty('--diff-toolbar-offset', offset + 'px')");
    expect(html).toContain('.sec-head{position:sticky;top:var(--diff-toolbar-offset)');
    expect(html).toContain('scroll-margin-top:calc(var(--diff-toolbar-offset) + 12px)');
    expect(html).toContain('.drow--focus{position:relative;z-index:1;opacity:1');
    expect(html).toContain('.drow--focus .drow-head::before{content:"現在"');
  });

  it('builds a review-first responsive hierarchy without exposing raw paths as the primary title', () => {
    const sourceBundle = {
      appId: '1', guestId: '', preview: false,
      sections: { appSettings: { name: '旧アプリ', description: '旧説明' } }, meta: {}
    };
    const targetBundle = {
      appId: '2', guestId: '', preview: false,
      sections: { appSettings: { name: '新アプリ', description: '新説明' } }, meta: {}
    };
    const rows = [{
      _id: 'description', sectionKey: 'appSettings', section: 'アプリ設定', type: 'changed',
      path: 'appSettings.description', left: '旧説明', right: '新説明', severity: 'high'
    }, {
      _id: 'name', sectionKey: 'appSettings', section: 'アプリ設定', type: 'changed',
      path: 'appSettings.name', left: '旧アプリ', right: '新アプリ', severity: 'medium'
    }, {
      _id: 'long', sectionKey: 'appSettings', section: 'アプリ設定', type: 'changed',
      path: 'appSettings.longText', left: 'a'.repeat(1500), right: 'b'.repeat(1500), severity: 'low'
    }];
    const html = buildDiffHtml(sourceBundle, targetBundle, rows, ['appSettings'], '', {});
    const script = extractInlineScript(html);

    expect(() => new Function(script)).not.toThrow();
    expect(script).toContain('"_reportDisplayTitle":"説明"');
    expect(script).toContain('id="reviewQueueHost"');
    expect(script).toContain('aria-labelledby="reviewQueueTitle"');
    expect(script).toContain('未確認の差分を上から確認できます');
    expect(script).not.toContain('data-priority-filter');
    expect(script).toContain('data-clear-filter');
    expect(script).toContain('一覧条件をすべて解除');
    expect(script).toContain('class="path-tech"');
    expect(script).not.toContain('class="drow-title" title=');
    expect(script).toContain('renderInlineLane(\'source\', \'del\'');
    expect(script).toContain('renderDuoLaneHeader(\'source\', \'比較元\')');
    expect(script).toContain('長い設定値を表示');
    expect(script).toContain('requestAnimationFrame(() => document.getElementById(\'diffSectionSel\')?.focus())');
    expect(script).toContain('requestAnimationFrame(() => document.getElementById(\'diffSortSel\')?.focus())');
    expect(script).toContain('const focusType = typeFilterValue;');
    expect(html).toContain('id="mobileSidebarToggle"');
    expect(html).toContain('aria-controls="sidebarPanels"');
    expect(html).toContain('@media (max-width:768px)');
    expect(html).toContain('@media (max-width:560px)');
    expect(html).toContain('.long-value>summary:focus-visible');
  });

  it('uses structured comparison cards and an accessible fixed mobile filter drawer', () => {
    const sourceBundle = {
      appId: '101', guestId: '', preview: false,
      sections: { appSettings: { name: '比較元アプリ' } }, meta: {}
    };
    const targetBundle = {
      appId: '202', guestId: '', preview: false,
      sections: { appSettings: { name: '比較先アプリ' } }, meta: {}
    };
    const html = buildDiffHtml(sourceBundle, targetBundle, [], ['appSettings'], '', {});
    const script = extractInlineScript(html);

    expect(() => new Function(script)).not.toThrow();
    expect(html).toContain('data-report-overview');
    expect(html).toContain('data-report-workspace');
    expect(html).toContain('data-review-workspace');
    expect(html).toContain('class="topbar-eyebrow-row"');
    expect(html).toContain('class="topbar-app-card topbar-app-card--source"');
    expect(html).toContain('class="topbar-app-card topbar-app-card--target"');
    expect(html).toContain('class="topbar-app-eyebrow">比較元</span>');
    expect(html).toContain('class="topbar-app-eyebrow">比較先</span>');
    expect(html).not.toContain('class="topbar-apps"');
    expect(html).toContain('.topbar-eyebrow-row{display:flex;align-items:center;justify-content:space-between');
    expect(html).toContain('.header-badge{display:inline-flex;align-items:center;gap:6px;flex:0 0 auto;white-space:nowrap;writing-mode:horizontal-tb');
    expect(html).toContain('.report-hero .topbar-compare{grid-template-columns:1fr;gap:6px}');
    expect(html).toContain('.report-hero .topbar-arrow{height:16px;transform:rotate(90deg)}');

    expect(html).toContain('id="sidebarBackdrop"');
    expect(html).toContain('id="sidebarDrawerClose"');
    expect(html).toContain('.sidebar-panels{display:none;position:fixed;top:0;right:0;bottom:0');
    expect(script).toContain("panel.setAttribute('role', 'dialog')");
    expect(script).toContain("panel.setAttribute('aria-modal', 'true')");
    // 開いている間は、本文だけでなく見出しなど引き出しの外をすべて inert にする（背景の幕は除く）
    expect(script).toContain('mobileSidebarInert = mobileSidebarBackground(panel, backdrop)');
    expect(script).toContain("element !== node && element !== backdrop && element.tagName !== 'SCRIPT'");
    expect(script).toContain("mobileSidebarInert.forEach((element) => element.setAttribute('inert', ''))");
    expect(script).toContain("document.body.classList.add('sidebar-drawer-open')");
    expect(html).toContain('body.sidebar-drawer-open .report-toast{display:none}');
    expect(html).toContain('id="reportToast" class="report-toast" role="status"');
    expect(html).toContain('.review-progress-note,.review-queue-samples{display:none}');
    expect(script).toContain("if (e.key === 'Escape')");
    expect(script).toContain('mobileSidebarReturnFocus.focus()');
  });

  it('keeps review progress, zero-result recovery, density and focused review in one workflow', () => {
    const bundle = {
      appId: '1', guestId: '', preview: false,
      sections: { appSettings: { name: '旧アプリ', description: '旧説明' } }, meta: {}
    };
    const rows = [{
      _id: 'high-row', sectionKey: 'appSettings', section: 'アプリ設定', type: 'changed',
      path: 'appSettings.name', left: '旧アプリ', right: '新アプリ', severity: 'high'
    }, {
      _id: 'medium-row', sectionKey: 'appSettings', section: 'アプリ設定', type: 'changed',
      path: 'appSettings.description', left: '旧説明', right: '新説明', severity: 'medium'
    }];
    const html = buildDiffHtml(bundle, { ...bundle, appId: '2' }, rows, ['appSettings'], '', {});
    const script = extractInlineScript(html);

    expect(() => new Function(script)).not.toThrow();
    expect(html).toContain('id="sidebarReviewProgressBar"');
    expect(html).toContain('role="progressbar" aria-label="レビュー進捗"');
    expect(script).toContain('function reviewProgressOf(rows)');
    expect(script).toContain('const sectionReviewProgress = new Map()');
    expect(script).toContain('class="sec-review-progress');
    expect(script).toContain("確認済み ' + progress.reviewed + '件 / 全 ' + progress.total + '件");
    expect(script).toContain('data-review-next');
    expect(script).toContain('確認して次へ');
    expect(html).toContain('未確認レビューを開始（2件）');
    expect(script).toContain('class="focus-context"');
    expect(script).toContain('id="focusContextPosition"');
    expect(script).toContain("focusPosition.textContent = (currentIndex >= 0 ? currentIndex + 1 : 0)");
    expect(html).toContain('レビュー状態を引き継ぐ');
    expect(script).not.toContain('class="review-queue-actions"');
    expect(script).toContain('function reviewAndMoveNext(key)');
    expect(script).toContain('fieldJsonParts.groups.map((group) => group.reviewRow)');
    expect(script).toContain('rowLookup.set(reviewKey, reviewRow)');
    expect(script).toContain("document.querySelectorAll('#main [data-diff-row-key]')");
    expect(script).toContain("'<span class=\"row-display-only\"");
    expect(script).toContain("String(e.key || '').toLowerCase() === 'r'");
    expect(script).toContain('/^(INPUT|TEXTAREA|SELECT|BUTTON|A|SUMMARY)$/');
    expect(script).toContain('e.isComposing || e.repeat || inInteractiveTarget');
    expect(script).toContain('if (!isMobileSidebarOpen()) openMobileSidebar()');
    expect(script).toContain('element.getClientRects().length > 0');
    expect(script).toContain("diffFocusKey = '';");

    expect(script).toContain('function getReportViewState()');
    expect(script).toContain('const visibleRows = filterBaseRows.filter(sectionFilterMatches).filter(typeFilterMatches)');
    expect(script).toContain('id="diffSectionSel"');
    expect(script).toContain('全体 <b>');
    expect(script).toContain('表示中 <b>');
    expect(script).toContain('未確認 <b>');
    expect(script).toContain('この条件に該当する行はありません');
    expect(script).toContain('data-clear-filter="all"');

    expect(script).toContain('data-density-toggle');
    expect(script).toContain('data-focus-mode');
    expect(script).toContain('data-mobile-toolbar-toggle');
    expect(html).toContain('body.mobile-toolbar-expanded .diff-toolbar-row--filters{display:grid');
    expect(html).toContain('body.diff-focus-mode .sec:not(:has(.drow--focus)){display:none}');
    expect(html).toContain('body.diff-focus-mode .drow:not(.drow--focus)');
    expect(html).toContain('body.diff-density-compact .drow{padding:8px 11px 9px}');
    expect(html).toContain('.drow--reviewed{opacity:1;background:linear-gradient');
    expect(html).not.toContain('.drow--reviewed{opacity:.62}');
    expect(html).toContain('button:disabled,.btn:disabled,.tchip:disabled');
    expect(script).toContain('比較先のみ');
    expect(script).toContain('比較元のみ');
    expect(script).toContain('内容が異なる');
    expect(script).not.toContain('severityFilterMatches');
  });

  it('saves and atomically restores reviewed rows with deterministic report-bound keys', () => {
    const sourceBundle = {
      appId: '101', guestId: '8', preview: false, fetchedAt: '2026-08-17T01:00:00.000Z',
      sections: { appSettings: { name: '比較元' } }, meta: { revision: '10' }
    };
    const targetBundle = {
      appId: '202', guestId: '8', preview: true, fetchedAt: '2026-08-17T01:00:00.000Z',
      sections: { appSettings: { name: '比較先' } }, meta: { revision: '20' }
    };
    const rows = [{
      _id: 'd0', sectionKey: 'appSettings', section: 'アプリ設定', type: 'changed',
      path: 'appSettings.name', left: '比較元', right: '比較先', severity: 'high'
    }, {
      _id: 'd1', sectionKey: 'appSettings', section: 'アプリ設定', type: 'same',
      path: 'appSettings.description', left: '', right: '', severity: 'low'
    }, {
      _id: 'd2', sectionKey: 'appSettings', section: 'アプリ設定', type: 'changed',
      path: 'appSettings.states.__rename__', left: '旧', right: '新', severity: 'low', _displayOnly: true
    }];

    const first = buildDiffHtml(sourceBundle, targetBundle, rows, ['appSettings'], '', {});
    const regenerated = buildDiffHtml(
      { ...sourceBundle, fetchedAt: '2026-08-18T02:00:00.000Z', meta: { revision: '11' } },
      { ...targetBundle, fetchedAt: '2026-08-18T02:00:00.000Z', meta: { revision: '21' } },
      rows.map((row, index) => ({ ...row, _id: `different-${index}` })),
      ['appSettings'],
      '',
      {}
    );
    const changed = buildDiffHtml(
      sourceBundle,
      targetBundle,
      rows.map((row, index) => index === 0 ? { ...row, right: '別の比較先' } : row),
      ['appSettings'],
      '',
      {}
    );

    const firstMeta = extractInlineJsonConst(first, 'REPORT_META');
    const regeneratedMeta = extractInlineJsonConst(regenerated, 'REPORT_META');
    const changedMeta = extractInlineJsonConst(changed, 'REPORT_META');
    const reportRows = extractInlineJsonConst(first, 'REPORT_ROWS');
    const script = extractInlineScript(first);

    expect(firstMeta.reviewState).toMatchObject({
      kind: 'kintone-diff-review-state',
      version: 1,
      maxBytes: 2 * 1024 * 1024,
      actionableRowCount: 1
    });
    expect(firstMeta.reviewState.fingerprint).toBe(regeneratedMeta.reviewState.fingerprint);
    expect(firstMeta.reviewState.fingerprint).not.toBe(changedMeta.reviewState.fingerprint);
    expect(reportRows[0]._reviewKey).toMatch(/^review-v1-[0-9a-f]{16}-1$/);
    expect(reportRows[0]._reviewKey).not.toContain('d0');
    expect(reportRows[1]._reviewKey).toBeUndefined();
    expect(reportRows[2]._reviewKey).toBeUndefined();

    expect(first).toContain('id="reviewStateSaveBtn"');
    expect(first).toContain('id="reviewStateLoadBtn"');
    expect(first).toContain('id="reviewStateFile" accept="application/json,.json" hidden');
    expect(first).toContain('id="reviewStateStatus"');
    expect(script).toContain('function validateReviewStatePayload(payload)');
    expect(script).toContain("payload.reportFingerprint !== REVIEW_STATE_FINGERPRINT");
    expect(script).toContain('別の差分レポートのレビュー状態なので読み込めません');
    expect(script).toContain('const nextReviewedKeys = validateReviewStatePayload(payload)');
    expect(script.indexOf('const nextReviewedKeys = validateReviewStatePayload(payload)'))
      .toBeLessThan(script.indexOf('reviewedKeys.clear();'));
    expect(script).toContain('Number(file.size || 0) > REVIEW_STATE_MAX_BYTES');
    expect(script).toContain("row.type !== 'same' && !row._displayOnly && row._reviewKey");
    expect(script).toContain("row._reviewKey || row._id");
    expect(script).not.toContain('localStorage');
    expect(script).not.toContain('sessionStorage');
    expect(() => new Function(script)).not.toThrow();
  });

  it('keeps diff-only review identities independent from subjective severity metadata', () => {
    const sourceBundle = { appId: '1', sections: { appSettings: { name: '旧' } } };
    const targetBundle = { appId: '2', sections: { appSettings: { name: '新' } } };
    const row = {
      sectionKey: 'appSettings', section: 'アプリ設定', type: 'changed',
      path: 'appSettings.name', left: '旧', right: '新', severity: 'high'
    };
    const highHtml = buildDiffHtml(sourceBundle, targetBundle, [row], ['appSettings'], '', {
      exportContentMode: 'diffOnly', fetchIssues: [], partialIssues: [], truncation: null
    });
    const lowHtml = buildDiffHtml(sourceBundle, targetBundle, [{ ...row, severity: 'low' }], ['appSettings'], '', {
      exportContentMode: 'diffOnly', fetchIssues: [], partialIssues: [], truncation: null
    });
    const highRows = extractInlineJsonConst(highHtml, 'REPORT_ROWS');
    const lowRows = extractInlineJsonConst(lowHtml, 'REPORT_ROWS');
    const highMeta = extractInlineJsonConst(highHtml, 'REPORT_META');
    const lowMeta = extractInlineJsonConst(lowHtml, 'REPORT_META');

    expect(highRows[0].severity).toBeUndefined();
    expect(lowRows[0].severity).toBeUndefined();
    expect(highRows[0]._reviewKey).toBe(lowRows[0]._reviewKey);
    expect(highMeta.reviewState.fingerprint).toBe(lowMeta.reviewState.fingerprint);
  });

  it('provides keyboard-operable tabs and modal focus management', () => {
    const bundle = {
      appId: '1', guestId: '', preview: false,
      sections: { fieldSettings: { properties: {} } }, meta: {}
    };
    const html = buildDiffHtml(bundle, { ...bundle, appId: '2' }, [], ['fieldSettings'], '', {});
    const script = extractInlineScript(html);

    expect(html).toContain('aria-controls="reportPaneDiff"');
    expect(html).toContain('role="tabpanel" aria-labelledby="reportTabDiff"');
    expect(html).toContain('aria-describedby="fieldDetailModalSub" tabindex="-1"');
    expect(script).toContain("'ArrowLeft', 'ArrowRight', 'Home', 'End'");
    expect(script).toContain("e.key === 'Tab' && detailModalOpen");
    expect(script).toContain('fieldDetailReturnFocus');
    // 開いている間は背面を inert にし（通知 #reportToast は残す）、閉じたら外してから開いたボタン（描き直したら同じフィールドのボタン）へ戻す
    expect(script).toContain('fieldDetailInert = fieldDetailBackground(modal);');
    expect(script).toContain("const keep = document.getElementById('reportToast');");
    expect(script).toContain('setFieldDetailBackgroundInert(false);');
    expect(script).toContain("element.getAttribute('data-field-select') === returnCode");
    expect(() => new Function(script)).not.toThrow();
  });

  it('adds accessible bounded navigation, live position, and responsive side labels', () => {
    const sourceBundle = {
      appId: '1', guestId: '', preview: false,
      sections: {
        fieldSettings: { properties: { field_a: { code: 'field_a', label: '旧', type: 'SINGLE_LINE_TEXT' } } },
        viewSettings: { views: { 一覧: { name: '一覧', type: 'LIST', index: '0' } } }
      },
      meta: {}
    };
    const targetBundle = {
      appId: '2', guestId: '', preview: false,
      sections: {
        fieldSettings: { properties: { field_a: { code: 'field_a', label: '新', type: 'SINGLE_LINE_TEXT' } } },
        viewSettings: { views: { 一覧: { name: '一覧', type: 'LIST', index: '1' } } }
      },
      meta: {}
    };
    const rows = [{
      _id: 'field-row', sectionKey: 'fieldSettings', section: 'フィールド', type: 'changed',
      path: 'fieldSettings.properties.field_a.label', left: '旧', right: '新'
    }, {
      _id: 'view-row', sectionKey: 'viewSettings', section: '一覧', type: 'changed',
      path: 'viewSettings.views.一覧.index', left: '0', right: '1'
    }];
    const html = buildDiffHtml(sourceBundle, targetBundle, rows, ['fieldSettings', 'viewSettings'], '', {});
    const script = extractInlineScript(html);

    expect(() => new Function(script)).not.toThrow();
    expect(script).toContain('id="diffNavPosition"');
    expect(script).toContain('role="status" aria-live="polite" aria-atomic="true"');
    expect(script).toContain('Math.min(diffNavigationTargets.length - 1, Math.max(0, currentIndex + delta))');
    expect(script).toContain("showToast(delta < 0 ? '先頭の差分です' : '末尾の差分です')");
    expect(script).toContain('diffNavigationTargets.length === 0 || atStart || atEnd');
    expect(script).toContain('collapsed.delete(target.sectionKey)');
    expect(script).toContain('active.focus({ preventScroll: true })');
    expect(script).toContain('data-diff-row-key');
    expect(script).toContain(`aria-current="' + (focused ? 'true' : 'false') + '"`);
    expect(script).toContain('navigationRows.filter((row) => !row._displayOnly)');
    expect(script).toContain("el.setAttribute('role', 'status')");
    expect(script).toContain("document.createElement('button')");
    expect(html).toContain('data-side-label="比較元"');
    expect(html).toContain('data-side-label="比較先"');
    expect(html).toContain('@media (prefers-reduced-motion:reduce)');
  });

  it('forces light disclosure and completeness panels when printing from dark mode', () => {
    const source = { appId: '1', guestId: '', preview: false, sections: {}, meta: {} };
    const target = { appId: '2', guestId: '', preview: false, sections: {}, meta: {} };
    const html = buildDiffHtml(source, target, [], [], '', {});

    expect(html).toContain('@media print');
    expect(html).toContain('body.dark .report-content-disclosure{border-color:#d6b456;border-left-color:#9a6700;background:#fffaf0;color:#5f4300}');
    expect(html).toContain('body.dark .report-content-disclosure--caution{border-color:#e0a06b;border-left-color:#b45309;background:#fff7ed;color:#7c2d12}');
    expect(html).toContain('body.dark .report-completeness--incomplete{border-color:#f0c36a;background:#fffaf0}');
    expect(html).toContain('body.dark .report-completeness--complete{border-color:#9bc8ac;background:#f4fbf6}');
  });

  it('colors differing keys inside the reference-table key/value snapshot', () => {
    const referenceTableSrc = {
      condition: { field: '物件ID', relatedField: '子会社ID' },
      displayFields: ['会社名', '住所'],
      relatedApp: { app: '475', code: '' },
      size: '5',
      sort: 'レコード番号 desc'
    };
    const referenceTableTgt = {
      condition: { field: '保有会社選択', relatedField: '子会社ID' },
      displayFields: ['会社名', '住所'],
      relatedApp: { app: '471', code: '' },
      size: '5',
      sort: '子会社ID asc'
    };
    const mkBundle = (appId: string, referenceTable: any) => ({
      appId, guestId: '', preview: false,
      sections: { fieldSettings: { properties: {
        保有会社情報: { code: '保有会社情報', label: '保有会社情報', type: 'REFERENCE_TABLE', referenceTable }
      } }, layoutSettings: { layout: [] } },
      meta: { sectionRevisions: { fieldSettings: appId } }
    });
    const rows = [{
      _id: 'r1', sectionKey: 'fieldSettings', section: 'フィールド', type: 'changed',
      path: 'fieldSettings.properties.保有会社情報.referenceTable.relatedApp.app',
      left: '475', right: '471', severity: 'low'
    }];
    const html = buildDiffHtml(
      mkBundle('475', referenceTableSrc),
      mkBundle('471', referenceTableTgt),
      rows, ['fieldSettings'], '', {}
    );
    const script = extractInlineScript(html);
    // 埋め込みスクリプトは有効な JS のまま
    expect(() => new Function(script)).not.toThrow();
    // 関連レコード一覧設定のキーは日本語ラベルへ変換される
    expect(script).toContain('参照するアプリ');
    expect(script).toContain('表示するレコードの条件');
  });

  it('embeds both compared bundles and the field-unit JSON compare / reflect helpers', () => {
    const sourceBundle = {
      appId: '1', guestId: '', preview: false,
      sections: {
        fieldSettings: { properties: { field_a: { code: 'field_a', label: '旧', type: 'SINGLE_LINE_TEXT' } } },
        viewSettings: { views: { 一覧: { name: '一覧', type: 'LIST', index: '0' } } }
      },
      meta: { sectionRevisions: { fieldSettings: '1' } }
    };
    const targetBundle = {
      appId: '2', guestId: '', preview: false,
      sections: {
        fieldSettings: { properties: { field_a: { code: 'field_a', label: '新', type: 'SINGLE_LINE_TEXT' } } },
        viewSettings: { views: { 一覧: { name: '一覧', type: 'LIST', index: '1' } } }
      },
      meta: { sectionRevisions: { fieldSettings: '2' } }
    };
    const rows = [{
      _id: 'row-1', sectionKey: 'fieldSettings', section: 'フィールド', type: 'changed',
      path: 'fieldSettings.properties.field_a.label', left: '旧', right: '新', severity: 'low'
    }];
    const html = buildDiffHtml(sourceBundle, targetBundle, rows, ['fieldSettings', 'viewSettings'], '', {});
    const script = extractInlineScript(html);

    expect(() => new Function(script)).not.toThrow();
    // 作成時に利用した両アプリのセクションデータが埋め込まれている
    expect(script).toContain('const SOURCE_SECTIONS');
    expect(script).toContain('const TARGET_SECTIONS');
    // フィールド単位のWinMerge風JSON比較と反映JSONビルダー
    expect(script).toContain('buildFieldJsonGroups');
    expect(script).toContain('renderFieldJsonBlockHtml');
    expect(script).toContain('buildReflectJson');
    expect(script).toContain('const TARGET_PREVIEW_API_PREFIX = "/k/v1/preview";');
    expect(script).toContain("TARGET_PREVIEW_API_PREFIX + '/app/form/fields.json'");
    // フィールド単位ビューにも種別チップの絞り込みがある
    expect(script).toContain('data-field-status-chip');
    // フィールド詳細ポップアップの下部にあった「設定差分」リストは撤去済み
    expect(script).not.toContain('<h3>設定差分</h3>');
  });

  it('keeps raw compared settings out of diffOnly HTML while preserving diff row values', () => {
    const sourceBundle = {
      appId: '1', guestId: '', preview: false,
      sections: {
        fieldSettings: { properties: { field_a: { code: 'field_a', label: 'SOURCE_FIELD_SECRET', type: 'SINGLE_LINE_TEXT' } } },
        layoutSettings: { layout: [{ type: 'ROW', marker: 'SOURCE_LAYOUT_SECRET', fields: [] }] }
      },
      meta: {}
    };
    const targetBundle = {
      appId: '2', guestId: '', preview: false,
      sections: {
        fieldSettings: { properties: { field_a: { code: 'field_a', label: 'TARGET_FIELD_SECRET', type: 'SINGLE_LINE_TEXT' } } },
        layoutSettings: { layout: [{ type: 'ROW', marker: 'TARGET_LAYOUT_SECRET', fields: [] }] }
      },
      meta: {}
    };
    const rows = [{
      _id: 'row-1', sectionKey: 'fieldSettings', section: 'フィールド', type: 'changed',
      path: 'fieldSettings.properties.field_a.label', left: 'ROW_SOURCE_VALUE', right: 'ROW_TARGET_VALUE'
    }, {
      _id: 'same-1', sectionKey: 'fieldSettings', section: 'フィールド', type: 'same',
      path: 'fieldSettings.properties.same_marker', left: 'SAME_ROW_SECRET', right: 'SAME_ROW_SECRET'
    }];

    const safeHtml = buildDiffHtml(sourceBundle, targetBundle, rows, ['fieldSettings', 'layoutSettings'], '', {
      exportContentMode: 'diffOnly',
      exportContentLabel: '差分行のみ（全設定は未収録）'
    });
    const safeScript = extractInlineScript(safeHtml);
    const detailedHtml = buildDiffHtml(sourceBundle, targetBundle, rows, ['fieldSettings', 'layoutSettings'], '', {
      exportContentMode: 'withCompared',
      exportContentLabel: '比較設定込み（取扱注意）'
    });

    expect(getDiffExportContentLabel('diffOnly')).toBe('差分行のみ（全設定は未収録）');
    expect(getDiffExportContentLabel('withCompared')).toBe('比較設定込み（取扱注意）');
    expect(safeHtml).toContain('差分行のみ（全設定は未収録）');
    expect(safeHtml).toContain('全設定スナップショットは収録していません');
    expect(safeHtml).toContain('変更された差分行の比較元・比較先の値は収録しています');
    expect(safeHtml).not.toContain('マスキング');
    expect(safeHtml).toContain('Excelにも同じ差分値が収録され、取得不完全時はエラー等の原文も含まれるため、共有前に内容を確認してください');
    expect(safeHtml).toContain('<div class="report-content-disclosure" data-content-disclosure="diffOnly" role="note"');
    expect(safeHtml).not.toContain('<aside class="report-content-disclosure"');
    expect(safeHtml).toContain('ROW_SOURCE_VALUE');
    expect(safeHtml).toContain('ROW_TARGET_VALUE');
    expect(safeHtml).not.toContain('SOURCE_FIELD_SECRET');
    expect(safeHtml).not.toContain('TARGET_FIELD_SECRET');
    expect(safeHtml).not.toContain('SOURCE_LAYOUT_SECRET');
    expect(safeHtml).not.toContain('TARGET_LAYOUT_SECRET');
    expect(safeHtml).not.toContain('SAME_ROW_SECRET');
    expect(safeScript).toContain('const HAS_COMPARED_CONTENT = false;');
    expect(safeScript).toContain('const FIELD_PROPS_SRC = {};');
    expect(safeScript).toContain('const SOURCE_SECTIONS = {};');
    expect(safeScript).toContain('const LAYOUT_ROWS_SRC = [];');
    expect(safeHtml).not.toContain('id="rawJson"');
    expect(safeHtml).not.toContain('id="reflectJsonBtn"');
    expect(safeHtml).not.toContain('id="reflectJsonCopyBtn"');
    expect(safeHtml).not.toContain('id="srcJsonBtn"');
    expect(safeHtml).not.toContain('id="tgtJsonBtn"');
    expect(safeHtml).not.toContain('出力・反映・比較証跡');
    expect(safeHtml).not.toContain('id="reportTabSettingsLike"');
    expect(safeHtml).not.toContain('id="reportPaneSettingsLike"');
    expect(safeHtml).not.toContain('id="settingsLikeRoot"');
    expect(safeHtml).not.toContain('id="fieldDetailModal"');
    expect(() => new Function(safeScript)).not.toThrow();

    expect(detailedHtml).toContain('取扱注意: 比較設定込み');
    expect(detailedHtml).toContain('比較元の設定値で比較先を上書きする方向です');
    expect(detailedHtml).toContain('SOURCE_FIELD_SECRET');
    expect(detailedHtml).toContain('TARGET_FIELD_SECRET');
    expect(detailedHtml).toContain('SOURCE_LAYOUT_SECRET');
    expect(detailedHtml).toContain('TARGET_LAYOUT_SECRET');
    expect(detailedHtml).toContain('SAME_ROW_SECRET');
    expect(detailedHtml).toContain('id="rawJson"');
    expect(detailedHtml).toContain('id="reflectJsonBtn"');
    expect(detailedHtml).toContain('id="srcJsonBtn"');
    expect(detailedHtml).toContain('id="reportTabSettingsLike"');
    expect(detailedHtml).toContain('id="reportPaneSettingsLike"');
    expect(detailedHtml).toContain('id="settingsLikeRoot"');
    expect(detailedHtml).toContain('id="fieldDetailModal"');
    expect(extractInlineScript(detailedHtml)).toContain('const HAS_COMPARED_CONTENT = true;');
  });

  it('omits subjective row metadata recursively from diffOnly REPORT_ROWS only', () => {
    const sourceBundle = { appId: '1', sections: { appSettings: { name: '旧' } }, meta: {} };
    const targetBundle = { appId: '2', sections: { appSettings: { name: '新' } }, meta: {} };
    const rows = [{
      _id: 'parent', sectionKey: 'appSettings', section: 'アプリ設定', type: 'changed',
      path: 'appSettings.name', left: '旧', right: '新', severity: 'high',
      impactSummary: '主観的な影響説明', impactCount: 1,
      impactRefs: [{ section: '一覧', kind: '表示項目', label: '一覧A', path: 'viewSettings.views.a.fields[0]' }],
      __childRows: [{
        _id: 'child', sectionKey: 'appSettings', section: 'アプリ設定', type: 'changed',
        path: 'appSettings.description', left: '旧説明', right: '新説明', severity: 'medium',
        impactSummary: '子行の影響説明', impactCount: 0, impactRefs: []
      }]
    }];

    const safeRows = extractInlineJsonConst(buildDiffHtml(sourceBundle, targetBundle, rows, ['appSettings'], '', {
      exportContentMode: 'diffOnly'
    }), 'REPORT_ROWS');
    const detailedRows = extractInlineJsonConst(buildDiffHtml(sourceBundle, targetBundle, rows, ['appSettings'], '', {
      exportContentMode: 'withCompared'
    }), 'REPORT_ROWS');

    expect(JSON.stringify(safeRows)).not.toContain('"severity":');
    expect(JSON.stringify(safeRows)).not.toContain('"impactSummary":');
    expect(safeRows[0]).toMatchObject({ impactCount: 1, impactRefs: [expect.objectContaining({ label: '一覧A' })] });
    expect(safeRows[0].__childRows[0]).toMatchObject({ impactCount: 0, impactRefs: [] });
    expect(detailedRows[0]).toMatchObject({ severity: 'high', impactSummary: '主観的な影響説明' });
    expect(detailedRows[0].__childRows[0]).toMatchObject({ severity: 'medium', impactSummary: '子行の影響説明' });
  });

  it('keeps applied ignore and normalization conditions visible in the report metadata', () => {
    const bundle = { appId: '1', sections: { appSettings: { name: '同じ' } }, meta: {} };
    const html = buildDiffHtml(bundle, { ...bundle, appId: '2' }, [], ['appSettings'], 'revision, modifiedAt', {
      exportContentMode: 'diffOnly',
      normalizationState: { viewOrder: true }
    });

    expect(html).toContain('data-applied-ignore');
    expect(html).toContain('比較時の無視キー 2件: revision、modifiedAt');
    expect(html).toContain('data-applied-normalization');
    expect(html).toContain('比較時の正規化 1件: 一覧・グラフ・アクションの並び順');
  });

  it('shows path rules added from result rows as readable text and lets long rules wrap on narrow screens', () => {
    const bundle = { appId: '1', sections: { appSettings: { name: '同じ' } }, meta: {} };
    const rule = encodeExactIgnorePathRule('fieldSettings.properties.顧客名のとても長いフィールドコード.label');
    const html = buildDiffHtml(bundle, { ...bundle, appId: '2' }, [], ['appSettings'], `revision\n${rule}`, {
      exportContentMode: 'diffOnly'
    });

    expect(html).toContain('比較時の無視キー 2件: revision、path:fieldSettings.properties.顧客名のとても長いフィールドコード.label');
    // 画面に出す要約はデコード済み。機械可読な REPORT_META 側の元の規則はそのまま残す。
    expect(html.match(/<span data-applied-ignore>([^<]*)<\/span>/)?.[1]).not.toContain('%');
    expect(html).toMatch(/\.report-meta-line>span\{[^}]*overflow-wrap:anywhere/);
  });

  it('uses state-dependent completeness details and starts the first pending review from a prominent CTA', () => {
    const sourceBundle = { appId: '1', sections: { appSettings: { name: '旧' } }, meta: {} };
    const targetBundle = { appId: '2', sections: { appSettings: { name: '新' } }, meta: {} };
    const rows = [{
      _id: 'name', sectionKey: 'appSettings', section: 'アプリ設定', type: 'changed',
      path: 'appSettings.name', left: '旧', right: '新'
    }];
    const completeHtml = buildDiffHtml(sourceBundle, targetBundle, rows, ['appSettings'], '', {
      exportContentMode: 'withCompared',
      truncation: {
        truncated: true, actualDiffIncomplete: false, diffLimit: 1000, sameLimit: 3000,
        droppedDiff: 0, droppedSame: 1, sections: []
      }
    });
    const incompleteHtml = buildDiffHtml(sourceBundle, targetBundle, rows, ['appSettings'], '', {
      exportContentMode: 'withCompared',
      fetchIssues: [{ sectionKey: 'appSettings', section: 'アプリ設定', side: 'source', message: '403' }]
    });
    const script = extractInlineScript(completeHtml);

    expect(completeHtml).toContain('<details class="report-diagnostics"><summary>取得範囲と収録内容の詳細</summary>');
    expect(completeHtml).not.toContain('確認が必要な取得状況を見る');
    expect(incompleteHtml).toContain('<details class="report-diagnostics" open><summary>未完了の要因を確認</summary>');
    expect(completeHtml).toContain('id="startPendingReviewBtn">未確認レビューを開始（1件）</button>');
    expect(script).toContain('function jumpToFirstPendingReview()');
    expect(script).toContain('isActionableReviewRow(row) && rowHasPendingReview(row)');
    expect(script).toContain('startPendingReviewBtn.onclick = jumpToFirstPendingReview');
  });

  it('adds item-specific action names and non-color character-diff cues', () => {
    const bundle = { appId: '1', sections: { appSettings: { name: '旧' } }, meta: {} };
    const html = buildDiffHtml(bundle, { ...bundle, appId: '2' }, [{
      _id: 'name', sectionKey: 'appSettings', section: 'アプリ設定', type: 'changed',
      path: 'appSettings.name', left: '旧', right: '新'
    }], ['appSettings'], '', { exportContentMode: 'withCompared' });
    const script = extractInlineScript(html);

    expect(script).toContain("rowItemLabel + 'の設定パスをコピー'");
    expect(script).toContain("rowItemLabel + 'の比較元・比較先の値をコピー'");
    expect(script).toContain("rowItemLabel + 'を確認済みにして次へ'");
    expect(script).toContain("fieldItemLabel + 'を反映JSONの対象に選択'");
    expect(script).toContain("String(group.label || group.code) + (group.diffCount ? 'の設定差分を開く' : 'の設定を開く')");
    expect(html).toContain('mark.cadd{background:var(--mark-add);color:#065f46;border-radius:3px;padding:0 2px;text-decoration:underline 2px');
    expect(html).toContain('mark.cdel{background:var(--mark-del);color:#7f1d1d;border-radius:3px;padding:0 2px;text-decoration:line-through 2px');
  });

  it('makes standalone HTML safe by default and forwards an explicit compared-content mode and label', () => {
    const sections = {
      fieldSettings: { properties: { marker: { code: 'marker', label: 'STANDALONE_SECTION_SECRET', type: 'SINGLE_LINE_TEXT' } } }
    };
    const base = {
      rows: [{
        sectionKey: 'fieldSettings', section: 'フィールド', type: 'changed',
        path: 'fieldSettings.properties.marker.label', left: 'OLD_ROW_VALUE', right: 'NEW_ROW_VALUE'
      }],
      fetchIssues: [],
      sourceBundle: { appId: '101', sections, meta: {} },
      targetBundle: { appId: '202', sections, meta: {} },
      scopes: ['fieldSettings'],
      ignoreKeys: '',
      normalizationPresetState: {}
    };

    const safeOutput = buildDiffHtmlStandaloneExport(base);
    const detailedOutput = buildDiffHtmlStandaloneExport({
      ...base,
      exportContentMode: 'withCompared',
      exportContentLabel: '比較設定込み（テスト）'
    });

    expect(safeOutput.html).not.toContain('STANDALONE_SECTION_SECRET');
    expect(safeOutput.html).toContain('差分行のみ（全設定は未収録）');
    expect(detailedOutput.html).toContain('STANDALONE_SECTION_SECRET');
    expect(detailedOutput.html).toContain('比較設定込み（テスト）');
  });

  it('builds a valid evidence report when the comparison has zero differences', () => {
    const sections = { fieldSettings: { properties: {} }, layoutSettings: { layout: [] } };
    const output = buildDiffHtmlStandaloneExport({
      rows: [],
      fetchIssues: [],
      sourceBundle: { appId: '101', guestId: '', preview: false, sections, meta: {} },
      targetBundle: { appId: '202', guestId: '', preview: false, sections, meta: {} },
      scopes: ['fieldSettings'],
      ignoreKeys: '',
      normalizationPresetState: {}
    });

    expect(output.filename).toMatch(/\.html$/);
    expect(output.html).toContain('data-objective-counts');
    expect(output.html).toContain('<span>差分は見つかりませんでした</span><strong>0</strong>');
    expect(output.html).toContain('選択した設定は一致しています');
    expect(output.html).toContain('data-comparison-status="complete"');
    expect(output.html).not.toContain('確認できた差分は0件です');
    expect(output.html).not.toContain('この出力範囲の差分は0件です');
    expect(output.html).toContain('アプリ 101');
    expect(output.html).toContain('アプリ 202');
    expect(() => new Function(extractInlineScript(output.html))).not.toThrow();
  });

  it.each([
    ['設定取得失敗', {
      fetchIssues: [{ sectionKey: 'appSettings', section: 'アプリ設定', side: 'source', message: '403' }],
      partialIssues: [],
      truncation: null
    }],
    ['本文未検証', {
      fetchIssues: [],
      partialIssues: [{ sectionKey: 'customizeSettings', section: 'JS/CSS', side: 'target', message: 'oversize' }],
      truncation: null
    }],
    ['差分検出上限', {
      fetchIssues: [],
      partialIssues: [],
      truncation: {
        truncated: true, diffLimit: 1000,
        sections: [{ sectionKey: 'appSettings', section: 'アプリ設定', scanStatus: 'unscanned', omittedDiffCount: null }]
      }
    }]
  ])('does not claim equality when an incomplete report has zero detected differences: %s', (_label, incompleteOptions) => {
    const bundle = { appId: '101', guestId: '', preview: false, sections: { appSettings: { name: 'アプリ' } }, meta: {} };
    const html = buildDiffHtml(bundle, { ...bundle, appId: '202' }, [], ['appSettings'], '', incompleteOptions);

    expect(html).toContain('data-comparison-status="incomplete"');
    expect(html).toContain('確認できた差分は0件です');
    expect(html).toContain('未取得・未検証の範囲があるため、一致とは判断できません');
    expect(html).not.toContain('<span>差分は見つかりませんでした</span><strong>0</strong>');
    expect(html).not.toContain('選択した設定は一致しています');
    expect(html).not.toContain('この出力範囲の差分は0件です');
  });

  it('distinguishes an empty filtered report from a complete zero-difference comparison', () => {
    const sourceBundle = {
      appId: '101', guestId: '', preview: false,
      sections: { appSettings: { name: '旧アプリ' } }, meta: {}
    };
    const targetBundle = {
      appId: '202', guestId: '', preview: false,
      sections: { appSettings: { name: '新アプリ' } }, meta: {}
    };
    const html = buildDiffHtml(sourceBundle, targetBundle, [], ['appSettings'], '', {
      fetchIssues: [], partialIssues: [], truncation: null, exportMode: 'filtered', exportLabel: '表示中'
    });

    expect(html).toContain('data-comparison-status="complete"');
    expect(extractInlineJsonConst(html, 'REPORT_ROWS')).toEqual([]);
    expect(html).toContain('この出力範囲の差分は0件です');
    expect(html).toContain('全比較結果の一致を意味するものではありません');
    expect(html).not.toContain('<span>差分は見つかりませんでした</span><strong>0</strong>');
    expect(html).not.toContain('選択した設定は一致しています');
    expect(html).not.toContain('確認できた差分は0件です');
  });

  it('keeps pure ordering differences separate from content changes', () => {
    const sections = { layoutSettings: { layout: [] } };
    const output = buildDiffHtmlStandaloneExport({
      rows: [{
        _id: 'moved-only',
        sectionKey: 'layoutSettings',
        section: 'レイアウト設定',
        type: 'changed',
        moved: true,
        path: 'layoutSettings.layout[0]',
        left: { index: 0 },
        right: { index: 1 }
      }],
      fetchIssues: [],
      sourceBundle: { appId: '101', guestId: '', preview: false, sections, meta: {} },
      targetBundle: { appId: '202', guestId: '', preview: false, sections, meta: {} },
      scopes: ['layoutSettings'],
      ignoreKeys: '',
      normalizationPresetState: {}
    });

    expect(output.html).not.toContain('<span>両方に存在・内容が異なる</span><strong>0</strong>');
    expect(output.html).toContain('<span>並び順が異なる</span><strong>1</strong>');
    const script = extractInlineScript(output.html);
    expect(script).toContain("if (typeFilterValue === 'moved') return !!row.moved;");
    expect(script).toContain("if (typeFilterValue === 'changed') return !row.moved");
  });

  it('adds the same-section evidence row when object key insertion order differs', () => {
    const fieldA = { code: 'field_a', label: 'フィールドA', type: 'SINGLE_LINE_TEXT' };
    const fieldB = { code: 'field_b', label: 'フィールドB', type: 'NUMBER' };
    const sourceBundle = {
      appId: '1', guestId: '', preview: false,
      sections: { fieldSettings: { properties: { field_a: fieldA, field_b: fieldB } } },
      meta: {}
    };
    const targetBundle = {
      appId: '2', guestId: '', preview: false,
      sections: { fieldSettings: { properties: { field_b: fieldB, field_a: fieldA } } },
      meta: {}
    };

    const html = buildDiffHtml(sourceBundle, targetBundle, [], ['fieldSettings'], '', {});
    const script = extractInlineScript(html);

    expect(html).toContain('<span>内容は同じ</span><strong>1</strong>');
    expect(html).toContain('id="stat-same">1</b>');
    expect(script).toContain('"_id":"same:fieldSettings"');
  });

  it('uses the completed engine result to preserve same evidence after ignored metadata differences', () => {
    const sourceBundle = {
      appId: '1', guestId: '', preview: false,
      sections: { fieldSettings: { revision: '10', properties: {} } }, meta: {}
    };
    const targetBundle = {
      appId: '2', guestId: '', preview: false,
      sections: { fieldSettings: { revision: '11', properties: {} } }, meta: {}
    };

    const html = buildDiffHtml(sourceBundle, targetBundle, [], ['fieldSettings'], '', {
      fetchIssues: [],
      truncation: null
    });

    expect(html).toContain('id="stat-same">1</b>');
    expect(extractInlineScript(html)).toContain('"_id":"same:fieldSettings"');
  });

  it('does not duplicate internal fetch caches or plugin config in an identical-section report', () => {
    const bodySecret = 'INTERNAL_BODY_SHOULD_NOT_BE_EMBEDDED';
    const pluginSecret = 'INTERNAL_PLUGIN_CONFIG_SHOULD_NOT_BE_EMBEDDED';
    const sections = {
      customizeSettings: {
        scope: 'ALL',
        desktop: {
          js: [{
            type: 'FILE',
            file: { fileKey: 'same-key', name: 'same.js' },
            _bodyText: bodySecret,
            _bodyHash: 'deadbeef',
            _bodyUnavailable: 'oversize'
          }],
          css: []
        },
        mobile: { js: [], css: [] },
        _partial: { kind: 'customizeBody', message: 'internal metadata' }
      },
      pluginSettings: {
        plugins: [{ id: 'plugin-1', _config: { token: pluginSecret } }]
      }
    };
    const sourceBundle = { appId: '1', guestId: '', preview: false, sections, meta: {} };
    const targetBundle = { appId: '2', guestId: '', preview: false, sections: structuredClone(sections), meta: {} };

    const html = buildDiffHtml(
      sourceBundle,
      targetBundle,
      [],
      ['customizeSettings', 'pluginSettings'],
      '',
      { fetchIssues: [], truncation: null }
    );

    expect(html).not.toContain(bodySecret);
    expect(html).not.toContain(pluginSecret);
    expect(html).not.toContain('"_bodyText"');
    expect(html).not.toContain('"_config"');
    expect(html).toContain('"_id":"same:customizeSettings"');
    expect(html).toContain('"_id":"same:pluginSettings"');
  });

  it('sanitizes one-sided supplemental caches without deleting valid underscore-named fields', () => {
    const bodySecret = 'ONE_SIDED_BODY_CACHE_SHOULD_NOT_BE_EMBEDDED';
    const pluginSecret = 'ONE_SIDED_PLUGIN_CACHE_SHOULD_NOT_BE_EMBEDDED';
    const fieldSettings = {
      properties: {
        _body: { code: '_body', label: 'KEEP_BODY_FIELD', type: 'SINGLE_LINE_TEXT' },
        _config: { code: '_config', label: 'KEEP_CONFIG_FIELD', type: 'SINGLE_LINE_TEXT' }
      }
    };
    const customizeSettings = {
      scope: 'ALL',
      desktop: {
        js: [{
          type: 'FILE',
          file: { fileKey: 'kept-file-key', name: 'one-sided.js' },
          _bodyText: bodySecret,
          _bodyHash: 'deadbeef'
        }],
        css: []
      },
      mobile: { js: [], css: [] }
    };
    const pluginSettings = {
      plugins: [{ id: 'kept-plugin-id', _config: { token: pluginSecret } }]
    };
    const sourceBundle = {
      appId: '1', guestId: '', preview: false,
      sections: { fieldSettings }, meta: {}
    };
    const targetBundle = {
      appId: '2', guestId: '', preview: false,
      sections: { fieldSettings: structuredClone(fieldSettings), customizeSettings, pluginSettings }, meta: {}
    };
    const rows = [{
      _id: 'customize-added', sectionKey: 'customizeSettings', section: 'JS/CSS', type: 'added',
      path: 'customizeSettings', left: undefined, right: customizeSettings
    }, {
      _id: 'plugin-added', sectionKey: 'pluginSettings', section: 'プラグイン', type: 'added',
      path: 'pluginSettings', left: undefined, right: pluginSettings
    }];

    const html = buildDiffHtml(
      sourceBundle,
      targetBundle,
      rows,
      ['fieldSettings', 'customizeSettings', 'pluginSettings'],
      '',
      { fetchIssues: [], truncation: null }
    );

    expect(html).not.toContain(bodySecret);
    expect(html).not.toContain(pluginSecret);
    expect(html).toContain('kept-file-key');
    expect(html).toContain('kept-plugin-id');
    expect(html).toContain('KEEP_BODY_FIELD');
    expect(html).toContain('KEEP_CONFIG_FIELD');
    expect(html).toContain('共有先と保管場所を確認してください');
    expect(sourceBundle.sections).not.toHaveProperty('customizeSettings');
    expect(targetBundle.sections.customizeSettings.desktop.js[0]._bodyText).toBe(bodySecret);
    expect(targetBundle.sections.pluginSettings.plugins[0]._config.token).toBe(pluginSecret);
  });

  it('keeps fetch failures in report metadata without leaking the section scratch value', () => {
    const scratchError = 'FIELD_FETCH_SCRATCH_SHOULD_NOT_BE_EMBEDDED';
    const sourceBundle = {
      appId: '1', guestId: '', preview: false,
      sections: { fieldSettings: { _fetchError: scratchError } }, meta: {}
    };
    const targetBundle = {
      appId: '2', guestId: '', preview: false,
      sections: { fieldSettings: { properties: {} } }, meta: {}
    };
    const html = buildDiffHtml(sourceBundle, targetBundle, [], ['fieldSettings'], '', {
      fetchIssues: [{ sectionKey: 'fieldSettings', section: 'フィールド設定', side: 'source', message: 'HTTP 403' }],
      truncation: null
    });

    expect(html).not.toContain(scratchError);
    expect(html).toContain('data-comparison-status="incomplete"');
    expect(html).toContain('この結果だけでは、全差分を断定できません');
    expect(html).toContain('API取得失敗 1件');
    expect(html).toContain('HTTP 403');
    expect(extractInlineScript(html)).toContain('"fetchIssues"');
  });

  it('does not synthesize same evidence for a scope where diff collection was truncated', () => {
    const bundle = {
      appId: '1', guestId: '', preview: false,
      sections: { fieldSettings: { properties: {} } }, meta: {}
    };
    const html = buildDiffHtml(bundle, { ...bundle, appId: '2' }, [], ['fieldSettings'], '', {
      fetchIssues: [],
      truncation: {
        truncated: true,
        diffLimit: 1000,
        sections: [{ sectionKey: 'fieldSettings', section: 'フィールド設定' }]
      }
    });

    expect(html).toContain('id="stat-same">0</b>');
    expect(extractInlineScript(html)).not.toContain('"_id":"same:fieldSettings"');
  });

  it('preserves partial, unscanned, and complete truncation semantics', () => {
    const bundle = {
      appId: '1', guestId: '', preview: false,
      sections: {
        fieldSettings: { properties: {} },
        viewSettings: { views: {} },
        reportSettings: { reports: {} }
      },
      meta: {}
    };
    const html = buildDiffHtml(bundle, { ...bundle, appId: '2' }, [], ['fieldSettings', 'viewSettings', 'reportSettings'], '', {
      fetchIssues: [],
      truncation: {
        truncated: true,
        diffLimit: 1000,
        sections: [
          {
            sectionKey: 'fieldSettings', section: 'フィールド設定', scanned: true,
            partiallyScanned: true, scanStatus: 'partial', droppedDiff: 0, omittedDiffCount: null
          },
          {
            sectionKey: 'viewSettings', section: 'ビュー', scanned: false,
            partiallyScanned: false, scanStatus: 'unscanned', droppedDiff: 0, omittedDiffCount: null
          },
          {
            sectionKey: 'reportSettings', section: 'グラフ', scanned: true,
            partiallyScanned: false, scanStatus: 'complete', droppedDiff: 1, omittedDiffCount: 1
          }
        ]
      }
    });
    const script = extractInlineScript(html);

    expect(html).toContain('部分走査・総件数不明（表示件数は下限）');
    expect(html).toContain('未走査・件数不明');
    expect(html).toContain('走査完了・未収録件数既知: グラフ（1件）');
    expect(html).toContain('ビュー');
    expect(script).toContain('"partiallyScanned":true');
    expect(script).toContain('"scanStatus":"partial"');
    expect(script).toContain('"scanned":false');
    expect(script).toContain('"scanStatus":"unscanned"');
    expect(script).toContain('"omittedDiffCount":null');
    expect(script).toContain('"scanStatus":"complete"');
    expect(script).toContain('"omittedDiffCount":1');
    expect(script).toContain('const DIFF_NAV_RANGE_NOTE = "（部分走査・未走査を含む・総件数不明）";');
    expect(script).toContain("diffNavigationTargets.length + DIFF_NAV_RANGE_NOTE");
  });

  it('does not call an omitted scope identical in a filtered export', () => {
    const sourceBundle = {
      appId: '1', guestId: '', preview: false,
      sections: {
        fieldSettings: { properties: { a: { code: 'a', label: '旧', type: 'SINGLE_LINE_TEXT' } } },
        viewSettings: { views: { 一覧: { name: '一覧', index: '0', type: 'LIST' } } }
      }, meta: {}
    };
    const targetBundle = {
      appId: '2', guestId: '', preview: false,
      sections: {
        fieldSettings: { properties: { a: { code: 'a', label: '新', type: 'SINGLE_LINE_TEXT' } } },
        viewSettings: { views: { 一覧: { name: '一覧', index: '1', type: 'LIST' } } }
      }, meta: {}
    };
    const filteredRows = [{
      _id: 'field-only', sectionKey: 'fieldSettings', section: 'フィールド設定', type: 'changed',
      path: 'fieldSettings.properties.a.label', left: '旧', right: '新'
    }];

    const html = buildDiffHtml(
      sourceBundle,
      targetBundle,
      filteredRows,
      ['fieldSettings', 'viewSettings'],
      '',
      { fetchIssues: [], truncation: null, exportMode: 'filtered', exportLabel: '表示中' }
    );

    const script = extractInlineScript(html);
    expect(script).toContain('"exportMode":"filtered"');
    expect(script).not.toContain('"_id":"same:viewSettings"');
    expect(html).toContain('<span>両方に存在・内容が異なる</span><strong>1</strong>');
  });

  it('makes offline reflect JSON safety, incompleteness, and guest API routing explicit', () => {
    const sourceBundle = {
      appId: '1', guestId: '', preview: false,
      sections: {
        fieldSettings: { properties: {} },
        processSettings: { states: {}, actions: [] }
      },
      meta: {}
    };
    const targetBundle = {
      appId: '2', guestId: '88', preview: true,
      sections: {
        fieldSettings: { properties: { target_only: { code: 'target_only', label: '比較先のみ', type: 'SINGLE_LINE_TEXT' } } },
        processSettings: { enable: true, states: {}, actions: [] }
      },
      meta: {}
    };
    const rows = [{
      _id: 'target-only', sectionKey: 'fieldSettings', section: 'フィールド設定', type: 'added',
      path: 'fieldSettings.properties.target_only', left: undefined,
      right: targetBundle.sections.fieldSettings.properties.target_only
    }, {
      _id: 'display-only', sectionKey: 'processSettings', section: 'プロセス管理', type: 'changed',
      path: 'processSettings.states.__rename__', left: { name: '旧' }, right: { name: '新' }, _displayOnly: true
    }];

    const html = buildDiffHtml(sourceBundle, targetBundle, rows, ['fieldSettings', 'processSettings'], '', {
      fetchIssues: [{ sectionKey: 'appSettings', section: 'アプリ設定', side: 'source', message: '403' }],
      partialIssues: [{ sectionKey: 'customizeSettings', section: 'JS/CSS', side: 'target', message: 'oversize' }],
      truncation: { truncated: true, diffLimit: 1000, sections: [{ sectionKey: 'fieldSettings' }] }
    });
    const script = extractInlineScript(html);

    expect(() => new Function(script)).not.toThrow();
    expect(script).toContain('const TARGET_PREVIEW_API_PREFIX = "/k/guest/88/v1/preview";');
    expect(script).toContain("row.type !== 'same' && !row._displayOnly");
    expect(script).toContain('if (!row || row._displayOnly || row._nonActionable || row.type === \'same\') return;');
    expect(script).toContain('replacesEntireSection');
    expect(script).toContain('destructive');
    expect(script).toContain('warnings: warnings');
    expect(script).toContain('requiresExplicitDeleteOptIn: true');
    expect(script).toContain('const FIELD_REFLECT_BATCH_LIMIT = 100;');
    expect(script).toContain('buildPluginReflectRequests');
    expect(script).toContain('比較元のみのプラグインだけを追加します');
    expect(script).toContain('/^(?:[\\t\\r\\n]|[\\t\\r\\n \\u3000]*[=+\\-@\\uff1d\\uff0b\\uff0d\\uff20])/');
    expect(script).toContain('method: null');
    expect(script).not.toContain("method: 'DELETE', api: TARGET_PREVIEW_API_PREFIX + '/app/form/fields.json'");
    expect(script).toContain('if (sec && sec.enable !== undefined) p.enable = sec.enable;');
    expect(script).not.toContain('enable: !!(sec && sec.enable)');
    expect(script).toContain('"incompleteComparison":true');
    expect(script).toContain('"reflectJsonAvailable":false');
    expect(script).toContain('"partialIssueCount":1');
    expect(script).toContain('if (!CAN_BUILD_REFLECT_JSON) return null;');
    expect(script).toContain('showToast(REFLECT_JSON_BLOCK_REASON);');
    expect(script).toContain("purpose: 'comparisonEvidence'");
    expect(html).toContain('id="reflectJsonBtn" disabled aria-disabled="true"');
    expect(html).toContain('id="reflectJsonCopyBtn" disabled aria-disabled="true"');
    expect(html).toContain('id="srcJsonBtn">比較元JSON</button>');
    expect(html).toContain('id="tgtJsonBtn">比較先JSON</button>');
    expect(html).toContain('比較結果が不完全なため、反映JSONの選択・保存・コピーを無効にしています');
    expect(html).toContain('本文未検証 1件');
  });

  it('プラグインの設定値を含めない設定JSONの未検証を、JS/CSS の本文の未検証として説明しない', () => {
    const sourceBundle = { appId: '1', guestId: '', preview: false, sections: { pluginSettings: { plugins: [] } }, meta: {} };
    const targetBundle = { appId: '1', guestId: '', preview: false, sections: { pluginSettings: { plugins: [] } }, meta: {} };
    const omitted = { sectionKey: 'pluginSettings', section: 'プラグイン(※)', side: 'source', message: 'プラグインの設定値は含めずに保存しています（プラグインの一覧だけです）', files: [] };
    const html = buildDiffHtml(sourceBundle, targetBundle, [], ['pluginSettings'], '', { fetchIssues: [], partialIssues: [omitted], truncation: null });
    const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
    expect(text).toContain('一部未検証 1件');
    expect(text).toContain('プラグインの設定値は含めずに保存しています');
    expect(text).not.toContain('JS/CSS等の本文');
    expect(text).not.toContain('fileKey 等で比較');
    expect(extractInlineScript(html)).not.toContain('JS/CSS等の本文');
    // JS/CSS の本文の未検証は、これまでどおりの文
    const body = { sectionKey: 'customizeSettings', section: 'JS/CSS設定', side: 'target', message: 'oversize' };
    const mixed = buildDiffHtml(sourceBundle, targetBundle, [], ['pluginSettings', 'customizeSettings'], '', { fetchIssues: [], partialIssues: [omitted, body], truncation: null });
    expect(mixed).toContain('本文未検証 1件');
    expect(mixed).toContain('一部未検証 1件');
  });

  it.each([
    ['設定取得失敗', {
      fetchIssues: [{ sectionKey: 'fieldSettings', section: 'フィールド設定', side: 'source', message: '403' }],
      partialIssues: [],
      truncation: null
    }],
    ['本文未検証', {
      fetchIssues: [],
      partialIssues: [{ sectionKey: 'customizeSettings', section: 'JS/CSS', side: 'target', message: 'oversize' }],
      truncation: null
    }],
    ['差分検出上限', {
      fetchIssues: [],
      partialIssues: [],
      truncation: { truncated: true, diffLimit: 1000, sections: [{ sectionKey: 'fieldSettings' }] }
    }]
  ])('blocks reflect JSON for an incomplete withCompared report: %s', (_label, incompleteOptions) => {
    const sourceBundle = {
      appId: '1', guestId: '', preview: false,
      sections: { fieldSettings: { properties: { a: { code: 'a', label: '旧', type: 'SINGLE_LINE_TEXT' } } } },
      meta: {}
    };
    const targetBundle = {
      appId: '2', guestId: '', preview: false,
      sections: { fieldSettings: { properties: { a: { code: 'a', label: '新', type: 'SINGLE_LINE_TEXT' } } } },
      meta: {}
    };
    const rows = [{
      _id: 'field-a-label', sectionKey: 'fieldSettings', section: 'フィールド設定', type: 'changed',
      path: 'fieldSettings.properties.a.label', left: '旧', right: '新'
    }];

    const html = buildDiffHtml(sourceBundle, targetBundle, rows, ['fieldSettings'], '', {
      ...incompleteOptions,
      exportContentMode: 'withCompared'
    });
    const script = extractInlineScript(html);

    expect(() => new Function(script)).not.toThrow();
    expect(script).toContain('"reflectJsonAvailable":false');
    expect(script).toContain('const CAN_BUILD_REFLECT_JSON = !!REPORT_META.reflectJsonAvailable;');
    expect(script).toContain('const selectable = CAN_BUILD_REFLECT_JSON &&');
    expect(script).toContain('const isReflectSelectable = CAN_BUILD_REFLECT_JSON &&');
    expect(script).toContain("? (CAN_BUILD_REFLECT_JSON && row.type !== 'same'");
    expect(html).toContain('id="reflectJsonBtn" disabled aria-disabled="true"');
    expect(html).toContain('id="reflectJsonCopyBtn" disabled aria-disabled="true"');
    expect(html).toContain('id="srcJsonBtn">比較元JSON</button>');
    expect(html).toContain('id="tgtJsonBtn">比較先JSON</button>');
  });

  it('keeps reflect JSON available for a complete withCompared report', () => {
    const sourceBundle = {
      appId: '1', guestId: '', preview: false,
      sections: { fieldSettings: { properties: { a: { code: 'a', label: '旧', type: 'SINGLE_LINE_TEXT' } } } },
      meta: {}
    };
    const targetBundle = {
      appId: '2', guestId: '', preview: false,
      sections: { fieldSettings: { properties: { a: { code: 'a', label: '新', type: 'SINGLE_LINE_TEXT' } } } },
      meta: {}
    };
    const rows = [{
      _id: 'field-a-label', sectionKey: 'fieldSettings', section: 'フィールド設定', type: 'changed',
      path: 'fieldSettings.properties.a.label', left: '旧', right: '新'
    }];

    const html = buildDiffHtml(sourceBundle, targetBundle, rows, ['fieldSettings'], '', {
      fetchIssues: [], partialIssues: [], truncation: null, exportContentMode: 'withCompared'
    });

    expect(extractInlineScript(html)).toContain('"reflectJsonAvailable":true');
    expect(html).toContain('id="reflectJsonBtn">反映JSON保存</button>');
    expect(html).toContain('id="reflectJsonCopyBtn">反映JSONコピー</button>');
  });

  it('preserves severity in the exported patch rows', () => {
    const payload = buildPatchPayload([{
      sectionKey: 'appAcl', section: 'アプリのアクセス権', type: 'changed',
      path: 'appAcl.rights[0].accessibility', left: 'READ', right: 'WRITE', severity: 'high'
    }], { appId: '1', sections: {} }, { appId: '2', sections: {} });

    expect(payload.sections['アプリのアクセス権'][0].severity).toBe('high');
  });

  it('excludes review-only rows from apply patch payloads', () => {
    const payload = buildPatchPayload([{
      sectionKey: 'processSettings', section: 'プロセス管理', type: 'changed',
      path: 'processSettings.states.__rename__', left: { name: '未処理' }, right: { name: '受付' },
      _nonActionable: true, _stateRenameNotice: true
    }, {
      sectionKey: 'processSettings', section: 'プロセス管理', type: 'changed',
      path: 'processSettings.enable', left: true, right: false
    }], { appId: '1', sections: {} }, { appId: '2', sections: {} });

    expect(payload.sections['プロセス管理']).toHaveLength(1);
    expect(payload.sections['プロセス管理'][0].path).toBe('processSettings.enable');
  });

  it('blocks reflect JSON when a process state rename could be included through another selected row', () => {
    const sourceBundle = {
      appId: '1', guestId: '', preview: false,
      sections: { processSettings: { enable: true, states: { 未処理: { name: '未処理', index: '0' } }, actions: [] } }, meta: {}
    };
    const targetBundle = {
      appId: '2', guestId: '', preview: false,
      sections: { processSettings: { enable: false, states: { 受付: { name: '受付', index: '0' } }, actions: [] } }, meta: {}
    };
    const rows = [{
      _id: 'enable-1',
      sectionKey: 'processSettings',
      section: 'プロセス管理',
      type: 'changed',
      path: 'processSettings.enable',
      left: true,
      right: false
    }];

    const html = buildDiffHtml(sourceBundle, targetBundle, rows, ['processSettings'], '', {
      exportContentMode: 'withCompared', fetchIssues: [], partialIssues: [], truncation: null
    });
    const script = extractInlineScript(html);
    expect(html).toContain('比較設定全体でプロセスの状態名変更を 1 件検出しました');
    expect(html).toContain('この出力範囲には 0 件を収録');
    expect(html).toContain('画面の変更件数は出力範囲に含まれる改名だけを数えています');
    expect(html).not.toContain('変更件数に含めています');
    expect(html).toContain('このレポートでは反映JSON全体を無効にしています');
    expect(html).toContain('状態名変更以外の選択にも改名が混入します');
    expect(html).toContain('状態名変更の安全対策により反映JSONは無効');
    expect(html).not.toContain('比較結果が不完全なため、反映JSONの選択');
    expect(html).toContain('id="reflectJsonBtn" disabled aria-disabled="true"');
    expect(html).toContain('<span>両方に存在・内容が異なる</span><strong>1</strong>');
    expect(script).toContain('"reflectJsonAvailable":false');
    expect(script).toContain('if (!CAN_BUILD_REFLECT_JSON) return null;');
  });

  it('keeps a same-evidence-only engine truncation complete and reflectable', () => {
    const sourceBundle = {
      appId: '1', guestId: '', preview: false,
      sections: { appSettings: { name: '旧' } }, meta: {}
    };
    const targetBundle = {
      appId: '2', guestId: '', preview: false,
      sections: { appSettings: { name: '新' } }, meta: {}
    };
    const html = buildDiffHtml(sourceBundle, targetBundle, [{
      _id: 'name', sectionKey: 'appSettings', section: 'アプリ設定', type: 'changed',
      path: 'appSettings.name', left: '旧', right: '新'
    }], ['appSettings'], '', {
      fetchIssues: [],
      partialIssues: [],
      exportContentMode: 'withCompared',
      truncation: {
        truncated: true,
        actualDiffIncomplete: false,
        diffLimit: 1000,
        sameLimit: 3000,
        droppedDiff: 0,
        droppedSame: 2,
        sections: [{ sectionKey: 'appSettings', scanStatus: 'complete', droppedDiff: 0, droppedSame: 2, omittedDiffCount: 0 }]
      }
    });
    const script = extractInlineScript(html);

    expect(script).toContain('"incompleteComparison":false');
    expect(script).toContain('"reflectJsonAvailable":true');
    expect(html).toContain('同一証跡は上限 3000 件まで収録し、2 件を省略しました');
    expect(html).toContain('実差分の検出結果は完全です');
    expect(html).not.toContain('この結果だけでは、全差分を断定できません');
  });

  it('prioritizes actual differences over display-only helpers and same rows', () => {
    const selection = selectDiffHtmlRowsForExport([
      { _id: 'display-1', type: 'added', _displayOnly: true },
      { _id: 'same-1', type: 'same' },
      { _id: 'display-2', type: 'removed', _displayOnly: true },
      { _id: 'actual-late', type: 'changed' },
      { _id: 'display-3', type: 'added', _displayOnly: true }
    ], 3);

    expect(selection.rows.map((row) => row._id)).toEqual(['display-1', 'display-2', 'actual-late']);
    expect(selection.summary.policy).toBe('actualDiff > displayOnly > same');
    expect(selection.summary.categories.actualDiff).toEqual({ total: 1, rendered: 1, omitted: 0 });
    expect(selection.summary.categories.displayOnly).toEqual({ total: 3, rendered: 2, omitted: 1 });
    expect(selection.summary.categories.same).toEqual({ total: 1, rendered: 0, omitted: 1 });
  });

  it('warns when display-row expansion exceeds the HTML report limit without dropping a later actual difference', () => {
    const fields = Object.fromEntries(Array.from({ length: 2000 }, (_, index) => {
      const code = `child_${index}`;
      return [code, { code, label: code, type: 'SINGLE_LINE_TEXT' }];
    }));
    const sourceBundle = {
      appId: '1', guestId: '', preview: false,
      sections: { fieldSettings: { properties: {} } }, meta: {}
    };
    const targetBundle = {
      appId: '2', guestId: '', preview: false,
      sections: { fieldSettings: { properties: {} } }, meta: {}
    };
    const rows = [{
      _id: 'table-parent', sectionKey: 'fieldSettings', section: 'フィールド', type: 'added',
      path: 'fieldSettings.properties.table_a', left: undefined,
      right: { code: 'table_a', label: 'テーブルA', type: 'SUBTABLE', fields }, severity: 'medium'
    }, {
      _id: 'actual-late', sectionKey: 'viewSettings', section: 'ビュー', type: 'changed',
      path: 'viewSettings.views.list.index', left: '0', right: '1', severity: 'low'
    }];

    const html = buildDiffHtml(sourceBundle, targetBundle, rows, ['fieldSettings', 'viewSettings'], '', {});

    expect(html).toContain('表示用展開後 2002 件のうち 2000 件を収録し、2 件を省略しました');
    expect(html).toContain('省略: 実差分 0 件 / 表示専用の補助行 2 件 / 同一行 0 件');
    expect(html).toContain('actual-late');
    expect(html).not.toContain('このレポートは不完全です');
    expect(extractInlineScript(html)).toContain('"reflectJsonAvailable":false');
    expect(html).toContain('id="reflectJsonBtn" disabled aria-disabled="true"');
    expect(html).toContain('id="srcJsonBtn">比較元JSON</button>');
  });

  it('keeps original nested values in HTML rows and compared bundles', () => {
    const sourceBundle = {
      appId: '1', guestId: '', preview: false,
      sections: {
        appSettings: { webhookToken: 'RAW_BUNDLE_SECRET_SOURCE' },
        pluginSettings: { plugins: { p1: { config: { apiKey: 'PLUGIN_RAW_SOURCE' } } } },
        customizeSettings: { desktop: { js: [{ type: 'FILE', file: { name: 'a.js', _body: 'const s = "JS_RAW_SOURCE";' } }] } }
      },
      meta: {}
    };
    const targetBundle = {
      appId: '2', guestId: '', preview: false,
      sections: {
        appSettings: { webhookToken: 'RAW_BUNDLE_SECRET_TARGET' },
        pluginSettings: { plugins: { p1: { config: { apiKey: 'PLUGIN_RAW_TARGET' } } } },
        customizeSettings: { desktop: { js: [{ type: 'FILE', file: { name: 'a.js', _body: 'const s = "JS_RAW_TARGET";' } }] } }
      },
      meta: {}
    };
    const rows = [
      {
        _id: 'sec-1', sectionKey: 'appSettings', section: 'アプリ設定', type: 'changed',
        path: 'appSettings.webhookToken', left: 'ROW_TOKEN_SECRET_BEFORE', right: 'ROW_TOKEN_SECRET_AFTER'
      },
      {
        _id: 'sec-2', sectionKey: 'pluginSettings', section: 'プラグイン', type: 'added',
        path: 'pluginSettings.plugins.p1.config', left: undefined, right: { config: { apiKey: 'ROW_PLUGIN_SECRET' } }
      },
      {
        _id: 'sec-3', sectionKey: 'customizeSettings', section: 'カスタマイズ', type: 'changed',
        path: 'customizeSettings.desktop.js[0].file._body',
        left: 'const k = "ROW_JS_BODY_BEFORE";',
        right: 'const k = "ROW_JS_BODY_AFTER";'
      }
    ];

    const html = buildDiffHtml(sourceBundle, targetBundle, rows, ['appSettings', 'pluginSettings', 'customizeSettings'], '', {
      exportContentMode: 'withCompared',
      fetchIssues: [],
      partialIssues: [],
      truncation: null
    });
    const script = extractInlineScript(html);
    const reportMeta = extractInlineJsonConst(html, 'REPORT_META');
    const expectedIdentity = computeDiffHtmlReviewIdentity(
      sourceBundle,
      targetBundle,
      rows,
      ['appSettings', 'pluginSettings', 'customizeSettings'],
      {
        exportContentMode: 'withCompared',
        exportMode: 'all',
        fetchIssues: [],
        partialIssues: [],
        truncation: null
      }
    );

    expect(reportMeta.exportContentMode).toBe('withCompared');
    expect(reportMeta.reviewState.fingerprint).toBe(expectedIdentity.reportFingerprint);
    for (const value of [
      'RAW_BUNDLE_SECRET_SOURCE', 'RAW_BUNDLE_SECRET_TARGET',
      'PLUGIN_RAW_SOURCE', 'PLUGIN_RAW_TARGET',
      'JS_RAW_SOURCE', 'JS_RAW_TARGET',
      'ROW_TOKEN_SECRET_BEFORE', 'ROW_TOKEN_SECRET_AFTER',
      'ROW_PLUGIN_SECRET', 'ROW_JS_BODY_BEFORE', 'ROW_JS_BODY_AFTER'
    ]) {
      expect(script).toContain(value);
    }
  });
});

describe('diff/html export audit regressions', () => {
  const auditBundle = (appId: string) => ({
    appId, guestId: '', preview: false,
    sections: { fieldSettings: { properties: {} }, layoutSettings: { layout: [] } }, meta: {}
  });
  const auditRows = [{
    _id: 'audit-1', sectionKey: 'fieldSettings', section: 'フィールド', type: 'changed',
    path: 'fieldSettings.properties.field_a.label', left: '旧', right: '新', severity: 'low'
  }];
  const buildAuditHtml = (rows: any[] = auditRows, options: any = {}) =>
    buildDiffHtml(auditBundle('1'), auditBundle('2'), rows, ['fieldSettings'], '', { fetchIssues: [], truncation: null, ...options });

  function hexLuminance(hex: string): number {
    const value = hex.replace('#', '');
    const channel = (offset: number) => {
      const v = parseInt(value.slice(offset, offset + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
  }
  function contrast(a: string, b: string): number {
    const [hi, lo] = [hexLuminance(a), hexLuminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  }
  function cssToken(html: string, block: RegExp, name: string): string {
    const scope = html.match(block)?.[0] || '';
    const match = scope.match(new RegExp(`${name}:(#[0-9a-fA-F]{6})`));
    if (!match) throw new Error(`${name} was not found`);
    return match[1];
  }

  it('expands collapsed sections while printing and restores the on-screen state afterwards', () => {
    const script = extractInlineScript(buildAuditHtml());

    expect(script).toContain("window.addEventListener('beforeprint', prepareReportForPrint)");
    expect(script).toContain("window.addEventListener('afterprint', restoreReportAfterPrint)");
    expect(script).toMatch(/function prepareReportForPrint\(\)[\s\S]*?collapsed\.clear\(\)[\s\S]*?render\(\)/);
    expect(script).toMatch(/function restoreReportAfterPrint\(\)[\s\S]*?collapsed\.add\(/);
    // OS のダーク設定に従って開いた場合も、body.dark 配下の固定色を紙面へ持ち込まない。
    expect(script).toMatch(/function prepareReportForPrint\(\)[\s\S]*?classList\.remove\('dark'\)[\s\S]*?function restoreReportAfterPrint/);
    expect(script).toMatch(/function restoreReportAfterPrint\(\)[\s\S]*?if \(restore\.dark\) document\.body\.classList\.add\('dark'\)/);
    // 印刷直前のテーマ切替で始まる背景色のトランジションを、紙面へ途中の色のまま出さない。
    expect(buildAuditHtml()).toMatch(/@media print\{\s*@page\{[^}]*\}\s*\*,\*::before,\*::after\{transition:none!important;animation:none!important\}/);
    expect(() => new Function(script)).not.toThrow();
  });

  it('follows the OS dark preference until the reader chooses a theme explicitly', () => {
    const script = extractInlineScript(buildAuditHtml());

    expect(script).toContain("window.matchMedia('(prefers-color-scheme: dark)')");
    expect(script).toMatch(/const storedTheme = safeStorageGet\(THEME_KEY\);/);
    expect(script).toMatch(/storedTheme === 'dark' \|\| \(storedTheme !== 'light' && prefersDarkScheme\(\)\)/);
  });

  it('keeps small muted text and character highlights at WCAG AA contrast in both themes', () => {
    const html = buildAuditHtml();
    const light = /:root\{[\s\S]*?\n    \}/;
    const dark = /body\.dark\{\s*color-scheme:dark;[\s\S]*?\n    \}/;
    for (const bg of ['--card', '--card-soft', '--bg', '--sidebar', '--pad']) {
      expect(contrast(cssToken(html, light, '--muted'), cssToken(html, light, bg))).toBeGreaterThanOrEqual(4.5);
      expect(contrast(cssToken(html, dark, '--muted'), cssToken(html, dark, bg))).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(cssToken(html, light, '--pill-same'), cssToken(html, light, '--card'))).toBeGreaterThanOrEqual(4.5);
    // 文字単位ハイライトは背景色（--mark-*）の上に専用の文字色を使う。
    const markDel = html.match(/mark\.cdel\{background:var\(--mark-del\);color:(#[0-9a-f]{6})/i)?.[1];
    const markAdd = html.match(/mark\.cadd\{background:var\(--mark-add\);color:(#[0-9a-f]{6})/i)?.[1];
    expect(markDel && contrast(markDel, cssToken(html, light, '--mark-del'))).toBeGreaterThanOrEqual(4.5);
    expect(markAdd && contrast(markAdd, cssToken(html, light, '--mark-add'))).toBeGreaterThanOrEqual(4.5);
    const darkMarkDel = html.match(/body\.dark mark\.cdel\{color:(#[0-9a-f]{6})/i)?.[1] || cssToken(html, dark, '--del-fg');
    const darkMarkAdd = html.match(/body\.dark mark\.cadd\{color:(#[0-9a-f]{6})/i)?.[1] || cssToken(html, dark, '--add-fg');
    expect(contrast(darkMarkDel, cssToken(html, dark, '--mark-del'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(darkMarkAdd, cssToken(html, dark, '--mark-add'))).toBeGreaterThanOrEqual(4.5);
    // 白文字の塗りボタンは、明暗どちらのテーマでも 4.5:1 以上の専用色に載せる（暗いテーマの --accent は文字色向け）。
    expect(contrast('#ffffff', cssToken(html, light, '--accent-solid'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', cssToken(html, light, '--accent-solid-strong'))).toBeGreaterThanOrEqual(4.5);
    expect(html).toContain('.row-review-next{border:1px solid var(--accent-solid-strong);background:var(--accent-solid);color:#fff;');
    expect(html).toContain('.btn.primary{background:linear-gradient(180deg,var(--accent-solid),var(--accent-solid-strong));color:#fff;');
    expect(html).toContain('background:linear-gradient(180deg,var(--accent-solid),var(--accent-solid-strong));color:#fff;font-size:13px');
    expect(html).not.toMatch(/body\.dark \.btn\.primary\{background:linear-gradient\(180deg,#60a5fa/);
  });

  it('returns focus to the section header or same-item fold after a keyboard toggle re-renders the list', () => {
    const script = extractInlineScript(buildAuditHtml());

    expect(script).toContain('function restoreToggleFocus(attribute, key)');
    expect(script).toContain("restoreToggleFocus('data-sec-toggle', key)");
    expect(script).toContain("restoreToggleFocus('data-same-fold', key)");
  });

  it('does not tell the reader that nothing is left to review as if everything were confirmed when there is nothing to review', () => {
    const html = buildAuditHtml([]);
    const script = extractInlineScript(html);

    expect(script).toContain('レビュー対象の差分はありません');
    expect(script).toContain("progress.total ? progress.reviewed + ' / ' + progress.total + '（' + progress.percent + '%）' : '0 / 0'");
    expect(script).toContain('const REPORT_EMPTY_STATE = ');
    expect(script).toMatch(/if \(!REPORT_ROWS\.length\)[\s\S]*?REPORT_EMPTY_STATE\.title/);
    expect(extractInlineJsonConst(html, 'REPORT_EMPTY_STATE')).toEqual({
      title: '差分は見つかりませんでした',
      note: '選択した設定は一致しています'
    });
  });

  it('keeps the incomplete zero-difference empty state from claiming equality', () => {
    const html = buildAuditHtml([], { fetchIssues: [{ sectionKey: 'appSettings', section: 'アプリ設定', side: 'source', message: '403' }] });
    const state = extractInlineJsonConst(html, 'REPORT_EMPTY_STATE');

    expect(state.title).toBe('確認できた差分は0件です');
    expect(state.note).toContain('一致とは判断できません');
  });

  it('exposes each section header as a level-2 heading without changing its button contract', () => {
    const html = buildAuditHtml();
    const script = extractInlineScript(html);

    expect(script).toContain('<div class="sec-heading" role="heading" aria-level="2" aria-label="');
    expect(html).toMatch(/\.sec-heading\{display:contents/);
    expect(script).toContain('<span class="sec-caret" aria-hidden="true">');
    expect(html).toContain('<aside data-report-tools aria-label="検索・表示・出力">');
    expect(script).toContain('data-sec-toggle="');
  });

  it('lets the section header wrap on narrow screens and tones the incomplete empty state as a caution', () => {
    const html = buildAuditHtml([], { fetchIssues: [{ sectionKey: 'appSettings', section: 'アプリ設定', side: 'source', message: '403' }] });

    expect(html).toContain('.sec-head{align-items:flex-start;flex-wrap:wrap;padding:10px;');
    expect(html).toContain('.sec-head-title{flex:1 1 100%}');
    expect(html).toContain('.no-diff--incomplete strong{color:var(--pill-chg)}');
    expect(extractInlineScript(html)).toContain("REPORT_META.incompleteComparison ? ' no-diff--incomplete' : ''");
    expect(contrast('#0f766e', '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  // 生成した HTML の中の関数を取り出して実行する（次の関数の手前までを 1 つの関数として切り出す）。
  function evalReportFunctions(script: string, names: string[], prelude = ''): Record<string, any> {
    const functions = names.map((name) => {
      const start = script.indexOf(`  function ${name}(`);
      if (start < 0) throw new Error(`${name} was not found in generated HTML`);
      const end = script.indexOf('\n  function ', start + 1);
      return script.slice(start, end < 0 ? undefined : end);
    }).join('\n');
    return new Function(`${prelude}\n${functions}\nreturn { ${names.join(', ')} };`)();
  }

  it('marks a changed run of characters once and leaves dissimilar values unmarked', () => {
    const script = extractInlineScript(buildAuditHtml());
    const maxCells = Number(script.match(/const CHAR_DIFF_MAX_CELLS = (\d+);/)?.[1]);
    const { buildCharDiff } = evalReportFunctions(script, ['escHtml', 'buildCharDiff'], `const CHAR_DIFF_MAX_CELLS = ${maxCells};`);

    // 連続する文字は 1 つの印にまとめる（1 文字ずつ印を付けない）。
    expect(buildCharDiff('"開発環境"', '"本番環境"')).toEqual({
      left: '&quot;<mark class="cdel">開発</mark>環境&quot;',
      right: '&quot;<mark class="cadd">本番</mark>環境&quot;'
    });
    expect(buildCharDiff('"営業案件管理（開発）"', '"営業案件管理"')).toEqual({
      left: '&quot;営業案件管理<mark class="cdel">（開発）</mark>&quot;',
      right: '&quot;営業案件管理&quot;'
    });
    // 表記だけの違いは、違う文字だけに印を付ける。
    expect(buildCharDiff('"100"', '100')).toEqual({
      left: '<mark class="cdel">&quot;</mark>100<mark class="cdel">&quot;</mark>',
      right: '100'
    });
    // 変更に挟まれた 1 文字だけの一致は、前後とつなげる。
    expect(buildCharDiff('"a,b,c"', '"x,y,z"')).toEqual({
      left: '&quot;<mark class="cdel">a,b,c</mark>&quot;',
      right: '&quot;<mark class="cadd">x,y,z</mark>&quot;'
    });
    // 共通部分が半分に満たない値は、文字単位の印を付けない（呼び出し側が値全体をそのまま表示する）。
    expect(buildCharDiff('false', 'true')).toBeNull();
    expect(buildCharDiff('"開発版"', '"本番運用中"')).toBeNull();
    expect(buildCharDiff('"BLUE"', '"WHITE"')).toBeNull();
    // 片方に文字を足しただけの違いは、共通部分が短くても足した文字に印を付ける。印の中の文字も HTML として解釈させない。
    expect(buildCharDiff('"<b>案件情報</b>"', '"案件情報"')).toEqual({
      left: '&quot;<mark class="cdel">&lt;b&gt;</mark>案件情報<mark class="cdel">&lt;/b&gt;</mark>&quot;',
      right: '&quot;案件情報&quot;'
    });
  });

  it('shows the fact that tells the rows apart first and keeps both facts on every row', () => {
    const script = extractInlineScript(buildAuditHtml());
    const { renderRowFacts } = evalReportFunctions(script, ['escHtml', 'rowExistenceLabel', 'rowDifferenceLabels', 'renderRowFacts']);
    const chips = (row: any) => [...String(renderRowFacts(row)).matchAll(/<span class="([^"]+)"[^>]*>([^<]+)<\/span>/g)]
      .map((match) => ({ primary: /\bfact-chip--primary\b/.test(match[1]), moved: /\bfact-chip--moved\b/.test(match[1]), text: match[2] }));

    expect(chips({ type: 'changed' })).toEqual([
      { primary: true, moved: false, text: '内容が異なる' },
      { primary: false, moved: false, text: '両方に存在' }
    ]);
    expect(chips({ type: 'changed', moved: true })).toEqual([
      { primary: true, moved: true, text: '並び順が異なる' },
      { primary: false, moved: false, text: '両方に存在' }
    ]);
    expect(chips({ type: 'added' })).toEqual([
      { primary: true, moved: false, text: '比較先のみに存在' },
      { primary: false, moved: false, text: '片側のみ' }
    ]);
    expect(chips({ type: 'removed' })).toEqual([
      { primary: true, moved: false, text: '比較元のみに存在' },
      { primary: false, moved: false, text: '片側のみ' }
    ]);
    for (const row of [{ type: 'changed' }, { type: 'added' }, { type: 'removed' }, { type: 'same' }]) {
      const html = String(renderRowFacts(row));
      expect(html.match(/data-row-existence="/g)).toHaveLength(1);
      expect(html.match(/data-row-difference="/g)).toHaveLength(1);
    }
  });

  it('explains an order-only row instead of an empty side-by-side comparison', () => {
    const script = extractInlineScript(buildAuditHtml());
    const { renderValueArea, wrapLongValueHtml } = evalReportFunctions(script, [
      'escHtml', 'safeText', 'issueSideLabel', 'buildLineDiffOps', 'buildCharDiff', 'isInlineText', 'renderInlineLane',
      'renderDuoLaneHeader', 'shouldHideUnchangedDiffLines', 'activeViewSide', 'renderChangedDuo', 'renderChangedSolo',
      'renderIdenticalValueNote', 'renderValueAreaOneSide', 'renderValueArea', 'wrapLongValueHtml', 'rowStateKey'
    ], `const LINE_DIFF_MAX_CELLS = 1000000; const CHAR_DIFF_MAX_CELLS = 1000000;
      let viewSideValue = 'both'; const expandedVals = new Set(['open-row']);
      const document = { getElementById: () => ({ checked: true }) };`);
    const layoutRow = { fields: [{ code: 'memo', type: 'SINGLE_LINE_TEXT' }], type: 'ROW' };
    const moved = { _reviewKey: 'closed-row', type: 'changed', moved: true, left: layoutRow, right: layoutRow };

    const closed = String(renderValueArea(moved, true));
    expect(closed).toContain('内容は同じです。並び順だけが異なります。');
    expect(closed).toContain('data-row-toggle="closed-row" aria-expanded="false">内容を表示 ▾');
    expect(closed).not.toContain('変更行はありません');
    expect(closed).not.toContain('memo');
    // 長い値の折りたたみで、注記を隠さない。
    const longMoved = { ...moved, left: { text: 'a'.repeat(2000) }, right: { text: 'a'.repeat(2000) } };
    expect(String(wrapLongValueHtml(longMoved, 'NOTE'))).toBe('NOTE');
    expect(String(wrapLongValueHtml({ type: 'changed', left: 'a'.repeat(2000), right: 'b'.repeat(2000) }, 'VALUE'))).toContain('長い設定値を表示');

    const open = String(renderValueArea({ ...moved, _reviewKey: 'open-row' }, true));
    expect(open).toContain('aria-expanded="true">内容を隠す ▴');
    expect(open).toContain('&quot;memo&quot;');

    // 値が違う行は、これまでどおり比較元と比較先を並べる。
    const changed = String(renderValueArea({ _reviewKey: 'x', type: 'changed', left: '開発環境', right: '本番環境' }, true));
    expect(changed).toContain('class="val-inline val-inline--lanes"');
    expect(changed).toContain('<mark class="cdel">開発</mark>');
    expect(changed).not.toContain('内容は同じです');
    expect(script).toContain("restoreToggleFocus('data-row-toggle', key)");
  });

  it('keeps the row heading, its facts and the values compact without dropping the review contract', () => {
    const html = buildAuditHtml();
    const script = extractInlineScript(html);

    // 見出しの下の 1 行に、違いの種類・理由・技術情報・関連設定をまとめる。
    expect(script).toContain("'<span class=\"drow-facts\">' + renderRowFacts(row) + '</span>' + renderRowMeta(row)");
    expect(script).toContain("'</div><div class=\"drow-meta\">' + html + '</div>'");
    expect(script).not.toContain("+   '<span class=\"drow-facts\">' + renderRowFacts(row) + '</span>'");
    expect(html).toContain('.drow-meta>details[open]{flex:1 1 100%}');
    expect(html).toContain('.val-lane,body.diff-density-compact .val-lane{flex-direction:row;');
    // 塗りの「確認して次へ」は現在の行だけにする（ほかの行は枠線だけ）。
    expect(html).toContain('.row-review-next{border-color:var(--border);background:var(--card);color:var(--accent-strong)}');
    expect(html).toContain('.drow--focus .row-review-next{border-color:var(--accent-solid-strong);background:var(--accent-solid);color:#fff}');
    // 狭い画面の操作対象の大きさ（44px）は、行の詰め方より優先する。
    expect(html).toMatch(/@media \(min-width:769px\)\{\s*\.drow-meta>details>summary\{min-height:24px\}/);
    expect(html).toMatch(/@media \(max-width:768px\)\{\s*\.val-inline--lanes \.vi-arrow\{display:none\}/);

    // 主表示のチップは、明暗どちらのテーマでも 4.5:1 以上にする。
    const chipRule = (prefix: string, tone: string) => {
      const escaped = `${prefix}.fact-chip--primary.fact-chip--${tone}`.replace(/[.]/g, '\\.');
      const match = html.match(new RegExp(`(?:^|\\n)\\s*${escaped}\\{border-color:#[0-9a-f]{6};background:(#[0-9a-f]{6});color:(#[0-9a-f]{6})\\}`, 'i'));
      if (!match) throw new Error(`${prefix}${tone} のチップの色が見つかりません`);
      return contrast(match[2], match[1]);
    };
    for (const tone of ['added', 'removed', 'changed', 'moved']) {
      expect(chipRule('', tone)).toBeGreaterThanOrEqual(4.5);
      expect(chipRule('body.dark ', tone)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps the sticky review bar to the type and navigation rows on wide screens', () => {
    const html = buildAuditHtml();
    const script = extractInlineScript(html);
    const toolbar = script.slice(script.indexOf('  function buildToolbarHtml('), script.indexOf('  function sectionCountChips('));

    // 件数は移動ナビの行に置く（見出しの行を追従させない）。
    const nextIndex = toolbar.indexOf('data-diff-nav="next"');
    const countsIndex = toolbar.indexOf('class="diff-scope-counts"');
    const sortIndex = toolbar.indexOf('id="diffToolbarSort"');
    expect(nextIndex).toBeGreaterThan(0);
    expect(countsIndex).toBeGreaterThan(nextIndex);
    expect(sortIndex).toBeGreaterThan(countsIndex);
    expect(toolbar.match(/class="diff-scope-counts"/g)).toHaveLength(1);
    // 同一行を収録していないレポートで、常に 0 件の「同じ」を並べない。
    expect(toolbar).toContain("if (!hideSame && (s.same || typeFilterValue === 'same')) chips.push({ key: 'same'");
    // 「条件を開く」を出す 560px 以下だけ、見出しの行を残す。
    expect(html).toMatch(/@media \(min-width:561px\)\{\s*\.diff-toolbar-heading,\.active-filters--empty\{display:none\}/);
    expect(html).toMatch(/@media \(max-width:560px\)\{\s*\.diff-toolbar-row--navigation>\.diff-scope-counts\{grid-column:1\/-1\}/);
  });
});

describe('generated HTML field reflect requests', () => {
  it('adds a new child to an existing table with POST and leaves unchanged children out', () => {
    const existing = reflectTextField('existing');
    const added = reflectTextField('new_child');
    const requests = buildFieldReflectRequestsFromHtml(
      { T: reflectTable({ existing, new_child: added }) },
      { T: reflectTable({ existing }) }
    );
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      method: 'POST', api: '/k/v1/preview/app/form/fields.json', destructive: false,
      payload: { app: '2', properties: { T: { code: 'T', type: 'SUBTABLE', fields: { new_child: added } } } }
    });
    expect(Object.keys(requests[0].payload.properties.T.fields)).toEqual(['new_child']);
  });

  it('splits child additions and updates, and retains target-only children behind the manual-delete guard', () => {
    const added = reflectTextField('new_child');
    const updated = reflectTextField('existing', '反映元の名称');
    const requests = buildFieldReflectRequestsFromHtml(
      { T: reflectTable({ existing: updated, new_child: added }) },
      { T: reflectTable({ existing: reflectTextField('existing', '反映先の名称'), target_only: reflectTextField('target_only') }) }
    );
    expect(requests.map((request) => request.method)).toEqual(['POST', 'PUT', null]);
    expect(requests[0].payload.properties.T.fields).toEqual({ new_child: added });
    expect(requests[1].payload.properties.T.fields).toEqual({ existing: updated });
    expect(requests[2]).toMatchObject({
      api: null, candidateMethod: 'DELETE', requiresExplicitDeleteOptIn: true, destructive: true,
      payload: { app: '2', fields: ['target_only'] }
    });
    expect(requests[2].warnings.length).toBeGreaterThan(0);
    expect(requests.some((request) => request.method === 'DELETE')).toBe(false);
  });

  it('reflects only the selected child without overwriting changed siblings or proposing their deletion', () => {
    const added = reflectTextField('new_child');
    const source = { T: reflectTable({ existing: reflectTextField('existing', '元'), new_child: added }) };
    const target = { T: reflectTable({ existing: reflectTextField('existing', '先'), target_only: reflectTextField('target_only') }) };
    for (const options of [
      { paths: ['fieldSettings.properties.T.fields.new_child'] },
      { fieldCodes: ['new_child'] }
    ]) {
      const requests = buildFieldReflectRequestsFromHtml(source, target, options);
      expect(requests).toHaveLength(1);
      expect(requests[0].method).toBe('POST');
      expect(requests[0].payload.properties.T.fields).toEqual({ new_child: added });
    }
  });

  it('adds an entire new table with POST and guards deletion of an entire target-only table', () => {
    const table = reflectTable({ child: reflectTextField('child') });
    const added = buildFieldReflectRequestsFromHtml({ T: table }, {});
    expect(added).toHaveLength(1);
    expect(added[0].method).toBe('POST');
    expect(added[0].payload.properties).toEqual({ T: table });
    const removed = buildFieldReflectRequestsFromHtml({}, { T: table });
    expect(removed).toHaveLength(1);
    expect(removed[0]).toMatchObject({
      method: null, api: null, candidateMethod: 'DELETE', requiresExplicitDeleteOptIn: true,
      payload: { fields: ['T'] }
    });
  });

  it('keeps existing-table child additions within the field API batch limit', () => {
    const source: Record<string, any> = {};
    const target: Record<string, any> = {};
    for (let index = 0; index < 101; index += 1) {
      const code = `table_${index}`;
      source[code] = { code, type: 'SUBTABLE', fields: { [`child_${index}`]: reflectTextField(`child_${index}`) } };
      target[code] = { code, type: 'SUBTABLE', fields: {} };
    }
    const requests = buildFieldReflectRequestsFromHtml(source, target);
    expect(requests.map((request) => request.method)).toEqual(['POST', 'POST']);
    expect(requests.map((request) => Object.keys(request.payload.properties).length)).toEqual([100, 1]);
  });
});

describe('generated HTML row titles', () => {
  /** 生成した HTML の報告用スクリプトから、差分行の見出し（reportRowTitle）を取り出して実行する。 */
  function reportRowTitlesFromHtml(sourceProperties: Record<string, any>, targetProperties: Record<string, any>, exportContentMode: 'diffOnly' | 'withCompared' = 'diffOnly'): string[] {
    const sourceBundle = { appId: '1', sections: { fieldSettings: { properties: sourceProperties } }, meta: {} };
    const targetBundle = { appId: '2', sections: { fieldSettings: { properties: targetProperties } }, meta: {} };
    const comparison = computeDiffRows(sourceBundle, targetBundle, ['fieldSettings'], '');
    const rows = enrichDiffRows(comparison.rows, sourceBundle, targetBundle).filter((row: any) => row.type !== 'same');
    const html = buildDiffHtml(sourceBundle, targetBundle, rows, ['fieldSettings'], '', { truncation: null, exportContentMode });
    const script = extractInlineScript(html);
    const declarations = ['FIELD_PROPS_SRC', 'FIELD_PROPS_TGT', 'SECTION_LABEL_MAP', 'ENTITY_KIND_LABEL_MAP']
      .map((name) => `const ${name} = ${JSON.stringify(extractInlineJsonConst(html, name))};`).join('\n');
    const labelsStart = script.indexOf('  const FIELD_SETTING_LABELS = {');
    const labels = script.slice(labelsStart, script.indexOf('\n  };', labelsStart) + 5);
    const functions = [
      'reportRowTitle', 'relativePathLabel', 'relativePathFromRow', 'tokenizePath', 'extractFieldPathInfo',
      'getFieldRowPayload', 'getFieldDefinition', 'fieldChangePropTitle', 'collectFlatFieldMap'
    ].map((name) => {
      const start = script.indexOf(`  function ${name}(`);
      if (start < 0) throw new Error(`${name} was not found in generated HTML`);
      const end = script.indexOf('\n  function ', start + 1);
      return script.slice(start, end < 0 ? undefined : end);
    }).join('\n');
    return new Function('rows', `${declarations}
      ${labels}
      const FIELD_SECTION_KEY = 'fieldSettings';
      ${functions}
      const FLAT_FIELD_PROPS_SRC = collectFlatFieldMap(FIELD_PROPS_SRC);
      const FLAT_FIELD_PROPS_TGT = collectFlatFieldMap(FIELD_PROPS_TGT);
      return rows.map((row) => reportRowTitle(row));
    `)(rows);
  }

  it('設定項目・選択肢・テーブル内の行の見出しは、値ではなくフィールドの表示名にする（比較設定込み）', () => {
    const source = {
      amount: { code: 'amount', type: 'NUMBER', label: '金額', minValue: '0' },
      dd: { code: 'dd', type: 'DROP_DOWN', label: '区分', options: { A: { label: 'A', index: '0' }, VIP: { label: 'VIP', index: '1' } } },
      T: { code: 'T', type: 'SUBTABLE', fields: { item_name: { code: 'item_name', type: 'SINGLE_LINE_TEXT', label: '商品名', maxLength: '20' } } }
    };
    const target = {
      amount: { code: 'amount', type: 'NUMBER', label: '金額', minValue: '10' },
      dd: { code: 'dd', type: 'DROP_DOWN', label: '区分', options: { A: { label: 'A', index: '0' } } },
      T: { code: 'T', type: 'SUBTABLE', fields: { item_name: { code: 'item_name', type: 'SINGLE_LINE_TEXT', label: '商品名', maxLength: '40' } } }
    };
    const titles = reportRowTitlesFromHtml(source, target, 'withCompared');
    expect(titles.length).toBeGreaterThanOrEqual(3);
    expect(titles).toContainEqual(expect.stringMatching(/^金額 · /));
    expect(titles).toContain('区分 · 項目と順番');
    expect(titles).toContainEqual(expect.stringMatching(/^商品名 · /));
    expect(titles.filter((title) => /^(amount|VIP|10|0|20|40) · /.test(title))).toEqual([]);
    // 差分行のみ（既定）は比較元・比較先の設定を収録しないため、表示名の代わりにコードを使い、行の値（選択肢名など）は使わない
    const diffOnly = reportRowTitlesFromHtml(source, target, 'diffOnly');
    expect(diffOnly).toContain('dd · 項目と順番');
    expect(diffOnly).toContainEqual(expect.stringMatching(/^amount · /));
    expect(diffOnly).toContainEqual(expect.stringMatching(/^item_name · /));
    expect(diffOnly.filter((title) => /^(VIP|10|0|20|40) · /.test(title))).toEqual([]);
  });

  it('フィールド全体の追加・削除の行は、その行のフィールド定義の表示名を使う', () => {
    const titles = reportRowTitlesFromHtml(
      { added: { code: 'added', type: 'SINGLE_LINE_TEXT', label: '追加した項目' } },
      { removed: { code: 'removed', type: 'SINGLE_LINE_TEXT', label: '削除した項目' } }
    );
    expect(titles.sort()).toEqual(['削除した項目', '追加した項目']);
  });
});

describe('diff/html export with a dotted entity name', () => {
  // 比較設定込み（社内用）の HTML を作る。
  const buildComparedHtml = (sourceBundle: any, targetBundle: any, rows: any, scopes: any, ignoreKeys: any, options: any = {}): string =>
    buildDiffHtml(sourceBundle, targetBundle, rows, scopes, ignoreKeys, { exportContentMode: 'withCompared', ...options });

  const view = (filterCond: string) => ({ '営業.一覧': { name: '営業.一覧', type: 'LIST', index: '0', filterCond, fields: [] } });
  const source = { appId: '1', sections: { viewSettings: { views: view('a = "1"') } }, meta: {} };
  const target = { appId: '2', sections: { viewSettings: { views: view('a = "2"') } }, meta: {} };

  function inlineFunctions(html: string, names: string[]): Record<string, (...args: any[]) => any> {
    const script = extractInlineScript(html);
    const body = names.map((name) => {
      const start = script.indexOf(`  function ${name}(`);
      if (start < 0) throw new Error(`${name} was not found in generated HTML`);
      const end = script.indexOf('\n  function ', start + 1);
      return script.slice(start, end < 0 ? undefined : end);
    }).join('\n');
    return new Function(`${body}\nreturn { ${names.join(', ')} };`)();
  }

  it('keeps the view name whole in row titles, the overview, and the embedded rows', () => {
    const comparison = computeDiffRows(source, target, ['viewSettings'], '');
    const rows = enrichDiffRows(comparison.rows, source, target);
    const html = buildComparedHtml(source, target, rows, ['viewSettings'], '', { truncation: comparison.truncation });
    const reportRows = extractInlineJsonConst(html, 'REPORT_ROWS');
    const reportMeta = extractInlineJsonConst(html, 'REPORT_META');

    expect(reportRows).toHaveLength(1);
    expect(reportRows[0].entityPathTail).toBe('.filterCond');
    expect(reportRows[0]._reportDisplayTitle.split(' / ')[0]).toBe('営業.一覧');
    expect(reportMeta.humanOverview.sections[0].examples[0].label.split(' / ')[0]).toBe('営業.一覧');
  });

  it('marks a view expanded from a section-wide addition as the entity itself', () => {
    const rows = enrichDiffRows([{
      _id: 'views-added', sectionKey: 'viewSettings', section: 'ビュー設定', type: 'added',
      path: 'viewSettings', left: undefined, right: target.sections.viewSettings
    }], { appId: '1', sections: { viewSettings: {} } }, target);
    const html = buildComparedHtml({ appId: '1', sections: { viewSettings: {} } }, target, rows, ['viewSettings'], '', { truncation: null });
    const child = extractInlineJsonConst(html, 'REPORT_ROWS').find((row: any) => row.path === 'viewSettings.views.営業.一覧');

    expect(child.entityPathTail).toBe('');
    expect(child._reportDisplayTitle.split(' / ')).not.toContain('一覧');
  });

  it('tokenizes the name as one token in the report filters', () => {
    const html = buildComparedHtml(source, target, [], ['viewSettings'], '', { truncation: null });
    const fns = inlineFunctions(html, [
      'normIgnoreToken', 'trimIgnoreToken', 'tokenizePath', 'namedEntitySplitOfRow', 'rowPathTokens', 'matchesIgnoreRules', 'pathPropTokens'
    ]);
    const propertyRow = { sectionKey: 'viewSettings', path: 'viewSettings.views.営業.一覧.filterCond', entityPathTail: '.filterCond' };
    const entityRow = { sectionKey: 'viewSettings', path: 'viewSettings.views.営業.一覧', entityPathTail: '' };
    const rules = (keys: string[]) => ({ keySet: keys, pathSet: [], exactPathSet: [], keyPatterns: [], pathPatterns: [] });

    expect(fns.rowPathTokens(propertyRow)).toEqual(['viewSettings', 'views', '営業.一覧', 'filterCond']);
    expect(fns.pathPropTokens(propertyRow)).toEqual(['viewSettings', 'views', 'filterCond']);
    expect(fns.matchesIgnoreRules(rules(['filtercond']), propertyRow)).toBe(true);
    // 名前の一部（「一覧」）や名前そのものはキー名の無視ルールに当たらない
    expect(fns.matchesIgnoreRules(rules(['一覧']), propertyRow)).toBe(false);
    expect(fns.matchesIgnoreRules(rules(['一覧', '営業.一覧']), entityRow)).toBe(false);
    // entityPathTail の無い行は path をそのまま区切る
    expect(fns.rowPathTokens({ sectionKey: 'appSettings', path: 'appSettings.icon.type' })).toEqual(['appSettings', 'icon', 'type']);
  });
});

describe('bundleToMarkdown (design document)', () => {
  it('keeps a LABEL text that starts with a bracket from becoming a link', () => {
    const md = bundleToMarkdown({
      appId: '1',
      sections: {
        layoutSettings: { layout: [{ type: 'ROW', fields: [
          { type: 'LABEL', label: '(https://example.com/x)注意' },
          { type: 'LABEL', label: '[参考]説明' }
        ] }] }
      }
    });

    expect(md).toContain('[ラベル]\\(https://example.com/x)注意');
    expect(md).toContain('[ラベル]\\[参考]説明');
    expect(md).not.toContain('[ラベル](https://example.com/x)');
  });

  it('writes a fetch error as one escaped line', () => {
    const md = bundleToMarkdown({ appId: '1', sections: { pluginSettings: { _fetchError: 'HTTP 500\n<b>bad</b> *x*' } } });

    expect(md).toContain('> ⚠ 取得できませんでした: HTTP 500 &lt;b>bad&lt;/b> \\*x\\*');
    expect(md).not.toContain('<b>bad</b>');
  });

  it('skips a section whose value is null instead of throwing', () => {
    const md = bundleToMarkdown({ appId: '1', sections: { viewSettings: null, appSettings: { name: 'アプリ' } } });

    expect(md).toContain('## アプリ設定');
    expect(md).not.toContain('## ビュー設定');
  });
});
