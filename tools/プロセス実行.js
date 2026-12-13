// ==========================================================================
// プロセス実行.js  —  自動生成ファイル（手編集禁止）
// ==========================================================================
// このファイルは tools/統合ツール/ の npm run build (esbuild) で生成されます。
// ソース: tools/統合ツール/src/entries/process-lite-entry.js
//         tools/統合ツール/src/tabs/process-standalone.js  ← 機能の正規実装
//
// ■ 修正する場合は tools/統合ツール/src/ 配下のソースを編集し、
//   cd tools/統合ツール && npm run build で再生成してください。
// ■ このファイルを直接編集しても次回ビルドで上書きされます。
// ==========================================================================
"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // src/kintoneGuard.ts
  var NOT_KINTONE_PAGE_MESSAGE = "kintone画面で実行してください";
  function isKintonePage() {
    return Boolean(window.kintone?.api && window.kintone?.app);
  }
  function runOnKintonePage(run) {
    if (!isKintonePage()) {
      alert(NOT_KINTONE_PAGE_MESSAGE);
      return;
    }
    try {
      run();
    } catch (error) {
      if (error?.panelBusy === true) return;
      throw error;
    }
  }

  // src/featureDefs.mjs
  var ICONS = Object.freeze({
    diff: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
    reflect: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>',
    deploy: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9-.8-.8-2.1-.8-2.9-.1z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22 22 0 0 1-4 2z"/><path d="M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0"/><path d="M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5"/></svg>',
    field: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>',
    jsconfig: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
    er: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="6" cy="6" rx="3" ry="2"/><ellipse cx="18" cy="6" rx="3" ry="2"/><ellipse cx="12" cy="18" rx="3" ry="2"/><path d="M8.5 7.5l2 7"/><path d="M15.5 7.5l-2 7"/><path d="M9 6h6"/></svg>',
    processFlow: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="7" height="5" rx="1"/><rect x="14" y="4" width="7" height="5" rx="1"/><rect x="8.5" y="15" width="7" height="5" rx="1"/><path d="M10 6.5h4"/><path d="M17.5 9v2.5h-11V9"/><path d="M12 11.5V15"/></svg>',
    design: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/></svg>',
    settingsExport: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>',
    recordMgr: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v8c0 1.7 3.6 3 8 3s8-1.3 8-3v-8"/></svg>',
    apiTester: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 1 0-1.1 1.6L5 19l-2 2"/><path d="M15 7h6"/><path d="M18 4v6"/></svg>',
    analyze: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>'
  });
  var FEATURE_DEFS = [
    {
      key: "diff",
      group: "change",
      groupLabel: "変更・反映",
      icon: ICONS.diff,
      label: "差分比較",
      desc: "2アプリの設定差分を確認します。",
      tabs: ["diff"],
      tab: "diff",
      diffSubTab: "conditions",
      focusSelector: "#u_headerDiffSuite",
      priority: "high",
      riskLevel: "safe",
      recommendedFor: ["最初に確認", "変更前チェック"],
      usageOrder: 1,
      onboardingOrder: 1,
      badge: { tone: "recommended", label: "初回推奨", icon: "1" }
    },
    {
      key: "reflect",
      group: "change",
      groupLabel: "変更・反映",
      icon: ICONS.reflect,
      label: "プレビュー反映",
      desc: "差分を見ながら比較先プレビューへ反映します。",
      tabs: ["reflect"],
      tab: "reflect",
      subTab: "settings",
      focusSelector: "#u_reflectAssist",
      priority: "high",
      riskLevel: "warning",
      recommendedFor: ["差分確認後", "本番反映前の検証"],
      usageOrder: 2,
      onboardingOrder: 2,
      badge: { tone: "caution", label: "要確認", icon: "2" }
    },
    {
      key: "deploy",
      group: "change",
      groupLabel: "変更・反映",
      icon: ICONS.deploy,
      label: "本番反映",
      desc: "プレビューの未公開の変更を確認し、バックアップを取ってから本番へ反映します。",
      tabs: ["deploy"],
      tab: "deploy",
      priority: "medium",
      riskLevel: "danger",
      recommendedFor: ["プレビュー反映後の公開", "本番への一括反映"],
      usageOrder: 2.5,
      onboardingOrder: 2.5,
      badge: { tone: "caution", label: "要確認", icon: "!" }
    },
    {
      key: "field",
      group: "change",
      groupLabel: "変更・反映",
      icon: ICONS.field,
      label: "フィールド追加",
      desc: "フィールド定義の追加・編集とコード変換用JSONの作成を行います。",
      tabs: ["field"],
      tab: "field",
      subTab: "json",
      focusSelector: "#u_fieldJson",
      priority: "medium",
      riskLevel: "warning",
      recommendedFor: ["項目追加", "定義の一括修正"],
      usageOrder: 4,
      onboardingOrder: 4,
      badge: { tone: "caution", label: "要注意", icon: "!" }
    },
    {
      key: "jsconfig",
      group: "change",
      groupLabel: "変更・反映",
      icon: ICONS.jsconfig,
      label: "JS/CSS設定",
      desc: "単一アプリの customize.json 編集と JS/CSS 実ファイル取得を行います。",
      tabs: ["jsconfig"],
      tab: "jsconfig",
      subTab: "editor",
      focusSelector: "#u_jsconfigJson",
      priority: "medium",
      riskLevel: "warning",
      recommendedFor: ["カスタマイズ配布", "環境同期"],
      usageOrder: 5,
      onboardingOrder: 5,
      badge: { tone: "caution", label: "要注意", icon: "!" }
    },
    {
      key: "design",
      group: "vis",
      groupLabel: "可視化・出力",
      icon: ICONS.design,
      label: "設計書",
      desc: "設計書や差分レポートを出力します。",
      tabs: ["design"],
      tab: "design",
      focusSelector: '[data-act="exportDesignMd"]',
      priority: "medium",
      riskLevel: "safe",
      recommendedFor: ["変更記録", "レビュー資料作成"],
      usageOrder: 3,
      onboardingOrder: 3,
      badge: { tone: "safe", label: "安全", icon: "OK" }
    },
    {
      key: "settingsExport",
      group: "vis",
      groupLabel: "可視化・出力",
      icon: ICONS.settingsExport,
      label: "設定一括取得",
      desc: "複数アプリの設定JSONをまとめて保存します（データ・添付は除く）。",
      tabs: ["settingsExport"],
      tab: "settingsExport",
      subTab: "export",
      focusSelector: "#u_settingsExportAppIds",
      priority: "medium",
      riskLevel: "safe",
      recommendedFor: ["バックアップ", "棚卸し"],
      usageOrder: 6,
      onboardingOrder: 6,
      badge: { tone: "safe", label: "安全", icon: "OK" }
    },
    {
      key: "er",
      group: "vis",
      groupLabel: "可視化・分析",
      icon: ICONS.er,
      label: "ER図",
      desc: "関連アプリの構造を ER 図で確認します。",
      tabs: ["er"],
      tab: "er",
      subTab: "diagram",
      focusSelector: "#u_erLayout",
      priority: "medium",
      riskLevel: "safe",
      recommendedFor: ["現状把握", "依存関係確認"],
      usageOrder: 7,
      onboardingOrder: 7,
      badge: { tone: "safe", label: "安全", icon: "OK" }
    },
    {
      key: "processFlow",
      group: "vis",
      groupLabel: "可視化・分析",
      icon: ICONS.processFlow,
      label: "プロセス図",
      desc: "プロセス管理をフロー図で確認します。",
      tabs: ["processFlow"],
      tab: "processFlow",
      focusSelector: '[data-act="renderProcessFlow"]',
      priority: "medium",
      riskLevel: "safe",
      recommendedFor: ["状態遷移確認", "運用レビュー"],
      usageOrder: 8,
      onboardingOrder: 8,
      badge: { tone: "safe", label: "安全", icon: "OK" }
    },
    {
      key: "recordMgr",
      group: "data",
      groupLabel: "データ・保守",
      icon: ICONS.recordMgr,
      label: "レコード管理",
      desc: "レコードデータのCSV・添付・コメント・状態更新を扱います。",
      tabs: ["recordMgr"],
      tab: "recordMgr",
      subTab: "status",
      focusSelector: '[data-act="runBatchProcess"]',
      priority: "low",
      riskLevel: "warning",
      recommendedFor: ["保守作業", "テストデータ操作"],
      usageOrder: 9,
      onboardingOrder: 9,
      badge: { tone: "caution", label: "要注意", icon: "!" }
    },
    {
      key: "apiTester",
      group: "data",
      groupLabel: "API・検証",
      icon: ICONS.apiTester,
      label: "APIテスター",
      desc: "REST APIを直接試します。",
      tabs: ["apiTester"],
      tab: "apiTester",
      focusSelector: "#u_apiTesterMethod",
      priority: "low",
      riskLevel: "warning",
      recommendedFor: ["調査", "レスポンス確認"],
      usageOrder: 10,
      onboardingOrder: 10,
      badge: { tone: "caution", label: "上級者向け", icon: "!" }
    },
    {
      key: "analyze",
      group: "vis",
      groupLabel: "可視化・分析",
      icon: ICONS.analyze,
      label: "分析",
      desc: "影響分析、依存グラフ、通知/権限、レイアウト確認を集約しています。",
      tabs: ["analyze"],
      tab: "analyze",
      subTab: "dashboard",
      focusSelector: '[data-act="runAnalyzeDashboard"]',
      priority: "medium",
      riskLevel: "safe",
      recommendedFor: ["影響調査", "依存確認", "セキュリティ監査"],
      usageOrder: 7.5,
      onboardingOrder: 7.5,
      badge: { tone: "safe", label: "安全", icon: "OK" }
    }
  ];

  // src/constants.ts
  var TOOL_ID = "kintone-unified-suite-v2";
  function resolveDefaultAppId() {
    try {
      if (typeof kintone !== "undefined" && kintone?.app?.getId) {
        return String(kintone.app.getId() || "");
      }
    } catch (e) {
    }
    return "";
  }
  var DEFAULT_APP_ID = resolveDefaultAppId();
  function guestIdFromKintonePath(pathname) {
    const match = /^\/k\/guest\/(\d+)\//.exec(String(pathname || ""));
    return match ? match[1] : "";
  }
  function resolveDefaultGuestId() {
    try {
      return typeof window === "undefined" ? "" : guestIdFromKintonePath(window.location?.pathname);
    } catch (e) {
      return "";
    }
  }
  var DEFAULT_GUEST_ID = DEFAULT_APP_ID ? resolveDefaultGuestId() : "";
  var DIALOG_STATE_KEY = `${TOOL_ID}:dialogState`;
  function sanitizeCustomizeResourceList(value) {
    if (!Array.isArray(value)) return [];
    const resources = [];
    for (const item of value) {
      if (!item || typeof item !== "object") continue;
      const type = String(item.type || "").toUpperCase();
      if (type === "FILE") {
        const fileKey = item?.file?.fileKey;
        if (fileKey == null || String(fileKey) === "") continue;
        resources.push({ type: "FILE", file: { fileKey: String(fileKey) } });
        continue;
      }
      if (type === "URL") {
        const url = item.url;
        if (url == null || String(url) === "") continue;
        resources.push({ type: "URL", url: String(url) });
      }
    }
    return resources;
  }
  function buildCustomizeSettingsPutPayload(value) {
    const source = value && typeof value === "object" ? value : {};
    const buildPlatform = (platform) => ({
      js: sanitizeCustomizeResourceList(source?.[platform]?.js),
      css: sanitizeCustomizeResourceList(source?.[platform]?.css)
    });
    return {
      desktop: buildPlatform("desktop"),
      mobile: buildPlatform("mobile")
    };
  }
  var SECTION_DEFS = [
    { key: "appSettings", label: "アプリ設定", endpoint: "/app/settings.json", put: false },
    { key: "appInfo", label: "アプリ情報(ラベル)", endpoint: "/app.json", put: false, previewEndpoint: false, paramBuilder: (app) => ({ id: app }) },
    { key: "fieldSettings", label: "フィールド設定", endpoint: "/app/form/fields.json", put: true, putBuilder: (d) => ({ properties: d.properties || d }) },
    { key: "layoutSettings", label: "レイアウト設定", endpoint: "/app/form/layout.json", put: true, putBuilder: (d) => ({ layout: d.layout || d }) },
    { key: "formSettings", label: "フォーム設定", endpoint: "/form.json", put: false },
    { key: "viewSettings", label: "ビュー設定", endpoint: "/app/views.json", put: true, putBuilder: (d) => ({ views: d.views || d }) },
    { key: "reportSettings", label: "グラフ設定", endpoint: "/app/reports.json", put: true, putBuilder: (d) => ({ reports: d.reports || d }) },
    { key: "processSettings", label: "プロセス管理", endpoint: "/app/status.json", put: true, putBuilder: (d) => ({ enable: !!d.enable, states: d.states || {}, actions: d.actions || [] }) },
    { key: "pluginSettings", label: "プラグイン(※)", endpoint: "/app/plugins.json", put: true, putBuilder: (d) => ({ pluginIds: (d.plugins || []).map((p) => p.id) }) },
    { key: "customizeSettings", label: "JS/CSS設定", endpoint: "/app/customize.json", put: true, putBuilder: buildCustomizeSettingsPutPayload },
    { key: "actionSettings", label: "アクション設定", endpoint: "/app/actions.json", put: true, putBuilder: (d) => ({ actions: d.actions || d }) },
    { key: "appAcl", label: "アプリ権限", endpoint: "/app/acl.json", put: true, putBuilder: (d) => ({ rights: d.rights || d }) },
    { key: "fieldAcl", label: "フィールド権限", endpoint: "/field/acl.json", put: true, putBuilder: (d) => ({ rights: d.rights || d }) },
    { key: "recordPermissions", label: "レコード権限", endpoint: "/record/acl.json", put: true, putBuilder: (d) => ({ rights: d.rights || d }) },
    { key: "notifications", label: "通知設定", endpoint: "/app/notifications/general.json", put: true, putBuilder: (d) => ({ notifications: d.notifications || d }) },
    { key: "perRecordNotifications", label: "レコード条件通知", endpoint: "/app/notifications/perRecord.json", put: true, putBuilder: (d) => ({ notifications: d.notifications || d }) },
    // PUT /app/notifications/reminder.json は notifications に加え timezone を必須的に要求するためソース側の値を引き継ぐ。
    { key: "reminderNotifications", label: "リマインダー通知", endpoint: "/app/notifications/reminder.json", put: true, putBuilder: (d) => {
      const body = { notifications: d?.notifications || (Array.isArray(d) ? d : []) };
      if (d && typeof d === "object" && typeof d.timezone === "string" && d.timezone) {
        body.timezone = d.timezone;
      }
      return body;
    } },
    { key: "categories", label: "カテゴリ設定", endpoint: "/app/categories.json", put: true, putBuilder: (d) => ({ categories: d.categories || d }) }
  ];
  var DEFAULT_SUBTAB_STATE = Object.freeze({
    diff: "conditions",
    reflect: "settings",
    field: "json",
    jsconfig: "editor",
    recordMgr: "status",
    er: "diagram",
    settingsExport: "export",
    analyze: "dashboard"
  });
  var TOUR_STEP_CONNECTION = {
    tab: "diff",
    diffSubTab: "conditions",
    path: "ヘッダー > 比較条件",
    selector: "#u_sourceApp",
    title: "比較元 / 比較先を決める",
    body: "上部の接続パネルで比較元・比較先のアプリIDとゲストIDを入力します。プレビュー/本番の切替もここで行います。"
  };
  var TOUR_STEP_SCOPE = {
    tab: "diff",
    diffSubTab: "conditions",
    path: "ヘッダー > 比較条件",
    selector: '[data-act="openDiffScopePicker"]',
    title: "比較対象セクションを選ぶ",
    body: "「比較対象を選ぶ」から、差分比較で確認したい設定だけを選びます。まずはフィールド・レイアウト・ビュー・プロセス管理あたりが見やすいです。"
  };
  var TOUR_STEP_NOISE = {
    tab: "diff",
    diffSubTab: "conditions",
    path: "ヘッダー > 比較条件",
    selector: "#u_ignoreKeyInput",
    title: "ノイズ差分を減らす",
    body: "無視キーや正規化プリセットを使うと、順序違い・メタ情報の差分を抑えられます。比較が荒れるときはここを先に調整します。"
  };
  var TOUR_STEP_RUN_DIFF = {
    tab: "diff",
    diffSubTab: "conditions",
    path: "ヘッダー > 比較条件",
    selector: "#u_runDiffPrimary",
    title: "差分比較を実行する",
    body: "条件が決まったら差分比較を実行します。必要ならこのまま JSON / HTML / Excel / パッチJSON として保存できます。"
  };
  var TOUR_STEP_REVIEW = {
    tab: "diff",
    diffSubTab: "conditions",
    path: "ヘッダー > 差分結果の整理",
    selector: "#u_diffSearch",
    title: "結果を絞り込んで確認する",
    body: "差分比較後は「差分結果の整理・出力」から、セクション・種別・検索で絞り込めます。ここで反映対象を見極めます。"
  };
  var TOUR_STEP_CATEGORY_VIEW = {
    tab: "diff",
    diffSubTab: "conditions",
    path: "ヘッダー > 差分結果の整理",
    selector: '[data-act="setDiffViewMode"][data-mode="category"]',
    title: "セクション別ビューで読み取る",
    body: "権限・プロセス・通知などフィールド以外の差分は「🗂 セクション別」表示が見やすいです。カテゴリ別タブ + マトリクスや遷移図で差分が直感的に把握できます（V キーで切替）。"
  };
  var TOUR_STEP_PLAN = {
    tab: "reflect",
    path: "プレビュー反映",
    selector: "#u_footerPlan",
    title: "反映プランを先に確認する",
    body: "画面下の固定バーから「実行前プラン確認」を押し、API リクエスト内容や対象セクションを確認します。"
  };
  var TOUR_STEP_APPLY = {
    tab: "reflect",
    path: "プレビュー反映",
    selector: "#u_footerApply",
    title: "比較先プレビューへ反映する",
    body: "固定バーの「プレビューへ反映」で比較先プレビューへ書き込みます。本番デプロイは kintone 管理画面から手動で実施します。"
  };
  var TOUR_STEP_RECORD = {
    tab: "design",
    subTab: "export",
    path: "設計書 > 設計書出力",
    selector: '[data-act="exportDesignMd"]',
    title: "最後に記録を残す",
    body: "作業後は設計書や差分レポートを出力して、変更内容を記録します。複数アプリをまとめて保存したい場合は「設定一括取得」も使えます。"
  };
  var GUIDED_TOUR_COURSES = Object.freeze({
    full: {
      label: "初回（全工程）",
      description: "接続から記録出力までを順番に案内します（推奨）",
      steps: [TOUR_STEP_CONNECTION, TOUR_STEP_SCOPE, TOUR_STEP_NOISE, TOUR_STEP_RUN_DIFF, TOUR_STEP_REVIEW, TOUR_STEP_CATEGORY_VIEW, TOUR_STEP_PLAN, TOUR_STEP_APPLY, TOUR_STEP_RECORD]
    },
    diff: {
      label: "差分のみ確認",
      description: "差分比較とレビューに絞った短縮コース",
      steps: [TOUR_STEP_CONNECTION, TOUR_STEP_SCOPE, TOUR_STEP_NOISE, TOUR_STEP_RUN_DIFF, TOUR_STEP_REVIEW, TOUR_STEP_CATEGORY_VIEW]
    },
    apply: {
      label: "反映まで実施",
      description: "差分確認からプレビュー反映までをガイド",
      steps: [TOUR_STEP_RUN_DIFF, TOUR_STEP_REVIEW, TOUR_STEP_PLAN, TOUR_STEP_APPLY]
    }
  });
  var GUIDED_TOUR_STEPS = Object.freeze(GUIDED_TOUR_COURSES.full.steps);

  // src/state.ts
  var state = {
    activeTab: "reflect",
    activeFeatureKey: "",
    activeSubTabs: { ...DEFAULT_SUBTAB_STATE },
    launcherSortMode: "onboarding",
    lastSourceBundle: null,
    lastTargetBundle: null,
    lastDiffRows: [],
    lastFetchIssues: [],
    lastPartialIssues: [],
    lastDiffTruncation: null,
    lastDiffAt: null,
    lastDiffSignature: "",
    lastApplyPlan: null,
    lastApplyCompletedAt: null,
    lastApplyCompletedMode: "",
    lastApplyCompletedHadError: false,
    lastApplyCompletedAppId: "",
    lastApplyReport: null,
    reflectApplyHistory: [],
    reflectApplyHistoryOpen: false,
    workHistory: [],
    workHistoryOpen: true,
    connectionPresets: [],
    reflectPlanPreviewKeyword: "",
    reflectPlanPreviewChangedOnly: false,
    reflectApplyChecklist: { diff: false, plan: false, preview: false, target: false },
    reflectPreviewOpened: false,
    reflectPreviewOpenedFor: "",
    lastPreviewBackupPayload: null,
    lastPreviewBackupFilename: "",
    diffViewTheme: "light",
    diffViewMode: "table",
    diffCategoryView: "",
    diffCollapsedSections: /* @__PURE__ */ new Set(),
    diffSectionVisibleCounts: {},
    diffSelectedIds: /* @__PURE__ */ new Set(),
    diffFavoritePaths: /* @__PURE__ */ new Set(),
    diffFavoritesOnly: false,
    diffViewedKeys: /* @__PURE__ */ new Set(),
    diffReviewMeta: {},
    diffHideViewed: false,
    diffFocusedRowId: "",
    diffExcludeSections: null,
    diffSelectionAnchorId: "",
    diffIncludeSame: true,
    diffFilterSection: "",
    diffFilterType: "",
    diffFilterSeverity: "",
    diffFilterTableOnly: false,
    diffFilterTableKeyword: "",
    diffSearchFieldName: false,
    diffExportMode: "all",
    diffExportContent: "diffOnly",
    diffIgnoreSuggestions: [],
    reflectRows: [],
    reflectSelectedIds: /* @__PURE__ */ new Set(),
    reflectNodeModes: {},
    reflectUndoStack: [],
    reflectRedoStack: [],
    reflectPropertyFilters: /* @__PURE__ */ new Set(),
    reflectPropertyPanelOpen: false,
    reflectActiveSidebarSection: null,
    reflectActiveNodeId: "",
    reflectDetailTab: "diff",
    importedSourceBundle: null,
    importedTargetBundle: null,
    importedSourceName: "",
    importedTargetName: "",
    lastSettingsExportBundles: [],
    patchJsonPanelOpen: false,
    importedPatchPayload: null,
    reflectPreviewProdDiff: null,
    guidedTourActive: false,
    guidedTourIndex: 0,
    running: false,
    runningStartedAt: null,
    runningTaskLabel: "",
    runningWatchdogId: null,
    lastResultByTab: {}
  };
  var REFLECT_APPLY_HISTORY_KEY = `${TOOL_ID}:reflectApplyHistory`;
  var WORK_HISTORY_KEY = `${TOOL_ID}:workHistory`;
  var CONNECTION_PRESETS_KEY = `${TOOL_ID}:connectionPresets`;
  function loadReflectApplyHistory() {
    return [];
  }
  function loadWorkHistory() {
    return [];
  }
  function loadConnectionPresets() {
    return [];
  }
  state.reflectApplyHistory = loadReflectApplyHistory();
  state.workHistory = loadWorkHistory();
  state.connectionPresets = loadConnectionPresets();

  // src/ui/dialog.ts
  var root = null;
  function setRootElement(el) {
    root = el;
  }

  // src/kintone-enums.ts
  var PROCESS_ASSIGNEE_TYPE_JP = {
    ONE: "候補から作業者を1人選ぶ",
    ANY: "候補のうち誰か1人が作業する",
    ANYONE: "候補のうち誰か1人が作業する",
    ALL: "候補の全員が作業する"
  };

  // src/diff/label-dict.ts
  var FIELD_SETTING_LABELS = {
    label: "フィールド名",
    name: "フィールド名",
    code: "フィールドコード",
    type: "フィールドの種類",
    noLabel: "フィールド名を表示しない",
    required: "必須項目にする",
    unique: "値の重複を禁止する",
    defaultValue: "初期値",
    defaultNowValue: "レコード登録時の日時を初期値にする",
    description: "説明",
    minLength: "文字数（最小）",
    maxLength: "文字数（最大）",
    minValue: "数値の制限（最小）",
    maxValue: "数値の制限（最大）",
    expression: "計算式",
    hideExpression: "計算式を表示しない",
    options: "選択肢",
    protocol: "入力値の種類",
    displayScale: "小数点以下の表示桁数",
    digit: "桁区切りを表示する",
    unit: "単位記号",
    unitPosition: "単位記号の表示位置",
    align: "選択肢の並び",
    format: "表示形式",
    entities: "選択候補",
    fields: "テーブル内のフィールド",
    referenceTable: "関連レコード一覧設定",
    lookup: "ルックアップ設定",
    condition: "表示するレコードの条件",
    displayFields: "表示するフィールド",
    filterCond: "絞り込み条件",
    relatedApp: "参照するアプリ",
    size: "一度に表示する最大レコード数",
    sort: "ソート",
    relatedKeyField: "コピー元のフィールド",
    fieldMappings: "ほかのフィールドのコピー",
    lookupPickerFields: "コピー元のレコード選択時に表示するフィールド",
    field: "自アプリのフィールド",
    relatedField: "参照するアプリのフィールド",
    app: "参照するアプリID",
    thumbnailSize: "サムネイルの大きさ",
    openGroup: "グループの初期表示",
    enabled: "有効状態",
    index: "並び順"
  };
  function ownLookup(dict, key) {
    if (!dict || key == null) return void 0;
    const name = String(key);
    return Object.prototype.hasOwnProperty.call(dict, name) ? dict[name] : void 0;
  }

  // src/kintoneErrorDetail.ts
  var KINTONE_ERROR_SCREEN_LIMIT = 3;
  var KINTONE_ERROR_LIST_LIMIT = 100;
  var MESSAGE_MAX = 200;
  var WHERE_MAX = 160;
  var clip = (text, max) => text.length > max ? `${text.slice(0, max)}…` : text;
  var oneLine = (value) => String(value ?? "").replace(/\s+/g, " ").trim();
  function tokenizeKey(key) {
    const tokens = [];
    let i = 0;
    while (i < key.length) {
      if (key[i] === ".") {
        i++;
        continue;
      }
      if (key[i] === "[") {
        const end = key.indexOf("]", i + 1);
        if (end < 0) {
          tokens.push({ kind: "name", value: key.slice(i), start: i });
          break;
        }
        const inner = key.slice(i + 1, end);
        tokens.push(/^\d+$/.test(inner) ? { kind: "index", value: Number(inner), start: i } : { kind: "key", value: inner, start: i });
        i = end + 1;
        continue;
      }
      let j = i;
      while (j < key.length && key[j] !== "." && key[j] !== "[") j++;
      tokens.push({ kind: "name", value: key.slice(i, j), start: i });
      i = j;
    }
    return tokens;
  }
  var tokenText = (token) => token ? String(token.value) : "";
  var isName = (token, ...names) => !!token && token.kind === "name" && names.includes(token.value);
  var LAYOUT_LABELS = { fields: "部品", layout: "グループ内のレイアウト", code: "フィールドコード", type: "種類", size: "大きさ", width: "幅", height: "高さ", innerHeight: "高さ", label: "ラベル", elementId: "要素ID" };
  var VIEW_LABELS = { type: "一覧の種類", builtinType: "一覧の種類", name: "一覧名", index: "並び順", fields: "表示するフィールド", filterCond: "絞り込み条件", sort: "ソート", html: "HTML", pager: "ページネーション", device: "表示する画面", date: "日付のフィールド", title: "タイトルのフィールド" };
  var REPORT_LABELS = { name: "グラフ名", index: "並び順", chartType: "グラフの種類", chartMode: "表示モード", groups: "分類する項目", aggregations: "集計方法", filterCond: "絞り込み条件", sorts: "ソート", periodicReport: "定期レポート", code: "フィールドコード", per: "単位", type: "種類", by: "基準", order: "順序" };
  var STATE_LABELS = { name: "ステータス名", index: "並び順", assignee: "作業者", type: "作業者の指定方法", entities: "作業者", entity: "作業者", code: "コード" };
  var ACTION_LABELS = { name: "アクション名", from: "実行前のステータス", to: "実行後のステータス", filterCond: "実行条件", type: "種類", executableUser: "実行できるユーザー", destApp: "コピー先のアプリ", app: "アプリID", mappings: "コピーするフィールド", srcType: "コピー元の種類", srcField: "コピー元のフィールド", destField: "コピー先のフィールド", entities: "利用できるユーザー", entity: "ユーザー", index: "並び順", code: "コード" };
  var CUSTOMIZE_LABELS = { js: "JavaScript", css: "CSS", url: "URL", type: "種類", file: "ファイル", fileKey: "ファイル", name: "ファイル名" };
  var RIGHT_LABELS = {
    entity: "対象",
    entities: "対象",
    type: "種類",
    code: "コード",
    filterCond: "条件",
    includeSubs: "下位の組織への継承",
    accessibility: "権限",
    appEditable: "アプリ管理",
    recordViewable: "レコード閲覧",
    recordAddable: "レコード追加",
    recordEditable: "レコード編集",
    recordDeletable: "レコード削除",
    recordImportable: "ファイルから読み込む",
    recordExportable: "ファイルに書き出す",
    viewable: "閲覧",
    editable: "編集",
    deletable: "削除"
  };
  var NOTIFICATION_LABELS = {
    entity: "通知先",
    targets: "通知先",
    type: "種類",
    code: "コード",
    includeSubs: "下位の組織",
    filterCond: "条件",
    title: "通知の内容",
    timing: "通知のタイミング",
    recordAdded: "レコード追加",
    recordEdited: "レコード編集",
    commentAdded: "コメント書き込み",
    statusChanged: "ステータスの更新",
    fileImported: "ファイル読み込み",
    daysLater: "日後",
    hoursLater: "時間後",
    time: "時刻",
    field: "基準の日時のフィールド"
  };
  var APP_SETTING_LABELS = {
    name: "アプリ名",
    description: "説明",
    icon: "アイコン",
    theme: "デザインテーマ",
    titleField: "レコードタイトル",
    selectionMode: "選び方",
    code: "フィールドコード",
    enableThumbnails: "サムネイルの表示",
    enableBulkDeletion: "レコードの一括削除",
    enableComments: "コメント機能",
    enableDuplicateRecord: "レコードの再利用",
    enableInlineRecordEditing: "一覧での編集",
    numberPrecision: "数値の計算の精度",
    digits: "全体の桁数",
    decimalPlaces: "小数部の桁数",
    roundingMode: "数値の丸めかた",
    firstMonthOfFiscalYear: "年度の開始月"
  };
  var SECTION_RULES = {
    layout: { label: "レイアウト", labels: LAYOUT_LABELS, unit: "行目" },
    views: { label: "一覧", labels: VIEW_LABELS },
    reports: { label: "グラフ", labels: REPORT_LABELS },
    states: { label: "ステータス", labels: STATE_LABELS },
    actions: { label: "アクション", labels: ACTION_LABELS },
    desktop: { label: "PC用", labels: CUSTOMIZE_LABELS },
    mobile: { label: "モバイル用", labels: CUSTOMIZE_LABELS },
    rights: { label: "アクセス権", labels: RIGHT_LABELS },
    notifications: { label: "通知", labels: NOTIFICATION_LABELS },
    categories: { label: "カテゴリー", labels: { name: "カテゴリー名", index: "並び順", children: "下位のカテゴリー" } },
    apps: { label: "アプリ", labels: { app: "アプリID", revision: "設定の更新番号（revision）" } }
  };
  var SINGLE_LABELS = {
    ...APP_SETTING_LABELS,
    enable: "プロセス管理の有効化",
    scope: "JavaScript・CSS の適用範囲",
    notifyToCommenter: "コメント投稿者への通知",
    timezone: "タイムゾーン",
    enabled: "有効状態",
    ids: "プラグイン",
    app: "アプリID",
    revision: "設定の更新番号（revision）",
    revert: "変更の中止（revert）",
    // 先頭の id は、レコード 1 件の更新ならレコードID・アプリの取得ならアプリIDで、決められないのでキーのまま出す（records[N].id はレコードID）
    query: "条件",
    limit: "件数の上限",
    offset: "開始位置",
    fields: "取得するフィールド",
    totalCount: "件数の取得",
    properties: "フィールドの設定",
    records: "レコード",
    record: "レコード"
  };
  function describeTokens(tokens, labels, unit = "件目") {
    const parts = [];
    for (const token of tokens) {
      if (token.kind === "index") {
        if (parts.length) parts[parts.length - 1] += `（${token.value + 1}${unit}）`;
        else parts.push(`${token.value + 1}${unit}`);
        continue;
      }
      const label = ownLookup(labels, token.value) || token.value;
      const previous = parts[parts.length - 1];
      if (previous === label) continue;
      if (previous && !/）$/.test(previous) && label.startsWith(previous)) parts[parts.length - 1] = label;
      else parts.push(label);
    }
    return parts.join("・");
  }
  function describeFieldSetting(rest, key) {
    if (!rest.length) return "";
    if (isName(rest[0], "options")) {
      if (rest.length === 1) return "選択肢";
      if (rest[1].kind === "key") {
        const suffix = rest.slice(2);
        return `選択肢「${rest[1].value}」${suffix.length ? `の${describeOptionProperty(suffix)}` : ""}`;
      }
      const tail = key.slice(rest[1].start);
      const property = /^(.+)\.(label|index)$/.exec(tail);
      return `選択肢「${property ? property[1] : tail}」${property ? `の${property[2] === "label" ? "名前" : "並び順"}` : ""}`;
    }
    return describeTokens(rest, FIELD_SETTING_LABELS);
  }
  function describeOptionProperty(tokens) {
    if (tokens.length === 1 && isName(tokens[0], "label")) return "名前";
    if (tokens.length === 1 && isName(tokens[0], "index")) return "並び順";
    return describeTokens(tokens, FIELD_SETTING_LABELS);
  }
  function describePropertiesKey(tokens, key) {
    const [, codeToken, ...after] = tokens;
    if (!codeToken) return "フィールドの設定";
    let where = `フィールド「${tokenText(codeToken)}」`;
    let rest = after;
    if (isName(rest[0], "fields") && rest[1] && rest[1].kind !== "index") {
      where = `テーブル「${tokenText(codeToken)}」のフィールド「${tokenText(rest[1])}」`;
      rest = rest.slice(2);
    }
    const setting = describeFieldSetting(rest, key);
    return setting ? `${where}の${setting}` : where;
  }
  function describeRecordKey(tokens, naming) {
    const single = isName(tokens[0], "record");
    let rest = tokens.slice(1);
    let recordLabel = "";
    if (!single && rest[0]?.kind === "index") {
      const index = rest[0].value;
      recordLabel = naming.record ? naming.record(index) : `${index + 1}件目`;
      rest = rest.slice(1);
    }
    if (!rest.length) return recordLabel || "レコード";
    const fieldName = (code, table) => naming.recordField ? naming.recordField(code, table) : code;
    const [head, ...tail] = rest;
    const SPECIAL = { id: "レコードID", revision: "レコードの更新番号（revision）", action: "アクション", assignee: "作業者" };
    let field;
    if (head.kind === "name" && !tail.length && ownLookup(SPECIAL, head.value)) field = ownLookup(SPECIAL, head.value);
    else if (head.kind === "index") field = describeTokens(rest, {});
    else {
      const code = tokenText(head);
      const inner = isName(tail[0], "value") ? tail.slice(1) : tail;
      if (!inner.length) field = fieldName(code);
      else if (inner[0].kind === "index") {
        const row = `${fieldName(code)}${inner[0].value + 1}行目`;
        const cell = isName(inner[1], "value") ? inner.slice(2) : inner.slice(1);
        if (!cell.length) field = row;
        else if (cell.length === 1 && isName(cell[0], "id")) field = `${row}の行ID`;
        else {
          const child = tokenText(cell[0]);
          const more = isName(cell[1], "value") ? cell.slice(2) : cell.slice(1);
          field = `${row}・${fieldName(child, code)}${more.length ? `（${more.map(tokenText).join(".")}）` : ""}`;
        }
      } else field = `${fieldName(code)}（${inner.map(tokenText).join(".")}）`;
    }
    return [recordLabel, field].filter(Boolean).join("・");
  }
  function describeAppsKey(tokens, naming) {
    const rest = tokens.slice(1);
    if (rest[0]?.kind !== "index") return describeTokens(tokens, { apps: "アプリ", ...SECTION_RULES.apps.labels });
    const app = naming.app ? naming.app(rest[0].value) : `${rest[0].value + 1}件目のアプリ`;
    const setting = describeTokens(rest.slice(1), SECTION_RULES.apps.labels);
    return setting ? `${app}の${setting}` : app;
  }
  function describeKintoneErrorKey(key, naming = {}) {
    const raw = oneLine(key);
    if (!raw) return "（場所の指定なし）";
    const tokens = tokenizeKey(raw);
    const head = tokens[0];
    if (!head || head.kind !== "name") return clip(raw, WHERE_MAX);
    let text = "";
    if (head.value === "properties") text = describePropertiesKey(tokens, raw);
    else if (head.value === "records" && tokens.length > 1 || head.value === "record" && tokens.length > 1) text = describeRecordKey(tokens, naming);
    else if (head.value === "apps") text = describeAppsKey(tokens, naming);
    else if (ownLookup(SECTION_RULES, head.value)) {
      const rule = SECTION_RULES[head.value];
      const [, entity, ...rest] = tokens;
      if (!entity) text = rule.label;
      else if (entity.kind === "index") {
        const setting = describeTokens(rest, rule.labels);
        text = `${rule.label}（${entity.value + 1}${rule.unit || "件目"}）${setting ? `の${setting}` : ""}`;
      } else if (head.value === "desktop" || head.value === "mobile") {
        text = `${rule.label}の${describeTokens([entity, ...rest], rule.labels)}`;
      } else {
        const setting = describeTokens(rest, rule.labels);
        text = `${rule.label}「${entity.value}」${setting ? `の${setting}` : ""}`;
      }
    } else if (ownLookup(SINGLE_LABELS, head.value)) {
      text = [ownLookup(SINGLE_LABELS, head.value), describeTokens(tokens.slice(1), APP_SETTING_LABELS)].filter(Boolean).join("・");
    } else text = raw;
    return clip(text || raw, WHERE_MAX);
  }
  function findKintoneErrorMap(error) {
    for (let current = error, depth = 0; current && typeof current === "object" && depth < 6; current = current.original, depth++) {
      const errors = current.errors;
      if (errors && typeof errors === "object" && !Array.isArray(errors) && Object.keys(errors).length) return errors;
    }
    return null;
  }
  function messagesOf(value) {
    const list = Array.isArray(value?.messages) ? value.messages : typeof value === "string" ? [value] : [];
    return list.map((message) => clip(oneLine(message), MESSAGE_MAX)).filter(Boolean);
  }
  function collectKintoneErrors(error, naming = {}) {
    const map = findKintoneErrorMap(error);
    if (!map) return [];
    return Object.entries(map).filter(([, value]) => value != null && (typeof value === "string" || typeof value === "object")).map(([key, value]) => ({ key, where: describeKintoneErrorKey(key, naming), messages: messagesOf(value) }));
  }
  function formatKintoneError(item) {
    return `${item.where}: ${item.messages.join(" / ") || "(詳細なし)"}`;
  }
  var kintoneErrorOverflowLine = (rest) => `ほか ${rest} 件`;
  function formatKintoneErrorLines(error, naming = {}, limit = KINTONE_ERROR_LIST_LIMIT) {
    const lines = collectKintoneErrors(error, naming).map(formatKintoneError);
    return lines.length > limit ? [...lines.slice(0, limit), kintoneErrorOverflowLine(lines.length - limit)] : lines;
  }
  function kintoneErrorDetailsOf(error) {
    for (let current = error, depth = 0; current && typeof current === "object" && depth < 6; current = current.original, depth++) {
      if (Array.isArray(current.kintoneErrorDetails)) return current.kintoneErrorDetails.map((line) => String(line));
      const map = current.errors;
      if (map && typeof map === "object" && !Array.isArray(map) && Object.keys(map).length) return formatKintoneErrorLines(current);
    }
    return [];
  }
  function summarizeKintoneErrorDetails(details, limit = KINTONE_ERROR_SCREEN_LIMIT) {
    const list = [...details];
    let hidden = 0;
    const overflow = /^ほか (\d+) 件$/.exec(list[list.length - 1] || "");
    if (overflow) {
      hidden = Number(overflow[1]);
      list.pop();
    }
    if (list.length <= limit) return hidden ? [...list, kintoneErrorOverflowLine(hidden)] : list;
    return [...list.slice(0, limit), kintoneErrorOverflowLine(list.length - limit + hidden)];
  }

  // src/utils.ts
  function getToolWindowSafe() {
    try {
      const popWin = window.__KUS_TOOL_WINDOW__;
      if (popWin && !popWin.closed && popWin.document) return popWin;
    } catch (e) {
    }
    return window;
  }
  function getToolDocumentSafe() {
    try {
      return getToolWindowSafe().document || document;
    } catch (e) {
      return document;
    }
  }
  function esc(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  var SUMMARY_LIST_LIMIT = 20;
  function summarizeList(lines, limit = SUMMARY_LIST_LIMIT) {
    const items = lines.filter(Boolean);
    if (items.length <= limit) return items.join("\n");
    return [...items.slice(0, limit), `…ほか ${items.length - limit} 件（合計 ${items.length} 件）`].join("\n");
  }
  function normalizeIdInputText(value) {
    return String(value ?? "").replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 65248)).replace(/，/g, ",");
  }
  function canonicalAppId(value) {
    return /^\d+$/.test(value) ? value.replace(/^0+(?=\d)/, "") : value;
  }
  function compactForLog(value, max = 220) {
    try {
      const raw = typeof value === "string" ? value : JSON.stringify(value);
      if (!raw) return "";
      return raw.length > max ? `${raw.slice(0, max)}...` : raw;
    } catch (e) {
      const raw = String(value ?? "");
      return raw.length > max ? `${raw.slice(0, max)}...` : raw;
    }
  }
  function apiErrorWithContext(err, meta) {
    if (err && err.__apiDiag) return err;
    const method = meta?.method || "GET";
    const prefix = meta?.prefix || "";
    const path = meta?.path || "";
    const bodyOrParams = meta?.payload;
    const app = bodyOrParams?.app ?? bodyOrParams?.id ?? bodyOrParams?.apps?.[0] ?? "";
    const bodySummary = compactForLog(bodyOrParams);
    const endpoint = `${prefix}${path}`;
    const contextLine = `[API] ${method} ${endpoint}${app ? ` app=${app}` : ""}${bodySummary ? ` payload=${bodySummary}` : ""}`;
    const baseMessage = err?.message || String(err);
    const wrapped = new Error([baseMessage, ...formatKintoneErrorLines(err), contextLine].join("\n"));
    wrapped.__apiDiag = true;
    wrapped.original = err;
    if (err?.code) wrapped.code = err.code;
    if (err?.id) wrapped.id = err.id;
    if (err?.stack) wrapped.stack = err.stack;
    return wrapped;
  }
  function nowStamp() {
    const d = /* @__PURE__ */ new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  }
  var UNSAFE_FILENAME_CHARS = /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u206f]/g;
  function sanitizeFilenamePart(value, fallback = "不明") {
    const text = String(value || "").trim();
    const cleaned = text.replace(/[\\/:*?"<>|]/g, " ").replace(UNSAFE_FILENAME_CHARS, " ").replace(/\s+/g, " ").trim();
    return cleaned || fallback;
  }
  function buildAppFilenameLabel(appId, appName) {
    const id = String(appId || "").trim();
    const name = String(appName || "").trim();
    if (name && id) return `${sanitizeFilenamePart(name)}(app${sanitizeFilenamePart(id)})`;
    if (name) return sanitizeFilenamePart(name);
    if (id) return `app${sanitizeFilenamePart(id)}`;
    return "";
  }
  function buildExportFilename(baseLabel, ext, options = {}) {
    const normalizedExt = String(ext || "").replace(/^\./, "").trim() || "txt";
    const base = sanitizeFilenamePart(baseLabel, "出力");
    const stamp = options.timestamp || nowStamp();
    const appLabel = String(options.appLabel || "").trim();
    const suffix = String(options.suffix || "").trim();
    const parts = [base];
    if (appLabel) parts.push(sanitizeFilenamePart(appLabel));
    if (suffix) parts.push(sanitizeFilenamePart(suffix));
    parts.push(sanitizeFilenamePart(stamp, nowStamp()));
    return `${parts.join("_")}.${normalizedExt}`;
  }
  function triggerDownload(filename, blob) {
    const doc = getToolDocumentSafe();
    const win = getToolWindowSafe();
    const url = URL.createObjectURL(blob);
    const a = doc.createElement("a");
    a.href = url;
    a.download = filename;
    a.style.display = "none";
    doc.body.appendChild(a);
    a.click();
    win.setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
      } catch (e) {
      }
      try {
        a.remove();
      } catch (e) {
      }
    }, 0);
  }
  function downloadText(filename, text, type) {
    triggerDownload(filename, new Blob([text], { type: type || "text/plain" }));
  }
  function downloadBlob(filename, blob) {
    triggerDownload(filename, blob);
  }
  function legacyCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.setAttribute("aria-hidden", "true");
    ta.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
  async function copyTextToClipboard(text) {
    if (!text) return false;
    const clip2 = typeof navigator !== "undefined" ? navigator.clipboard : void 0;
    if (clip2 && typeof clip2.writeText === "function") {
      try {
        await clip2.writeText(text);
        return true;
      } catch {
      }
    }
    return legacyCopy(text);
  }

  // src/handlers/diffFocus.ts
  function extractAppIdFromInput(value) {
    const raw = normalizeIdInputText(value).trim();
    if (!raw) return "";
    if (/^\d+$/.test(raw)) return raw;
    let decoded = raw;
    try {
      decoded = decodeURIComponent(raw);
    } catch (e) {
    }
    const queryMatch = decoded.match(/[?&]app=(\d+)(?:[&#]|$)/i);
    if (queryMatch) return queryMatch[1];
    const guestPathMatch = decoded.match(/\/k\/guest\/\d+\/(\d+)(?:[/?#]|$)/i);
    if (guestPathMatch) return guestPathMatch[1];
    const pathMatch = decoded.match(/\/k\/(\d+)(?:[/?#]|$)/i);
    if (pathMatch) return pathMatch[1];
    return "";
  }
  function extractGuestIdFromInput(value) {
    const raw = normalizeIdInputText(value).trim();
    if (!raw) return "";
    let decoded = raw;
    try {
      decoded = decodeURIComponent(raw);
    } catch (e) {
    }
    const guestPathMatch = decoded.match(/\/k\/guest\/(\d+)(?:\/|[?#]|$)/i);
    return guestPathMatch ? guestPathMatch[1] : "";
  }

  // src/diff/engine.ts
  var ENTITY_PATH_SEGMENT = String.raw`(?:\.[^.[\]]+|\["(?:[^"\\]|\\.)*"\])`;
  var ENTITY_IDENTIFIER_PATH_PATTERNS = [
    new RegExp(`^(?:fieldsettings\\.properties|viewsettings\\.views|reportsettings\\.reports|processsettings\\.states|categories\\.categories|actionsettings\\.actions)${ENTITY_PATH_SEGMENT}$`),
    new RegExp(`^fieldsettings\\.properties${ENTITY_PATH_SEGMENT}\\.fields${ENTITY_PATH_SEGMENT}$`),
    // 選択肢のキーもラベルを識別子とする名前付きマップ。
    new RegExp(`^fieldsettings\\.properties${ENTITY_PATH_SEGMENT}(?:\\.fields${ENTITY_PATH_SEGMENT})?\\.options${ENTITY_PATH_SEGMENT}$`)
  ];

  // src/kintone-query.ts
  var CALL_NAME_MAX = 256;
  var CALL_PATTERN = new RegExp("([^\\s()=!<>,+\\-*/&^;:%]{1," + CALL_NAME_MAX + "})\\s*\\(([^()]*)\\)", "g");

  // src/runControl.ts
  var RUN_CANCELLED_MESSAGE = "利用者の操作で中止しました";
  var RunCancelledError = class extends Error {
    constructor(message = RUN_CANCELLED_MESSAGE) {
      super(message);
      __publicField(this, "cancelled", true);
      this.name = "RunCancelledError";
    }
  };
  var nextId = 1;
  var active = null;
  function beginRun() {
    const token = { id: nextId++, controller: new AbortController(), cancelled: false, cancelledAt: 0, writes: 0 };
    active = token;
    return token;
  }
  function endRun(token) {
    if (token && active === token) active = null;
  }
  function requestCancel(token) {
    const target = token || active;
    if (!target || target.cancelled) return false;
    target.cancelled = true;
    target.cancelledAt = Date.now();
    try {
      target.controller.abort(new RunCancelledError());
    } catch {
    }
    return true;
  }
  function isCancelRequested() {
    return !!active && active.cancelled;
  }
  function activeRun() {
    return active;
  }
  function throwIfCancelled() {
    if (active && active.cancelled) throw new RunCancelledError();
  }
  function activeAbortSignal() {
    return active ? active.controller.signal : void 0;
  }
  function isRunCancelledError(error) {
    let current = error;
    for (let depth = 0; current && depth < 4; depth++) {
      if (current instanceof RunCancelledError || current.name === "RunCancelledError") return true;
      if (current.name === "AbortError" && isCancelRequested()) return true;
      current = current.original;
    }
    return false;
  }
  function sleepUnlessCancelled(ms) {
    const signal = activeAbortSignal();
    return new Promise((resolve) => {
      if (signal?.aborted) {
        resolve();
        return;
      }
      const timer = setTimeout(() => {
        signal?.removeEventListener("abort", onAbort);
        resolve();
      }, ms);
      function onAbort() {
        clearTimeout(timer);
        resolve();
      }
      signal?.addEventListener("abort", onAbort, { once: true });
    });
  }
  function raceWithCancel(promise, opts = {}) {
    const signal = activeAbortSignal();
    const timeoutMs = Number(opts.timeoutMs) > 0 ? Number(opts.timeoutMs) : 0;
    if (!signal && !timeoutMs) return promise;
    return new Promise((resolve, reject) => {
      let settled = false;
      let timer = 0;
      const finish = (fn) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        signal?.removeEventListener("abort", onAbort);
        fn();
      };
      function onAbort() {
        finish(() => reject(new RunCancelledError()));
      }
      timer = timeoutMs ? setTimeout(() => finish(() => {
        const error = new Error(opts.timeoutMessage || `応答待ちが ${Math.round(timeoutMs / 1e3)} 秒を超えました（timeout）`);
        error.code = "TIMEOUT";
        reject(error);
      }), timeoutMs) : 0;
      if (signal?.aborted) {
        onAbort();
        return;
      }
      signal?.addEventListener("abort", onAbort, { once: true });
      promise.then((value) => finish(() => resolve(value)), (error) => finish(() => reject(error)));
    });
  }

  // src/api.ts
  var GUEST_SPACE_ID_PATTERN = /^\d+$/;
  function buildApiPrefix(guestId, preview) {
    const g = String(guestId || "").trim();
    if (g && !GUEST_SPACE_ID_PATTERN.test(g)) throw new Error(`ゲストスペースIDは半角数字で指定してください（${g.slice(0, 40)}）。`);
    if (g) return `/k/guest/${g}/v1${preview ? "/preview" : ""}`;
    return `/k/v1${preview ? "/preview" : ""}`;
  }
  var DEFAULT_API_GET_RETRIES = 3;
  var DEFAULT_RETRY_BASE_DELAY_MS = 500;
  var DEFAULT_RETRY_MAX_DELAY_MS = 3e3;
  var API_GET_TIMEOUT_MS = 12e4;
  var RETRIABLE_STATUS_CODES = /* @__PURE__ */ new Set([408, 409, 425, 429, 500, 502, 503, 504]);
  var apiGetMetrics = {
    calls: 0,
    retries: 0,
    failures: 0,
    lastLatencyMs: 0,
    lastError: "",
    byPath: {}
  };
  function normalizeApiGetOptions(optionsOrRetries) {
    if (typeof optionsOrRetries === "number") return { retries: optionsOrRetries };
    if (!optionsOrRetries || typeof optionsOrRetries !== "object") return {};
    return optionsOrRetries;
  }
  function resolveHttpStatus(error) {
    const direct = Number(error?.status ?? error?.statusCode ?? error?.response?.status);
    if (Number.isFinite(direct) && direct > 0) return direct;
    const text = String(error?.message || "");
    const matched = text.match(/\b(?:HTTP(?:\/\d+(?:\.\d+)?)?(?:\s+status(?:\s+code)?)?|status(?:\s+code)?)\s*(?::|=|-)?\s*([45]\d{2})\b/i);
    return matched ? Number(matched[1]) : 0;
  }
  function isRetriableApiError(error) {
    if (!error) return false;
    const status = resolveHttpStatus(error);
    if (RETRIABLE_STATUS_CODES.has(status)) return true;
    const code = String(error?.code || "").toUpperCase();
    if (code && (code.includes("NETWORK") || code.includes("TIMEOUT") || code === "ECONNRESET")) return true;
    const message = String(error?.message || "").toLowerCase();
    return message.includes("network") || message.includes("timeout");
  }
  function computeRetryDelayMs(attempt, baseDelayMs, maxDelayMs) {
    const expDelay = Math.min(maxDelayMs, baseDelayMs * 2 ** attempt);
    const jitter = Math.random() * Math.min(200, baseDelayMs);
    return Math.round(expDelay + jitter);
  }
  function touchApiPathMetric(path, field) {
    const key = String(path || "");
    const row = apiGetMetrics.byPath[key] || { calls: 0, retries: 0, failures: 0, lastError: "" };
    row[field] += 1;
    apiGetMetrics.byPath[key] = row;
    return row;
  }
  async function apiGet(prefix, path, params, optionsOrRetries) {
    const options = normalizeApiGetOptions(optionsOrRetries);
    const retries = Number.isFinite(options.retries) ? Math.max(1, Number(options.retries)) : DEFAULT_API_GET_RETRIES;
    const baseDelayMs = Number.isFinite(options.baseDelayMs) ? Math.max(1, Number(options.baseDelayMs)) : DEFAULT_RETRY_BASE_DELAY_MS;
    const maxDelayMs = Number.isFinite(options.maxDelayMs) ? Math.max(baseDelayMs, Number(options.maxDelayMs)) : DEFAULT_RETRY_MAX_DELAY_MS;
    let err;
    const startAt = Date.now();
    apiGetMetrics.calls += 1;
    touchApiPathMetric(path, "calls");
    for (let i = 0; i < retries; i++) {
      throwIfCancelled();
      try {
        const res = await raceWithCancel(
          Promise.resolve(kintone.api(`${prefix}${path}`, "GET", params)),
          { timeoutMs: options.timeoutMs === 0 ? 0 : Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : API_GET_TIMEOUT_MS }
        );
        apiGetMetrics.lastLatencyMs = Date.now() - startAt;
        apiGetMetrics.lastError = "";
        return res;
      } catch (e) {
        if (isRunCancelledError(e)) throw e;
        err = e;
        const retriable = isRetriableApiError(e);
        if (i < retries - 1 && retriable) {
          apiGetMetrics.retries += 1;
          touchApiPathMetric(path, "retries");
          const waitMs = computeRetryDelayMs(i, baseDelayMs, maxDelayMs);
          await sleepUnlessCancelled(waitMs);
          continue;
        }
        break;
      }
    }
    apiGetMetrics.failures += 1;
    const pathMetric = touchApiPathMetric(path, "failures");
    const lastError = err?.message || String(err);
    pathMetric.lastError = lastError;
    apiGetMetrics.lastError = lastError;
    apiGetMetrics.lastLatencyMs = Date.now() - startAt;
    throw apiErrorWithContext(err, { method: "GET", prefix, path, payload: params });
  }
  var CUSTOMIZE_BODY_MAX_BYTES = 1 * 1024 * 1024;
  var FILE_DOWNLOAD_DEFAULT_MAX_BYTES = 20 * 1024 * 1024;
  var APPS_PAGE_LIMIT = 100;
  async function fetchAllApps(guestId, onProgress) {
    const prefix = buildApiPrefix(guestId, false);
    const byId = /* @__PURE__ */ new Map();
    for (let offset = 0; ; offset += APPS_PAGE_LIMIT) {
      const resp = await apiGet(prefix, "/apps.json", { limit: APPS_PAGE_LIMIT, offset });
      if (!Array.isArray(resp?.apps)) throw new Error("アプリ一覧の応答が不正です。もう一度取得してください");
      for (const app of resp.apps) {
        const appId = String(app?.appId || "").trim();
        if (/^\d+$/.test(appId) && !byId.has(appId)) byId.set(appId, app);
      }
      onProgress?.(byId.size);
      if (resp.apps.length < APPS_PAGE_LIMIT) break;
    }
    return [...byId.entries()].sort(([a], [b]) => BigInt(a) < BigInt(b) ? -1 : BigInt(a) > BigInt(b) ? 1 : 0).map(([, app]) => app);
  }

  // src/diff/category-view.ts
  var DIFF_CATEGORIES = [
    { key: "fields", label: "フィールド", hint: "フィールド定義の追加・変更", sections: ["fieldSettings"], icon: "🔤" },
    { key: "layout", label: "レイアウト", hint: "フォーム配置の差分", sections: ["layoutSettings"], icon: "🧩" },
    { key: "views", label: "ビュー・グラフ", hint: "一覧表示とレポート", sections: ["viewSettings", "reportSettings"], icon: "📊" },
    { key: "process", label: "プロセス・アクション", hint: "ステータス遷移とアクション", sections: ["processSettings", "actionSettings"], icon: "🔁" },
    { key: "notify", label: "通知", hint: "通知ルールとリマインダー", sections: ["notifications", "perRecordNotifications", "reminderNotifications"], icon: "🔔" },
    { key: "acl", label: "権限", hint: "アプリ・フィールド・レコード権限", sections: ["appAcl", "fieldAcl", "recordPermissions"], icon: "🔐" },
    { key: "customize", label: "JS/CSS・プラグイン", hint: "カスタマイズと配布資産", sections: ["customizeSettings", "pluginSettings"], icon: "🧪" },
    { key: "app", label: "アプリ設定", hint: "基本情報・フォーム・カテゴリ", sections: ["appSettings", "appInfo", "formSettings", "categories"], icon: "⚙" }
  ];
  var SECTION_TO_CATEGORY = (() => {
    const m = {};
    for (const cat of DIFF_CATEGORIES) for (const sec of cat.sections) m[sec] = cat.key;
    return m;
  })();

  // src/diff/export-safety.ts
  var SHA256_ROUND_CONSTANTS = new Int32Array([
    1116352408,
    1899447441,
    3049323471,
    3921009573,
    961987163,
    1508970993,
    2453635748,
    2870763221,
    3624381080,
    310598401,
    607225278,
    1426881987,
    1925078388,
    2162078206,
    2614888103,
    3248222580,
    3835390401,
    4022224774,
    264347078,
    604807628,
    770255983,
    1249150122,
    1555081692,
    1996064986,
    2554220882,
    2821834349,
    2952996808,
    3210313671,
    3336571891,
    3584528711,
    113926993,
    338241895,
    666307205,
    773529912,
    1294757372,
    1396182291,
    1695183700,
    1986661051,
    2177026350,
    2456956037,
    2730485921,
    2820302411,
    3259730800,
    3345764771,
    3516065817,
    3600352804,
    4094571909,
    275423344,
    430227734,
    506948616,
    659060556,
    883997877,
    958139571,
    1322822218,
    1537002063,
    1747873779,
    1955562222,
    2024104815,
    2227730452,
    2361852424,
    2428436474,
    2756734187,
    3204031479,
    3329325298
  ]);

  // src/diff/export.ts
  var DIFF_HTML_REVIEW_STATE_MAX_BYTES = 2 * 1024 * 1024;

  // src/diff/filter.ts
  var SECTION_LABEL_BY_KEY = new Map(
    SECTION_DEFS.map((s) => [s.key, s.label])
  );

  // src/ui/components.ts
  var ui2 = {};
  function setComponentUi(uiRefs) {
    ui2 = uiRefs;
  }
  var SCOPE_PICKER_META = Object.freeze({
    diff: Object.freeze({
      title: "比較対象セクション",
      sub: "差分比較で取得する API 設定を選びます。"
    }),
    reflect: Object.freeze({
      title: "反映するセクション",
      sub: "プレビュー反映でまとめて適用するセクションを選びます。"
    }),
    settingsExport: Object.freeze({
      title: "取得対象セクション",
      sub: "設定一括取得で保存する API 設定を、JS/CSS設定も含めて選びます。"
    })
  });

  // src/entries/litePanelTheme.ts
  var STYLE_ID = "kus-lp-theme-styles";
  var ACCENTS = {
    diff: { from: "#1d4ed8", via: "#2563eb", to: "#0ea5e9", chip: "#dbeafe", ring: "rgba(37,99,235,.16)" },
    reflect: { from: "#b91c1c", via: "#dc2626", to: "#f97316", chip: "#fee2e2", ring: "rgba(220,38,38,.18)" },
    deploy: { from: "#4c0519", via: "#881337", to: "#be123c", chip: "#ffe4e6", ring: "rgba(136,19,55,.22)" },
    field: { from: "#6d28d9", via: "#7c3aed", to: "#a855f7", chip: "#ede9fe", ring: "rgba(124,58,237,.18)" },
    jsconfig: { from: "#0f766e", via: "#0d9488", to: "#22d3ee", chip: "#ccfbf1", ring: "rgba(13,148,136,.18)" },
    settings: { from: "#0369a1", via: "#0284c7", to: "#22d3ee", chip: "#e0f2fe", ring: "rgba(2,132,199,.18)" },
    design: { from: "#854d0e", via: "#a16207", to: "#facc15", chip: "#fef9c3", ring: "rgba(161,98,7,.18)" },
    er: { from: "#0f766e", via: "#15803d", to: "#84cc16", chip: "#dcfce7", ring: "rgba(21,128,61,.18)" },
    process: { from: "#9a3412", via: "#ea580c", to: "#f59e0b", chip: "#ffedd5", ring: "rgba(234,88,12,.18)" },
    record: { from: "#1e293b", via: "#334155", to: "#64748b", chip: "#e2e8f0", ring: "rgba(51,65,85,.18)" }
  };
  var THEME_CSS = `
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
    const s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = THEME_CSS;
    document.head.appendChild(s);
  }
  function applyAccentVars(root2, accentKey) {
    const a = ACCENTS[accentKey] || ACCENTS.diff;
    root2.style.setProperty("--c-accent-from", a.from);
    root2.style.setProperty("--c-accent-via", a.via);
    root2.style.setProperty("--c-accent-to", a.to);
    root2.style.setProperty("--c-accent-chip", a.chip);
    root2.style.setProperty("--c-accent-ring", a.ring);
  }
  var LitePanelBusyError = class extends Error {
    constructor(id) {
      super(`パネル ${id} は実行中のため再起動しません`);
      __publicField(this, "panelBusy", true);
      this.name = "LitePanelBusyError";
    }
  };
  var EXPAND_EVENT = "kus-lite-expand";
  function createLitePanel(opts) {
    ensureThemeStyles();
    const old = document.getElementById(opts.id);
    if (old instanceof HTMLElement && old.getAttribute("aria-busy") === "true") {
      old.dispatchEvent(new Event(EXPAND_EVENT));
      const statusText = old.querySelector(".kus-lp__status-text");
      const hint = "実行中のため再起動しません。終わるのを待つか、「中止」を押してください。";
      if (statusText && !statusText.textContent?.includes(hint)) statusText.textContent = `${hint} ${statusText.textContent || ""}`.trim();
      try {
        old.querySelector(".kus-lp__cancel")?.focus({ preventScroll: true });
      } catch {
      }
      throw new LitePanelBusyError(opts.id);
    }
    let carriedPosition = null;
    if (old instanceof HTMLElement && old.dataset.kusPlaced === "1") {
      const left = parseFloat(old.style.left);
      const top = parseFloat(old.style.top);
      if (Number.isFinite(left) && Number.isFinite(top)) carriedPosition = { left, top };
    }
    if (old) {
      old.dispatchEvent(new Event("kus-lite-dispose"));
      old.remove();
    }
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const root2 = document.createElement("div");
    root2.id = opts.id;
    root2.className = `kus-lp${opts.wide ? " kus-lp--wide" : ""}`;
    root2.setAttribute("role", "dialog");
    root2.setAttribute("aria-modal", "false");
    applyAccentVars(root2, opts.accent);
    const hero = document.createElement("div");
    hero.className = "kus-lp__hero";
    const heroMain = document.createElement("div");
    heroMain.className = "kus-lp__hero-main";
    const titleId = `${opts.id}-title`;
    const titleEl = document.createElement("h1");
    titleEl.className = "kus-lp__title";
    titleEl.id = titleId;
    titleEl.textContent = opts.title;
    root2.setAttribute("aria-labelledby", titleId);
    heroMain.appendChild(titleEl);
    if (opts.subtitle) {
      const subEl = document.createElement("p");
      subEl.className = "kus-lp__subtitle";
      subEl.textContent = opts.subtitle;
      heroMain.appendChild(subEl);
    }
    const badgesEl = document.createElement("div");
    badgesEl.className = "kus-lp__badge-row";
    const badges = opts.badges || [];
    if (!badges.length) badgesEl.hidden = true;
    for (const b of badges) {
      const span = document.createElement("span");
      span.className = `kus-lp__badge${b.tone === "read" || b.tone === "preview" || b.tone === "production" ? ` kus-lp__badge--${b.tone}` : ""}`;
      span.textContent = b.label;
      badgesEl.appendChild(span);
    }
    heroMain.appendChild(badgesEl);
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "kus-lp__close";
    closeBtn.textContent = "閉じる";
    const elapsedEl = document.createElement("span");
    elapsedEl.className = "kus-lp__elapsed";
    elapsedEl.setAttribute("aria-hidden", "true");
    elapsedEl.hidden = true;
    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "kus-lp__cancel";
    cancelBtn.textContent = "中止";
    cancelBtn.setAttribute("aria-label", "処理を中止");
    cancelBtn.title = "次のリクエストの前で処理を止めます（送信済みの書き込みは取り消しません）";
    cancelBtn.hidden = true;
    const bodyId = `${opts.id}-body`;
    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "kus-lp__toggle";
    toggleBtn.setAttribute("aria-controls", bodyId);
    toggleBtn.setAttribute("aria-expanded", "true");
    toggleBtn.setAttribute("aria-label", "折りたたむ");
    toggleBtn.title = "折りたたむ（ヒーローだけ残して kintone 画面を確認）";
    toggleBtn.textContent = "－";
    const heroActions = document.createElement("div");
    heroActions.className = "kus-lp__hero-actions";
    heroActions.appendChild(elapsedEl);
    heroActions.appendChild(cancelBtn);
    heroActions.appendChild(toggleBtn);
    heroActions.appendChild(closeBtn);
    const progress = document.createElement("div");
    progress.className = "kus-lp__progress";
    progress.setAttribute("aria-hidden", "true");
    hero.appendChild(heroMain);
    hero.appendChild(heroActions);
    hero.appendChild(progress);
    root2.appendChild(hero);
    const body = document.createElement("div");
    body.className = "kus-lp__body";
    body.id = bodyId;
    if (opts.hint) {
      const hint = document.createElement("div");
      hint.className = "kus-lp__hint";
      hint.innerHTML = opts.hint;
      body.appendChild(hint);
    }
    const status = document.createElement("div");
    status.className = "kus-lp__status";
    status.dataset.tone = "neutral";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.setAttribute("aria-atomic", "true");
    status.innerHTML = '<span class="kus-lp__status-icon">·</span><span class="kus-lp__status-text">準備完了</span>';
    const result = document.createElement("pre");
    result.className = "kus-lp__result kus-lp__result--empty";
    root2.appendChild(body);
    document.body.appendChild(root2);
    body.appendChild(status);
    body.appendChild(result);
    function setStatus(msg, tone = "neutral") {
      const currentText = status.querySelector(":scope > .kus-lp__status-text");
      if (currentText && status.dataset.tone === tone) {
        currentText.textContent = msg || "";
        currentText.scrollTop = 0;
        return;
      }
      status.dataset.tone = tone;
      status.className = "kus-lp__status" + (tone !== "neutral" ? ` kus-lp__status--${tone}` : "");
      const icon = tone === "ok" ? "✓" : tone === "err" ? "⚠" : tone === "warn" ? "!" : tone === "info" ? "i" : tone === "busy" ? "" : "·";
      const iconCls = tone === "busy" ? "kus-lp__status-icon kus-lp__status-busy" : "kus-lp__status-icon";
      status.innerHTML = `<span class="${iconCls}">${icon}</span><span class="kus-lp__status-text"></span>`;
      status.querySelector(".kus-lp__status-text").textContent = msg || "";
    }
    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "kus-lp__result-copy";
    copyBtn.textContent = "コピー";
    copyBtn.setAttribute("aria-label", "ログをコピー");
    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "kus-lp__result-save";
    saveBtn.textContent = "保存";
    saveBtn.setAttribute("aria-label", "ログをファイルに保存");
    const resultTools = document.createElement("span");
    resultTools.className = "kus-lp__result-tools";
    resultTools.appendChild(copyBtn);
    resultTools.appendChild(saveBtn);
    let copyResetTimer = 0;
    let saveResetTimer = 0;
    function resultText() {
      const clone = result.cloneNode(true);
      clone.querySelector(".kus-lp__result-tools")?.remove();
      return (clone.innerText || clone.textContent || "").replace(/^\s+|\s+$/g, "");
    }
    function flashCopy(label, copied) {
      copyBtn.textContent = label;
      copyBtn.dataset.copied = String(copied);
      window.clearTimeout(copyResetTimer);
      copyResetTimer = window.setTimeout(() => {
        copyBtn.textContent = "コピー";
        delete copyBtn.dataset.copied;
      }, 1600);
    }
    function flashSave(label, saved) {
      saveBtn.textContent = label;
      saveBtn.dataset.copied = String(saved);
      window.clearTimeout(saveResetTimer);
      saveResetTimer = window.setTimeout(() => {
        saveBtn.textContent = "保存";
        delete saveBtn.dataset.copied;
      }, 1600);
    }
    copyBtn.addEventListener("click", () => {
      const text = resultText();
      if (!text) return;
      void copyTextToClipboard(text).then((ok) => flashCopy(ok ? "コピー済み" : "コピー失敗", ok));
    });
    saveBtn.addEventListener("click", () => {
      const text = resultText();
      if (!text) return;
      try {
        downloadText(`${sanitizeFilenamePart(opts.title)}_ログ_${nowStamp()}.txt`, text, "text/plain;charset=utf-8");
        flashSave("保存済み", true);
      } catch {
        flashSave("保存失敗", false);
      }
    });
    function setResult(text) {
      if (!text) {
        result.textContent = "";
        result.classList.add("kus-lp__result--empty");
        return;
      }
      result.textContent = text;
      result.prepend(resultTools);
      result.classList.remove("kus-lp__result--empty");
    }
    function setResultNode(node) {
      result.replaceChildren(resultTools, node);
      result.classList.remove("kus-lp__result--empty");
    }
    function setResultHtml(html) {
      if (!html) {
        result.innerHTML = "";
        result.classList.add("kus-lp__result--empty");
        return;
      }
      result.innerHTML = html;
      result.prepend(resultTools);
      result.classList.remove("kus-lp__result--empty");
    }
    let busyTimer = 0;
    let busyStartedAt = 0;
    function formatElapsed(ms) {
      const total = Math.max(0, Math.floor(ms / 1e3));
      const m = Math.floor(total / 60);
      const s = total % 60;
      return m ? `${m}分${s}秒` : `${s}秒`;
    }
    function tickElapsed() {
      elapsedEl.textContent = `処理中 ${formatElapsed(Date.now() - busyStartedAt)}`;
    }
    function startElapsed() {
      busyStartedAt = Date.now();
      elapsedEl.classList.remove("kus-lp__elapsed--done");
      tickElapsed();
      elapsedEl.hidden = false;
      busyTimer = window.setInterval(tickElapsed, 1e3);
    }
    function stopElapsed(keepLast) {
      const wasRunning = !!busyTimer;
      if (busyTimer) window.clearInterval(busyTimer);
      busyTimer = 0;
      if (keepLast && wasRunning) {
        elapsedEl.classList.add("kus-lp__elapsed--done");
        elapsedEl.textContent = `前回 ${formatElapsed(Date.now() - busyStartedAt)}`;
        elapsedEl.hidden = false;
      } else if (!keepLast) {
        elapsedEl.classList.remove("kus-lp__elapsed--done");
        elapsedEl.hidden = true;
        elapsedEl.textContent = "";
      }
    }
    let runToken = null;
    function requestCancel2() {
      if (!runToken) return false;
      const accepted = requestCancel(runToken);
      if (accepted) {
        cancelBtn.disabled = true;
        cancelBtn.textContent = "中止中…";
        handle.setStatus("中止しています。実行中のリクエストが終わり次第、次のリクエストの前で止めます…", "busy");
      }
      return accepted;
    }
    function isCancelRequested2() {
      return !!runToken && runToken.cancelled;
    }
    cancelBtn.addEventListener("click", () => {
      requestCancel2();
    });
    function setBusy(busy) {
      closeBtn.disabled = busy;
      root2.setAttribute("aria-busy", String(busy));
      root2.style.cursor = busy ? "progress" : "";
      if (busy) {
        if (!runToken) {
          runToken = beginRun();
          cancelBtn.textContent = "中止";
          cancelBtn.disabled = false;
          runToken.controller.signal.addEventListener("abort", () => {
            if (!cancelBtn.hidden && !cancelBtn.disabled) {
              cancelBtn.disabled = true;
              cancelBtn.textContent = "中止中…";
              handle.setStatus("中止しています。実行中のリクエストが終わり次第、次のリクエストの前で止めます…", "busy");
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
        cancelBtn.textContent = "中止";
        stopElapsed(true);
      }
      root2.dispatchEvent(new Event("kus-lite-busy-change"));
    }
    function setCollapsed(collapsed) {
      root2.classList.toggle("kus-lp--collapsed", collapsed);
      toggleBtn.setAttribute("aria-expanded", String(!collapsed));
      toggleBtn.setAttribute("aria-label", collapsed ? "展開する" : "折りたたむ");
      toggleBtn.title = collapsed ? "展開する" : "折りたたむ（ヒーローだけ残して kintone 画面を確認）";
      toggleBtn.textContent = collapsed ? "＋" : "－";
      if (!collapsed) clampIntoViewport();
    }
    toggleBtn.addEventListener("click", () => setCollapsed(!root2.classList.contains("kus-lp--collapsed")));
    root2.addEventListener(EXPAND_EVENT, () => setCollapsed(false));
    let customPlaced = false;
    function clampIntoViewport() {
      if (!customPlaced || !root2.isConnected) return;
      const rect = root2.getBoundingClientRect();
      place(rect.left, rect.top);
    }
    function place(left, top) {
      const w = root2.offsetWidth;
      const h = root2.offsetHeight;
      const maxLeft = Math.max(0, window.innerWidth - w);
      const maxTop = Math.max(0, window.innerHeight - h);
      const nextLeft = Math.min(Math.max(0, left), maxLeft);
      const nextTop = Math.min(Math.max(0, top), maxTop);
      root2.style.left = `${Math.round(nextLeft)}px`;
      root2.style.top = `${Math.round(nextTop)}px`;
      root2.style.right = "auto";
      customPlaced = true;
      root2.dataset.kusPlaced = "1";
    }
    function resetPosition() {
      customPlaced = false;
      delete root2.dataset.kusPlaced;
      root2.style.left = "";
      root2.style.top = "";
      root2.style.right = "";
    }
    let drag = null;
    hero.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const target = e.target;
      if (!target || target.closest("button,a,input,select,textarea,[contenteditable]")) return;
      const rect = root2.getBoundingClientRect();
      drag = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, left: rect.left, top: rect.top, moved: false };
      try {
        hero.setPointerCapture(e.pointerId);
      } catch {
      }
    });
    hero.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) < 4) return;
        drag.moved = true;
        root2.classList.add("kus-lp--dragging");
      }
      e.preventDefault();
      place(drag.left + dx, drag.top + dy);
    });
    function endDrag(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      drag = null;
      root2.classList.remove("kus-lp--dragging");
      try {
        hero.releasePointerCapture(e.pointerId);
      } catch {
      }
    }
    hero.addEventListener("pointerup", endDrag);
    hero.addEventListener("pointercancel", endDrag);
    hero.addEventListener("dblclick", (e) => {
      const target = e.target;
      if (target && target.closest("button,a,input,select,textarea")) return;
      resetPosition();
    });
    const onWindowResize = () => clampIntoViewport();
    window.addEventListener("resize", onWindowResize);
    if (carriedPosition) place(carriedPosition.left, carriedPosition.top);
    function dispose() {
      if (runToken && !runToken.cancelled) requestCancel(runToken);
      document.removeEventListener("keydown", onDocKeydown);
      window.removeEventListener("resize", onWindowResize);
      stopElapsed(false);
      endRun(runToken);
      runToken = null;
      window.clearTimeout(copyResetTimer);
      window.clearTimeout(saveResetTimer);
    }
    function close() {
      if (closeBtn.disabled) return;
      const restoreFocus = root2.contains(document.activeElement);
      dispose();
      root2.remove();
      setRootElement(null);
      if (restoreFocus && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    }
    closeBtn.addEventListener("click", close);
    let primaryBtn = null;
    function setPrimaryAction(btn) {
      primaryBtn = btn;
    }
    function triggerPrimary() {
      if (primaryBtn && !primaryBtn.disabled) primaryBtn.click();
    }
    body.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.isComposing || e.keyCode === 229) return;
      const t = e.target;
      if (!t) return;
      const tag = t.tagName;
      if (tag === "TEXTAREA") {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          triggerPrimary();
        }
        return;
      }
      if (tag === "INPUT") {
        const type = t.type;
        if (type === "checkbox" || type === "radio" || type === "file" || type === "button") return;
        if (t.hasAttribute("data-lp-no-submit") || type === "search") return;
        e.preventDefault();
        triggerPrimary();
      }
    });
    function onDocKeydown(e) {
      if (e.key !== "Escape" || e.defaultPrevented || e.isComposing || e.keyCode === 229) return;
      if (closeBtn.disabled || !root2.isConnected || !(e.target instanceof Node) || !root2.contains(e.target)) return;
      if (root2.querySelector("dialog[open]")) return;
      e.preventDefault();
      e.stopPropagation();
      close();
    }
    document.addEventListener("keydown", onDocKeydown);
    root2.addEventListener("kus-lite-dispose", dispose, { once: true });
    setRootElement(root2);
    setComponentUi({ status, result, busyText: document.createElement("span") });
    const focusAtOpen = document.activeElement;
    requestAnimationFrame(() => {
      const active2 = document.activeElement;
      if (active2 && active2 !== document.body && active2 !== focusAtOpen && !root2.contains(active2)) return;
      const first = body.querySelector(
        "input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled])"
      );
      try {
        first?.focus({ preventScroll: true });
      } catch {
      }
    });
    const handle = { root: root2, body, status, result, setStatus, setResult, setResultHtml, setResultNode, setBusy, close, setCollapsed, resetPosition, setPrimaryAction, requestCancel: requestCancel2, isCancelRequested: isCancelRequested2 };
    return handle;
  }
  function makeRow(child, opts = {}) {
    const wrap = document.createElement("div");
    wrap.className = "kus-lp__row" + (opts.block ? " kus-lp__row--block" : "");
    if (opts.label) {
      const lab = document.createElement("span");
      lab.className = "kus-lp__label";
      lab.textContent = opts.label;
      wrap.appendChild(lab);
    }
    if (Array.isArray(child)) child.forEach((c) => wrap.appendChild(c));
    else wrap.appendChild(child);
    if (opts.help) {
      const h = document.createElement("div");
      h.className = "kus-lp__small";
      h.style.width = "100%";
      h.textContent = opts.help;
      wrap.appendChild(h);
    }
    return wrap;
  }
  function normalizeIdInputValue(el) {
    const next = normalizeIdInputText(el.value);
    if (next === el.value) return false;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    el.value = next;
    if (start !== null && el.ownerDocument?.activeElement === el) {
      try {
        el.setSelectionRange(start, end ?? start);
      } catch {
      }
    }
    return true;
  }
  function installIdInputNormalizer(el) {
    el.addEventListener("input", (ev) => {
      if (ev.isComposing) return;
      normalizeIdInputValue(el);
    });
    el.addEventListener("compositionend", () => {
      if (normalizeIdInputValue(el)) el.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
  function makeInput(opts = {}) {
    const inp = document.createElement("input");
    inp.type = opts.type || "text";
    if (opts.placeholder) inp.placeholder = opts.placeholder;
    if (opts.value) inp.value = opts.value;
    if (opts.ariaLabel) inp.setAttribute("aria-label", opts.ariaLabel);
    if (opts.noSubmit) inp.setAttribute("data-lp-no-submit", "");
    if (opts.idInput) installIdInputNormalizer(inp);
    inp.className = "kus-lp__input" + (opts.width ? ` kus-lp__input--${opts.width}` : "");
    return inp;
  }
  function makeSelect(options, defaultValue) {
    const sel = document.createElement("select");
    sel.className = "kus-lp__select";
    for (const [v, t] of options) {
      const o = document.createElement("option");
      o.value = v;
      o.textContent = t;
      if (defaultValue !== void 0 && v === defaultValue) o.selected = true;
      sel.appendChild(o);
    }
    return sel;
  }
  function makeButton(label, variant = "primary", opts = {}) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `kus-lp__btn kus-lp__btn--${variant}`;
    if (opts.icon) {
      const i = document.createElement("span");
      i.textContent = opts.icon;
      i.setAttribute("aria-hidden", "true");
      i.style.cssText = "font-size:14px;line-height:1";
      b.appendChild(i);
    }
    const t = document.createElement("span");
    t.textContent = label;
    b.appendChild(t);
    return b;
  }
  function makeCheck(opts) {
    const lab = document.createElement("label");
    lab.className = "kus-lp__check";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    if (opts.checked) cb.checked = true;
    if (opts.value !== void 0) cb.value = opts.value;
    lab.appendChild(cb);
    lab.appendChild(document.createTextNode(opts.label));
    if (opts.help) lab.title = opts.help;
    return { label: lab, checkbox: cb };
  }
  function makeCard(opts = {}) {
    const card = document.createElement("div");
    card.className = "kus-lp__card" + (opts.soft ? " kus-lp__card--soft" : "");
    const head = document.createElement("div");
    head.className = "kus-lp__card-head";
    if (opts.title || opts.number) {
      const t = document.createElement("div");
      t.className = "kus-lp__card-title";
      if (opts.number) {
        const n = document.createElement("span");
        n.className = "kus-lp__card-num";
        n.textContent = String(opts.number);
        t.appendChild(n);
      }
      if (opts.title) t.appendChild(document.createTextNode(opts.title));
      head.appendChild(t);
    }
    const actions = document.createElement("div");
    actions.className = "kus-lp__card-actions";
    head.appendChild(actions);
    card.appendChild(head);
    const body = document.createElement("div");
    card.appendChild(body);
    if (opts.subtitle) {
      const s = document.createElement("div");
      s.className = "kus-lp__small";
      s.style.cssText = "margin:-4px 0 8px";
      s.textContent = opts.subtitle;
      body.appendChild(s);
    }
    return { card, body, actions };
  }
  function makeNote(text, kind = "plain") {
    const n = document.createElement("div");
    n.className = kind === "warn" ? "kus-lp__note--warn" : kind === "help" ? "kus-lp__note kus-lp__note--help" : "kus-lp__note";
    n.textContent = text;
    return n;
  }
  function attachCardHelp(scope) {
    const cards = Array.from(scope.querySelectorAll(".kus-lp__card"));
    if (scope instanceof HTMLElement && scope.classList.contains("kus-lp__card")) cards.unshift(scope);
    for (const card of cards) {
      const notes = Array.from(card.querySelectorAll(".kus-lp__note--help")).filter((note) => note.closest(".kus-lp__card") === card);
      if (!notes.length) continue;
      const head = card.querySelector(":scope > .kus-lp__card-head");
      if (!head) continue;
      let pop = card.querySelector(":scope > .kus-lp__help-pop");
      let btn = head.querySelector(".kus-lp__help-btn");
      if (!pop) {
        pop = document.createElement("div");
        pop.className = "kus-lp__help-pop";
        pop.hidden = true;
        pop.setAttribute("role", "note");
        head.insertAdjacentElement("afterend", pop);
      }
      if (!btn) {
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "kus-lp__help-btn";
        btn.textContent = "?";
        const titleEl = head.querySelector(".kus-lp__card-title");
        const title = titleEl ? Array.from(titleEl.childNodes).filter((node) => !(node instanceof HTMLElement && node.classList.contains("kus-lp__card-num"))).map((node) => node.textContent || "").join("").trim() : "";
        btn.setAttribute("aria-label", `${title ? `「${title}」の` : ""}説明を表示`);
        btn.title = "説明を表示";
        btn.setAttribute("aria-expanded", "false");
        const popEl = pop;
        const setOpen = (next) => {
          popEl.hidden = !next;
          btn.setAttribute("aria-expanded", String(next));
          btn.classList.toggle("kus-lp__help-btn--open", next);
        };
        btn.addEventListener("click", () => setOpen(popEl.hidden));
        const onEsc = (e) => {
          if (e.key !== "Escape" || popEl.hidden || e.isComposing) return;
          e.preventDefault();
          e.stopPropagation();
          setOpen(false);
          try {
            btn.focus({ preventScroll: true });
          } catch {
          }
        };
        btn.addEventListener("keydown", onEsc);
        const actions = head.querySelector(".kus-lp__card-actions");
        if (actions) actions.insertAdjacentElement("afterbegin", btn);
        else head.appendChild(btn);
      }
      for (const note of notes) {
        note.classList.remove("kus-lp__note--help");
        note.classList.add("kus-lp__help-item");
        pop.appendChild(note);
      }
    }
  }
  function makeDialog(opts) {
    const dialog = document.createElement("dialog");
    dialog.className = `kus-lp__dialog${opts.wide ? " kus-lp__dialog--wide" : ""}`;
    if (opts.id) dialog.id = opts.id;
    const titleId = `${opts.id || `kus-dialog-${Math.random().toString(36).slice(2, 8)}`}-title`;
    dialog.setAttribute("aria-labelledby", titleId);
    const head = document.createElement("div");
    head.className = "kus-lp__dialog-head";
    const title = document.createElement("h2");
    title.className = "kus-lp__dialog-title";
    title.id = titleId;
    title.textContent = opts.title;
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "kus-lp__dialog-close";
    closeBtn.textContent = "閉じる";
    closeBtn.setAttribute("aria-label", `${opts.title}を閉じる`);
    head.append(title, closeBtn);
    const body = document.createElement("div");
    body.className = "kus-lp__dialog-body";
    const foot = document.createElement("div");
    foot.className = "kus-lp__dialog-foot";
    const doneBtn = document.createElement("button");
    doneBtn.type = "button";
    doneBtn.className = "kus-lp__btn kus-lp__btn--sub";
    doneBtn.textContent = "閉じる";
    foot.appendChild(doneBtn);
    dialog.append(head, body, foot);
    let opener = null;
    function close() {
      if (!dialog.open) return;
      dialog.close();
    }
    function open() {
      if (dialog.open) return;
      opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
      const first = body.querySelector("input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled]),button:not([disabled])");
      try {
        (first || closeBtn).focus({ preventScroll: true });
      } catch {
      }
    }
    closeBtn.addEventListener("click", close);
    doneBtn.addEventListener("click", close);
    let pressedOnBackdrop = false;
    dialog.addEventListener("pointerdown", (e) => {
      pressedOnBackdrop = e.target === dialog;
    });
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog && pressedOnBackdrop) close();
      pressedOnBackdrop = false;
    });
    dialog.addEventListener("close", () => {
      const active2 = document.activeElement;
      const movedElsewhere = !!active2 && active2 !== document.body && active2 !== opener && !dialog.contains(active2);
      if (movedElsewhere || !opener?.isConnected) return;
      try {
        opener.focus({ preventScroll: true });
      } catch {
      }
    });
    return { dialog, body, open, close };
  }
  function makeDetails(title, opts = {}) {
    const d = document.createElement("details");
    d.className = "kus-lp__details";
    if (opts.open) d.open = true;
    const s = document.createElement("summary");
    s.textContent = title;
    const b = document.createElement("div");
    b.className = "kus-lp__details-body";
    d.appendChild(s);
    d.appendChild(b);
    return { details: d, body: b };
  }
  function makeAppTable(opts = {}) {
    const minRows = Math.max(1, opts.minRows ?? 1);
    const wrap = document.createElement("div");
    wrap.className = "kus-lp__apptable";
    const tableScroll = document.createElement("div");
    tableScroll.className = "kus-lp__apptable-scroll";
    const table = document.createElement("table");
    const thead = document.createElement("thead");
    thead.innerHTML = '<tr><th class="kus-lp__apptable-no" scope="col">#</th><th scope="col">アプリID</th><th scope="col">ゲストスペースID</th><th class="kus-lp__apptable-acts-h" scope="col">操作</th></tr>';
    table.appendChild(thead);
    const tbody = document.createElement("tbody");
    table.appendChild(tbody);
    tableScroll.appendChild(table);
    wrap.appendChild(tableScroll);
    const foot = document.createElement("div");
    foot.className = "kus-lp__apptable-foot";
    const addBtn = makeButton("＋ 行を追加", "sub");
    foot.appendChild(addBtn);
    if (opts.currentAppId && /^\d+$/.test(String(opts.currentAppId).trim())) {
      const curBtn = makeButton("現在のアプリ", "sub");
      curBtn.title = "今開いているアプリのIDを空き行に入れます";
      curBtn.addEventListener("click", () => {
        const id = String(opts.currentAppId).trim();
        const guest = String(
          opts.currentGuestId ?? (typeof location !== "undefined" ? extractGuestIdFromInput(location.pathname || "") : "")
        ).trim();
        if (rows.some((r) => rowAppId(r) === canonicalAppId(id) && r.guest.value.trim() === guest)) return;
        const empty = rows.find((r) => !r.app.value.trim());
        if (empty) {
          empty.app.value = id;
          empty.guest.value = guest;
          setAppName(empty, "");
          empty.app.focus();
        } else {
          insertRow(rows.length, id, guest, true);
        }
        emitChange();
      });
      foot.appendChild(curBtn);
    }
    const count = document.createElement("span");
    count.className = "kus-lp__apptable-count";
    foot.appendChild(count);
    wrap.appendChild(foot);
    const hint = document.createElement("div");
    hint.className = "kus-lp__apptable-hint";
    hint.textContent = "アプリIDは「100, 120, 130」のようにカンマ区切りでまとめて入力・貼り付けすると自動で行に分割されます。アプリURLの貼り付けにも対応しています。";
    wrap.appendChild(hint);
    const rows = [];
    function rowAppId(r) {
      return canonicalAppId(normalizeIdInputText(r.app.value).trim());
    }
    function getApps() {
      const seen = /* @__PURE__ */ new Set();
      const out = [];
      for (const r of rows) {
        const appId = rowAppId(r);
        if (!appId) continue;
        const guestId = normalizeIdInputText(r.guest.value).trim();
        const key = `${appId}::${guestId}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const row = { appId, guestId };
        if (r.appName) row.appName = r.appName;
        out.push(row);
      }
      return out;
    }
    function getAllRows() {
      return rows.map((r) => {
        const row = { appId: rowAppId(r), guestId: normalizeIdInputText(r.guest.value).trim() };
        if (r.appName) row.appName = r.appName;
        return row;
      });
    }
    function setAppName(entry, appName) {
      entry.appName = String(appName || "").trim();
      entry.name.textContent = entry.appName;
      entry.name.title = entry.appName ? `アプリ名: ${entry.appName}` : "";
      entry.name.classList.toggle("kus-lp__apptable-name--empty", !entry.appName);
    }
    function setRowValues(entry, appId, guestId, appName) {
      entry.app.value = appId;
      entry.guest.value = guestId;
      setAppName(entry, appName);
    }
    function refresh() {
      rows.forEach((r, i) => {
        const no = r.tr.querySelector(".kus-lp__apptable-no");
        if (no) no.textContent = String(i + 1);
        r.copyBtn.disabled = i === 0;
      });
      const n = getApps().length;
      count.textContent = n ? `${n} アプリ` : "未入力";
    }
    function emitChange() {
      refresh();
      opts.onChange?.(getApps());
    }
    function parseAppToken(token, fallbackGuest) {
      const trimmed = normalizeIdInputText(token).trim();
      if (!trimmed || /^\d+$/.test(trimmed)) return { appId: trimmed, guestId: fallbackGuest };
      const extractedApp = extractAppIdFromInput(trimmed);
      if (!extractedApp) return { appId: trimmed, guestId: fallbackGuest };
      const extractedGuest = extractGuestIdFromInput(trimmed);
      const guestId = extractedGuest || (/\/k\/\d+(?:[/?#]|$)/i.test(trimmed) ? "" : fallbackGuest);
      return { appId: extractedApp, guestId };
    }
    function distributeAppTokens(entry) {
      normalizeIdInputValue(entry.guest);
      const raw = normalizeIdInputText(entry.app.value);
      const guestVal = entry.guest.value.trim();
      if (!/[,、，\s]/.test(raw)) {
        const parsed = parseAppToken(raw, guestVal);
        if (parsed.appId !== entry.app.value || parsed.guestId !== guestVal) {
          entry.app.value = parsed.appId;
          entry.guest.value = parsed.guestId;
          setAppName(entry, "");
          return true;
        }
        return false;
      }
      const tokens = raw.split(/[,、，\s]+/).map((t) => t.trim()).filter(Boolean);
      if (tokens.length <= 1) {
        const parsed = parseAppToken(tokens[0] || "", guestVal);
        if (entry.app.value !== parsed.appId || entry.guest.value.trim() !== parsed.guestId) {
          entry.app.value = parsed.appId;
          entry.guest.value = parsed.guestId;
          setAppName(entry, "");
          return true;
        }
        return false;
      }
      const first = parseAppToken(tokens[0], guestVal);
      entry.app.value = first.appId;
      entry.guest.value = first.guestId;
      setAppName(entry, "");
      const start = rows.indexOf(entry);
      let last = entry;
      for (let k = 1; k < tokens.length; k += 1) {
        const next = parseAppToken(tokens[k], guestVal);
        last = insertRow(start + k, next.appId, next.guestId, false);
      }
      try {
        last.app.focus();
      } catch {
      }
      return true;
    }
    function removeRow(entry) {
      if (rows.length <= minRows) {
        entry.app.value = "";
        entry.guest.value = "";
        setAppName(entry, "");
        emitChange();
        return;
      }
      const idx = rows.indexOf(entry);
      if (idx >= 0) rows.splice(idx, 1);
      entry.tr.remove();
      emitChange();
    }
    function insertRow(index, appId = "", guestId = "", focus = false, appName = "") {
      const tr = document.createElement("tr");
      const tdNo = document.createElement("td");
      tdNo.className = "kus-lp__apptable-no";
      const tdApp = document.createElement("td");
      const tdGuest = document.createElement("td");
      const tdAct = document.createElement("td");
      tdAct.className = "kus-lp__apptable-acts";
      const app = makeInput({ placeholder: opts.appPlaceholder || "アプリID（カンマ区切りで複数可）", ariaLabel: "アプリID", idInput: true });
      const guest = makeInput({ placeholder: opts.guestPlaceholder || "空欄=通常スペース", ariaLabel: "ゲストスペースID", idInput: true });
      app.value = appId;
      guest.value = guestId;
      const name = document.createElement("div");
      name.className = "kus-lp__apptable-name";
      const copyBtn = makeButton("↑コピー", "sub");
      copyBtn.title = "上の行のアプリID・ゲストスペースIDをこの行へコピー";
      const dupBtn = makeButton("複製", "sub");
      dupBtn.title = "この行を下に複製";
      const delBtn = makeButton("×", "ghost");
      delBtn.title = "この行を削除";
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
      const entry = { tr, app, guest, name, appName: "", copyBtn };
      setAppName(entry, appName);
      copyBtn.addEventListener("click", () => {
        const idx = rows.indexOf(entry);
        if (idx <= 0) return;
        const prev = rows[idx - 1];
        app.value = prev.app.value;
        guest.value = prev.guest.value;
        setAppName(entry, prev.appName);
        app.focus();
        emitChange();
      });
      dupBtn.addEventListener("click", () => {
        const idx = rows.indexOf(entry);
        const ne = insertRow(idx + 1, app.value.trim(), guest.value.trim(), true, entry.appName);
        ne.app.focus();
        emitChange();
      });
      delBtn.addEventListener("click", () => removeRow(entry));
      app.addEventListener("input", () => {
        if (entry.appName) setAppName(entry, "");
        emitChange();
      });
      guest.addEventListener("input", emitChange);
      app.addEventListener("change", () => {
        if (distributeAppTokens(entry)) emitChange();
      });
      app.addEventListener("paste", (ev) => {
        const text = ev.clipboardData?.getData("text") || "";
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
      if (focus) app.focus();
      return entry;
    }
    addBtn.addEventListener("click", () => {
      const e = insertRow(rows.length, "", "", true);
      e.app.focus();
      emitChange();
    });
    function putApp(appId = "", guestId = "", o = {}) {
      const id = String(appId || "").trim();
      if (!id) return { action: "ignored", index: -1 };
      const guest = String(guestId || "").trim();
      const appName = String(o.appName || "").trim();
      const empty = rows.find((r) => !r.app.value.trim());
      const targetGuest = guest;
      const existing = rows.find((r) => rowAppId(r) === canonicalAppId(id) && r.guest.value.trim() === targetGuest);
      if (existing) {
        if (appName && existing.appName !== appName) {
          setAppName(existing, appName);
          emitChange();
        }
        if (o.focus) existing.app.focus();
        return { action: "existing", index: rows.indexOf(existing) };
      }
      if (empty) {
        setRowValues(empty, id, targetGuest, appName);
        if (o.focus) empty.app.focus();
        emitChange();
        return { action: "filled", index: rows.indexOf(empty) };
      }
      const entry = insertRow(rows.length, id, guest, !!o.focus, appName);
      emitChange();
      return { action: "added", index: rows.indexOf(entry) };
    }
    function putApps(list) {
      const result = { added: 0, filled: 0, existing: 0, ignored: 0 };
      const keyOf = (appId, guestId) => `${canonicalAppId(appId)}::${guestId}`;
      const existingByKey = /* @__PURE__ */ new Map();
      for (const r of rows) {
        const id = rowAppId(r);
        const key = keyOf(id, r.guest.value.trim());
        if (id && !existingByKey.has(key)) existingByKey.set(key, r);
      }
      const empties = rows.filter((r) => !r.app.value.trim());
      let changed = false;
      for (const item of Array.isArray(list) ? list : []) {
        const id = String(item?.appId || "").trim();
        if (!id) {
          result.ignored += 1;
          continue;
        }
        const guest = String(item?.guestId || "").trim();
        const appName = String(item?.appName || "").trim();
        const existing = existingByKey.get(keyOf(id, guest));
        if (existing) {
          if (appName && existing.appName !== appName) {
            setAppName(existing, appName);
            changed = true;
          }
          result.existing += 1;
          continue;
        }
        const empty = empties.shift();
        const entry = empty || insertRow(rows.length, id, guest, false, appName);
        if (empty) setRowValues(empty, id, guest, appName);
        existingByKey.set(keyOf(id, guest), entry);
        if (empty) result.filled += 1;
        else result.added += 1;
        changed = true;
      }
      if (changed) emitChange();
      return result;
    }
    function setApps(list) {
      rows.splice(0).forEach((r) => r.tr.remove());
      tbody.innerHTML = "";
      const src = Array.isArray(list) && list.length ? list : [{ appId: "", guestId: "" }];
      src.forEach((r) => insertRow(
        rows.length,
        String(r.appId || "").trim(),
        String(r.guestId || "").trim(),
        false,
        String(r.appName || "").trim()
      ));
      while (rows.length < minRows) insertRow(rows.length, "", "");
      emitChange();
    }
    setApps(opts.initial || []);
    return {
      element: wrap,
      getApps,
      getAllRows,
      first: () => {
        const r = rows[0];
        if (!r) return { appId: "", guestId: "" };
        const row = { appId: rowAppId(r), guestId: normalizeIdInputText(r.guest.value).trim() };
        if (r.appName) row.appName = r.appName;
        return row;
      },
      addRow: (appId = "", guestId = "", o = {}) => {
        insertRow(rows.length, appId, guestId, !!o.focus, String(o.appName || "").trim());
        emitChange();
      },
      putApp,
      putApps,
      setApps,
      clear: () => setApps([]),
      count: () => getApps().length
    };
  }
  async function liteRun(panel, busyMsg, fn, okMsg) {
    panel.setStatus(busyMsg, "busy");
    panel.setBusy(true);
    const token = activeRun();
    try {
      const out = await fn();
      const tone = panel.status.dataset.tone;
      const currentText = panel.status.querySelector(".kus-lp__status-text")?.textContent || "";
      const cancelled = /キャンセルしました/.test(currentText);
      if (cancelled && (tone === "busy" || tone === "ok")) {
        panel.setStatus(currentText, "info");
      } else if (okMsg && tone !== "err" && tone !== "warn" && tone !== "info") {
        panel.setStatus(okMsg, "ok");
      } else if (tone === "busy") {
        panel.setStatus(currentText || "完了", "ok");
      }
      if (token?.cancelled && !cancelled && panel.status.dataset.tone !== "err") {
        let base = panel.status.querySelector(".kus-lp__status-text")?.textContent || "";
        if (/^中止しています/.test(base)) base = okMsg || "処理が終わりました";
        panel.setStatus(/中止/.test(base) ? base : `${base}（中止を要求したため、途中で止めた項目があるかもしれません。結果を確認してください）`, "warn");
      }
      return out;
    } catch (e) {
      if (isRunCancelledError(e)) {
        panel.setStatus(token && token.writes > 0 ? "中止しました。次のリクエストの前で止めました。途中まで書き込んだ内容は取り消していません。" : "中止しました。次のリクエストの前で止めました（書き込みは行っていません）。", "warn");
        return void 0;
      }
      const message = String(e?.message || e || "不明なエラー");
      const lines = message.split("\n").map((line) => line.trim()).filter(Boolean);
      const [first, ...rest] = lines.length ? lines : [message];
      const details = summarizeKintoneErrorDetails(kintoneErrorDetailsOf(e));
      const withDetails = (text) => details.length ? `${text}
${details.map((line) => `・${line}`).join("\n")}` : text;
      if (e?.partialSuccess === true || e?.writeUnconfirmed === true) {
        const logNote = rest.length ? /[）)]$/.test(first) ? "。詳細は下のログを確認してください" : "（詳細は下のログ）" : "";
        panel.setStatus(withDetails(`${first}${logNote}`), "warn");
        if (rest.length) panel.setResult(lines.join("\n"));
        return void 0;
      }
      if (token?.cancelled && (e?.cancelReport === true || /^中止しました/.test(first))) {
        panel.setStatus(`${first}${rest.length ? "（詳細は下のログ）" : ""}`, "warn");
        if (rest.length) panel.setResult(lines.join("\n"));
        return void 0;
      }
      if (token?.cancelled) {
        panel.setStatus(withDetails(`エラー: ${first}（中止の要求後に失敗しました${rest.length ? "。詳細は下のログ" : ""}）`), "err");
        if (rest.length) panel.setResult(lines.join("\n"));
        return void 0;
      }
      panel.setStatus(withDetails(`エラー: ${first}${rest.length ? "（詳細は下のログ）" : ""}`), "err");
      if (rest.length) panel.setResult(lines.join("\n"));
      return void 0;
    } finally {
      panel.setBusy(false);
    }
  }

  // src/entries/liteWorkflow.ts
  var CSS2 = `
.kus-wf.kus-lp{width:min(920px,calc(100vw - 32px));max-height:calc(100dvh - 32px);top:16px;right:16px;border-radius:18px}
.kus-wf .kus-lp__hero{background:#172033;padding:16px 22px}
.kus-wf .kus-lp__badge-row{margin-top:6px}
.kus-wf .kus-lp__body{padding:0;display:flex;flex-direction:column;overflow:hidden;min-height:0;background:#f5f7fa}
.kus-wf .kus-lp__hint{margin:0;padding:10px 22px;border-radius:0;flex-shrink:0}
.kus-wf [hidden]{display:none!important}
.kus-wf .kus-lp__card{padding:16px;border-radius:14px;min-width:0}
.kus-wf .kus-lp__card-head{flex-wrap:wrap}
.kus-wf .kus-lp__row{min-width:0;flex-wrap:wrap}
.kus-wf :is(input,select,textarea){max-width:100%;box-sizing:border-box}
.kus-wf .kus-lp__input{min-width:0}
.kus-wf .kus-lp__file{min-width:0;width:100%}
.kus-wf .kus-lp__btn{white-space:normal}
.kus-wf .kus-lp__tab-panel{min-width:0}
.kus-wf .kus-lp__note{overflow-wrap:anywhere}
.kus-wf :is(button,input,select,textarea,summary):focus-visible,.kus-wf-nav button:focus-visible{outline:3px solid #2563eb;outline-offset:3px}
.kus-wf-nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:10px 22px;background:#fff;border-bottom:1px solid #e2e8f0;flex-shrink:0}
.kus-wf-nav button{font-family:inherit;font-size:13.5px;font-weight:600;line-height:1.4;border:2px solid #e2e8f0;padding:9px 10px;border-radius:9px;background:#fff;color:#475569;cursor:pointer;position:relative}
/* 段階の状態: 現在（濃い青・太字）、済み（緑・左端に印）、これから（灰色） */
.kus-wf-nav button[aria-selected=true],.kus-wf-nav button[aria-current=step]{background:#1d4ed8;border-color:#1d4ed8;color:#fff;font-weight:700;box-shadow:0 2px 8px rgba(29,78,216,.28)}
.kus-wf-nav button[data-state=done]{background:#ecfdf5;border-color:#a7f3d0;color:#065f46}
.kus-wf-nav button[data-state=done]::before{content:'';position:absolute;left:0;top:0;bottom:0;width:5px;border-radius:7px 0 0 7px;background:#10b981}
.kus-wf-nav button[data-state=upcoming]{color:#64748b;background:#f8fafc}
.kus-wf-nav button:disabled{opacity:.5;cursor:not-allowed}
.kus-wf-canvas{overflow:auto;min-height:0;min-width:0;flex:1;padding:18px 22px;scroll-padding:16px}
.kus-wf-stage{min-width:0}
.kus-wf-heading{margin:0 0 4px;font-size:20px;color:#0f172a}
.kus-wf-intro{margin:0 0 16px;color:#64748b;font-size:13px}
.kus-wf-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px;margin-bottom:16px}
.kus-wf-action{padding:12px;border:1px solid #cbd5e1;border-radius:10px;background:white;cursor:pointer;display:grid;grid-template-columns:18px 1fr;gap:8px;font-size:13px;min-width:0;align-items:start}
.kus-wf-action:has(input:checked){border-color:#60a5fa;background:#eff6ff}
.kus-wf-action strong{display:block;color:#0f172a}
.kus-wf-action small{display:block;margin-top:3px;color:#64748b;font-size:12.5px;line-height:1.5}
.kus-wf-action em{display:inline-block;font-size:12.5px;font-style:normal;color:#9a3412;margin-top:5px}
.kus-wf-action--more{grid-template-columns:1fr;text-align:left;font-family:inherit;color:#1d4ed8;border-style:dashed}
.kus-wf-action--more[aria-pressed=true]{border-style:solid;border-color:#60a5fa;background:#eff6ff}
.kus-wf-action--more strong{color:#1d4ed8}
.kus-wf-action--more[aria-pressed=true] strong{color:#0f172a}
.kus-wf-advanced{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:4px 0 16px;padding:10px 14px;border:1px dashed #cbd5e1;border-radius:10px;background:#fff}
.kus-wf-advanced__copy{font-size:13px;color:#475569;min-width:0;flex:1}
.kus-wf-advanced__btn{flex-shrink:0}
.kus-wf-dialog-status{flex:1 1 12em;min-width:0;max-height:6em;overflow:auto;align-self:center;padding:6px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;color:#334155;font-size:13px;line-height:1.5}
.kus-wf-dialog-status[hidden]{display:none}
.kus-wf-dialog-status[data-tone=ok]{background:#ecfdf5;border-color:#a7f3d0;color:#065f46}
.kus-wf-dialog-status[data-tone=warn]{background:#fffbeb;border-color:#fde68a;color:#92400e}
.kus-wf-dialog-status[data-tone=err]{background:#fef2f2;border-color:#fecaca;color:#991b1b}
.kus-wf-summary{margin:0;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:4px 16px}
.kus-wf-summary>div{display:grid;grid-template-columns:140px minmax(0,1fr);gap:16px;padding:12px 0;border-bottom:1px solid #eef2f6}
.kus-wf-summary>div:last-child{border:0}
.kus-wf-summary dt{color:#64748b;font-size:13px}
.kus-wf-summary dd{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;color:#0f172a;font-size:14px}
.kus-wf-notice{padding:12px;border:1px solid #bfdbfe;background:#eff6ff;border-radius:10px;margin:14px 0;color:#1e40af;font-size:13px;overflow-wrap:anywhere;white-space:pre-wrap}
.kus-wf-notice[data-write=true]{border-color:#fed7aa;background:#fff7ed;color:#9a3412}
.kus-wf-footer{padding:12px 22px;background:#fff;border-top:1px solid #e2e8f0;flex-shrink:0}
.kus-wf-footer-row{display:flex;align-items:center;gap:12px}
.kus-wf-footer-copy{flex:1;min-width:0;font-size:13px;color:#475569;overflow-wrap:anywhere}
.kus-wf-footer-buttons{display:flex;gap:8px;flex-shrink:0}
.kus-wf-footer-buttons button{min-height:42px;max-width:320px}
.kus-wf-footer .kus-lp__status{margin-top:8px}
.kus-wf-footer .kus-lp__status-text{max-height:44px;overflow:auto}
.kus-wf .kus-lp__result{white-space:pre-wrap;max-height:none;overflow-wrap:anywhere}
.kus-wf .kus-lp__apptable-scroll{overflow:auto}
.kus-wf-jump{border:1px solid #e2e8f0;border-radius:12px;margin-bottom:14px}
@media(max-width:720px){
 .kus-wf.kus-lp{width:calc(100vw - 16px);max-height:calc(100dvh - 16px);top:8px;right:8px}
 .kus-wf .kus-lp__hero{padding:12px 16px}
 .kus-wf .kus-lp__hint{padding:8px 16px;font-size:12.5px}
 .kus-wf-nav{padding:8px;gap:4px}
 .kus-wf-nav button{padding:9px 3px;font-size:12.5px}
 .kus-wf-canvas{padding:16px}
 .kus-wf .kus-lp__card{padding:12px}
 .kus-wf-actions{grid-template-columns:1fr}
 .kus-wf-summary>div{grid-template-columns:1fr;gap:4px}
 .kus-wf-footer{padding:10px 16px}
 .kus-wf-footer-row{display:block}
 .kus-wf-footer-buttons{display:flex;margin-top:8px}
 .kus-wf-footer-buttons button{flex:1;min-width:0;max-width:none}
}
`;
  function ensureStyles() {
    if (document.getElementById("kus-workflow-style")) return;
    const style = document.createElement("style");
    style.id = "kus-workflow-style";
    style.textContent = CSS2;
    document.head.appendChild(style);
  }
  function foldWorkflowSection(title, ...nodes) {
    const details = makeDetails(title);
    details.body.append(...nodes);
    return details.details;
  }
  function connectionSummary(appId, guestId = "", environment = "本番") {
    return `#${appId || "未入力"}${guestId ? `（ゲスト ${guestId}）` : ""} · ${environment}`;
  }
  function installLiteWorkflow(panel, options) {
    ensureStyles();
    panel.root.classList.add("kus-wf");
    const nav = document.createElement("nav");
    nav.className = "kus-wf-nav";
    nav.setAttribute("role", "tablist");
    nav.setAttribute("aria-label", "操作の手順");
    const canvas = document.createElement("div");
    canvas.className = "kus-wf-canvas";
    const setup = document.createElement("section");
    const review = document.createElement("section");
    const result = document.createElement("section");
    const stages = [setup, review, result];
    const labels = ["1 対象と操作", "2 内容を確認", "3 実行結果"];
    const headings = ["対象と操作を選ぶ", "この内容で実行します", "実行結果を確認"];
    const tabs = labels.map((label, index) => {
      const tab = makeButton(label, "ghost");
      tab.id = `${panel.root.id}-workflow-tab-${index}`;
      tab.setAttribute("role", "tab");
      const stage = stages[index];
      stage.id = `${panel.root.id}-workflow-stage-${index}`;
      stage.className = "kus-wf-stage";
      stage.setAttribute("role", "tabpanel");
      stage.setAttribute("aria-labelledby", tab.id);
      tab.setAttribute("aria-controls", stage.id);
      const heading = document.createElement("h2");
      heading.className = "kus-wf-heading";
      heading.textContent = headings[index];
      stage.appendChild(heading);
      tab.addEventListener("click", () => show(index));
      tab.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const next2 = event.key === "Home" ? 0 : event.key === "End" ? 2 : (index + (event.key === "ArrowRight" ? 1 : 2)) % 3;
        show(next2);
      });
      nav.appendChild(tab);
      canvas.appendChild(stage);
      return tab;
    });
    const intro = document.createElement("p");
    intro.className = "kus-wf-intro";
    intro.textContent = "入力後に対象と条件を確認してから実行できます。";
    setup.appendChild(intro);
    const choices = document.createElement("div");
    choices.className = "kus-wf-actions";
    choices.setAttribute("role", "radiogroup");
    choices.setAttribute("aria-label", "行う操作");
    let selected = options.actions[0];
    const hiddenActions = document.createElement("div");
    hiddenActions.hidden = true;
    const primaryCount = Math.max(1, Math.floor(options.primaryActions ?? 3));
    const hasMore = options.actions.length > primaryCount;
    const moreDialog = hasMore ? makeDialog({ title: "ほかの操作を選ぶ", id: `${panel.root.id}-more-actions` }) : null;
    const moreChoices = document.createElement("div");
    moreChoices.className = "kus-wf-actions";
    moreChoices.setAttribute("role", "radiogroup");
    moreChoices.setAttribute("aria-label", "ほかの操作");
    const moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.className = "kus-wf-action kus-wf-action--more";
    moreBtn.setAttribute("aria-haspopup", "dialog");
    moreBtn.setAttribute("aria-pressed", "false");
    const moreTitle = document.createElement("strong");
    const moreCopy = document.createElement("small");
    const moreWrap = document.createElement("span");
    moreWrap.append(moreTitle, moreCopy);
    moreBtn.appendChild(moreWrap);
    function refreshMore() {
      if (!hasMore) return;
      const index = options.actions.indexOf(selected);
      const outside = index >= primaryCount;
      moreBtn.setAttribute("aria-pressed", String(outside));
      moreTitle.textContent = outside ? selected.label : `ほかの操作…（${options.actions.length - primaryCount} 件）`;
      moreCopy.textContent = outside ? `${selected.description} 変更するには押してください。` : options.actions.slice(primaryCount).map((action) => action.label).join(" / ");
    }
    moreBtn.addEventListener("click", () => moreDialog?.open());
    options.actions.forEach((action, index) => {
      const label = document.createElement("label");
      label.className = "kus-wf-action";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = `${panel.root.id}-workflow-action`;
      radio.value = action.id;
      radio.checked = index === 0;
      radio.setAttribute("aria-label", action.label);
      const copy = document.createElement("span");
      const title = document.createElement("strong");
      title.textContent = action.label;
      const description = document.createElement("small");
      description.textContent = action.description;
      copy.append(title, description);
      if (action.writes) {
        const badge = document.createElement("em");
        badge.textContent = "書き込みあり · 実行前に対象を確認";
        copy.appendChild(badge);
      }
      radio.addEventListener("change", () => {
        selected = action;
        reviewedSignature = "";
        action.onSelect?.();
        refresh();
      });
      label.append(radio, copy);
      if (hasMore && index >= primaryCount) {
        moreChoices.appendChild(label);
        radio.addEventListener("change", () => {
          refreshMore();
          moreDialog?.close();
        });
        radio.addEventListener("click", () => {
          if (radio.checked) moreDialog?.close();
        });
      } else {
        choices.appendChild(label);
        if (hasMore) radio.addEventListener("change", refreshMore);
      }
      hiddenActions.appendChild(action.button);
    });
    if (hasMore && moreDialog) {
      choices.appendChild(moreBtn);
      moreDialog.body.appendChild(moreChoices);
      panel.root.appendChild(moreDialog.dialog);
      refreshMore();
    }
    if (options.actions.length > 1) setup.appendChild(choices);
    setup.append(...options.setup);
    const advancedDialog = options.advanced?.length ? makeDialog({ title: options.advancedLabel || "詳細設定", id: `${panel.root.id}-advanced`, wide: true }) : null;
    if (advancedDialog && options.advanced) {
      advancedDialog.body.append(...options.advanced);
      panel.root.appendChild(advancedDialog.dialog);
      const row = document.createElement("div");
      row.className = "kus-wf-advanced";
      const copy = document.createElement("div");
      copy.className = "kus-wf-advanced__copy";
      copy.textContent = options.advancedCopy || "ふだん使わない設定はポップアップにまとめています。";
      const btn = makeButton(`${options.advancedLabel || "詳細設定"}…`, "sub");
      btn.classList.add("kus-wf-advanced__btn");
      btn.setAttribute("aria-haspopup", "dialog");
      btn.addEventListener("click", () => advancedDialog.open());
      row.append(copy, btn);
      setup.appendChild(row);
    }
    attachCardHelp(setup);
    if (advancedDialog) attachCardHelp(advancedDialog.body);
    const summary = document.createElement("dl");
    summary.className = "kus-wf-summary";
    const notice = document.createElement("div");
    notice.className = "kus-wf-notice";
    review.append(summary, notice);
    const resultNote = document.createElement("div");
    resultNote.className = "kus-wf-notice";
    resultNote.textContent = "まだ実行していません。対象と操作を選んでください。";
    result.append(resultNote, ...options.results || [], panel.result);
    options.results?.forEach((element) => {
      element.hidden = true;
    });
    const footer = document.createElement("footer");
    footer.className = "kus-wf-footer";
    const footerRow = document.createElement("div");
    footerRow.className = "kus-wf-footer-row";
    const footerCopy = document.createElement("div");
    footerCopy.className = "kus-wf-footer-copy";
    footerCopy.setAttribute("aria-live", "polite");
    const buttons = document.createElement("div");
    buttons.className = "kus-wf-footer-buttons";
    const back = makeButton("対象・条件を変更", "sub");
    const next = makeButton("内容を確認する", "primary");
    const execute = makeButton(selected.label, "primary");
    buttons.append(back, next, execute);
    footerRow.append(footerCopy, buttons);
    footer.append(footerRow, panel.status);
    const hint = panel.body.querySelector(".kus-lp__hint");
    panel.body.replaceChildren(...hint ? [hint] : [], nav, canvas, footer, hiddenActions);
    let active2 = 0;
    let busy = false;
    let pending = null;
    let reviewedSignature = "";
    let lastContext = "";
    const signature = () => JSON.stringify([selected.id, selected.summary(), Array.from(panel.root.querySelectorAll(".kus-wf-stage:first-of-type input,.kus-wf-stage:first-of-type select,.kus-wf-stage:first-of-type textarea,dialog input,dialog select,dialog textarea")).map((input) => [input.value, input instanceof HTMLInputElement ? input.checked : null, input instanceof HTMLInputElement && input.files ? Array.from(input.files).map((file) => [file.name, file.size, file.lastModified]) : null])]);
    function show(index) {
      if (busy) return;
      const problem = index === 1 ? selected.validate() : "";
      if (problem) {
        panel.setStatus(problem, "warn");
        return;
      }
      active2 = index;
      if (index === 1) {
        summary.replaceChildren();
        for (const [label, value] of [["操作", selected.label], ...selected.summary()]) {
          const row = document.createElement("div");
          const term = document.createElement("dt");
          const description = document.createElement("dd");
          term.textContent = label;
          description.textContent = value;
          row.append(term, description);
          summary.appendChild(row);
        }
        reviewedSignature = signature();
      }
      stages.forEach((stage, i) => {
        stage.hidden = i !== active2;
        tabs[i].setAttribute("aria-selected", String(i === active2));
        tabs[i].tabIndex = i === active2 ? 0 : -1;
        tabs[i].dataset.state = i === active2 ? "current" : i < active2 ? "done" : "upcoming";
      });
      canvas.scrollTop = 0;
      tabs[index].focus({ preventScroll: true });
      refresh();
    }
    function refresh() {
      const problem = busy ? "" : selected.validate();
      const fresh = !busy && active2 === 1 && reviewedSignature === signature();
      next.hidden = active2 !== 0;
      execute.hidden = active2 !== 1;
      back.hidden = active2 === 0;
      next.disabled = busy || !!problem;
      execute.disabled = busy || !!problem || !fresh;
      execute.textContent = selected.label;
      execute.classList.toggle("kus-lp__btn--danger", !!selected.writes);
      tabs[1].disabled = busy || !!problem;
      footerCopy.textContent = busy ? "処理中です。完了すると結果を表示します。" : problem || (active2 === 0 ? `${selected.label} · 対象と条件を確認してください。` : active2 === 1 ? fresh ? "表示内容を確認し、実行してください。" : "条件が変わりました。対象・条件に戻って確認してください。" : "結果を確認してから、次の操作へ進めます。");
      notice.dataset.write = String(!!selected.writes);
      notice.textContent = selected.description + (selected.writes ? "\n書き込み先と内容を確認してください。続いて、変更内容の最終確認が表示されます。" : "\nアプリ設定やレコードの書き込みは行いません。");
      panel.setPrimaryAction(next);
    }
    back.addEventListener("click", () => show(0));
    next.addEventListener("click", () => show(1));
    function finish() {
      if (!pending) return;
      const status = panel.status.querySelector(".kus-lp__status-text")?.textContent || "";
      const tone = panel.status.dataset.tone || "";
      if ((tone === "info" || tone === "warn" || tone === "neutral") && /キャンセルしました/.test(status)) {
        pending = null;
        refresh();
        return;
      }
      resultNote.textContent = `${lastContext}
${status}`;
      resultNote.dataset.write = String(!!pending.writes);
      const showResults = !options.resultActions || options.resultActions.includes(pending.id);
      options.results?.forEach((element) => {
        element.hidden = !showResults;
      });
      pending = null;
      reviewedSignature = "";
      show(2);
    }
    execute.addEventListener("click", () => {
      if (busy || pending || selected.validate() || reviewedSignature !== signature()) return;
      pending = selected;
      options.beforeRun?.(selected.id);
      panel.setResult("");
      options.results?.forEach((element) => {
        element.hidden = true;
      });
      lastContext = `${selected.label}
${selected.summary().map(([key, value]) => `${key}: ${value}`).join("\n")}`;
      selected.button.click();
      if (!busy) finish();
    });
    const originalBusy = panel.setBusy;
    const disabled = /* @__PURE__ */ new Map();
    panel.setBusy = (value) => {
      busy = value;
      panel.root.setAttribute("aria-busy", String(value));
      canvas.inert = value;
      nav.inert = value;
      if (value) {
        panel.root.querySelectorAll("input,button,select,textarea").forEach((input) => {
          if (input.classList.contains("kus-lp__toggle") || input.classList.contains("kus-lp__cancel")) return;
          disabled.set(input, input.disabled);
          input.disabled = true;
        });
      } else {
        disabled.forEach((wasDisabled, input) => {
          input.disabled = wasDisabled;
        });
        disabled.clear();
        finish();
        refresh();
      }
      originalBusy(value);
    };
    const originalStatus = panel.setStatus;
    const dialogStatuses = [advancedDialog, moreDialog].filter(Boolean).map((d) => {
      const el = document.createElement("div");
      el.className = "kus-wf-dialog-status";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      el.hidden = true;
      d.dialog.querySelector(".kus-lp__dialog-foot")?.insertAdjacentElement("afterbegin", el);
      return { dialog: d.dialog, el };
    });
    panel.setStatus = (message, tone) => {
      originalStatus(message, tone);
      for (const { dialog, el } of dialogStatuses) {
        if (!dialog.open) {
          el.hidden = true;
          continue;
        }
        el.textContent = message || "";
        el.dataset.tone = tone || "neutral";
        el.hidden = !message;
      }
      refresh();
    };
    let refreshQueued = false;
    const scheduleRefresh = () => {
      if (refreshQueued) return;
      refreshQueued = true;
      queueMicrotask(() => {
        refreshQueued = false;
        refresh();
      });
    };
    for (const event of ["input", "change", "click"]) {
      setup.addEventListener(event, scheduleRefresh);
      panel.root.addEventListener(event, (e) => {
        if (e.target instanceof Element && e.target.closest("dialog")) scheduleRefresh();
      });
    }
    selected.onSelect?.();
    show(0);
    return { refresh, show };
  }

  // src/archive/crc32.ts
  var crcTable = null;
  function getCrcTable() {
    if (crcTable) return crcTable;
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i += 1) {
      let value = i;
      for (let bit = 0; bit < 8; bit += 1) {
        value = value & 1 ? 3988292384 ^ value >>> 1 : value >>> 1;
      }
      table[i] = value >>> 0;
    }
    crcTable = table;
    return table;
  }
  var CRC32_INITIAL = 4294967295;
  function crc32Update(state3, bytes) {
    const table = getCrcTable();
    let crc = state3;
    for (let i = 0; i < bytes.length; i += 1) {
      crc = table[(crc ^ bytes[i]) & 255] ^ crc >>> 8;
    }
    return crc >>> 0;
  }
  function crc32Finish(state3) {
    return (state3 ^ 4294967295) >>> 0;
  }

  // src/archive/lite-zip.ts
  var ZipLimitError = class extends RangeError {
    constructor(message) {
      super(message);
      this.name = "ZipLimitError";
    }
  };
  var LITE_ZIP_MAX_ENTRIES = 65535;
  var LITE_ZIP_MAX_BYTES = 4294967294;
  var LOCAL_HEADER_SIZE = 30;
  var CENTRAL_HEADER_SIZE = 46;
  var END_RECORD_SIZE = 22;
  var FLAG_UTF8_NAME = 2048;
  var METHOD_STORE = 0;
  var METHOD_DEFLATE = 8;
  var DEFAULT_MIME_TYPE = "application/zip";
  var INCOMPRESSIBLE_EXTENSIONS = /* @__PURE__ */ new Set([
    "zip",
    "gz",
    "tgz",
    "bz2",
    "xz",
    "7z",
    "rar",
    "jar",
    "xlsx",
    "xlsm",
    "docx",
    "pptx",
    "odt",
    "ods",
    "jpg",
    "jpeg",
    "png",
    "gif",
    "webp",
    "heic",
    "avif",
    "mp3",
    "m4a",
    "aac",
    "ogg",
    "mp4",
    "m4v",
    "mov",
    "webm",
    "mkv",
    "avi"
  ]);
  var sharedTextEncoder = null;
  var textEncoder = {
    encode(text) {
      if (!sharedTextEncoder) sharedTextEncoder = new TextEncoder();
      return sharedTextEncoder.encode(text);
    }
  };
  function isBlobLike(value) {
    const candidate = value;
    return !!candidate && typeof candidate === "object" && typeof candidate.size === "number" && typeof candidate.slice === "function" && typeof candidate.arrayBuffer === "function";
  }
  function toEntryData(name, data) {
    if (typeof data === "string") {
      const bytes = textEncoder.encode(data);
      return { bytes, blob: null, size: bytes.length };
    }
    if (isBlobLike(data)) return { bytes: null, blob: data, size: data.size };
    if (Object.prototype.toString.call(data) === "[object ArrayBuffer]") {
      const bytes = new Uint8Array(data);
      return { bytes, blob: null, size: bytes.length };
    }
    if (ArrayBuffer.isView(data)) {
      const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
      return { bytes, blob: null, size: bytes.length };
    }
    if (Array.isArray(data)) {
      const bytes = Uint8Array.from(data);
      return { bytes, blob: null, size: bytes.length };
    }
    throw new TypeError(`ZIP に入れられない形式のデータです: ${name}`);
  }
  function normalizeEntryName(raw) {
    const text = String(raw ?? "").replace(/\\/g, "/");
    if (!text || text.includes("\0")) throw new TypeError("ZIP 内のファイル名が空か、使えない文字を含んでいます");
    if (text.startsWith("/") || /^[A-Za-z]:\//.test(text)) {
      throw new TypeError(`ZIP 内のファイル名は相対パスにしてください: ${text}`);
    }
    const trailingSlash = text.endsWith("/");
    const segments = text.split("/").filter((segment) => segment !== "" && segment !== ".");
    if (segments.some((segment) => segment === "..")) {
      throw new TypeError(`ZIP 内のファイル名に .. は使えません: ${text}`);
    }
    if (!segments.length) throw new TypeError("ZIP 内のファイル名が空です");
    return segments.join("/") + (trailingSlash ? "/" : "");
  }
  function addFolderEntry(store, folderName) {
    if (store.get(folderName)?.isFolder) return;
    store.set(folderName, { name: folderName, isFolder: true, bytes: null, blob: null, size: 0, modifiedAt: /* @__PURE__ */ new Date() });
  }
  function addParentFolders(store, name) {
    const segments = name.replace(/\/$/, "").split("/");
    for (let i = 1; i < segments.length; i += 1) addFolderEntry(store, `${segments.slice(0, i).join("/")}/`);
  }
  var LiteZipFolder = class _LiteZipFolder {
    constructor(store, root2) {
      __publicField(this, "store");
      __publicField(this, "root");
      this.store = store;
      this.root = root2;
    }
    /** ファイルを追加する。同じ名前は後から追加したもので置き換える。 */
    file(name, data) {
      if (data === void 0 || data === null) throw new TypeError(`ZIP に入れるデータがありません: ${name}`);
      const fullName = normalizeEntryName(this.root + String(name));
      if (fullName.endsWith("/")) {
        addParentFolders(this.store, fullName);
        addFolderEntry(this.store, fullName);
        return this;
      }
      const entryData = toEntryData(fullName, data);
      addParentFolders(this.store, fullName);
      this.store.set(fullName, { name: fullName, isFolder: false, ...entryData, modifiedAt: /* @__PURE__ */ new Date() });
      return this;
    }
    /** フォルダを作り（無ければ空のフォルダとして残る）、そのフォルダへ追加できるオブジェクトを返す。 */
    folder(name) {
      const fullName = normalizeEntryName(`${this.root}${String(name)}/`);
      addParentFolders(this.store, fullName);
      addFolderEntry(this.store, fullName);
      return new _LiteZipFolder(this.store, fullName);
    }
    /** ファイルを削除する。フォルダ名なら配下ごと削除する。 */
    remove(name) {
      let fullName = normalizeEntryName(this.root + String(name));
      const exact = this.store.get(fullName);
      if (exact && !exact.isFolder) {
        this.store.delete(fullName);
        return this;
      }
      if (!fullName.endsWith("/")) fullName += "/";
      for (const key of Array.from(this.store.keys())) {
        if (key.startsWith(fullName)) this.store.delete(key);
      }
      return this;
    }
  };
  var deflateRawSupport = null;
  function isDeflateRawSupported() {
    if (deflateRawSupport !== null) return deflateRawSupport;
    try {
      deflateRawSupport = typeof CompressionStream === "function" && typeof Response === "function" && typeof Blob.prototype.stream === "function" && !!new CompressionStream("deflate-raw");
    } catch {
      deflateRawSupport = false;
    }
    return deflateRawSupport;
  }
  function extensionOf(name) {
    const base = name.slice(name.lastIndexOf("/") + 1);
    const dot = base.lastIndexOf(".");
    return dot > 0 ? base.slice(dot + 1).toLowerCase() : "";
  }
  function shouldTryDeflate(entry) {
    if (entry.size < 32) return false;
    return !INCOMPRESSIBLE_EXTENSIONS.has(extensionOf(entry.name));
  }
  async function computeCrc32(entry) {
    if (entry.bytes) return crc32Finish(crc32Update(CRC32_INITIAL, entry.bytes));
    const blob = entry.blob;
    let state3 = CRC32_INITIAL;
    if (typeof blob.stream === "function") {
      const reader = blob.stream().getReader();
      try {
        for (; ; ) {
          const { done, value } = await reader.read();
          if (done) break;
          state3 = crc32Update(state3, value);
        }
      } finally {
        reader.releaseLock();
      }
    } else {
      state3 = crc32Update(state3, new Uint8Array(await blob.arrayBuffer()));
    }
    return crc32Finish(state3);
  }
  async function deflateRaw(entry) {
    const source = entry.blob || new Blob([entry.bytes]);
    const compressed = source.stream().pipeThrough(new CompressionStream("deflate-raw"));
    return await new Response(compressed).blob();
  }
  function dosDateTime(date) {
    const year = date.getFullYear();
    if (!Number.isFinite(year) || year < 1980) return { dosDate: 1 << 5 | 1, dosTime: 0 };
    if (year > 2107) return { dosDate: 2107 - 1980 << 9 | 12 << 5 | 31, dosTime: 23 << 11 | 59 << 5 | 29 };
    return {
      dosDate: year - 1980 << 9 | date.getMonth() + 1 << 5 | date.getDate(),
      dosTime: date.getHours() << 11 | date.getMinutes() << 5 | Math.floor(date.getSeconds() / 2)
    };
  }
  function formatBytes(bytes) {
    if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)}GB`;
    if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)}MB`;
    return `${Math.ceil(bytes / 1024)}KB`;
  }
  function entryCountError(count) {
    return new ZipLimitError(`ZIP に入れるファイルとフォルダが ${count.toLocaleString("ja-JP")} 件あり、1 つの ZIP に入る上限（${LITE_ZIP_MAX_ENTRIES.toLocaleString("ja-JP")} 件）を超えています。対象を分けて、もう一度実行してください。`);
  }
  function sizeError(what, bytes) {
    return new ZipLimitError(`${what}が ${formatBytes(bytes)} 以上になるため、ZIP を作成できません（1 つの ZIP とその中の 1 ファイルは 4GB 未満までです）。対象を分けて、もう一度実行してください。`);
  }
  var LiteZip = class extends LiteZipFolder {
    constructor() {
      super(/* @__PURE__ */ new Map(), "");
    }
    /** ZIP を Blob として作る。取り込んだ順にエントリを書き、1 エントリずつ読み出す。 */
    async generateAsync(options = {}) {
      if (options.type !== void 0 && options.type !== "blob") {
        throw new TypeError(`ZIP の出力形式 ${String(options.type)} には対応していません`);
      }
      const entries = Array.from(this.store.values());
      if (entries.length > LITE_ZIP_MAX_ENTRIES) throw entryCountError(entries.length);
      const deflateWanted = options.compression !== "STORE" && isDeflateRawSupported();
      const encoded = entries.map((entry) => {
        const nameBytes = textEncoder.encode(entry.name);
        if (nameBytes.length > 65535) {
          throw new ZipLimitError(`ZIP 内のファイル名が長すぎます（${entry.name.slice(0, 40)}…）。名前を短くして、もう一度実行してください。`);
        }
        if (entry.size > LITE_ZIP_MAX_BYTES) throw sizeError(`ファイル「${entry.name}」`, entry.size);
        return nameBytes;
      });
      if (!deflateWanted) {
        let total = END_RECORD_SIZE;
        entries.forEach((entry, index) => {
          total += LOCAL_HEADER_SIZE + CENTRAL_HEADER_SIZE + 2 * encoded[index].length + entry.size;
          if (total > LITE_ZIP_MAX_BYTES) throw sizeError("ZIP 全体", total);
        });
      }
      const parts = [];
      const central = [];
      let offset = 0;
      for (let index = 0; index < entries.length; index += 1) {
        const entry = entries[index];
        const nameBytes = encoded[index];
        const { dosDate, dosTime } = dosDateTime(options.modifiedAt || entry.modifiedAt);
        let crc = 0;
        let method = METHOD_STORE;
        let compressedSize = entry.size;
        let body = null;
        if (!entry.isFolder && entry.size > 0) {
          crc = await computeCrc32(entry);
          body = entry.blob || entry.bytes;
          if (deflateWanted && shouldTryDeflate(entry)) {
            const compressed = await deflateRaw(entry);
            if (compressed.size < entry.size) {
              method = METHOD_DEFLATE;
              compressedSize = compressed.size;
              body = compressed;
            }
          }
        }
        const local = new Uint8Array(LOCAL_HEADER_SIZE + nameBytes.length);
        const localView = new DataView(local.buffer);
        localView.setUint32(0, 67324752, true);
        localView.setUint16(4, 20, true);
        localView.setUint16(6, FLAG_UTF8_NAME, true);
        localView.setUint16(8, method, true);
        localView.setUint16(10, dosTime, true);
        localView.setUint16(12, dosDate, true);
        localView.setUint32(14, crc, true);
        localView.setUint32(18, compressedSize, true);
        localView.setUint32(22, entry.size, true);
        localView.setUint16(26, nameBytes.length, true);
        local.set(nameBytes, LOCAL_HEADER_SIZE);
        const header = new Uint8Array(CENTRAL_HEADER_SIZE + nameBytes.length);
        const headerView = new DataView(header.buffer);
        headerView.setUint32(0, 33639248, true);
        headerView.setUint16(4, 20, true);
        headerView.setUint16(6, 20, true);
        headerView.setUint16(8, FLAG_UTF8_NAME, true);
        headerView.setUint16(10, method, true);
        headerView.setUint16(12, dosTime, true);
        headerView.setUint16(14, dosDate, true);
        headerView.setUint32(16, crc, true);
        headerView.setUint32(20, compressedSize, true);
        headerView.setUint32(24, entry.size, true);
        headerView.setUint16(28, nameBytes.length, true);
        headerView.setUint32(38, entry.isFolder ? 16 : 0, true);
        headerView.setUint32(42, offset, true);
        header.set(nameBytes, CENTRAL_HEADER_SIZE);
        central.push(header);
        parts.push(local);
        if (body && compressedSize > 0) parts.push(body);
        offset += local.length + compressedSize;
        if (offset > LITE_ZIP_MAX_BYTES) throw sizeError("ZIP 全体", offset);
      }
      let centralSize = 0;
      for (const header of central) {
        parts.push(header);
        centralSize += header.length;
      }
      if (offset + centralSize + END_RECORD_SIZE > LITE_ZIP_MAX_BYTES) throw sizeError("ZIP 全体", offset + centralSize + END_RECORD_SIZE);
      const end = new Uint8Array(END_RECORD_SIZE);
      const endView = new DataView(end.buffer);
      endView.setUint32(0, 101010256, true);
      endView.setUint16(8, central.length, true);
      endView.setUint16(10, central.length, true);
      endView.setUint32(12, centralSize, true);
      endView.setUint32(16, offset, true);
      parts.push(end);
      return new Blob(parts, { type: options.mimeType || DEFAULT_MIME_TYPE });
    }
  };

  // src/jszipLoader.ts
  function loadJSZipLite() {
    return Promise.resolve(LiteZip);
  }

  // src/tabs/run-cancel-summary.ts
  var CancelReportError = class extends Error {
    constructor(done, total, details = []) {
      super([formatCancelledHeadline(done, total), ...details.filter(Boolean)].join("\n"));
      __publicField(this, "cancelReport", true);
      __publicField(this, "done");
      __publicField(this, "total");
      this.name = "CancelReportError";
      this.done = done;
      this.total = total;
    }
  };
  function formatCancelledHeadline(done, total) {
    const safeTotal = Math.max(0, Math.floor(total));
    const safeDone = Math.min(safeTotal, Math.max(0, Math.floor(done)));
    return `中止しました（${safeDone}/${safeTotal} 件を処理、残り ${safeTotal - safeDone} 件は未実行）`;
  }
  function createCancelReport(done, total, details = []) {
    return new CancelReportError(done, total, details);
  }
  function isCancelReportError(error) {
    return !!error && typeof error === "object" && error.cancelReport === true;
  }
  function isCancelStop(error) {
    return isRunCancelledError(error) || isCancelReportError(error);
  }

  // src/tabs/record-query.ts
  function uniqueZipEntryName(used, base) {
    let cand = base;
    let n = 2;
    while (used.has(cand)) {
      const dot = base.lastIndexOf(".");
      cand = dot > 0 ? `${base.slice(0, dot)}_${n}${base.slice(dot)}` : `${base}_${n}`;
      n++;
    }
    used.add(cand);
    return cand;
  }

  // src/tabs/mermaid-loader.ts
  var MERMAID_VERSION = "10.6.1";
  var MERMAID_INTEGRITY = "sha384-+NGfjU8KzpDLXRHduEqW+ZiJr2rIg+cidUVk7B51R5xK7cHwMKQfrdFwGdrq1Bcz";
  var MERMAID_SCRIPT_SOURCES = Object.freeze([
    Object.freeze({ url: `https://cdn.jsdelivr.net/npm/mermaid@${MERMAID_VERSION}/dist/mermaid.min.js`, integrity: MERMAID_INTEGRITY }),
    Object.freeze({ url: `https://unpkg.com/mermaid@${MERMAID_VERSION}/dist/mermaid.min.js`, integrity: MERMAID_INTEGRITY })
  ]);
  var MERMAID_LOAD_TIMEOUT_MS = 3e4;
  var MERMAID_LOAD_FAILURE_MESSAGE = "図の描画ライブラリ（Mermaid）を読み込めないか、内容を検証できませんでした。ネットワークやブラウザの制限を確認してください。";
  var mermaidLoadPromise = null;
  function loadScript(source) {
    const { url, integrity } = source;
    return new Promise((resolve, reject) => {
      let cspViolation = null;
      const onPolicyViolation = (ev) => {
        const blocked = String(ev.blockedURI || "");
        if (blocked === url || blocked.includes("mermaid")) {
          cspViolation = ev;
        }
      };
      const existing = Array.from(document.querySelectorAll(`script[src="${url}"]`)).find((script) => script.getAttribute("integrity") === integrity && script.dataset.failed !== "1") || null;
      if (existing) {
        if (existing.dataset.loaded === "1") {
          resolve();
        } else {
          existing.addEventListener("load", () => resolve(), { once: true });
          existing.addEventListener("error", () => reject(new Error(`スクリプト読み込み失敗: ${url}`)), { once: true });
        }
        return;
      }
      const s = document.createElement("script");
      s.src = url;
      s.integrity = integrity;
      s.crossOrigin = "anonymous";
      s.async = true;
      document.addEventListener("securitypolicyviolation", onPolicyViolation, false);
      let settled = false;
      let timer;
      const finish = () => {
        settled = true;
        if (timer !== void 0) clearTimeout(timer);
        document.removeEventListener("securitypolicyviolation", onPolicyViolation, false);
      };
      s.onload = () => {
        if (settled) return;
        finish();
        s.dataset.loaded = "1";
        resolve();
      };
      s.onerror = () => {
        if (settled) return;
        finish();
        s.dataset.failed = "1";
        if (cspViolation) {
          reject(new Error(
            `スクリプト読み込み失敗(CSP): ${url} / directive=${cspViolation.effectiveDirective || "unknown"} / blocked=${cspViolation.blockedURI || "unknown"}`
          ));
          return;
        }
        reject(new Error(`スクリプト読み込み失敗（通信できないか、内容が固定版と一致しません）: ${url}`));
      };
      timer = setTimeout(() => {
        if (settled) return;
        finish();
        s.dataset.failed = "1";
        reject(new Error(`スクリプト読み込みが ${MERMAID_LOAD_TIMEOUT_MS / 1e3} 秒以内に完了しませんでした: ${url}`));
      }, MERMAID_LOAD_TIMEOUT_MS);
      document.head.appendChild(s);
    });
  }
  async function loadFirstAvailable(sources) {
    const failures = [];
    for (const source of sources) {
      try {
        await loadScript(source);
        return;
      } catch (e) {
        failures.push(e instanceof Error ? e.message : String(e));
      }
    }
    throw new Error(failures.join("\n") || "Mermaid.js の読み込みに失敗しました");
  }
  function loadMermaidScript() {
    if (!mermaidLoadPromise) {
      mermaidLoadPromise = loadFirstAvailable(MERMAID_SCRIPT_SOURCES).catch((err) => {
        mermaidLoadPromise = null;
        throw err;
      });
    }
    return mermaidLoadPromise;
  }

  // src/tabs/process-standalone.ts
  var initializedMermaid = /* @__PURE__ */ new WeakSet();
  async function ensureMermaid() {
    const w = window;
    if (!w.mermaid) await loadMermaidScript();
    if (!w.mermaid) throw new Error("Mermaid.js の読み込みに失敗しました");
    if (!initializedMermaid.has(w.mermaid) && typeof w.mermaid.initialize === "function") {
      w.mermaid.initialize({ startOnLoad: false, theme: "default", securityLevel: "strict" });
      initializedMermaid.add(w.mermaid);
    }
    return w.mermaid;
  }
  function neutralizeHtmlTagOpen(text) {
    return text.replace(/<(?=[A-Za-z/!?])/g, "＜");
  }
  function mermaidDisplayName(name) {
    return neutralizeHtmlTagOpen(String(name ?? "").replace(/[\r\n]+/g, " ").replace(/"/g, "'")).trim() || "(名称なし)";
  }
  function mermaidTransitionLabel(name) {
    return neutralizeHtmlTagOpen(String(name ?? "").replace(/[\r\n]+/g, " ").replace(/[:;]/g, "-").replace(/[#"]/g, "")).trim() || "(名称なし)";
  }
  function buildProcessMermaidSource(states, actions, highlightState) {
    const stateNames = Object.keys(states || {});
    const ids = /* @__PURE__ */ new Map();
    const idOf = (name) => {
      const key = String(name ?? "");
      let id = ids.get(key);
      if (!id) {
        id = `s${ids.size}`;
        ids.set(key, id);
      }
      return id;
    };
    const lines = ["stateDiagram-v2"];
    for (const st of stateNames) {
      lines.push(`    state "${mermaidDisplayName(st)}" as ${idOf(st)}`);
    }
    const validActions = (Array.isArray(actions) ? actions : []).filter((a) => a && a.from != null && a.to != null);
    for (const a of validActions) {
      for (const name of [String(a.from), String(a.to)]) {
        if (!ids.has(name)) lines.push(`    state "${mermaidDisplayName(name)}" as ${idOf(name)}`);
      }
    }
    const initial = findInitialState(states, validActions);
    const startStates = new Set(stateNames);
    for (const a of validActions) startStates.delete(String(a.to));
    if (initial != null) startStates.add(initial);
    for (const st of stateNames) {
      if (startStates.has(st)) lines.push(`    [*] --> ${idOf(st)}`);
    }
    for (const a of validActions) {
      lines.push(`    ${idOf(String(a.from))} --> ${idOf(String(a.to))} : ${mermaidTransitionLabel(a.name)}`);
    }
    if (validActions.length > 0) {
      const hasIncoming = new Set(validActions.map((a) => String(a.to)));
      const hasOutgoing = new Set(validActions.map((a) => String(a.from)));
      for (const st of stateNames) {
        if (hasIncoming.has(st) && !hasOutgoing.has(st)) {
          lines.push(`    ${idOf(st)} --> [*]`);
        }
      }
    }
    if (highlightState != null && highlightState !== "" && ids.has(String(highlightState))) {
      lines.push("");
      lines.push("    classDef current fill:#bbf7d0,stroke:#16a34a,stroke-width:2px,color:#0f172a");
      lines.push(`    class ${idOf(String(highlightState))} current`);
    }
    return lines.join("\n") + "\n";
  }
  function findInitialState(states, actions) {
    const names = Object.keys(states || {});
    if (!names.length) return null;
    const indexed = names.map((name) => {
      const raw = states?.[name]?.index;
      return { name, index: raw == null || String(raw).trim() === "" ? NaN : Number(raw) };
    }).filter((s) => Number.isFinite(s.index));
    if (indexed.length === names.length) {
      indexed.sort((a, b) => a.index - b.index);
      return indexed[0].name;
    }
    const remaining = new Set(names);
    for (const a of Array.isArray(actions) ? actions : []) {
      if (a?.to != null) remaining.delete(String(a.to));
    }
    return [...remaining][0] || names[0];
  }
  function validateProcessConnection(appId, guestId = "", preview) {
    const app = String(appId ?? "").trim();
    if (!/^[1-9]\d*$/.test(app)) throw new Error("アプリIDは正の数値で入力してください");
    const guest = String(guestId ?? "").trim();
    if (guest && !/^[1-9]\d*$/.test(guest)) throw new Error("ゲストIDは正の数値で入力してください");
    return preview === void 0 ? { appId: app, guestId: guest } : { appId: app, guestId: guest, preview: !!preview };
  }
  async function fetchProcessStatusSettings(connection) {
    const prefix = buildApiPrefix(connection.guestId || "", !!connection.preview);
    return apiGet(prefix, "/app/status.json", { app: connection.appId, lang: "user" });
  }
  function summarizeProcessStructure(states, actions, orphanActionCount = 0) {
    const stateObj = states && typeof states === "object" && !Array.isArray(states) ? states : {};
    const stateNames = Object.keys(stateObj);
    const validActions = (Array.isArray(actions) ? actions : []).filter(
      (a) => a && a.from != null && a.to != null && String(a.from).trim() && String(a.to).trim()
    );
    const startSet = new Set(stateNames);
    for (const a of validActions) startSet.delete(String(a.to));
    const initial = findInitialState(stateObj, validActions);
    if (initial != null && stateObj[initial]) startSet.add(initial);
    const startStates = stateNames.filter((s) => startSet.has(s));
    const endStates = stateNames.filter((s) => !validActions.some((a) => String(a.from) === s));
    const branchingStates = stateNames.filter((s) => validActions.filter((a) => String(a.from) === s).length >= 2);
    const undefinedSet = /* @__PURE__ */ new Set();
    for (const a of validActions) {
      if (!stateObj[String(a.from)]) undefinedSet.add(String(a.from));
      if (!stateObj[String(a.to)]) undefinedSet.add(String(a.to));
    }
    const undefinedStates = [...undefinedSet];
    const warnings = [];
    if (stateNames.length > 0 && !startStates.length) warnings.push("始点状態が見つかりません");
    if (stateNames.length > 0 && validActions.length > 0 && !endStates.length) warnings.push("終端状態（完了状態）がありません（循環のみのフロー）");
    if (undefinedStates.length) warnings.push(`未定義の状態を参照するアクションがあります（${undefinedStates.join(", ")}）`);
    if (orphanActionCount > 0) warnings.push(`from/to 未設定のアクション ${orphanActionCount}件を除外しました`);
    return {
      stateCount: stateNames.length,
      actionCount: validActions.length,
      startStates,
      endStates,
      branchingStates,
      undefinedStates,
      orphanActionCount,
      warnings
    };
  }
  function renderProcessStructureSummaryHtml(summary) {
    const chip = (label, val, color) => `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:9999px;background:${color}1a;color:${color};font-size:11px;font-weight:600">${esc(label)} <span>${esc(String(val))}</span></span>`;
    const warningHtml = summary.warnings.length ? `<div style="margin-top:6px;color:#b45309;font-size:11px;line-height:1.5">⚠ ${summary.warnings.map(esc).join(" / ")}</div>` : "";
    return `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
    ${chip("状態", summary.stateCount, "#0f172a")}
    ${chip("アクション", summary.actionCount, "#1e40af")}
    ${chip("始点", summary.startStates.join(", ") || "なし", "#16a34a")}
    ${chip("終端", summary.endStates.join(", ") || "なし", "#9333ea")}
    ${chip("分岐状態", summary.branchingStates.length, "#d97706")}
  </div>${warningHtml}`;
  }
  function describeStateAssignee(stateDef) {
    const assignee = stateDef?.assignee;
    if (!assignee || typeof assignee !== "object") return "作業者設定: なし";
    const entities = Array.isArray(assignee.entities) ? assignee.entities : [];
    if (!entities.length) return "作業者設定: なし";
    const labels = entities.map((item) => {
      const ent = item?.entity || item;
      const code = String(ent?.code || "").trim();
      const type = String(ent?.type || "").trim();
      const sub = item?.includeSubs ? "（下位組織含む）" : "";
      if (type === "CREATOR") return "作成者";
      return `${code || type || "未設定"}${sub}`;
    });
    const mode = assigneeTypeLabel(assignee.type);
    return `作業者${mode ? `（${mode}）` : ""}: ${labels.join(", ")}`;
  }
  function assigneeTypeLabel(type) {
    const key = String(type ?? "").trim().toUpperCase();
    return Object.prototype.hasOwnProperty.call(PROCESS_ASSIGNEE_TYPE_JP, key) ? PROCESS_ASSIGNEE_TYPE_JP[key] : key;
  }
  function describeSimActionCondition(action) {
    if (!action) return "";
    const cond = String(action.filterCond || "").trim();
    const typeNote = action.type === "SECONDARY" ? "（作業者以外も実行可）" : "";
    return `実行条件: ${cond || "条件なし"}${typeNote}`;
  }
  function renderFallbackFlowHtml(states, actions, highlightState, reason) {
    const stateList = Object.keys(states || {});
    const transitions = (actions || []).map((a) => {
      const from = esc(a.from || "");
      const to = esc(a.to || "");
      const name = esc(a.name || "");
      const current = highlightState && (a.from === highlightState || a.to === highlightState);
      const style = current ? ' style="background:#dcfce7"' : "";
      return `<tr${style}><td>${from}</td><td>${name}</td><td>${to}</td></tr>`;
    }).join("");
    const stateHtml = stateList.map((s) => {
      const isCurrent = highlightState === s;
      const style = isCurrent ? "background:#bbf7d0;border-color:#16a34a" : "background:#f8fafc;border-color:#cbd5e1";
      return `<span style="display:inline-block;margin:2px;padding:2px 8px;border:1px solid;${style};border-radius:9999px">${esc(s)}</span>`;
    }).join("");
    return `
    <div style="color:#334155;font-size:12px;line-height:1.5">
      <div style="margin-bottom:8px;color:#b45309">${esc(reason)}</div>
      <div style="margin-bottom:8px">${stateHtml || '<span style="color:#94a3b8">状態なし</span>'}</div>
      <table style="width:100%;border-collapse:collapse;font-size:12px">
        <thead><tr><th style="text-align:left;border-bottom:1px solid #cbd5e1;padding:4px">From</th><th style="text-align:left;border-bottom:1px solid #cbd5e1;padding:4px">Action</th><th style="text-align:left;border-bottom:1px solid #cbd5e1;padding:4px">To</th></tr></thead>
        <tbody>${transitions || '<tr><td colspan="3" style="padding:6px;color:#94a3b8">遷移なし</td></tr>'}</tbody>
      </table>
    </div>
  `;
  }
  function bindStandaloneProcessSimulation(states, actions, simUi, options) {
    let current = null;
    let history = [];
    const { container, current: curEl, select, startBtn, execBtn, undoBtn, historyEl, detailEl, copyHistoryBtn } = simUi;
    const { isCurrent, commitStatus, renderMermaid } = options;
    container.style.display = "block";
    const getAvailableActions = () => current ? actions.filter((a) => a.from === current) : [];
    const updateDetail = () => {
      if (!detailEl) return;
      if (!current) {
        detailEl.textContent = "「最初から開始」を押すと、各状態の作業者設定と選択アクションの実行条件を表示します。";
        return;
      }
      const avail = getAvailableActions();
      const idx = Number(select.value);
      const selectedAction = Number.isFinite(idx) ? avail[idx] : avail[0];
      const parts = [describeStateAssignee(states?.[current])];
      if (selectedAction) parts.push(describeSimActionCondition(selectedAction));
      detailEl.textContent = parts.filter(Boolean).join(" / ");
    };
    const updateHistory = () => {
      if (undoBtn) undoBtn.disabled = history.length === 0;
      if (copyHistoryBtn) {
        copyHistoryBtn.disabled = !current && history.length === 0;
        copyHistoryBtn.__getSimHistoryText = () => formatProcessSimulationHistory(history, current, states);
      }
      if (!historyEl) return;
      if (!history.length) {
        historyEl.textContent = current ? `開始: ${current}（遷移履歴なし）` : "遷移履歴: まだ開始していません";
        return;
      }
      const chain = [history[0].from, ...history.map((h) => `[${h.action}] → ${h.to}`)].join(" ");
      historyEl.textContent = `遷移履歴 (${history.length}手): ${chain}`;
    };
    const updateSim = () => {
      if (!current) {
        curEl.textContent = "未開始";
        curEl.style.background = "#e2e8f0";
        select.innerHTML = '<option value="">-- 開始ボタンを押してください --</option>';
        select.disabled = true;
        updateDetail();
        updateHistory();
        return;
      }
      curEl.textContent = current;
      curEl.style.background = "#bbf7d0";
      select.disabled = false;
      const avail = getAvailableActions();
      if (avail.length === 0) {
        select.innerHTML = '<option value="">-- 次のアクションなし（完了） --</option>';
        select.disabled = true;
      } else {
        select.innerHTML = avail.map((a, idx) => `<option value="${idx}">${esc(a.name)} (→ ${esc(a.to)})</option>`).join("");
      }
      updateDetail();
      updateHistory();
    };
    if (typeof select.addEventListener === "function") {
      select.onchange = () => updateDetail();
    }
    updateSim();
    startBtn.onclick = async () => {
      if (!isCurrent()) return;
      current = findInitialState(states, actions);
      history = [];
      updateSim();
      if (current) {
        commitStatus("シミュレーション開始: " + current, false, "ok");
        await renderMermaid(current);
      } else {
        commitStatus("ステータスが無いためシミュレーションを開始できません", false, "warn");
      }
    };
    execBtn.onclick = async () => {
      if (!isCurrent()) return;
      if (select.disabled) {
        commitStatus(current ? `「${current}」から実行できるアクションはありません（終端のステータスです）` : "先に「最初から開始」を押してください", false, "warn");
        return;
      }
      const idx = Number(select.value);
      if (!Number.isFinite(idx)) return;
      const action = getAvailableActions()[idx];
      if (!action) return;
      const prev = current || "";
      current = action.to;
      history.push({ from: prev, action: action.name, to: action.to, condition: describeSimActionCondition(action) });
      updateSim();
      commitStatus(`アクション「${action.name}」実行 → 「${action.to}」`, false, "ok");
      await renderMermaid(action.to);
    };
    if (undoBtn) {
      undoBtn.onclick = async () => {
        if (!isCurrent() || !history.length) return;
        const last = history.pop();
        current = last.from;
        updateSim();
        commitStatus(`1手戻しました: 「${current}」`, false, "ok");
        await renderMermaid(current);
      };
    }
  }
  async function runRenderProcessFlowStandalone(source, setStatus, targets) {
    const isCurrent = typeof targets?.isCurrent === "function" ? targets.isCurrent : () => true;
    const commitStatus = (message, error, tone) => {
      if (isCurrent()) setStatus(message, error, tone);
    };
    if (!isCurrent()) return null;
    const offlineData = extractOfflineProcessStatusData(source);
    const connection = offlineData && (source?.appId == null || String(source.appId).trim() === "") ? {
      appId: String(source?.importedBundle?.appId || ""),
      guestId: String(source?.guestId || source?.importedBundle?.guestId || ""),
      preview: !!source?.preview
    } : validateProcessConnection(source?.appId ?? source?.importedBundle?.appId, source?.guestId ?? source?.importedBundle?.guestId, source?.preview);
    commitStatus("プロセス管理を取得中...");
    const res = offlineData !== void 0 ? offlineData : await fetchProcessStatusSettings(connection);
    if (!isCurrent()) return null;
    if (!res || typeof res !== "object") throw new Error("プロセス管理の設定を取得できませんでした（想定外の応答形式です）");
    if (!res.enable) {
      targets.textEl.value = "";
      targets.viewEl.innerHTML = '<div style="color:#64748b">プロセス管理は無効です</div>';
      if (targets.summaryEl) targets.summaryEl.innerHTML = "";
      if (targets.simUi) targets.simUi.container.style.display = "none";
      commitStatus("プロセス管理は無効です");
      return null;
    }
    const { states, actions, orphanActionCount: orphanActions, summary } = normalizeProcessStatus(res);
    if (targets.summaryEl) {
      targets.summaryEl.innerHTML = renderProcessStructureSummaryHtml(summary);
    }
    let renderError = "";
    let renderFailure = "";
    let renderSeq = 0;
    const renderMermaid = async (highlightState) => {
      const seq = ++renderSeq;
      const isFresh = () => isCurrent() && seq === renderSeq;
      if (!isFresh()) return false;
      const md = buildProcessMermaidSource(states, actions, highlightState);
      targets.textEl.value = highlightState ? buildProcessMermaidSource(states, actions, null) : md;
      let phase = "読み込み";
      try {
        const mermaidObj = await ensureMermaid();
        if (!isFresh()) return false;
        phase = "描画";
        const { svg } = await mermaidObj.render(`mermaid-svg-generated-${Date.now()}-${seq}`, md);
        if (!isFresh()) return false;
        targets.viewEl.innerHTML = svg;
        return true;
      } catch (e) {
        if (!isFresh()) return false;
        renderFailure = `Mermaid.js の${phase}に失敗`;
        targets.viewEl.innerHTML = renderFallbackFlowHtml(states, actions, highlightState, `${renderFailure}したため、簡易表示に切り替えました。`);
        const detail = e instanceof Error ? e.message : String(e);
        if (phase === "読み込み") {
          renderError = MERMAID_LOAD_FAILURE_MESSAGE;
          if (typeof targets.log === "function") targets.log(`図の描画ライブラリ（Mermaid）の読み込みに失敗しました
${detail}`);
          commitStatus(`${MERMAID_LOAD_FAILURE_MESSAGE}簡易表示に切り替えました。`, true);
        } else {
          renderError = detail;
          commitStatus(`${renderFailure}したため、簡易表示に切り替えました。(${renderError})`, true);
        }
        return false;
      }
    };
    commitStatus("フロー図 生成中...");
    await renderMermaid(null);
    if (!isCurrent()) return null;
    if (renderError) {
      commitStatus(renderFailure.endsWith("読み込みに失敗") ? `フロー図は簡易表示です。${renderError}` : `フロー図生成完了（簡易表示。${renderFailure}しました: ${renderError}）`, true);
    } else {
      commitStatus(orphanActions ? `フロー図 生成完了（from/to 未設定のアクション ${orphanActions}件は除外）` : "フロー図 生成完了", false, orphanActions > 0 ? "warn" : void 0);
    }
    if (targets.simUi) {
      bindStandaloneProcessSimulation(states, actions, targets.simUi, {
        isCurrent,
        commitStatus,
        renderMermaid
      });
    }
    return { states, actions, orphanActionCount: orphanActions, summary };
  }
  var PROCESS_BATCH_DIAGRAM_DIR = "diagrams";
  var PROCESS_BATCH_OVERVIEW_FILE = "overview.md";
  var PROCESS_BATCH_MANIFEST_FILE = "manifest.json";
  var CaseInsensitiveNameSet = class extends Set {
    has(value) {
      return super.has(value.toLowerCase());
    }
    add(value) {
      return super.add(value.toLowerCase());
    }
  };
  function createProcessBatchNameSet() {
    return new CaseInsensitiveNameSet();
  }
  var PROCESS_BATCH_NAME_MAX = 60;
  var WINDOWS_RESERVED_NAME = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;
  function safeFileNamePart(name) {
    const cleaned = Array.from(sanitizeFilenamePart(String(name ?? "").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, ""), "").trim()).slice(0, PROCESS_BATCH_NAME_MAX).join("").replace(/[. ]+$/, "");
    return WINDOWS_RESERVED_NAME.test(cleaned) ? `_${cleaned}` : cleaned;
  }
  function buildProcessBatchDiagramFileName(target, used) {
    const guest = String(target.guestId || "").trim();
    const name = safeFileNamePart(target.appName);
    const base = `${guest ? `guest${guest}_` : ""}${String(target.appId).trim()}${name ? `_${name}` : ""}.mmd`;
    return `${PROCESS_BATCH_DIAGRAM_DIR}/${uniqueZipEntryName(used, base)}`;
  }
  function validateProcessBatchTargets(targets) {
    if (!targets.length) return "まとめて出力する対象アプリを1件以上指定してください。";
    for (let i = 0; i < targets.length; i++) {
      try {
        validateProcessConnection(targets[i].appId, targets[i].guestId ?? "");
      } catch (error) {
        return `${i + 1}行目: ${error?.message || String(error)}`;
      }
    }
    return "";
  }
  function normalizeProcessBatchTargets(targets) {
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const target of targets) {
      const c = validateProcessConnection(target.appId, target.guestId);
      const key = `${c.guestId}::${c.appId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ appId: c.appId, guestId: c.guestId, appName: String(target.appName || "").trim() });
    }
    return out;
  }
  function normalizeProcessStatus(res) {
    const states = res?.states && typeof res.states === "object" && !Array.isArray(res.states) ? res.states : {};
    const rawActions = Array.isArray(res?.actions) ? res.actions : [];
    const actions = rawActions.filter((a) => a && a.from != null && a.to != null && String(a.from).trim() && String(a.to).trim());
    const orphanActionCount = rawActions.length - actions.length;
    return { states, actions, orphanActionCount, summary: summarizeProcessStructure(states, actions, orphanActionCount) };
  }
  function oneLine2(value) {
    return String(value ?? "").replace(/[\r\n\u2028\u2029]+/g, " ").trim();
  }
  function processBatchLabel(row) {
    return `アプリ ${row.appId}${row.appName ? ` ${oneLine2(row.appName)}` : ""}${row.guestId ? ` (guest:${row.guestId})` : ""}`;
  }
  var OUTCOME_LABEL = {
    enabled: "有効",
    disabled: "無効",
    failed: "取得失敗",
    "not-run": "未実行（中止）"
  };
  function buildProcessBatchMmd(row, source, preview, generatedAt = /* @__PURE__ */ new Date()) {
    const header = [
      `%% kintone プロセス図 / アプリ ${row.appId}${row.appName ? ` ${oneLine2(row.appName)}` : ""}${row.guestId ? ` / ゲストスペース ${row.guestId}` : ""} / ${preview ? "プレビュー" : "本番"} / 生成 ${generatedAt.toLocaleString("ja-JP", { hour12: false })}`,
      "%% Mermaid Live Editor（https://mermaid.live）や Markdown の ```mermaid ブロックに貼り付けると図として表示できます。"
    ].join("\n");
    return `${header}
${source.replace(/\r\n/g, "\n").replace(/\n+$/, "")}
`;
  }
  function mdCell(value) {
    return oneLine2(value).replace(/\\/g, "\\\\").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\|/g, "\\|").replace(/[[\]]/g, "\\$&");
  }
  function mdFence(text) {
    const longest = Math.max(2, ...(text.match(/`+/g) || []).map((m) => m.length));
    return "`".repeat(longest + 1);
  }
  function countProcessBatchRows(rows) {
    return {
      enabled: rows.filter((r) => r.outcome === "enabled").length,
      disabled: rows.filter((r) => r.outcome === "disabled").length,
      failed: rows.filter((r) => r.outcome === "failed").length,
      notRun: rows.filter((r) => r.outcome === "not-run").length
    };
  }
  function buildProcessBatchOverviewMarkdown(rows, sources, meta) {
    const counts = countProcessBatchRows(rows);
    const lines = [
      "# プロセス図 一括出力",
      "",
      `- 生成日時: ${meta.generatedAt}`,
      `- 参照環境: ${meta.preview ? "プレビュー" : "本番"}`,
      `- 対象アプリ: ${meta.total}件（プロセス管理あり ${counts.enabled} / 無効 ${counts.disabled} / 取得失敗 ${counts.failed} / 未実行（中止） ${counts.notRun}）`
    ];
    if (meta.cancelled) lines.push("- 注意: 利用者の操作で中止したため、未実行のアプリは含まれていません。");
    if (counts.failed) lines.push("- 注意: 取得に失敗したアプリがあります。下の表の「失敗理由」を確認して、再実行してください。");
    lines.push(
      "",
      "## 一覧",
      "",
      "| アプリID | アプリ名 | ゲストスペース | プロセス管理 | 状態 | アクション | 構造上の注意 | 失敗理由 | 図ファイル |",
      "| --- | --- | --- | --- | ---: | ---: | --- | --- | --- |"
    );
    for (const row of rows) {
      const enabled = row.outcome === "enabled";
      lines.push(`| ${mdCell(row.appId)} | ${mdCell(row.appName)} | ${mdCell(row.guestId)} | ${OUTCOME_LABEL[row.outcome]} | ${enabled ? row.stateCount : ""} | ${enabled ? row.actionCount : ""} | ${mdCell(row.warnings.join(" / "))} | ${mdCell(row.reason)} | ${enabled ? mdCell(row.file) : ""} |`);
    }
    const drawn = rows.filter((r) => r.outcome === "enabled" && sources[r.file] != null);
    lines.push("", "## 図", "");
    if (!drawn.length) lines.push("プロセス管理が有効なアプリはありませんでした。", "");
    for (const row of drawn) {
      const source = sources[row.file].replace(/\r\n/g, "\n").replace(/\n+$/, "");
      const fence = mdFence(source);
      lines.push(
        `### ${mdCell(`アプリ ${row.appId}${row.appName ? ` ${row.appName}` : ""}${row.guestId ? `（ゲストスペース ${row.guestId}）` : ""}`)}`,
        "",
        `状態 ${row.stateCount} / アクション ${row.actionCount} · ファイル: ${mdCell(row.file)}`,
        ""
      );
      if (row.warnings.length) lines.push(`注意: ${mdCell(row.warnings.join(" / "))}`, "");
      lines.push(`${fence}mermaid`, source, fence, "");
      appendBatchRowDetailTables(lines, row);
    }
    return `${lines.join("\n").replace(/\n+$/, "")}
`;
  }
  function buildProcessBatchManifest(rows, meta) {
    const counts = countProcessBatchRows(rows);
    const notRun = rows.filter((r) => r.outcome === "not-run");
    return {
      tool: "process-diagram-batch",
      generatedAt: meta.generatedAt,
      environment: meta.preview ? "preview" : "production",
      preview: meta.preview,
      guestIds: meta.guestIds,
      targetCount: meta.total,
      appCount: rows.length - notRun.length,
      enabledAppCount: counts.enabled,
      disabledAppCount: counts.disabled,
      failedAppCount: counts.failed,
      overview: PROCESS_BATCH_OVERVIEW_FILE,
      ...notRun.length ? { cancelled: true, notExecuted: notRun.map((r) => ({ appId: r.appId, guestId: r.guestId, appName: r.appName })) } : {},
      apps: rows.filter((r) => r.outcome !== "not-run").map((r) => ({
        appId: r.appId,
        appName: r.appName,
        guestId: r.guestId,
        processManagement: r.outcome === "failed" ? "unknown" : r.outcome === "enabled" ? "enabled" : "disabled",
        status: r.outcome === "failed" ? "failed" : "ok",
        ...r.outcome === "enabled" ? { file: r.file, stateCount: r.stateCount, actionCount: r.actionCount, warnings: r.warnings } : {},
        ...r.reason ? { error: r.reason } : {}
      }))
    };
  }
  function formatProcessBatchResultLines(rows) {
    return rows.map((row) => {
      const head = `${OUTCOME_LABEL[row.outcome]}	${processBatchLabel(row)}`;
      if (row.outcome === "enabled") {
        return `${head}	状態 ${row.stateCount} / アクション ${row.actionCount}${row.warnings.length ? `	注意: ${row.warnings.join(" / ")}` : ""}	${row.file}${row.reason ? `	${row.reason}` : ""}`;
      }
      if (row.outcome === "disabled") return `${head}	プロセス管理は無効です${row.reason ? `	${row.reason}` : ""}`;
      if (row.outcome === "failed") return `${head}	${row.reason}`;
      return `${head}	中止したため取得していません`;
    });
  }
  function firstLine(error) {
    const text = error instanceof Error ? error.message : String(error ?? "不明なエラー");
    return oneLine2(text.split("\n")[0]) || "不明なエラー";
  }
  async function runProcessBatchZipStandalone(opts, setStatus) {
    const targets = normalizeProcessBatchTargets(Array.isArray(opts?.apps) ? opts.apps : []);
    if (!targets.length) throw new Error("まとめて出力する対象アプリを1件以上指定してください");
    const preview = !!opts.preview;
    const JSZipCtor = await loadJSZipLite();
    const total = targets.length;
    const rows = [];
    const sources = {};
    const mmdFiles = [];
    const used = createProcessBatchNameSet();
    const generatedAtDate = /* @__PURE__ */ new Date();
    let failedSoFar = 0;
    let stoppedAt = -1;
    for (let i = 0; i < total; i++) {
      const target = targets[i];
      if (isCancelRequested()) {
        stoppedAt = i;
        break;
      }
      const guestNote = target.guestId ? ` (guest:${target.guestId})` : "";
      setStatus(`[${i + 1}/${total}] アプリ ${target.appId}${guestNote} のプロセス管理を取得中...${failedSoFar ? `（取得失敗 ${failedSoFar}件）` : ""}`);
      let appName = String(target.appName || "").trim();
      let nameNote = "";
      const row = {
        appId: target.appId,
        guestId: target.guestId,
        appName,
        outcome: "failed",
        stateCount: 0,
        actionCount: 0,
        warnings: [],
        reason: "",
        file: ""
      };
      try {
        if (!appName) {
          try {
            const info = await apiGet(buildApiPrefix(target.guestId, false), "/app.json", { id: target.appId }, { retries: 1 });
            appName = oneLine2(info?.name);
          } catch (error) {
            if (isCancelStop(error)) throw error;
            nameNote = `アプリ名を取得できませんでした（${firstLine(error)}）`;
          }
          row.appName = appName;
        }
        const res = await fetchProcessStatusSettings({ appId: target.appId, guestId: target.guestId, preview });
        if (!res || typeof res !== "object") throw new Error("プロセス管理の設定を取得できませんでした（想定外の応答形式です）");
        if (!res.enable) {
          row.outcome = "disabled";
        } else {
          const { states, actions, summary } = normalizeProcessStatus(res);
          const source = buildProcessMermaidSource(states, actions, null);
          row.outcome = "enabled";
          row.stateCount = summary.stateCount;
          row.actionCount = summary.actionCount;
          row.warnings = summary.warnings;
          row.states = states;
          row.actions = actions;
          row.file = buildProcessBatchDiagramFileName(row, used);
          sources[row.file] = source;
          mmdFiles.push({ file: row.file, text: buildProcessBatchMmd(row, source, preview, generatedAtDate) });
        }
        row.reason = nameNote;
      } catch (error) {
        if (isCancelStop(error)) {
          stoppedAt = i;
          break;
        }
        row.outcome = "failed";
        row.reason = [firstLine(error), nameNote].filter(Boolean).join(" / ");
        failedSoFar += 1;
      }
      rows.push(row);
    }
    const notRunTargets = stoppedAt >= 0 ? targets.slice(stoppedAt) : [];
    const processedRows = [...rows];
    for (const t of notRunTargets) {
      rows.push({ appId: t.appId, guestId: t.guestId, appName: String(t.appName || ""), outcome: "not-run", stateCount: 0, actionCount: 0, warnings: [], reason: "", file: "" });
    }
    const counts = countProcessBatchRows(rows);
    const failureLines = rows.filter((r) => r.outcome === "failed").map((r) => `${processBatchLabel(r)}: 取得失敗: ${r.reason}`);
    const notRunLine = notRunTargets.length ? `未実行（中止）: ${notRunTargets.map((t) => processBatchLabel(t)).join(", ")}` : "";
    if (!counts.enabled && !counts.disabled) {
      if (stoppedAt >= 0) {
        throw createCancelReport(stoppedAt, total, [...failureLines, notRunLine, "ZIP は保存していません"]);
      }
      throw new Error([`ZIP を作成できませんでした。プロセス管理を取得できたアプリがありません（取得失敗 ${counts.failed}件）`, ...failureLines].join("\n"));
    }
    setStatus("ZIPファイル作成中...");
    const meta = { generatedAt: generatedAtDate.toISOString(), preview, cancelled: stoppedAt >= 0, total };
    const guestIds = [...new Set(targets.map((t) => t.guestId).filter(Boolean))];
    const zip = new JSZipCtor();
    zip.file(PROCESS_BATCH_MANIFEST_FILE, JSON.stringify(buildProcessBatchManifest(rows, { ...meta, guestIds }), null, 2));
    zip.file(PROCESS_BATCH_OVERVIEW_FILE, buildProcessBatchOverviewMarkdown(rows, sources, meta));
    for (const { file, text } of mmdFiles) zip.file(file, text);
    const zipBlob = await zip.generateAsync({ type: "blob" });
    const zipName = buildExportFilename("プロセス図一括", "zip", {
      appLabel: `${processedRows.length}アプリ`,
      suffix: preview ? "プレビュー" : ""
    });
    downloadBlob(zipName, zipBlob);
    const detail = `プロセス管理あり ${counts.enabled}件 / 無効 ${counts.disabled}件${counts.failed ? ` / 取得失敗 ${counts.failed}件` : ""}`;
    const failureHint = counts.failed ? `。取得失敗は ${PROCESS_BATCH_OVERVIEW_FILE} と下のログで確認してください` : "";
    if (stoppedAt >= 0) {
      setStatus(`${formatCancelledHeadline(stoppedAt, total)}。取得済みの ${processedRows.length}アプリだけを保存しました（${detail} / 未実行（中止） ${counts.notRun}件）${failureHint}`, true);
    } else {
      setStatus(`プロセス図 ${counts.enabled}件を含むZIPを保存しました（${total}アプリ: ${detail}）${failureHint}`, counts.failed > 0);
    }
    return { rows, counts, stoppedAt, zipName, zipEntries: [PROCESS_BATCH_MANIFEST_FILE, PROCESS_BATCH_OVERVIEW_FILE, ...mmdFiles.map((f) => f.file)] };
  }
  function extractOfflineProcessStatusData(source) {
    if (!source || typeof source !== "object") return void 0;
    if (source.statusData && typeof source.statusData === "object") {
      return source.statusData;
    }
    const bundle = source.importedBundle;
    if (bundle && typeof bundle === "object") {
      const sections = bundle.sections && typeof bundle.sections === "object" ? bundle.sections : bundle;
      const candidate = sections.processManagement ?? sections.processSettings ?? sections.status ?? bundle.processManagement ?? bundle.processSettings ?? bundle.status;
      if (candidate && typeof candidate === "object") {
        return candidate;
      }
    }
    return void 0;
  }
  function sortStateEntries(states) {
    const stateObj = states && typeof states === "object" && !Array.isArray(states) ? states : {};
    const names = Object.keys(stateObj);
    return names.map((name, fallbackIdx) => {
      const def = stateObj[name] || {};
      const rawIdx = def.index;
      const numIdx = rawIdx == null || String(rawIdx).trim() === "" ? NaN : Number(rawIdx);
      return {
        name,
        index: Number.isFinite(numIdx) ? numIdx : fallbackIdx,
        sortKey: Number.isFinite(numIdx) ? numIdx : Number.MAX_SAFE_INTEGER,
        fallbackIdx,
        def
      };
    }).sort((a, b) => a.sortKey !== b.sortKey ? a.sortKey - b.sortKey : a.fallbackIdx - b.fallbackIdx).map(({ name, index, def }) => ({ name, index, def }));
  }
  function formatAssigneeTypeLabel(stateDef) {
    const assignee = stateDef?.assignee;
    if (!assignee || typeof assignee !== "object") return "未設定";
    const t = String(assignee.type || "").toUpperCase();
    if (!t) return "未設定";
    const label = assigneeTypeLabel(t);
    return label !== t ? `${label} (${t})` : t;
  }
  function formatInitialAssigneesList(stateDef) {
    const assignee = stateDef?.assignee;
    if (!assignee || typeof assignee !== "object") return "なし";
    const entities = Array.isArray(assignee.entities) ? assignee.entities : [];
    if (!entities.length) return "なし";
    const labels = entities.map((item) => {
      const ent = item?.entity || item;
      const code = String(ent?.code || "").trim();
      const type = String(ent?.type || "").trim().toUpperCase();
      const sub = item?.includeSubs ? "（下位組織含む）" : "";
      if (type === "CREATOR") return "作成者 (CREATOR)";
      if (type === "FIELD_ENTITY" && code) return `フィールド (${code})${sub}`;
      if (type === "USER" && code) return `ユーザー (${code})`;
      if (type === "ORGANIZATION" && code) return `組織 (${code})${sub}`;
      if (type === "GROUP" && code) return `グループ (${code})`;
      if (type === "CUSTOM_FIELD" && code) return `カスタム (${code})`;
      if (code && type) return `${code} (${type})${sub}`;
      return `${code || type || "未設定"}${sub}`;
    });
    return labels.join(", ");
  }
  function formatActionTypeLabel(action) {
    const t = String(action?.type || "PRIMARY").trim().toUpperCase();
    if (t === "SECONDARY") return "作業者以外も実行可 (SECONDARY)";
    return "通常 (PRIMARY)";
  }
  function appendBatchRowDetailTables(lines, row) {
    const hasStates = row.states && typeof row.states === "object" && Object.keys(row.states).length > 0;
    const hasActions = Array.isArray(row.actions) && row.actions.length > 0;
    if (!hasStates && !hasActions) return;
    const sortedStates = sortStateEntries(row.states);
    const validActions = (Array.isArray(row.actions) ? row.actions : []).filter(
      (a) => a && a.from != null && a.to != null && String(a.from).trim() && String(a.to).trim()
    );
    lines.push(
      "<details>",
      `<summary>状態・アクション定義一覧（状態 ${sortedStates.length}件 / アクション ${validActions.length}件）</summary>`,
      "",
      "#### 状態一覧",
      "",
      "| 表示順 | 状態名 | 作業者種別 | 初期作業者一覧 |",
      "| ---: | --- | --- | --- |"
    );
    for (const s of sortedStates) {
      lines.push(
        `| ${mdCell(s.index)} | ${mdCell(s.name)} | ${mdCell(formatAssigneeTypeLabel(s.def))} | ${mdCell(formatInitialAssigneesList(s.def))} |`
      );
    }
    lines.push(
      "",
      "#### アクション遷移一覧",
      "",
      "| アクション名 | 種別 | 遷移元 | 遷移先 | 実行条件式 |",
      "| --- | --- | --- | --- | --- |"
    );
    if (!validActions.length) {
      lines.push("| - | - | - | - | 遷移なし |");
    } else {
      for (const a of validActions) {
        const cond = String(a.filterCond || "").trim();
        lines.push(
          `| ${mdCell(a.name || "")} | ${mdCell(formatActionTypeLabel(a))} | ${mdCell(a.from)} | ${mdCell(a.to)} | ${mdCell(cond || "なし")} |`
        );
      }
    }
    lines.push("", "</details>", "");
  }
  function buildProcessSpecMarkdown(input) {
    const appId = String(input?.appId ?? "").trim();
    const guestId = String(input?.guestId ?? "").trim();
    const appName = oneLine2(input?.appName ?? "");
    const preview = !!input?.preview;
    const generatedAt = String(input?.generatedAt || (/* @__PURE__ */ new Date()).toISOString());
    const stateObj = input?.states && typeof input.states === "object" && !Array.isArray(input.states) ? input.states : {};
    const rawActions = Array.isArray(input?.actions) ? input.actions : [];
    const validActions = rawActions.filter(
      (a) => a && a.from != null && a.to != null && String(a.from).trim() && String(a.to).trim()
    );
    const orphanCount = typeof input?.orphanActionCount === "number" ? input.orphanActionCount : rawActions.length - validActions.length;
    const summary = input?.summary || summarizeProcessStructure(stateObj, validActions, orphanCount);
    const sortedStates = sortStateEntries(stateObj);
    const mermaidSource = buildProcessMermaidSource(stateObj, validActions, null).replace(/\r\n/g, "\n").replace(/\n+$/, "");
    const fence = mdFence(mermaidSource);
    const names = (list) => list.length ? list.map(mdCell).join(", ") : "なし";
    const lines = [
      `# プロセス管理仕様書${appName ? ` - ${mdCell(appName)}` : appId ? ` - アプリ ${mdCell(appId)}` : ""}`,
      "",
      "## アプリ情報",
      "",
      `- アプリID: ${mdCell(appId) || "-"}`,
      ...appName ? [`- アプリ名: ${mdCell(appName)}`] : [],
      `- ゲストスペースID: ${mdCell(guestId) || "なし"}`,
      `- 参照環境: ${preview ? "プレビュー" : "本番"}`,
      `- 生成日時: ${mdCell(generatedAt)}`,
      "",
      "## 構造診断サマリ",
      "",
      `- 状態数: ${summary.stateCount}`,
      `- アクション数: ${summary.actionCount}`,
      `- 始点ステータス: ${names(summary.startStates)}`,
      `- 終端ステータス: ${names(summary.endStates)}`,
      `- 分岐ステータス: ${names(summary.branchingStates)}`,
      `- 構造上の注意・警告: ${summary.warnings.length ? summary.warnings.map(mdCell).join(" / ") : "なし"}`,
      "",
      "## ステータス定義一覧",
      "",
      "| 表示順 | 状態名 | 作業者種別 | 初期作業者一覧 |",
      "| ---: | --- | --- | --- |"
    ];
    if (!sortedStates.length) {
      lines.push("| - | （状態なし） | - | - |");
    } else {
      for (const s of sortedStates) {
        lines.push(
          `| ${mdCell(s.index)} | ${mdCell(s.name)} | ${mdCell(formatAssigneeTypeLabel(s.def))} | ${mdCell(formatInitialAssigneesList(s.def))} |`
        );
      }
    }
    lines.push(
      "",
      "## アクション遷移定義一覧",
      "",
      "| アクション名 | 種別 | 遷移元 | 遷移先 | 実行条件式 (filterCond) |",
      "| --- | --- | --- | --- | --- |"
    );
    if (!validActions.length) {
      lines.push("| （アクションなし） | - | - | - | - |");
    } else {
      for (const a of validActions) {
        const cond = String(a.filterCond || "").trim();
        lines.push(
          `| ${mdCell(a.name || "")} | ${mdCell(formatActionTypeLabel(a))} | ${mdCell(a.from)} | ${mdCell(a.to)} | ${mdCell(cond || "なし")} |`
        );
      }
    }
    lines.push(
      "",
      "## プロセスフロー図",
      "",
      `${fence}mermaid`,
      mermaidSource,
      fence,
      ""
    );
    return `${lines.join("\n").replace(/\n+$/, "")}
`;
  }
  function formatProcessSimulationHistory(history, currentState, states) {
    const safeHistory = Array.isArray(history) ? history : [];
    const stateObj = states && typeof states === "object" && !Array.isArray(states) ? states : {};
    const currentAssignee = currentState && stateObj[currentState] ? `（${mdCell(describeStateAssignee(stateObj[currentState]))}）` : "";
    const startState = safeHistory.length > 0 ? safeHistory[0].from : currentState || "未開始";
    const lines = [
      "## プロセス遷移シミュレーション履歴",
      "",
      `- 開始ステータス: ${mdCell(startState)}`,
      `- 現在ステータス: ${mdCell(currentState || "未開始")}${currentAssignee}`,
      `- 実行ステップ数: ${safeHistory.length}手`
    ];
    if (!safeHistory.length) {
      lines.push(`- 遷移経路: ${currentState ? `${mdCell(currentState)}（遷移履歴なし）` : "まだ開始していません"}`);
      return `${lines.join("\n")}
`;
    }
    const chain = [mdCell(safeHistory[0].from), ...safeHistory.map((h) => `[${mdCell(h.action)}] → ${mdCell(h.to)}`)].join(" ");
    lines.push(
      `- 遷移経路: ${chain}`,
      "",
      "| 手順 | 遷移元 | 実行アクション | 遷移先 | 備考（作業者設定・実行条件） |",
      "| ---: | --- | --- | --- | --- |"
    );
    safeHistory.forEach((step, idx) => {
      const notes = [];
      if (stateObj[step.to]) {
        notes.push(describeStateAssignee(stateObj[step.to]));
      }
      if (step.condition) {
        notes.push(step.condition);
      }
      lines.push(
        `| ${idx + 1} | ${mdCell(step.from)} | ${mdCell(step.action)} | ${mdCell(step.to)} | ${mdCell(notes.join(" / ") || "-")} |`
      );
    });
    return `${lines.join("\n")}
`;
  }

  // src/entries/appSearchControl.ts
  var RESULT_CSS_ID = "kus-app-search-styles";
  var RESULT_CSS = `
.kus-as__result{margin-top:6px;border:1px solid var(--c-border);border-radius:8px;overflow:hidden;max-height:240px;overflow-y:auto}
.kus-as__result--empty{display:none}
.kus-as__head{padding:6px 10px;background:var(--c-surface-2);font-size:12.5px;font-weight:600;color:var(--c-text-2);position:sticky;top:0}
.kus-as__table{border-collapse:collapse;width:100%;font-size:13px}
.kus-as__table th,.kus-as__table td{padding:5px 8px;border-bottom:1px solid var(--c-border);text-align:left;vertical-align:top}
.kus-as__table th{background:var(--c-surface);font-weight:600;color:var(--c-text-2);font-size:12.5px}
.kus-as__table tr:last-child td{border-bottom:none}
.kus-as__id{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--c-text-2);white-space:nowrap}
.kus-as__name{color:var(--c-text);word-break:break-all}
.kus-as__meta{margin-top:3px;color:var(--c-text-2);font-size:12.5px;line-height:1.5}
.kus-as__assign{display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end}
.kus-as__assign .kus-lp__btn{padding:4px 8px;font-size:12.5px}
.kus-as__assign .kus-as__picked{background:var(--c-ok-bg);border-color:var(--c-ok-bd);color:var(--c-ok-fg)}
.kus-as__bulk{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 10px;border-bottom:1px solid var(--c-border);background:var(--c-surface)}
.kus-as__bulk .kus-lp__btn{padding:4px 10px;font-size:12.5px}
.kus-as__bulk .kus-as__picked{background:var(--c-ok-bg);border-color:var(--c-ok-bd);color:var(--c-ok-fg)}
`;
  function ensureStyles2() {
    if (document.getElementById(RESULT_CSS_ID)) return;
    const st = document.createElement("style");
    st.id = RESULT_CSS_ID;
    st.textContent = RESULT_CSS;
    document.head.appendChild(st);
  }
  function appCandidate(info, appId) {
    return {
      appId,
      name: String(info?.name || ""),
      code: info?.code == null ? void 0 : String(info.code),
      spaceId: info?.spaceId === null ? null : info?.spaceId === void 0 ? void 0 : String(info.spaceId),
      modifiedAt: String(info?.modifiedAt || ""),
      modifierName: String(info?.modifier?.name || info?.modifier?.code || "")
    };
  }
  function candidateDetails(app) {
    const parts = [
      app.code === void 0 ? "コード未取得" : app.code ? `コード: ${app.code}` : "コード未設定",
      app.spaceId === null ? "スペース外" : app.spaceId ? `スペース: ${app.spaceId}` : "所属スペース未取得"
    ];
    if (app.modifiedAt) {
      const date = new Date(app.modifiedAt);
      const time = Number.isNaN(date.getTime()) ? app.modifiedAt : date.toLocaleString("ja-JP");
      parts.push(`更新: ${time}${app.modifierName ? ` / ${app.modifierName}` : ""}`);
    }
    return parts.join(" · ");
  }
  function createAppSearchControl(panel, opts) {
    ensureStyles2();
    const { details, body } = makeDetails(opts.title || "アプリを検索（名前・コード・ID）", { open: !!opts.open });
    const keyword = makeInput({ placeholder: "アプリ名 / アプリID / URL", width: "wide", noSubmit: true });
    const guest = makeInput({ placeholder: "ゲストID（任意）", width: "guest", noSubmit: true, idInput: true });
    if (opts.guestEl?.value.trim()) guest.value = opts.guestEl.value.trim();
    const searchBtn = makeButton("検索", "sub", { icon: "🔍" });
    const allBtn = makeButton("環境内の全アプリ", "sub");
    allBtn.title = "接続先で閲覧できるアプリをすべて候補に表示します（検索語とスペースIDは使いません）";
    const searchMode = makeSelect([["name", "名前 / ID / URL"], ["code", "アプリコード（完全一致）"]]);
    searchMode.setAttribute("aria-label", "検索方法");
    const space = makeInput({ placeholder: "スペースID（任意）", width: "guest", noSubmit: true, ariaLabel: "検索対象スペースID", idInput: true });
    body.appendChild(makeRow([searchMode, space], { label: "検索方法" }));
    body.appendChild(makeRow([keyword, guest, searchBtn], { label: "検索語" }));
    body.appendChild(makeRow([allBtn], { label: "全アプリ" }));
    body.appendChild(makeNote("閲覧できるアプリを名前（部分一致）またはコード（大文字・小文字を区別する完全一致）で検索します。スペースIDで検索範囲を絞れます。ID / URL の直接指定ではスペースIDの絞り込みは使いません。"));
    const allTargets = opts.targets.filter((t) => typeof t.applyAll === "function");
    body.appendChild(makeNote(`「環境内の全アプリ」は、閲覧できるアプリをすべて候補に表示します${allTargets.length ? "（候補の上の「すべて…」でまとめて設定できます）" : ""}。ゲストスペースのアプリは含まれないため、ゲストスペースIDを入れてゲストスペースごとに取得してください。`));
    const resultBox = document.createElement("div");
    resultBox.className = "kus-as__result kus-as__result--empty";
    body.appendChild(resultBox);
    const moreBtn = makeButton("さらに100件を取得", "sub");
    moreBtn.hidden = true;
    body.appendChild(moreBtn);
    let generation = 0;
    let running = false;
    let candidates = [];
    let nextOffset = 0;
    let resultGuest = "";
    let resultIsAll = false;
    function invalidate() {
      generation += 1;
      candidates = [];
      nextOffset = 0;
      resultIsAll = false;
      resultBox.replaceChildren();
      resultBox.className = "kus-as__result kus-as__result--empty";
      moreBtn.hidden = true;
    }
    keyword.addEventListener("input", invalidate);
    guest.addEventListener("input", invalidate);
    space.addEventListener("input", invalidate);
    searchMode.addEventListener("change", () => {
      keyword.placeholder = searchMode.value === "code" ? "アプリコード（完全一致）" : "アプリ名 / アプリID / URL";
      invalidate();
    });
    function syncBusyControls() {
      const busy = panel.root.getAttribute("aria-busy") === "true";
      searchBtn.disabled = running || busy;
      allBtn.disabled = running || busy;
      moreBtn.disabled = running || busy;
    }
    panel.root.addEventListener("kus-lite-busy-change", () => {
      if (running && panel.root.getAttribute("aria-busy") === "true") invalidate();
      syncBusyControls();
    });
    function renderResults(apps) {
      if (!apps.length) {
        resultBox.className = "kus-as__result";
        resultBox.innerHTML = '<div class="kus-as__head">検索結果なし</div>';
        return;
      }
      const single = opts.targets.length <= 1;
      const rowsHtml = apps.map((app, idx) => {
        const buttons = opts.targets.map((t, ti) => {
          const label = single ? "選択" : `${t.label || "設定"}へ`;
          return `<button type="button" class="kus-lp__btn kus-lp__btn--sub" data-as-pick="${idx}" data-as-target="${ti}">${esc(label)}</button>`;
        }).join("");
        return `<tr>
        <td class="kus-as__id">${esc(app.appId)}</td>
        <td class="kus-as__name"><div>${esc(app.name)}</div><div class="kus-as__meta">${esc(candidateDetails(app))}</div></td>
        <td><div class="kus-as__assign">${buttons}</div></td>
      </tr>`;
      }).join("");
      const bulkHtml = allTargets.length ? `<div class="kus-as__bulk">${allTargets.map((t) => {
        const ti = opts.targets.indexOf(t);
        const label = t.applyAllLabel ? t.applyAllLabel(apps.length) : single || !t.label ? `候補 ${apps.length} 件をすべて追加` : `候補 ${apps.length} 件をすべて${t.label}へ`;
        return `<button type="button" class="kus-lp__btn kus-lp__btn--sub" data-as-all="${ti}">${esc(label)}</button>`;
      }).join("")}</div>` : "";
      resultBox.className = "kus-as__result";
      resultBox.innerHTML = `<div class="kus-as__head">${resultIsAll ? `環境内のアプリ ${apps.length}件${resultGuest ? `（ゲストスペース ${esc(resultGuest)}）` : ""}` : `${apps.length}件の候補`}</div>${bulkHtml}
      <table class="kus-as__table">
        <thead><tr><th style="width:74px">アプリID</th><th>アプリ名</th><th style="width:1%"></th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>`;
      resultBox.querySelectorAll("button[data-as-pick]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const app = apps[Number(btn.dataset.asPick)];
          const target = opts.targets[Number(btn.dataset.asTarget)];
          if (!app || !target) return;
          if (running || panel.root.getAttribute("aria-busy") === "true") return;
          const searchGuest = resultGuest;
          const outcome = target.apply(app.appId, app.name, searchGuest) || {};
          if (opts.guestEl && opts.guestEl.value.trim() !== searchGuest) {
            opts.guestEl.value = searchGuest;
            opts.guestEl.dispatchEvent(new Event("input", { bubbles: true }));
            opts.guestEl.dispatchEvent(new Event("change", { bubbles: true }));
          }
          const where = opts.targets.length > 1 && target.label ? `（${target.label}）` : "";
          btn.classList.add("kus-as__picked");
          btn.setAttribute("aria-pressed", "true");
          btn.textContent = outcome.pickedLabel || (opts.targets.length > 1 && target.label ? `${target.label}済み` : "設定済み");
          panel.setStatus(
            outcome.message || `App ${app.appId}${app.name ? ` (${app.name})` : ""} を設定しました${where}`,
            outcome.tone || "ok"
          );
        });
      });
      resultBox.querySelectorAll("button[data-as-all]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const target = opts.targets[Number(btn.dataset.asAll)];
          if (!target?.applyAll || !apps.length) return;
          if (running || panel.root.getAttribute("aria-busy") === "true") return;
          const searchGuest = resultGuest;
          const outcome = target.applyAll(apps.map((app) => ({ appId: app.appId, appName: app.name })), searchGuest) || {};
          if (opts.guestEl && opts.guestEl.value.trim() !== searchGuest) {
            opts.guestEl.value = searchGuest;
            opts.guestEl.dispatchEvent(new Event("input", { bubbles: true }));
            opts.guestEl.dispatchEvent(new Event("change", { bubbles: true }));
          }
          const where = opts.targets.length > 1 && target.label ? `（${target.label}）` : "";
          btn.classList.add("kus-as__picked");
          btn.setAttribute("aria-pressed", "true");
          btn.textContent = outcome.pickedLabel || `${apps.length} 件を設定済み`;
          panel.setStatus(outcome.message || `候補 ${apps.length} 件を設定しました${where}`, outcome.tone || "ok");
        });
      });
    }
    async function runSearch(append = false) {
      if (running || panel.root.getAttribute("aria-busy") === "true") return;
      if (!append) invalidate();
      const raw = keyword.value.trim();
      const codeSearch = searchMode.value === "code";
      const directAppId = codeSearch ? "" : extractAppIdFromInput(raw);
      if (!directAppId && ([...raw].length > 64 || codeSearch && !raw)) {
        panel.setStatus(codeSearch ? "アプリコードを1〜64文字で入力してください" : "アプリ名は64文字以内で入力してください", "warn");
        return;
      }
      const spaceId = space.value.trim();
      if (!directAppId && spaceId && !/^[1-9]\d*$/.test(spaceId)) {
        panel.setStatus("スペースIDは正の数値で入力してください", "warn");
        return;
      }
      const urlGuestId = codeSearch ? "" : extractGuestIdFromInput(raw);
      if (urlGuestId) guest.value = urlGuestId;
      else if (!codeSearch && /\/k\/\d+(?:[/?#]|$)/i.test(raw)) guest.value = "";
      const guestId = guest.value.trim() || urlGuestId || "";
      if (guestId && !/^\d+$/.test(guestId)) {
        panel.setStatus("ゲストIDは数値で入力してください", "warn");
        return;
      }
      const requestGeneration = generation;
      const isCurrent = () => requestGeneration === generation && panel.root.isConnected && panel.root.getAttribute("aria-busy") !== "true";
      const prefix = buildApiPrefix(guestId, false);
      running = true;
      syncBusyControls();
      resultBox.setAttribute("aria-busy", "true");
      try {
        if (directAppId) {
          panel.setStatus("アプリIDを確認中…", "busy");
          let candidate = { appId: directAppId, name: "ID指定（名称未取得）" };
          try {
            const info = await apiGet(prefix, "/app.json", { id: directAppId });
            candidate = appCandidate(info, directAppId);
          } catch {
          }
          if (!isCurrent()) return;
          resultGuest = guestId;
          renderResults([candidate]);
          panel.setStatus(`アプリID ${directAppId}${guestId ? ` / ゲスト ${guestId}` : ""} を候補に表示しました`, "ok");
          return;
        }
        const params = { limit: 100, offset: append ? nextOffset : 0 };
        if (raw) {
          if (codeSearch) params.codes = [raw];
          else params.name = raw;
        }
        if (spaceId) params.spaceIds = [spaceId];
        panel.setStatus("アプリ検索中…", "busy");
        const res = await apiGet(prefix, "/apps.json", params);
        if (!isCurrent()) return;
        if (!Array.isArray(res?.apps)) throw new Error("アプリ一覧の応答が不正です。再検索してください");
        const byId = new Map(candidates.map((app) => [app.appId, app]));
        for (const app of res.apps) {
          const appId = String(app?.appId || "").trim();
          if (/^\d+$/.test(appId)) byId.set(appId, appCandidate(app, appId));
        }
        candidates = [...byId.values()].sort((a, b) => BigInt(a.appId) < BigInt(b.appId) ? -1 : BigInt(a.appId) > BigInt(b.appId) ? 1 : 0);
        nextOffset = Number(params.offset) + 100;
        resultGuest = guestId;
        renderResults(candidates);
        moreBtn.hidden = res.apps.length < 100;
        panel.setStatus(`アプリ検索完了: ${candidates.length}件${moreBtn.hidden ? "" : "。続きは「さらに100件を取得」で表示できます"}`, candidates.length ? "ok" : "info");
      } catch (e) {
        if (!isCurrent()) return;
        panel.setStatus(`アプリ検索エラー: ${e?.message || String(e)}`, "err");
      } finally {
        running = false;
        syncBusyControls();
        resultBox.setAttribute("aria-busy", "false");
        if (!isCurrent() && panel.root.isConnected && panel.root.getAttribute("aria-busy") !== "true" && panel.status.dataset.tone === "busy") {
          panel.setStatus("検索条件が変わりました。もう一度検索してください", "info");
        }
      }
    }
    async function runAll() {
      if (running || panel.root.getAttribute("aria-busy") === "true") return;
      invalidate();
      const guestId = guest.value.trim();
      if (guestId && !/^\d+$/.test(guestId)) {
        panel.setStatus("ゲストIDは数値で入力してください", "warn");
        return;
      }
      const requestGeneration = generation;
      const isCurrent = () => requestGeneration === generation && panel.root.isConnected && panel.root.getAttribute("aria-busy") !== "true";
      running = true;
      syncBusyControls();
      resultBox.setAttribute("aria-busy", "true");
      try {
        panel.setStatus("環境内の全アプリを取得中…", "busy");
        const apps = await fetchAllApps(guestId, (fetched) => {
          if (isCurrent()) panel.setStatus(`環境内の全アプリを取得中…（${fetched}件）`, "busy");
        });
        if (!isCurrent()) return;
        candidates = apps.map((app) => appCandidate(app, String(app.appId)));
        resultGuest = guestId;
        resultIsAll = true;
        renderResults(candidates);
        const where = guestId ? `ゲストスペース ${guestId}` : "通常スペース・スペース外";
        panel.setStatus(
          candidates.length ? `環境内のアプリ ${candidates.length}件を表示しました（${where}のアプリ）${allTargets.length ? "。「すべて…」でまとめて設定できます" : ""}` : `閲覧できるアプリがありません（${where}）`,
          candidates.length ? "ok" : "info"
        );
      } catch (e) {
        if (!isCurrent()) return;
        panel.setStatus(`全アプリの取得エラー: ${e?.message || String(e)}`, "err");
      } finally {
        running = false;
        syncBusyControls();
        resultBox.setAttribute("aria-busy", "false");
        if (!isCurrent() && panel.root.isConnected && panel.root.getAttribute("aria-busy") !== "true" && panel.status.dataset.tone === "busy") {
          panel.setStatus("取得条件が変わりました。もう一度取得してください", "info");
        }
      }
    }
    searchBtn.addEventListener("click", () => {
      void runSearch();
    });
    allBtn.addEventListener("click", () => {
      void runAll();
    });
    moreBtn.addEventListener("click", () => {
      void runSearch(true);
    });
    const onEnterKey = (e) => {
      if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        void runSearch();
      }
    };
    keyword.addEventListener("keydown", onEnterKey);
    guest.addEventListener("keydown", onEnterKey);
    space.addEventListener("keydown", onEnterKey);
    return details;
  }

  // src/entries/process-lite-ui.ts
  function mountProcessLitePanel() {
    const panel = createLitePanel({
      id: "kus-process-lite",
      title: "プロセス図",
      subtitle: "プロセス管理を Mermaid フロー図で描画し、シミュレーションで動きを確認します。",
      accent: "process",
      badges: [{ label: "読み取り専用", tone: "read" }],
      hint: "プロセス管理の流れと状態遷移を図で確認できます。シミュレーションは画面上だけで動き、レコードや設定は変更しません。"
    });
    const cardApp = makeCard({ title: "対象アプリ", number: 1 });
    const appInp = makeInput({ placeholder: "アプリID", value: DEFAULT_APP_ID || "", width: "id", idInput: true });
    const guestInp = makeInput({ placeholder: "ゲストID（任意）", value: DEFAULT_GUEST_ID, width: "guest", idInput: true });
    const prevCb = makeCheck({ label: "プレビュー環境を参照", checked: false });
    const singleAppRow = makeRow([appInp, guestInp], { label: "アプリ" });
    cardApp.body.appendChild(singleAppRow);
    const batchBox = document.createElement("div");
    batchBox.hidden = true;
    const batchLabel = document.createElement("div");
    batchLabel.className = "kus-lp__label";
    batchLabel.textContent = "まとめて出力する対象";
    const appTable = makeAppTable({
      currentAppId: String(DEFAULT_APP_ID || ""),
      currentGuestId: DEFAULT_GUEST_ID,
      initial: DEFAULT_APP_ID ? [{ appId: String(DEFAULT_APP_ID), guestId: DEFAULT_GUEST_ID }] : []
    });
    const batchSearch = createAppSearchControl(panel, {
      title: "アプリを検索して対象表に追加（名前・コード・ID）",
      targets: [{
        apply: (appId, appName, guestId) => {
          const result = appTable.putApp(appId, guestId, { appName, focus: true });
          return { message: `アプリ #${appId}${appName ? ` (${appName})` : ""} を対象表に${result.action === "existing" ? "追加済みです" : "追加しました"}` };
        },
        applyAll: (apps, guestId) => {
          const result = appTable.putApps(apps.map((app) => ({ appId: app.appId, guestId, appName: app.appName })));
          const parts = [`新規 ${result.added + result.filled}件`, result.existing ? `追加済み ${result.existing}件` : ""].filter(Boolean);
          return { message: `候補 ${apps.length}件を対象表に追加しました（${parts.join(" / ")}）`, pickedLabel: "追加済み" };
        }
      }]
    });
    batchBox.append(
      batchLabel,
      appTable.element,
      batchSearch,
      makeNote("「環境内の全アプリ」で、閲覧できるアプリをまとめて対象表に追加できます。ゲストスペースのアプリは含まれないため、ゲストスペースIDごとに追加してください。「プレビュー環境を参照」はここにも適用されます。", "help")
    );
    cardApp.body.appendChild(batchBox);
    cardApp.body.appendChild(makeRow(prevCb.label));
    let notifyConnectionChange = () => {
    };
    const singleSearch = createAppSearchControl(panel, {
      guestEl: guestInp,
      targets: [{ apply: (id, _name, guestId) => {
        appInp.value = id;
        guestInp.value = guestId || "";
        notifyConnectionChange();
      } }]
    });
    cardApp.body.appendChild(singleSearch);
    const singleEls = [singleAppRow, singleSearch];
    const showBatchTarget = (batch) => {
      for (const el of singleEls) el.hidden = batch;
      batchBox.hidden = !batch;
    };
    const runBtn = makeButton("フロー図を描画", "run", { icon: "◐" });
    const batchBtn = makeButton("複数アプリのプロセス図をZIPで保存", "run", { icon: "↓" });
    cardApp.body.appendChild(runBtn);
    panel.body.insertBefore(cardApp.card, panel.status);
    const cardDiag = makeCard({ title: "プロセス図", number: 2, soft: true });
    const summaryEl = document.createElement("div");
    summaryEl.style.cssText = "margin-bottom:8px";
    cardDiag.body.appendChild(summaryEl);
    const viewEl = document.createElement("div");
    viewEl.style.cssText = "min-height:64px;background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:10px;overflow:auto;max-height:340px";
    viewEl.innerHTML = '<span class="kus-lp__small">描画結果がここに表示されます</span>';
    cardDiag.body.appendChild(viewEl);
    panel.body.insertBefore(cardDiag.card, panel.status);
    const cardText = makeCard({ title: "Mermaid ソース", soft: true });
    const textEl = document.createElement("textarea");
    textEl.className = "kus-lp__textarea kus-lp__textarea--code";
    textEl.rows = 5;
    textEl.readOnly = true;
    textEl.placeholder = "Mermaid 用ソースがここに表示されます";
    cardText.body.appendChild(textEl);
    cardText.body.appendChild(makeNote("このソースを Mermaid Live Editor や Markdown の ```mermaid ブロックに貼り付けると、同じ図を共有できます。", "help"));
    const copySource = makeButton("ソースをコピー", "sub", { icon: "⎘" });
    const saveSource = makeButton(".mmd で保存", "sub", { icon: "↓" });
    const saveSvg = makeButton("SVGで保存", "sub", { icon: "↓" });
    const copySpecMd = makeButton("仕様書MDをコピー", "sub", { icon: "⎘" });
    const saveSpecMd = makeButton("仕様書.mdで保存", "sub", { icon: "↓" });
    cardText.actions.style.flexWrap = "wrap";
    if (cardText.actions.parentElement) cardText.actions.parentElement.style.flexWrap = "wrap";
    cardText.actions.appendChild(copySource);
    cardText.actions.appendChild(saveSource);
    cardText.actions.appendChild(saveSvg);
    cardText.actions.appendChild(copySpecMd);
    cardText.actions.appendChild(saveSpecMd);
    copySource.addEventListener("click", async () => {
      const text = textEl.value.trim();
      if (!text) {
        panel.setStatus("コピーするソースがありません。先にフロー図を描画してください", "warn");
        return;
      }
      if (await copyTextToClipboard(text)) {
        panel.setStatus("Mermaid ソースをクリップボードにコピーしました", "ok");
      } else {
        textEl.focus();
        textEl.select();
        panel.setStatus("クリップボードを使えないため、ソースを選択しました。Ctrl/Cmd+C でコピーしてください", "warn");
      }
    });
    saveSource.addEventListener("click", () => {
      const text = textEl.value.trim();
      if (!text) {
        panel.setStatus("保存するソースがありません。先にフロー図を描画してください", "warn");
        return;
      }
      const appId = appInp.value.trim();
      const guestId = guestInp.value.trim();
      const header = [
        `%% kintone プロセス図 / アプリ ${appId || "?"}${guestId ? ` / ゲストスペース ${guestId}` : ""} / 生成 ${(/* @__PURE__ */ new Date()).toLocaleString("ja-JP", { hour12: false })}`,
        "%% Mermaid Live Editor（https://mermaid.live）や Markdown の ```mermaid ブロックに貼り付けると図として表示できます。"
      ].join("\n");
      downloadText(buildExportFilename("プロセス図", "mmd", { appLabel: buildAppFilenameLabel(appId, "") }), `${header}
${text}
`, "text/plain");
      panel.setStatus("Mermaid ソースを保存しました", "ok");
    });
    saveSvg.addEventListener("click", () => {
      const svg = viewEl.querySelector("svg");
      if (!svg) {
        panel.setStatus("保存できるSVGがありません。先にフロー図を描画してください", "warn");
        return;
      }
      const clone = svg.cloneNode(true);
      if (!clone.getAttribute("xmlns")) clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      const xml = new XMLSerializer().serializeToString(clone);
      const appId = appInp.value.trim();
      downloadText(buildExportFilename("プロセス図", "svg", { appLabel: buildAppFilenameLabel(appId, "") }), xml, "image/svg+xml;charset=utf-8");
      panel.setStatus("フロー図をSVGとして保存しました", "ok");
    });
    let renderedFlowData = null;
    const buildCurrentSpecMd = () => {
      if (!renderedFlowData || !textEl.value.trim()) return "";
      return buildProcessSpecMarkdown({
        appId: appInp.value.trim(),
        guestId: guestInp.value.trim(),
        preview: prevCb.checkbox.checked,
        states: renderedFlowData.states,
        actions: renderedFlowData.actions,
        orphanActionCount: renderedFlowData.orphanActionCount,
        summary: renderedFlowData.summary
      });
    };
    copySpecMd.addEventListener("click", async () => {
      const specMd = buildCurrentSpecMd();
      if (!specMd) {
        panel.setStatus("コピーする仕様書がありません。先にフロー図を描画してください", "warn");
        return;
      }
      if (await copyTextToClipboard(specMd)) {
        panel.setStatus("プロセス管理仕様書 (Markdown) をクリップボードにコピーしました", "ok");
      } else {
        panel.setStatus("クリップボードにコピーできませんでした", "warn");
      }
    });
    saveSpecMd.addEventListener("click", () => {
      const specMd = buildCurrentSpecMd();
      if (!specMd) {
        panel.setStatus("保存する仕様書がありません。先にフロー図を描画してください", "warn");
        return;
      }
      const appId = appInp.value.trim();
      downloadText(buildExportFilename("プロセス管理仕様書", "md", { appLabel: buildAppFilenameLabel(appId, "") }), specMd, "text/markdown;charset=utf-8");
      panel.setStatus("プロセス管理仕様書 (.md) を保存しました", "ok");
    });
    attachCardHelp(cardText.card);
    panel.body.insertBefore(cardText.card, panel.status);
    const sourceFold = foldWorkflowSection("図のソースを確認する", cardText.card);
    const cardSim = makeCard({ title: "シミュレーション", number: 3 });
    cardSim.card.style.display = "none";
    const curRow = document.createElement("div");
    curRow.style.cssText = "display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap";
    const curLabel = document.createElement("span");
    curLabel.className = "kus-lp__label";
    curLabel.textContent = "現在状態";
    const curEl = document.createElement("span");
    curEl.className = "kus-lp__pill";
    curEl.setAttribute("aria-live", "polite");
    curEl.textContent = "未開始";
    curRow.appendChild(curLabel);
    curRow.appendChild(curEl);
    cardSim.body.appendChild(curRow);
    const simSelect = document.createElement("select");
    simSelect.className = "kus-lp__select kus-lp__input--full";
    simSelect.innerHTML = '<option value="">--</option>';
    cardSim.body.appendChild(makeRow(simSelect, { label: "アクション" }));
    const simStartBtn = makeButton("最初から開始", "sub", { icon: "⟲" });
    const simUndoBtn = makeButton("1手戻す", "sub", { icon: "↶" });
    simUndoBtn.disabled = true;
    const simExecBtn = makeButton("アクション実行", "primary", { icon: "▶" });
    const simCopyHistoryBtn = makeButton("履歴をコピー", "sub", { icon: "⎘" });
    simCopyHistoryBtn.disabled = true;
    simCopyHistoryBtn.addEventListener("click", async () => {
      const getter = simCopyHistoryBtn.__getSimHistoryText;
      const curState = curEl.textContent && curEl.textContent !== "未開始" ? curEl.textContent : null;
      const text = typeof getter === "function" ? getter() : curState ? formatProcessSimulationHistory([], curState, renderedFlowData?.states) : "";
      if (!text) {
        panel.setStatus("コピーするシミュレーション履歴がありません。先に「最初から開始」を押してください", "warn");
        return;
      }
      if (await copyTextToClipboard(text)) {
        panel.setStatus("シミュレーション遷移履歴をクリップボードにコピーしました", "ok");
      } else {
        panel.setStatus("クリップボードにコピーできませんでした", "warn");
      }
    });
    cardSim.body.appendChild(makeRow([simStartBtn, simUndoBtn, simExecBtn, simCopyHistoryBtn]));
    const simDetailEl = makeNote("「最初から開始」を押すと、各状態の作業者設定と選択アクションの実行条件を表示します。");
    const simHistoryEl = makeNote("遷移履歴: まだ開始していません");
    cardSim.body.appendChild(simDetailEl);
    cardSim.body.appendChild(simHistoryEl);
    cardSim.body.appendChild(makeNote("アクションを選んで「アクション実行」を押すと、画面上で状態が進み、遷移履歴に記録されます。レコードは変更されません。", "help"));
    attachCardHelp(cardSim.card);
    panel.body.insertBefore(cardSim.card, panel.status);
    const setDiagramVisible = (visible) => {
      cardDiag.card.style.display = visible ? "" : "none";
      sourceFold.style.display = visible ? "" : "none";
    };
    setDiagramVisible(false);
    let renderedConnection = "";
    let renderPending = false;
    let connectionVersion = 0;
    const connectionKey = () => `${appInp.value.trim()}::${guestInp.value.trim()}::${prevCb.checkbox.checked ? "1" : "0"}`;
    const clearSimulationHandlers = () => {
      simStartBtn.onclick = null;
      simUndoBtn.onclick = null;
      simExecBtn.onclick = null;
      simSelect.onchange = null;
      simCopyHistoryBtn.__getSimHistoryText = null;
    };
    const clearRenderedFlow = () => {
      renderedConnection = "";
      clearSimulationHandlers();
      textEl.value = "";
      summaryEl.innerHTML = "";
      viewEl.innerHTML = '<span class="kus-lp__small">対象アプリが変わりました。フロー図を再描画してください。</span>';
      cardSim.card.style.display = "none";
      setDiagramVisible(false);
      curEl.textContent = "未開始";
      curEl.style.background = "#e2e8f0";
      simSelect.replaceChildren(new Option("--"));
      simSelect.disabled = true;
      simUndoBtn.disabled = true;
      simCopyHistoryBtn.disabled = true;
      renderedFlowData = null;
      simDetailEl.textContent = "";
      simHistoryEl.textContent = "";
    };
    notifyConnectionChange = () => {
      connectionVersion++;
      if (!renderedConnection && !renderPending) return;
      clearRenderedFlow();
      panel.setStatus("対象アプリが変わりました。フロー図を再描画してください。", "warn");
    };
    for (const input of [appInp, guestInp, prevCb.checkbox]) {
      input.addEventListener("input", notifyConnectionChange);
      input.addEventListener("change", notifyConnectionChange);
    }
    runBtn.addEventListener("click", () => liteRun(panel, "プロセスフロー生成中…", async () => {
      const runVersion = connectionVersion;
      const runConnection = connectionKey();
      const isCurrent = () => connectionVersion === runVersion && connectionKey() === runConnection;
      renderPending = true;
      try {
        const result = await runRenderProcessFlowStandalone(
          { appId: appInp.value.trim(), guestId: guestInp.value.trim(), preview: prevCb.checkbox.checked },
          // 実行完了後（シミュレーション操作）の通知は tone を指定し、処理中スピナーのまま残さない。
          // err 指定は Mermaid の簡易表示切替など描画は継続できる通知なので warn で示す
          (m, e, tone) => {
            if (isCurrent()) panel.setStatus(m, e ? "warn" : tone || "busy");
          },
          {
            textEl,
            viewEl,
            summaryEl,
            isCurrent,
            // 読み込み先 URL などの技術的な詳細は、状態表示ではなくログへ出す
            log: (text) => panel.setResult(text),
            simUi: {
              container: cardSim.card,
              current: curEl,
              select: simSelect,
              startBtn: simStartBtn,
              undoBtn: simUndoBtn,
              execBtn: simExecBtn,
              detailEl: simDetailEl,
              historyEl: simHistoryEl,
              copyHistoryBtn: simCopyHistoryBtn
            }
          }
        );
        if (!isCurrent()) {
          panel.setStatus("対象アプリが変わりました。フロー図を再描画してください。", "warn");
          return;
        }
        renderedConnection = runConnection;
        renderedFlowData = result || null;
        setDiagramVisible(viewEl.childNodes.length > 0);
        if (result && panel.status.dataset.tone !== "err" && panel.status.dataset.tone !== "warn") {
          panel.setStatus(`プロセス図を表示しました（状態 ${Object.keys(result.states || {}).length}件 / アクション ${(result.actions || []).length}件）`, "ok");
        }
      } finally {
        renderPending = false;
      }
    }));
    appInp.setAttribute("aria-label", "対象アプリID");
    guestInp.setAttribute("aria-label", "ゲストスペースID");
    simSelect.setAttribute("aria-label", "シミュレーションのアクション");
    textEl.setAttribute("aria-label", "プロセス図のMermaidソース");
    batchBtn.addEventListener("click", () => liteRun(panel, "プロセス図を一括取得中…", async () => {
      const result = await runProcessBatchZipStandalone(
        { apps: appTable.getApps(), preview: prevCb.checkbox.checked },
        // 一部失敗・中止の最終報告（isError）は警告色にする。途中経過は処理中表示
        (m, e) => panel.setStatus(m, e || /^中止しました/.test(m) ? "warn" : "busy")
      );
      const { enabled, disabled, failed, notRun } = result.counts;
      panel.setResult([
        `結果 ${result.rows.length}件: プロセス管理あり ${enabled} / 無効 ${disabled} / 取得失敗 ${failed} / 未実行（中止） ${notRun}`,
        ...formatProcessBatchResultLines(result.rows)
      ].join("\n"));
    }));
    const batchAppLabel = (r) => `#${r.appId}${r.appName ? ` ${r.appName}` : ""}${r.guestId ? `（ゲスト ${r.guestId}）` : ""}`;
    installLiteWorkflow(panel, {
      setup: [cardApp.card],
      results: [cardDiag.card, cardSim.card, sourceFold],
      resultActions: ["render"],
      beforeRun: (actionId) => {
        if (actionId !== "render") return;
        connectionVersion++;
        renderedConnection = "";
        clearSimulationHandlers();
        textEl.value = "";
        summaryEl.innerHTML = "";
        viewEl.replaceChildren();
        setDiagramVisible(false);
        cardSim.card.style.display = "none";
        simSelect.replaceChildren(new Option("--"));
        simSelect.disabled = true;
        simUndoBtn.disabled = true;
        simCopyHistoryBtn.disabled = true;
        renderedFlowData = null;
        simDetailEl.textContent = "";
        simHistoryEl.textContent = "";
      },
      actions: [{
        id: "render",
        label: "プロセス図を表示",
        description: "状態とアクションの流れを図で表示します。結果画面でシミュレーションもできます。",
        button: runBtn,
        onSelect: () => showBatchTarget(false),
        validate: () => {
          try {
            validateProcessConnection(appInp.value, guestInp.value);
            return "";
          } catch (error) {
            return error?.message || String(error);
          }
        },
        summary: () => [["対象", connectionSummary(appInp.value.trim(), guestInp.value.trim(), prevCb.checkbox.checked ? "プレビュー" : "本番")], ["操作", "状態遷移図を表示します。レコードや設定は変更しません。"]]
      }, {
        id: "batch-zip",
        label: "複数アプリのプロセス図をZIPで保存",
        description: "対象表のアプリ（環境内の全アプリも追加できます）のプロセス図を、アプリごとの .mmd と一覧（overview.md）にまとめて ZIP で保存します。SVG は含みません。",
        button: batchBtn,
        onSelect: () => showBatchTarget(true),
        validate: () => validateProcessBatchTargets(appTable.getApps()),
        summary: () => {
          const apps = appTable.getApps();
          return [
            ["参照環境", prevCb.checkbox.checked ? "プレビュー" : "本番"],
            ["対象アプリ", `${apps.length}件
${summarizeList(apps.map(batchAppLabel))}`],
            ["出力", "アプリごとの .mmd・一覧（overview.md）・manifest.json を ZIP で保存します。"],
            ["操作", "アプリごとにプロセス管理の設定を読み取ります。レコードや設定は変更しません。取得に失敗したアプリは一覧とログに残します。"],
            ["中止したとき", "取得済みのアプリだけを保存し、残りは未実行として記録します。"]
          ];
        }
      }]
    });
  }

  // src/entries/process-lite-entry.ts
  runOnKintonePage(mountProcessLitePanel);
})();
