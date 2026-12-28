import type {Figure} from '../scripts/visual.ts';

export const figures = {
  "roles": {title: "同じ画面で始める", type: "flow",
    cards: [["Git の作品フォルダ", "作業する作品を開く"], ["ペアプログラミングのパネル", "二人の参加者を選ぶ"], ["作業を開始", "操作する人・確認する人"]]},
  "goal": {title: "約束を一つ決める", type: "compare",
    cards: [["入力", "G キーを 1 回"], ["変更前", "星が 5 個"], ["今回の期待", "星が 6 個"]]},
  "talk-edit": {title: "この数値を指さす", type: "flow",
    cards: [["星を並べる", "「ペア練習」の呼び出し"], ["個数 [5] → [6]", "最初の入力欄だけ変更"], ["間隔 [60]", "2 番目の入力欄を確認"]]},
  "switch": {title: "交代の前に渡すこと", type: "compare",
    cards: [["変更", "個数を 6 にした"], ["確認", "G で星が 6 個出た"], ["次の一手", "重なるときは間隔を見る"]]},
  "disagree": {title: "同じ入力で比べる", type: "branch",
    cards: [["基準", "同じコードで G"], ["案 A", "開始位置だけ左へ"], ["案 B", "元に戻し、間隔だけ狭める"]]},
  "handoff": {title: "次の人に残す記録", type: "compare",
    cards: [["変更", "個数を 5 → 6"], ["検証", "G で 6 個を確認"], ["履歴", "共同作業のコミットを確認"]]},
} satisfies Record<string, Figure>;
