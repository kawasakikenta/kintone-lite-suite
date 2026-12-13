// ==========================================================================
// kintoneレコード取得.js  —  自動生成ファイル（手編集禁止）
// ==========================================================================
// このファイルは tools/統合ツール/ の npm run build (esbuild) で生成されます。
// ソース: tools/統合ツール/src/entries/record-lite-entry.js
//         tools/統合ツール/src/tabs/record-standalone.js  ← 機能の正規実装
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
  var META_KEYS = /* @__PURE__ */ new Set(["revision", "creator", "createdAt", "modifier", "modifiedAt"]);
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
  function withoutKintoneErrorLines(message, error) {
    return splitKintoneErrorLines(message, error, kintoneErrorDetailsOf(error)).lines.join("\n");
  }
  function splitKintoneErrorLines(message, error, details) {
    const known = new Set([...formatKintoneErrorLines(error), ...details].map((line) => line.trim()));
    const lines = [];
    let at = -1;
    for (const line of String(message ?? "").split("\n")) {
      if (known.size && known.has(line.trim())) {
        if (at < 0) at = lines.length;
        continue;
      }
      lines.push(line);
    }
    return { lines, at };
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
  function kusConfirm(message) {
    try {
      return getToolWindowSafe().confirm(message);
    } catch (e) {
      return window.confirm(message);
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
  function deepClone(v) {
    return v == null ? v : JSON.parse(JSON.stringify(v));
  }
  function normalizeSettingsSection(value) {
    const sortValue = (current, responseRoot = false) => {
      if (Array.isArray(current)) return current.map((item) => sortValue(item));
      if (current && typeof current === "object") {
        return Object.fromEntries(Object.keys(current).sort().filter((key) => !responseRoot || !META_KEYS.has(key)).map((key) => [key, sortValue(current[key])]));
      }
      return current;
    };
    return sortValue(value, true);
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
  function withoutApiContextLines(message) {
    return String(message ?? "").split("\n").filter((line) => !/^\s*\[API\]\s/.test(line)).join("\n").trim();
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
  function querySyntaxText(query) {
    const text = String(query || "");
    let syntax = "";
    let quoted = false;
    for (let index = 0; index < text.length; index++) {
      const char = text[index];
      if (quoted) {
        if (char === "\\" && index + 1 < text.length) index++;
        else if (char === '"') quoted = false;
        syntax += " ";
        continue;
      }
      if (char === '"') {
        quoted = true;
        syntax += " ";
      } else {
        syntax += char;
      }
    }
    return syntax;
  }
  function hasKintoneOrderByClause(query) {
    return /\border\s+by\b/i.test(querySyntaxText(query));
  }
  function hasKintonePagingClause(query) {
    const syntax = querySyntaxText(query);
    return /\blimit\s+\d+/i.test(syntax) || /\boffset\s+\d+/i.test(syntax);
  }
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
  function noteWrite() {
    if (active) active.writes += 1;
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
  function createRequestSignal(timeoutMs) {
    const controller = new AbortController();
    const runSignal = activeAbortSignal();
    let timedOut = false;
    const onAbort = () => {
      try {
        controller.abort(new RunCancelledError());
      } catch {
      }
    };
    if (runSignal?.aborted) onAbort();
    else runSignal?.addEventListener("abort", onAbort, { once: true });
    const timer = Number(timeoutMs) > 0 ? setTimeout(() => {
      timedOut = true;
      const error = new Error(`応答待ちが ${Math.round(Number(timeoutMs) / 1e3)} 秒を超えました（timeout）`);
      error.code = "TIMEOUT";
      try {
        controller.abort(error);
      } catch {
      }
    }, Number(timeoutMs)) : 0;
    return {
      signal: controller.signal,
      release: () => {
        if (timer) clearTimeout(timer);
        runSignal?.removeEventListener("abort", onAbort);
      },
      timedOut: () => timedOut
    };
  }

  // src/api.ts
  var GUEST_SPACE_ID_PATTERN = /^\d+$/;
  function buildApiPrefix(guestId, preview) {
    const g = String(guestId || "").trim();
    if (g && !GUEST_SPACE_ID_PATTERN.test(g)) throw new Error(`ゲストスペースIDは半角数字で指定してください（${g.slice(0, 40)}）。`);
    if (g) return `/k/guest/${g}/v1${preview ? "/preview" : ""}`;
    return `/k/v1${preview ? "/preview" : ""}`;
  }
  var MUTATING_PREFIX_PATTERN = /^\/k(?:\/guest\/\d+)?\/v1(?:\/preview)?$/;
  var MUTATING_PATH_PATTERN = /^(?:\/[A-Za-z0-9_-]+)+\.json$/;
  var ERR_BAD_WRITE_TARGET = "kintone REST API の書き込み先の URL が不正なため、書き込みを中止しました。";
  function assertMutatingRestTarget(prefix, path) {
    if (!MUTATING_PREFIX_PATTERN.test(String(prefix ?? "")) || !MUTATING_PATH_PATTERN.test(String(path ?? ""))) {
      throw new Error(`${ERR_BAD_WRITE_TARGET}（${String(prefix ?? "").slice(0, 80)}${String(path ?? "").slice(0, 80)}）`);
    }
  }
  var DEPLOY_PATH_SNIPPET = "app/deploy.json";
  var ERR_NO_PROD_WRITE = "本番APIへの追加・更新・削除は無効です。プレビューAPIへの書き込みのみ可能です。本番への反映はkintone管理画面から手動でデプロイしてください。";
  var ERR_NO_DEPLOY_API = "デプロイAPIの実行は無効です。本番への反映はkintone管理画面から手動でデプロイしてください。";
  var ERR_NO_RECORD_PREVIEW_API = "レコードAPIにはプレビュー用の追加・更新・削除エンドポイントがありません。レコード操作は本番REST APIを明示的な確認付きで実行します。";
  var DEFAULT_API_GET_RETRIES = 3;
  var DEFAULT_RETRY_BASE_DELAY_MS = 500;
  var DEFAULT_RETRY_MAX_DELAY_MS = 3e3;
  var API_GET_TIMEOUT_MS = 12e4;
  var FILE_TEXT_FETCH_TIMEOUT_MS = 6e4;
  var FILE_DOWNLOAD_TIMEOUT_MS = 12e4;
  var RETRIABLE_STATUS_CODES = /* @__PURE__ */ new Set([408, 409, 425, 429, 500, 502, 503, 504]);
  var RECORD_DATA_MUTATION_PATHS = /* @__PURE__ */ new Set([
    "/record.json",
    "/records.json",
    "/record/status.json",
    "/records/status.json"
  ]);
  var RECORD_CURSOR_PATH = "/records/cursor.json";
  var FILE_UPLOAD_PATH = "/file.json";
  var APP_DEPLOY_PATH = "/app/deploy.json";
  var apiGetMetrics = {
    calls: 0,
    retries: 0,
    failures: 0,
    lastLatencyMs: 0,
    lastError: "",
    byPath: {}
  };
  function isPreviewRestPrefix(prefix) {
    return String(prefix || "").includes("/v1/preview");
  }
  function normalizeApiResourcePath(path) {
    const raw = String(path || "").replace(/\\/g, "/").split("?")[0];
    const match = raw.match(/\/k(?:\/guest\/[^/]+)?\/v1(?:\/preview)?(\/.*)$/);
    const resource = match ? match[1] : raw;
    return resource.startsWith("/") ? resource : `/${resource}`;
  }
  function isRecordDataMutationPath(path) {
    return RECORD_DATA_MUTATION_PATHS.has(normalizeApiResourcePath(path));
  }
  function assertAllowsMutatingRestCall(prefix, path, method, options = {}) {
    const m = String(method || "").toUpperCase();
    if (m === "GET" || m === "HEAD" || m === "OPTIONS") return;
    if (m !== "POST" && m !== "PUT" && m !== "DELETE" && m !== "PATCH") return;
    const rel = String(path || "").replace(/\\/g, "/");
    if (rel.includes(DEPLOY_PATH_SNIPPET)) {
      if (options.allowAppDeploy === true && path === APP_DEPLOY_PATH && m === "POST" && isPreviewRestPrefix(prefix)) return assertMutatingRestTarget(prefix, path);
      throw new Error(ERR_NO_DEPLOY_API);
    }
    if (normalizeApiResourcePath(rel) === RECORD_CURSOR_PATH && (m === "POST" || m === "DELETE")) {
      if (isPreviewRestPrefix(prefix)) throw new Error(ERR_NO_RECORD_PREVIEW_API);
      return assertMutatingRestTarget(prefix, path);
    }
    if (isRecordDataMutationPath(rel)) {
      if (isPreviewRestPrefix(prefix)) throw new Error(ERR_NO_RECORD_PREVIEW_API);
      return assertMutatingRestTarget(prefix, path);
    }
    if (path === FILE_UPLOAD_PATH && m === "POST" && !isPreviewRestPrefix(prefix)) return assertMutatingRestTarget(prefix, path);
    if (!isPreviewRestPrefix(prefix)) {
      throw new Error(ERR_NO_PROD_WRITE);
    }
    assertMutatingRestTarget(prefix, path);
  }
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
  function isRetriableMutation(method, error) {
    if (!error) return false;
    const m = String(method || "").toUpperCase();
    const status = resolveHttpStatus(error);
    if (status >= 400 && status < 500) {
      if (m === "PUT" && (status === 408 || status === 429)) return true;
      return false;
    }
    if (status >= 500 && status < 600) return true;
    return isRetriableApiError(error);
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
  async function executeMutatingApiWithRetry(method, prefix, path, body, retries = DEFAULT_API_GET_RETRIES) {
    assertAllowsMutatingRestCall(prefix, path, method);
    const maxAttempts = Math.max(1, retries);
    const countsAsWrite = normalizeApiResourcePath(path) !== RECORD_CURSOR_PATH;
    let lastErr;
    for (let i = 0; i < maxAttempts; i++) {
      throwIfCancelled();
      try {
        if (countsAsWrite) noteWrite();
        return await kintone.api(`${prefix}${path}`, method, body);
      } catch (e) {
        if (isRunCancelledError(e)) throw e;
        lastErr = e;
        if (i < maxAttempts - 1 && isRetriableMutation(method, e)) {
          const waitMs = computeRetryDelayMs(i, DEFAULT_RETRY_BASE_DELAY_MS, DEFAULT_RETRY_MAX_DELAY_MS);
          await sleepUnlessCancelled(waitMs);
          continue;
        }
        break;
      }
    }
    throw apiErrorWithContext(lastErr, { method, prefix, path, payload: body });
  }
  async function apiPut(prefix, path, body, retries) {
    return executeMutatingApiWithRetry("PUT", prefix, path, body, retries);
  }
  async function apiPost(prefix, path, body, retries) {
    return executeMutatingApiWithRetry("POST", prefix, path, body, retries);
  }
  async function apiDelete(prefix, path, body, options = {}) {
    assertAllowsMutatingRestCall(prefix, path, "DELETE");
    if (!options.ignoreCancel) throwIfCancelled();
    try {
      if (!options.ignoreCancel && normalizeApiResourcePath(path) !== RECORD_CURSOR_PATH) noteWrite();
      return await kintone.api(`${prefix}${path}`, "DELETE", body);
    } catch (e) {
      if (isRunCancelledError(e)) throw e;
      throw apiErrorWithContext(e, { method: "DELETE", prefix, path, payload: body });
    }
  }
  var REVISION_CONFLICT_CODES = /* @__PURE__ */ new Set(["GAIA_CO02"]);
  function isRevisionConflictError(error) {
    if (!error) return false;
    const codes = [error?.code, error?.original?.code, error?.original?.error?.code].map((c) => String(c || "").toUpperCase()).filter(Boolean);
    if (codes.some((c) => REVISION_CONFLICT_CODES.has(c))) return true;
    const text = withoutApiContextLines(error?.message || "");
    return /GAIA_CO02|リビジョン.*(最新|一致|異な)|revision.*(latest|mismatch|conflict)/i.test(text);
  }
  function throwIfPagingClause(query) {
    if (hasKintonePagingClause(query)) {
      throw new Error("クエリ内の limit/offset はページング動作と競合します。limit/offset を取り除いて再実行してください。");
    }
  }
  async function fetchRecordsByQuery(prefix, app, query, options = {}) {
    const base = String(query || "").trim();
    throwIfPagingClause(base);
    const fields = Array.isArray(options.fields) && options.fields.length ? options.fields : void 0;
    const onProgress = typeof options.onProgress === "function" ? options.onProgress : () => {
    };
    const useCursor = hasKintoneOrderByClause(base);
    const limit = 500;
    if (!useCursor) {
      const all2 = [];
      let lastId = 0;
      while (true) {
        const cond = `$id > ${lastId}`;
        const q = base ? `(${base}) and ${cond} order by $id asc limit ${limit}` : `${cond} order by $id asc limit ${limit}`;
        const params = { app, query: q };
        if (fields) params.fields = fields.includes("$id") ? fields : [...fields, "$id"];
        const resp = await apiGet(prefix, "/records.json", params);
        if (!Array.isArray(resp?.records)) {
          throw new Error("レコード取得の応答形式が不正です（records がありません）");
        }
        const batch = resp.records;
        if (!batch.length) break;
        all2.push(...batch);
        onProgress(all2.length, "keyset");
        const nextId2 = Number(batch[batch.length - 1]?.$id?.value);
        if (!Number.isFinite(nextId2) || nextId2 <= lastId) {
          throw new Error("レコードIDの取得順が想定と異なるため中断しました（$id を fields に含めてください）");
        }
        lastId = nextId2;
        if (batch.length < limit) break;
      }
      return { records: all2, mode: "keyset" };
    }
    const createBody = { app, query: base, size: limit };
    if (fields) createBody.fields = fields;
    const created = await apiPost(prefix, "/records/cursor.json", createBody);
    const cursorId = String(created?.id || "");
    if (!cursorId) throw new Error("cursor の作成に失敗しました（id が返りません）");
    const all = [];
    let finished = false;
    try {
      while (true) {
        let resp;
        try {
          resp = await apiGet(prefix, "/records/cursor.json", { id: cursorId }, { timeoutMs: 0, retries: 1 });
        } catch (error) {
          if (isRunCancelledError(error)) throw error;
          const message = error?.message || String(error);
          throw new Error(`レコードの取得（cursor）が途中で失敗しました。取りこぼしを防ぐため自動では送り直しません。もう一度実行してください。
${message}`);
        }
        if (!Array.isArray(resp?.records)) {
          throw new Error("cursor 取得の応答形式が不正です（records がありません）");
        }
        const batch = resp.records;
        if (!batch.length && resp?.next) {
          throw new Error("cursor が次ページを示したままレコードを返さないため中断しました");
        }
        all.push(...batch);
        onProgress(all.length, "cursor");
        if (!resp?.next) {
          finished = true;
          break;
        }
      }
    } finally {
      if (!finished) {
        try {
          await apiDelete(prefix, "/records/cursor.json", { id: cursorId }, { ignoreCancel: true });
        } catch {
        }
      }
    }
    return { records: all, mode: "cursor" };
  }
  function extractSectionRevision(res) {
    if (!res || typeof res !== "object") return "";
    const candidates = [res.revision, res.appRevision, res.revisionNo, res.app?.revision];
    for (const value of candidates) {
      if (value == null || value === "") continue;
      return String(value);
    }
    return "";
  }
  var CUSTOMIZE_BODY_MAX_BYTES = 1 * 1024 * 1024;
  var CUSTOMIZE_BODY_FETCH_CONCURRENCY = 6;
  var TEXT_LIKE_EXT = /\.(js|css|mjs|ts|jsx|tsx|json|txt|html|md)$/i;
  function fnv1aHashString(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24)) >>> 0;
    }
    return h.toString(16).padStart(8, "0");
  }
  function wasCancelled(error, signal) {
    return isRunCancelledError(error) || isRunCancelledError(signal.reason);
  }
  function timeoutDetail(signal, timeoutMs) {
    const reason = signal.reason;
    const message = reason instanceof Error ? reason.message : "";
    return message || `応答待ちが ${Math.round(timeoutMs / 1e3)} 秒を超えました（timeout）`;
  }
  async function fetchTextFileBody(prefix, fileKey) {
    if (!fileKey) return { ok: false, reason: "error", detail: "fileKey がありません" };
    const url = `${prefix}/file.json?fileKey=${encodeURIComponent(fileKey)}`;
    const headers = { "X-Requested-With": "XMLHttpRequest" };
    throwIfCancelled();
    const request = createRequestSignal(FILE_TEXT_FETCH_TIMEOUT_MS);
    try {
      const resp = await fetch(url, { method: "GET", headers, signal: request.signal });
      if (!resp.ok) {
        return {
          ok: false,
          reason: "http",
          status: Number(resp.status || 0),
          detail: `HTTP ${resp.status || "error"}`
        };
      }
      const contentLengthText = resp.headers?.get?.("content-length") || "";
      const contentLength = Number(contentLengthText);
      if (Number.isFinite(contentLength) && contentLength > CUSTOMIZE_BODY_MAX_BYTES) {
        return {
          ok: false,
          reason: "oversize",
          byteSize: contentLength,
          detail: `本文サイズが上限 ${CUSTOMIZE_BODY_MAX_BYTES} bytes を超えています`
        };
      }
      const blob = await resp.blob();
      if (blob.size > CUSTOMIZE_BODY_MAX_BYTES) {
        return {
          ok: false,
          reason: "oversize",
          byteSize: blob.size,
          detail: `本文サイズが上限 ${CUSTOMIZE_BODY_MAX_BYTES} bytes を超えています`
        };
      }
      return { ok: true, text: await blob.text(), byteSize: blob.size };
    } catch (error) {
      if (wasCancelled(error, request.signal)) throw new RunCancelledError();
      return {
        ok: false,
        reason: "error",
        detail: request.timedOut() ? timeoutDetail(request.signal, FILE_TEXT_FETCH_TIMEOUT_MS) : error instanceof Error ? error.message : String(error)
      };
    } finally {
      request.release();
    }
  }
  var FILE_DOWNLOAD_DEFAULT_MAX_BYTES = 20 * 1024 * 1024;
  async function fetchTextFileBodyWithRetry(prefix, fileKey) {
    let result = await fetchTextFileBody(prefix, fileKey);
    if (result.ok === true) return result;
    if (result.reason === "oversize") return result;
    throwIfCancelled();
    result = await fetchTextFileBody(prefix, fileKey);
    return result;
  }
  async function runTaskFactoriesWithConcurrency(tasks, concurrency) {
    if (!tasks.length) return;
    const limit = Math.max(1, Math.min(tasks.length, Math.floor(concurrency) || 1));
    let nextIndex = 0;
    await Promise.all(Array.from({ length: limit }, async () => {
      while (nextIndex < tasks.length) {
        const index = nextIndex++;
        await tasks[index]();
      }
    }));
  }
  async function fetchCustomizeFileBodies(customizeSection, prefix) {
    const stats = { fetched: 0, skipped: 0, failed: 0, skippedFiles: [], failedFiles: [] };
    if (!customizeSection || typeof customizeSection !== "object") return stats;
    const tasks = [];
    for (const platform of ["desktop", "mobile"]) {
      for (const kind of ["js", "css"]) {
        const arr = customizeSection?.[platform]?.[kind];
        if (!Array.isArray(arr)) continue;
        for (const item of arr) {
          if (!item || typeof item !== "object" || item.type !== "FILE") continue;
          const fileKey = item?.file?.fileKey;
          const fileName = String(item?.file?.name || "");
          if (!fileKey) {
            item._bodyUnavailable = "missing-key";
            stats.skipped += 1;
            stats.skippedFiles.push({ fileName, fileKey: "", reason: "missing-key", detail: "fileKey がありません" });
            continue;
          }
          if (fileName && !TEXT_LIKE_EXT.test(fileName)) {
            item._bodyUnavailable = "unsupported";
            stats.skipped += 1;
            stats.skippedFiles.push({ fileName, fileKey, reason: "unsupported", detail: "テキスト形式ではないため本文比較を省略しました" });
            continue;
          }
          tasks.push(async () => {
            const result = await fetchTextFileBodyWithRetry(prefix, fileKey);
            if (result.ok === false) {
              item._bodyUnavailable = result.reason;
              const issue = {
                fileName,
                fileKey,
                reason: result.reason,
                detail: result.detail,
                ...result.byteSize === void 0 ? {} : { byteSize: result.byteSize }
              };
              if (result.reason === "oversize") {
                stats.skipped += 1;
                stats.skippedFiles.push(issue);
              } else {
                stats.failed += 1;
                stats.failedFiles.push(issue);
              }
              return;
            }
            item._bodyText = result.text;
            item._bodyHash = fnv1aHashString(result.text);
            stats.fetched += 1;
          });
        }
      }
    }
    await runTaskFactoriesWithConcurrency(tasks, CUSTOMIZE_BODY_FETCH_CONCURRENCY);
    return stats;
  }
  function setAuxiliaryFetchError(section, label, failed, error, files = []) {
    if (!section || typeof section !== "object") return;
    const countText = failed > 0 ? `（${failed}件）` : "";
    const detail = error instanceof Error ? error.message : error == null ? "" : String(error);
    const fileText = files.length ? ` [${files.slice(0, 3).map((item) => `${item.fileName || item.fileKey || "(名称不明)"}${item.detail ? `: ${item.detail}` : ""}`).join(", ")}${files.length > 3 ? ", …" : ""}]` : "";
    section._fetchError = `${label}の取得に失敗したため、このセクションは比較できません${countText}${fileText}${detail ? `: ${detail}` : ""}`;
  }
  async function fetchPluginConfigs(pluginSection, prefix, appId) {
    const stats = { fetched: 0, skipped: 0, failed: 0 };
    if (!pluginSection || typeof pluginSection !== "object") return stats;
    const plugins = Array.isArray(pluginSection.plugins) ? pluginSection.plugins : [];
    if (!plugins.length) return stats;
    const tasks = [];
    for (const plugin of plugins) {
      if (!plugin || typeof plugin !== "object") continue;
      const id = String(plugin.id || "").trim();
      if (!id) {
        stats.skipped += 1;
        continue;
      }
      tasks.push(async () => {
        try {
          const res = await apiGet(prefix, "/app/plugin/config.json", { app: appId, id });
          if (res && typeof res === "object") {
            plugin._config = res?.config != null ? res.config : res;
            stats.fetched += 1;
          } else {
            stats.skipped += 1;
          }
        } catch (e) {
          if (isRunCancelledError(e)) throw e;
          stats.failed += 1;
        }
      });
    }
    await runTaskFactoriesWithConcurrency(tasks, CUSTOMIZE_BODY_FETCH_CONCURRENCY);
    return stats;
  }
  var BUNDLE_FETCH_CONCURRENCY = 3;
  async function fetchBundle({ appId, guestId, preview, sections, onProgress, rawSettings = false, skipPluginConfig = false, skipCustomizeBodies = false }) {
    const app = String(appId || "").trim();
    if (!app) throw new Error("アプリIDが必要です");
    const bundle = {
      appId: app,
      guestId: String(guestId || "").trim(),
      preview: !!preview,
      fetchedAt: (/* @__PURE__ */ new Date()).toISOString(),
      meta: { sectionRevisions: {} },
      sections: {}
    };
    const defs = [...new Set(sections)].flatMap((sec) => {
      const def = SECTION_DEFS.find((x) => x.key === sec);
      return def ? [def] : [];
    });
    const results = new Array(defs.length);
    let completed = 0;
    await runTaskFactoriesWithConcurrency(defs.map((def, index) => async () => {
      try {
        const sectionPreview = def.previewEndpoint === false ? false : preview;
        const prefix = buildApiPrefix(guestId, sectionPreview);
        const params = typeof def.paramBuilder === "function" ? def.paramBuilder(app) : { app };
        const res = await apiGet(prefix, def.endpoint, params);
        const revision = extractSectionRevision(res);
        results[index] = { value: rawSettings ? deepClone(res) : normalizeSettingsSection(res), revision };
      } catch (e) {
        if (isRunCancelledError(e)) throw e;
        results[index] = { value: { _fetchError: e?.message || String(e) }, revision: "" };
      }
      completed += 1;
      onProgress?.(completed / defs.length, def.label);
    }), BUNDLE_FETCH_CONCURRENCY);
    defs.forEach((def, index) => {
      const { value, revision } = results[index];
      bundle.sections[def.key] = value;
      if (revision) bundle.meta.sectionRevisions[def.key] = revision;
    });
    if (!rawSettings && !skipCustomizeBodies && sections.includes("customizeSettings")) {
      const cust = bundle.sections.customizeSettings;
      if (cust && !cust._fetchError) {
        try {
          const prefix = buildApiPrefix(guestId, false);
          const stats = await fetchCustomizeFileBodies(cust, prefix);
          if (stats.skippedFiles.length) {
            cust._partial = {
              kind: "customizeBody",
              message: "一部ファイルは本文比較を省略し、fileKey で比較します",
              files: stats.skippedFiles
            };
          }
          if (stats.failed > 0) {
            setAuxiliaryFetchError(cust, "JS/CSSファイル本文", stats.failed, void 0, stats.failedFiles);
          }
        } catch (e) {
          if (isRunCancelledError(e)) throw e;
          setAuxiliaryFetchError(cust, "JS/CSSファイル本文", 0, e);
        }
      }
    }
    if (!rawSettings && sections.includes("pluginSettings")) {
      const plug = bundle.sections.pluginSettings;
      if (plug && !plug._fetchError && !skipPluginConfig) {
        try {
          const prefix = buildApiPrefix(guestId, preview);
          const stats = await fetchPluginConfigs(plug, prefix, app);
          const unavailable = stats.failed + stats.skipped;
          if (unavailable > 0) setAuxiliaryFetchError(plug, "プラグイン設定", unavailable);
        } catch (e) {
          if (isRunCancelledError(e)) throw e;
          setAuxiliaryFetchError(plug, "プラグイン設定", 0, e);
        }
      }
    }
    return bundle;
  }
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
  function makeChip(opts) {
    const lab = document.createElement("label");
    lab.className = "kus-lp__chip";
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
  var tabSequence = 0;
  function makeTabs(specs, opts = {}) {
    const bar = document.createElement("div");
    bar.className = "kus-lp__tabs";
    bar.setAttribute("role", "tablist");
    const panels = document.createElement("div");
    panels.className = "kus-lp__tab-panels";
    const tabBtns = [];
    const tabPanels = [];
    function activate(id) {
      specs.forEach((spec, i) => {
        const on = spec.id === id;
        tabBtns[i].setAttribute("aria-selected", on ? "true" : "false");
        tabBtns[i].tabIndex = on ? 0 : -1;
        tabPanels[i].hidden = !on;
      });
    }
    specs.forEach((spec) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "kus-lp__tab";
      btn.setAttribute("role", "tab");
      btn.textContent = spec.label;
      btn.dataset.tab = spec.id;
      let tabId;
      do {
        tabId = `kus-lite-tab-${++tabSequence}`;
      } while (document.getElementById(tabId));
      btn.id = tabId;
      btn.setAttribute("aria-controls", `${tabId}-panel`);
      btn.addEventListener("click", () => activate(spec.id));
      btn.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const index = specs.indexOf(spec);
        const next = event.key === "Home" ? 0 : event.key === "End" ? specs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : specs.length - 1)) % specs.length;
        activate(specs[next].id);
        tabBtns[next].focus();
      });
      bar.appendChild(btn);
      tabBtns.push(btn);
      const panel = document.createElement("div");
      panel.className = "kus-lp__tab-panel";
      panel.setAttribute("role", "tabpanel");
      panel.id = `${tabId}-panel`;
      panel.setAttribute("aria-labelledby", tabId);
      panel.hidden = true;
      spec.build(panel);
      panels.appendChild(panel);
      tabPanels.push(panel);
    });
    const initial = specs.find((spec) => spec.id === opts.initial)?.id || specs[0]?.id;
    if (initial) activate(initial);
    return { bar, panels };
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
  function describeInnerCancel(label, error) {
    if (!isCancelReportError(error)) return [`${label}: 実行中に中止しました（途中まで実行した内容は取り消していません）`];
    const [first, ...rest] = String(error.message).split("\n");
    return [`${label}: ${first}`, ...rest.map((line) => `  ${line}`)];
  }

  // src/settingsWrite.ts
  var KINTONE_ERROR_CODE = /^[A-Z][A-Z0-9]*_[A-Z]{2}\d{2}$/;
  function isKintoneRejection(error) {
    for (let current = error, depth = 0; current && typeof current === "object" && depth < 5; current = current.original, depth++) {
      if (KINTONE_ERROR_CODE.test(String(current.code ?? ""))) return true;
    }
    return false;
  }

  // src/tabs/record-query.ts
  var RECORDS_WRITE_CHUNK = 100;
  function csvEscape(val) {
    const s = String(val == null ? "" : val);
    return s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r") ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  var CSV_FORMULA_RE = /^[\s\uFEFF]*[=+\-@\uff1d\uff0b\uff0d\uff20]/;
  var CSV_CONTROL_RE = /^[\t\r\n]/;
  var CSV_NUMERIC_RE = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
  function neutralizeCsvFormula(text) {
    if (CSV_NUMERIC_RE.test(text)) return text;
    if (CSV_FORMULA_RE.test(text) || CSV_CONTROL_RE.test(text)) return "'" + text;
    return text;
  }
  function extractRecordCsvValue(rec, code) {
    const f = rec?.[code];
    if (!f) return "";
    const type = String(f.type || "");
    if (type === "USER_SELECT" || type === "ORGANIZATION_SELECT" || type === "GROUP_SELECT" || type === "STATUS_ASSIGNEE") {
      return (Array.isArray(f.value) ? f.value : []).map((v) => v?.code || v?.name || "").join(",");
    }
    if (type === "CREATOR" || type === "MODIFIER") return f.value?.code || f.value?.name || "";
    if (type === "CHECK_BOX" || type === "MULTI_SELECT" || type === "CATEGORY") return (Array.isArray(f.value) ? f.value : []).join(",");
    if (type === "FILE") return (Array.isArray(f.value) ? f.value : []).map((file) => file?.name || "").join(",");
    if (type === "SUBTABLE") return `${(Array.isArray(f.value) ? f.value : []).length}行`;
    if (typeof f.value === "object" && f.value !== null) return JSON.stringify(f.value);
    return f.value == null ? "" : String(f.value);
  }
  function buildRecordsCsvText(records, propKeys, options) {
    const headers = Array.isArray(options?.headers) && options.headers.length === propKeys.length ? options.headers : propKeys;
    const lineEnding = options?.lineEnding === "\r\n" ? "\r\n" : "\n";
    const neutralize = options?.neutralizeFormula !== false;
    const norm = (val) => neutralize ? neutralizeCsvFormula(val) : val;
    const lines = [headers.map((h) => csvEscape(norm(h))).join(",")];
    for (const rec of records) lines.push(propKeys.map((k) => csvEscape(norm(extractRecordCsvValue(rec, k)))).join(","));
    return "\uFEFF" + lines.join(lineEnding);
  }
  function sanitizeZipSegment(value, fallback = "item") {
    const cleaned = String(value == null ? "" : value).replace(/[\\/:*?"<>|]/g, "_").replace(UNSAFE_FILENAME_CHARS, "").trim();
    return !cleaned || /^\.+$/.test(cleaned) ? fallback : cleaned;
  }
  function uniqueZipName(used, raw, fileKey, idx) {
    const safeName = sanitizeZipSegment(raw || "file.bin", "file.bin");
    const safePrefix = sanitizeZipSegment(String(fileKey || "").slice(0, 12) || String(idx + 1), "file");
    return uniqueZipEntryName(used, `${safePrefix}_${safeName}`);
  }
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
  var DEFAULT_CHECK_BEFORE_RETRY = "対象アプリのレコード件数";
  var spanText = (span) => span.first === span.last ? span.first : `${span.first} 〜 ${span.last}`;
  function describeAppendedBeforeStop(done, doneSpan) {
    if (done <= 0) return "";
    return `確定済みの ${done}件${doneSpan ? `（${spanText(doneSpan)}）` : ""}は追加済みです。同じ内容のまま再実行すると二重に追加されるため、確定済みの分を除いてから再実行してください。`;
  }
  function describeKintoneRecordErrors(error, offset = 0, describeItem = (index) => `${index + 1}件目`, describeField = (code) => code) {
    const lines = collectKintoneErrors(error, { record: (index) => describeItem(offset + index), recordField: describeField }).map(formatKintoneError);
    return lines.length > KINTONE_ERROR_LIST_LIMIT ? [...lines.slice(0, KINTONE_ERROR_LIST_LIMIT), kintoneErrorOverflowLine(lines.length - KINTONE_ERROR_LIST_LIMIT)] : lines;
  }
  function isUnconfirmedWriteFailure(error) {
    if (error == null || isRunCancelledError(error)) return false;
    return !isKintoneRejection(error);
  }
  function describeBatchWriteFailure(label, failure, error, details = []) {
    const message = error instanceof Error ? error.message : String(error ?? "");
    const reason = details.length ? withoutKintoneErrorLines(message, error) : message;
    const remaining = Math.max(0, failure.total - failure.done);
    return [
      `${label}が途中で失敗しました。`,
      `確定済み: ${failure.done}件 / 失敗チャンク: ${failure.from}～${failure.to}件目 / 未処理: ${remaining}件（全${failure.total}件）`,
      failure.unconfirmed ? `失敗チャンク（${failure.from}～${failure.to}件目）は、応答が届かなかったため、kintone に書き込まれたかどうか確認できません。再実行する前に、kintone 画面で${failure.checkBeforeRetry || DEFAULT_CHECK_BEFORE_RETRY}を確認してください。` : "",
      failure.unconfirmed && failure.chunkSpan ? `この塊の ${failure.to - failure.from + 1}件: ${spanText(failure.chunkSpan)}` : "",
      failure.appends ? describeAppendedBeforeStop(failure.done, failure.doneSpan) : "",
      reason ? `原因: ${reason}` : "",
      ...details.length ? ["エラーの詳細（このチャンクは全体が取り消されています）:", ...details] : []
    ].filter(Boolean).join("\n");
  }
  async function writeInChunks(items, label, writeChunk, onProgress, chunkSize = RECORDS_WRITE_CHUNK, describeItem, describeField, checkBeforeRetry, options = {}) {
    const size = Math.max(1, Math.floor(chunkSize) || RECORDS_WRITE_CHUNK);
    let done = 0;
    for (let i = 0; i < items.length; i += size) {
      const chunk = items.slice(i, i + size);
      try {
        await writeChunk(chunk, Math.floor(i / size));
      } catch (error) {
        const unconfirmed = isUnconfirmedWriteFailure(error);
        const details = unconfirmed ? [] : describeKintoneRecordErrors(error, i, describeItem, describeField);
        const chunkSpan = unconfirmed && describeItem ? { first: describeItem(i), last: describeItem(i + chunk.length - 1) } : void 0;
        const appends = !!options.appends;
        const doneSpan = appends && done > 0 && describeItem ? { first: describeItem(0), last: describeItem(done - 1) } : void 0;
        const wrapped = new Error(describeBatchWriteFailure(label, { done, from: i + 1, to: i + chunk.length, total: items.length, unconfirmed, checkBeforeRetry, chunkSpan, ...appends ? { appends, doneSpan } : {} }, error, details));
        wrapped.partial = { done, from: i + 1, to: i + chunk.length, total: items.length, ...unconfirmed ? { unconfirmed } : {} };
        wrapped.original = error;
        wrapped.kintoneErrorDetails = details;
        throw wrapped;
      }
      done += chunk.length;
      if (onProgress) onProgress(done, items.length);
    }
    return done;
  }

  // src/tabs/record-csv-export.ts
  var DETAIL_ID_COLUMNS = ["$id", "$rowId", "$rowIndex"];
  var VALUELESS_FIELD_TYPES = /* @__PURE__ */ new Set(["LABEL", "SPACER", "HR", "GROUP", "REFERENCE_TABLE"]);
  function tableFileName(fieldCode, used) {
    let stem = sanitizeZipSegment(fieldCode, "table").normalize("NFC").replace(/[\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/^\.+|[. ]+$/g, "");
    stem = Array.from(stem).slice(0, 50).join("").replace(/[. ]+$/g, "") || "table";
    if (/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(stem)) stem = `_${stem}`;
    const canonicalStem = stem.toLowerCase();
    const unique = uniqueZipEntryName(used, `${canonicalStem}.csv`);
    const suffix = unique.slice(canonicalStem.length, -".csv".length);
    return `tables/${stem}${suffix}.csv`;
  }
  function parentRecordId(record, index) {
    const value = record?.$id?.value;
    if (typeof value !== "string" && typeof value !== "number" || !String(value).trim() || typeof value === "number" && !Number.isFinite(value)) {
      throw new Error(`${index + 1}件目のレコードID（$id）がありません。サブテーブル明細を親レコードへ紐付けられないためCSV出力を中止しました。`);
    }
    return String(value);
  }
  function formatCsvColumnHeader(code, prop, mode = "code") {
    if (mode === "code" || DETAIL_ID_COLUMNS.includes(code) && !prop?.label) return code;
    const label = String(prop?.label || code);
    return mode === "both" ? `${label} [${code}]` : label;
  }
  function buildRecordCsvExport(records, properties, options) {
    const headerMode = options?.headerMode || "code";
    const lineEnding = options?.lineEnding;
    const neutralizeFormula = options?.neutralizeFormula;
    const parentColumns = Object.keys(properties || {}).filter((code) => !VALUELESS_FIELD_TYPES.has(properties[code]?.type));
    const tableFields = /* @__PURE__ */ new Map();
    for (const code of parentColumns) {
      if (properties[code]?.type === "SUBTABLE") tableFields.set(code, properties[code].fields || {});
    }
    for (const record of records) {
      for (const [code, field] of Object.entries(record || {})) {
        if (field?.type !== "SUBTABLE" || tableFields.has(code)) continue;
        if (Object.prototype.hasOwnProperty.call(properties || {}, code)) {
          throw new Error(`フィールド ${code} の設定と取得レコードの型が一致しません。フィールド情報とレコードを取得し直してください。`);
        }
        tableFields.set(code, {});
        parentColumns.push(code);
      }
    }
    if (!tableFields.size) {
      const headers = parentColumns.map((code) => formatCsvColumnHeader(code, properties?.[code], headerMode));
      return {
        parentCsv: buildRecordsCsvText(records, parentColumns, { headers, lineEnding, neutralizeFormula }),
        tables: [],
        warnings: []
      };
    }
    const recordIds = records.map(parentRecordId);
    const warnings = [];
    const tables = [];
    const usedNames = /* @__PURE__ */ new Set();
    for (const [fieldCode, childProperties] of tableFields) {
      const childColumns = new Set(Object.keys(childProperties).filter((code) => !VALUELESS_FIELD_TYPES.has(childProperties[code]?.type)));
      const detailRecords = [];
      records.forEach((record, recordIndex) => {
        const parentId = recordIds[recordIndex];
        const field = Object.prototype.hasOwnProperty.call(record || {}, fieldCode) ? record[fieldCode] : void 0;
        if (field == null) {
          warnings.push(`レコードID ${parentId}: テーブル ${fieldCode} を取得できませんでした（閲覧権限などを確認してください）。空テーブルとは区別して明細を省略しています。`);
          return;
        }
        if (field.type !== "SUBTABLE" || !Array.isArray(field.value)) {
          throw new Error(`レコードID ${parentId}: テーブル ${fieldCode} の型または行データが不正なためCSV出力を中止しました。`);
        }
        field.value.forEach((row, rowIndex) => {
          if (!row || typeof row.value !== "object" || row.value === null || Array.isArray(row.value)) {
            throw new Error(`レコードID ${parentId}: テーブル ${fieldCode} の${rowIndex + 1}行目の値が不正なためCSV出力を中止しました。`);
          }
          Object.keys(row.value).forEach((code) => childColumns.add(code));
          detailRecords.push({
            ...row.value,
            $id: { value: parentId },
            $rowId: { value: row.id ?? "" },
            $rowIndex: { value: rowIndex + 1 }
          });
        });
      });
      const collision = DETAIL_ID_COLUMNS.find((code) => childColumns.has(code));
      if (collision) {
        throw new Error(`テーブル ${fieldCode} の子フィールド ${collision} が明細の識別列と重複するためCSV出力を中止しました。`);
      }
      const tableColKeys = [...DETAIL_ID_COLUMNS, ...childColumns];
      const tableHeaders = tableColKeys.map((code) => formatCsvColumnHeader(code, childProperties?.[code], headerMode));
      tables.push({
        fieldCode,
        fileName: tableFileName(fieldCode, usedNames),
        csvText: buildRecordsCsvText(detailRecords, tableColKeys, { headers: tableHeaders, lineEnding, neutralizeFormula }),
        rowCount: detailRecords.length
      });
    }
    const finalParentKeys = ["$id", ...parentColumns.filter((code) => code !== "$id")];
    const finalParentHeaders = finalParentKeys.map((code) => formatCsvColumnHeader(code, properties?.[code], headerMode));
    return {
      parentCsv: buildRecordsCsvText(records, finalParentKeys, { headers: finalParentHeaders, lineEnding, neutralizeFormula }),
      tables,
      warnings
    };
  }

  // src/tabs/record-metadata.ts
  function isObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }
  function readRecordViews(response) {
    if (!isObject(response?.views)) throw new Error("一覧設定の応答が不正です。再取得してください");
    return Object.entries(response.views).flatMap(([name, view]) => {
      if (!isObject(view) || !["LIST", "CALENDAR", "CUSTOM"].includes(view.type)) return [];
      const filter = String(view.filterCond || "").trim();
      const sort = String(view.sort || "").trim();
      return [{
        id: String(view.id ?? name),
        name: String(view.name || name),
        type: view.type,
        index: Number(view.index) || 0,
        filter,
        sort,
        query: [filter, sort ? `order by ${sort}` : ""].filter(Boolean).join(" ")
      }];
    }).sort((a, b) => a.index - b.index);
  }
  function readAttachmentFields(response) {
    if (!isObject(response?.properties)) throw new Error("フィールド設定の応答が不正です。再取得してください");
    const choices = [];
    for (const [key, field] of Object.entries(response.properties)) {
      if (!isObject(field)) continue;
      const code = String(field.code || key);
      const label = String(field.label || code);
      if (field.type === "FILE") choices.push({ fileFieldCode: code, fileLabel: label, tableFieldCode: "", tableLabel: "" });
      if (field.type !== "SUBTABLE" || !isObject(field.fields)) continue;
      for (const [childKey, child] of Object.entries(field.fields)) {
        if (!isObject(child) || child.type !== "FILE") continue;
        const childCode = String(child.code || childKey);
        choices.push({ fileFieldCode: childCode, fileLabel: String(child.label || childCode), tableFieldCode: code, tableLabel: label });
      }
    }
    return choices;
  }

  // src/tabs/record-csv-import.ts
  var SUPPORTED = /* @__PURE__ */ new Set([
    "SINGLE_LINE_TEXT",
    "MULTI_LINE_TEXT",
    "RICH_TEXT",
    "NUMBER",
    "LINK",
    "RADIO_BUTTON",
    "DROP_DOWN",
    "CHECK_BOX",
    "MULTI_SELECT",
    "DATE",
    "TIME",
    "DATETIME",
    "USER_SELECT",
    "ORGANIZATION_SELECT",
    "GROUP_SELECT"
  ]);
  var enabled = (value) => value === true || value === "true";
  var has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  var writable = (field) => SUPPORTED.has(String(field?.type || "")) && !field?.expression;
  function csvImportUnsupportedFields(properties) {
    const targets = new Set(Object.values(properties).flatMap((field) => (field?.lookup?.fieldMappings || []).map((mapping) => String(mapping.field))));
    return new Map(Object.entries(properties).filter(([code, field]) => !writable(field) || targets.has(code)).map(([code, field]) => [code, `${String(field?.type || "不明な種類")}${field?.expression ? "・自動計算" : ""}${targets.has(code) ? "・ルックアップのコピー先" : ""}`]));
  }
  function isCalendarDate(year, month, day) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day) || month < 1 || month > 12 || day < 1) return false;
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return day <= lastDay;
  }
  var DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
  var DATETIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-](\d{2}):?(\d{2}))?$/;
  function isValidCsvDate(text) {
    const m = DATE_PATTERN.exec(text);
    return !!m && isCalendarDate(Number(m[1]), Number(m[2]), Number(m[3]));
  }
  function isValidCsvDateTime(text) {
    const m = DATETIME_PATTERN.exec(text);
    if (!m) return false;
    const [hour, minute, second] = [Number(m[4]), Number(m[5]), Number(m[6] ?? 0)];
    const offsetOk = m[7] === void 0 || Number(m[7]) <= 23 && Number(m[8]) <= 59;
    return isCalendarDate(Number(m[1]), Number(m[2]), Number(m[3])) && hour <= 23 && minute <= 59 && second <= 59 && offsetOk;
  }
  function splitCsvListValue(value) {
    const text = String(value ?? "").trim();
    return text ? text.split(",").map((item) => item.trim()).filter(Boolean) : [];
  }
  function coerceCsvImportValue(rawValue, fieldDef) {
    const type = String(fieldDef?.type || "");
    if (type === "CHECK_BOX" || type === "MULTI_SELECT") return splitCsvListValue(rawValue);
    if (["USER_SELECT", "ORGANIZATION_SELECT", "GROUP_SELECT"].includes(type)) return splitCsvListValue(rawValue).map((code) => ({ code }));
    if (type === "NUMBER") {
      const trimmed = String(rawValue ?? "").trim();
      if (fieldDef?.lookup) {
        const m = /^[A-Za-z][A-Za-z0-9_-]*-(\d+)$/.exec(trimmed);
        if (m) return m[1];
      }
      return trimmed;
    }
    return rawValue;
  }
  function validateCsvImportHeader(header, properties) {
    if (header.includes("$id")) throw new Error("CSV内にシステムフィールド（$idなど）が含まれています。インポート時は除外してください。");
    if (!header.length || header.some((code) => !code)) throw new Error("CSVヘッダに空の列があります。すべての列にフィールドコードを指定してください。");
    const duplicate = header.filter((code, index) => header.indexOf(code) !== index);
    if (duplicate.length) throw new Error(`CSVヘッダが重複しています: ${[...new Set(duplicate)].join(", ")}`);
    const unknown = header.filter((code) => !has(properties, code));
    if (unknown.length) throw new Error(`CSVヘッダに存在しないフィールドコードがあります: ${unknown.join(", ")}`);
    const excluded = csvImportUnsupportedFields(properties);
    const unsupported = header.filter((code) => excluded.has(code)).map((code) => `${code}(${excluded.get(code)})`);
    if (unsupported.length) throw new Error(`CSVインポート非対応のフィールドが含まれています: ${unsupported.join(", ")}`);
  }
  function parseCsvText(csv) {
    const rows = [];
    let current = [];
    let cell = "";
    let quoted = false;
    let closed = false;
    const error = (message) => new Error(`CSV ${rows.length + 1}行目・${current.length + 1}列目: ${message}`);
    const pushCell = () => {
      current.push(cell);
      cell = "";
      closed = false;
    };
    for (let i = 0; i < csv.length; i++) {
      const char = csv[i];
      if (quoted) {
        if (char === '"' && csv[i + 1] === '"') {
          cell += '"';
          i++;
        } else if (char === '"') {
          quoted = false;
          closed = true;
        } else cell += char;
        continue;
      }
      if (char === ",") pushCell();
      else if (char === "\r" || char === "\n") {
        if (char === "\r" && csv[i + 1] === "\n") i++;
        pushCell();
        rows.push(current);
        current = [];
      } else if (char === '"' && !cell && !closed) quoted = true;
      else {
        if (char === '"' || closed) throw error("ダブルクォートの位置が不正です");
        cell += char;
      }
    }
    if (quoted) throw error("ダブルクォートが閉じられていません");
    if (cell || current.length || closed) {
      pushCell();
      rows.push(current);
    }
    return rows;
  }
  function planCsvImport(rows, properties) {
    if (!properties || typeof properties !== "object" || Array.isArray(properties)) throw new Error("フィールド設定の応答が不正です");
    if (rows.length < 2) throw new Error("ヘッダ行とデータ行が必要です");
    const header = rows[0].map((code) => code.trim());
    validateCsvImportHeader(header, properties);
    const columns = header.map((code) => ({ code, label: String(properties[code].label || code), type: String(properties[code].type || "") }));
    const records = [], recordRows = [], issues = [], sample = [];
    let issueCount = 0, count = 0;
    const issue = (row, field, message) => {
      issueCount++;
      if (issues.length < 100) issues.push({ row, field, message });
    };
    const mapped = new Set(header.flatMap((code) => (properties[code]?.lookup?.fieldMappings || []).map((mapping) => String(mapping.field))));
    for (const [code, field] of Object.entries(properties)) {
      const defaultValue = field?.defaultValue;
      const hasDefault = enabled(field?.defaultNowValue) || (Array.isArray(defaultValue) ? defaultValue.length > 0 : defaultValue !== void 0 && defaultValue !== null && String(defaultValue) !== "");
      if (enabled(field?.required) && writable(field) && !header.includes(code) && !mapped.has(code) && !hasDefault) {
        issue(1, `${field.label || code}［${code}］`, "必須フィールドの列がなく、初期値もありません");
      }
    }
    const seenValues = /* @__PURE__ */ new Map();
    for (let index = 1; index < rows.length; index++) {
      const values = rows[index], row = index + 1;
      if (values.every((value) => value === "")) continue;
      count++;
      if (sample.length < 5) sample.push({ row, values: values.slice(0, 6).map((value) => value.length > 120 ? value.slice(0, 120) + "…" : value) });
      if (values.length !== header.length) {
        issue(row, "", `列数が一致しません（ヘッダ ${header.length}列 / データ ${values.length}列）`);
        continue;
      }
      const record = /* @__PURE__ */ Object.create(null);
      for (let col = 0; col < header.length; col++) {
        const code = header[col], def = properties[code], value = coerceCsvImportValue(values[col], def);
        const label = `${def.label || code}［${code}］`;
        const empty = Array.isArray(value) ? value.length === 0 : value === "";
        if (enabled(def.required) && empty) issue(row, label, "必須項目が空です");
        if (!empty && def.type === "NUMBER") {
          const numText = String(value);
          if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(numText)) {
            issue(row, label, "数値の形式が不正です");
          } else {
            const numVal = Number(numText);
            if (def.minValue !== void 0 && def.minValue !== null && String(def.minValue) !== "" && numVal < Number(def.minValue)) {
              issue(row, label, `最小値（${def.minValue}）を下回っています`);
            }
            if (def.maxValue !== void 0 && def.maxValue !== null && String(def.maxValue) !== "" && numVal > Number(def.maxValue)) {
              issue(row, label, `最大値（${def.maxValue}）を超えています`);
            }
          }
        }
        if (!empty && typeof value === "string" && ["SINGLE_LINE_TEXT", "MULTI_LINE_TEXT", "LINK"].includes(def.type)) {
          const charLen = Array.from(value).length;
          if (def.minLength !== void 0 && def.minLength !== null && String(def.minLength) !== "" && charLen < Number(def.minLength)) {
            issue(row, label, `最小文字数（${def.minLength}文字）未満です`);
          }
          if (def.maxLength !== void 0 && def.maxLength !== null && String(def.maxLength) !== "" && charLen > Number(def.maxLength)) {
            issue(row, label, `最大文字数（${def.maxLength}文字）を超えています`);
          }
        }
        if (!empty && def.type === "DATE") {
          const text = String(value).trim();
          if (!DATE_PATTERN.test(text)) issue(row, label, "日付の形式が不正です（YYYY-MM-DD）");
          else if (!isValidCsvDate(text)) issue(row, label, `存在しない日付です（${text}）`);
        }
        if (!empty && def.type === "TIME" && !/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(String(value).trim())) {
          issue(row, label, "時刻の形式が不正です（HH:MM）");
        }
        if (!empty && def.type === "DATETIME") {
          const text = String(value).trim();
          if (!DATETIME_PATTERN.test(text)) issue(row, label, "日時の形式が不正です（ISO 8601形式: YYYY-MM-DDTHH:MM:SSZ）");
          else if (!isValidCsvDateTime(text)) issue(row, label, `存在しない日時です（${text}）`);
        }
        if (["RADIO_BUTTON", "DROP_DOWN", "CHECK_BOX", "MULTI_SELECT"].includes(def.type)) {
          const choices = Array.isArray(value) ? value : empty ? [] : [value];
          for (const choice of choices) if (!has(def.options || {}, String(choice))) issue(row, label, `選択肢にありません: ${choice}`);
        }
        if (enabled(def.unique) && !empty && typeof value === "string") {
          const seen = seenValues.get(code) || /* @__PURE__ */ new Map();
          if (seen.has(value)) issue(row, label, `CSV内で同じ値が重複しています（${seen.get(value)}行目）`);
          else seen.set(value, row);
          seenValues.set(code, seen);
        }
        record[code] = { value };
      }
      records.push(record);
      recordRows.push(row);
    }
    if (!count) throw new Error("登録するデータがありません");
    return { count, columns, issues, issueCount, sample, records, recordRows };
  }
  function formatCsvImportReport(report) {
    const lines = [
      `${report.count}件 / ${report.columns.length}フィールド / 検出した問題 ${report.issueCount}件`,
      `列: ${report.columns.map((col) => `${col.label}［${col.code}］`).join(", ")}`
    ];
    for (const issue of report.issues) lines.push(`${issue.row}行目${issue.field ? `・${issue.field}` : ""}: ${issue.message}`);
    if (report.issueCount > report.issues.length) lines.push(`ほか ${report.issueCount - report.issues.length}件（表示は先頭100件）`);
    return lines.join("\n");
  }

  // src/tabs/record-process-metadata.ts
  function describeEntities(entities) {
    if (!Array.isArray(entities)) return [];
    const types = { USER: "ユーザー", GROUP: "グループ", ORGANIZATION: "組織", FIELD_ENTITY: "フィールド", CREATOR: "作成者", CUSTOM_FIELD: "共通管理項目" };
    return entities.map((item) => {
      const entity = item?.entity || {};
      return `${types[entity.type] || entity.type || "不明"}${entity.code ? `: ${entity.code}` : ""}${item?.includeSubs ? "（下位組織を含む）" : ""}`;
    });
  }
  function readProcessActionChoices(response) {
    if (!Array.isArray(response?.actions)) throw new Error("プロセス管理のアクション情報が不正です。再取得してください。");
    const counts = /* @__PURE__ */ new Map();
    for (const action of response.actions) {
      const key = JSON.stringify([action?.from, action?.name]);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return response.actions.map((action) => {
      if (!action || typeof action.name !== "string" || typeof action.from !== "string" || typeof action.to !== "string") throw new Error("プロセス管理のアクション情報が不正です。再取得してください。");
      const assignee = response.states?.[action.to]?.assignee;
      return {
        name: action.name,
        from: action.from,
        to: action.to,
        filterCond: String(action.filterCond || ""),
        type: String(action.type || "PRIMARY"),
        assigneeType: String(assignee?.type || ""),
        assigneeCandidates: describeEntities(assignee?.entities),
        executableUsers: describeEntities(action.executableUser?.entities),
        ambiguous: counts.get(JSON.stringify([action.from, action.name])) > 1
      };
    });
  }
  function describeProcessAction(action) {
    const assignees = { ONE: "候補から1人を選択", ALL: "候補全員", ANY: "候補のうち1人" };
    return [
      `${action.from} → ${action.to}`,
      `実行条件: ${action.filterCond || "条件なし"}`,
      `実行者: ${action.type === "SECONDARY" ? action.executableUsers.join(" / ") || "レコード閲覧可能なユーザー全員" : "現在の作業者（未指定時はレコード閲覧可能なユーザー）"}`,
      `次の作業者: ${assignees[action.assigneeType] || "設定なし"}${action.assigneeCandidates.length ? ` / ${action.assigneeCandidates.join(" / ")}` : " / 候補設定なし"}`,
      action.assigneeType === "ONE" && action.assigneeCandidates.length ? "作業者ログイン名の指定が必要になる場合があります。フィールド・組織等の候補はレコードごとに異なります。" : "",
      action.ambiguous ? "同じ遷移元に同名アクションが複数あります。この名前はREST APIで指定できません。kintone側のアクション名を見直してください。" : ""
    ].filter(Boolean).join("\n");
  }
  function processActionQuery(action, statusFieldCode) {
    if (action.ambiguous) throw new Error("同じ遷移元に同名アクションが複数あるため、REST APIで指定できません。");
    if (!statusFieldCode) throw new Error("ステータスのフィールドコードを取得できません。アクションを再取得してください。");
    return [`${statusFieldCode} in (${JSON.stringify(action.from)})`, action.filterCond ? `(${action.filterCond})` : ""].filter(Boolean).join(" and ");
  }

  // src/tabs/record-zip-split.ts
  var ZIP_PART_TARGET_BYTES = 2 * 1024 * 1024 * 1024;
  var ZIP_MAX_BYTES = LITE_ZIP_MAX_BYTES;
  var ZIP_MAX_ENTRIES = LITE_ZIP_MAX_ENTRIES;
  var RESERVED_ENTRIES = 32;
  var RESERVED_BYTES = 16 * 1024 * 1024;
  var PER_FILE_FIXED_BYTES = 76 + 64 + 1024;
  var PER_DIRECTORY_FIXED_BYTES = 76 + 64;
  var DEFAULT_ZIP_PLAN_LIMITS = Object.freeze({
    targetBytes: ZIP_PART_TARGET_BYTES,
    maxBytes: ZIP_MAX_BYTES,
    maxEntries: ZIP_MAX_ENTRIES,
    reservedEntries: RESERVED_ENTRIES,
    reservedBytes: RESERVED_BYTES
  });
  function utf8Length(text) {
    let bytes = 0;
    for (const char of text) {
      const code = char.codePointAt(0);
      bytes += code < 128 ? 1 : code < 2048 ? 2 : code < 65536 ? 3 : 4;
    }
    return bytes;
  }
  function zipDirectoryPrefixes(path) {
    const segments = String(path).split("/");
    const prefixes = [];
    for (let i = 1; i < segments.length; i++) prefixes.push(segments.slice(0, i).join("/"));
    return prefixes;
  }
  function emptyPart(index) {
    return { index, unitIds: [], files: [], entryCount: 0, estimatedBytes: 0, splitUnitIds: [], directories: /* @__PURE__ */ new Set() };
  }
  function fileCost(file, part) {
    const newDirectories = zipDirectoryPrefixes(file.path).filter((dir) => !part.directories.has(dir));
    const size = Number.isFinite(file.size) && file.size > 0 ? file.size : 0;
    const bytes = size + PER_FILE_FIXED_BYTES + 2 * utf8Length(file.path) + newDirectories.reduce((sum, dir) => sum + PER_DIRECTORY_FIXED_BYTES + 2 * utf8Length(dir), 0);
    return { entries: 1 + newDirectories.length, bytes, directories: newDirectories };
  }
  function formatBytes2(bytes) {
    if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)}GB`;
    if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)}MB`;
    return `${Math.round(bytes / 1024)}KB`;
  }
  function planZipParts(units, options = {}) {
    const limits = { ...DEFAULT_ZIP_PLAN_LIMITS, ...options.limits || {} };
    const entryBudget = Math.max(1, limits.maxEntries - limits.reservedEntries);
    const parts = [];
    const skipped = [];
    let current = emptyPart(1);
    parts.push(current);
    const fits = (part, entries, bytes) => {
      const byteBudget = (part.entryCount === 0 ? limits.maxBytes : limits.targetBytes) - limits.reservedBytes;
      return part.entryCount + entries <= entryBudget && part.estimatedBytes + bytes <= byteBudget;
    };
    const add = (part, unitId, file, cost) => {
      part.files.push(file);
      part.entryCount += cost.entries;
      part.estimatedBytes += cost.bytes;
      for (const dir of cost.directories) part.directories.add(dir);
      if (part.unitIds[part.unitIds.length - 1] !== unitId) part.unitIds.push(unitId);
    };
    const next = () => {
      current = emptyPart(parts.length + 1);
      parts.push(current);
    };
    const placeable = (unit) => {
      const empty = emptyPart(0);
      return unit.files.filter((file) => {
        const cost = fileCost(file, empty);
        if (cost.entries <= entryBudget && cost.bytes <= limits.maxBytes - limits.reservedBytes) return true;
        skipped.push({
          unitId: unit.id,
          file,
          part: current.index,
          reason: cost.entries > entryBudget ? "ZIP に入れられるファイル数の上限を超えるため保存できません" : `1 ファイルが ZIP の上限（約 ${formatBytes2(limits.maxBytes)}）を超えるため保存できません（サイズ ${formatBytes2(Number(file.size) || 0)}）`
        });
        return false;
      });
    };
    for (const unit of units) {
      const files = placeable(unit);
      if (!files.length) continue;
      const trial = (part) => {
        let entries = 0, bytes = 0;
        const scratch = emptyPart(0);
        scratch.directories = new Set(part.directories);
        for (const file of files) {
          const cost = fileCost(file, scratch);
          cost.directories.forEach((dir) => scratch.directories.add(dir));
          entries += cost.entries;
          bytes += cost.bytes;
        }
        return { entries, bytes };
      };
      let whole = trial(current);
      if (!fits(current, whole.entries, whole.bytes) && current.entryCount > 0) {
        next();
        whole = trial(current);
      }
      if (fits(current, whole.entries, whole.bytes)) {
        for (const file of files) add(current, unit.id, file, fileCost(file, current));
        continue;
      }
      for (const file of files) {
        let cost = fileCost(file, current);
        if (!fits(current, cost.entries, cost.bytes) && current.entryCount > 0) {
          next();
          cost = fileCost(file, current);
        }
        add(current, unit.id, file, cost);
        if (!current.splitUnitIds.includes(unit.id)) current.splitUnitIds.push(unit.id);
      }
    }
    const base = options.base;
    if (base && (current.entryCount + base.entries > entryBudget || current.estimatedBytes + base.bytes > limits.maxBytes - limits.reservedBytes)) {
      next();
    }
    return {
      parts,
      skipped: skipped.map((item) => {
        const owner = parts.find((part) => part.unitIds.includes(item.unitId));
        return { ...item, part: owner ? owner.index : Math.min(item.part, parts.length) };
      })
    };
  }
  function zipPartFileName(fileName, part, total) {
    if (total <= 1) return fileName;
    const width = String(total).length;
    const label = `_part${String(part).padStart(width, "0")}`;
    const match = /^(.*?)(\.zip)$/i.exec(fileName);
    return match ? `${match[1]}${label}${match[2]}` : `${fileName}${label}.zip`;
  }
  function estimateZipEntryBytes(path, size) {
    return (Number.isFinite(size) && size > 0 ? size : 0) + PER_FILE_FIXED_BYTES + 2 * utf8Length(path);
  }
  function exceedsZipBudget(usedBytes, usedEntries, path, size, limits = {}) {
    const merged = { ...DEFAULT_ZIP_PLAN_LIMITS, ...limits };
    if (usedEntries + 1 > merged.maxEntries - merged.reservedEntries) return "ZIP に入れられるファイル数の上限を超えるため保存できません";
    if (usedBytes + estimateZipEntryBytes(path, size) > merged.maxBytes - merged.reservedBytes) {
      return `ZIP の上限（約 ${formatBytes2(merged.maxBytes)}）を超えるため保存できません（取得したサイズ ${formatBytes2(Number(size) || 0)}）`;
    }
    return "";
  }
  function buildZipSplitManifest(parts, current, info) {
    const done = parts.filter((part) => part.state !== "pending");
    return {
      partNumber: current,
      partCount: parts.length,
      note: `ZIP が大きいため ${parts.length} 個に分けて保存しました。1 レコードの添付は、上限を超える場合を除き同じ ZIP に入っています。` + (info.baseInLastPart ? "全体の manifest・レコードの CSV/JSON・コメント・設定は最後の ZIP にあります。" : ""),
      recordCount: info.recordCount,
      plannedFileCount: info.plannedFileCount,
      ...info.splitRecordIds.length ? { recordsSplitAcrossParts: info.splitRecordIds } : {},
      parts: parts.map((part) => ({
        part: part.part,
        fileName: part.fileName,
        state: part.state,
        firstRecordId: part.firstRecordId,
        lastRecordId: part.lastRecordId,
        recordCount: part.recordCount,
        plannedFileCount: part.plannedFileCount,
        ...part.state === "pending" ? {} : { savedCount: part.savedCount, failedCount: part.failedCount, unsavedCount: part.unsavedCount }
      })),
      overall: {
        savedCount: done.reduce((sum, part) => sum + part.savedCount, 0),
        failedCount: done.reduce((sum, part) => sum + part.failedCount, 0),
        unsavedCount: done.reduce((sum, part) => sum + part.unsavedCount, 0),
        finishedParts: done.length
      }
    };
  }

  // src/tabs/record-standalone.ts
  function parseRecordAppIds(value) {
    const tokens = normalizeIdInputText(value).split(/[\s,\u3001\uFF0C]+/).filter(Boolean);
    const invalid = tokens.filter((id) => !/^\d+$/.test(id) || Number(id) <= 0);
    if (invalid.length) throw new Error(`アプリIDは正の数値で入力してください: ${invalid.join(", ")}`);
    return [...new Set(tokens.map((id) => id.replace(/^0+/, "")))];
  }
  function validateRecordConnection(appId, guestId = "") {
    const ids = parseRecordAppIds(appId);
    if (ids.length !== 1) throw new Error("アプリIDは1件ずつ指定してください");
    const guest = String(guestId ?? "").trim();
    if (guest && !/^[1-9]\d*$/.test(guest)) throw new Error("ゲストIDは正の数値で入力してください");
    return { appId: ids[0], guestId: guest };
  }
  function toPanelTone(tone) {
    if (tone === true) return "err";
    if (!tone) return "busy";
    return tone;
  }
  function countedSummary(tail, opts = {}) {
    return (counts, appIds) => {
      const total = counts["件"] || 0;
      if (appIds.length === 1) return `${total}件${tail}${opts.withApp ? `（App ${appIds[0]}）` : ""}`;
      return `${appIds.length}アプリで計 ${total}件${tail}`;
    };
  }
  async function runRecordAppBatchStandalone(appIdsValue, operation, setStatus) {
    const appIds = parseRecordAppIds(appIdsValue);
    if (!appIds.length) throw new Error("対象アプリIDを1件以上入力してください");
    const failures = [];
    const errorDetails = [];
    const warnings = [];
    const cancelled = [];
    const completed = [];
    const downloads = [];
    let failedWritten = 0;
    let failedUnwritten = 0;
    let writeKnown = false;
    let unconfirmedApps = 0;
    for (let i = 0; i < appIds.length; i++) {
      const appId = appIds[i];
      setStatus(`App ${appId}: 実行中 (${i + 1}/${appIds.length})`);
      try {
        const result = await operation(appId, i, appIds.length);
        if (result && result.downloads) downloads.push(...result.downloads);
        if (result && result.warning) warnings.push(`App ${appId}: ${result.warning}`);
        if (result && result.cancelled) cancelled.push(`App ${appId}`);
        else completed.push({ appId, summary: result ? result.summary : void 0 });
      } catch (error) {
        if (isCancelStop(error)) {
          if (appIds.length === 1 && error?.cancelReport === true) throw error;
          throw createCancelReport(i, appIds.length, [
            ...describeInnerCancel(`App ${appId}`, error),
            ...failures.map((failure) => `失敗 ${failure}`),
            ...warnings.map((warning) => `警告 ${warning}`),
            ...cancelled.map((target) => `確認でキャンセルしたため実行していません: ${target}`),
            `未実行（中止）: ${appIds.slice(i).map((id) => `App ${id}`).join(", ")}`
          ]);
        }
        failures.push(`App ${appId}: ${error?.message || String(error)}`);
        const details = kintoneErrorDetailsOf(error);
        if (details.length) errorDetails.push({ appId, lines: details });
        const partial = error?.partial;
        if (partial && Number.isFinite(Number(partial.done)) && Number.isFinite(Number(partial.total))) {
          writeKnown = true;
          failedWritten += Number(partial.done);
          failedUnwritten += Math.max(0, Number(partial.total) - Number(partial.done));
          if (partial.unconfirmed) unconfirmedApps += 1;
        }
      }
    }
    const warningSummary = warnings.length ? `警告 ${warnings.length}アプリ:
${warnings.join("\n")}` : "";
    const cancelSummary = cancelled.length ? `確認でキャンセルしたため実行していません（${cancelled.length}アプリ）: ${cancelled.join(", ")}` : "";
    const summaries = completed.filter((item) => item.summary);
    const successWritten = summaries.reduce((sum, item) => sum + (item.summary.written ?? 0), 0);
    if (summaries.some((item) => item.summary.written !== void 0)) writeKnown = true;
    if (failures.length) {
      const known = [
        completed.length ? `成功 ${completed.length}アプリ` : "",
        writeKnown ? `書き込み済み ${successWritten + failedWritten}件` : "",
        writeKnown && failedUnwritten ? `未処理 ${failedUnwritten}件` : "",
        unconfirmedApps ? `${unconfirmedApps}アプリで失敗した塊が書き込まれたか未確認` : ""
      ].filter(Boolean);
      const error = new Error(`${appIds.length}アプリ中${failures.length}アプリで失敗しました${known.length ? `（${known.join("・")}）` : ""}
${failures.join("\n")}${warningSummary ? `
${warningSummary}` : ""}${cancelSummary ? `
${cancelSummary}` : ""}`);
      if (completed.length) Object.assign(error, { partialSuccess: true });
      if (errorDetails.length) Object.assign(error, { kintoneErrorDetails: errorDetails.flatMap(({ appId, lines }) => appIds.length > 1 ? lines.map((line) => `App ${appId}: ${line}`) : lines) });
      throw error;
    }
    if (cancelled.length === appIds.length) {
      const message2 = "確認でキャンセルしました（実行していません）";
      setStatus(message2, "info");
      return { message: message2, tone: "info" };
    }
    let headline;
    if (summaries.length && summaries.length === completed.length) {
      const counts = {};
      for (const { summary } of summaries) for (const [key, value] of Object.entries(summary.counts)) counts[key] = (counts[key] || 0) + value;
      headline = summaries[0].summary.describe(counts, completed.map((item) => item.appId));
    } else {
      headline = `${completed.length}アプリの操作が完了しました`;
    }
    const tone = warningSummary || cancelSummary ? "warn" : "ok";
    const message = `${headline}${cancelSummary ? `
${cancelSummary}` : ""}${warningSummary ? `
${warningSummary}` : ""}${describeMultipleDownloads(downloads)}`;
    setStatus(message, tone);
    return { message, tone };
  }
  function describeMultipleDownloads(downloads) {
    if (downloads.length < 2) return "";
    const names = downloads.length > 20 ? `${downloads.slice(0, 20).join(", ")} …ほか ${downloads.length - 20}個` : downloads.join(", ");
    return `
ZIP ${downloads.length}個のダウンロードを依頼しました。ブラウザの許可確認が出たら許可し、ダウンロード一覧に ${downloads.length} 個そろっているか確認してください: ${names}`;
  }
  var CANCEL_WRITE_WAIT_MESSAGE = "書き込み中のリクエストの応答を待っています。応答が返ると次のリクエストの前で止めます。応答がない場合は kintone 画面で結果を確認してください。";
  function watchCancelledWriteWait(notify, opts = {}) {
    const token = activeRun();
    if (!token) return () => {
    };
    const afterMs = opts.afterMs ?? 1e4;
    const timer = setInterval(() => {
      if (!token.cancelled || token.writes < 1 || Date.now() - token.cancelledAt < afterMs) return;
      clearInterval(timer);
      notify(CANCEL_WRITE_WAIT_MESSAGE);
    }, opts.intervalMs ?? 1e3);
    return () => clearInterval(timer);
  }
  async function downloadFileBlob(prefix, fileKey) {
    if (!fileKey) return { ok: false, reason: "fileKey がありません" };
    const url = prefix + "/file.json?fileKey=" + encodeURIComponent(fileKey);
    const headers = { "X-Requested-With": "XMLHttpRequest" };
    let lastReason = "";
    let request = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      throwIfCancelled();
      try {
        request = createRequestSignal(FILE_DOWNLOAD_TIMEOUT_MS);
        const resp = await fetch(url, { method: "GET", headers, signal: request.signal });
        if (resp.status === 403) return { ok: false, reason: "閲覧権限なし (HTTP 403)" };
        if (!resp.ok) {
          lastReason = `HTTP ${resp.status}`;
          if (!isRetriableApiError({ status: resp.status })) return { ok: false, reason: lastReason };
        } else {
          return { ok: true, blob: await resp.blob() };
        }
      } catch (e) {
        if (isRunCancelledError(e) || isRunCancelledError(request?.signal?.reason)) throw e instanceof RunCancelledError ? e : new RunCancelledError();
        lastReason = request?.timedOut() ? `応答待ちが ${Math.round(FILE_DOWNLOAD_TIMEOUT_MS / 1e3)} 秒を超えました（timeout）` : e?.message || String(e);
      } finally {
        request?.release();
      }
      if (attempt === 0) await sleepUnlessCancelled(500);
    }
    return { ok: false, reason: lastReason || "取得失敗" };
  }
  function formatFileFailures(failures) {
    return failures.map((f) => `record ${f.recordId}	${f.fileName || "(名称不明)"}	${f.reason}`).join("\n");
  }
  function describeFetchMode(mode) {
    return mode === "cursor" ? " / cursor API" : "";
  }
  async function fetchAllRecords(prefix, app, query, setStatus) {
    setStatus("レコード取得中...");
    const result = await fetchRecordsByQuery(prefix, app, query || "", {
      onProgress: (n, mode) => setStatus(`レコード取得中... (${n}件取得済${describeFetchMode(mode)})`)
    });
    return result.records;
  }
  async function fetchRecordStatusTargets(prefix, app, query, setStatus) {
    setStatus("対象レコード取得中...");
    const result = await fetchRecordsByQuery(prefix, app, query || "", {
      fields: ["$id", "$revision"],
      onProgress: (n, mode) => setStatus(`対象レコード取得中... (${n}件${describeFetchMode(mode)})`)
    });
    return result.records.map((record) => {
      const id = Number(record?.$id?.value);
      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new Error("対象レコードのIDを確認できないため、ステータス更新を中止しました。対象レコードを取得し直してください。");
      }
      const rawRevision = record?.$revision?.value;
      const revision = typeof rawRevision === "string" || typeof rawRevision === "number" ? String(rawRevision) : "";
      if (!/^\d+$/.test(revision)) {
        throw new Error(`レコード ${id} の revision を確認できないため、ステータス更新を中止しました。対象レコードを取得し直してください。`);
      }
      return { id, revision };
    });
  }
  function csvExportManifest(appId, guestId, recordCount, csv) {
    return {
      schemaVersion: 1,
      appId,
      guestId: guestId || "",
      recordCount,
      parentFile: "records.csv",
      recordIdColumn: csv.tables.length ? "$id" : null,
      tables: csv.tables.map((table) => ({
        fieldCode: table.fieldCode,
        fileName: table.fileName,
        rowCount: table.rowCount,
        parentIdColumn: "$id",
        rowIdColumn: "$rowId",
        rowIndexColumn: "$rowIndex"
      })),
      warnings: csv.warnings,
      notes: [
        "親の records.csv は1レコード1行です。テーブル列は行数を表示します。",
        "明細CSVの $id は親レコードID、$rowId はテーブル行ID、$rowIndex はテーブル内の行番号（1始まり）です。",
        "テーブルごとに独立したCSVです。別のテーブルとの行の組み合わせは作りません。",
        "CSVは閲覧・集計用です。このツールのCSV取込でテーブルを復元することはできません。",
        "添付フィールドはファイル名のみです。実体を保存する場合はバックアップで「添付ファイルも保存」を選択してください。",
        "= + - @（全角を含む）で始まる文字列セルは Excel の数式実行を防ぐため先頭に ' を付けています（数値は対象外）。"
      ]
    };
  }
  function addRecordCsvFiles(zip, csv, prefix = "") {
    zip.file(`${prefix}records.csv`, csv.parentCsv);
    for (const table of csv.tables) zip.file(`${prefix}${table.fileName}`, table.csvText);
  }
  function recordExportFilename(filename, extension, fallback) {
    const stem = String(filename || "").trim().replace(/\.(csv|zip)$/i, "").replace(UNSAFE_FILENAME_CHARS, "").trim();
    const safe = stem ? sanitizeFilenamePart(stem, "").replace(/^[. ]+|[. ]+$/g, "") : "";
    return safe ? `${safe}.${extension}` : fallback;
  }
  function zipNameForApp(zipName, appId, multiple) {
    const requested = String(zipName || "").trim();
    return requested && multiple ? `${requested.replace(/\.zip$/i, "")}_app${appId}.zip` : requested;
  }
  async function buildCsvExportForApp(appId, guestId, query, setStatus, exportOptions) {
    const target = validateRecordConnection(appId, guestId);
    appId = target.appId;
    guestId = target.guestId;
    const prefix = buildApiPrefix(guestId, false);
    setStatus(`App ${appId}: フィールド情報取得中...`);
    const fieldParams = exportOptions?.headerMode && exportOptions.headerMode !== "code" ? { app: appId, lang: "user" } : { app: appId };
    const fields = await apiGet(prefix, "/app/form/fields.json", fieldParams);
    const properties = fields.properties || {};
    if (!Object.keys(properties).length) throw new Error(`App ${appId}: 出力できるフィールドがありません`);
    const records = await fetchAllRecords(prefix, appId, query || "", (message) => setStatus(`App ${appId}: ${message}`));
    setStatus(`App ${appId}: CSV生成中... (${records.length}件)`);
    return {
      appId,
      guestId: guestId || "",
      recordCount: records.length,
      csv: buildRecordCsvExport(records, properties, exportOptions)
    };
  }
  async function runCsvExportStandalone(opts, setStatus) {
    const { appId, guestId, query, filename, headerMode, lineEnding, neutralizeFormula } = opts;
    const exportOptions = { headerMode, lineEnding, neutralizeFormula };
    const result = await buildCsvExportForApp(appId, guestId, query || "", setStatus, exportOptions);
    const appLabel = buildAppFilenameLabel(appId, "");
    if (!result.csv.tables.length) {
      const blob2 = new Blob([result.csv.parentCsv], { type: "text/csv;charset=utf-8;" });
      downloadBlob(recordExportFilename(filename, "csv", buildExportFilename("レコード", "csv", { appLabel })), blob2);
      setStatus(`CSV出力完了 (${result.recordCount}件)`, "ok");
      return { issues: [] };
    }
    const JSZipCtor = await loadJSZipLite();
    const zip = new JSZipCtor();
    addRecordCsvFiles(zip, result.csv);
    zip.file("manifest.json", JSON.stringify({
      generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      query: query || "",
      ...csvExportManifest(result.appId, result.guestId, result.recordCount, result.csv)
    }, null, 2));
    setStatus(`ZIP生成中... (${result.recordCount}件 / テーブル ${result.csv.tables.length}件)`);
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(recordExportFilename(filename, "zip", buildExportFilename("レコード", "zip", { appLabel })), blob);
    const warningNote = result.csv.warnings.length ? `（未取得のテーブル ${result.csv.warnings.length}件、詳細は manifest.json）` : "";
    setStatus(`CSV出力完了: ${result.recordCount}件 / テーブル明細 ${result.csv.tables.length}ファイルをZIPに保存${warningNote}`, result.csv.warnings.length > 0 ? "warn" : "ok");
    return { issues: result.csv.warnings };
  }
  async function runCsvExportBatchStandalone(opts, setStatus) {
    const rawApps = Array.isArray(opts?.apps) ? opts.apps : [];
    const apps = rawApps.filter((a) => a?.appId != null && String(a.appId).trim()).map((app) => {
      const target = validateRecordConnection(app.appId, app.guestId || "");
      return { ...app, appId: target.appId, guestId: target.guestId };
    });
    const query = opts?.query || "";
    const filename = String(opts?.filename || "").trim();
    const exportOptions = {
      headerMode: opts?.headerMode,
      lineEnding: opts?.lineEnding,
      neutralizeFormula: opts?.neutralizeFormula
    };
    if (!apps.length) throw new Error("対象アプリを1件以上入力してください");
    if (apps.length === 1) {
      const app = apps[0];
      return await runCsvExportStandalone({ appId: app.appId, guestId: app.guestId || "", query, filename, ...exportOptions }, setStatus);
    }
    const JSZip = await loadJSZipLite();
    const zip = new JSZip();
    const used = /* @__PURE__ */ new Set();
    let totalRecords = 0;
    let warningCount = 0;
    const successes = [];
    const failures = [];
    const tableWarnings = [];
    const failureManifestLines = [];
    const batchManifestApps = [];
    let stoppedAt = -1;
    for (let i = 0; i < apps.length; i++) {
      const app = apps[i];
      let folder = "";
      setStatus(`CSV出力中... (${i + 1}/${apps.length})`);
      try {
        const appQuery = String(app.query ?? query ?? "");
        const appName = String(app.appName ?? app.name ?? "");
        const result = await buildCsvExportForApp(app.appId, app.guestId || "", appQuery, setStatus, exportOptions);
        const guestSuffix = result.guestId ? `_guest${sanitizeZipSegment(result.guestId)}` : "";
        folder = uniqueZipEntryName(used, `app_${sanitizeZipSegment(result.appId)}${guestSuffix}`);
        addRecordCsvFiles(zip, result.csv, `${folder}/`);
        zip.file(`${folder}/manifest.json`, JSON.stringify({
          generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
          appName,
          query: appQuery,
          ...csvExportManifest(result.appId, result.guestId, result.recordCount, result.csv)
        }, null, 2));
        totalRecords += result.recordCount;
        warningCount += result.csv.warnings.length;
        tableWarnings.push(...result.csv.warnings.map((warning) => `App ${result.appId}${result.guestId ? ` / Guest ${result.guestId}` : ""}: ${warning}`));
        const statusCode = result.csv.warnings.length ? "partial" : "ok";
        const appNameNote = appName ? ` (${appName})` : "";
        successes.push(`${folder}: ${result.recordCount}件 / status=${statusCode} / App ${result.appId}${appNameNote}${result.guestId ? ` / Guest ${result.guestId}` : ""} / query=${appQuery || "(なし)"} / テーブル ${result.csv.tables.length}件（サブテーブルCSV分割 ${result.csv.tables.length}件）${result.csv.warnings.length ? ` / 未取得 ${result.csv.warnings.length}件（フォルダ内manifest.json参照）` : ""}`);
        batchManifestApps.push({
          appId: String(result.appId),
          guestId: String(result.guestId || ""),
          appName,
          folder,
          status: statusCode,
          recordCount: result.recordCount,
          query: appQuery,
          tableCsvCount: result.csv.tables.length,
          tables: result.csv.tables.map((t) => ({ fieldCode: t.fieldCode, fileName: t.fileName, rowCount: t.rowCount })),
          warnings: result.csv.warnings
        });
      } catch (error) {
        if (folder) zip.remove(folder);
        if (isCancelStop(error)) {
          stoppedAt = i;
          break;
        }
        const reason = error?.message || String(error);
        const appQuery = String(app.query ?? query ?? "");
        const appName = String(app.appName ?? app.name ?? "");
        const failFolder = `app_${sanitizeZipSegment(app.appId)}${app.guestId ? `_guest${sanitizeZipSegment(app.guestId)}` : ""}`;
        failures.push(`App ${app.appId}${app.guestId ? ` / Guest ${app.guestId}` : ""}: ${reason}`);
        failureManifestLines.push(`${failFolder}: 0件 / status=failed / App ${app.appId}${appName ? ` (${appName})` : ""}${app.guestId ? ` / Guest ${app.guestId}` : ""}: ${reason} / query=${appQuery || "(なし)"} / テーブル 0件`);
        batchManifestApps.push({
          appId: String(app.appId),
          guestId: String(app.guestId || ""),
          appName,
          folder: failFolder,
          status: "failed",
          recordCount: 0,
          query: appQuery,
          tableCsvCount: 0,
          tables: [],
          warnings: [],
          error: reason
        });
      }
    }
    const notRun = stoppedAt >= 0 ? apps.slice(stoppedAt).map((app) => `App ${app.appId}${app.guestId ? ` / Guest ${app.guestId}` : ""}`) : [];
    if (stoppedAt >= 0 && !successes.length) {
      throw createCancelReport(stoppedAt, apps.length, [
        ...failures.map((failure) => `失敗 ${failure}`),
        `未実行（中止）: ${notRun.join(", ")}`,
        "ZIP は保存していません"
      ]);
    }
    if (failures.length === apps.length) {
      throw new Error(`すべてのアプリで CSV 出力に失敗しました
${failures.join("\n")}`);
    }
    const manifest = [
      "kintone CSV 一括出力マニフェスト",
      `出力日時: ${(/* @__PURE__ */ new Date()).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" })}`,
      `対象アプリ数: ${apps.length}（成功 ${successes.length} / 失敗 ${failures.length}${notRun.length ? ` / 未実行（中止） ${notRun.length}` : ""}）`,
      ...notRun.length ? ["", "利用者の操作で中止したため、一部のアプリは出力していません。"] : [],
      `総レコード数: ${totalRecords}`,
      `未取得のテーブル: ${warningCount}件`,
      `共通クエリ: ${query || "(なし)"}`,
      "",
      "アプリごとのフォルダに親 records.csv、tables/ 配下の明細CSV、対応関係を記載した manifest.json を格納しています。",
      "明細CSVの $id を同じフォルダの親 records.csv の $id に紐付けてください。",
      "",
      ...successes,
      ...failures.length ? ["", "失敗:", ...failureManifestLines] : [],
      ...notRun.length ? ["", "未実行（中止）:", ...notRun.map((target) => `${target}: 未実行（中止）`)] : []
    ].join("\n");
    zip.file("manifest.txt", manifest);
    if (stoppedAt >= 0) {
      for (const app of apps.slice(stoppedAt)) {
        const appQuery = String(app.query ?? query ?? "");
        const appName = String(app.appName ?? app.name ?? "");
        const notRunFolder = `app_${sanitizeZipSegment(app.appId)}${app.guestId ? `_guest${sanitizeZipSegment(app.guestId)}` : ""}`;
        batchManifestApps.push({
          appId: String(app.appId),
          guestId: String(app.guestId || ""),
          appName,
          folder: notRunFolder,
          status: "not_executed",
          recordCount: 0,
          query: appQuery,
          tableCsvCount: 0,
          tables: [],
          warnings: []
        });
      }
    }
    zip.file("manifest.json", JSON.stringify({
      schemaVersion: 1,
      generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      query,
      appCount: apps.length,
      succeededCount: successes.length,
      failedCount: failures.length,
      notExecutedCount: notRun.length,
      totalRecords,
      tableWarningCount: warningCount,
      apps: batchManifestApps
    }, null, 2));
    setStatus(`ZIP生成中... (${successes.length}アプリ / ${totalRecords}件)`);
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(recordExportFilename(filename, "zip", buildExportFilename("CSV出力", "zip")), blob);
    const issues = [
      notRun.length ? `未実行（中止） ${notRun.length}アプリ` : "",
      failures.length ? `失敗 ${failures.length}アプリ` : "",
      warningCount ? `未取得のテーブル ${warningCount}件` : ""
    ].filter(Boolean);
    const issueNote = issues.length ? `（${issues.join(" / ")}、詳細は manifest.txt）` : "";
    const cancelNote = notRun.length ? `${formatCancelledHeadline(stoppedAt, apps.length)}。処理済みの分だけを保存しました。` : "";
    setStatus(`${cancelNote}CSV一括出力${notRun.length ? "（一部）" : "完了"}${issueNote}: ${successes.length}アプリ / ${totalRecords}件`, issues.length > 0 ? "warn" : "ok");
    return { issues: [...notRun.map((target) => `未実行（中止） ${target}`), ...failures.map((failure) => `失敗 ${failure}`), ...tableWarnings] };
  }
  async function readImportFile(file) {
    if (!file) throw new Error("CSVファイルを選択してください");
    if (typeof file.text === "function") return file.text();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(String(e.target.result || ""));
      reader.onerror = () => reject(new Error("ファイルの読み取りに失敗"));
      reader.readAsText(file);
    });
  }
  async function inspectCsvImportBatch(opts, setStatus) {
    const appIds = parseRecordAppIds(opts.appIdsText || opts.appId);
    if (!appIds.length) throw new Error("対象アプリIDを入力してください");
    setStatus("CSVファイルを読み込み中...");
    const text = await readImportFile(opts.file);
    if (text.includes("�")) throw new Error("CSVをUTF-8として読み取れず、文字化け（�）を検出しました。Excelでは「CSV UTF-8（コンマ区切り）」で保存し直してください。");
    const rows = parseCsvText(text.replace(/^\uFEFF/, ""));
    const prefix = buildApiPrefix(opts.guestId || "", false);
    const plans = [];
    for (const appId of appIds) {
      setStatus(`App ${appId}: CSVを事前検査中...`);
      try {
        const response = await apiGet(prefix, "/app/form/fields.json", { app: appId });
        const { records: _records, recordRows: _recordRows, ...report } = planCsvImport(rows, response?.properties);
        plans.push({ appId, properties: response.properties, report });
      } catch (error) {
        if (isCancelStop(error)) {
          throw createCancelReport(plans.length, appIds.length, [
            ...plans.filter((plan) => plan.error).map((plan) => `事前検査に失敗 App ${plan.appId}: ${plan.error}`),
            `未実行（中止）: ${appIds.slice(plans.length).map((id) => `App ${id}`).join(", ")}`,
            "レコードはまだ書き込んでいません"
          ]);
        }
        plans.push({ appId, properties: {}, error: error?.message || String(error) || "事前検査に失敗しました" });
      }
    }
    return { prefix, rows, plans };
  }
  async function runPreviewCsvImportStandalone(opts, setStatus) {
    const { plans } = await inspectCsvImportBatch(opts, setStatus);
    const result = plans.map(({ appId, report, error }) => ({ appId, report, error }));
    const problems = plans.filter((plan) => plan.error || plan.report.issueCount).length;
    setStatus(problems ? `事前検査: ${problems}アプリに問題があります。まだ書き込んでいません。` : `事前検査完了: ${plans.length}アプリ。まだ書き込んでいません。`, problems > 0 ? "warn" : "ok");
    return result;
  }
  async function writeChunksUnlessCancelled(items, label, writeChunk, onProgress, describeItem, describeField, checkBeforeRetry, options = {}) {
    try {
      return await writeInChunks(items, label, writeChunk, onProgress, void 0, describeItem, describeField, checkBeforeRetry, options);
    } catch (error) {
      if (!isRunCancelledError(error)) throw error;
      const done = Math.max(0, Number(error?.partial?.done) || 0);
      const appended = options.appends ? describeAppendedBeforeStop(done, done > 0 && describeItem ? { first: describeItem(0), last: describeItem(done - 1) } : void 0) : "";
      throw createCancelReport(done, items.length, [
        `${label}: ${done}件を書き込み済み、残り ${items.length - done}件は書き込んでいません`,
        "書き込み済みのレコードは取り消していません",
        ...appended ? [appended] : []
      ]);
    }
  }
  function fieldLabelFor(properties, code, tableCode) {
    const def = tableCode ? properties?.[tableCode]?.fields?.[code] : properties?.[code];
    const label = def && typeof def === "object" ? def.label : void 0;
    return label && label !== code ? `${label}［${code}］` : code;
  }
  async function runCsvImportBatchStandalone(opts, setStatus) {
    const { prefix, rows, plans } = await inspectCsvImportBatch(opts, setStatus);
    const problems = plans.filter((plan) => plan.error || plan.report.issueCount);
    const LISTED_APP_LIMIT = 20;
    const omitted = (total) => total > LISTED_APP_LIMIT ? [`…ほか ${total - LISTED_APP_LIMIT} アプリ（合計 ${total} アプリ）`] : [];
    if (problems.length) {
      const problemBlocks = problems.slice(0, LISTED_APP_LIMIT).map((plan) => `App ${plan.appId}: ${plan.error || formatCsvImportReport(plan.report)}`);
      throw new Error(`CSVの事前検査で問題を検出しました。全対象アプリへの書き込みを中止しました。
${[...problemBlocks, ...omitted(problems.length).map((line) => `${line}の詳細は「CSVを事前検査」で確認できます`)].join("\n\n")}`);
    }
    const confirmText = [
      `CSVから ${plans.length}アプリの本番レコードへ追加します${opts.guestId ? `（ゲスト ${opts.guestId}）` : ""}。`,
      ...plans.slice(0, LISTED_APP_LIMIT).map((plan) => `App ${plan.appId}: ${plan.report.count}件 / ${plan.report.columns.length}フィールド`),
      ...omitted(plans.length),
      "追加したレコードは自動では取り消せません。実行しますか？"
    ].join("\n");
    if (!kusConfirm(confirmText)) {
      const warning = "CSV取込をキャンセルしました";
      setStatus(warning, "info");
      return { warning };
    }
    await runRecordAppBatchStandalone(plans.map((plan) => plan.appId).join(","), async (appId) => {
      const plan = plans.find((item) => item.appId === appId);
      const { records, recordRows } = planCsvImport(rows, plan.properties);
      const ok = await writeChunksUnlessCancelled(
        records,
        `App ${appId} の CSV取込`,
        // 追加は冪等ではない（応答だけ届かなかった塊を再送すると二重に登録される）ので、自動では再送しない
        (batch) => apiPost(prefix, "/records.json", { app: appId, records: batch }, 1),
        (done, total) => setStatus(`App ${appId}: インポート中... (${done} / ${total}件)`),
        (index) => `CSV ${recordRows[index]}行目`,
        (code, tableCode) => fieldLabelFor(plan.properties, code, tableCode),
        void 0,
        { appends: true }
      );
      setStatus(`App ${appId}: ${ok}件を取り込みました`);
      return { summary: { counts: { 件: ok }, written: ok, describe: countedSummary("を取り込みました", { withApp: true }) } };
    }, setStatus);
  }
  async function runBatchProcessStandalone(opts, setStatus) {
    const { appId: rawAppId, guestId: rawGuestId, query, action: rawAction, assignee: rawAssignee } = opts;
    const { appId, guestId } = validateRecordConnection(rawAppId, rawGuestId);
    const action = String(rawAction ?? "");
    const assignee = String(rawAssignee ?? "").trim();
    if (!action.trim()) throw new Error("アクション名を入力してください");
    const prefix = buildApiPrefix(guestId, false);
    const targets = await fetchRecordStatusTargets(prefix, appId, query || "", setStatus);
    if (!targets.length) throw new Error("処理対象のレコードが0件です");
    const confirmText = [
      `App ${appId}${guestId ? `（ゲスト ${guestId}）` : ""} の ${targets.length}件 にアクション「${action}」を実行します${assignee ? `（作業者: ${assignee}）` : ""}。`,
      `条件: ${query || "(全件)"}`,
      "本番レコードのステータスが変わり、自動では元に戻せません。実行しますか？"
    ].join("\n");
    if (!kusConfirm(confirmText)) {
      setStatus("ステータス一括更新をキャンセルしました", "info");
      return { cancelled: true };
    }
    const ok = await writeChunksUnlessCancelled(
      targets,
      `App ${appId} のステータス更新`,
      async (batch) => {
        try {
          await apiPut(prefix, "/records/status.json", {
            app: appId,
            records: batch.map(({ id, revision }) => ({ id, revision, action, ...assignee ? { assignee } : {} }))
          }, 1);
        } catch (error) {
          if (!isRevisionConflictError(error)) throw error;
          const reported = new Error(
            `App ${appId} の対象レコードは取得後に別の更新が入ったため中止しました（revision 競合）。対象レコードを取得し直し、条件と内容を確認してから再実行してください。
${error?.message || String(error)}`
          );
          Object.assign(reported, { revisionConflict: true, original: error, ...error?.code ? { code: error.code } : {} });
          throw reported;
        }
      },
      (done, total) => setStatus(`ステータス更新中... ${done}/${total}件`),
      (index) => `レコードID ${targets[index]?.id}`,
      void 0,
      "失敗チャンクのレコードのステータス"
    );
    const summary = { counts: { 件: ok }, written: ok, describe: countedSummary("のステータスを更新しました", { withApp: true }) };
    setStatus(summary.describe(summary.counts, [appId]), "ok");
    return { summary };
  }
  var COPY_SYSTEM_TYPES = /* @__PURE__ */ new Set([
    "RECORD_NUMBER",
    "CREATOR",
    "CREATED_TIME",
    "MODIFIER",
    "UPDATED_TIME",
    "STATUS",
    "STATUS_ASSIGNEE",
    "CALC",
    "CATEGORY",
    "__ID__",
    "__REVISION__",
    "REFERENCE_TABLE",
    "LABEL",
    "HR",
    "SPACER",
    "GROUP"
  ]);
  var COPY_SYSTEM_CODES = /* @__PURE__ */ new Set(["$id", "$revision", "作成者", "作成日時", "更新者", "更新日時", "レコード番号", "ステータス", "作業者"]);
  function buildCopyRecordPayloads(records, targetProps) {
    const dropped = /* @__PURE__ */ new Set();
    const fileFields = /* @__PURE__ */ new Set();
    let recordsWithFiles = 0;
    const targetKnown = targetProps && typeof targetProps === "object" ? targetProps : null;
    const canWriteTop = (code, field) => {
      if (COPY_SYSTEM_CODES.has(code) || COPY_SYSTEM_TYPES.has(field?.type)) return false;
      if (field?.type === "FILE") {
        fileFields.add(code);
        return false;
      }
      if (targetKnown && !targetKnown[code]) {
        dropped.add(code);
        return false;
      }
      if (targetKnown && targetKnown[code]?.type !== field?.type) {
        dropped.add(`${code}(型不一致)`);
        return false;
      }
      return true;
    };
    const out = records.map((rec) => {
      const payload = {};
      let recHasFile = false;
      for (const [code, field] of Object.entries(rec || {})) {
        if (!field || typeof field !== "object") continue;
        if (!canWriteTop(code, field)) {
          if (field?.type === "FILE" && Array.isArray(field.value) && field.value.length > 0) recHasFile = true;
          continue;
        }
        if (field.type === "SUBTABLE") {
          const childDefs = targetKnown ? targetKnown[code]?.fields || {} : null;
          const rows = Array.isArray(field.value) ? field.value : [];
          payload[code] = {
            value: rows.map((row) => {
              const inner = row && typeof row === "object" && row.value && typeof row.value === "object" ? row.value : {};
              const cells = {};
              for (const [childCode, childField] of Object.entries(inner)) {
                if (!childField || typeof childField !== "object") continue;
                if (COPY_SYSTEM_CODES.has(childCode) || COPY_SYSTEM_TYPES.has(childField.type)) continue;
                if (childField.type === "FILE") {
                  fileFields.add(`${code}.${childCode}`);
                  if (Array.isArray(childField.value) && childField.value.length > 0) recHasFile = true;
                  continue;
                }
                if (childDefs && !childDefs[childCode]) {
                  dropped.add(`${code}.${childCode}`);
                  continue;
                }
                if (childDefs && childDefs[childCode]?.type !== childField.type) {
                  dropped.add(`${code}.${childCode}(型不一致)`);
                  continue;
                }
                cells[childCode] = { value: childField.value };
              }
              return { value: cells };
            })
          };
        } else {
          payload[code] = { value: field.value };
        }
      }
      if (recHasFile) recordsWithFiles++;
      return payload;
    });
    return { records: out, droppedFields: [...dropped].sort(), droppedFileFields: [...fileFields].sort(), recordsWithFiles };
  }
  var enabledFlag = (value) => value === true || value === "true";
  function hasDefaultValue(field) {
    const value = field?.defaultValue;
    if (enabledFlag(field?.defaultNowValue)) return true;
    return Array.isArray(value) ? value.length > 0 : value !== void 0 && value !== null && String(value) !== "";
  }
  function findRequiredFieldsWithoutValue(targetProps, providedCodes) {
    const out = [];
    for (const [code, field] of Object.entries(targetProps && typeof targetProps === "object" ? targetProps : {})) {
      if (!field || typeof field !== "object" || !enabledFlag(field.required)) continue;
      if (COPY_SYSTEM_CODES.has(code) || COPY_SYSTEM_TYPES.has(field.type) && field.type !== "FILE" || field.expression) continue;
      if (providedCodes.has(code) || hasDefaultValue(field)) continue;
      out.push(`${String(field.label || code)}［${code}］${field.type === "FILE" ? "（添付はコピーできません）" : ""}`);
    }
    return out;
  }
  function inspectRecordCopyCompatibility(sourceProps, targetProps) {
    const src = sourceProps && typeof sourceProps === "object" ? sourceProps : {};
    const tgt = targetProps && typeof targetProps === "object" ? targetProps : {};
    const compatibleFields = [];
    const droppedMissing = [];
    const droppedMismatch = [];
    const excludedSystemOrFile = [];
    const provided = /* @__PURE__ */ new Set();
    for (const [code, field] of Object.entries(src)) {
      if (!field || typeof field !== "object") continue;
      const type = String(field.type || "");
      const label = String(field.label || code);
      const display = `${label}［${code}］`;
      if (COPY_SYSTEM_CODES.has(code) || COPY_SYSTEM_TYPES.has(type) || type === "FILE" || field.expression) {
        excludedSystemOrFile.push(`${display}(${type === "FILE" ? "FILE" : field.expression ? "自動計算" : type})`);
        continue;
      }
      const targetField = tgt[code];
      if (!targetField) {
        droppedMissing.push(display);
        continue;
      }
      const targetType = String(targetField.type || "");
      if (targetType !== type) {
        droppedMismatch.push(`${display}(${type} → ${targetType})`);
        continue;
      }
      provided.add(code);
      if (type === "SUBTABLE") {
        const srcChildren = field.fields && typeof field.fields === "object" ? field.fields : {};
        const tgtChildren = targetField.fields && typeof targetField.fields === "object" ? targetField.fields : {};
        let compatibleSubCount = 0;
        for (const [childCode, childField] of Object.entries(srcChildren)) {
          if (!childField || typeof childField !== "object") continue;
          const cType = String(childField.type || "");
          const cDisplay = `${code}.${childCode}`;
          if (COPY_SYSTEM_CODES.has(childCode) || COPY_SYSTEM_TYPES.has(cType) || cType === "FILE" || childField.expression) {
            excludedSystemOrFile.push(`${cDisplay}(${cType === "FILE" ? "FILE" : childField.expression ? "自動計算" : cType})`);
            continue;
          }
          const tChild = tgtChildren[childCode];
          if (!tChild) {
            droppedMissing.push(cDisplay);
          } else if (String(tChild.type || "") !== cType) {
            droppedMismatch.push(`${cDisplay}(${cType} → ${String(tChild.type || "")})`);
          } else {
            compatibleSubCount++;
          }
        }
        compatibleFields.push(`${display}(サブテーブル: 一致 ${compatibleSubCount}列)`);
      } else {
        compatibleFields.push(display);
      }
    }
    return {
      compatibleFields,
      droppedMissing,
      droppedMismatch,
      excludedSystemOrFile,
      requiredWithoutValue: findRequiredFieldsWithoutValue(tgt, provided)
    };
  }
  function copyReportNeedsAttention(report) {
    return !report.compatibleFields.length || report.droppedMissing.length > 0 || report.droppedMismatch.length > 0 || report.requiredWithoutValue.length > 0;
  }
  function formatRecordCopyPreview(report) {
    return [
      `コピー対象フィールド (${report.compatibleFields.length}件): ${report.compatibleFields.join(", ") || "なし"}`,
      `コピー先に無いため除外 (${report.droppedMissing.length}件): ${report.droppedMissing.join(", ") || "なし"}`,
      `型不一致のため除外 (${report.droppedMismatch.length}件): ${report.droppedMismatch.join(", ") || "なし"}`,
      `システム・添付・自動計算のため除外 (${report.excludedSystemOrFile.length}件): ${report.excludedSystemOrFile.join(", ") || "なし"}`,
      ...report.requiredWithoutValue.length ? [`コピー先の必須フィールドに値が入らない (${report.requiredWithoutValue.length}件・すべてのレコードが登録できません): ${report.requiredWithoutValue.join(", ")}`] : []
    ].join("\n");
  }
  async function runPreviewRecordCopyStandalone(opts, setStatus) {
    const srcConn = validateRecordConnection(opts.sourceAppId, opts.sourceGuestId || "");
    const targetAppIds = parseRecordAppIds(opts.targetAppsText);
    if (!targetAppIds.length) throw new Error("コピー先の対象アプリIDを1件以上入力してください");
    const srcPrefix = buildApiPrefix(srcConn.guestId, false);
    const tgtPrefix = buildApiPrefix(opts.targetGuestId || "", false);
    setStatus(`コピー元 App ${srcConn.appId} のフィールド定義を取得中...`);
    const srcFields = await apiGet(srcPrefix, "/app/form/fields.json", { app: srcConn.appId, lang: "user" });
    const srcProps = srcFields?.properties || {};
    const results = [];
    for (const targetAppId of targetAppIds) {
      setStatus(`コピー先 App ${targetAppId} のフィールド互換性を確認中...`);
      try {
        const tgtFields = await apiGet(tgtPrefix, "/app/form/fields.json", { app: targetAppId, lang: "user" });
        const report = inspectRecordCopyCompatibility(srcProps, tgtFields?.properties || {});
        results.push({ targetAppId, report });
      } catch (error) {
        if (isCancelStop(error)) {
          throw createCancelReport(results.length, targetAppIds.length, [
            ...results.filter((r) => r.error).map((r) => `確認に失敗 App ${r.targetAppId}: ${r.error}`),
            `未実行（中止）: ${targetAppIds.slice(results.length).map((id) => `App ${id}`).join(", ")}`,
            "まだコピーは実行していません"
          ]);
        }
        results.push({ targetAppId, error: error?.message || String(error) });
      }
    }
    const hasWarn = results.some((r) => r.error || r.report && copyReportNeedsAttention(r.report));
    setStatus(`フィールド互換性確認完了: ${results.length}アプリ。まだコピーは実行していません。`, hasWarn ? "warn" : "ok");
    return results;
  }
  async function runRecordCopyStandalone(opts, setStatus) {
    const { sourceAppId, sourceGuestId, targetAppId, targetGuestId, query } = opts;
    if (!sourceAppId || !targetAppId) throw new Error("コピー元とコピー先のアプリIDを指定してください");
    const srcPrefix = buildApiPrefix(sourceGuestId || "", false);
    const tgtPrefix = buildApiPrefix(targetGuestId || "", false);
    setStatus(`コピー先 App ${targetAppId} のフィールド定義を確認中...`);
    const targetFields = await apiGet(tgtPrefix, "/app/form/fields.json", { app: targetAppId });
    const targetProps = targetFields?.properties;
    if (!targetProps || typeof targetProps !== "object" || Array.isArray(targetProps)) throw new Error(`コピー先 App ${targetAppId} のフィールド設定の応答が不正です`);
    const records = await fetchAllRecords(srcPrefix, sourceAppId, query || "", setStatus);
    if (!records.length) {
      const warning = "コピー対象のレコードがありません";
      setStatus(warning, "warn");
      return { warning };
    }
    const plan = buildCopyRecordPayloads(records, targetProps);
    const droppedNote = plan.droppedFields.length ? `コピー先に無い/型が違うため除外: ${plan.droppedFields.slice(0, 10).join(", ")}${plan.droppedFields.length > 10 ? ` 他${plan.droppedFields.length - 10}件` : ""}` : "";
    if (!plan.records.some((record) => Object.keys(record).length)) {
      throw new Error(`コピーできるフィールドがありません（コピー先 App ${targetAppId} に一致するフィールドがありません）。コピー元とコピー先のアプリIDを確認してください。${droppedNote ? `
${droppedNote}` : ""}`);
    }
    const providedCodes = new Set(plan.records.flatMap((record) => Object.keys(record)));
    const unfillable = findRequiredFieldsWithoutValue(targetProps, providedCodes);
    if (unfillable.length) {
      throw new Error(`コピー先 App ${targetAppId} の必須フィールドに、コピー元から値が入らないため、すべてのレコードが登録できません。コピー先のフィールド設定（必須・初期値）またはコピー元のフィールドを確認してください。
対象: ${unfillable.join(", ")}${droppedNote ? `
${droppedNote}` : ""}`);
    }
    const fileNote = plan.droppedFileFields.length ? `添付ファイルはコピーされません: ${plan.droppedFileFields.slice(0, 10).join(", ")}${plan.droppedFileFields.length > 10 ? ` 他${plan.droppedFileFields.length - 10}件` : ""}（${plan.droppedFileFields.length}フィールド、添付ありレコード ${plan.recordsWithFiles}件）。必要な場合はコピー後に手動で再アップロードしてください。` : "";
    const confirmText = [
      `コピー元 App ${sourceAppId} → コピー先 App ${targetAppId}${targetGuestId ? `（ゲスト ${targetGuestId}）` : ""}`,
      `${plan.records.length}件を本番レコードとして新規追加します（既存レコードは変更しません）。`,
      "ファイル・システム項目・計算項目は除外されます。",
      fileNote,
      droppedNote,
      "実行しますか？"
    ].filter(Boolean).join("\n");
    if (!kusConfirm(confirmText)) {
      setStatus("レコードコピーをキャンセルしました", "info");
      return { cancelled: true };
    }
    const ok = await writeChunksUnlessCancelled(
      plan.records,
      `App ${sourceAppId} → ${targetAppId} のレコードコピー`,
      // 追加は冪等ではない（応答だけ届かなかった塊を再送すると二重に登録される）ので、自動では再送しない
      (batch) => apiPost(tgtPrefix, "/records.json", { app: targetAppId, records: batch }, 1),
      (done, total) => setStatus(`コピー中... ${done} / ${total}件`),
      (index) => `コピー元レコードID ${records[index]?.$id?.value ?? index + 1}`,
      (code, tableCode) => fieldLabelFor(targetProps, code, tableCode),
      void 0,
      { appends: true }
    );
    const fileDropNote = plan.droppedFileFields.length ? `添付除外 ${plan.droppedFileFields.length}フィールド` : "";
    const dropWarning = [fileDropNote, droppedNote].filter(Boolean).join(" / ");
    const summary = {
      counts: { 件: ok },
      written: ok,
      describe: (counts, appIds) => appIds.length === 1 ? `${counts["件"]}件をコピーしました（コピー先 App ${appIds[0]}）` : `${appIds.length}アプリへ計 ${counts["件"]}件をコピーしました`
    };
    const drops = plan.droppedFields.length > 0 || plan.droppedFileFields.length > 0;
    setStatus(`${summary.describe(summary.counts, [targetAppId])}${dropWarning ? `（${dropWarning}）` : ""}`, drops ? "warn" : "ok");
    return { summary, ...dropWarning ? { warning: dropWarning } : {} };
  }
  function folderLabelFromField(field) {
    const label = (item) => item && typeof item === "object" ? String(item.code || item.name || "") : String(item ?? "");
    const value = field?.value;
    return (Array.isArray(value) ? value.map(label).filter(Boolean).join(",") : label(value)).trim();
  }
  function formatUnsavedAttachments(items) {
    return items.map((item) => `record ${item.recordId}	${item.fileName || "(名称不明)"}	${item.reason}`).join("\n");
  }
  function buildDownloadErrorsText(failures, unsaved, split) {
    return [
      ...split && split.partCount > 1 ? [`この ZIP は ${split.partCount} 個に分けて保存した ZIP の part ${split.part} です。ほかの ZIP の取得失敗・保存できなかった添付は、それぞれの download_errors.txt と manifest.json に記録しています。`, ""] : [],
      ...failures.length ? [`取得できなかった添付ファイル ${failures.length}件`, formatFileFailures(failures), ""] : [],
      ...unsaved.length ? [`ZIP の上限のため保存できなかった添付ファイル ${unsaved.length}件（取得は試みていません）`, formatUnsavedAttachments(unsaved), ""] : []
    ].join("\n");
  }
  function zipBuildError(error, part, partCount, savedZips) {
    const reason = error instanceof Error ? error.message : String(error ?? "");
    const wrapped = new Error([
      `ZIP を作成できませんでした${partCount > 1 ? `（${partCount} 個中 part ${part}）` : ""}: ${reason}`,
      savedZips.length ? `保存済みの ZIP: ${savedZips.join(", ")}（作成できなかった ZIP と以降は保存していません）` : ""
    ].filter(Boolean).join("\n"));
    Object.assign(wrapped, { original: error });
    return wrapped;
  }
  function describeAttachmentSummary(counts, appIds) {
    const files = counts["ファイル"] || 0;
    const failed = counts["取得失敗"] || 0;
    const unsaved = counts["保存不可"] || 0;
    const zips = counts["ZIP"] || 0;
    const notes = [failed ? `取得失敗 ${failed}件` : "", unsaved ? `ZIPの上限で保存できなかった添付 ${unsaved}件` : ""].filter(Boolean);
    const failNote = notes.length ? `（${notes.join("・")}）` : "";
    const splitNote = zips > appIds.length ? `（${zips}個のZIPに分けて保存）` : "";
    if (!files) return `保存した添付ファイルはありません${failNote}`;
    return appIds.length === 1 ? `添付ファイル ${files}件を保存しました${splitNote}${failNote}` : `${appIds.length}アプリで計 ${files}件の添付ファイルを保存しました${splitNote}${failNote}`;
  }
  async function runAttachmentDownloadStandalone(opts, setStatus) {
    const { appId, guestId, query, fileFieldCode, folderFieldCode, zipName } = opts;
    const zipLimits = opts.zipLimits;
    const tableFieldCode = String(opts.tableFieldCode || "");
    if (!appId) throw new Error("アプリIDを入力してください");
    if (!fileFieldCode) throw new Error("ファイルフィールドコードを入力してください");
    const prefix = buildApiPrefix(guestId || "", false);
    const fields = await runLoadAttachmentFieldsStandalone({ appId, guestId }, setStatus);
    if (!fields.some((field) => field.fileFieldCode === fileFieldCode && field.tableFieldCode === tableFieldCode)) {
      throw new Error(`添付フィールド「${tableFieldCode ? `${tableFieldCode} / ` : ""}${fileFieldCode}」がありません。フィールド名ではなくコードと、テーブルの指定を確認してください`);
    }
    const records = await fetchAllRecords(prefix, appId, query || "", setStatus);
    if (!records.length) throw new Error("対象レコードが0件です");
    const groups = records.flatMap((rec, index) => {
      const recordId = String(rec.$id?.value || index + 1);
      const parent = rec?.[tableFieldCode || fileFieldCode];
      if (!parent || parent.type !== (tableFieldCode ? "SUBTABLE" : "FILE") || !Array.isArray(parent.value)) {
        throw new Error(`レコード ${recordId}: フィールド「${tableFieldCode || fileFieldCode}」を取得できません。閲覧権限を確認してください`);
      }
      const rows = tableFieldCode ? parent.value : [{ value: { [fileFieldCode]: parent } }];
      return rows.map((row, rowIndex) => {
        const field = row.value?.[fileFieldCode];
        if (field?.type !== "FILE" || !Array.isArray(field.value)) {
          throw new Error(`レコード ${recordId} / テーブル行 ${rowIndex + 1}: 添付フィールド「${fileFieldCode}」を取得できません。閲覧権限を確認してください`);
        }
        return { rec, recordId, rowId: tableFieldCode ? String(row.id || rowIndex + 1) : "", files: field.value };
      });
    });
    if (!groups.some((group) => group.files.length)) {
      const warning = "ダウンロード対象の添付がありませんでした";
      setStatus(warning, "warn");
      return { warning, summary: { counts: { ファイル: 0, 取得失敗: 0 }, describe: describeAttachmentSummary } };
    }
    const JSZipCtor = await loadJSZipLite();
    const units = [];
    groups.forEach((group, groupIndex) => {
      if (!group.files.length) return;
      const { rec, recordId, rowId, files } = group;
      let folderName = folderFieldCode ? folderLabelFromField(rec[folderFieldCode]) : "";
      if (!folderName) folderName = `Record_${recordId}`;
      const folderPath = [
        sanitizeZipSegment(folderName, `Record_${recordId}`),
        ...tableFieldCode ? [...folderName === `Record_${recordId}` ? [] : [`Record_${recordId}`], sanitizeZipSegment(tableFieldCode), `Row_${sanitizeZipSegment(rowId)}`] : []
      ].join("/");
      const planned = files.map((file) => ({
        path: `${folderPath}/${sanitizeZipSegment(String(file.fileKey || "").slice(0, 12) || "file", "file")}_${sanitizeZipSegment(file.name || "file.bin", "file.bin")}`,
        size: Number(file.size),
        groupIndex,
        recordId,
        rowId,
        folderPath,
        file
      }));
      const last = units[units.length - 1];
      if (last && last.id === recordId) last.files.push(...planned);
      else units.push({ id: recordId, files: planned });
    });
    const plan = planZipParts(units, { limits: zipLimits });
    const partCount = plan.parts.length;
    const baseName = recordExportFilename(zipName, "zip", buildExportFilename("添付ファイル", "zip", { appLabel: buildAppFilenameLabel(appId, "") }));
    const partStates = plan.parts.map((part) => ({
      part: part.index,
      fileName: zipPartFileName(baseName, part.index, partCount),
      state: "pending",
      firstRecordId: part.unitIds[0] ?? "",
      lastRecordId: part.unitIds[part.unitIds.length - 1] ?? "",
      recordCount: part.unitIds.length,
      plannedFileCount: part.files.length,
      savedCount: 0,
      failedCount: 0,
      unsavedCount: 0
    }));
    const splitInfo = {
      recordCount: records.length,
      plannedFileCount: units.reduce((sum, unit) => sum + unit.files.length, 0),
      splitRecordIds: [...new Set(plan.parts.flatMap((part) => part.splitUnitIds))]
    };
    let fileCount = 0;
    let failureCount = 0;
    let unsavedCount = 0;
    const downloads = [];
    const usedByFolder = /* @__PURE__ */ new Map();
    let carried = { manifest: [], failures: [], unsaved: [] };
    const saveOrder = (state3) => partCount > 1 ? ` / ZIP ${state3.part}/${partCount}` : "";
    for (let p = 0; p < plan.parts.length; p++) {
      const part = plan.parts[p];
      const state3 = partStates[p];
      const isLast = p === plan.parts.length - 1;
      const zip = new JSZipCtor();
      const manifest = [...carried.manifest];
      const failures = [...carried.failures];
      const unsaved = [...carried.unsaved];
      const carriedFailureCount = failures.length;
      const carriedUnsavedCount = unsaved.length;
      let savedHere = 0;
      let partBytes = 0;
      const partDirs = /* @__PURE__ */ new Set();
      let partEntries = 0;
      for (const skipped of plan.skipped.filter((item) => item.part === part.index)) {
        const f = skipped.file.file;
        unsaved.push({ recordId: skipped.file.recordId, fileName: String(f.name || ""), size: String(f.size ?? ""), reason: skipped.reason });
        manifest.push({
          recordId: skipped.file.recordId,
          tableFieldCode,
          rowId: skipped.file.rowId,
          fileFieldCode,
          name: String(f.name || ""),
          size: String(f.size ?? ""),
          contentType: String(f.contentType || ""),
          path: "",
          error: "",
          unsaved: skipped.reason
        });
      }
      for (const item of part.files) {
        const { file: f, recordId, rowId, folderPath } = item;
        setStatus(`添付DL中 (${item.groupIndex + 1}/${groups.length}${failureCount + failures.length ? ` / 失敗 ${failureCount + failures.length}` : ""}${saveOrder(state3)})`);
        const used = usedByFolder.get(folderPath) || /* @__PURE__ */ new Set();
        usedByFolder.set(folderPath, used);
        let result;
        try {
          result = await downloadFileBlob(prefix, f.fileKey);
        } catch (error) {
          if (!isCancelStop(error)) throw error;
          throw createCancelReport(item.groupIndex, groups.length, [
            `中断したレコード: ${recordId}${rowId ? ` / テーブル行 ${rowId}` : ""}`,
            `取得済み ${fileCount + savedHere}ファイル / 取得失敗 ${failureCount + failures.length}件`,
            downloads.length ? `保存済みの ZIP: ${downloads.join(", ")}（${downloads.length}個）。中断した ZIP（part ${state3.part}）と以降は保存していません` : "添付ファイルの ZIP は保存していません"
          ]);
        }
        const entry = {
          recordId,
          tableFieldCode,
          rowId,
          fileFieldCode,
          name: String(f.name || ""),
          size: String(f.size ?? ""),
          contentType: String(f.contentType || ""),
          path: "",
          error: ""
        };
        if (result.ok === true) {
          const name = uniqueZipName(used, f.name || "file.bin", f.fileKey, fileCount + savedHere);
          const path = `${folderPath}/${name}`;
          const overflow = exceedsZipBudget(partBytes, partEntries, path, Number(result.blob?.size || 0), zipLimits);
          if (overflow) {
            entry.unsaved = overflow;
            unsaved.push({ recordId, fileName: String(f.name || ""), size: String(f.size ?? ""), reason: overflow });
          } else {
            zip.file(path, result.blob);
            entry.path = path;
            savedHere++;
            partBytes += estimateZipEntryBytes(path, Number(result.blob?.size || 0));
            partEntries += 1;
            for (const dir of zipDirectoryPrefixes(path)) if (!partDirs.has(dir)) {
              partDirs.add(dir);
              partEntries += 1;
              partBytes += estimateZipEntryBytes(`${dir}/`, 0);
            }
          }
        } else {
          entry.error = result.reason;
          failures.push({ recordId, fileName: String(f.name || ""), fileKey: String(f.fileKey || ""), reason: `${rowId ? `テーブル ${tableFieldCode} / 行 ${rowId}: ` : ""}${result.reason}` });
        }
        manifest.push(entry);
      }
      state3.savedCount = savedHere;
      state3.failedCount = failures.length - carriedFailureCount;
      state3.unsavedCount = unsaved.length - carriedUnsavedCount;
      if (!savedHere && !fileCount) {
        state3.state = "empty";
        if (!isLast) {
          carried = { manifest, failures, unsaved };
          continue;
        }
        if (failures.length) {
          throw new Error(`添付ファイルを1件も取得できませんでした（失敗 ${failures.length}件${unsaved.length ? ` / ZIPの上限で保存できなかった添付 ${unsaved.length}件` : ""}）
${formatFileFailures(failures.slice(0, 5))}${failures.length > 5 ? "\n…" : ""}${unsaved.length ? `
${formatUnsavedAttachments(unsaved.slice(0, 5))}` : ""}`);
        }
        if (unsaved.length) throw new Error(`ZIP の上限のため、添付ファイルを1件も保存できませんでした（${unsaved.length}件）
${formatUnsavedAttachments(unsaved.slice(0, 5))}`);
        setStatus("ダウンロード対象の添付がありませんでした", "warn");
        return { warning: "ダウンロード対象の添付がありませんでした", summary: { counts: { ファイル: 0, 取得失敗: 0 }, describe: describeAttachmentSummary } };
      }
      carried = { manifest: [], failures: [], unsaved: [] };
      state3.state = "saved";
      failureCount += failures.length;
      unsavedCount += unsaved.length;
      fileCount += savedHere;
      if (failures.length || unsaved.length) {
        zip.file("download_errors.txt", buildDownloadErrorsText(failures, unsaved, { part: state3.part, partCount }));
      }
      zip.file("manifest.json", JSON.stringify({
        generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        appId: String(appId),
        guestId: String(guestId || ""),
        query: query || "",
        recordCount: records.length,
        savedCount: savedHere,
        failedCount: failures.length,
        failures,
        ...unsaved.length || partCount > 1 ? { unsavedCount: unsaved.length, unsaved } : {},
        files: manifest,
        ...partCount > 1 ? { split: buildZipSplitManifest(partStates, state3.part, splitInfo) } : {}
      }, null, 2));
      setStatus(`ZIP生成中 (${savedHere}ファイル${partCount > 1 ? ` / ZIP ${state3.part}/${partCount}` : ""})`);
      let zipBlob;
      try {
        zipBlob = await zip.generateAsync({ type: "blob" });
      } catch (error) {
        throw zipBuildError(error, state3.part, partCount, downloads);
      }
      downloadBlob(state3.fileName, zipBlob);
      downloads.push(state3.fileName);
    }
    const allFailures = failureCount;
    const summary = {
      counts: { ファイル: fileCount, 取得失敗: allFailures, ...unsavedCount ? { 保存不可: unsavedCount } : {}, ZIP: downloads.length },
      describe: describeAttachmentSummary
    };
    const headline = summary.describe(summary.counts, [String(appId)]);
    const problemParts = partStates.filter((state3) => state3.state === "saved" && (state3.failedCount || state3.unsavedCount)).map((state3) => state3.part);
    if (allFailures || unsavedCount) {
      const where = partCount > 1 ? `各 ZIP 内の download_errors.txt（part ${problemParts.join("・")}）` : "ZIP 内の download_errors.txt";
      const detail = `${[allFailures ? `取得失敗 ${allFailures}件` : "", unsavedCount ? `ZIPの上限で保存できなかった添付 ${unsavedCount}件` : ""].filter(Boolean).join("・")}の詳細は ${where}`;
      setStatus(`${headline}
${detail}`, "warn");
      return { warning: detail, summary, downloads };
    }
    setStatus(headline, "ok");
    return { summary, downloads };
  }
  function describeBackupSummary(counts, appIds) {
    const parts = [`レコード ${counts["レコード"] || 0}件`];
    if ("添付" in counts) parts.push(`添付 ${counts["添付"]}件`);
    if ("コメント" in counts) parts.push(`コメント ${counts["コメント"]}件`);
    const zips = counts["ZIP"] || 0;
    if (zips > appIds.length) parts.push(`${zips}個のZIPに分けて保存`);
    return `${appIds.length === 1 ? "" : `${appIds.length}アプリの`}バックアップを保存しました（${parts.join("・")}）`;
  }
  async function runRecordBackupStandalone(opts, setStatus) {
    const { appId, guestId, query, zipName, includeFiles, includeComments, includeAppSettings, appScopes } = opts;
    const zipLimits = opts.zipLimits;
    if (!appId) throw new Error("アプリIDを入力してください");
    const prefix = buildApiPrefix(guestId || "", false);
    setStatus("フィールド情報取得中...");
    const fields = await apiGet(prefix, "/app/form/fields.json", { app: appId });
    const propKeys = Object.keys(fields.properties || {});
    if (!propKeys.length) throw new Error("出力できるフィールドがありません");
    const records = await fetchAllRecords(prefix, appId, query || "", setStatus);
    if (!records.length) throw new Error("対象レコードが0件です");
    const JSZipCtor = await loadJSZipLite();
    const notes = [];
    const csvExport = buildRecordCsvExport(records, fields.properties);
    notes.push(...csvExport.warnings);
    const recordsJson = JSON.stringify({ generatedAt: (/* @__PURE__ */ new Date()).toISOString(), appId, recordCount: records.length, records }, null, 2);
    let fileCount = 0;
    let totalAttachmentBytes = 0;
    let resolvedAppName = String(opts.appName || "");
    const fileFailures = [];
    const unsavedAttachments = [];
    const downloads = [];
    const baseName = recordExportFilename(zipName, "zip", buildExportFilename("レコードバックアップ", "zip", { appLabel: buildAppFilenameLabel(appId, "") }));
    const collected = [];
    if (includeFiles) {
      for (const rec of records) {
        for (const [code, field] of Object.entries(rec)) {
          if (!field || typeof field !== "object") continue;
          if (field.type === "FILE") {
            (field.value || []).forEach((file, idx) => collected.push({ rec, fieldCode: code, fileIndex: idx, file }));
          } else if (field.type === "SUBTABLE") {
            (field.value || []).forEach((subRow, rowIdx) => {
              for (const [childCode, childField] of Object.entries(subRow.value || {})) {
                if (childField?.type !== "FILE") continue;
                (childField.value || []).forEach((file, idx) => collected.push({ rec, fieldCode: code, childCode, rowIndex: rowIdx, fileIndex: idx, file }));
              }
            });
          }
        }
      }
      if (!collected.length) notes.push("添付ファイルなし");
    } else {
      notes.push("添付ファイル未取得");
    }
    const units = [];
    collected.forEach((ent, index) => {
      const recordId = String(ent.rec?.$id?.value || "unknown");
      const parts = ["attachments", `record_${sanitizeZipSegment(recordId)}`];
      if (ent.childCode) {
        parts.push(sanitizeZipSegment(ent.fieldCode || "subtable"));
        parts.push(`row_${(ent.rowIndex || 0) + 1}`);
        parts.push(sanitizeZipSegment(ent.childCode));
      } else {
        parts.push(sanitizeZipSegment(ent.fieldCode || "files"));
      }
      const dir = parts.join("/");
      const planned = {
        path: `${dir}/${sanitizeZipSegment(String(ent.file.fileKey || "").slice(0, 12) || "file", "file")}_${sanitizeZipSegment(ent.file.name || "file.bin", "file.bin")}`,
        size: Number(ent.file?.size),
        index,
        recordId,
        dir,
        ent
      };
      const last = units[units.length - 1];
      if (last && last.id === recordId) last.files.push(planned);
      else units.push({ id: recordId, files: [planned] });
    });
    const baseBytes = new Blob([csvExport.parentCsv, ...csvExport.tables.map((table) => table.csvText), recordsJson]).size;
    const plan = planZipParts(units, { limits: zipLimits, base: { entries: 8 + csvExport.tables.length, bytes: baseBytes } });
    const partCount = plan.parts.length;
    const partStates = plan.parts.map((part) => ({
      part: part.index,
      fileName: zipPartFileName(baseName, part.index, partCount),
      state: "pending",
      firstRecordId: part.unitIds[0] ?? "",
      lastRecordId: part.unitIds[part.unitIds.length - 1] ?? "",
      recordCount: part.unitIds.length,
      plannedFileCount: part.files.length,
      savedCount: 0,
      failedCount: 0,
      unsavedCount: 0
    }));
    const splitInfo = {
      recordCount: records.length,
      plannedFileCount: collected.length,
      splitRecordIds: [...new Set(plan.parts.flatMap((part) => part.splitUnitIds))],
      baseInLastPart: true
    };
    const lastCancelNote = () => downloads.length ? `保存済みの ZIP（${downloads.join(", ")}）は添付ファイルの一部で、完全なバックアップではありません。中断した ZIP と以降は保存していません` : "バックアップの ZIP は保存していません（途中までのバックアップを完全なものと取り違えないため）";
    const usedByDir = /* @__PURE__ */ new Map();
    let carried = { failures: [], unsaved: [], files: [] };
    let zip = null;
    let finalCarried = carried;
    for (let p = 0; p < plan.parts.length; p++) {
      const part = plan.parts[p];
      const state3 = partStates[p];
      const isLast = p === plan.parts.length - 1;
      zip = new JSZipCtor();
      const blobCache = /* @__PURE__ */ new Map();
      const partFailures = [...carried.failures];
      const partUnsaved = [...carried.unsaved];
      const partFiles = [...carried.files];
      const carriedFailureCount = partFailures.length;
      const carriedUnsavedCount = partUnsaved.length;
      let savedHere = 0;
      let partBytes = 0;
      let partEntries = 0;
      const partDirs = /* @__PURE__ */ new Set();
      for (const skipped of plan.skipped.filter((item) => item.part === part.index)) {
        partUnsaved.push({ recordId: skipped.file.recordId, fileName: String(skipped.file.ent.file.name || ""), size: String(skipped.file.ent.file.size ?? ""), reason: skipped.reason });
      }
      for (const item of part.files) {
        const ent = item.ent;
        setStatus(`添付ファイル取得中 (${item.index + 1}/${collected.length}${fileFailures.length + partFailures.length - carriedFailureCount ? ` / 失敗 ${fileFailures.length + partFailures.length - carriedFailureCount}` : ""}${partCount > 1 ? ` / ZIP ${state3.part}/${partCount}` : ""})`);
        const recordId = item.recordId;
        let result = blobCache.get(ent.file.fileKey);
        if (!result) {
          try {
            result = await downloadFileBlob(prefix, ent.file.fileKey);
          } catch (error) {
            if (!isCancelStop(error)) throw error;
            throw createCancelReport(item.index, collected.length, [
              `添付ファイルの取得を中止しました（取得済み ${fileCount + savedHere}ファイル / 取得失敗 ${fileFailures.length + partFailures.length - carriedFailureCount}件）`,
              lastCancelNote()
            ]);
          }
          blobCache.set(ent.file.fileKey, result);
        }
        if (result.ok === false) {
          partFailures.push({ recordId, fileName: String(ent.file.name || ""), fileKey: String(ent.file.fileKey || ""), reason: result.reason });
          continue;
        }
        const used = usedByDir.get(item.dir) || /* @__PURE__ */ new Set();
        usedByDir.set(item.dir, used);
        const path = `${item.dir}/${uniqueZipName(used, ent.file.name || "file.bin", ent.file.fileKey, ent.fileIndex)}`;
        const actualBytes = Number(result.blob?.size || 0);
        const overflow = exceedsZipBudget(partBytes, partEntries, path, actualBytes, zipLimits);
        if (overflow) {
          partUnsaved.push({ recordId, fileName: String(ent.file.name || ""), size: String(ent.file.size ?? ""), reason: overflow });
          continue;
        }
        zip.file(path, result.blob);
        partFiles.push({ recordId, path, name: String(ent.file.name || ""), size: String(ent.file.size ?? "") });
        partBytes += estimateZipEntryBytes(path, actualBytes);
        partEntries += 1;
        for (const dir of zipDirectoryPrefixes(path)) if (!partDirs.has(dir)) {
          partDirs.add(dir);
          partEntries += 1;
          partBytes += estimateZipEntryBytes(`${dir}/`, 0);
        }
        const declaredBytes = Number(ent.file?.size);
        totalAttachmentBytes += Number.isFinite(declaredBytes) && declaredBytes > 0 ? declaredBytes : actualBytes;
        savedHere++;
      }
      state3.savedCount = savedHere;
      state3.failedCount = partFailures.length - carriedFailureCount;
      state3.unsavedCount = partUnsaved.length - carriedUnsavedCount;
      fileFailures.push(...partFailures.slice(carriedFailureCount));
      unsavedAttachments.push(...partUnsaved.slice(carriedUnsavedCount));
      fileCount += savedHere;
      if (isLast) {
        state3.state = "saved";
        finalCarried = { failures: partFailures, unsaved: partUnsaved, files: partFiles };
        break;
      }
      if (!savedHere && !downloads.length) {
        state3.state = "empty";
        carried = { failures: partFailures, unsaved: partUnsaved, files: partFiles };
        zip = null;
        continue;
      }
      carried = { failures: [], unsaved: [], files: [] };
      state3.state = "saved";
      const missing = partFailures.length || partUnsaved.length;
      if (missing) zip.file("download_errors.txt", buildDownloadErrorsText(partFailures, partUnsaved, { part: state3.part, partCount }));
      zip.file("manifest.json", JSON.stringify({
        generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        appId,
        guestId: String(guestId || ""),
        query: query || "",
        recordCount: records.length,
        appName: resolvedAppName,
        attachmentSummary: { savedCount: savedHere, failedCount: partFailures.length, unsavedCount: partUnsaved.length },
        files: partFiles,
        fileFailures: partFailures,
        unsavedAttachments: partUnsaved,
        split: buildZipSplitManifest(partStates, state3.part, splitInfo),
        notes: ["この ZIP は添付ファイルの一部です。レコードの CSV/JSON・コメント・設定と全体の manifest.json は最後の ZIP にあります。"]
      }, null, 2));
      setStatus(`ZIP生成中 (添付 ${savedHere}ファイル / ZIP ${state3.part}/${partCount})`);
      try {
        const partBlob = await zip.generateAsync({ type: "blob" });
        downloadBlob(state3.fileName, partBlob);
      } catch (error) {
        throw zipBuildError(error, state3.part, partCount, downloads);
      }
      downloads.push(state3.fileName);
      zip = null;
    }
    if (fileFailures.length) {
      notes.push(`添付ファイル取得失敗 ${fileFailures.length}件（manifest.json の fileFailures 参照）`);
    }
    if (unsavedAttachments.length) {
      notes.push(`ZIP の上限のため保存できなかった添付 ${unsavedAttachments.length}件（manifest.json の unsavedAttachments 参照）`);
    }
    if (partCount > 1) notes.push(`ZIP が大きいため ${partCount} 個に分けて保存（manifest.json の split 参照）`);
    let commentCount = 0;
    let commentRecordCount = 0;
    const commentFailures = [];
    let commentsJson = "";
    if (includeComments) {
      const out = [];
      for (let i = 0; i < records.length; i++) {
        const rec = records[i];
        const recordId = String(rec?.$id?.value || "").trim();
        if (!recordId) continue;
        setStatus(`コメント取得中 (${i + 1}/${records.length}${commentFailures.length ? ` / 失敗 ${commentFailures.length}` : ""})`);
        try {
          const comments = [];
          let offset = 0;
          const limit = 10;
          while (true) {
            const resp = await apiGet(prefix, "/record/comments.json", { app: appId, record: recordId, order: "asc", offset, limit });
            const batch = resp.comments || [];
            comments.push(...batch);
            if (batch.length < limit) break;
            offset += batch.length;
          }
          if (comments.length) {
            out.push({ recordId, comments });
            commentRecordCount++;
            commentCount += comments.length;
          }
        } catch (e) {
          if (isCancelStop(e)) {
            throw createCancelReport(i, records.length, [
              `コメントの取得を中止しました（取得済み ${commentCount}件 / 取得失敗 ${commentFailures.length}レコード）`,
              lastCancelNote()
            ]);
          }
          commentFailures.push({ recordId, reason: e?.message || String(e) });
        }
      }
      commentsJson = JSON.stringify({ generatedAt: (/* @__PURE__ */ new Date()).toISOString(), appId, commentCount, failures: commentFailures, records: out }, null, 2);
      if (commentFailures.length) notes.push(`コメント取得失敗 ${commentFailures.length}レコード（manifest.json の commentFailures 参照）`);
    } else {
      notes.push("コメント未取得");
    }
    let appOk = 0;
    let appNg = 0;
    const appNgSections = [];
    let appSettingsJson = "";
    if (includeAppSettings && appScopes && appScopes.length) {
      setStatus("アプリ設定取得中...");
      const settings = await fetchBundle({
        appId,
        guestId: guestId || "",
        preview: false,
        sections: appScopes,
        onProgress: (p, l) => setStatus(`アプリ設定取得中 ${Math.round(p * 100)}% (${l})`)
      });
      for (const key of appScopes) {
        const sec = settings.sections[key];
        if (sec && sec._fetchError) {
          appNg++;
          appNgSections.push(key);
        } else appOk++;
      }
      if (appNg) {
        if (appOk === 0) {
          notes.push(`警告: 選択されたすべてのアプリ設定セクション（${appNg}件）の取得に失敗しました（権限または環境を確認してください）: ${appNgSections.join(", ")}`);
        } else {
          notes.push(`アプリ設定取得失敗 ${appNg}セクション: ${appNgSections.join(", ")}`);
        }
      }
      if (!resolvedAppName) {
        resolvedAppName = String(settings?.sections?.generalSettings?.name || settings?.sections?.appInfo?.name || "");
      }
      appSettingsJson = JSON.stringify({ generatedAt: (/* @__PURE__ */ new Date()).toISOString(), appId, scopes: appScopes, bundle: settings }, null, 2);
    } else if (!includeAppSettings) {
      notes.push("アプリ設定未取得");
    } else {
      notes.push("アプリ設定の保存範囲が未選択のため取得していません");
    }
    const lastState = partStates[partStates.length - 1];
    zip = zip || new JSZipCtor();
    addRecordCsvFiles(zip, csvExport);
    zip.file("records.json", recordsJson);
    if (includeComments) zip.file("comments.json", commentsJson);
    if (appSettingsJson) zip.file(`app_settings/app_${appId}.json`, appSettingsJson);
    if ((finalCarried.failures.length || finalCarried.unsaved.length) && (partCount > 1 || finalCarried.unsaved.length)) {
      zip.file("download_errors.txt", buildDownloadErrorsText(finalCarried.failures, finalCarried.unsaved, { part: lastState.part, partCount }));
    }
    zip.file("manifest.json", JSON.stringify({
      generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      appId,
      query: query || "",
      recordCount: records.length,
      csvExport: csvExportManifest(appId, guestId || "", records.length, csvExport),
      guestId: String(guestId || ""),
      appName: resolvedAppName,
      commentRecordCount,
      attachmentSummary: {
        savedCount: fileCount,
        failedCount: fileFailures.length,
        ...unsavedAttachments.length ? { unsavedCount: unsavedAttachments.length } : {},
        totalBytes: totalAttachmentBytes
      },
      fileCount,
      fileFailures,
      ...unsavedAttachments.length ? { unsavedAttachments } : {},
      ...partCount > 1 ? { files: finalCarried.files, split: buildZipSplitManifest(partStates, lastState.part, splitInfo) } : {},
      commentCount,
      commentFailures,
      appSettings: { ok: appOk, ng: appNg, ngSections: appNgSections, scopes: appScopes || [] },
      notes
    }, null, 2));
    setStatus(`ZIP生成中 (${records.length}件 / 添付 ${fileCount} / コメント ${commentCount}${partCount > 1 ? ` / ZIP ${lastState.part}/${partCount}` : ""})`);
    let blob;
    try {
      blob = await zip.generateAsync({ type: "blob" });
    } catch (error) {
      throw zipBuildError(error, lastState.part, partCount, downloads);
    }
    downloadBlob(lastState.fileName, blob);
    downloads.push(lastState.fileName);
    const failureCount = fileFailures.length + unsavedAttachments.length + commentFailures.length + appNg + csvExport.warnings.length;
    const allSettingsFailed = Boolean(includeAppSettings && appScopes?.length && appOk === 0 && appNg > 0);
    const fetchFailureCount = fileFailures.length + commentFailures.length + appNg + csvExport.warnings.length;
    const detail = failureCount ? `${[
      fetchFailureCount ? `取得失敗: 添付 ${fileFailures.length} / コメント ${commentFailures.length} / 設定 ${appNg}${allSettingsFailed ? " [全セクション失敗]" : ""} / テーブル ${csvExport.warnings.length}` : "",
      unsavedAttachments.length ? `ZIPの上限で保存できなかった添付 ${unsavedAttachments.length}件` : ""
    ].filter(Boolean).join(" / ")}（詳細は manifest.json）` : "";
    const summary = {
      counts: { レコード: records.length, ...includeFiles ? { 添付: fileCount } : {}, ...includeComments ? { コメント: commentCount } : {}, ZIP: downloads.length },
      describe: describeBackupSummary
    };
    const headline = summary.describe(summary.counts, [String(appId)]);
    setStatus(detail ? `${headline}
${detail}` : headline, failureCount > 0 ? "warn" : "ok");
    return { summary, downloads, ...detail ? { warning: detail } : {} };
  }
  async function runLoadStatusActionsStandalone(opts, setStatus) {
    const { appId, guestId } = validateRecordConnection(opts.appId, opts.guestId);
    const prefix = buildApiPrefix(guestId, false);
    setStatus("プロセス管理情報を取得中...");
    const res = await apiGet(prefix, "/app/status.json", { app: appId, lang: "user" });
    if (!res.enable) {
      setStatus("プロセス管理は無効です", "warn");
      return { enabled: false, states: [], actions: [], statusFieldCode: "" };
    }
    const states = Object.keys(res.states || {}).sort((a, b) => Number(res.states[a].index) - Number(res.states[b].index));
    const actions = readProcessActionChoices(res);
    const fields = await apiGet(prefix, "/app/form/fields.json", { app: appId, lang: "user" });
    const statusField = Object.entries(fields?.properties || {}).find(([, field]) => field?.type === "STATUS");
    const statusFieldCode = statusField ? String(statusField[1].code || statusField[0]) : "";
    setStatus(`プロセス管理: 状態 ${states.length}件 / アクション ${actions.length}件`);
    return { enabled: true, states, actions, statusFieldCode };
  }
  async function runLoadViewsStandalone(opts, setStatus) {
    const { appId, guestId } = validateRecordConnection(opts.appId, opts.guestId);
    const prefix = buildApiPrefix(guestId, false);
    setStatus("一覧情報を取得中...");
    const resp = await apiGet(prefix, "/app/views.json", { app: appId, lang: "user" });
    const views = readRecordViews(resp);
    setStatus(`一覧: ${views.length}件`);
    return views;
  }
  async function runLoadAttachmentFieldsStandalone(opts, setStatus) {
    const { appId, guestId } = validateRecordConnection(opts.appId, opts.guestId);
    setStatus("添付フィールド情報を取得中...");
    const response = await apiGet(buildApiPrefix(guestId, false), "/app/form/fields.json", { app: appId, lang: "user" });
    const fields = readAttachmentFields(response);
    setStatus(`添付フィールド: ${fields.length}件${fields.length ? "" : "（添付フィールドがありません）"}`);
    return fields;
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

  // src/entries/recordTargetApps.ts
  function joinAppIds(apps) {
    return [...new Set(apps.map((app) => String(app.appId || "").trim()).filter(Boolean))].join(", ");
  }
  var PER_APP_CONFIRM_APP_LIMIT = 50;
  function perAppConfirmLimitProblem(appIdsText, operation) {
    let count = 0;
    try {
      count = parseRecordAppIds(appIdsText).length;
    } catch {
      return "";
    }
    return count > PER_APP_CONFIRM_APP_LIMIT ? `${operation}はアプリごとに確認ダイアログを表示するため、一度に指定できるのは ${PER_APP_CONFIRM_APP_LIMIT} アプリまでです（指定 ${count} アプリ）。対象アプリを分けて実行してください。` : "";
  }
  function recordTargetSummary(appIdsText, guestId, environment = "本番") {
    const text = String(appIdsText || "").trim();
    const guest = String(guestId || "").trim();
    try {
      const ids = parseRecordAppIds(text);
      if (ids.length > 1) {
        return ["対象アプリ", `${ids.length}アプリ
${summarizeList(ids.map((id) => connectionSummary(id, guest, environment)))}`];
      }
      if (ids.length === 1) return ["対象アプリ", connectionSummary(ids[0], guest, environment)];
    } catch {
    }
    return ["対象アプリ", connectionSummary(text, guest, environment)];
  }

  // src/tabs/record-quality.ts
  var SCALAR = /* @__PURE__ */ new Set(["SINGLE_LINE_TEXT", "MULTI_LINE_TEXT", "LINK", "NUMBER", "DATE", "TIME", "DATETIME", "DROP_DOWN", "RADIO_BUTTON"]);
  var MULTI = /* @__PURE__ */ new Set(["CHECK_BOX", "MULTI_SELECT", "USER_SELECT", "ORGANIZATION_SELECT", "GROUP_SELECT"]);
  var TEXT = /* @__PURE__ */ new Set(["SINGLE_LINE_TEXT", "MULTI_LINE_TEXT", "LINK"]);
  var has2 = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
  function readQualityFields(properties) {
    if (!properties || typeof properties !== "object" || Array.isArray(properties)) throw new Error("フィールド設定の応答が不正です");
    return Object.entries(properties).filter(([, field]) => SCALAR.has(field?.type) || MULTI.has(field?.type)).map(([code, field]) => ({ code, label: String(field.label || code), type: String(field.type) }));
  }
  function selectQualityFields(properties, codes, maxFields = 5) {
    if (!codes.length || codes.length > maxFields || new Set(codes).size !== codes.length) throw new Error(`検査するフィールドを1〜${maxFields}個選んでください`);
    const available = new Map(readQualityFields(properties).map((field) => [field.code, field]));
    return codes.map((code) => {
      const field = available.get(code);
      if (!field) throw new Error(`検査に使えないフィールドです: ${code}（存在・種類を確認してください）`);
      return field;
    });
  }
  function numberKey(value) {
    const match = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(value.trim());
    if (!match || !(match[2] || match[3])) return value;
    let digits = (match[2] + (match[3] || "")).replace(/^0+/, "");
    if (!digits) return "0";
    const trailing = digits.length - digits.replace(/0+$/, "").length;
    digits = digits.slice(0, digits.length - trailing);
    return `${match[1] === "-" ? "-" : ""}${digits}e${BigInt(match[4] || "0") - BigInt((match[3] || "").length) + BigInt(trailing)}`;
  }
  function inspectRecordQuality(records, fields, options) {
    const report = { fields, total: records.length, duplicateGroups: 0, duplicateRecords: 0, emptyRecords: 0, unavailableRecords: 0, findings: [] };
    const groups = /* @__PURE__ */ new Map();
    for (const record of records) {
      const recordId = String(record?.$id?.value ?? "");
      if (!/^[1-9]\d*$/.test(recordId)) throw new Error("レコードIDを取得できませんでした。検査をやり直してください");
      const empty = [], unavailable = [], values = [], keys = [];
      for (const field of fields) {
        const cell = record && has2(record, field.code) ? record[field.code] : void 0;
        const multi = MULTI.has(field.type), value = cell?.value;
        if (!cell || cell.type !== field.type || !has2(cell, "value") || value === void 0 || (multi ? !Array.isArray(value) || value.some((item) => ["USER_SELECT", "ORGANIZATION_SELECT", "GROUP_SELECT"].includes(field.type) ? !item || typeof item.code !== "string" : typeof item !== "string") : value !== null && typeof value !== "string")) {
          unavailable.push(field.code);
          values.push("（取得不可）");
          keys.push("");
          continue;
        }
        values.push(multi ? value.map((item) => typeof item === "string" ? item : item.code).join(", ") : String(value ?? ""));
        let key = multi ? JSON.stringify([...new Set(value.map((item) => typeof item === "string" ? item : item.code))].sort()) : String(value ?? "");
        if (TEXT.has(field.type)) {
          if (options.ignoreWidth) key = key.normalize("NFKC");
          if (options.trimText) key = key.trim();
          if (options.ignoreCase) key = key.toLowerCase();
        }
        if (multi ? !value.length : !key) empty.push(field.code);
        keys.push(field.type === "NUMBER" && key ? numberKey(key) : key);
      }
      if (empty.length) {
        report.emptyRecords++;
        report.findings.push({ recordId, kind: "未入力", group: 0, fields: empty, values });
      }
      if (unavailable.length) {
        report.unavailableRecords++;
        report.findings.push({ recordId, kind: "取得不可", group: 0, fields: unavailable, values });
      }
      if (!empty.length && !unavailable.length) {
        const key = JSON.stringify(keys), group = groups.get(key) || [];
        group.push({ recordId, values });
        groups.set(key, group);
      }
    }
    for (const group of groups.values()) if (group.length > 1) {
      report.duplicateGroups++;
      report.duplicateRecords += group.length;
      for (const item of group) report.findings.push({ ...item, kind: "重複", group: report.duplicateGroups, fields: fields.map((field) => field.code) });
    }
    return report;
  }
  function reportCsv(rows) {
    return "\uFEFF" + rows.map((row) => row.map((value) => {
      const text = String(value ?? "");
      return csvEscape(neutralizeCsvFormula(text));
    }).join(",")).join("\r\n") + "\r\n";
  }
  function qualityRecordPath(appId, guestId, recordId) {
    if (![appId, recordId].every((id) => /^[1-9]\d*$/.test(id)) || guestId && !/^[1-9]\d*$/.test(guestId)) return "";
    return `/k/${guestId ? `guest/${guestId}/` : ""}${appId}/show#record=${recordId}`;
  }
  function qualityReportCsv(results, guestId, origin, options, query) {
    const codes = [...new Set(results.flatMap((result) => result.report?.fields.map((field) => field.code) || []))];
    const rows = [["アプリID", "種別", "レコードID", "レコードURL", "重複グループ", "対象フィールド", "説明", ...codes.map((code) => `値:${code}`)]];
    for (const result of results) {
      const report = result.report;
      rows.push([result.appId, report ? "集計" : "エラー", "", "", "", report?.fields.map((field) => field.code).join(", "), result.error || `検査 ${report.total}件 / 重複 ${report.duplicateGroups}組・${report.duplicateRecords}件 / 未入力 ${report.emptyRecords}件 / 取得不可 ${report.unavailableRecords}件 / 条件: ${query || "全件"} / 前後空白を無視: ${options.trimText} / 大小文字を無視: ${options.ignoreCase} / 全角半角を無視: ${!!options.ignoreWidth}`]);
      if (!report) continue;
      for (const finding of report.findings) {
        const recordPath = qualityRecordPath(result.appId, guestId, finding.recordId);
        rows.push([
          result.appId,
          finding.kind,
          finding.recordId,
          recordPath ? origin + recordPath : "",
          finding.group || "",
          finding.fields.join(", "),
          "",
          ...codes.map((code) => {
            const index = report.fields.findIndex((field) => field.code === code);
            return index < 0 ? "" : finding.values[index];
          })
        ]);
      }
    }
    return reportCsv(rows);
  }

  // src/tabs/record-template.ts
  function templateDefaultText(value) {
    if (value == null || value === "") return "";
    const item = (entry) => entry && typeof entry === "object" ? String(entry.code ?? entry.value ?? JSON.stringify(entry)) : String(entry);
    return Array.isArray(value) ? value.map(item).join(",") : item(value);
  }
  function buildCsvImportTemplate(properties) {
    if (!properties || typeof properties !== "object" || Array.isArray(properties)) throw new Error("フィールド設定の応答が不正です");
    const codes = [], excluded = [];
    const unsupported = csvImportUnsupportedFields(properties);
    const guide = [["フィールドコード", "フィールド名", "種類", "必須", "重複禁止", "初期値（設定値）", "選択肢（表示順）", "入力方法・制約"]];
    for (const [code, field] of Object.entries(properties)) {
      if (unsupported.has(code)) {
        excluded.push({ code, reason: unsupported.get(code) });
        continue;
      }
      codes.push(code);
      const notes = [];
      if (["USER_SELECT", "ORGANIZATION_SELECT", "GROUP_SELECT"].includes(field.type)) notes.push("表示名ではなくログイン名・組織コード・グループコード。複数はセル内カンマ区切り");
      if (["CHECK_BOX", "MULTI_SELECT"].includes(field.type)) notes.push("選択肢の値をセル内カンマ区切り（カンマを含む選択肢はこの取込機能で指定不可）");
      if (field.type === "DATE") notes.push("YYYY-MM-DD");
      if (field.type === "TIME") notes.push("HH:mm");
      if (field.type === "DATETIME") notes.push("タイムゾーン付き日時（例: 2026-01-01T09:00:00+09:00）");
      if (field.type === "NUMBER") notes.push("桁区切り・単位なしの数値");
      if (field.lookup) notes.push("ルックアップ元のキー値。参照先の権限と値の一致を確認");
      for (const [key, label] of [["minLength", "最小文字数"], ["maxLength", "最大文字数"], ["minValue", "最小値"], ["maxValue", "最大値"]]) {
        if (field[key] !== void 0 && field[key] !== null && field[key] !== "") notes.push(`${label}: ${field[key]}`);
      }
      const defaults = field.defaultNowValue === true || field.defaultNowValue === "true" ? "現在の日付・日時" : templateDefaultText(field.defaultValue);
      const choices = Object.entries(field.options || {}).sort(([, a], [, b]) => Number(a.index) - Number(b.index)).map(([value]) => value);
      guide.push([code, field.label || code, field.type, field.required === true || field.required === "true" ? "必須" : "", field.unique === true || field.unique === "true" ? "禁止" : "", defaults, choices.join(" / "), notes.join(" / ")]);
    }
    if (!codes.length) throw new Error("CSV取込に対応するフィールドがありません");
    return {
      columnCount: codes.length,
      csv: "\uFEFF" + codes.map(csvEscape).join(",") + "\r\n",
      guideCsv: reportCsv(guide),
      excludedCsv: reportCsv([["除外フィールドコード", "理由"], ...excluded.map((item) => [item.code, item.reason])]),
      readme: [
        "【使い方】",
        "1. import.csv の2行目からデータを入力し、UTF-8のCSVとして保存してください。1行目はフィールドコードです。",
        "2. fields.csv で必須・選択肢・初期値・入力形式を確認できます。excluded.csv はこの取込機能の対象外です。",
        "3. 「CSVからレコードを追加」でファイルを選び、「CSVを事前検査」を実行してください。",
        "",
        "【同梱ファイル】",
        "- import.csv   … 取込用ひな形（ヘッダー行のみ）",
        "- fields.csv   … 列ごとの入力ガイド（必須・重複禁止・初期値・選択肢・制約）",
        "- excluded.csv … 取込に使えないフィールドと理由",
        "",
        "【注意】",
        "- 初期値は説明用です。ひな形にサンプルレコードや初期値は挿入していません。空セルを送っても初期値に置き換わるとは限りません。初期値を使う項目は列を削除するか、値を明示してください。",
        "- 取込は新規追加です。ファイル・テーブル・計算結果・システム項目・ルックアップのコピー先は含めません。",
        "- Excelで編集する場合、先頭ゼロ・長い番号・日付の自動変換に注意し、文字列として読み込んでください。",
        "- fields.csv / excluded.csv は閲覧用で、数式と解釈される文字列の先頭にアポストロフィを付けています。import.csv のコードは変更していません。",
        "- フィールド設定だけでは実行ユーザーの登録権限やルックアップ先の値は判定できません。取得時点の設定です。"
      ].join("\r\n")
    };
  }

  // src/tabs/record-quality-standalone.ts
  function connection(appIdsText, guestId) {
    const appIds = [...new Set(parseRecordAppIds(appIdsText).map((id) => id.replace(/^0+/, "")))];
    if (!appIds.length) throw new Error("対象アプリを指定してください");
    if (guestId && !/^[1-9]\d*$/.test(guestId)) throw new Error("ゲストIDは正の数値で入力してください");
    return { appIds, prefix: buildApiPrefix(guestId, false) };
  }
  async function runLoadQualityFieldsStandalone(options) {
    const { appIds, prefix } = connection(options.appIdsText, options.guestId);
    const firstFields = readQualityFields((await apiGet(prefix, "/app/form/fields.json", { app: appIds[0], lang: "user" }))?.properties);
    if (!options.intersectAll || appIds.length <= 1) return firstFields;
    let common = firstFields;
    for (let i = 1; i < appIds.length; i++) {
      try {
        const nextProps = (await apiGet(prefix, "/app/form/fields.json", { app: appIds[i], lang: "user" }))?.properties;
        const nextMap = new Map(readQualityFields(nextProps).map((f) => [f.code, f.type]));
        common = common.filter((f) => nextMap.get(f.code) === f.type);
      } catch (error) {
        if (isRunCancelledError(error)) throw error;
      }
    }
    return common;
  }
  async function runRecordQualityStandalone(options, setStatus) {
    const { appIds, prefix } = connection(options.appIdsText, options.guestId);
    const results = [];
    for (let i = 0; i < appIds.length; i++) {
      const appId = appIds[i];
      setStatus(`App ${appId}: 検査用の設定を取得中…`);
      try {
        const properties = (await apiGet(prefix, "/app/form/fields.json", { app: appId, lang: "user" }))?.properties;
        const fields = selectQualityFields(properties, options.codes);
        const { records } = await fetchRecordsByQuery(prefix, appId, options.query, { fields: ["$id", ...options.codes], onProgress: (count) => setStatus(`App ${appId}: ${count}件を取得済み…`) });
        results.push({ appId, report: inspectRecordQuality(records, fields, options) });
      } catch (error) {
        if (isRunCancelledError(error)) {
          for (const pendingId of appIds.slice(i)) results.push({ appId: pendingId, error: "未実行（中止）" });
          setStatus(`${formatCancelledHeadline(i, appIds.length)}。検査済みの結果だけを表示します`, "warn");
          return results;
        }
        results.push({ appId, error: error.message || String(error) });
      }
    }
    return results;
  }
  async function runCsvTemplateStandalone(options, setStatus) {
    const { appIds, prefix } = connection(options.appIdsText, options.guestId);
    const templates = [];
    const failures = [];
    let stoppedAt = -1;
    for (let i = 0; i < appIds.length; i++) {
      const appId = appIds[i];
      setStatus(`App ${appId}: CSVひな形を作成中…`);
      try {
        const fields = await apiGet(prefix, "/app/form/fields.json", { app: appId });
        const Built = buildCsvImportTemplate(fields?.properties);
        const excludedCount = Math.max(0, Object.keys(fields?.properties || {}).length - Built.columnCount);
        templates.push({ appId, excludedCount, template: Built });
      } catch (error) {
        if (isRunCancelledError(error)) {
          stoppedAt = i;
          break;
        }
        failures.push(`App ${appId}: ${error.message || String(error)}`);
      }
    }
    const notRun = stoppedAt >= 0 ? appIds.slice(stoppedAt).map((id) => `App ${id}`) : [];
    if (!templates.length && stoppedAt >= 0) {
      throw createCancelReport(stoppedAt, appIds.length, [...failures.map((failure) => `失敗 ${failure}`), `未実行（中止）: ${notRun.join(", ")}`, "ZIP は保存していません"]);
    }
    if (!templates.length) throw new Error(`ひな形を作成できませんでした
${failures.join("\n")}`);
    const JSZip = await loadJSZipLite(), zip = new JSZip();
    const generatedAt = (/* @__PURE__ */ new Date()).toISOString();
    for (const { appId, template } of templates) {
      const folder = `app_${appId}/`;
      zip.file(folder + "import.csv", template.csv);
      zip.file(folder + "fields.csv", template.guideCsv);
      zip.file(folder + "excluded.csv", template.excludedCsv);
      const head = [
        "kintone CSV取込ひな形",
        `対象: App ${appId}${options.guestId ? ` / ゲストスペース ${options.guestId}` : ""}`,
        `生成: ${generatedAt}`,
        `取込できる列: ${template.columnCount}列`,
        ""
      ].join("\r\n");
      zip.file(folder + "README.txt", head + template.readme + "\r\n");
    }
    const appEntries = templates.map((item) => ({ appId: item.appId, guestId: options.guestId || "", columns: item.template.columnCount, excludedCount: item.excludedCount }));
    zip.file("manifest.json", JSON.stringify({ generatedAt, createdAt: generatedAt, guestId: options.guestId, apps: appEntries, templates: appEntries, failures, ...notRun.length ? { cancelled: true, notExecuted: notRun.map((label) => `${label}: 未実行（中止）`) } : {} }, null, 2));
    downloadBlob(buildExportFilename("CSV取込ひな形", "zip"), await zip.generateAsync({ type: "blob" }));
    if (notRun.length) {
      return { warning: `${formatCancelledHeadline(stoppedAt, appIds.length)}
${templates.length}アプリのひな形だけを保存しました${failures.length ? ` / 失敗 ${failures.length}アプリ` : ""}
未実行（中止）: ${notRun.join(", ")}${failures.length ? `
${failures.join("\n")}` : ""}` };
    }
    if (failures.length) return { warning: `${templates.length}アプリのひな形を保存 / 失敗 ${failures.length}アプリ
${failures.join("\n")}` };
    setStatus(`${templates.length}アプリのCSVひな形と入力ガイドを保存しました`);
    return {};
  }

  // src/entries/record-quality-ui.ts
  var NOT_RUN_CANCELLED = "未実行（中止）";
  function buildRecordQualityTab(root2, context) {
    const { panel, tgtApp, tgtGuest, resetMetadata, requiredApps, targetSummary, applyViewQuery, optionsHost, optionsRow } = context;
    const query = makeInput({ placeholder: "空欄で全件。検査対象を一覧から絞り込めます", width: "wide", ariaLabel: "データ検査のクエリ" });
    const useView = makeButton("▼ 一覧から", "sub");
    useView.addEventListener("click", () => applyViewQuery(query));
    root2.appendChild(makeRow([query, useView], { label: "クエリ" }));
    const load = makeButton("検査フィールド読込", "sub");
    const search = makeInput({ placeholder: "フィールド名・コードで絞り込み", width: "wide", ariaLabel: "検査フィールド検索" });
    const clearSelection = makeButton("選択解除", "sub");
    const countBadge = document.createElement("span");
    countBadge.className = "kus-lp__count";
    countBadge.textContent = "選択 0 / 5";
    const pickWrap = document.createElement("div");
    pickWrap.className = "kus-lp__picklist";
    pickWrap.hidden = true;
    const pickHead = document.createElement("div");
    pickHead.className = "kus-lp__picklist-head";
    pickHead.append(search, countBadge, clearSelection);
    const fieldBox = document.createElement("div");
    fieldBox.className = "kus-lp__picklist-body";
    fieldBox.setAttribute("role", "group");
    fieldBox.setAttribute("aria-label", "検査するフィールド");
    pickWrap.append(pickHead, fieldBox);
    const note = makeNote("先頭の対象アプリからフィールドを読み込み、1〜5項目を選んでください。");
    const trim = makeCheck({ label: "文字列・リンクの前後の空白を無視", checked: false });
    const ignoreCase = makeCheck({ label: "文字列・リンクの英字の大小を無視", checked: false });
    const ignoreWidth = makeCheck({ label: "文字列・リンクの全角・半角の違いを無視（英数字・記号・カタカナ・スペース）", checked: false });
    root2.append(makeRow(load), pickWrap, note);
    optionsHost.appendChild(makeRow([trim.label, ignoreCase.label, ignoreWidth.label]));
    root2.appendChild(makeNote("選んだ項目がすべて一致するレコードを、アプリごとに重複として検出します（項目の順序は問いません）。空の項目があるレコードは、未入力として別に集計します。", "help"));
    root2.appendChild(makeNote("テーブル内・添付・計算・システム項目と、アプリ間の重複は対象外です。取得できたレコードだけを検査し、取得不可の項目は未入力と区別します。", "help"));
    let fields = [], selected = /* @__PURE__ */ new Set(), version = 0, fieldsVersion = 0;
    let results = [];
    const output = document.createElement("div");
    output.setAttribute("aria-label", "データ検査結果");
    output.setAttribute("aria-live", "polite");
    const save = makeButton("検査結果をCSVで保存", "sub");
    save.hidden = true;
    const clearResults = () => {
      version++;
      results = [];
      output.replaceChildren();
      save.hidden = true;
    };
    const resetResults = () => {
      const stale = results.length > 0 && panel.status.dataset.tone !== "busy";
      clearResults();
      if (stale) panel.setStatus("対象や条件が変わりました。もう一度検査してください。", "warn");
    };
    const isBusy = () => panel.root.getAttribute("aria-busy") === "true";
    const validate = () => requiredApps() || (selected.size ? "" : "検査フィールドを読み込んで1〜5項目を選んでください。");
    const refreshNote = () => {
      note.textContent = `選択 ${selected.size}/5項目: ${fields.filter((field) => selected.has(field.code)).map((field) => `${field.label}［${field.code}］`).join("、") || "未選択"}`;
      countBadge.textContent = `選択 ${selected.size} / 5`;
    };
    resetMetadata.push(() => {
      fieldsVersion++;
      fields = [];
      selected.clear();
      search.value = "";
      fieldBox.replaceChildren();
      pickWrap.hidden = true;
      resetResults();
      note.textContent = "対象アプリが変わりました。検査フィールドを再取得してください。";
      countBadge.textContent = "選択 0 / 5";
    });
    clearSelection.addEventListener("click", () => {
      if (!selected.size) return;
      selected.clear();
      fieldBox.querySelectorAll("input[type=checkbox]").forEach((box) => {
        box.checked = false;
      });
      resetResults();
      refreshNote();
    });
    for (const input of [query, trim.checkbox, ignoreCase.checkbox, ignoreWidth.checkbox]) {
      input.addEventListener("input", resetResults);
      input.addEventListener("change", resetResults);
    }
    function renderFields() {
      const filter = search.value.toLowerCase();
      fieldBox.replaceChildren();
      for (const field of fields.filter((field2) => `${field2.label} ${field2.code}`.toLowerCase().includes(filter))) {
        const check = makeCheck({ label: `${field.label}［${field.code}］ / ${field.type}`, checked: selected.has(field.code) });
        check.label.classList.add("kus-lp__picklist-item");
        check.checkbox.addEventListener("change", () => {
          if (check.checkbox.checked && selected.size >= 5) {
            check.checkbox.checked = false;
            panel.setStatus("フィールドは5項目まで選べます。", "warn");
            return;
          }
          if (check.checkbox.checked) selected.add(field.code);
          else selected.delete(field.code);
          resetResults();
          refreshNote();
        });
        fieldBox.appendChild(check.label);
      }
      if (fields.length && !fieldBox.childElementCount) fieldBox.appendChild(makeNote("一致するフィールドがありません。検索語を変えてください。"));
    }
    search.addEventListener("input", renderFields);
    load.addEventListener("click", () => isBusy() || liteRun(panel, "検査フィールドを取得中…", async () => {
      const current = ++fieldsVersion;
      fields = [];
      selected.clear();
      search.value = "";
      fieldBox.replaceChildren();
      pickWrap.hidden = true;
      resetResults();
      refreshNote();
      const loaded = await runLoadQualityFieldsStandalone({ appIdsText: tgtApp.value, guestId: tgtGuest.value.trim() });
      if (current !== fieldsVersion) {
        panel.setStatus("対象アプリが変わりました。検査フィールドを再取得してください。", "warn");
        return;
      }
      fields = loaded;
      pickWrap.hidden = false;
      renderFields();
      note.textContent = `${fields.length}項目を取得しました。1〜5項目を選んでください。`;
      panel.setStatus(note.textContent, fields.length ? "ok" : "warn");
    }));
    const run = makeButton("重複・未入力を検査", "primary");
    run.addEventListener("click", () => isBusy() || liteRun(panel, "レコードを検査中…", async () => {
      const problem = validate();
      if (problem) {
        panel.setStatus(problem, "warn");
        return;
      }
      resetResults();
      const current = version;
      const guestId = tgtGuest.value.trim(), options = { trimText: trim.checkbox.checked, ignoreCase: ignoreCase.checkbox.checked, ignoreWidth: ignoreWidth.checkbox.checked };
      const queryText = query.value.trim();
      const inspected = await runRecordQualityStandalone({ appIdsText: tgtApp.value, guestId, codes: [...selected], query: queryText, ...options }, (message, tone) => panel.setStatus(message, toPanelTone(tone)));
      if (current !== version) {
        panel.setStatus("対象や条件が変わりました。もう一度検査してください。", "warn");
        return;
      }
      results = inspected;
      let warning = false;
      const failureLog = [];
      for (const result of results) {
        const report = result.report;
        if (!report) {
          warning = true;
          if (result.error === NOT_RUN_CANCELLED) {
            output.appendChild(makeNote(`App ${result.appId}: ${NOT_RUN_CANCELLED}`));
            continue;
          }
          const [reason, ...detail] = String(result.error || "不明なエラー").split("\n").map((line) => line.trim()).filter(Boolean);
          output.appendChild(makeNote(`App ${result.appId}: 検査に失敗しました（${reason || "不明なエラー"}）`));
          failureLog.push(`App ${result.appId}: ${[reason, ...detail].join("\n  ")}`);
          continue;
        }
        warning || (warning = report.unavailableRecords > 0);
        output.appendChild(makeNote(`App ${result.appId}: ${report.total}件を検査 / 重複 ${report.duplicateGroups}組・${report.duplicateRecords}件 / 未入力 ${report.emptyRecords}件 / 取得不可 ${report.unavailableRecords}件`));
        const list = document.createElement("ol");
        list.style.cssText = "max-height:320px;overflow:auto;padding-left:24px;overflow-wrap:anywhere;font-size:12px";
        const renderFindingsList = (limit) => {
          list.replaceChildren();
          for (const finding of report.findings.slice(0, limit)) {
            const row = document.createElement("li"), link = document.createElement("a");
            link.textContent = `レコード ${finding.recordId}`;
            const recordPath = qualityRecordPath(result.appId, guestId, finding.recordId);
            if (recordPath) {
              link.href = recordPath;
              link.target = "_blank";
              link.rel = "noopener noreferrer";
            }
            row.append(
              document.createTextNode(`${finding.kind}${finding.group ? ` #${finding.group}` : ""} / `),
              link,
              document.createTextNode(` / ${finding.fields.join(", ")} / ${finding.values.map((value) => value.length > 120 ? value.slice(0, 120) + "…" : value).join(" | ")}`)
            );
            list.appendChild(row);
          }
        };
        renderFindingsList(50);
        if (list.childElementCount) output.appendChild(list);
        if (report.findings.length > 50) {
          const moreNote = makeNote(`詳細表示は先頭50件です。CSVには全 ${report.findings.length}件を保存します。`);
          const toggleBtn = makeButton(`全 ${report.findings.length}件を表示`, "sub");
          let expanded = false;
          toggleBtn.addEventListener("click", () => {
            expanded = !expanded;
            renderFindingsList(expanded ? report.findings.length : 50);
            toggleBtn.textContent = expanded ? "先頭50件のみ表示" : `全 ${report.findings.length}件を表示`;
            moreNote.textContent = expanded ? `全 ${report.findings.length}件を表示しています。` : `詳細表示は先頭50件です。CSVには全 ${report.findings.length}件を保存します。`;
          });
          output.append(moreNote, makeRow(toggleBtn));
        }
      }
      if (failureLog.length) panel.setResult(failureLog.join("\n"));
      save.onclick = () => {
        if (!results.length || current !== version) return;
        downloadBlob(buildExportFilename("データ検査結果", "csv"), new Blob([qualityReportCsv(results, guestId, location.origin, options, queryText)], { type: "text/csv;charset=utf-8" }));
        panel.setStatus("検査結果をCSVで保存しました。", warning ? "warn" : "ok");
      };
      save.hidden = false;
      const cancelledApps = results.filter((result) => !result.report && result.error === NOT_RUN_CANCELLED).length;
      const failedApps = results.filter((result) => !result.report && result.error !== NOT_RUN_CANCELLED).length;
      const inspectedApps = results.length - cancelledApps - failedApps;
      if (cancelledApps) {
        panel.setStatus(`${formatCancelledHeadline(results.length - cancelledApps, results.length)}。検査済みの結果だけを表示します${failedApps ? `（失敗 ${failedApps}アプリ）` : ""}。`, "warn");
      } else if (!inspectedApps) {
        panel.setStatus(`検査に失敗しました（${failedApps}アプリ）。原因は下の結果で確認してください。`, "err");
      } else if (failedApps) {
        panel.setStatus(`${results.length}アプリ中 ${inspectedApps}アプリを検査し、${failedApps}アプリは失敗しました。失敗の内容は下の結果で確認してください。`, "warn");
      } else {
        panel.setStatus(`${results.length}アプリを検査しました。${warning ? "取得不可・失敗の詳細を確認してください。" : "結果を確認し、必要ならCSVで保存してください。"}`, warning ? "warn" : "ok");
      }
    }));
    if (optionsRow) root2.appendChild(optionsRow);
    root2.appendChild(makeRow(run));
    context.resultHost.append(output, makeRow(save));
    return {
      id: "quality",
      label: "重複・未入力を検査",
      description: "選んだ項目の重複と未入力を検査し、該当レコードを一覧で表示します。",
      button: run,
      validate,
      summary: () => [targetSummary(), ["条件", query.value.trim() || "全件"], ["検査項目", [...selected].join("、")], ["比較", `前後空白 ${trim.checkbox.checked ? "無視" : "区別"} / 大小文字 ${ignoreCase.checkbox.checked ? "無視" : "区別"} / 全角半角 ${ignoreWidth.checkbox.checked ? "無視" : "区別"}`]]
    };
  }
  function buildCsvTemplateTab(root2, context) {
    const { panel, tgtApp, tgtGuest, requiredApps, targetSummary } = context;
    root2.appendChild(makeNote("このツールのCSV取込で使うひな形を、対象アプリのフィールド設定から作ります。フィールドコードを調べて入力する手間を省けます。", "help"));
    root2.appendChild(makeNote("ZIP内のアプリ別フォルダに import.csv、必須・選択肢・初期値などをまとめた fields.csv、除外項目の excluded.csv、使い方の README.txt を保存します。ひな形にはデータ行を入れません。", "help"));
    root2.appendChild(makeNote("取込できないテーブル・添付・計算項目・ルックアップのコピー先フィールドは除外します。設定を取得できなかったアプリは、完了メッセージと manifest.json に記録します。", "help"));
    const run = makeButton("CSVひな形をZIPで保存", "primary");
    run.addEventListener("click", () => liteRun(panel, "CSVひな形を作成中…", async () => {
      const result = await runCsvTemplateStandalone({ appIdsText: tgtApp.value, guestId: tgtGuest.value.trim() }, (message, tone) => panel.setStatus(message, toPanelTone(tone)));
      if (result.warning) panel.setStatus(result.warning, "warn");
    }));
    root2.appendChild(makeRow(run));
    return {
      id: "csv-template",
      label: "CSV取込ひな形を作成",
      description: "アプリのフィールド設定から、取込用CSVのひな形と入力ガイドをZIPで保存します。",
      button: run,
      validate: requiredApps,
      summary: () => [targetSummary(), ["保存内容", "CSVひな形・入力ガイド・除外項目・使い方（ZIP）"], ["データ行", "なし（2行目から入力してください）"]]
    };
  }

  // src/entries/record-lite-ui.ts
  function mountRecordLitePanel() {
    const panel = createLitePanel({
      id: "kus-record-lite",
      title: "レコード管理",
      subtitle: "CSV出力・取込 / データ検査 / ステータス更新 / 添付ファイル保存 / コピー / バックアップ",
      accent: "record",
      badges: [{ label: "本番データを変更", tone: "production" }],
      hint: "<strong>本番のレコードを直接追加・更新します。</strong>元に戻せない操作があるので、実行前にバックアップを取ってください。",
      wide: true
    });
    const status = (message, tone) => panel.setStatus(message, toPanelTone(tone));
    const liteRunWithCancelGuidance = (busyMsg, fn) => liteRun(panel, busyMsg, async () => {
      const stop = watchCancelledWriteWait((message) => {
        const current = panel.status.querySelector(".kus-lp__status-text")?.textContent || "";
        if (/^中止しています/.test(current)) panel.setStatus(message, "busy");
      });
      try {
        return await fn();
      } finally {
        stop();
      }
    });
    const tgtApp = makeInput({ placeholder: "アプリID（カンマ区切りで複数指定）", value: DEFAULT_APP_ID || "", width: "wide", ariaLabel: "対象アプリID", idInput: true });
    const tgtGuest = makeInput({ placeholder: "ゲストID（任意）", value: DEFAULT_GUEST_ID, width: "guest", idInput: true });
    let connectionVersion = 0;
    const resetMetadata = [];
    for (const input of [tgtApp, tgtGuest]) {
      for (const event of ["input", "change"]) input.addEventListener(event, () => {
        connectionVersion++;
        resetMetadata.forEach((reset) => reset());
      });
    }
    function notifyInput(input) {
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
    const cardApp = makeCard({ title: "対象アプリ", number: 1 });
    cardApp.body.appendChild(makeRow([tgtApp, tgtGuest], { label: "対象アプリ" }));
    cardApp.body.appendChild(makeNote("複数アプリは「463,464,469」のようにカンマ・改行・空白で区切ります。選んだ操作を、指定した順にすべてのアプリへ実行します。", "help"));
    cardApp.body.appendChild(makeNote("10,000 件を超えても全件取得します（並び順を指定した場合は cursor API を使います）。クエリに limit / offset は書けません。", "help"));
    cardApp.body.appendChild(createAppSearchControl(panel, {
      guestEl: tgtGuest,
      targets: [{
        label: "対象アプリ",
        apply: (id, _name, guestId) => {
          tgtApp.value = id;
          if (guestId && !tgtGuest.value.trim()) tgtGuest.value = guestId;
          notifyInput(tgtApp);
        },
        // 候補すべてを対象アプリ欄へ入れる（置き換え）。ID は 1 つのゲストスペース内のものなので、ゲストIDも候補に合わせる
        applyAll: (apps, guestId) => {
          tgtApp.value = joinAppIds(apps);
          const guestChanged = tgtGuest.value.trim() !== guestId;
          if (guestChanged) tgtGuest.value = guestId;
          notifyInput(tgtApp);
          if (guestChanged) notifyInput(tgtGuest);
          return {
            message: `${apps.length}件のアプリを対象アプリに設定しました（それまでの入力は置き換えました）。書き込みを伴う操作は、確認画面の対象アプリ数を確認してから実行してください`,
            tone: "ok",
            pickedLabel: `${apps.length}件を設定済み`
          };
        },
        applyAllLabel: (count) => `候補 ${count} 件をすべて対象アプリにする`
      }]
    }));
    panel.body.insertBefore(cardApp.card, panel.status);
    const viewSelect = makeSelect([["", "一覧を選択（任意）"]]);
    viewSelect.setAttribute("aria-label", "取得した一覧");
    const loadViewsBtn = makeButton("一覧読込", "sub");
    cardApp.body.appendChild(makeRow([loadViewsBtn, viewSelect], { label: "一覧から条件" }));
    const viewNote = makeNote("先頭の対象アプリの一覧を読み込むと、各操作の「▼ 一覧から」で絞り込みと並び順をクエリに反映できます。カレンダーの日付範囲とカスタマイズ画面の独自処理は含みません。");
    cardApp.body.appendChild(viewNote);
    let loadedViews = [];
    resetMetadata.push(() => {
      loadedViews = [];
      viewSelect.replaceChildren(new Option("一覧を選択（任意）", ""));
      viewNote.textContent = "対象アプリが変わりました。「一覧読込」で再取得してください。";
    });
    viewSelect.addEventListener("change", () => {
      const view = loadedViews.find((item) => item.id === viewSelect.value);
      const scopeNote = view?.type === "CALENDAR" ? "（カレンダーの表示月による絞り込みは含みません）" : view?.type === "CUSTOM" ? "（カスタマイズ画面の独自処理は含みません）" : "";
      viewNote.textContent = view ? `${view.name} / 条件: ${view.filter || "全件"} / 並び順: ${view.sort || "レコードID順"}${scopeNote}` : "適用する一覧を選んでください。";
    });
    loadViewsBtn.addEventListener("click", () => liteRun(panel, "一覧情報を取得中…", async () => {
      const version = connectionVersion;
      const [appId] = parseRecordAppIds(tgtApp.value);
      loadedViews = [];
      viewSelect.replaceChildren(new Option("一覧を選択（任意）", ""));
      const views = await runLoadViewsStandalone(
        { appId, guestId: tgtGuest.value.trim() },
        status
      );
      if (version !== connectionVersion) {
        panel.setStatus("対象アプリが変わりました。一覧を再取得してください。", "warn");
        return;
      }
      loadedViews = views;
      for (const v of views) {
        const opt = document.createElement("option");
        opt.value = v.id;
        const typeLabel = { LIST: "表", CALENDAR: "カレンダー", CUSTOM: "カスタマイズ" }[v.type] || v.type;
        opt.textContent = `${v.name}（${typeLabel}）`;
        viewSelect.appendChild(opt);
      }
      viewNote.textContent = `App ${appId} から ${views.length}件を取得しました。選択した一覧の絞り込み・並び順をクエリに反映できます。`;
      panel.setStatus(viewNote.textContent, views.length ? "ok" : "warn");
    }));
    function applyViewQuery(target) {
      const view = loadedViews.find((item) => item.id === viewSelect.value);
      if (!view) {
        panel.setStatus("対象アプリの一覧を読み込み、適用する一覧を選んでください。", "warn");
        return;
      }
      target.value = view.query;
      notifyInput(target);
      panel.setStatus(`「${view.name}」をクエリに反映しました: ${view.query || "全件"}`, "ok");
    }
    const tabHost = document.createElement("div");
    panel.body.insertBefore(tabHost, panel.status);
    const recordActions = [];
    const requiredApps = () => {
      try {
        return parseRecordAppIds(tgtApp.value).length ? "" : "対象アプリを指定してください。";
      } catch (error) {
        return error.message;
      }
    };
    const targetSummary = () => recordTargetSummary(tgtApp.value, tgtGuest.value);
    const perAppNote = (label, text) => {
      try {
        const count = parseRecordAppIds(tgtApp.value).length;
        return count > 1 ? [[label, text(count)]] : [];
      } catch {
        return [];
      }
    };
    const addAction = (action) => {
      action.onSelect = () => {
        tabs.bar.querySelector('[data-tab="' + action.id + '"]')?.click();
        const hint = panel.body.querySelector(".kus-lp__hint");
        if (hint) hint.textContent = action.writes ? `「${action.label}」は本番のレコードを変更します。元に戻せない操作なので、実行前に対象アプリと条件を確認し、バックアップを取ってください。` : `「${action.label}」はレコードを変更しません。このツールのCSV取込・ステータス更新・コピーは本番のレコードを変更します。`;
      };
      recordActions.push(action);
    };
    const qualityResults = document.createElement("div");
    const qualityContext = { panel, tgtApp, tgtGuest, resetMetadata, requiredApps, targetSummary, applyViewQuery, resultHost: qualityResults };
    const tabCard = (tabRoot, title) => {
      const card = makeCard({ title, soft: true });
      tabRoot.appendChild(card.card);
      return card.body;
    };
    const tabOptions = (id, label) => {
      const popup = makeDialog({ title: `${label}のオプション`, id: `kus-record-lite-options-${id}` });
      panel.root.appendChild(popup.dialog);
      for (const type of ["input", "change"]) popup.dialog.addEventListener(type, () => tabHost.dispatchEvent(new Event(type, { bubbles: true })));
      const button = makeButton("オプション…", "sub");
      button.setAttribute("aria-haspopup", "dialog");
      button.addEventListener("click", () => popup.open());
      return { body: popup.body, row: makeRow(button) };
    };
    const tabs = makeTabs([
      {
        id: "csv-export",
        label: "CSV出力",
        build: (tabRoot) => {
          const root2 = tabCard(tabRoot, "CSV出力");
          const options = tabOptions("csv-export", "CSV出力");
          const query = makeInput({ placeholder: '空欄で全件（例: 更新日時 >= "2026-01-01T00:00:00Z"）', width: "wide" });
          const fname = makeInput({ placeholder: "空欄で自動命名（CSV / テーブルあり・複数アプリはZIP）", width: "wide" });
          const headerModeSelect = makeSelect([
            ["code", "フィールドコード（既定）"],
            ["label", "フィールド名（ラベル）"],
            ["both", "フィールド名 [コード]"]
          ]);
          headerModeSelect.setAttribute("aria-label", "CSVヘッダー形式");
          const lineEndingSelect = makeSelect([
            ["lf", "LF（既定）"],
            ["crlf", "CRLF（Windows標準）"]
          ]);
          lineEndingSelect.setAttribute("aria-label", "改行コード");
          const neutralizeCb = makeCheck({ label: "= + - @（全角を含む）で始まる文字列の先頭に ' を付ける（Excel向け・既定）", checked: true });
          const useView = makeButton("▼ 一覧から", "sub");
          useView.addEventListener("click", () => applyViewQuery(query));
          root2.appendChild(makeRow([query, useView], { label: "クエリ" }));
          options.body.appendChild(makeRow(fname, { label: "ファイル名" }));
          options.body.appendChild(makeRow([headerModeSelect, lineEndingSelect], { label: "出力形式" }));
          options.body.appendChild(makeRow(neutralizeCb.label, { label: "Excel保護" }));
          root2.appendChild(makeNote("出力は閲覧・集計用で、CSV取込用の互換形式ではありません。テーブル明細は親レコードの $id で紐付けできます。", "help"));
          root2.appendChild(makeNote("添付はファイル名のみ出力します（ファイル本体は、バックアップの「添付ファイルも保存」で取得できます）。Excelで数式として実行されないよう、先頭に ' を付けます（数値は対象外）。", "help"));
          const run = makeButton("CSVを出力", "primary", { icon: "↓" });
          run.style.width = "100%";
          run.addEventListener("click", () => liteRun(panel, "CSV出力中…", async () => {
            const appIds = parseRecordAppIds(tgtApp.value);
            await runCsvExportBatchStandalone(
              {
                apps: appIds.map((appId) => ({ appId, guestId: tgtGuest.value.trim() })),
                query: query.value.trim(),
                filename: fname.value.trim(),
                headerMode: headerModeSelect.value,
                lineEnding: lineEndingSelect.value === "crlf" ? "\r\n" : "\n",
                neutralizeFormula: neutralizeCb.checkbox.checked
              },
              status
            );
          }));
          const headerLabelMap = {
            code: "フィールドコード",
            label: "フィールド名（ラベル）",
            both: "フィールド名 [コード]"
          };
          addAction({
            id: "csv-export",
            label: "CSVを出力",
            description: "1アプリはCSV、テーブルありは親・明細CSVのZIP、複数アプリはアプリ別フォルダ入りのZIPで保存します。",
            button: run,
            validate: requiredApps,
            summary: () => [
              targetSummary(),
              ["条件", query.value.trim() || "全件"],
              ["保存形式", !requiredApps() && parseRecordAppIds(tgtApp.value).length > 1 ? "ZIP（アプリ別フォルダに親CSV・テーブル明細CSV）" : "CSV（テーブルがある場合は親CSV・明細CSVのZIP）"],
              ["ヘッダー / 改行 / Excel保護", `${headerLabelMap[headerModeSelect.value] || "フィールドコード"} / ${lineEndingSelect.value === "crlf" ? "CRLF" : "LF"} / 先頭の ' 付加: ${neutralizeCb.checkbox.checked ? "あり" : "なし"}`],
              ["ファイル名", fname.value.trim() || "自動命名"]
            ]
          });
          root2.appendChild(options.row);
          root2.appendChild(makeRow(run));
        }
      },
      {
        id: "csv-import",
        label: "CSV取込",
        build: (tabRoot) => {
          const root2 = tabCard(tabRoot, "CSV取込");
          const fileInput = document.createElement("input");
          fileInput.type = "file";
          fileInput.accept = ".csv";
          fileInput.className = "kus-lp__file";
          fileInput.setAttribute("aria-label", "取込CSV");
          root2.appendChild(makeRow(fileInput, { label: "CSV" }));
          root2.appendChild(makeNote("本番のアプリへ新規レコードとして追加します（自動では取り消せません）。100 件ずつ追加し、途中で失敗した場合は追加済み件数と未処理件数を表示します。"));
          root2.appendChild(makeNote("CSVは UTF-8（Excel の BOM 付きも可）で、1行目にフィールドコードを書きます。ファイル・サブテーブル・ステータスは取り込めません。", "help"));
          const preview = makeButton("CSVを事前検査", "sub");
          const previewText = document.createElement("pre");
          previewText.setAttribute("aria-label", "CSV事前検査結果");
          previewText.setAttribute("role", "region");
          previewText.tabIndex = 0;
          previewText.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere;max-height:300px;overflow:auto;font-size:12px";
          previewText.hidden = true;
          let csvVersion = 0;
          let previewSummary = "未実施（実行時にも検査します）";
          const clearPreview = () => {
            csvVersion++;
            previewSummary = "対象やCSVが変わりました。再検査できます。";
            previewText.textContent = "";
            previewText.hidden = true;
          };
          resetMetadata.push(clearPreview);
          fileInput.addEventListener("change", clearPreview);
          preview.addEventListener("click", () => liteRun(panel, "CSVを事前検査中…", async () => {
            const version = csvVersion;
            const results = await runPreviewCsvImportStandalone(
              { appIdsText: tgtApp.value, guestId: tgtGuest.value.trim(), file: fileInput.files?.[0] },
              status
            );
            if (version !== csvVersion) {
              panel.setStatus("対象やCSVが変わりました。もう一度事前検査してください。", "warn");
              return;
            }
            const problemApps = results.filter((result) => result.error || result.report?.issueCount).length;
            previewSummary = `${results.length}アプリを検査 / 問題あり ${problemApps}アプリ`;
            previewText.textContent = results.map((result) => `App ${result.appId}
${result.error || formatCsvImportReport(result.report)}${result.report ? "\n先頭5行・6列まで:\n" + result.report.sample.map((sample) => `${sample.row}行目: ${sample.values.map((value) => JSON.stringify(value)).join(" | ")}`).join("\n") : ""}`).join("\n\n");
            previewText.hidden = false;
            panel.setStatus(`${previewSummary}。まだ書き込んでいません。`, problemApps ? "warn" : "ok");
          }));
          root2.appendChild(makeRow(preview));
          root2.appendChild(previewText);
          root2.appendChild(makeNote("列数・必須項目・選択肢・数値形式・CSV内の同一値重複を全対象アプリで確認し、問題があれば最初の書き込み前に止めます。権限や既存データとの重複は、登録時に kintone が判定します。", "help"));
          const run = makeButton("レコードを取込", "primary", { icon: "↑" });
          run.style.width = "100%";
          run.addEventListener("click", () => liteRunWithCancelGuidance("CSV取込中…", async () => {
            await runCsvImportBatchStandalone(
              { appIdsText: tgtApp.value, guestId: tgtGuest.value.trim(), file: fileInput.files?.[0] },
              status
            );
          }));
          addAction({ id: "csv-import", label: "CSVからレコードを追加", description: "CSVの各行を、対象アプリへ新規レコードとして追加します。", button: run, writes: true, validate: () => requiredApps() || (fileInput.files?.length ? "" : "取り込むCSVを選んでください。"), summary: () => [targetSummary(), ["CSV", fileInput.files?.[0]?.name || "未選択"], ["事前検査", previewSummary], ["処理", "全対象アプリを再検査してから、新規レコードを追加"]] });
          root2.appendChild(makeRow(run));
        }
      },
      {
        id: "csv-template",
        label: "CSVひな形",
        build: (tabRoot) => addAction(buildCsvTemplateTab(tabCard(tabRoot, "CSVひな形"), { ...qualityContext, optionsHost: tabRoot }))
      },
      {
        id: "quality",
        label: "データ検査",
        build: (tabRoot) => {
          const options = tabOptions("quality", "データ検査");
          addAction(buildRecordQualityTab(tabCard(tabRoot, "データ検査"), { ...qualityContext, optionsHost: options.body, optionsRow: options.row }));
        }
      },
      {
        id: "status",
        label: "ステータス",
        build: (tabRoot) => {
          const root2 = tabCard(tabRoot, "ステータス更新");
          const options = tabOptions("status", "ステータス更新");
          const query = makeInput({ placeholder: '条件 (例: status = "新規")', width: "wide" });
          const action = makeInput({ placeholder: "アクション名", width: "medium" });
          const assignee = makeInput({ placeholder: "次の作業者ログイン名（必要な場合）", width: "medium" });
          const actionSelect = makeSelect([["", "--"]]);
          actionSelect.setAttribute("aria-label", "取得したプロセスアクション");
          const loadActions = makeButton("アクション読込", "sub");
          const applyActionQuery = makeButton("選択アクションの対象条件を入力", "sub");
          const actionNote = makeNote("先頭の対象アプリからアクションを読み込み、遷移元・実行条件・次の作業者設定を確認できます。");
          actionNote.style.whiteSpace = "pre-wrap";
          let loadedActions = [];
          let statusFieldCode = "";
          let lastAppliedQuery = "";
          let lastAppliedChoice;
          const selectedAction = () => actionSelect.value === "" ? void 0 : loadedActions[Number(actionSelect.value)];
          const staleActionQuery = () => !!lastAppliedChoice && !!selectedAction() && selectedAction() !== lastAppliedChoice && query.value === lastAppliedQuery;
          const clearActions = () => {
            loadedActions = [];
            statusFieldCode = "";
            lastAppliedChoice = void 0;
            lastAppliedQuery = "";
            actionSelect.replaceChildren(new Option("--", ""));
            actionNote.textContent = "アクションを読み込んで選択してください。入力済みの名前とクエリは変更しません。";
          };
          resetMetadata.push(clearActions);
          const useView = makeButton("▼ 一覧から", "sub");
          useView.addEventListener("click", () => applyViewQuery(query));
          root2.appendChild(makeRow([query, useView], { label: "クエリ" }));
          root2.appendChild(makeRow([action, actionSelect, loadActions], { label: "アクション" }));
          action.addEventListener("input", () => {
            actionSelect.value = "";
            actionNote.textContent = "アクション名を手入力しています。対象条件と作業者を確認してください。";
          });
          actionSelect.addEventListener("change", () => {
            const choice = selectedAction();
            if (!choice) return;
            const selected = actionSelect.value;
            action.value = choice.name;
            notifyInput(action);
            actionSelect.value = selected;
            actionNote.textContent = describeProcessAction(choice);
            if (staleActionQuery()) actionNote.textContent += "\nクエリには前のアクションの条件が残っています。「対象条件を入力」で更新するか、クエリを編集してください。";
          });
          applyActionQuery.addEventListener("click", () => {
            try {
              const choice = selectedAction();
              if (!choice) throw new Error("先にアクションを読み込んで選択してください。");
              query.value = processActionQuery(choice, statusFieldCode);
              lastAppliedQuery = query.value;
              lastAppliedChoice = choice;
              actionNote.textContent = describeProcessAction(choice);
              notifyInput(query);
              panel.setStatus("遷移元と実行条件をクエリに入力しました。対象と次の作業者を確認してください。", "ok");
            } catch (error) {
              panel.setStatus(error.message || String(error), "warn");
            }
          });
          loadActions.addEventListener("click", () => liteRun(panel, "プロセス管理を取得中…", async () => {
            const version = connectionVersion;
            clearActions();
            const [appId] = parseRecordAppIds(tgtApp.value);
            const info = await runLoadStatusActionsStandalone(
              { appId, guestId: tgtGuest.value.trim() },
              status
            );
            if (version !== connectionVersion) {
              panel.setStatus("対象アプリが変わりました。アクションを再取得してください。", "warn");
              return;
            }
            loadedActions = info.actions;
            statusFieldCode = info.statusFieldCode;
            for (const [index, a] of info.actions.entries()) {
              const opt = new Option(`${a.name} (${a.from} → ${a.to})${a.type === "SECONDARY" ? "・作業者以外も可" : ""}${a.ambiguous ? "・同名重複のため指定不可" : ""}`, String(index));
              opt.disabled = a.ambiguous;
              actionSelect.appendChild(opt);
            }
            const ambiguous = info.actions.filter((a) => a.ambiguous).length;
            actionNote.textContent = !info.enabled ? "プロセス管理は無効です。" : `App ${appId}: ${info.actions.length}アクションを取得しました。${ambiguous ? `同じ遷移元の同名アクション ${ambiguous}件はREST APIで指定できません。` : "アクションを選んで実行条件を確認してください。"}`;
            panel.setStatus(actionNote.textContent, ambiguous || !info.enabled ? "warn" : "ok");
          }));
          root2.appendChild(actionNote);
          root2.appendChild(makeRow(applyActionQuery));
          root2.appendChild(makeNote("「選択アクションの対象条件を入力」は、今のクエリを置き換えます。複数アプリへ実行するときは、各アプリで同じフィールドコード・ステータス名が使われていることを確認してください。", "help"));
          options.body.appendChild(makeRow(assignee, { label: "次の作業者" }));
          root2.appendChild(makeNote("元に戻せません。条件に合うレコードのステータスを 100 件ずつ更新します（実行権限と次の作業者の可否は kintone が判定します）。"));
          const run = makeButton("ステータスを一括更新", "primary");
          run.style.width = "100%";
          run.classList.add("kus-lp__btn--danger");
          run.addEventListener("click", () => liteRunWithCancelGuidance("ステータス一括更新中…", async () => {
            await runRecordAppBatchStandalone(tgtApp.value, (appId) => runBatchProcessStandalone(
              { appId, guestId: tgtGuest.value.trim(), query: query.value.trim(), action: action.value.trim(), assignee: assignee.value.trim() || null },
              status
            ), status);
          }));
          addAction({ id: "status", label: "ステータスを一括更新", description: "条件に合うレコードのステータスを、指定したアクションで更新します。", button: run, writes: true, validate: () => requiredApps() || perAppConfirmLimitProblem(tgtApp.value, "ステータス更新") || (action.value.trim() ? "" : "実行するアクションを指定してください。") || (staleActionQuery() ? "前のアクションの対象条件が残っています。条件を入力し直すかクエリを編集してください。" : ""), summary: () => [targetSummary(), ["条件", query.value.trim() || "全件"], ["アクション", action.value.trim()], ["選択した遷移", selectedAction() ? `${selectedAction().from} → ${selectedAction().to}` : "手入力"], ["次の作業者", assignee.value.trim() || "指定なし"], ...perAppNote("アプリごとの確認", (count) => `${count}アプリそれぞれで、更新件数を示す確認ダイアログが表示されます。「キャンセル」を選んだアプリだけ更新を見送り、残りのアプリは続行します。`)] });
          root2.appendChild(options.row);
          root2.appendChild(makeRow(run));
        }
      },
      {
        id: "attach",
        label: "添付DL",
        build: (tabRoot) => {
          const root2 = tabCard(tabRoot, "添付ファイル保存");
          const options = tabOptions("attach", "添付ファイル保存");
          const query = makeInput({ placeholder: "条件 (任意)", width: "wide" });
          const fileCode = makeInput({ placeholder: "例: attached_file", width: "medium" });
          fileCode.setAttribute("aria-label", "添付フィールドコード");
          const tableCode = makeInput({ placeholder: "テーブル内の場合のみ指定", width: "medium", ariaLabel: "添付のテーブルコード" });
          const fileSelect = makeSelect([["", "添付フィールドを選択"]]);
          fileSelect.setAttribute("aria-label", "取得した添付フィールド");
          const loadFields = makeButton("添付フィールド読込", "sub");
          const fieldNote = makeNote("先頭の対象アプリのフィールド名から選べます。複数アプリへ実行するときは、各アプリで同じフィールドコードが使われていることを確認してください。");
          let loadedFields = [];
          const resetFields = () => {
            loadedFields = [];
            fileSelect.replaceChildren(new Option("添付フィールドを選択", ""));
          };
          resetMetadata.push(() => {
            resetFields();
            fieldNote.textContent = "対象アプリが変わりました。フィールドを再取得し、入力済みのコードを確認してください。";
          });
          for (const input of [fileCode, tableCode]) input.addEventListener("input", () => {
            fileSelect.value = "";
          });
          fileSelect.addEventListener("change", () => {
            if (fileSelect.value === "") return;
            const choice = loadedFields[Number(fileSelect.value)];
            if (!choice) return;
            const selected = fileSelect.value;
            fileCode.value = choice.fileFieldCode;
            tableCode.value = choice.tableFieldCode;
            notifyInput(fileCode);
            notifyInput(tableCode);
            fileSelect.value = selected;
          });
          loadFields.addEventListener("click", () => liteRun(panel, "添付フィールドを取得中…", async () => {
            const version = connectionVersion;
            const [appId] = parseRecordAppIds(tgtApp.value);
            resetFields();
            const fields = await runLoadAttachmentFieldsStandalone(
              { appId, guestId: tgtGuest.value.trim() },
              status
            );
            if (version !== connectionVersion) {
              panel.setStatus("対象アプリが変わりました。フィールドを再取得してください。", "warn");
              return;
            }
            loadedFields = fields;
            fields.forEach((field, index) => fileSelect.appendChild(new Option(
              `${field.tableFieldCode ? `${field.tableLabel}［${field.tableFieldCode}］ / ` : ""}${field.fileLabel}［${field.fileFieldCode}］`,
              String(index)
            )));
            fieldNote.textContent = `App ${appId}: 添付フィールド ${fields.length}件。${fields.length ? "名前を選ぶとコードが入力されます。" : "添付フィールドがありません。"}`;
            panel.setStatus(fieldNote.textContent, fields.length ? "ok" : "warn");
          }));
          const folderCode = makeInput({ placeholder: "任意（フォルダ名にするフィールド）", width: "medium" });
          const zipName = makeInput({ placeholder: "空欄で自動命名（添付ファイル_アプリ_日時.zip）", width: "wide" });
          const useView = makeButton("▼ 一覧から", "sub");
          useView.addEventListener("click", () => applyViewQuery(query));
          root2.appendChild(makeRow([query, useView], { label: "クエリ" }));
          root2.appendChild(makeRow([loadFields, fileSelect], { label: "名前から選択" }));
          root2.appendChild(fieldNote);
          root2.appendChild(makeRow(fileCode, { label: "ファイル" }));
          options.body.appendChild(makeRow(tableCode, { label: "テーブル" }));
          options.body.appendChild(makeRow(folderCode, { label: "フォルダ" }));
          options.body.appendChild(makeRow(zipName, { label: "ZIP名" }));
          root2.appendChild(makeNote("閲覧権限がないなどで取得できなかったファイルは、ZIP 内の download_errors.txt に記録し、完了メッセージに件数を表示します。", "help"));
          root2.appendChild(makeNote("テーブル内の添付はレコード・テーブル行ごとに保存します。manifest.json で元レコード、行ID、ファイル名、サイズ、保存先を確認できます。", "help"));
          root2.appendChild(makeNote("ZIP が約 2GB（またはファイル数が約 65,000 件）を超えるときは、レコード単位で「…_part1.zip」「…_part2.zip」のように分けて保存します。分けた内容と ZIP ごとの範囲は、各 ZIP の manifest.json に書きます。", "help"));
          const run = makeButton("添付ファイルをZIPで保存", "primary", { icon: "↓" });
          run.style.width = "100%";
          run.addEventListener("click", () => liteRun(panel, "添付ファイル取得中…", async () => {
            await runRecordAppBatchStandalone(tgtApp.value, (appId) => runAttachmentDownloadStandalone(
              {
                appId,
                guestId: tgtGuest.value.trim(),
                query: query.value.trim(),
                fileFieldCode: fileCode.value.trim(),
                tableFieldCode: tableCode.value.trim(),
                folderFieldCode: folderCode.value.trim(),
                zipName: zipNameForApp(zipName.value, appId, parseRecordAppIds(tgtApp.value).length > 1)
              },
              status
            ), status);
          }));
          addAction({ id: "attach", label: "添付ファイルを保存", description: "条件に合うレコードの添付ファイルを、ZIPで保存します。", button: run, validate: () => requiredApps() || (fileCode.value.trim() ? "" : "添付ファイルのフィールドコードを指定してください。"), summary: () => [targetSummary(), ["条件", query.value.trim() || "全件"], ["添付フィールド", [tableCode.value.trim(), fileCode.value.trim()].filter(Boolean).join(" / ")], ["フォルダ名にするフィールド", folderCode.value.trim() || "指定なし"], ["ZIP名", zipName.value.trim() || "自動命名"], ["ZIPの分割", "約 2GB またはファイル約 65,000 件を超える前に、レコード単位で「_part1」「_part2」…の ZIP に分けます。複数の ZIP を続けてダウンロードするため、ブラウザの許可確認が出たら許可してください。"], ...perAppNote("保存", (count) => `${count}アプリ分のZIPを、アプリごとに別々のファイルとして保存します。`)] });
          root2.appendChild(options.row);
          root2.appendChild(makeRow(run));
        }
      },
      {
        id: "copy",
        label: "コピー",
        build: (tabRoot) => {
          const root2 = tabCard(tabRoot, "レコードコピー");
          const srcApp = makeInput({ placeholder: "コピー元アプリID", width: "id", idInput: true });
          const srcGuest = makeInput({ placeholder: "ゲストID（任意）", width: "guest", ariaLabel: "コピー元のゲストスペースID", idInput: true });
          const query = makeInput({ placeholder: "条件 (任意)", width: "wide" });
          const useView = makeButton("▼ 一覧から", "sub");
          useView.addEventListener("click", () => applyViewQuery(query));
          root2.appendChild(makeRow([srcApp, srcGuest], { label: "コピー元" }));
          root2.appendChild(createAppSearchControl(panel, {
            guestEl: srcGuest,
            targets: [{ label: "コピー元", apply: (id, _name, guestId) => {
              srcApp.value = id;
              if (guestId && !srcGuest.value.trim()) srcGuest.value = guestId;
              notifyInput(srcApp);
            } }]
          }));
          root2.appendChild(makeRow([query, useView], { label: "クエリ" }));
          const previewBtn = makeButton("フィールド互換性を事前確認", "sub");
          const previewText = document.createElement("pre");
          previewText.setAttribute("aria-label", "コピー互換性確認結果");
          previewText.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere;max-height:260px;overflow:auto;font-size:12px";
          previewText.hidden = true;
          let copyPreviewVersion = 0;
          let copyPreviewSummary = "未実施（実行時にも除外フィールドを表示します）";
          const clearCopyPreview = () => {
            copyPreviewVersion++;
            copyPreviewSummary = "未実施（実行時にも除外フィールドを表示します）";
            previewText.textContent = "";
            previewText.hidden = true;
          };
          resetMetadata.push(clearCopyPreview);
          for (const el of [srcApp, srcGuest]) {
            el.addEventListener("input", clearCopyPreview);
            el.addEventListener("change", clearCopyPreview);
          }
          previewBtn.addEventListener("click", () => liteRun(panel, "フィールド互換性を確認中…", async () => {
            const version = copyPreviewVersion;
            const results = await runPreviewRecordCopyStandalone(
              {
                sourceAppId: srcApp.value.trim(),
                sourceGuestId: srcGuest.value.trim(),
                targetAppsText: tgtApp.value,
                targetGuestId: tgtGuest.value.trim()
              },
              status
            );
            if (version !== copyPreviewVersion) {
              panel.setStatus("コピー元または対象アプリが変わりました。もう一度確認してください。", "warn");
              return;
            }
            const warnApps = results.filter((r) => r.error || r.report && copyReportNeedsAttention(r.report)).length;
            copyPreviewSummary = `${results.length}アプリ確認済${warnApps ? `（除外・注意あり ${warnApps}アプリ）` : "（全フィールド互換）"}`;
            previewText.textContent = results.map((r) => `対象アプリ App ${r.targetAppId}
${r.error || (r.report ? formatRecordCopyPreview(r.report) : "")}`).join("\n\n");
            previewText.hidden = false;
          }));
          root2.appendChild(makeRow(previewBtn));
          root2.appendChild(previewText);
          root2.appendChild(makeNote("コピー元の条件に合うレコードを、本番の対象アプリへ新規レコードとして追加します。ファイル・システム項目・計算項目と、対象アプリに無い（または型が異なる）フィールドは除外し、そのフィールドコードを実行前に表示します。", "help"));
          const run = makeButton("レコードを対象アプリへコピー", "primary");
          run.style.width = "100%";
          run.classList.add("kus-lp__btn--danger");
          run.addEventListener("click", () => liteRunWithCancelGuidance("レコードコピー中…", async () => {
            await runRecordAppBatchStandalone(tgtApp.value, (targetAppId) => runRecordCopyStandalone(
              {
                sourceAppId: srcApp.value.trim(),
                sourceGuestId: srcGuest.value.trim(),
                targetAppId,
                targetGuestId: tgtGuest.value.trim(),
                query: query.value.trim()
              },
              status
            ), status);
          }));
          addAction({
            id: "copy",
            label: "レコードをコピー",
            description: "コピー元の条件に合うレコードを、対象アプリへ新規追加します。",
            button: run,
            writes: true,
            validate: () => requiredApps() || perAppConfirmLimitProblem(tgtApp.value, "レコードコピー") || (srcApp.value.trim() ? "" : "コピー元アプリを指定してください。"),
            summary: () => [
              ["コピー元", connectionSummary(srcApp.value.trim(), srcGuest.value.trim())],
              targetSummary(),
              ["コピー元の条件", query.value.trim() || "全件"],
              ["互換性確認", copyPreviewSummary],
              ...perAppNote("アプリごとの確認", (count) => `${count}アプリそれぞれで、コピー件数を示す確認ダイアログが表示されます。「キャンセル」を選んだアプリだけコピーを見送り、残りのアプリは続行します。`)
            ]
          });
          root2.appendChild(makeRow(run));
        }
      },
      {
        id: "backup",
        label: "バックアップ",
        build: (tabRoot) => {
          const root2 = tabCard(tabRoot, "バックアップ");
          const options = tabOptions("backup", "バックアップ");
          const query = makeInput({ placeholder: "条件 (任意・全件は空)", width: "wide" });
          const zipName = makeInput({ placeholder: "空欄で自動命名（レコードバックアップ_アプリ_日時.zip）", width: "wide" });
          const useView = makeButton("▼ 一覧から", "sub");
          useView.addEventListener("click", () => applyViewQuery(query));
          root2.appendChild(makeRow([query, useView], { label: "クエリ" }));
          options.body.appendChild(makeRow(zipName, { label: "ZIP名" }));
          const incFiles = makeCheck({ label: "添付ファイルも保存", checked: true });
          const incComments = makeCheck({ label: "コメントも保存", checked: true });
          const incSettings = makeCheck({ label: "アプリ設定も保存", checked: false });
          const optGrid = document.createElement("div");
          optGrid.className = "kus-lp__check-grid";
          optGrid.appendChild(incFiles.label);
          optGrid.appendChild(incComments.label);
          optGrid.appendChild(incSettings.label);
          options.body.appendChild(optGrid);
          const scopeBox = document.createElement("div");
          scopeBox.className = "kus-lp__chips";
          scopeBox.style.display = "none";
          const chips = SECTION_DEFS.map((d) => makeChip({ label: d.label, value: d.key, checked: ["fieldSettings", "layoutSettings", "viewSettings", "processSettings"].includes(d.key) }));
          chips.forEach((c) => scopeBox.appendChild(c.label));
          options.body.appendChild(scopeBox);
          incSettings.checkbox.addEventListener("change", () => {
            scopeBox.style.display = incSettings.checkbox.checked ? "flex" : "none";
          });
          root2.appendChild(makeNote("ZIPには records.csv / records.json と manifest.json を保存します。テーブルがある場合は tables/ に明細CSVを追加し、親レコードの $id で紐付けできます。", "help"));
          root2.appendChild(makeNote("CSVは閲覧・集計用で、CSV取込用の互換形式ではありません。Excelで数式として実行されないよう、= + - @（全角を含む）で始まる文字列の先頭に ' を付けます（数値は対象外）。", "help"));
          root2.appendChild(makeNote("添付ファイルの本体は「添付ファイルも保存」で取得します。取得できなかった添付・コメント・設定は manifest.json に記録し、完了メッセージに件数を表示します。", "help"));
          root2.appendChild(makeNote("添付が約 2GB（またはファイル数が約 65,000 件）を超えるときは、添付を「…_part1.zip」「…_part2.zip」のように分け、レコード・コメント・設定と全体の manifest.json は最後の ZIP に保存します。", "help"));
          const run = makeButton("バックアップをZIPで保存", "primary", { icon: "↓" });
          run.style.width = "100%";
          run.addEventListener("click", () => liteRun(panel, "レコードバックアップ中…", async () => {
            await runRecordAppBatchStandalone(tgtApp.value, (appId) => runRecordBackupStandalone(
              {
                appId,
                guestId: tgtGuest.value.trim(),
                query: query.value.trim(),
                zipName: zipNameForApp(zipName.value, appId, parseRecordAppIds(tgtApp.value).length > 1),
                includeFiles: incFiles.checkbox.checked,
                includeComments: incComments.checkbox.checked,
                includeAppSettings: incSettings.checkbox.checked,
                appScopes: chips.filter((c) => c.checkbox.checked).map((c) => c.checkbox.value)
              },
              status
            ), status);
          }));
          addAction({ id: "backup", label: "バックアップを保存", description: "レコード・テーブル明細と選択した関連データをZIPで保存します。", button: run, validate: () => requiredApps() || (incSettings.checkbox.checked && !chips.some((c) => c.checkbox.checked) ? "アプリ設定の保存範囲を1つ以上選ぶか、「アプリ設定も保存」を外してください。" : ""), summary: () => [targetSummary(), ["条件", query.value.trim() || "全件"], ["ZIP名", zipName.value.trim() || "自動命名"], ["保存内容", ["レコード・テーブル明細", incFiles.checkbox.checked ? "添付ファイル" : "", incComments.checkbox.checked ? "コメント" : "", incSettings.checkbox.checked ? `アプリ設定（${chips.filter((c) => c.checkbox.checked).map((c) => c.label.textContent).join("、")}）` : ""].filter(Boolean).join("、")], ...incFiles.checkbox.checked ? [["ZIPの分割", "添付が約 2GB またはファイル約 65,000 件を超える前に、レコード単位で「_part1」「_part2」…の ZIP に分けます（レコード・コメント・設定と全体の manifest.json は最後の ZIP）。複数の ZIP を続けてダウンロードするため、ブラウザの許可確認が出たら許可してください。"]] : [], ...perAppNote("保存", (count) => `${count}アプリ分のZIPを、アプリごとに別々のファイルとして保存します。`)] });
          root2.appendChild(options.row);
          root2.appendChild(makeRow(run));
        }
      }
    ]);
    tabHost.appendChild(tabs.bar);
    tabHost.appendChild(tabs.panels);
    tabs.bar.hidden = true;
    tgtGuest.setAttribute("aria-label", "対象のゲストスペースID");
    installLiteWorkflow(panel, { setup: [cardApp.card, tabHost], actions: recordActions, results: [qualityResults], resultActions: ["quality"] });
  }

  // src/entries/record-lite-entry.ts
  runOnKintonePage(mountRecordLitePanel);
})();
