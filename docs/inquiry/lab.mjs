const $=id=>document.getElementById(id);
const cases=[
  ['R1','星の庭','B1だけ。完全な書名でも探せる'],
  ['R1','星','B1、B5。最初の一致で止まらない'],
  ['R1','地図','B2、B5。途中から一致し、前のB1は消える'],
  ['R2','山','0件、該当なし。前の一覧が残らない'],
  ['R2','空文字（何も入力せず確定）','0件、文字を入れてね']
];
cases.forEach(([req,term,expected],i)=>{
  const id='T'+(i+1);
  const field=document.createElement('fieldset');
  field.innerHTML=`<legend>${id} ／ ${req}　${term}</legend>期待値　${expected}
  <label>自作版の結果 <select id="${id}"><option>未実施</option><option>一致</option><option>不一致</option></select></label>
  <label>実際の表示と再現メモ<textarea id="${id}note"></textarea></label>`;
  $('cases').append(field);
});
const fields=[...document.querySelectorAll('textarea,select')];
const snapshot=()=>Object.fromEntries(fields.map(f=>[f.id,f.value]));
function update(){
  const count=fields.filter(f=>f.tagName==='SELECT'&&f.value!=='未実施'&&$(f.id+'note').value.trim()).length;
  $('progress').textContent='判定とメモのある試験 '+count+'/5';
}
for(const f of fields){
  if(!f.options) f.maxLength=5000;
  const paper=document.createElement('span');
  paper.className='paper';
  f.after(paper);
  f.oninput=()=>{update();$('status').textContent='変更あり。終了前に保存してください。';};
}
window.addEventListener('beforeprint',()=>{
  for(const f of fields) f.nextElementSibling.textContent=f.value||'未記入';
});
$('print').onclick=()=>window.print();
$('save').onclick=()=>{
  const record={format:'library-inquiry-1',entries:snapshot()};
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}));
  link.download='library-inquiry.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  $('status').textContent='ダウンロード先にJSONがあることを確認してください。';
};
$('load').onchange=async e=>{
  const file=e.target.files[0];
  if(!file)return;
  try{
    if(file.size>1000000)throw Error();
    const {format,entries}=JSON.parse(await file.text());
    if(format!=='library-inquiry-1'||!entries||Object.keys(entries).length!==fields.length)throw Error();
    for(const f of fields){
      const v=entries[f.id];
      if(typeof v!=='string'||v.length>5000||
          (f.options&&![...f.options].some(o=>o.value===v)))throw Error();
    }
    if(fields.some(f=>f.value&&f.value!=='未実施')&&!confirm('現在の記入内容を読み込むファイルで置き換えますか？'))return;
    for(const f of fields)f.value=entries[f.id];
    update();
    $('status').textContent='記録を読み込みました。';
  }catch{
    $('status').textContent='形式を確認してください。記入内容は変更していません。';
  }finally{e.target.value='';}
};
update();
for(const id of ['save','print','load']) $(id).disabled=false;
try{
  const response=await fetch('books.csv');
  if(!response.ok)throw Error();
  const books=(await response.text()).trim().split(/\r?\n/).slice(1).map(line=>line.split(','));
  books.forEach((book,i)=>{
    const tr=$('books').insertRow();
    for(const v of [i+1,...book])tr.insertCell().textContent=v;
  });
  $('try').onsubmit=e=>{
    e.preventDefault();
    const q=$('term').value;
    const result=predicate=>books.filter(([,title])=>predicate(title)).map(([id,title])=>id+' '+title).join(' ／ ')||'該当なし';
    $('result').textContent='初版　'+result(t=>t===q)+'\n改善例　'+(q?result(t=>t.includes(q)):'文字を入れてね');
  };
  $('compare').disabled=false;
}catch{
  $('result').textContent='蔵書を読み込めません。記録を保存してから再読み込みしてください。';
}
