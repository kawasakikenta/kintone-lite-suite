'use strict';

// フィールド追加（tools/フィールド追加.js）の通し検証のシナリオ。field-jsconfig-explore.cjs から読み込まれる。
const assert = require('node:assert/strict');

module.exports = function (scenario, c) {
  const { page, button, radio, label, idle, statusText, statusTone, panelText, stage, shot, snapshot, appState, reset, assertNoViolations, noOverflow, chooseAction, toSetup, dialogs, finding, ok, world } = c;
  const fieldBox = () => page.getByRole('textbox', { name: '反映するフィールド定義JSON', exact: true });
  const lookupBox = () => page.getByRole('textbox', { name: '参照アプリID変換JSON', exact: true });
  const openAdvanced = async () => { await button('詳細設定…').click(); assert.equal(await page.locator('dialog[open]').count(), 1); };
  const closeAdvanced = async () => { await page.getByRole('button', { name: '詳細設定を閉じる', exact: true }).click(); };
  const codesOf = fields => Object.keys(fields).filter(code => !['record_no', 'creator', 'created', 'modifier', 'updated'].includes(code));
  const allCodes = fields => { const out = []; for (const [code, def] of Object.entries(fields)) { out.push(code); if (def.type === 'SUBTABLE') out.push(...Object.keys(def.fields)); } return out; };
  const fieldsOf = (snap, id, guest = '') => appState(snap, id, guest).preview.fields;

  /** 「反映元からフィールドを選んでマージ」で、反映元 #src のフィールドを選んで JSON に入れる。 */
  async function pickFromSource(src, codes, { guest = '' } = {}) {
    await toSetup();
    await label('反映元アプリID').fill(src);
    await label('反映元ゲストスペースID').fill(guest);
    await openAdvanced();
    await button('反映元フィールド一覧を取得').click();
    await page.getByRole('checkbox', { name: new RegExp(`^${codes[0]}( |$)`) }).waitFor({ timeout: 20000 });
    for (const code of codes) await page.getByRole('checkbox', { name: new RegExp(`^${code}( |$)`) }).check();
    await button('選択したフィールドを JSON に挿入（マージ）').click();
    await closeAdvanced();
  }
  async function fieldApply(target, { guest = '', overwrite = false, lookupMap = '' } = {}) {
    await toSetup();
    await chooseAction('反映先プレビューへ反映');
    await label('反映先アプリID').fill(target);
    await label('反映先ゲストスペースID').fill(guest);
    await openAdvanced();
    const box = page.getByRole('checkbox', { name: '既存フィールドを上書き更新', exact: true });
    if (overwrite) await box.check(); else await box.uncheck();
    await lookupBox().fill(lookupMap);
    await closeAdvanced();
    await button('内容を確認する').click();
  }
  const fieldRun = async () => { await button('反映先プレビューへ反映').click(); await idle(); };
  const tableRows = () => page.locator('.kus-lp__apptable tbody tr');
  async function fieldMulti(targets, opts = {}) {
    await toSetup();
    await chooseAction('複数の反映先プレビューへ反映');
    const first = page.locator('.kus-lp__apptable input[aria-label="アプリID"]:visible').first();
    await first.fill(targets.map(item => (typeof item === 'string' ? item : item.app)).join(','));
    await first.dispatchEvent('change');
    for (const [index, item] of targets.entries()) {
      if (typeof item === 'object' && item.guest) await tableRows().nth(index).locator('input[aria-label="ゲストスペースID"]').fill(item.guest);
    }
    await openAdvanced();
    const box = page.getByRole('checkbox', { name: '既存フィールドを上書き更新', exact: true });
    if (opts.overwrite) await box.check(); else await box.uncheck();
    await lookupBox().fill(opts.lookupMap || '');
    await closeAdvanced();
    await button('内容を確認する').click();
  }
  const fieldRunMulti = async () => { await button('複数の反映先プレビューへ反映').click(); await idle(); };

  scenario('フィールド追加: 比較元から選んで追加（ルックアップの参照先変換・テーブル・関連レコード一覧・計算を含む）', async () => {
    await reset('field');
    // 反映先 #202 には「顧客名」「金額」しかない。計算の参照先・コピー先・テーブルの中も合わせて選ぶ。
    await pickFromSource('101', ['cust_name', 'cust_tel', 'customer_code', 'tax_rate', 'shipping', 'total', 'items', 'rel', 'priority', 'tags']);
    const json = JSON.parse(await fieldBox().inputValue());
    assert.deepEqual(Object.keys(json.properties).sort(), ['cust_name', 'cust_tel', 'customer_code', 'items', 'priority', 'rel', 'shipping', 'tags', 'tax_rate', 'total']);
    ok('反映元から選んだフィールドが JSON に入る');
    await fieldApply('202', { lookupMap: '{"301":"302"}' });
    const review = await stage(1).innerText();
    assert.match(review, /フィールド[\s\S]*10 件/);
    assert.match(review, /参照先変換[\s\S]*301/);
    await shot('field-pick-review');
    await fieldRun();
    const text = dialogs[0];
    assert.match(text, /追加 10件 \/ 更新 0件 \/ スキップ 0件 \/ 参照先AppID変換 3件/);
    const snap = await assertNoViolations('フィールド 比較元から追加', { allowedWrites: ['/202'] });
    assert.equal(snap.writes.length, 1);
    assert.equal(snap.writes[0].method, 'POST');
    assert.equal(snap.writes[0].url, '/k/v1/preview/app/form/fields.json');
    assert.equal(snap.writes[0].body.revision, '4');
    const sent = snap.writes[0].body.properties;
    // 確認画面の件数と実際の送信内容が一致する
    assert.equal(Object.keys(sent).length, 10);
    assert.equal(sent.customer_code.lookup.relatedApp.app, '302', 'ルックアップの参照先を変換');
    assert.equal(sent.items.fields.item_code.lookup.relatedApp.app, '302', 'テーブルの中のルックアップも変換');
    assert.equal(sent.rel.referenceTable.relatedApp.app, '302', '関連レコード一覧の参照先も変換');
    assert.equal(sent.customer_code.lookup.relatedApp.code, undefined, '変換したらアプリコードは外す');
    assert.ok(!('id' in sent.items.fields.qty), 'サブテーブルの新規行に id を含めない');
    const after = fieldsOf(snap, '202');
    assert.ok(after.total && after.items.fields.subtotal && after.rel, '追加された');
    assert.match(await statusText(), /^反映先プレビューへフィールドを反映しました（追加 10件/);
    ok('比較元から追加（参照先変換を含む）');
  });

  scenario('フィールド追加: 全角数字で書いた参照先変換も、半角と同じに変換して反映する', async () => {
    await reset('field');
    await pickFromSource('101', ['cust_name', 'cust_tel', 'customer_code', 'tax_rate', 'shipping', 'total', 'items', 'rel', 'priority', 'tags']);
    // 日本語入力のまま入れた変換。以前は変換されないまま（参照先 #301 のまま）反映していた
    await fieldApply('202', { lookupMap: '{"３０１":"３０２"}' });
    await fieldRun();
    assert.match(dialogs[0] || '', /参照先AppID変換 3件/, '全角数字の変換も件数に数える');
    const snap = await assertNoViolations('フィールド 全角の参照先変換', { allowedWrites: ['/202'] });
    assert.equal(snap.writes.length, 1);
    const sent = snap.writes[0].body.properties;
    assert.equal(sent.customer_code.lookup.relatedApp.app, '302', 'ルックアップの参照先を変換');
    assert.equal(sent.items.fields.item_code.lookup.relatedApp.app, '302', 'テーブルの中のルックアップも変換');
    assert.equal(sent.rel.referenceTable.relatedApp.app, '302', '関連レコード一覧の参照先も変換');
    ok('全角数字の参照先変換も半角と同じに変換する');
  });

  scenario('フィールド追加: 選んだフィールドが参照するほかのフィールドが無いとき（計算・ルックアップのコピー先）は、最終確認で足りないコードを示す', async () => {
    await reset('field');
    // 計算 total は amount / tax_rate / shipping を、ルックアップ customer_code は cust_name / cust_tel を参照する。#202 には amount しかない。
    await pickFromSource('101', ['total', 'customer_code']);
    await fieldApply('202');
    // 「いいえ」を選べば何も書き込まない
    c.setPolicy('dismiss');
    await fieldRun();
    let snap = await assertNoViolations('フィールド 参照先が無い（いいえ）', { allowedWrites: [] });
    const confirmText = dialogs[0] || '';
    assert.match(confirmText, /反映後のフォームに無いフィールドを参照しています/);
    assert.match(confirmText, /・total（計算式）: tax_rate、shipping/, '計算式の参照先は、反映先にある amount を除いて示す');
    assert.match(confirmText, /・customer_code（ルックアップのコピー先）: cust_name、cust_tel/);
    assert.equal(snap.writes.length, 0, '「いいえ」なら書き込まない');
    ok('参照先が無いフィールドを最終確認で示す');
    // 利用者が続けるなら、kintone の判断に任せる（拒否されれば何も追加されない）
    c.setPolicy('accept');
    dialogs.length = 0;
    await toSetup();
    await button('内容を確認する').click();
    await fieldRun();
    snap = await assertNoViolations('フィールド 参照先が無い（はい）', { allowedWrites: ['/202'] });
    assert.deepEqual(Object.keys(fieldsOf(snap, '202')).filter(code => ['total', 'customer_code'].includes(code)), [], 'kintone に拒否され何も追加されない');
    assert.equal(await statusTone(), 'err');
    // kintone が受け付けなかったフィールドと設定を、キー（properties.total.expression）ではなく言葉でステータスに示す
    const rejected = await statusText();
    assert.match(rejected, /フィールド「total」の計算式: 計算式で使われているフィールド「(tax_rate|shipping)」が見つかりません。|フィールド「customer_code」のルックアップ設定・ほかのフィールドのコピー: コピー先フィールド「cust_(name|tel)」が見つかりません。/, rejected);
    assert.doesNotMatch(rejected, /properties\.|\[API\]|payload=/, rejected);
    // 参照先も一緒に選べば、確認画面に警告は出ず、反映できる
    dialogs.length = 0;
    await pickFromSource('101', ['total', 'customer_code', 'tax_rate', 'shipping', 'cust_name', 'cust_tel']);
    await fieldApply('202');
    await fieldRun();
    assert.doesNotMatch(dialogs[0], /反映後のフォームに無いフィールドを参照/);
    snap = await assertNoViolations('フィールド 参照先も選ぶ', { allowedWrites: ['/202'] });
    assert.ok(fieldsOf(snap, '202').total && fieldsOf(snap, '202').customer_code, '追加された');
    ok('参照先のフィールドも選べば警告なしで反映できる');
  });

  scenario('フィールド追加: 一括整備（プレフィックスを付けて既存フィールドのコードを変更する）', async () => {
    await reset('field');
    await toSetup();
    await label('反映先アプリID').fill('206');
    await openAdvanced();
    await page.getByPlaceholder('例: dev_', { exact: true }).fill('dev_');
    await page.getByRole('button', { name: 'リネーム結果を JSON にセット', exact: true }).click();
    await idle();
    await closeAdvanced();
    const json = JSON.parse(await fieldBox().inputValue());
    const keys = Object.keys(json.properties);
    assert.ok(keys.includes('amount') && json.properties.amount.code === 'dev_amount', 'キーは変更前、code は変更後');
    assert.ok(!keys.includes('record_no'), 'システムフィールドは対象外');
    assert.ok(json.properties.items.fields.qty.code === 'dev_qty', 'テーブルの中も変える');
    // 参照している式・コピー先も新しいコードに合っているか
    const expr = json.properties.total.expression;
    const lookupMappings = json.properties.customer_code.lookup.fieldMappings.map(item => item.field);
    const refCond = json.properties.rel.referenceTable.condition.field;
    const subExpr = json.properties.items.fields.subtotal.expression;
    await fieldApply('206', { overwrite: true });
    await fieldRun();
    const snap = await assertNoViolations('フィールド 一括整備', { allowedWrites: ['/206'] });
    const status = await statusText();
    c.__rename = { expr, lookupMappings, refCond, subExpr, status, ok: snap.writes.every(write => !write.rejected) };
    assert.ok(c.__rename.ok, `kintone に拒否された: ${snap.writes.map(write => write.error).join(' / ')}`);
    // 計算式・ルックアップのコピー先・関連レコード一覧の条件も新しいコードに合わせて書き換える
    assert.equal(expr, 'dev_amount * (1 + dev_tax_rate / 100) + dev_shipping');
    assert.deepEqual(lookupMappings, ['dev_cust_name', 'dev_cust_tel']);
    assert.equal(refCond, 'dev_customer_code');
    assert.equal(subExpr, 'dev_qty * dev_unit_price');
    assert.doesNotMatch(dialogs[0], /反映後のフォームに無いフィールドを参照/, '整備した JSON は参照が合っているので警告しない');
    const after = fieldsOf(snap, '206');
    assert.ok(after.dev_amount && !after.amount, 'コードが変わった');
    assert.equal(snap.writes.filter(write => write.method === 'POST').length, 0, '既存フィールドのコード変更は追加として送らない');
    ok('一括整備（プレフィックス付与）で既存フィールドのコードを変更できる');
  });

  scenario('フィールド追加: 一括整備で書き換えるフィールドが無いときは JSON を変えず、出力形式に合った案内を出す', async () => {
    await reset('field');
    await toSetup();
    await label('反映先アプリID').fill('206');
    const typed = '{"properties":{"memo":{"type":"MULTI_LINE_TEXT","code":"memo","label":"メモ"}}}';
    await fieldBox().fill(typed);
    await openAdvanced();
    // 除去: 「dev_」で始まるコードが無い → 入力済みの JSON を空の結果で置き換えない
    await page.getByPlaceholder('例: dev_', { exact: true }).fill('dev_');
    await page.getByRole('checkbox', { name: '付与ではなく除去する', exact: true }).check();
    await button('リネーム結果を JSON にセット').click();
    await idle();
    assert.equal(await fieldBox().inputValue(), typed, '書き換えるフィールドが無いときは、入力済みの JSON を変えない');
    assert.equal(await statusTone(), 'warn');
    assert.match(await statusText(), /書き換えるフィールドがありません[\s\S]*「dev_」で始まるフィールドコードがありません/);
    // 新規追加用: 既存フィールドの上書きではなく、新しいコードのフィールドとして追加する案内
    await page.getByRole('checkbox', { name: '付与ではなく除去する', exact: true }).uncheck();
    await page.getByRole('combobox', { name: 'リネーム出力形式', exact: true }).selectOption('new-keys');
    await button('リネーム結果を JSON にセット').click();
    await idle();
    const json = JSON.parse(await fieldBox().inputValue());
    assert.ok(json.properties.dev_amount && json.properties.dev_amount.code === 'dev_amount', '新規追加用はキーも code も新しいコード');
    assert.equal(await statusTone(), 'ok');
    assert.match(await statusText(), /新しいコードのフィールドとして追加/);
    assert.doesNotMatch(await statusText(), /上書き更新/, '新規追加用では上書き更新を案内しない');
    assert.equal(await page.getByRole('checkbox', { name: '既存フィールドを上書き更新', exact: true }).isChecked(), false, '新規追加用では上書き更新をオンにしない');
    // コード変更用: 上書き更新を自動でオンにしたことを示す
    await page.getByRole('combobox', { name: 'リネーム出力形式', exact: true }).selectOption('put-rename');
    await button('リネーム結果を JSON にセット').click();
    await idle();
    assert.equal(await page.getByRole('checkbox', { name: '既存フィールドを上書き更新', exact: true }).isChecked(), true);
    assert.match(await statusText(), /「既存フィールドを上書き更新」をオンにしました/);
    await closeAdvanced();
    await assertNoViolations('フィールド 一括整備（書き換えなし・出力形式）', { allowedWrites: [] });
    ok('一括整備: 書き換えるフィールドが無いときは JSON を変えずに理由を示し、新規追加用・コード変更用で案内を分ける');
  });

  scenario('フィールド追加: 既存フィールドの上書き更新と、種類の違い・コード重複', async () => {
    await reset('field');
    await toSetup();
    await label('反映元アプリID').fill('101');
    await button('反映元から読込').click();
    await idle();
    const loaded = JSON.parse(await fieldBox().inputValue());
    assert.ok(Object.keys(loaded.properties).length >= 60, `業務アプリ相当のフィールド数: ${Object.keys(loaded.properties).length}`);
    ok('反映元の全フィールド（60 以上）を JSON に読み込む');
    // 全フィールドを #201（一部だけある）へ。上書きなし: 既存はスキップ。
    await fieldApply('201');
    const review = await stage(1).innerText();
    assert.match(review, /既存フィールドはスキップ/);
    await fieldRun();
    let snap = await assertNoViolations('フィールド 全フィールド', { allowedWrites: ['/201'] });
    const dialog = dialogs[0];
    const added = /追加 (\d+)件 \/ 更新 (\d+)件 \/ スキップ (\d+)件/.exec(dialog);
    assert.ok(added, dialog);
    const post = snap.writes.find(write => write.method === 'POST');
    assert.equal(Object.keys(post.body.properties).length, Number(added[1]), '確認画面の追加件数と送信内容が一致する');
    assert.equal(snap.writes.filter(write => write.rejected).length, 0, `kintone に拒否された: ${snap.writes.map(write => write.error).join(' / ')}`);
    assert.ok(!post.body.properties.record_no, 'システムフィールドは送らない');
    ok('全フィールドの追加（既存はスキップ）');
    // 上書き更新: memo の種類が違う（SINGLE_LINE_TEXT と MULTI_LINE_TEXT）→ 何も書き込まずに止まる
    dialogs.length = 0;
    await fieldApply('201', { overwrite: true });
    await fieldRun();
    snap = await snapshot();
    const status = await statusText();
    assert.match(status, /memo.*type が一致しません|type が一致しません/);
    assert.equal(snap.writes.length, 1, '種類が違うときは書き込まない（前回の追加だけ）');
    assert.equal(dialogs.length, 0, '確認ダイアログまで進まない');
    ok('種類が違う既存フィールドの上書きは書き込む前に止める');
  });

  scenario('フィールド追加: 複数の反映先（成功・競合・失敗・存在しないアプリ・ゲストスペース）', async () => {
    await reset('field', world({ failWrites: { '/205/app/form/fields.json': { code: 'GAIA_CO02', message: '指定したrevisionは最新ではありません。他のユーザーによってアプリの設定が更新されています。' } } }));
    await toSetup();
    await chooseAction('複数の反映先プレビューへ反映');
    await label('反映元アプリID').fill('101');
    await openAdvanced();
    await button('反映元フィールド一覧を取得').click();
    await page.getByRole('checkbox', { name: /^priority( |$)/ }).waitFor({ timeout: 20000 });
    await page.getByRole('checkbox', { name: /^priority( |$)/ }).check();
    await page.getByRole('checkbox', { name: /^tags( |$)/ }).check();
    await page.getByRole('checkbox', { name: /^memo( |$)/ }).check();
    await button('選択したフィールドを JSON に挿入（マージ）').click();
    await closeAdvanced();
    await fieldMulti(['202', '204', '205', '201', '999', { app: '401', guest: '7' }], { overwrite: true });
    await shot('field-multi-review');
    await fieldRunMulti();
    const text = dialogs[0];
    assert.equal(dialogs.length, 1, '最終確認は 1 回');
    const snap = await assertNoViolations('フィールド 複数の反映先', { allowedWrites: ['/202', '/204', '/205', '/201', '7/401'] });
    const result = await panelText();
    for (const [app, expected] of [['202', '成功'], ['204', '成功'], ['205', '競合'], ['201', '失敗'], ['999', '失敗'], ['401', '成功']]) {
      const line = result.split('\n').find(row => new RegExp(`App ${app}\\b`).test(row) && !/反映先:/.test(row));
      assert.ok(line && new RegExp(expected).test(line), `App ${app}: ${expected} / ${line}`);
    }
    assert.equal(fieldsOf(snap, '202').priority.type, 'RADIO_BUTTON');
    assert.ok(!fieldsOf(snap, '205').priority, '競合した反映先は変えない');
    assert.ok(!fieldsOf(snap, '201').priority, '事前確認で止まった反映先は書き込まない（memo の種類が違う）');
    assert.equal(fieldsOf(snap, '401', '7').tags.type, 'CHECK_BOX');
    assert.equal(await statusTone(), 'warn');
    ok('成功・競合・失敗・存在しないアプリ・ゲストスペースが混在しても残りを続ける');
    await shot('field-multi-result');
  });

  // 応答が届かなかった追加（kintone では反映済み）を同じ revision で送り直すと、進んだ revision と食い違って「revision 競合」と表示していた。
  scenario('フィールド追加: 応答が届かなかった追加は送り直さず、反映されたか分からないと示す（複数の反映先では残りを続ける）', async () => {
    await reset('field', world({ loseWrites: { '/202/app/form/fields.json': { commit: true, method: 'POST', times: 1 } } }));
    await pickFromSource('101', ['priority', 'tags']);
    await fieldApply('202');
    await fieldRun();
    let snap = await assertNoViolations('フィールド 応答が届かなかった追加', { allowedWrites: ['/202'] });
    assert.equal(snap.writes.length, 1, '同じ revision で送り直さない');
    assert.equal(snap.writes[0].lost, 'after-commit');
    assert.ok(fieldsOf(snap, '202').priority && fieldsOf(snap, '202').tags, 'kintone では追加されている');
    let text = await statusText();
    assert.match(text, /フィールド追加の書き込みは、応答が届かなかったため[\s\S]*反映されたか分かりません/, text);
    assert.match(text, /フォームの設定を開き、追加するフィールドがあるか確認/);
    assert.doesNotMatch(text, /revision 競合|^エラー/, '競合・失敗と言い切らない');
    assert.equal(await statusTone(), 'warn', '反映されたか分からない結果は警告の色');
    await shot('field-lost-response');

    // 複数の反映先: 応答が届かなかった反映先だけを「反映されたか不明」にして、残りを続ける
    await reset('field', world({ loseWrites: { '/204/app/form/fields.json': { commit: true, kind: 'bad-gateway', method: 'POST', times: 1 } } }));
    await toSetup();
    await label('反映元アプリID').fill('101');
    await openAdvanced();
    await button('反映元フィールド一覧を取得').click();
    await page.getByRole('checkbox', { name: /^priority( |$)/ }).waitFor({ timeout: 20000 });
    await page.getByRole('checkbox', { name: /^priority( |$)/ }).check();
    await button('選択したフィールドを JSON に挿入（マージ）').click();
    await closeAdvanced();
    await fieldMulti(['202', '204', '205']);
    await fieldRunMulti();
    snap = await assertNoViolations('フィールド 複数の反映先で応答が届かなかった', { allowedWrites: ['/202', '/204', '/205'] });
    assert.equal(snap.writes.filter(write => write.appKey === '/204').length, 1, '応答が届かなかった反映先へ送り直さない');
    const result = await panelText();
    for (const [app, expected] of [['202', '成功'], ['204', '反映されたか不明'], ['205', '成功']]) {
      // 反映先ごとの行（[結果] App …）を見る（見出しの行にも最初の問題の App が入るため）
      const line = result.split('\n').find(row => row.startsWith('[') && new RegExp(`App ${app}\\b`).test(row));
      assert.ok(line && new RegExp(expected).test(line), `App ${app}: ${expected} / ${line}`);
    }
    text = await statusText();
    assert.match(text, /反映されたか分からない 1 件/);
    assert.doesNotMatch(text, /競合/);
    assert.equal(await statusTone(), 'warn');
    ok('応答が届かなかった追加は、競合と取り違えず「反映されたか分からない」と確かめ方を示す');
  });

  // kintone の入力エラー（CB_VA01）は、受け付けなかった項目ごとの文（errors）を返す。以前はステータスに「入力内容が正しくありません。」だけが出て、
  // どのフィールドのどの設定かは、ログのキー（properties.priority.defaultValue など）を読むしかなかった。複数の反映先では 1 行目しか出なかった。
  const INPUT_ERRORS = {
    'properties.priority.defaultValue': { messages: ['初期値「至急」は選択肢にありません。'] },
    'properties.priority.options.至急.index': { messages: ['indexが重複しています。'] },
    'properties[tags].options': { messages: ['選択肢を1つ以上指定してください。'] },
    'properties.items.fields.qty.maxValue': { messages: ['最大値は最小値以上にしてください。'] },
    'properties.customer_code.lookup.relatedApp.app': { messages: ['参照するアプリには、このアプリ自身を指定できません。'] }
  };
  const INPUT_ERROR_LINES = [
    'フィールド「priority」の初期値: 初期値「至急」は選択肢にありません。',
    'フィールド「priority」の選択肢「至急」の並び順: indexが重複しています。',
    'フィールド「tags」の選択肢: 選択肢を1つ以上指定してください。',
    'テーブル「items」のフィールド「qty」の数値の制限（最大）: 最大値は最小値以上にしてください。',
    'フィールド「customer_code」のルックアップ設定・参照するアプリID: 参照するアプリには、このアプリ自身を指定できません。'
  ];
  const resultLog = () => page.locator('.kus-lp__result').innerText();
  scenario('フィールド追加: kintone の入力エラーは、どのフィールドの何が悪いかを画面に示す（先頭 3 件とほか N 件・ログに全件）', async () => {
    const inputError = { code: 'CB_VA01', message: '入力内容が正しくありません。', errors: INPUT_ERRORS };
    await reset('field', world({ failWrites: { '/202/app/form/fields.json': inputError } }));
    await pickFromSource('101', ['priority', 'tags', 'items', 'customer_code']);
    await fieldApply('202');
    await fieldRun();
    await assertNoViolations('フィールド 入力エラー', { allowedWrites: ['/202'] });
    const status = await statusText();
    assert.equal(await statusTone(), 'err');
    assert.match(status, /^エラー: 入力内容が正しくありません。/, status);
    for (const line of INPUT_ERROR_LINES.slice(0, 3)) assert.ok(status.includes(line), `ステータスに先頭 3 件: ${line}\n${status}`);
    assert.match(status, /ほか 2 件/, status);
    assert.ok(!status.includes(INPUT_ERROR_LINES[3]), '4 件目以降はステータスに出さない');
    assert.doesNotMatch(status, /properties[.[]|\[API\]|payload=/, `キー・通信情報をステータスに出さない: ${status}`);
    const log = await resultLog();
    for (const line of INPUT_ERROR_LINES) assert.ok(log.includes(line), `ログには全件: ${line}\n${log}`);
    assert.doesNotMatch(log, /properties\.priority\.defaultValue:/, 'ログもキーのままにしない');
    await shot('field-input-error-1440');
    await page.setViewportSize({ width: 390, height: 844 });
    await noOverflow('フィールド 入力エラー 390');
    // 下の状態欄は 2 行の高さでスクロールする。実行結果の欄（状態の全文）の末尾を見せて撮る
    await stage(2).locator('.kus-wf-notice').evaluate(element => element.scrollIntoView({ block: 'end' }));
    await shot('field-input-error-390');
    await page.setViewportSize({ width: 1440, height: 1000 });
    ok('入力エラーは、フィールドと設定の名前で先頭 3 件と「ほか 2 件」をステータスに、全件をログに示す');

    // 複数の反映先: 失敗した反映先の行に先頭 3 件と「ほか N 件」、ログ（結果欄）の末尾に全件
    await reset('field', world({ failWrites: { '/204/app/form/fields.json': inputError } }));
    await pickFromSource('101', ['priority', 'tags']);
    await fieldMulti(['202', '204']);
    await fieldRunMulti();
    await assertNoViolations('フィールド 複数の反映先の入力エラー', { allowedWrites: ['/202', '/204'] });
    const result = await resultLog();
    const row = result.split('\n').find(line => line.startsWith('[失敗]') && /App 204\b/.test(line)) || '';
    for (const line of INPUT_ERROR_LINES.slice(0, 3)) assert.ok(row.includes(line), `失敗した反映先の行に先頭 3 件: ${line}\n${row}`);
    assert.match(row, /ほか 2 件/, row);
    for (const line of INPUT_ERROR_LINES) assert.ok(result.includes(line), `結果欄には全件: ${line}\n${result}`);
    assert.doesNotMatch(result, /properties[.[]|\[API\]/, result);
    const headline = await statusText();
    assert.match(headline, /2 件中 1 件を反映しました[\s\S]*失敗 1 件[\s\S]*フィールド「priority」の初期値/, headline);
    await shot('field-input-error-multi-1440');
    await page.setViewportSize({ width: 390, height: 844 });
    await noOverflow('フィールド 複数の反映先の入力エラー 390');
    await page.setViewportSize({ width: 1440, height: 1000 });
    ok('複数の反映先でも、失敗した反映先の行にフィールドと設定の名前を示し、結果欄に全件を残す');
  });

  scenario('フィールド追加: 複数の反映先で中止すると、残りは未実行になる', async () => {
    await reset('field');
    await toSetup();
    await label('反映元アプリID').fill('101');
    await openAdvanced();
    await button('反映元フィールド一覧を取得').click();
    await page.getByRole('checkbox', { name: /^priority( |$)/ }).waitFor({ timeout: 20000 });
    await page.getByRole('checkbox', { name: /^priority( |$)/ }).check();
    await button('選択したフィールドを JSON に挿入（マージ）').click();
    await closeAdvanced();
    await fieldMulti(['202', '204', '205']);
    await page.evaluate(() => { window.__k.holdWrites = true; });
    await button('複数の反映先プレビューへ反映').click();
    await page.waitForFunction(() => window.__k.heldWrites > 0, null, { timeout: 20000 });
    await page.getByRole('button', { name: '処理を中止', exact: true }).click();
    await page.evaluate(() => window.__k.release());
    await idle();
    const snap = await assertNoViolations('フィールド 中止', { allowedWrites: ['/202', '/204', '/205'] });
    const result = await panelText();
    assert.match(result, /未実行（中止）/);
    assert.equal(snap.writes.length, 1, '中止後は次の反映先へ書き込まない');
    ok('中止すると残りは未実行（中止）');
  });

  scenario('フィールド追加: 二重クリックと入力の誤り', async () => {
    await reset('field');
    await pickFromSource('101', ['priority']);
    await fieldApply('202');
    await button('反映先プレビューへ反映').evaluate(b => { b.click(); b.click(); });
    await idle();
    const snap = await assertNoViolations('フィールド 二重クリック', { allowedWrites: ['/202'] });
    assert.equal(snap.writes.length, 1);
    assert.equal(dialogs.length, 1);
    ok('二重クリックは 1 回だけ実行する');
    await toSetup();
    await label('反映先アプリID').fill('abc');
    assert.equal(await button('内容を確認する').isDisabled(), true);
    await label('反映先アプリID').fill('202');
    for (const bad of ['', '{', '[]', '{"properties":{"x":{"label":"a"}}}', '{"properties":{}}']) {
      await fieldBox().fill(bad);
      assert.equal(await button('内容を確認する').isDisabled(), true, `不正な JSON を確認前に止める: ${bad}`);
    }
    await fieldBox().fill('{"properties":{"x":{"type":"SINGLE_LINE_TEXT","label":"a"}}}');
    await openAdvanced();
    await lookupBox().fill('{');
    await closeAdvanced();
    assert.equal(await button('内容を確認する').isDisabled(), true, '参照先変換の JSON が壊れている');
    // 参照先変換のアプリIDが正の整数でないもの（数字でない・空・0・小数）は、黙って捨てず理由を示して止める
    for (const [bad, shown] of [['{"301":"abc"}', '「301」→「abc」'], ['{"301":""}', '「301」→「（空）」'], ['{"abc":"302"}', '「abc」→「302」'], ['{"301":0}', '「301」→「0」'], ['{"301":2.5}', '「301」→「2.5」']]) {
      await openAdvanced();
      await lookupBox().fill(bad);
      await closeAdvanced();
      assert.equal(await button('内容を確認する').isDisabled(), true, `参照先変換のアプリIDの誤りを確認前に止める: ${bad}`);
      const footer = (await page.locator('.kus-wf-footer-copy').first().textContent()) || '';
      assert.ok(footer.includes('正の整数') && footer.includes(shown), `参照先変換の誤りの理由を示す: ${bad} → ${footer}`);
    }
    const blocked = await assertNoViolations('フィールド 入力の誤り', { allowedWrites: ['/202'] });
    assert.equal(blocked.writes.length, 1, '入力の誤りでは書き込まない（二重クリックの 1 回だけ）');
    ok('入力の誤りは確認前に止める');
  });

  scenario('フィールド追加: 画面幅 320〜1440px でもはみ出さない', async () => {
    await reset('field');
    await pickFromSource('101', ['cust_name', 'customer_code', 'total', 'items', 'rel']);
    await fieldMulti(['202', '204', '205']);
    for (const [width, height] of [[1440, 1000], [1024, 900], [768, 900], [390, 844], [320, 640]]) {
      await page.setViewportSize({ width, height });
      await noOverflow(`フィールド 確認画面 ${width}`);
      await shot(`field-multi-review-${width}`);
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
    await fieldRunMulti();
    for (const [width, height] of [[1024, 900], [390, 844], [320, 640]]) {
      await page.setViewportSize({ width, height });
      await noOverflow(`フィールド 結果 ${width}`);
    }
    ok('320〜1440px でもはみ出さない');
  });
};
