// SPDX-License-Identifier: MPL-2.0
// 実行後のVMの値から、ステージをSVGで描く。
export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const wide=s=>[...String(s)].reduce((n,c)=>n+(/[^\x00-\x7f]/.test(c)?1:.6),0);
export const text=(x,y,s,size,opt='')=>`<text x="${x}" y="${y}" font-family="sans-serif" font-size="${size}" fill="#24384a" ${opt}>${esc(s)}</text>`;
const white=(x,y,s,size)=>`<text x="${x}" y="${y}" font-family="sans-serif" font-size="${size}" fill="#ffffff" text-anchor="middle">${esc(s)}</text>`;
const round=n=>Math.round(n*10)/10;

/** ステージ。変数は上の行、リストはその下に全項目を並べる（実際の表示では長いリストはスクロールする）。 */
export function stageSvg({sprites,monitors,label,backdrop,full},words={length:'長さ',more:'（続きあり）'}){
 let s='',x=10,y=10;
 const variables=monitors.filter(m=>!Array.isArray(m.value)),lists=monitors.filter(m=>Array.isArray(m.value));
 for(const m of variables){
  const w=wide(m.name)*14+wide(m.value)*14+42;
  if(x+w>474){x=10;y+=32}
  const v=wide(m.value)*14+18;
  s+=`<rect x="${x}" y="${y}" width="${round(w)}" height="26" rx="5" fill="#e6f0ff" stroke="#b8c7da"/>`+text(x+8,y+18,m.name,14,'font-weight="bold"')+`<rect x="${round(x+w-v-6)}" y="${y+4}" width="${round(v)}" height="18" rx="5" fill="#ff8c1a"/>`+white(round(x+w-v/2-6),y+18,m.value,14);
  x+=round(w)+8;
 }
 if(variables.length)y+=36;
 x=10;let row=0;
 const w=lists.length>3?110:140;
 for(const m of lists){
  const items=m.value.slice(0,10),h=52+23*Math.max(items.length,1);
  if(x+w>478){x=10;y+=row+8;row=0}
  s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="#e6f0ff" stroke="#b8c7da"/>`+text(x+w/2,y+18,m.name,14,'font-weight="bold" text-anchor="middle"');
  if(!items.length)s+=text(x+w/2,y+42,'（空）',13,'text-anchor="middle"');
  items.forEach((v,i)=>{s+=text(x+8,y+42+23*i,i+1,13)+`<rect x="${x+28}" y="${y+26+23*i}" width="${w-36}" height="21" rx="4" fill="#fc662c"/>`+white(x+28+(w-36)/2,y+42+23*i,v,14)});
  s+=text(x+w/2,y+h-8,m.value.length>10?`${words.length} ${m.value.length}${words.more}`:`${words.length} ${m.value.length}`,13,'text-anchor="middle"');
  x+=w+10;row=Math.max(row,h);
 }
 if(row)y+=row+10;
 let height=y+4;
 if(sprites.length||full){
  height=360;let body=backdrop.replace(/<\?xml[^>]*>/,'');
  for(const t of sprites){
   const k=t.size/100;
   body+=`<g transform="translate(${round(240+t.x)},${round(180-t.y)}) scale(${k}) rotate(${t.style==='all around'?round(t.direction-90):0}) translate(${-t.center[0]},${-t.center[1]})">${t.svg}</g>`;
  }
  for(const t of sprites)if(t.say){
   const lines=[];for(let r=String(t.say);r;r=r.slice(14))lines.push(r.slice(0,14));
   const bw=Math.max(...lines.map(wide))*16+26,h=lines.length*21+17,px=240+t.x,py=180-t.y-t.center[1]*t.size/100+4;
   const bx=Math.min(Math.max(px+4,6),474-bw),by=Math.max(py-h-12,4);
   body+=`<path d="M${round(px+12)} ${round(by+h-2)} L${round(px+8)} ${round(by+h+12)} L${round(px+26)} ${round(by+h-2)}" fill="#ffffff" stroke="#9fb0bf" stroke-width="2"/><rect x="${round(bx)}" y="${round(by)}" width="${round(bw)}" height="${h}" rx="12" fill="#ffffff" stroke="#9fb0bf" stroke-width="2"/><path d="M${round(px+13)} ${round(by+h-1)} H${round(px+25)}" stroke="#ffffff" stroke-width="4"/>`+lines.map((l,i)=>text(round(bx+13),round(by+24+21*i),l,16)).join('');
  }
  s=body+s;
 }
 return {height:height+62,svg:`<g>${text(2,16,label,17,'font-weight="bold"')}<rect x="0" y="26" width="484" height="${height+34}" rx="8" fill="#e5f0ff" stroke="#9fb0bf" stroke-width="2"/><path d="M12 34 V50 M12 35 C18 31 22 39 29 35 V45 C22 49 18 41 12 45" fill="#4cbf56" stroke="#45993d" stroke-width="2"/><path d="M42 34 h8 l5 5 v7 l-5 5 h-8 l-5 -5 v-7 z" fill="#ec5959"/><svg x="2" y="58" width="480" height="${height}" viewBox="0 0 480 ${height}"><rect width="480" height="${height}" fill="#ffffff"/>${s}</svg></g>`};
}
