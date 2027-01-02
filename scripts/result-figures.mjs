// SPDX-License-Identifier: MPL-2.0
// 「操作した後」の図の定義。描くのは `npm run figures:results`（共通テンプレート）。
const run=label=>[['key','g'],['wait',900],['snap',label]],show=['表示した数','最後の間隔'];
export const results={
 'pair-programming-roles':{'practice-3':{expect:{'表示した数':5},count:5,caption:'二人で確かめる結果：星は5個',alt:'Gの帽子と、赤い枠で囲まれた「星を並べる 5 60」。ステージに星が五つ並ぶ。',show,stage:true,
  edit(t){t.mark('call');return [{script:'key'}]},do:run('Gを実行した後')}},
 'pair-programming-goal':{'practice-3':{expect:{'表示した数':6,'最後の間隔':60},count:6,caption:'5を6へ変えた後：表示した数は6、間隔は60のまま',alt:'呼び出しの一つ目の値が6に変わり、赤い枠で囲まれている。ステージに星が六つ並び、表示した数は6、最後の間隔は60。',show,stage:true,
  edit(t){t.set('call','count',6);return [{script:'key'}]},do:run('Gを実行した後')}},
 'pair-programming-talk-edit':{'practice-2':{expect:{'表示した数':6,'最後の間隔':60},count:6,caption:'ドライバーが変えた後：呼び出しの6が、定義の「個数」に入る',alt:'呼び出しの一つ目の値6が赤い枠で囲まれている。ステージに星が六つ並び、表示した数は6、最後の間隔は60。',show,stage:true,
  edit(t){t.set('call','count',6);return [{script:'key'}]},do:run('Gを実行した後')}},
 'pair-programming-switch':{'practice-0':{expect:{'表示した数':6,'最後の間隔':60},count:6,caption:'引き継いだ状態：表示した数6・間隔60',alt:'赤い枠で囲まれた「星を並べる 6 60」と、実行後のステージ。星が六つ並び、表示した数は6、最後の間隔は60。',show,stage:true,
  edit(t){t.mark('call');return [{script:'key'}]},do:run('Gを実行した後')}},
 'pair-programming-disagree':{'practice-0':{expect:{'表示した数':6,'最後の間隔':60},count:6,caption:'出発点（個数6・間隔60）：右端の星が見切れる',alt:'「星を並べる 6 60」の結果。六つの星が中央の左から右へ並び、右端の星はステージの外へはみ出す。',show,stage:true,
  edit(t){t.mark('call');return [{script:'key'}]},do:run('個数6・間隔60')},
  'practice-1':{expect:{'表示した数':6,'最後の間隔':50},count:6,caption:'案1（間隔だけ50）：右端の星まで見える',alt:'呼び出しの二つ目の値が50に変わり、赤い枠で囲まれている。六つの星が、間を狭めて右端まで並ぶ。',show,stage:true,
  edit(t){t.set('call','gap',50);return [{script:'key'}]},do:run('個数6・間隔50')},
  'practice-2':{expect:{'表示した数':6,'最後の間隔':60},count:6,caption:'案2（間隔は60、開始位置だけx=-150）：六つとも見える',alt:'定義の中の「x座標を-150、y座標を0にする」が赤い枠で囲まれている。間隔60のまま、六つの星がステージの中に並ぶ。',show,stage:true,
  edit(t){const k=t.set(t.find('motion_gotoxy'),'X',-150);return [{block:k}]},do:run('間隔60・開始位置 x=-150')}},
 'pair-programming-handoff':{'practice-0':{expect:{'表示した数':6,'最後の間隔':60},count:6,caption:'引き継ぎに書く結果：個数6で、星が六つ',alt:'赤い枠で囲まれた「星を並べる 6 60」と、実行後のステージ。星が六つ並び、表示した数は6。',show,stage:true,
  edit(t){t.mark('call');return [{script:'key'}]},do:run('Gを実行した後')}},
};
