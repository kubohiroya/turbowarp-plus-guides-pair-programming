// SPDX-License-Identifier: MPL-2.0
// 「画面を操作した後」の図を作り、台詞に付ける：npm run figures:screens [-- 単元ID ...]
//
// 定義は scripts/screen-figures.mjs。実際の Plus Editor で steps の操作をして、出た画面を ui-svg.mjs でSVGに写す。
// text は図の中に出ているはずの文字。出ていなければ、図を作らずに止まる。
// --locale=en は英語の画面を操作して story/locales/en に図だけを書く。定義の文字は t() を通し、訳は各単元の resultLabels に置く。
// 先に npm i --no-save playwright が要る。PLUS_EDITOR_URL と CHROMIUM で使うものを変えられる。
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import {Catalog,readUnit} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';
import {screens} from './screen-figures.mjs';
import {screen} from './ui-svg.mjs';
import {publish} from '@kubohiroya/turbowarp-plus-guides-template/src/attach-figure.mjs';
const {chromium}=await import('playwright').catch(()=>createRequire(import.meta.url)('playwright'));
const editor=process.env.PLUS_EDITOR_URL||'https://kubohiroya.github.io/turbowarp-plus-editor/editor.html';
const only=new Set(process.argv.slice(2).filter(a=>!a.startsWith('--'))),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const locale=process.argv.find(a=>a.startsWith('--locale='))?.slice(9),lang=locale??'ja';
const course=JSON.parse(await fs.readFile('story/course.json','utf8'));
const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});
/** 部品（または四角）を全部含む範囲。 */
async function around(list,pad=0){
 const boxes=await Promise.all([list].flat().map(async x=>typeof x.boundingBox==='function'?await x.boundingBox():x));assert.ok(boxes.every(Boolean),'not visible');
 const x=Math.min(...boxes.map(b=>b.x))-pad,y=Math.min(...boxes.map(b=>b.y))-pad;
 return {x,y,width:Math.max(...boxes.map(b=>b.x+b.width))+pad-x,height:Math.max(...boxes.map(b=>b.y+b.height))+pad-y};
}
try{
 for(const [id,byAnchor] of Object.entries(screens)){
  if(only.size&&!only.has(id))continue;
  const lesson=course.lessons.find(l=>l.id===id);assert.ok(lesson,id);
  const words=locale&&await readUnit(`story/locales/${locale}`,id),catalog=locale&&new Catalog(`${locale}/${id}`,words.common,words.strings,words.resultLabels);
  const t=v=>locale?catalog.text(v):v;
  // 同じ単元の図は、同じ画面で続けて操作して作る。
  let page,context;
  for(const [anchor,source] of Object.entries(byAnchor)){
   const f=locale?{...source,alt:words.lines[anchor].figure.alt.en,caption:words.lines[anchor].figure.caption.en}:source;
   if(!page||f.open){
    await context?.close();context=await browser.newContext({viewport:f.viewport??{width:1280,height:800},locale:lang});
    if(process.env.FIGURE_ROUTES)await (await import(process.env.FIGURE_ROUTES)).routes(context);
    page=await context.newPage();
    const url=new URL(editor);url.searchParams.set('lang',lang);
    if(f.open&&f.open!==true){const bytes=await fs.readFile(f.open);await page.route('https://result-figure.invalid/**',r=>r.fulfill({body:bytes,headers:{'access-control-allow-origin':'*'}}));url.searchParams.set('project_url','https://result-figure.invalid/'+encodeURIComponent(f.open.split('/').pop()))}
    await f.before?.(page);
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.vm?.runtime.targets.length>1&&document.querySelector('.blocklyBlockCanvas'),null,{timeout:180000});await page.waitForTimeout(2500);
   }
   const shots=[f.steps].flat(),parts=[];
   for(const step of shots){
    const s=await step(page,t);await page.waitForTimeout(s.wait??500);
    const clip=await around(s.clip,s.pad??0),marks=await Promise.all((s.marks??[]).map(m=>around(m)));
    const r=await page.evaluate(screen,{clip,marks});
    if(r.skipped.length)console.log('  写せない部品:',[...new Set(r.skipped)].join(' / '));
    const plain=r.svg.replace(/<[^>]*>/g,'');for(const x of s.text??[])assert.ok(plain.includes(t(x)),`${id} ${anchor}: 「${t(x)}」がない`);
    parts.push({...r,label:s.label});
   }
   let y=0,body='';const w=Math.ceil(Math.max(...parts.map(p=>p.width))+8);
   for(const p of parts){y+=4;if(p.label){body+=`<text x="6" y="${y+16}" font-family="sans-serif" font-size="16" font-weight="bold" fill="#24384a">${esc(p.label)}</text>`;y+=24}
    body+=p.svg.replace(/^<svg xmlns="[^"]*" /,`<svg x="4" y="${y}" `);y+=p.height+4}
   const h=Math.ceil(y),svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(f.alt)}"><title>${esc(f.caption)}</title><rect width="${w}" height="${h}" fill="#f9f9f9"/>${body}</svg>\n`;
   if(locale){
    const file=`story/locales/${locale}/figures/results/${id.slice(course.id.length+1)}-${anchor}.svg`;
    await fs.mkdir(file.slice(0,file.lastIndexOf('/')),{recursive:true});await fs.writeFile(file,svg);
   }else await publish({course,lesson,anchor,svg,figure:f});console.log(id,anchor,w+'x'+h,Math.round(svg.length/1024)+'KB');
  }
  await context.close();
 }
}finally{await browser.close()}
