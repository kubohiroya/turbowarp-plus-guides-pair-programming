"""Run the lesson and check the inquiry in the published Editor."""
import http.server
import threading
from pathlib import Path
from urllib.parse import quote
from playwright.sync_api import sync_playwright, expect

server=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page(locale='ja-JP')
    for width in (375,1366):
        page.set_viewport_size({'width':width,'height':850})
        page.goto('http://127.0.0.1:%d/docs/inquiry/' % server.server_port)
        page.click('#compare')
        expect(page.locator('#result')).to_contain_text('初版　該当なし')
        expect(page.locator('#result')).to_contain_text('B5 星の地図')
        page.fill('#term','')
        page.click('#compare')
        expect(page.locator('#result')).to_contain_text('文字を入れてね')
        page.select_option('#T2','一致')
        page.fill('#T2note','B1とB5')
        page.fill('#a','R1を確認')
        expect(page.locator('#progress')).to_contain_text('1/5')
        with page.expect_download() as dl:
            page.click('#save')
        page.reload()
        page.set_input_files('#load',dl.value.path())
        expect(page.locator('#a')).to_have_value('R1を確認')
        expect(page.locator('#T2note')).to_have_value('B1とB5')
        page.set_input_files('#load',{'name':'bad.json','mimeType':'application/json','buffer':b'{}'})
        expect(page.locator('#status')).to_contain_text('変更していません')
        expect(page.locator('#a')).to_have_value('R1を確認')
        assert page.evaluate('document.documentElement.scrollWidth')<=width
    print('notebook OK',flush=True)
    for version in (1,2):
        url=f'https://kubohiroya.github.io/turbowarp-plus-guides-pair-programming/inquiry/search-v{version}.sb3'
        page.route(url+'*',lambda r:r.fulfill(path=Path(f'docs/inquiry/search-v{version}.sb3').resolve(),content_type='application/octet-stream'))
        editor='https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja&screen=editor&project_url='+quote(url,safe='')
        page.goto(editor,wait_until='domcontentloaded',timeout=90000)
        page.wait_for_function("()=>window.vm?.runtime?.getTargetForStage()?.variables.hits",timeout=90000)
        for term,expected in [('星の庭',['B1']),('星',['B1','B5']),('地図',['B2','B5']),('山',[]),('',[])]:
            # Green flag can dismiss an earlier prompt with a null QUESTION.
            page.evaluate("""()=>new Promise(resolve=>{
                const runtime=window.vm.runtime;
                function asked(text){
                    if(typeof text!=='string'||!text.startsWith('書名')) return;
                    runtime.removeListener('QUESTION',asked);
                    resolve(text);
                }
                runtime.on('QUESTION',asked);
                window.vm.greenFlag();
            })""")
            page.evaluate("s=>{window.vm.runtime.emit('ANSWER',s)}",term)
            page.wait_for_function('()=>!window.vm.runtime.threads.some(t=>!t.updateMonitor)')
            hits,count,msg=page.evaluate("()=>['hits','件数','案内'].map(k=>window.vm.runtime.getTargetForStage().variables[k].value)")
            print(version,term,hits,count,msg,flush=True)
            ids=expected if version==2 or term=='星の庭' else []
            assert [h.split('　')[0] for h in hits]==ids and count==len(ids)
            assert msg==('右の一覧を見よう' if ids else '文字を入れてね' if not term and version==2 else '該当なし')
    browser.close()
