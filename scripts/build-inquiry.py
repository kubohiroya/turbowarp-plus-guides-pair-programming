"""Build the two editable editions of the library search using standard Scratch blocks."""
import csv
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]/'docs/inquiry'
with (root/'books.csv').open(encoding='utf8') as f:
    books=list(csv.DictReader(f))
ids=[r['book'] for r in books]
assert len(set(ids))==len(ids) and all(ids)
variables={k:[k,0] for k in ['版','検索語','行','件数','案内']}
lists={'ids':['蔵書ID',ids],'titles':['書名',[r['title'] for r in books]],'hits':['検索結果',[]]}
blocks={}
def block(op,fields=None,**args):
    key = 'b'+str(len(blocks))
    slots = {}
    blocks[key] = dict(opcode=op,inputs=slots,fields=fields or {},parent=None,next=None,shadow=False,topLevel=False)
    for name,v in args.items():
        if isinstance(v,tuple):
            child, = v
            blocks[child]['parent'] = key
            slots[name] = [2,child] if name.startswith('SUBSTACK') or name in ('CONDITION','OPERAND') else [3,child,[10,'']]
        elif v in variables:
            slots[name] = [3,[12,v,v],[10,'']]
        else:
            slots[name] = [1,[4 if isinstance(v,int) else 10,str(v)]]
    return (key,)


def chain(*nodes):
    for (a,),(b,) in zip(nodes,nodes[1:]):
        blocks[a]['next'] = b
        blocks[b]['parent'] = a
    return nodes[0]


def put(k,v):
    return block('data_setvariableto',{'VARIABLE':[k,k]},VALUE=v)


def compare(op,x,y):
    return block('operator_'+op,OPERAND1=x,OPERAND2=y)


def script(x,*nodes):
    blocks[chain(*nodes)[0]].update(topLevel=True,x=x,y=30)


def field(k):
    return {'LIST':[lists[k][0],k]}

def item(k,i):
    return block('data_itemoflist',field(k),INDEX=i)

def inc(k,v=1):
    return block('data_changevariableby',{'VARIABLE':[k,k]},VALUE=v)

def build(version):
    blocks.clear()
    variables['版'][1]=version
    variables['検索語'][1]=''
    variables['案内'][1]='緑の旗で開始'
    match=(compare('equals',item('titles','行'),'検索語') if version==1 else
           block('operator_contains',STRING1=item('titles','行'),STRING2='検索語'))
    search=chain(
        block('control_repeat',TIMES=block('data_lengthoflist',field('titles')),SUBSTACK=chain(
            inc('行'),block('control_if',CONDITION=match,SUBSTACK=chain(
                block('data_addtolist',field('hits'),ITEM=block('operator_join',
                    STRING1=item('ids','行'),STRING2=block('operator_join',STRING1='　',STRING2=item('titles','行')))),
                inc('件数'))))),
        block('control_if_else',CONDITION=compare('equals','件数',0),
              SUBSTACK=put('案内','該当なし'),SUBSTACK2=put('案内','右の一覧を見よう')))
    if version==2:
        search=block('control_if_else',CONDITION=compare('equals',block('operator_length',STRING='検索語'),0),
                     SUBSTACK=put('案内','文字を入れてね'),SUBSTACK2=search)
    script(35,block('event_whenflagclicked'),put('版',version),put('検索語',''),
           put('行',0),put('件数',0),block('data_deletealloflist',field('hits')),
           put('案内','下の入力欄へ'),
           block('sensing_askandwait',QUESTION='書名を入力' if version==1 else '書名の一部を入力（例：星）'),
           put('検索語',block('sensing_answer')),search)
    svg="""<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360">
    <rect width="480" height="360" fill="#153d49"/>
    <g fill="white" font-family="sans-serif">
    <text x="15" y="30" font-size="18">図書室　どの本を探そう？</text>
    <text x="14" y="255" font-size="15">緑の旗でもう一度検索</text>
    </g></svg>""".encode()
    asset = hashlib.md5(svg,usedforsecurity=False).hexdigest()
    stage = dict(isStage=True,name='Stage',variables=variables,lists=lists,broadcasts={},blocks=blocks,
                 comments={},currentCostume=0,sounds=[],volume=100,layerOrder=0,tempo=60,
                 videoTransparency=50,videoState='off',textToSpeechLanguage=None,
                 costumes=[dict(name='図書室',dataFormat='svg',assetId=asset,md5ext=asset+'.svg',
                                bitmapResolution=1,rotationCenterX=240,rotationCenterY=180)])
    monitors = [dict(id=k,mode='default',opcode='data_variable',params={'VARIABLE':k},
                     spriteName=None,value=variables[k][1],width=0,height=0,x=12,y=43+i*31,visible=True,
                     sliderMin=0,sliderMax=100,isDiscrete=True) for i,k in enumerate(variables)]
    for i,(key,(title,values)) in enumerate((k,lists[k]) for k in ['hits']):
        monitors.append(dict(id=key,mode='list',opcode='data_listcontents',params={'LIST':title},
                             spriteName=None,value=values,width=242,height=218,x=223,y=48,visible=True))
    project = dict(targets=[stage],monitors=monitors,extensions=[],
                   meta=dict(semver='3.0.0',vm='0.2.0',agent='TurboWarp Plus Guides'))
    with ZipFile(root/f'search-v{version}.sb3','w') as z:
        z.writestr(ZipInfo('project.json'),json.dumps(project,ensure_ascii=False).encode())
        z.writestr(ZipInfo(asset+'.svg'),svg)

for version in (1,2):
    build(version)
