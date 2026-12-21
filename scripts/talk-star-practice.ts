// SPDX-License-Identifier: MPL-2.0
import {SpriteBuilder, block, named, repeat, clone, wait, when, equals} from './talk-sprite-builder.ts';

export function starPractice(course: string, unit: string, title: string, count = 5, alternative = false, startX = -160) {
    const b = new SpriteBuilder(course + '-' + unit, title);
    b.variable('表示した数'); b.variable('最後の個数'); b.variable('最後の間隔');
    b.variable('クローンか');
    const arrange = b.procedure('星を並べる', ['個数', '間隔'], [5, 60], [
        block('looks_hide'), b.set('表示した数', 0), b.set('最後の個数', b.argument('個数')), b.set('最後の間隔', b.argument('間隔')),
        block('motion_gotoxy', {X: startX, Y: 0}),
        repeat(b.argument('個数'), [clone(), block('motion_changexby', {DX: b.argument('間隔')}), b.change('表示した数', 1)])
    ], 420, 40, {definition: 'def', inputs: ['count', 'gap']});
    // Named blocks let lesson lines point at them: {block: call, input: count}.
    b.stack([named('key', b.key('g')), when(equals(b.read('クローンか'), 0), [named('call', arrange(count, 60))])]);
    if (alternative) b.stack([named('hkey', b.key('h')), when(equals(b.read('クローンか'), 0), [named('hcall', arrange(3, 60))])], 30, 288);
    b.stack([block('control_start_as_clone'), b.set('クローンか', 1), block('looks_show'), wait(1.8), block('control_delete_this_clone')], 30, alternative ? 536 : 290);
    b.note('Gのかたまりをコード画面でクリックして実行します。呼び出しの個数と間隔を一つずつ変更して比べます。変数はこのスプライト専用です。',
        {x: 411, y: 608, width: 390, height: 162});
    return {builder: b, target: b.target, check: {key: 'g', variables: {'表示した数': count, '最後の個数': count, '最後の間隔': 60}}};
}
