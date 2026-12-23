// SPDX-License-Identifier: MPL-2.0
import {addGuideNavigation} from './guide-navigation.mjs';
import {readFile, writeFile, readdir} from 'node:fs/promises';
import path from 'node:path';
import {prepareDiagrams} from './diagram-index.mjs';
import {createHash} from 'node:crypto';
const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
// Colors are variables so the same pages follow the reader's light or dark setting.
const theme = ':root{color-scheme:light dark;--page:#f3f5fa;--ink:#263044;--card:#fff;--line:#d8dce7;--link:#584087;--soft:#eee8ff}@media (prefers-color-scheme:dark){:root{--page:#172037;--ink:#edf2ff;--card:#222e47;--line:#435371;--link:#cabaff;--soft:#3e386b}}';
const style = theme + 'body{font:16px/1.8 system-ui,sans-serif;background:var(--page);color:var(--ink);margin:0}main{max-width:960px;margin:auto;padding:clamp(12px,4vw,24px);overflow-wrap:anywhere}article{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:20px;margin:18px 0}h1{font-size:26px}h2{font-size:20px}a{color:var(--link)}a:focus-visible,summary:focus-visible{outline:3px solid #7051b5;outline-offset:3px}article:target{outline:2px solid #7956d8;scroll-margin-top:12px}.unit-flow{display:flex;flex-wrap:wrap;gap:.5rem 1rem;align-items:center}.unit-flow a{display:inline;margin:0}dl dt{font-weight:700}dl dd{margin:0 0 .7rem}summary{cursor:pointer;font-weight:650}nav,a[data-project]{display:block;margin:12px 0}a[data-project]{padding:8px 12px;background:var(--soft);border-radius:6px}details{margin-top:12px}li{margin:6px 0}';
const editorHref = (project: string) => 'https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja&amp;autoplay=1&amp;screen=editor&amp;project_url=' + encodeURIComponent(project);
const localLinks = `<script>const editor=new URL(location.href).searchParams.get('editor');if(editor&&['127.0.0.1','localhost'].includes(location.hostname)){const base=new URL(editor,location.href);if(base.protocol==='http:'&&['127.0.0.1','localhost'].includes(base.hostname)){for(const a of document.querySelectorAll('[data-project],[data-lesson]')){const u=new URL(base);u.searchParams.set('lang','ja');if(a.dataset.project){u.searchParams.set('autoplay','1');u.searchParams.set('screen','editor');}u.searchParams.set(a.dataset.project?'project_url':'twPlusLesson',new URL(a.dataset.project||a.dataset.lesson,location.href).href);a.href=u.href;}for(const a of document.querySelectorAll('[data-catalog]'))a.href=a.href+(a.href.includes('?')?'&':'?')+'editor='+encodeURIComponent(base.href);for(const a of document.querySelectorAll('[data-course]')){const u=new URL('../specialists/'+a.dataset.course+'/talk-lessons/',location.href);u.searchParams.set('editor',base.href);a.href=u.href;}}}</script>`;
const page = (title: string, body: string) => `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(title)}</title><style>${style}</style><main>${body}</main>${localLinks}</html>\n`;
const transcript = (sections: any[], withLinks = true) => sections.map(s => `<h3>${escape(s.title)}</h3><ol>${s.steps.map((step: any) => `<li><strong>${step.actor === 'pura' ? 'プラ' : 'モコ'}</strong>：${escape(step.text).replaceAll('\n', '<br>')}${withLinks && step.links?.length ? '<p>' + step.links.map((link: any) => `<a href="${escape(link.url)}">${escape(link.label)}</a>`).join(' · ') + '</p>' : ''}</li>`).join('')}</ol>`).join('');

export async function buildLessonPages(root: string, course: any, lessons: any[]) {
    const output = path.join(root, 'docs/talk-lessons');
    const publicRoot = 'https://kubohiroya.github.io/turbowarp-plus-guides-' + course.id;
    const index = lessons.map(({entry, manifest}: any) => ({...entry, title: manifest.title, summary: manifest.summary,
        project: '../work/' + entry.id + '-4.0.sb3', script: '../work/' + entry.id + '.k4.yml'}));
    await writeFile(path.join(output, 'index.json'), JSON.stringify({version: 1, course: course.id, title: course.title, lessons: index}, null, 2) + '\n');
    const diagrams = await prepareDiagrams(root, index.map(item => ({
        ...item, launchHref: editorHref(publicRoot + '/work/' + item.id + '-4.0.sb3')
    })));
    for (const {entry, manifest} of lessons) await writeFile(path.join(output, entry.file),
        JSON.stringify({...manifest, diagrams: diagrams.byId.get(entry.id)}, null, 2) + '\n');
    const instructions = '<p>作品を開くと、練習用スプライトのコードと実行画面が並び、プラとモコの会話が始まります。ステージをクリックして次のセリフへ進みます。ステージにポインターを置いて Space キーを押すと、一時停止と再生を切り替えられます。会話の指示に沿って、練習用スプライトのコードで操作を試してください。プラとモコはPlus Editorの新レイアウトで案内します。旧レイアウトで開いたときは「切り替えて続ける」を選びます。初回から、左右の矢印キーで説明を、上下の矢印キーで場面を行き来できます。コードの編集中は、ステージをクリックして会話を進めてください。説明を飛ばしても、練習の操作は完了になりません。</p>';
    const native = (item: any) => `<a data-project="${escape(item.project)}" href="${editorHref(publicRoot + '/work/' + item.id + '-4.0.sb3')}">${escape(item.title)}を開いて始める</a>`;
    const chapterHref = (i: number) => '#chapter-' + String(i + 1).padStart(2, '0');
    const flow = (i: number) => '<nav class="unit-flow" aria-label="単元間の移動">' +
        (i > 0 ? '<a href="' + chapterHref(i - 1) + '">← 前の単元</a>' : '') +
        '<a href="#diagram-index">図解目次に戻る</a>' +
        (i + 1 < index.length ? '<a href="' + chapterHref(i + 1) + '">次の単元 →</a>' : '<a href="../index.html">講座トップへ →</a>') + '</nav>';
    const assessments: Record<string, string> = JSON.parse(await readFile(path.join(root, 'story/assessment-checks.json'), 'utf8'));
    if (Object.keys(assessments).length !== index.length || index.some(item => !assessments[item.id]?.trim())) throw new Error('Each unit must have a specific assessment check');
    const conditions = (item: any, manifest: any) => '<dl><dt>開始条件</dt><dd>単元専用の作品を開く。自分の作品で試すときは先に保存し、コピーで練習する。</dd><dt>終了条件</dt><dd>' + escape(item.summary) + ' 会話だけでなく、実行結果や説明を自分で確かめる。</dd><dt>実習の確認ポイント（会話より）</dt><dd>' + escape(manifest.sections.find((section: any) => section.id === 'practice').steps.at(-1).text) + '</dd><dt>自分で確かめる課題</dt><dd>' + escape(assessments[item.id]) + '</dd></dl>';
    const cards = index.map((item: any, i: number) => `<article id="chapter-${String(i + 1).padStart(2, '0')}"><h2>${i + 1}　${escape(item.title)}</h2><p>${escape(item.summary)}</p>${native(item)}${conditions(item, lessons[i].manifest)}<details class="alt-use"><summary>この教材を別の形で利用する</summary><ul><li><a href="${escape(item.script)}">DSL台本</a></li><li><a href="${escape(item.project)}" download>作品を保存</a></li><li><a data-lesson="${escape(item.file)}" href="https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja&amp;twPlusLesson=${encodeURIComponent(publicRoot + '/talk-lessons/' + item.file)}">今の作品で会話ガイドを開く</a></li></ul></details><details><summary>会話と操作手順を読む</summary>${transcript(lessons[i].manifest.sections)}</details>${flow(i)}</article>`).join('\n');
    const nav = course.id === 'intro' ? '<nav><a data-catalog href="specialists.html">専門11講座・66単元</a> · <a href="../features/">機能ガイド</a></nav>' : '<nav><a href="../index.html">講座の補足資料</a></nav>';
    await writeFile(path.join(output, 'index.html'), page(course.title, `<header><h1>${escape(course.title)}</h1><p>${escape(course.summary)}</p></header>${diagrams.html()}<p><a href="../practice-guide.html">練習環境・短縮コース・確認票</a> · <a href="../learning-path.html">学習の道しるべ</a></p>${instructions}<p>「動機 → 機能 → 使い方 → 補足」の4場面で学びます。会話ガイドではスクロールして会話を読み返せます。</p>${nav}${cards}`));
    const unitLinks = (items: any[], offset = 0) => '<ol start="' + (offset + 1) + '">' + items.map((item, n) =>
        '<li><a href="talk-lessons/index.html' + chapterHref(offset + n) + '">' + escape(item.title) + '</a>：' + escape(item.summary) + '</li>').join('') + '</ol>';
    const half = Math.ceil(index.length / 2);
    await writeFile(path.join(root, 'docs/practice-guide.html'), page(course.title + '｜練習環境・確認票',
        '<header><h1>練習環境・短縮コース・確認票</h1><p>' + escape(course.title) + '</p></header>' +
        '<article><h2>練習前の準備</h2><ol><li>Plus Editorを開けるか確認する。</li><li>単元別SB3を開き、自分の作品と分けて作業する。</li><li>認証や権限を必要とする操作は許可された環境だけで行う。できない場合は図解で結果を予測する。</li></ol><h2>短縮コース</h2><p>まず前半を順に進め、残りは次回に回せる。</p>' + unitLinks(index.slice(0, half)) + '</article>' +
        '<article><h2>確認票</h2><p>各単元の終了条件に対して、操作・観察結果・理由を記録する。未実施・図解のみ・実機確認済みを区別し、会話の閲覧だけで実技完了にしない。</p>' + '<table style="width:100%;border-collapse:collapse"><thead><tr><th scope="col">単元・終了条件</th><th scope="col">確認状況・結果・理由</th></tr></thead><tbody>' + index.map((item, i) => '<tr><th scope="row" style="border:1px solid var(--line);text-align:left;padding:.5rem"><a href="talk-lessons/index.html' + chapterHref(i) + '">' + escape(item.title) + '</a><p>' + escape(assessments[item.id]) + '</p></th><td style="border:1px solid var(--line);padding:.5rem;min-width:8em"><label><input type="checkbox">未実施</label><br><label><input type="checkbox">図解のみ</label><br><label><input type="checkbox">実機確認済み</label><p><textarea aria-label="単元' + (i+1) + 'の記録" rows="3" style="width:100%;box-sizing:border-box"></textarea></p></td></tr>').join('') + '</tbody></table><p>入力内容は自動保存されません。必要に応じて印刷または別の記録に転記してください。</p><p><a href="learning-path.html">次の学びへ</a></p></article>' ));
    await writeFile(path.join(root, 'docs/learning-path.html'), page(course.title + '｜学習の道しるべ',
        '<header><h1>学習の道しるべ</h1><p>' + escape(course.summary) + '</p></header><article><h2>まずは基礎から</h2>' +
        unitLinks(index.slice(0, half)) + '<h2>さらに理解を深める</h2>' + unitLinks(index.slice(half), half) +
        '<h2>作品制作に生かす</h2><p>別の小さな作品を使い、同じ考え方を適用する。変更前と変更後を比較し、結果と理由を説明する。</p><p><a href="https://kubohiroya.github.io/turbowarp-plus-guides-intro/features/">Plus Editorの機能ガイド</a> · <a href="https://kubohiroya.github.io/turbowarp-plus-guides-intro/talk-lessons/specialists.html">他の専門講座</a></p><p>この教材の学習効果は学習者による評価で継続して確認する。</p></article>'));
    const workLinks = index.map(item => `<li>${native({...item, project: item.id + '-4.0.sb3'})}</li>`).join('');
    await writeFile(path.join(root, 'docs/work', course.legacyName + '-index.html'), page(course.title,
        `<h1>${escape(course.title)}</h1>${instructions}<a data-catalog href="../talk-lessons/">単元ごとの会話と操作手順</a><a data-project="${course.legacyName}-4.0.sb3" href="${editorHref(publicRoot + '/work/' + course.legacyName + '-4.0.sb3')}">全単元を続けて開く</a><ol>${workLinks}</ol>`));
    if (course.id === 'intro') {
        const courses = JSON.parse(await readFile(path.join(root, 'story/specialist-courses.json'), 'utf8'));
        await writeFile(path.join(output, 'specialists.html'), page('プラとモコの専門講座', '<h1>専門11講座・66単元</h1><p>すべての単元を編集可能な紙芝居DSLで用意しています。</p><a data-catalog href="index.html">入門56単元へ</a>' + courses.map((c: any) => `<article><h2>${escape(c.title)}</h2><p>${escape(c.summary)}</p><a data-course="${escape(c.id)}" href="https://kubohiroya.github.io/turbowarp-plus-guides-${c.id}/talk-lessons/">6単元の台本を選ぶ</a></article>`).join('')));
    } else {
        const file = path.join(root, 'docs/index.html');
        let doc = (await readFile(file, 'utf8')).replace(/<!-- talk-lessons:start -->[\s\S]*?<!-- talk-lessons:end -->/g, '');
        const detail = `<!-- talk-lessons:start -->${diagrams.html('talk-lessons/')}<section id="talk-lessons"><h2>目次</h2><p>各単元は「動機 → 機能 → 使い方 → 補足」の4場面です。作品を開いて実習し、説明を読み返せます。</p><p><a href="practice-guide.html">練習環境・短縮コース・確認票</a> · <a href="learning-path.html">学習の道しるべ</a></p><ol class="toc">${index.map((item, i) => `<li id="talk-${escape(item.unit)}"><a href="talk-lessons/index.html${chapterHref(i)}">${escape(item.title)}</a>：${escape(item.summary)}</li>`).join('')}</ol></section><!-- talk-lessons:end -->`;
        doc = doc.replace(/<!-- legacy-details:start --><details[^>]*><summary>[^<]*<\/summary>([\s\S]*?)<\/details><!-- legacy-details:end -->/g, '$1');
        doc = doc.replace(/(<nav aria-label="[^"]+">[\s\S]*?)(?=<section id="references">)/, '<!-- legacy-details:start --><details><summary>講座の補足解説・従来の実習資料</summary>$1</details><!-- legacy-details:end -->');
        doc = doc.replace('</header>', () => '</header>' + detail);
        if (!doc.includes('<!-- talk-lessons:start -->')) doc = doc.replace(/(<body\b[^>]*>)/, '$1' + detail);
        await writeFile(file, doc);
    }
}

export async function recordTalkBuild(root: string, course: any, lessons: any[]) {
    await import('./sync-glossary.mjs');
    const {glossaryFiles} = await import('./load-specialist.mjs');
    await addGuideNavigation(root, course.id);
    const output = path.join(root, 'docs/talk-lessons');
    const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
    const sources = ['glossary.lock.json', 'story/terms.tsv', 'scripts/glossary.ts', 'scripts/load-specialist.mjs', 'scripts/specialist-glossary.mjs', 'scripts/sync-glossary.mjs', 'story/assessment-checks.json', 'scripts/guide-navigation.mjs', 'story/diagrams.tsv', 'story/diagram-frames.json', 'scripts/diagram-index.mjs', 'scripts/diagram-index-view.mjs',
        'story/course.json', ...lessons.flatMap(({entry}: any) => ['story/' + entry.source, 'story/' + entry.presentation]),
        ...['build-talk-lessons.ts', 'build-talk-assets.ts', 'cast-art.ts', 'build-lesson-pages.ts', 'lesson-dsl.ts'].map(s => 'scripts/' + s),
        ...['pura-explain.svg', 'moko-think.svg', 'moko-celebrate.svg'].map(s => 'story/assets/' + s),
        ...(course.id === 'intro' ? ['story/specialist-courses.json', 'exercises/talk/functions-practice.sprite3', 'exercises/talk/keyword-search.sprite3'] :
            ['scripts/talk-sprite-builder.ts', 'scripts/talk-star-practice.ts', 'exercises/talk/practice.ts', ...course.extraSources])];
    const files = [...glossaryFiles, '../practice-guide.html', '../learning-path.html', 'diagram-index.js', 'diagram-index.css', 'index.json', 'index.html', ...(course.id === 'intro' ? ['specialists.html'] : ['../index.html', 'practice-checks.json']),
        ...lessons.map(({entry}: any) => entry.file), ...(await readdir(path.join(output, 'assets'))).map(file => 'assets/' + file)];
    await writeFile(path.join(output, 'build-manifest.json'), JSON.stringify({version: 1, issue: 'kubohiroya/turbowarp-plus-guides-intro#5',
        course: course.id, lessons: lessons.length,
        sources: Object.fromEntries(await Promise.all(sources.map(async file => [file, sha(await readFile(path.join(root, file)))]))),
        files: Object.fromEntries(await Promise.all(files.map(async file => [file, sha(await readFile(path.join(output, file)))])))}, null, 2) + '\n');
}
