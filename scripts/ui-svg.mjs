// SPDX-License-Identifier: MPL-2.0
// 実際の Plus Editor に今出ている画面（メニュー・引出し・入力欄など）を、位置・色・文字のままSVGへ写す。
/** ページの中で動かす。clip は写す範囲、marks は赤い枠で囲む四角、sprites はステージに描くスプライト。 */
export async function screen({clip,marks=[],sprites=[],backdrop=''}){
 const NS='http://www.w3.org/2000/svg',round=n=>Math.round(n*10)/10,skipped=[];
 const el=(tag,attrs={})=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))if(v!==''&&v!=null)e.setAttribute(k,typeof v==='number'?round(v):v);return e};
 const clear=c=>!c||c==='transparent'||/rgba\(.*, 0\)$/.test(c)||/\/ 0\)$/.test(c);
 const hit=r=>r.right>clip.x&&r.left<clip.x+clip.width&&r.bottom>clip.y&&r.top<clip.y+clip.height;
 const files=new Map();
 const read=async src=>{if(!files.has(src))files.set(src,await (async()=>{
  const m=src.match(/^data:image\/svg\+xml[^,]*?(;base64)?,(.*)$/s);
  if(m)return m[1]?new TextDecoder().decode(Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0))):decodeURIComponent(m[2]);
  if(/\.svg([?#]|$)/.test(src)||src.startsWith('blob:')){const r=await fetch(src).catch(()=>null);const t=r?.ok?await r.text():'';return t.includes('<svg')?t:null}
  return null})());return files.get(src)};
 const DROP=new Set(['script','style','foreignobject','title','desc','metadata','defs','filter','mask','clippath','pattern','lineargradient','radialgradient','animate','animatetransform']);
 const PROPS=['fill','fill-opacity','stroke','stroke-width','stroke-opacity','stroke-linecap','stroke-linejoin','stroke-dasharray','font-family','font-size','font-weight','opacity','dominant-baseline','text-anchor','fill-rule'];
 /** グラデーションは最初の色、模様は無地にする（url() は会話の図で使えない）。 */
 const flat=(v,node)=>{const id=v.match(/url\("?[^#]*#([^")]+)"?\)/)?.[1],stop=id&&node.ownerDocument.getElementById(id)?.querySelector('stop');
  return stop?stop.getAttribute('stop-color')||stop.style.stopColor||'#9aa7b8':node.classList?.contains('blocklyMainBackground')?'#f9f9f9':'none'};
 /** 画像にかかった明るさ・白黒の効果を、色へ反映する。 */
 const dye=(e,filter)=>{const k=+(filter.match(/brightness\(([\d.]+)\)/)?.[1]??1),gray=/grayscale\(1\)/.test(filter);if(k===1&&!gray)return e;
  const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});c.canvas.width=c.canvas.height=1;
  for(const n of [e,...e.querySelectorAll('*')])for(const a of ['fill','stroke']){const v=n.getAttribute(a);if(!v||v==='none')continue;c.fillStyle='#000';c.fillStyle=v;c.fillRect(0,0,1,1);let [r,g,b]=c.getImageData(0,0,1,1).data;if(gray)r=g=b=.2126*r+.7152*g+.0722*b;n.setAttribute(a,`rgb(${[r,g,b].map(x=>Math.min(255,Math.round(x*k))).join(',')})`)}
  return e};
 /** SVGの部品を写す。live は画面に出ているもの（計算後の色を使う）。 */
 async function copy(node,live,inherited={}){
  if(node.nodeType===3)return document.createTextNode(node.textContent.replace(/\u00a0/g,' '));
  if(node.nodeType!==1||DROP.has(node.localName.toLowerCase()))return null;
  const style=live?getComputedStyle(node):null;
  if(style&&(style.display==='none'||style.visibility==='hidden'))return null;
  if(node.localName==='image'){
   const t=await read(new URL(node.getAttribute('href')??node.getAttribute('xlink:href')??'',location.href).href);
   if(!t){skipped.push('image');return null}
   const inner=await picture(t,0,0,0,0);for(const n of ['x','y','width','height'])if(node.getAttribute(n))inner.setAttribute(n,node.getAttribute(n));
   if(!node.getAttribute('transform'))return inner;const g=el('g',{transform:node.getAttribute('transform')});g.append(inner);return g;
  }
  const e=el(node.localName);
  for(const a of node.attributes){const n=a.localName.toLowerCase(),v=a.value;
   if(!live&&(n==='fill'||n==='stroke')&&/url\(/.test(v)){e.setAttribute(n,flat(v,node));continue}
   if(['class','style','id','filter','src','mask','clip-path','href'].includes(n)||/^(on|data-|aria-)/.test(n)||/url\(|@import/i.test(v)||a.prefix==='xmlns'||n==='xmlns'||/^(inkscape|sodipodi|sketch|serif|xml|vectornator|bx)$/.test(a.prefix??''))continue;
   e.setAttribute(a.localName,v)}
  if(!live)for(const m of (node.getAttribute('style')??'').matchAll(/([a-z-]+)\s*:\s*([^;]+)/g))if(PROPS.includes(m[1]))e.setAttribute(m[1],/url\(/.test(m[2])?flat(m[2],node):m[2].trim());
  const own={};
  if(style){
   for(const p of PROPS){const v=style.getPropertyValue(p);own[p]=v;if(v&&/url\(/.test(v)){if(p==='fill'||p==='stroke')e.setAttribute(p,flat(v,node))}else if(v&&inherited[p]!==v)e.setAttribute(p,v)}
   if(style.transform!=='none'&&!node.getAttribute('transform')){const m=new DOMMatrix(style.transform);e.setAttribute('transform',`matrix(${[m.a,m.b,m.c,m.d,m.e,m.f].map(n=>Math.round(n*1000)/1000).join(' ')})`)}
  }
  for(const c of node.childNodes){const k=await copy(c,live,own);if(k)e.append(k)}
  return e;
 }
 async function picture(source,x,y,w,h){
  const root=new DOMParser().parseFromString(source,'image/svg+xml').documentElement,e=await copy(root,false);
  for(const n of ['x','y','width','height'])e.removeAttribute(n);
  for(const [k,v] of Object.entries({x,y,width:w,height:h}))e.setAttribute(k,round(v));
  if(!root.getAttribute('viewBox')&&root.getAttribute('width'))e.setAttribute('viewBox',`0 0 ${parseFloat(root.getAttribute('width'))} ${parseFloat(root.getAttribute('height'))}`);
  return e;
 }
 const word=(out,s,r,style)=>{
  if(!s.trim())return;const size=parseFloat(style.fontSize);
  const t=el('text',{x:r.left,y:r.top+r.height/2+size*.36,'font-family':'sans-serif','font-size':size,'font-weight':+style.fontWeight>=600?'bold':'',fill:style.color,textLength:r.width,lengthAdjust:'spacingAndGlyphs'});
  t.textContent=s.trimEnd();out.append(t);
 };
 function texts(node,out,style){
  const s=node.textContent,range=document.createRange();let line=null;
  const flush=()=>{if(line)word(out,line.s,{left:line.l,top:line.t,width:line.r-line.l,height:line.h},style);line=null};
  for(let i=0;i<s.length;i++){range.setStart(node,i);range.setEnd(node,i+1);const r=range.getClientRects()[0];if(!r||!r.width)continue;
   if(line&&Math.abs(r.top-line.t)>3)flush();
   if(!line){if(!s[i].trim())continue;line={s:'',l:r.left,t:r.top,h:r.height,r:r.right}}
   line.s+=s[i];if(s[i].trim())line.r=Math.max(line.r,r.right)}
  flush();
 }
 const modal=[];
 async function paint(node,out){
  if(node.nodeType===3){const st=getComputedStyle(node.parentElement);if(st.visibility!=='hidden')texts(node,out,st);return}
  if(node.nodeType!==1)return;
  if(node.localName==='dialog'&&node.matches(':modal')&&!modal.includes(node)){modal.push(node);return}
  const style=getComputedStyle(node);
  // 切り取る入れ物からはみ出して出る部品（サブメニューなど）は、最後に上へ描く。
  if(!modal.includes(node)&&(style.position==='fixed'||style.position==='absolute')){let c=node.parentElement;const stop=style.position==='fixed'?null:node.offsetParent;while(c&&c!==stop&&c!==document.body&&getComputedStyle(c).overflowY==='visible'&&getComputedStyle(c).overflowX==='visible')c=c.parentElement;
   if(c&&c!==stop&&c!==document.body){const a=node.getBoundingClientRect(),b=c.getBoundingClientRect();if(a.width&&a.height&&(a.left<b.left-2||a.right>b.right+2||a.top<b.top-2||a.bottom>b.bottom+2)){modal.push(node);return}}}
  if((!node.checkVisibility()&&style.display!=='contents')||style.display==='none'||+style.opacity===0||['SCRIPT','STYLE','NOSCRIPT','TEMPLATE'].includes(node.tagName))return;
  const r=node.getBoundingClientRect(),shown=style.visibility!=='hidden'&&r.width>0&&r.height>0&&hit(r);
  if(+style.opacity<1){const g=el('g',{opacity:+style.opacity});out.append(g);out=g}
  // 形を mask で切り抜いて、背景の色で塗る印（パネルの見出しなど）は、その形を同じ色で描く。
  const stencil=(style.maskImage||style.webkitMaskImage||'').match(/^url\("?(.*?)"?\)$/s);
  if(shown&&stencil&&node.tagName==='IMG'){const t=await read(stencil[1].replace(/\\"/g,'"'));
   if(t){const e=await picture(t,r.left,r.top,r.width,r.height);for(const n of e.querySelectorAll('*'))for(const a of ['fill','stroke']){const v=n.getAttribute(a);if(v&&v!=='none')n.setAttribute(a,style.backgroundColor)}out.append(e);return}}
  if(shown&&!(node instanceof SVGElement)){
   const corners=['TopLeft','TopRight','BottomRight','BottomLeft'].map(c=>Math.min(parseFloat(style['border'+c+'Radius'])||0,r.width/2,r.height/2)),radius=corners.every(c=>c===corners[0])?corners[0]:0;
   const box=(i,attrs)=>{const x=r.left+i,y=r.top+i,w=Math.max(0,r.width-2*i),h=Math.max(0,r.height-2*i);if(corners.every(c=>c===corners[0]))return el('rect',{x,y,width:w,height:h,rx:radius||'',...attrs});const [a,b,c,d]=corners.map(round);
    return el('path',{d:`M${round(x+a)} ${round(y)} H${round(x+w-b)} q${b} 0 ${b} ${b} V${round(y+h-c)} q0 ${c} ${-c} ${c} H${round(x+d)} q${-d} 0 ${-d} ${-d} V${round(y+a)} q0 ${-a} ${a} ${-a} z`,...attrs})};
   const b=['Top','Right','Bottom','Left'].map(s=>style['border'+s+'Style']==='none'||clear(style['border'+s+'Color'])?0:parseFloat(style['border'+s+'Width']));
   const same=b.every(x=>x===b[0]),bg=clear(style.backgroundColor)?'none':style.backgroundColor;
   if(style.boxShadow!=='none'&&!clear(style.boxShadow.match(/^rgba?\([^)]*\)/)?.[0])&&!/inset/.test(style.boxShadow)&&bg!=='none')out.append(el('rect',{x:r.left-2,y:r.top,width:r.width+4,height:r.height+3,rx:radius+2,fill:'#000000','fill-opacity':'0.12'}));
   if(bg!=='none'||(same&&b[0]))out.append(box(same?b[0]/2:0,{fill:bg,'stroke-dasharray':same&&b[0]&&style.borderTopStyle==='dashed'?'6 4':'',stroke:same&&b[0]?style.borderTopColor:'','stroke-width':same&&b[0]?b[0]:''}));
   if(!same)for(const [i,q] of [[0,[r.left,r.top,r.width,b[0]]],[1,[r.right-b[1],r.top,b[1],r.height]],[2,[r.left,r.bottom-b[2],r.width,b[2]]],[3,[r.left,r.top,b[3],r.height]]])if(b[i])out.append(el('rect',{x:q[0],y:q[1],width:q[2],height:q[3],fill:style['border'+['Top','Right','Bottom','Left'][i]+'Color']}));
   const image=style.backgroundImage.match(/^url\("?(.*?)"?\)/s);
   if(image){const t=await read(image[1].replace(/\\"/g,'"'));if(t){const k=Math.min(r.width,r.height,parseFloat(style.backgroundSize)||999);out.append(await picture(t,r.left+(r.width-k)/2,r.top+(r.height-k)/2,k,k))}}
  }
  if(node.tagName==='IMG'){if(shown){const t=await read(node.currentSrc||node.src);if(t)out.append(dye(await picture(t,r.left,r.top,r.width,r.height),style.filter));else skipped.push('img '+(node.alt||node.src.slice(0,60)))}return}
  if(node.localName==='svg'){if(shown){const e=await copy(node,true);for(const n of ['x','y','width','height','transform'])e.removeAttribute(n);for(const [k,v] of Object.entries({x:r.left,y:r.top,width:r.width,height:r.height}))e.setAttribute(k,round(v));if(!node.getAttribute('viewBox'))e.setAttribute('viewBox',`0 0 ${round(r.width)} ${round(r.height)}`);out.append(e)}return}
  if(node.tagName==='CANVAS'){
   if(shown){if(sprites.length||backdrop){const g=el('svg',{x:r.left,y:r.top,width:r.width,height:r.height,viewBox:'0 0 480 360'});g.append(el('rect',{width:480,height:360,fill:'#ffffff'}));if(backdrop)g.append(await picture(backdrop,0,0,480,360));
     for(const t of sprites){const k=t.size/100,s=await copy(new DOMParser().parseFromString(t.svg,'image/svg+xml').documentElement,false),h=el('g',{transform:`translate(${round(240+t.x)},${round(180-t.y)}) scale(${k}) translate(${-t.center[0]},${-t.center[1]})`});h.append(s);g.append(h)}out.append(g)}else skipped.push('canvas')}return}
  if(['INPUT','TEXTAREA'].includes(node.tagName)){
   if(shown&&['checkbox','radio'].includes(node.type)){if(style.appearance!=='none'){const c=r.width/2,round_=node.type==='radio';out.append(el('rect',{x:r.left+1,y:r.top+1,width:r.width-2,height:r.height-2,rx:round_?c:2,fill:node.checked?'#0b6fe8':'#ffffff',stroke:'#767676'}));if(node.checked&&round_)out.append(el('circle',{cx:r.left+c,cy:r.top+c,r:c*.45,fill:'#ffffff'}));else if(node.checked)out.append(el('path',{d:`M${round(r.left+r.width*.25)} ${round(r.top+r.height*.52)} l${round(r.width*.18)} ${round(r.height*.2)} l${round(r.width*.33)} ${round(-r.height*.42)}`,fill:'none',stroke:'#ffffff','stroke-width':2}))}return}
   const s=node.value||node.placeholder;if(shown&&s&&node.type!=='range'){const c=document.createElement('canvas').getContext('2d');c.font=style.font;const p=parseFloat(style.paddingLeft)+(parseFloat(style.borderLeftWidth)||0),lh=parseFloat(style.lineHeight)||parseFloat(style.fontSize)*1.4,rows=s.split('\n');
     const free=r.width-p-parseFloat(style.paddingRight),one=node.tagName==='INPUT';
     rows.forEach((row,i)=>{while(c.measureText(row).width>free&&row.length>1)row=row.slice(0,-1);const w=c.measureText(row).width,x=style.textAlign==='center'?r.left+(r.width-w)/2:r.left+p;const y=one?r.top+r.height/2-lh/2:r.top+parseFloat(style.paddingTop)+i*lh;if(y+lh<=r.bottom+2)word(out,row,{left:x,top:y,width:w,height:lh},{fontSize:style.fontSize,fontWeight:style.fontWeight,color:node.value?style.color:'#8a93a3'})})}
   return}
  if(node.tagName==='SELECT'){if(shown)word(out,(node.selectedOptions[0]?.textContent??'')+' ▾',{left:r.left+8,top:r.top,width:Math.min(r.width-14,[...(node.selectedOptions[0]?.textContent??'')].length*parseFloat(style.fontSize)+16),height:r.height},style);return}
  // はみ出した中身は、入れ子のsvgで切り取る（clipPath は会話の図で使えない）。
  let into=out;
  if(style.overflowX!=='visible'||style.overflowY!=='visible'){if(!hit(r)||!r.width||!r.height){if(style.position!=='static')return;if(r.width&&r.height)return}else{const e=el('svg',{x:r.left,y:r.top,width:r.width,height:r.height,viewBox:`${round(r.left)} ${round(r.top)} ${round(r.width)} ${round(r.height)}`});out.append(e);into=e}}
  const order=[...node.childNodes].map((c,i)=>{const s=c.nodeType===1?getComputedStyle(c):null;return {c,i,z:s&&s.position!=='static'?(parseInt(s.zIndex)||0)+.5:0}}).sort((a,b)=>a.z-b.z||a.i-b.i);
  for(const o of order)await paint(o.c,into);
  if(node.shadowRoot)for(const c of node.shadowRoot.childNodes)await paint(c,into);
 }
 const svg=el('svg',{width:clip.width,height:clip.height,viewBox:`${round(clip.x)} ${round(clip.y)} ${round(clip.width)} ${round(clip.height)}`});
 await paint(document.body,svg);
 for(let i=0;i<modal.length;i++)await paint(modal[i],svg);
 for(const m of marks)svg.append(el('rect',{x:m.x-3,y:m.y-3,width:m.width+6,height:m.height+6,rx:7,fill:'none',stroke:'#e5243b','stroke-width':4}));
 // 何も描いていない入れ物は外す。
 for(const e of [...svg.querySelectorAll('svg,g')].reverse())if(!e.childNodes.length)e.remove();
 return {svg:new XMLSerializer().serializeToString(svg),width:round(clip.width),height:round(clip.height),skipped};
}
