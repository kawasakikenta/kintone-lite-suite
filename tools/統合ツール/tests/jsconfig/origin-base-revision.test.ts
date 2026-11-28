import { describe, expect, it } from 'vitest';
import { originBaseRevision } from '../../src/tabs/jsconfig-standalone';

// 反映先のプレビューから取得した JSON を編集して戻すとき、取得時の revision を競合検出の基準にする。
// kintone はアプリIDを数値として読むので「07」も App 7。文字のまま比べると、「7」で読み込んで「07」へ反映したときに基準を使わず、
// 取得後に入った別の更新を黙って上書きしていた。
describe('JS/CSS 設定: 取得時の revision を基準にするか', () => {
  const origin = { appId: '7', guestId: '', preview: true, revision: '12' };

  it('取得元と同じアプリのプレビューへ戻すなら、取得時の revision を使う', () => {
    expect(originBaseRevision(origin, '7', '')).toBe('12');
  });

  it('「7」で読み込んで「07」「007」へ反映しても、同じアプリとして取得時の revision を使う', () => {
    expect(originBaseRevision(origin, '07', '')).toBe('12');
    expect(originBaseRevision(origin, '007', '')).toBe('12');
    expect(originBaseRevision({ ...origin, appId: '07' }, '7', '')).toBe('12');
  });

  it('別のアプリ・別のゲストスペース・本番から取得した JSON・取得元が分からない JSON では使わない', () => {
    expect(originBaseRevision(origin, '70', '')).toBe('');
    expect(originBaseRevision(origin, '7', '3')).toBe('');
    expect(originBaseRevision({ ...origin, preview: false }, '7', '')).toBe('');
    expect(originBaseRevision({ ...origin, revision: '' }, '7', '')).toBe('');
    expect(originBaseRevision(null, '7', '')).toBe('');
  });
});
