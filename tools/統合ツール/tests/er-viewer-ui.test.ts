import { describe, expect, it, vi } from 'vitest';
import { runInNewContext } from 'node:vm';
import { buildHTML } from '../src/tabs/er.js';
import { buildErAppModel } from '../src/tabs/er-model.js';

function viewerScript(): string {
  const html = buildHTML([{ id: 1, name: '物件', ok: true, status: 'complete', allFields: [], relations: [] }], {
    startAppId: '1', startAppIds: ['1'], layoutName: 'dagre', fieldDensity: 'standard', source: {}
  });
  const match = html.match(/<script id="er-main" type="text\/plain">([\s\S]*?)<\/script>/);
  if (!match) throw new Error('ER viewer script was not found');
  return match[1];
}

/** `function name(` から対応する閉じ括弧までを切り出す（文字列リテラル内の括弧は数えない）。 */
function extractFunction(script: string, name: string): string {
  const start = script.indexOf(`function ${name}(`);
  if (start < 0) throw new Error(`function ${name} was not found`);
  let depth = 0;
  let quote = '';
  for (let i = script.indexOf('{', start); i < script.length; i += 1) {
    const ch = script[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') quote = ch;
    else if (ch === '{') depth += 1;
    else if (ch === '}' && --depth === 0) return script.slice(start, i + 1);
  }
  throw new Error(`function ${name} is not closed`);
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('ER viewer clipboard actions', () => {
  const script = viewerScript();

  it('builds the share URL from the current URL so blob and file pages stay valid', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const context = {
      location: { href: 'blob:https://acme.cybozu.com/5d0e-uuid#old', protocol: 'blob:', origin: 'https://acme.cybozu.com', pathname: 'https://acme.cybozu.com/5d0e-uuid' },
      navigator: { clipboard: { writeText } },
      encodeState: () => 'STATE',
      toast: vi.fn(),
      prompt: vi.fn()
    };
    runInNewContext(`${extractFunction(script, 'copyShareUrl')}; copyShareUrl();`, context);
    await flush();
    expect(writeText).toHaveBeenCalledWith('blob:https://acme.cybozu.com/5d0e-uuid#STATE');
    expect(context.toast).toHaveBeenCalledWith(expect.stringContaining('HTML保存'));
    expect(context.prompt).not.toHaveBeenCalled();
  });

  it('falls back to a manual copy prompt when the clipboard rejects', async () => {
    const context = {
      location: { href: 'file:///C:/work/er.html', protocol: 'file:' },
      navigator: { clipboard: { writeText: () => Promise.reject(new Error('denied')) } },
      encodeState: () => 'STATE',
      toast: vi.fn(),
      prompt: vi.fn()
    };
    runInNewContext(`${extractFunction(script, 'copyShareUrl')}; copyShareUrl();`, context);
    await flush();
    expect(context.prompt).toHaveBeenCalledWith(expect.any(String), 'file:///C:/work/er.html#STATE');
    expect(context.toast).not.toHaveBeenCalled();
  });

  it('tells the user when copying the export text fails', async () => {
    const context = {
      _md: { text: 'erDiagram' },
      navigator: { clipboard: { writeText: () => Promise.reject(new Error('denied')) } },
      toast: vi.fn()
    };
    runInNewContext(`${extractFunction(script, 'copyModal')}; copyModal();`, context);
    await flush();
    expect(context.toast).toHaveBeenCalledWith(expect.stringContaining('コピーに失敗'));
    expect(context.toast).not.toHaveBeenCalledWith('コピーしました！');
  });
});

describe('ER viewer dialog focus', () => {
  const script = viewerScript();

  function createDom() {
    const classes = new Map<string, Set<string>>();
    // focused は、フォーカスを移した順と、背面の扱い（setModalLayer）を呼んだ順を一緒に記録する
    const state = { active: null as any, focused: [] as string[] };
    const element = (id: string, visible = true, data: Record<string, string> = {}): any => {
      classes.set(id, new Set());
      const attributes = Object.entries(data).map(([name, value]) => ({ name, value }));
      const el: any = {
        id: Object.keys(data).length ? '' : id,
        isConnected: true,
        visible,
        textContent: '',
        attributes,
        getAttribute: (name: string) => attributes.find((attr) => attr.name === name)?.value ?? null,
        classList: {
          add: (c: string) => classes.get(id)!.add(c),
          remove: (c: string) => classes.get(id)!.delete(c),
          contains: (c: string) => classes.get(id)!.has(c)
        },
        getClientRects: () => (el.visible ? [{}] : []),
        focus: () => { state.active = el; state.focused.push(id); },
        closest: () => null
      };
      return el;
    };
    const elements: Record<string, any> = {};
    for (const id of ['modal-overlay', 'modal-title', 'modal-content', 'primary', 'menuItem', 'menuTrigger', 'body']) elements[id] = element(id);
    elements.menuItem.closest = () => ({ querySelector: () => elements.menuTrigger });
    // 詳細パネルの「編集」（描き直すと同じ操作・同じ対象の別の要素に置き換わる）と、別のアプリの「編集」
    elements.detailEdit = element('detailEdit', true, { 'data-app': '113', 'data-action': 'edit-app' });
    elements.redrawnEdit = element('redrawnEdit', true, { 'data-app': '113', 'data-action': 'edit-app' });
    elements.otherEdit = element('otherEdit', true, { 'data-app': '7', 'data-action': 'edit-app' });
    const actionButtons = [elements.otherEdit, elements.redrawnEdit];
    const document = {
      body: elements.body,
      get activeElement() { return state.active; },
      getElementById: (id: string) => elements[id],
      querySelector: (selector: string) => (selector === '#modal .actions .primary' ? elements.primary : null),
      querySelectorAll: (selector: string) => (selector === '[data-action]' ? actionButtons : [])
    };
    return { document, elements, state };
  }

  function load(dom: ReturnType<typeof createDom>) {
    const source = [
      'let _md={text:"",filename:""};',
      'let modalReturnFocus=null;',
      extractFunction(script, 'rememberDialogFocus'),
      extractFunction(script, 'restoreDialogFocus'),
      extractFunction(script, 'sameControlAs'),
      extractFunction(script, 'openModal'),
      extractFunction(script, 'closeModal')
    ].join('\n');
    const context: any = {
      document: dom.document,
      setModalLayer: (name: string, open: boolean) => { dom.state.focused.push(`layer:${name}:${open}`); }
    };
    runInNewContext(source, context);
    return context;
  }

  it('moves focus into the export dialog and returns it to the menu button on close', () => {
    const dom = createDom();
    const context = load(dom);
    dom.state.active = dom.elements.menuItem;
    context.openModal('Mermaid', 'erDiagram', 'er.mmd');
    expect(dom.state.active).toBe(dom.elements.primary);
    // メニューを閉じると項目は表示されなくなる
    dom.elements.menuItem.visible = false;
    context.closeModal();
    expect(dom.state.active).toBe(dom.elements.menuTrigger);
    // 開くときは背面を外してから中へ移し、閉じるときは背面を戻してから開いた場所へ戻す（inert のままでは戻せない）
    expect(dom.state.focused).toEqual(['layer:modal:true', 'primary', 'layer:modal:false', 'menuTrigger']);
  });

  it('returns focus to the redrawn button with the same action and target when the opener was replaced', () => {
    const dom = createDom();
    const context = load(dom);
    dom.state.active = dom.elements.detailEdit;
    context.openModal('Mermaid', 'erDiagram', 'er.mmd');
    // 保存すると詳細パネルが描き直され、開いたボタンは文書から外れる
    dom.elements.detailEdit.isConnected = false;
    context.closeModal();
    expect(dom.state.active).toBe(dom.elements.redrawnEdit);
  });

  it('does not steal focus when closeModal runs while no dialog is open', () => {
    const dom = createDom();
    const context = load(dom);
    dom.state.active = dom.elements.menuTrigger;
    context.closeModal();
    expect(dom.state.focused).toEqual(['layer:modal:false']);
  });
});

describe('ER viewer navigation to unresolved targets', () => {
  const script = viewerScript();

  function createGraph(nodes: Record<string, { ghost?: boolean; hidden?: boolean }>) {
    const calls = { animated: [] as string[], selected: [] as string[], ghostDetail: [] as string[], appDetail: [] as string[] };
    const element = (id: string) => {
      const info = nodes[id];
      return {
        length: info ? 1 : 0,
        id: () => id,
        hasClass: (name: string) => name === 'app-manual-hidden' && !!info?.hidden,
        data: (key: string) => (key === 'isGhost' ? !!info?.ghost : undefined),
        select: () => calls.selected.push(id)
      };
    };
    const cy = {
      getElementById: (id: string) => element(id),
      animate: (options: any) => calls.animated.push(options.center.eles.id()),
      zoom: () => 0.4
    };
    const context: any = {
      cy,
      appMap: new Map([[1, { id: 1 }]]),
      focusMode: false,
      renderAppDetail: (app: any) => calls.appDetail.push(String(app.id)),
      renderGhostDetail: (node: any) => calls.ghostDetail.push(node.id()),
      applyFocusToNode: () => undefined
    };
    runInNewContext(extractFunction(script, 'focusApp'), context);
    return { context, calls };
  }

  it('moves to the unresolved-target node when the app was not fetched', () => {
    const { context, calls } = createGraph({ a1: {}, g5: { ghost: true } });
    context.focusApp(5);
    expect(calls.animated).toEqual(['g5']);
    expect(calls.selected).toEqual(['g5']);
    expect(calls.ghostDetail).toEqual(['g5']);
    expect(calls.appDetail).toEqual([]);
  });

  it('still prefers the fetched app node and ignores ids that exist nowhere', () => {
    const { context, calls } = createGraph({ a1: {}, g5: { ghost: true } });
    context.focusApp(1);
    expect(calls.animated).toEqual(['a1']);
    expect(calls.appDetail).toEqual(['1']);
    context.focusApp(99);
    expect(calls.animated).toEqual(['a1']);
  });
});

describe('ER viewer manual fields', () => {
  const fetched = buildErAppModel({
    appId: 3,
    fieldsResponse: { properties: { title: { code: 'title', label: '件名', type: 'SINGLE_LINE_TEXT' } } },
    appInfoResponse: { name: '案件' },
    actionsResponse: { actions: {} }
  });
  const html = buildHTML([fetched], { startAppIds: ['3'], layoutName: 'dagre', fieldDensity: 'standard', source: {} });
  const script = html.match(/<script id="er-main" type="text\/plain">([\s\S]*?)<\/script>/)![1];
  const embeddedApp = () => JSON.parse(script.match(/^const APPS = (.*);$/m)![1])[0];

  it('adds a field to an app read from kintone, which the HTML embeds with allFields only', () => {
    const app = embeddedApp();
    expect(app).not.toHaveProperty('fields');
    const context: any = { app };
    runInNewContext(`${extractFunction(script, 'applyManualFieldData')}; applyManualFieldData(app, { code: 'manual_1', label: '承認', required: true });`, context);
    expect(context.app.allFields.map((f: any) => f.code)).toEqual(['title', 'manual_1']);
    expect(context.app.totalFieldCount).toBe(2);
    expect(context.app.requiredCount).toBe(1);
  });

  it('keeps both field lists of a manually added app in step', () => {
    const context: any = { app: { id: -1, fields: [], allFields: [] } };
    runInNewContext(`${extractFunction(script, 'applyManualFieldData')}; applyManualFieldData(app, { code: 'manual_2', label: 'メモ' });`, context);
    expect(context.app.fields.map((f: any) => f.code)).toEqual(['manual_2']);
    expect(context.app.allFields.map((f: any) => f.code)).toEqual(['manual_2']);
  });
});
