'use strict';

// JS/CSS 設定（tools/kintoneJS取得.js）の反映前の保存の通し検証。field-jsconfig-explore.cjs から読み込まれる。
// 反映の書き込みの前に、反映先の今の設定をファイルの本体ごと保存すること（反映先 1 件は JSON、複数の反映先は ZIP 1 つ）と、
// 保存したファイルを「ファイル読込」で読み込んで戻せること（取得元が分からなくても、埋め込んだ本体で反映できる）を確かめる。
const assert = require('node:assert/strict');

module.exports = function (scenario, c) {
  const { page, button, label, idle, statusText, statusTone, stage, shot, snapshot, appState, reset, assertNoViolations, noOverflow, chooseAction, toSetup, jsFetch, jsApply, jsRunApply, jsMulti, jsRunMulti, dialogs, ok, world, setPolicy } = c;
  const FILES = world().files;
  const names = (customize, platform, kind) => (customize[platform][kind] || []).map(item => (item.type === 'FILE' ? item.file.name : item.url));
  const decode = item => Buffer.from(item.file._content.base64, 'base64').toString('utf8');
  /** 最初の書き込み（アップロード・設定の書き込み）の通し番号 */
  const firstWrite = snap => Math.min(...snap.uploads.map(item => item.seq), ...snap.writes.map(item => item.seq));
  const resultText = () => page.locator('.kus-lp__result').innerText();
  const at = async (width, height, fn) => { await page.setViewportSize({ width, height }); try { await fn(); } finally { await page.setViewportSize({ width: 1440, height: 1000 }); } };

  /** 保存した JSON を「ファイル読込」で読み込み、反映先を指定して確認画面へ進む。 */
  async function loadBackupAndReview(text, target, { guest = '', fileName = 'backup.json' } = {}) {
    await toSetup();
    await chooseAction('反映先プレビューへ反映');
    await label('反映先アプリID').fill(target);
    await label('反映先ゲストスペースID').fill(guest);
    await page.locator('#kus-jsconfig-lite input[type="file"]').setInputFiles({ name: fileName, mimeType: 'application/json', buffer: Buffer.from(text, 'utf8') });
    await page.waitForFunction(() => /反映前の保存を読み込みました/.test(document.querySelector('.kus-lp__status-text')?.textContent || ''), null, { timeout: 20000 });
    await button('内容を確認する').click();
  }

  scenario('JS/CSS: 反映前に反映先の今の設定をファイルの本体ごと JSON に保存し、読み込んで戻せる', async () => {
    await reset('js');
    await jsFetch('101');
    await jsApply('201');
    const review = await stage(1).innerText();
    assert.match(review, /反映前の保存[\s\S]*反映前の設定を保存します。反映先の今の JS \/ CSS 設定を、ファイルの本体ごと JSON にしてダウンロードしてから書き込みます。/);
    assert.match(review, /取扱注意[\s\S]*JS\/CSSファイルの本文を含みます/);
    await shot('js-backup-review-1440');
    await at(390, 844, async () => { await noOverflow('JS/CSS 反映前の保存の確認画面 390'); await shot('js-backup-review-390'); });
    await jsRunApply();
    assert.equal(dialogs.length, 1, '最終確認は 1 回');
    assert.match(dialogs[0], /反映前の設定を保存します: JS_CSS設定_反映前_app201_プレビュー_\d{8}_\d{6}\.json（反映先の今の JS\/CSS 1件・FILE 1件の本体を含む/);
    const snap = await assertNoViolations('JS/CSS 反映前の保存', { allowedWrites: ['/201'] });
    assert.equal(snap.downloads.length, 1, '保存は 1 回');
    const saved = snap.downloads[0];
    assert.match(saved.name, /^JS_CSS設定_反映前_app201_プレビュー_\d{8}_\d{6}\.json$/);
    assert.ok(saved.seq < firstWrite(snap), `保存はアップロード・書き込みより前（保存 ${saved.seq} / 最初の書き込み ${firstWrite(snap)}）`);
    const backup = JSON.parse(saved.text);
    assert.equal(backup._backup.kind, 'kintone-jsconfig-backup');
    assert.deepEqual(backup._backup.target, { appId: '201', guestId: '', appName: '', environment: 'preview' });
    assert.equal(backup._backup.revision, '10');
    assert.match(backup._backup.notice, /^取扱注意: JS\/CSSファイルの本文を含みます/);
    assert.equal(backup.desktop.js[0].file.name, 'old.js');
    assert.equal(decode(backup.desktop.js[0]), FILES['tgt-old'], 'ファイルの本体が入っている');
    assert.equal(snap.fileFetches.filter(item => item.key === 'tgt-old').length, 1, '確認のために取得した本体を、保存のために取得し直さない');
    ok('反映先の今の設定をファイルの本体ごと、書き込みの前に保存する');

    const result = await resultText();
    assert.ok(result.includes(`反映前の設定を保存しました: ${saved.name}`), result);
    assert.match(result, /戻し方: このファイルを「JSONの読込・整形・保存」の「ファイル読込」で読み込み、「反映先プレビューへ反映」で App 201 へ反映します。/);
    assert.match(result, /取扱注意: JS\/CSSファイルの本文を含みます/);
    assert.match(await statusText(), /^反映先プレビューへ JS\/CSS 設定を反映しました（反映前の設定を保存しました）/);
    await page.locator('.kus-lp__result').scrollIntoViewIfNeeded();
    await shot('js-backup-result-1440');
    await at(390, 844, async () => { await noOverflow('JS/CSS 反映前の保存の結果 390'); await page.locator('.kus-lp__result').scrollIntoViewIfNeeded(); await shot('js-backup-result-390'); });
    // 保存先の選択を閉じた場合などのために、結果からもう一度保存できる
    await button('反映前の設定をもう一度保存').click();
    const again = await snapshot();
    assert.equal(again.downloads.length, 2);
    assert.equal(again.downloads[1].name, saved.name);
    assert.equal(again.downloads[1].text, saved.text, '同じ内容をもう一度保存する');
    assert.match(await statusText(), /反映前の設定をもう一度保存しました/);
    ok('結果から反映前の設定をもう一度保存できる');

    // 別のアプリを反映先にすると、確認画面で注意する（止めない）
    await loadBackupAndReview(saved.text, '202', { fileName: saved.name });
    assert.match(await stage(1).innerText(), /反映前の保存の反映先[\s\S]*App 201 の反映前の保存です。入力した反映先（#202 · プレビュー）とは違うアプリです。/);
    ok('反映前の保存を別のアプリへ反映しようとすると、確認画面で注意する');

    // 戻す: 保存した JSON を「ファイル読込」で読み込んで同じ反映先へ反映する。外れた old.js は反映先から取り出さず、埋め込んだ本体をアップロードする
    const fetchesBefore = again.fileFetches.length;
    await loadBackupAndReview(saved.text, '201', { fileName: saved.name });
    assert.match(await statusText(), /反映前の保存を読み込みました: .*（App 201 \/ プレビュー・.* に保存・revision 10）。戻すには「反映先プレビューへ反映」で反映先に App 201 を指定してください。/);
    const restoreReview = await stage(1).innerText();
    assert.match(restoreReview, /JSONの取得元[\s\S]*反映前の保存（App 201 \/ プレビュー・\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} に保存・revision 10）/);
    assert.doesNotMatch(restoreReview, /取得元が分からないファイル/);
    assert.doesNotMatch(restoreReview, /反映前の保存の反映先/, '同じ反映先なら注意を出さない');
    await shot('js-backup-restore-review');
    await jsRunApply();
    const restored = await assertNoViolations('JS/CSS 反映前の保存から戻す', { allowedWrites: ['/201'] });
    assert.match(dialogs.at(-1), /反映先へアップロードする: 1件/);
    const after = appState(restored, '201').preview.customize;
    assert.deepEqual(names(after, 'desktop', 'js'), ['old.js']);
    assert.deepEqual(names(after, 'desktop', 'css'), []);
    assert.deepEqual(names(after, 'mobile', 'js'), []);
    assert.notEqual(after.desktop.js[0].file.fileKey, 'tgt-old');
    assert.equal(restored.files[after.desktop.js[0].file.fileKey], FILES['tgt-old'], '戻したファイルの中身が反映前と同じ');
    assert.ok(!restored.fileFetches.slice(fetchesBefore).some(item => item.key === 'tgt-old'), '外れたファイルは取得せず、保存した本体を使う');
    assert.match(await statusText(), /^反映先プレビューへ JS\/CSS 設定を反映しました/);
    ok('保存した JSON を読み込んで、反映前の設定へ戻せる（取得元が分からなくても）');
  });

  scenario('JS/CSS: 反映前の保存で本体を取得できないファイルがあれば、書き込む前に止めて選ばせる', async () => {
    await reset('js', world({ failFileGet: { 'tgt-old': 500 } }));
    await jsFetch('101');
    await jsApply('201');
    setPolicy('dismiss');
    await jsRunApply();
    assert.equal(dialogs.length, 1, '最終確認の前に止める');
    assert.match(dialogs[0], /反映前の設定を保存するために、JS\/CSS ファイル 1件の本体を取得しようとしましたが、取得できませんでした。/);
    assert.match(dialogs[0], /・PC JS: old\.js（[^\n]*500[^\n]*）: この反映で外れるため、反映後は取り出せなくなります/);
    assert.match(dialogs[0], /それでも反映しますか？（「キャンセル」を選ぶと、保存も書き込みもせずに止めます）/);
    const snap = await assertNoViolations('JS/CSS 反映前の保存の失敗で止める', { allowedWrites: [] });
    assert.equal(snap.writes.length, 0);
    assert.equal(snap.uploads.length, 0);
    assert.equal(snap.downloads.length, 0);
    assert.match(await statusText(), /キャンセルしました（反映前の設定を保存できないファイルがあるため、保存も書き込みもしていません）/);
    assert.equal(await statusTone(), 'info');
    ok('本体を取得できないファイルがあれば、書き込む前に止めて選ばせる（キャンセルなら保存も書き込みもしない）');

    setPolicy('accept');
    await jsApply('201');
    await jsRunApply();
    assert.equal(dialogs.length, 3, '取得できないファイルの確認と最終確認');
    assert.match(dialogs[2], /本体を取得できなかった 1件は名前だけを保存します/);
    const snap2 = await assertNoViolations('JS/CSS 名前だけ保存して反映', { allowedWrites: ['/201'] });
    assert.equal(snap2.downloads.length, 1);
    const backup = JSON.parse(snap2.downloads[0].text);
    assert.match(backup.desktop.js[0].file._contentUnavailable, /500/);
    assert.equal(backup._backup.unavailableFiles[0].removedByApply, true);
    assert.equal(snap2.writes.filter(item => item.method === 'PUT').length, 1);
    assert.match(await resultText(), /本体を取得できなかった 1件は名前だけを保存しました: old\.js/);
    ok('選べば、取得できなかったファイルは名前だけを保存して反映する');
  });

  scenario('JS/CSS: 複数の反映先では、反映先ごとの保存を ZIP 1 つにまとめ、書き込みの前に保存する', async () => {
    await reset('js');
    await jsFetch('101');
    await jsMulti(['201', '203', '204', { app: '401', guest: '7' }, '999']);
    const review = await stage(1).innerText();
    assert.match(review, /反映前の保存[\s\S]*反映先ごとの JSON にして ZIP 1 つにまとめ、ダウンロードしてから書き込みます。/);
    await shot('js-backup-multi-review-1440');
    await at(390, 844, async () => { await noOverflow('JS/CSS 複数の反映先の確認画面 390'); await shot('js-backup-multi-review-390'); });
    await jsRunMulti();
    assert.equal(dialogs.length, 1, '最終確認は 1 回');
    assert.match(dialogs[0], /反映前の設定を保存します: JS_CSS設定_反映前_app201ほか3件_プレビュー_\d{8}_\d{6}\.zip（4件の反映先の今の設定を反映先ごとの JSON にして ZIP 1 つにまとめます。FILE 2件の本体を含む/);
    const snap = await assertNoViolations('JS/CSS 複数の反映先の反映前の保存', { allowedWrites: ['/201', '/203', '/204', '7/401'] });
    assert.equal(snap.zipDownloads.length, 1, 'ZIP は 1 つ');
    const zip = snap.zipDownloads[0];
    assert.ok(zip.seq < firstWrite(snap), `ZIP の保存は最初の書き込みより前（保存 ${zip.seq} / 最初の書き込み ${firstWrite(snap)}）`);
    const entryNames = Object.keys(zip.entries);
    assert.deepEqual(entryNames.slice(0, 2), ['INDEX.md', 'manifest.json']);
    const manifest = JSON.parse(zip.entries['manifest.json']);
    assert.deepEqual(manifest.targets.map(t => [t.appId, t.guestId, t.revision, t.counts.files, t.counts.savedFiles]), [['201', '', '10', 1, 1], ['203', '', '6', 1, 1], ['204', '', '3', 0, 0], ['401', '7', '8', 0, 0]]);
    assert.deepEqual(entryNames.slice(2), manifest.targets.map(t => t.entry));
    assert.match(manifest.targets[3].entry, /^JS_CSS設定_反映前_guest7_app401_プレビュー_\d{8}_\d{6}\.json$/);
    assert.match(zip.entries['INDEX.md'], /\| App 203 \| - \| 6 \| 1 \| 1 \/ 1 \| 0 \|/);
    assert.ok(!entryNames.some(name => /999/.test(name)), '事前確認で止まった反映先は入れない');
    const app203 = JSON.parse(zip.entries[manifest.targets[1].entry]);
    assert.equal(decode(app203.desktop.js[0]), FILES['tgt203-main']);
    ok('反映先ごとの保存を ZIP 1 つにまとめ、一覧と一緒に書き込みの前に保存する');

    const result = await resultText();
    assert.ok(result.includes(`反映前の設定を保存しました: ${zip.name}（4件の反映先・FILE 2件の本体を含む`), result);
    assert.match(result, /戻し方: ZIP を展開し、戻したい反映先の JSON/);
    assert.equal(await button('反映前の設定をもう一度保存').isVisible(), true);
    await page.locator('[data-kus-jsconfig-backup]').scrollIntoViewIfNeeded();
    await shot('js-backup-multi-result-1440');
    await at(390, 844, async () => { await noOverflow('JS/CSS 複数の反映先の反映前の保存 390'); await page.locator('[data-kus-jsconfig-backup]').scrollIntoViewIfNeeded(); await shot('js-backup-multi-result-390'); });

    // ZIP の中の JSON で 203 を戻す（反映先に残っている同じキーはそのまま使う）
    await loadBackupAndReview(zip.entries[manifest.targets[1].entry], '203', { fileName: manifest.targets[1].entry });
    await jsRunApply();
    const restored = await assertNoViolations('JS/CSS ZIP の JSON から戻す', { allowedWrites: ['/201', '/203', '/204', '7/401'] });
    const after = appState(restored, '203').preview.customize;
    assert.deepEqual(names(after, 'desktop', 'js'), ['main.js']);
    assert.deepEqual(names(after, 'desktop', 'css'), []);
    assert.equal(restored.files[after.desktop.js[0].file.fileKey], FILES['tgt203-main']);
    ok('ZIP の中の JSON を読み込んで、その反映先を戻せる');
  });

  scenario('JS/CSS: 複数の反映先で書き込みの途中で中止しても、保存した ZIP と書き込んだ反映先を示す', async () => {
    await reset('js');
    await jsFetch('101');
    await jsMulti(['202', '204', '205']);
    await page.evaluate(() => { window.__k.holdWrites = true; });
    await button('複数の反映先プレビューへ反映').click();
    await page.waitForFunction(() => window.__k.heldWrites > 0, null, { timeout: 20000 });
    await page.getByRole('button', { name: '処理を中止', exact: true }).click();
    await page.evaluate(() => window.__k.release());
    await idle();
    const snap = await assertNoViolations('JS/CSS 書き込み中の中止', { allowedWrites: ['/202'] });
    assert.equal(snap.writes.length, 1, '中止後は次の反映先へ書き込まない');
    assert.equal(snap.zipDownloads.length, 1);
    assert.ok(snap.zipDownloads[0].seq < firstWrite(snap), 'ZIP は最初の書き込みより前に保存している');
    assert.equal(JSON.parse(snap.zipDownloads[0].entries['manifest.json']).targetCount, 3);
    const result = await resultText();
    assert.match(result, /未実行（中止）/);
    assert.ok(result.includes(`反映前の設定を保存しました: ${snap.zipDownloads[0].name}（3件の反映先`), result);
    const row = await page.locator('tr', { hasText: 'App 202' }).last().innerText();
    if (/成功/.test(row)) assert.match(result, /中止する前に書き込んだ 1件は、この ZIP の JSON で戻せます。未実行の反映先には書き込んでいません。/);
    await shot('js-backup-multi-cancelled');
    ok('書き込みの途中で中止しても、保存した ZIP と書き込んだ反映先を示す');
  });
};
