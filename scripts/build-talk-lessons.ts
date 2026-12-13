// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {mkdir, readFile, writeFile, copyFile, readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {strToU8, zipSync} from 'fflate';
import * as original from '../story/lesson.ts';
import {createPractice} from '../exercises/talk/practice.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const config = JSON.parse(await readFile(path.join(root, 'story/talk-lessons.json'), 'utf8'));
const units: any[] = (original as any).course?.units || (original as any).units;
const output = path.join(root, 'docs/talk-lessons');
const assets = path.join(output, 'assets');
await mkdir(assets, {recursive: true});
const hash = (bytes: Uint8Array, algorithm = 'sha256') => createHash(algorithm).update(bytes).digest('hex');
const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const docLinks = (links: Array<{url: string; label: string}> = []) => links.map(link =>
    `<a href="${escape(link.url.startsWith('../') ? link.url.slice(3) : link.url)}">${escape(link.label)}</a>`).join(' · ');
const zip = (files: Record<string, Uint8Array>) => zipSync(files, {mtime: new Date(1980, 0, 1)});
for (const [actor, art, name] of [['pura', 'pura-explain.png', 'プラ（講座）'], ['moko', 'moko-think.png', 'モコ（講座）']]) {
    const image = await readFile(path.join(root, 'story/assets', art));
    await copyFile(path.join(root, 'story/assets', art), path.join(assets, art));
    const id = hash(image, 'md5'), width = image.readUInt32BE(16), height = image.readUInt32BE(20);
    const target = {isStage: false, name, variables: {}, lists: {}, broadcasts: {}, blocks: {}, comments: {}, currentCostume: 0,
        costumes: [{name, assetId: id, md5ext: id + '.png', dataFormat: 'png', bitmapResolution: 2,
            rotationCenterX: width / 2, rotationCenterY: height / 2}], sounds: [], volume: 100, visible: false,
        x: 0, y: 0, size: 18000 / Math.max(width, height), direction: 90, draggable: false, rotationStyle: "don't rotate"};
    await writeFile(path.join(assets, actor + '.sprite3'), zip({'sprite.json': strToU8(JSON.stringify(target)), [id + '.png']: image}));
}
await copyFile(path.join(root, 'story/assets/moko-celebrate.png'), path.join(assets, 'moko-celebrate.png'));
const art = strToU8('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><path d="m50 4 13 30 33 3-25 22 8 33-29-17-29 17 8-33L4 37l33-3z" fill="#ffd45b" stroke="#9a6429" stroke-width="3"/></svg>');
const artId = hash(art, 'md5');
const index: any[] = [];
const checks: any[] = [];
assert.equal(units.length, 6); assert.equal(Object.keys(config.units).length, 6);
for (const unit of units) {
    const lesson = config.units[unit.id]; assert.ok(lesson, unit.id);
    for (const key of ['summary', 'want', 'clarify', 'answer', 'preparation']) assert.ok(typeof lesson[key] === 'string' && lesson[key], unit.id + ':' + key);
    assert.ok(lesson.steps.length >= 4 && lesson.cautions.length >= 2, unit.id);
    const practice = createPractice(unit.id, unit.title);
    practice.target.costumes = [{name: '星', assetId: artId, md5ext: artId + '.svg', dataFormat: 'svg', bitmapResolution: 1,
        rotationCenterX: 50, rotationCenterY: 50}];
    if (practice.extraCostumes) for (const costume of practice.extraCostumes) practice.target.costumes.push(costume);
    assert.equal(practice.target.isStage, false);
    await writeFile(path.join(assets, unit.id + '.sprite3'), zip({'sprite.json': strToU8(JSON.stringify(practice.target)),
        [artId + '.svg']: art, ...(practice.files || {})}));
    checks.push({id: config.id + '-' + unit.id, fixture: 'assets/' + unit.id + '.sprite3', ...practice.check});
    const line = (id: string, actor: string, text: string, target = 'code.workspace', extra: object = {}) => {
        return {id, actor, text, placement: {pura: {target, side: 'bottom'}, moko: {target, side: 'bottom'}}, ...extra};
    };
    const links = [{label: 'この単元の詳しい操作と確認事項', url: '../index.html#talk-' + unit.id}, ...(lesson.links || [])];
    const feature = unit.lines.flatMap((dialogue: string[], i: number) => {
        const override = lesson.featureReplacements?.[i];
        if (override === null) return [];
        const text = (override ?? dialogue[1]).replaceAll('関数れんしゅう', '講座用スプライト')
            .replaceAll('「ペア練習」', '講座用スプライト').replaceAll('この紙芝居', 'この講座')
            .replaceAll('作品全体の検索', '作品全体からのキーワード検索').replaceAll('作品全体検索', '作品全体からのキーワード検索');
        return [line('feature-' + i, dialogue[0] === 'P' ? 'pura' : 'moko', text)];
    });
    const source = {version: 1, id: config.id + '-' + unit.id, title: config.name + '：' + unit.title, summary: lesson.summary,
        sprite: 'assets/' + unit.id + '.sprite3', isolateBroadcasts: true,
        actors: {pura: {name: 'プラ', icon: 'assets/pura-explain.png', sprite: 'assets/pura.sprite3'},
            moko: {name: 'モコ', icon: 'assets/moko-think.png', sprite: 'assets/moko.sprite3'}},
        sections: [
            {id: 'motivation', title: '動機', steps: [line('want', 'moko', lesson.want, 'code.workspace', {stamp: {src: 'assets/moko-think.png', alt: 'やりたいことを考えるモコ'}}),
                line('clarify', 'pura', lesson.clarify), line('answer', 'moko', lesson.answer)]},
            {id: 'feature', title: '機能', steps: [line('capability', 'pura', lesson.summary), ...feature,
                line('how', 'moko', '「' + unit.title + '」を自分でも試したいな。どこを操作して、何を確かめればいいの？')]},
            {id: 'practice', title: '使い方', steps: [line('prepare', 'pura', lesson.preparation, 'sprite.list', {links}),
                ...lesson.steps.map((step: any, i: number) => line('practice-' + i, step.actor || (i % 2 ? 'moko' : 'pura'), step.text, step.target || 'code.workspace',
                    step.links ? {links: step.links} : {}))]},
            {id: 'more', title: '補足', steps: [line('question', 'pura', unit.quiz.question + '\nA：' + unit.quiz.choices[0] + '\nB：' + unit.quiz.choices[1] + '\n自分の答えを考えてから「次」で説明を読もう。'),
                line('explanation', 'pura', (unit.quiz.correct === 0 ? 'A' : 'B') + '。' + unit.quiz.why.replace('これで六単元、おつかれさま！', '')),
                ...lesson.cautions.map((text: string, i: number) => line('caution-' + i, i % 2 ? 'moko' : 'pura', text)),
                line('takeaway', 'moko', '操作した場所と結果を自分で確かめるね。\n' + unit.takeaway.join('\n'), 'code.workspace',
                    {stamp: {src: 'assets/moko-celebrate.png', alt: '確認するポイントを整理したモコ'}, links})]}
        ]};
    await writeFile(path.join(output, unit.id + '.json'), JSON.stringify(source, null, 2) + '\n');
    index.push({id: source.id, unit: unit.id, title: source.title, summary: source.summary, file: unit.id + '.json'});
}
const publicRoot = 'https://kubohiroya.github.io/turbowarp-plus-guides-' + config.id;
const localLinks = `<script>if(['127.0.0.1','localhost'].includes(location.hostname)){const target=new URL(location.href).searchParams.get('editor');if(target)for(const link of document.querySelectorAll('[data-lesson]')){const url=new URL(target,location.href);if(url.protocol!=='http:'||!['127.0.0.1','localhost'].includes(url.hostname))continue;url.searchParams.set('locale','ja');url.searchParams.set('twPlusStandardLayout','1');url.searchParams.set('twPlusLesson',new URL(link.dataset.lesson,location.href).href);link.href=url.href;}}</script>`;
await writeFile(path.join(output, 'index.html'), `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(config.name)} — プラとモコの講座</title><style>body{font:16px/1.8 sans-serif;background:#f3f5fa;color:#263044;margin:0}main{max-width:860px;margin:auto;padding:24px}article{background:white;border:1px solid #d8dce7;border-radius:12px;padding:20px;margin:18px 0}h1{font-size:26px}h2{font-size:20px}a{color:#584087}a:focus-visible{outline:3px solid #7051b5}article>a{display:inline-block;padding:8px 12px;background:#eee8ff;border-radius:6px}</style><main><h1>プラとモコの${escape(config.name)}講座</h1><p>${escape(config.intro)}</p><p>各単元は「動機・機能・使い方・補足」の順です。「とびだすガイド」をオンにすると、実際の作品に講座用スプライトとプラ・モコを追加します。会話はスクロールして読み返せます。</p><p><a href="../index.html">操作手順と教材の説明</a></p>${index.map(item => `<article id="${item.unit}"><h2>${escape(item.title)}</h2><p>${escape(item.summary)}</p><a data-lesson="${item.file}" href="https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?locale=ja&amp;twPlusStandardLayout=1&amp;twPlusLesson=${encodeURIComponent(publicRoot + '/talk-lessons/' + item.file)}">エディタで講座を開く</a></article>`).join('\n')}</main>${localLinks}</html>`);
await writeFile(path.join(output, 'index.json'), JSON.stringify({version: 1, course: config.id, title: config.name, lessons: index}, null, 2) + '\n');
await writeFile(path.join(output, 'practice-checks.json'), JSON.stringify(checks, null, 2) + '\n');
// Keep the existing paper-theatre documentation and add the current editor lesson instructions.
const docPath = path.join(root, 'docs/index.html');
let doc = await readFile(docPath, 'utf8');
doc = doc.replace(/<!-- talk-lessons:start -->[\s\S]*?<!-- talk-lessons:end -->\s*/g, '');
const detail = `<!-- talk-lessons:start --><section id="talk-lessons"><h2>会話形式の講座と、とびだすガイド</h2><p><a href="talk-lessons/index.html">6単元の講座一覧を開く</a></p><p>講座画面の右上で「とびだすガイド」をオンにすると、現在の作品に練習用スプライトとプラ・モコを追加し、練習用スプライトを選択します。既存作品は先に保存してください。会話を進めることと実操作を完了することは別です。元からある作品のスクリプトを一緒に実行したくない場合は、緑の旗やキー操作を使わず、講座用スプライトのコードのかたまりをクリックして試します。</p><p>練習の変数とリストは講座用スプライト専用です。メッセージ名には他の作品と混ざらない短い講座識別子が付きます。オフでも会話・練習コード・編集は残ります。削除や作品切り替えで案内が止まった場合は、必要なパネルを開いてからチェックを入れ直してください。会話の履歴は、この画面を開いている間の記録です。</p>${units.map(unit => {
    const lesson = config.units[unit.id];
    return `<article id="talk-${unit.id}"><h3>${escape(unit.title)}</h3><p>${escape(lesson.summary)}</p><h4>準備</h4><p>${escape(lesson.preparation)}</p><h4>操作と確認</h4><ol>${lesson.steps.map((step: any) => `<li>${escape(step.text)}${step.links?.length ? '<br>' + docLinks(step.links) : ''}</li>`).join('')}</ol><h4>注意点・応用・関連機能</h4><ul>${lesson.cautions.map((text: string) => `<li>${escape(text)}</li>`).join('')}</ul>${lesson.links?.length ? `<p>${docLinks(lesson.links)}</p>` : ''}</article>`;
}).join('\n')}</section><!-- talk-lessons:end -->`;
doc = doc.replace(/(<main\b[^>]*>)/, '$1' + detail);
if (!doc.includes('<!-- talk-lessons:start -->')) doc = doc.replace(/(<body\b[^>]*>)/, '$1' + detail);
assert.ok(doc.includes('<!-- talk-lessons:start -->')); await writeFile(docPath, doc);
const files = ['index.json', 'index.html', '../index.html', 'practice-checks.json', ...index.map(item => item.file), ...(await readdir(assets)).map(file => 'assets/' + file)];
const sources = ['story/lesson.ts', 'story/talk-lessons.json', 'scripts/build-talk-lessons.ts', 'scripts/talk-sprite-builder.ts', 'scripts/talk-star-practice.ts', 'exercises/talk/practice.ts',
    'story/assets/pura-explain.png', 'story/assets/moko-think.png', 'story/assets/moko-celebrate.png', ...(config.extraSources || [])];
await writeFile(path.join(output, 'build-manifest.json'), JSON.stringify({version: 1, issue: 'kubohiroya/turbowarp-plus-guides-intro#5',
    course: config.id, lessons: index.length,
    sources: Object.fromEntries(await Promise.all(sources.map(async file => [file, hash(await readFile(path.join(root, file)))]))),
    files: Object.fromEntries(await Promise.all(files.map(async file => [file, hash(await readFile(path.join(output, file)))])))}, null, 2) + '\n');
console.log(config.id + ': built ' + index.length + ' lessons with real practice sprites');
