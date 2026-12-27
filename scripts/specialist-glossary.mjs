// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {analyse,escape,findTerms,glossaryPage,lineAnchor,linkTerms,places,scriptPage,targetScript,targetStyle} from './glossary.ts';

const style = ':root{color-scheme:light dark;--card:light-dark(white,#24273b);--line:light-dark(#ddd,#50536a);--quote:light-dark(#eeeaff,#363054);--hit:light-dark(#fff3c4,#59400a);--muted:light-dark(#596079,#c3c7dc)}body{font:1rem/1.8 system-ui;margin:auto;max-width:1760px;padding:1rem;overflow-wrap:anywhere;background:light-dark(#f6f6fc,#171726)}article{padding:1rem;background:var(--card);border-radius:1rem;margin:1rem auto}a{color:light-dark(#493998,#beb5ff)}article:target{scroll-margin:1rem}ul{padding-left:1.2rem}';
const read = file => readFileSync(file,'utf8');

export function buildGlossary(root, course, lessons, check=false) {
    const docs = join(root,'docs');
    const load = file => read(join(docs,file));
    const save = (file,html) => writeFileSync(join(docs,file),html);
    const parallel = course.id === 'parallel';
    const terms = read(join(root,'story/terms.tsv')).trimEnd().split(/\r?\n/).map(row=>{
        const fields = row.split('\t');
        assert.equal(fields.length,4,row);
        const [id,term,reading,definition] = fields;
        assert.match(id,/^[a-z0-9-]+$/);
        assert.match(reading,/^[ぁ-ゖー]+$/u);
        assert.ok(term.trim() && definition.trim(),id);
        const literal = term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
        const match = [/^[A-Za-z0-9]+$/.test(term) ? '(?<![a-zA-Z0-9])'+literal+'(?![a-zA-Z0-9])' : literal];
        return {id,term,reading,definition,match,explained:[]};
    });
    assert.ok(terms.length);
    const glossary = {title:course.title,scope:{},terms,related:[{label:'入門講座の用語索引',url:'https://kubohiroya.github.io/turbowarp-plus-guides-editor/glossary.html'}]};
    const lines = places(lessons);
    const byUnit = new Map(lessons.map(({entry},i)=>[entry.id,i+1]));
    const page = unit => parallel ? 'talk-lessons/'+unit.slice(-2)+'.html' : unit.startsWith('block-') ? 'blocks/'+unit.slice(6)+'.html' : 'talk-lessons/index.html';
    const editor = unit => 'https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja&project_url='+encodeURIComponent(
        'https://kubohiroya.github.io/turbowarp-plus-guides-'+course.id+'/'+(parallel?'talk-lessons/'+unit+'.sb3':unit.startsWith('block-')?'blocks/'+unit.slice(6)+'-talk-4.0.sb3':'work/'+unit+'-4.0.sb3'));
    const notes = new Map();
    const covered = new Set();
    for (const p of lines) {
        const key = lineAnchor(p.unit,p.line);
        assert.ok(!notes.has(key),key);
        notes.set(key,[]);
        for (const {term:t} of findTerms(p.text,terms)) {
            covered.add(p.unit);
            if (t.explained.length) continue;
            t.explained.push({unit:p.unit,line:p.line});
            notes.get(key).push('<small class="term-note"><b>'+escape(t.term)+'</b>　'+escape(t.definition)+'</small>');
        }
    }
    for (const t of terms) assert.ok(t.explained.length,'未使用語 '+t.term);
    assert.deepEqual([...covered],[...byUnit.keys()]);
    const analysis = analyse(glossary,lessons);
    assert.deepEqual(analysis.problems,[]);
    const files = [...new Set(['index.html','talk-lessons/index.html',...lines.map(p=>page(p.unit))])];
    const nav = file => '<nav class="term-index"><a href="'+(file==='index.html'?'':'../')+'glossary.html">用語索引（'+terms.length+'語）</a></nav>';
    const scripts = [];
    let index = glossaryPage(glossary,analysis,editor,u=>byUnit.get(u),style);
    if (!check) mkdirSync(join(docs,'talk-lessons/scripts'),{recursive:true});
    for (const {entry,manifest,source} of lessons) {
        const unit = entry.id, file = 'scripts/'+unit+'.html';
        const target = page(unit);
        scripts.push(file);
        index = index.replaceAll('talk-lessons/index.html#'+unit+'--',target+'#'+unit+'--');
        if (!check) {
            const html = scriptPage(entry,manifest,source,escape(editor(unit)),style)
                .replaceAll('../index.html#'+unit+'--','../../'+target+'#'+unit+'--');
            save('talk-lessons/'+file,html);
        }
        const script = load('talk-lessons/'+file);
        for (const p of lines.filter(p=>p.unit===unit)) assert.ok(script.includes('id="'+p.line+'"'),unit+'/'+p.line);
    }
    if (!check) save('glossary.html',index);
    const glossaryHtml = load('glossary.html');
    assert.ok(glossaryHtml.includes(index.slice(index.indexOf('<nav>')).trim()),'用語索引を再生成してください');
    for (const file of files) {
        const group = lines.filter(p=>page(p.unit)===file);
        let html = load(file);
        if (!check) {
            const link = nav(file);
            html = html.replace(/<nav class="term-index">.*?<\/nav>/g,'').replace(/<h1\b[^>]*>.*?<\/h1>/s,m=>m+link);
            if (group.length) {
                let offset = 0;
                const seen = new Map();
                for (const p of group) {
                    const id = lineAnchor(p.unit,p.line);
                    if (!seen.has(p.sceneOrder)) seen.set(p.sceneOrder,new Set());
                    const render = text => linkTerms(text,p.unit,p.line,p.sceneOrder,seen.get(p.sceneOrder),glossary,analysis,'../glossary.html');
                    const plain = escape(p.text);
                    let at, end, body;
                    if (parallel) {
                        const start = html.indexOf('</b>　',offset);
                        assert.ok(start>=0,id);
                        at = start+5;
                        end = html.indexOf('</p>',at);
                        const rich = html.slice(at,end);
                        assert.equal(rich.replaceAll(/<\/?strong>/g,''),plain.replaceAll("'",'&#x27;'),id);
                        body = rich.split(/(<\/?strong>)/g).map(part=>part.startsWith('<')?part:render(part.replaceAll('&quot;','"').replaceAll('&#x27;',"'").replaceAll('&gt;','>').replaceAll('&lt;','<').replaceAll('&amp;','&'))).join('');
                    } else {
                        const block = file.startsWith('blocks/');
                        const prefix = block ? '.svg"><p>' : '</strong>：';
                        const raw = block || course.id==='vibe-coding' ? plain : plain.replaceAll('\n','<br>');
                        const start = html.indexOf(prefix+raw,offset);
                        assert.ok(start>=0,id+' '+raw.slice(0,35));
                        at = start+prefix.length;
                        end = at+raw.length;
                        body = render(p.text);
                    }
                    const marked = '<span class="term-line" id="'+id+'">'+body+'</span>'+notes.get(id).join('');
                    html = html.slice(0,at)+marked+html.slice(end);
                    offset = at+marked.length;
                }
                html = html.replace('</main>','<style>'+targetStyle+'.term-note{display:block;padding:.4em .7em;margin:.4em 0;border-inline-start:3px solid #9186db;font-size:.92em;line-height:1.65}.term-line:target{outline:2px solid #d8a62c;scroll-margin:5rem}</style>'+targetScript+'</main>');
            }
            save(file,html);
        }
        assert.ok(html.includes(nav(file)),file);
        for (const p of group) {
            const key = lineAnchor(p.unit,p.line);
            assert.equal(html.split('id="'+key+'"').length,2,key);
            for (const note of notes.get(key)) assert.ok(html.includes(note),key);
        }
        for (const t of terms) if (page(t.explained[0].unit)===file) assert.ok(html.includes('href="../glossary.html#term-'+t.id+'"'),t.id);
    }
    console.log(course.id,lessons.length+'単元',terms.length+'語',lines.length+'セリフ');
    return ['../glossary.html',...scripts];
}
