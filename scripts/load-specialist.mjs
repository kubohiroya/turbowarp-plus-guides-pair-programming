// SPDX-License-Identifier: MPL-2.0
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {buildGlossary} from './specialist-glossary.mjs';
const root = fileURLToPath(new URL('../',import.meta.url));
const course = JSON.parse(readFileSync(root+'story/course.json','utf8'));
let lessons;
if (course.id==='parallel') {
    lessons = course.lessons.map(entry=>{
        const source = readFileSync(root+'docs/talk-lessons/'+entry.id.slice(-2)+'.k4.yml','utf8');
        const doc = JSON.parse(source);
        const sections = Object.entries(doc.scenes).map(([id,actions])=>({
            id,title:doc.variables[id+'_title'],steps:actions.flatMap(action=>{
                const name = Object.keys(action)[0];
                if (!name.endsWith('.say')) return [];
                const {anchor,text} = action[name];
                return [{id:anchor,text:typeof text==='string'?text:text.map(t=>typeof t==='string'?t:t.span.text).join('')}];
            })
        }));
        return {entry,source,manifest:{title:doc.variables.title,sections}};
    });
} else {
    const {readCourse} = await import('./lesson-dsl.ts');
    lessons = (await readCourse(root)).lessons;
    if (course.id==='kamishibai-authoring') {
        const {readBlockLessons} = await import('./block-lessons.ts');
        for (const l of await readBlockLessons(root)) lessons.push({...l,entry:{id:'block-'+l.id}});
    }
}
export const glossaryFiles = buildGlossary(root,course,lessons,process.argv.includes('--check'));
