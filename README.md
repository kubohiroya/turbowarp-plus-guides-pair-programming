# プラとモコのペアプログラミング教室

## 会話版の6単元

[講座一覧](docs/talk-lessons/index.html)から各単元を開きます。タイトルと「とびだすガイド」のチェックボックス、概要、動機・機能・使い方・補足、会話履歴、前・次ボタンは、Editor Guideの共通画面を使います。矢印キーでの移動、会話のスクロール、実際のエディタ上の案内も共通です。

「とびだすガイド」をオンにすると、現在の作品へ練習スプライトとプラ・モコを追加し、練習スプライトを選びます。オフにしてもコードと編集は残ります。元の作品を保存してから試してください。各単元の初期コードは独立しており、別単元の編集を自動では引き継ぎません。会話の進行は操作の成功判定ではありません。

この会話版は未公開のEditor Guide実装候補と組み合わせて検証しています。既存の公開版0.2.1だけでは新しい講座画面は使えません。公開先URLでの利用は、共通UIの対応版と教材の公開後に可能になります。ローカル検証では講座一覧へ `?editor=http://127.0.0.1:8613/editor.html` を指定します。

- 台本と追加手順: [story/talk-lessons.json](story/talk-lessons.json)
- 既存の解説・確認問題: [story/lesson.ts](story/lesson.ts)
- 実際の練習スプライト: [exercises/talk/practice.ts](exercises/talk/practice.ts)
- 詳しい操作と確認事項: [docs/index.html](docs/index.html#talk-lessons)
- 今回の検証記録: [verification/talk-lessons-20261213.json](verification/talk-lessons-20261213.json)
- 作業範囲・依存・受け入れ条件: [Intro #5](https://github.com/kubohiroya/turbowarp-plus-guides-intro/issues/5#issuecomment-7661821655)

```sh
npm ci --ignore-scripts
npm run build:talk
npm run check:talk
```

生成物のハッシュ、全6単元の構成、リンク、案内先、スプライト内の参照を検査します。実際のEditorでの読み込み・選択・表示・練習結果は、Guideパッケージのヘッドレス統合テストで別に確認します。古い紙芝居SB3も再生成する場合だけ、下記のApp準備と全体buildを使います。

切り戻しは、講座の台本・練習コード・生成物を直前版へ揃えて戻します。画面の案内だけを止める場合はチェックを外します。既存作品全体を置き換えないため、練習用に追加したスプライトを消すか残すかは利用者が選べます。

## 従来の紙芝居版

Scratchユーザーが小さな修正を二人で進めるためのガイドです。プラとモコが「星あつめ」を題材に、役割を交代しながら一つの作業を進めます。作者は Hiroya Kubo です。

- [6単元の解説と練習](docs/index.html)
- [紙芝居のSB3](docs/work/pair-programming-4.0.sb3)
- [二人で使う練習シート](docs/examples/pair-workbook.md)
- [セリフ・クイズの編集元](story/lesson.ts)

文書は Node.js 24以上で `npm run preview` を実行し、http://127.0.0.1:8799/ から読めます。SB3はTurboWarp Plus Editorで開きます。実行画面を引出しに表示し、緑の旗を押すと単元メニューが出ます。

文章を読む場面ではプラとモコが隠れます。▼が点滅したらステージをクリックすると先へ進みます。Spaceでも進めます。

## 再生成

```sh
npm ci --ignore-scripts
npm run prepare:app
npm run build
```

公式App 4.0.39のベースとbuilderを使います。台本から素材SVG、`story/pair-programming.k4.yml`、配布用SB3、生成記録を再生成します。GuideはEditorの組み込み機能を使います。

権利と素材の由来は [NOTICE.md](NOTICE.md)、公開Editorでの検証は [読み進め方の検証](verification/reader-pacing.json) にあります。
