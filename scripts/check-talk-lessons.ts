// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {unzipSync, strFromU8} from 'fflate';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.join(root, 'docs/talk-lessons');
const readJSON = async (file: string) => JSON.parse(await readFile(file, 'utf8'));
const index = await readJSON(path.join(out, 'index.json'));
const build = await readJSON(path.join(out, 'build-manifest.json'));
const checks = await readJSON(path.join(out, 'practice-checks.json'));
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
assert.equal(index.lessons.length, 6); assert.equal(checks.length, 6);
for (const [base, entries] of [[root, build.sources], [out, build.files]] as const) {
    for (const [file, expected] of Object.entries(entries)) assert.equal(hash(await readFile(path.join(base, file))), expected, file + ' must be rebuilt');
}
const targets = new Set(['editor.greenFlag', 'sprite.list', 'project.search', 'code.find', 'code.workspace',
    'editor.fileMenu', 'editor.pair', 'editor.account']);
let steps = 0, references = 0, blocks = 0;
async function localReference(url: string, base: string) {
    let resolved: string | undefined;
    const href = new URL(url, 'https://lesson.invalid/talk-lessons/' + base);
    if (href.host === 'lesson.invalid') resolved = path.join(root, 'docs', decodeURIComponent(href.pathname));
    const introPrefix = 'https://kubohiroya.github.io/turbowarp-plus-guides-editor/features/';
    if (url.startsWith(introPrefix) && process.env.INTRO_FEATURE_DOCS) {
        resolved = path.join(process.env.INTRO_FEATURE_DOCS, decodeURIComponent(new URL(url).pathname.split('/features/')[1]!));
    }
    if (!resolved) {assert.equal(href.protocol, 'https:'); return;}
    if (href.pathname.endsWith('/')) resolved = path.join(resolved, 'index.html');
    const data = await readFile(resolved);
    if (href.hash) assert.ok(data.toString().includes('id="' + decodeURIComponent(href.hash.slice(1)) + '"'), url + ' fragment');
}
for (const item of index.lessons) {
    const lesson = await readJSON(path.join(out, item.file));
    assert.equal(lesson.version, 1); assert.equal(lesson.id, item.id);
    assert.equal(lesson.isolateBroadcasts, true); assert.equal(lesson.title, item.title);
    assert.ok(lesson.summary.length > 15 && !lesson.summary.includes('\n'));
    assert.deepEqual(lesson.sections.map((section: any) => section.id), ['motivation', 'feature', 'practice', 'more']);
    assert.deepEqual(lesson.sections.map((section: any) => section.title), ['動機', '機能', '使い方', '補足']);
    assert.deepEqual(lesson.sections[0].steps.map((step: any) => step.actor), ['moko', 'pura', 'moko']);
    assert.equal(lesson.sections[1].steps.at(-1).actor, 'moko');
    assert.ok(lesson.sections[2].steps.length >= 5);
    const stepIds = new Set();
    for (const section of lesson.sections) for (const step of section.steps) {
        assert.ok(!stepIds.has(step.id), lesson.id + ' duplicate step'); stepIds.add(step.id); steps++;
        assert.ok(step.text.trim().length > 5 && ['pura', 'moko'].includes(step.actor));
        assert.ok(!step.text.includes('作品全体検索') && !step.text.includes('作品全体の検索'), lesson.id + ' search wording');
        for (const actor of ['pura', 'moko']) assert.ok(targets.has(step.placement[actor].target), step.id + ' target');
        assert.deepEqual(step.placement.pura, step.placement.moko, lesson.id + ' companions must share an anchor');
        if (step.stamp) await localReference(step.stamp.src, item.file);
        const urls = new Set();
        for (const reference of step.links || []) {
            assert.ok(reference.label); assert.ok(!urls.has(reference.url), lesson.id + ' duplicate reference in ' + step.id);
            urls.add(reference.url); await localReference(reference.url, item.file); references++;
        }
    }
    for (const actor of Object.values(lesson.actors) as any[]) {
        await localReference(actor.icon, item.file);
        const archive = unzipSync(await readFile(path.join(out, actor.sprite)));
        const sprite = JSON.parse(strFromU8(archive['sprite.json']));
        assert.equal(sprite.isStage, false); assert.equal(sprite.visible, false);
        assert.equal(Object.keys(sprite.blocks).length, 0);
        for (const costume of sprite.costumes) {assert.ok(archive[costume.md5ext]); assert.equal(costume.dataFormat, 'svg', 'Characters are drawings');}
    }
    const archive = unzipSync(await readFile(path.join(out, lesson.sprite)));
    const sprite = JSON.parse(strFromU8(archive['sprite.json']));
    assert.equal(sprite.isStage, false); assert.ok(sprite.name.startsWith('講座：'));
    assert.ok(Object.keys(sprite.blocks).length >= 8); blocks += Object.keys(sprite.blocks).length;
    const variableIds = new Set(Object.keys(sprite.variables)), listIds = new Set(Object.keys(sprite.lists));
    const messages = sprite.broadcasts;
    const definitions = new Set(Object.values(sprite.blocks).filter((b: any) => b.opcode === 'procedures_prototype').map((b: any) => b.mutation.proccode));
    for (const [id, b] of Object.entries(sprite.blocks) as Array<[string, any]>) {
        assert.ok(b.opcode); assert.equal(b.topLevel, b.parent === null);
        for (const ref of [b.next, b.parent]) if (ref) assert.ok(sprite.blocks[ref], id + ' dangling edge');
        if (b.fields.VARIABLE) assert.ok(variableIds.has(b.fields.VARIABLE[1]), id + ' variable must be local');
        if (b.fields.LIST) assert.ok(listIds.has(b.fields.LIST[1]), id + ' list must be local');
        if (b.fields.BROADCAST_OPTION) assert.equal(messages[b.fields.BROADCAST_OPTION[1]], b.fields.BROADCAST_OPTION[0]);
        if (b.opcode === 'procedures_call') assert.ok(definitions.has(b.mutation.proccode), id + ' missing procedure');
        for (const input of Object.values(b.inputs) as any[]) for (const value of input.slice(1)) {
            if (typeof value === 'string') assert.ok(sprite.blocks[value], id + ' dangling input');
            if (Array.isArray(value) && value[0] === 11) assert.equal(messages[value[2]], value[1]);
        }
    }
    for (const costume of sprite.costumes) assert.ok(archive[costume.md5ext]);
    const check = checks.find((check: any) => check.id === lesson.id);
    assert.ok(check?.key); assert.equal(check.fixture, lesson.sprite);
    for (const name of Object.keys(check.variables || {})) assert.ok(Object.values(sprite.variables).some((variable: any) => variable[0] === name));
}
console.log(JSON.stringify({course: index.course, lessons: 6, sections: 24, steps, references, blocks, status: 'passed'}));
