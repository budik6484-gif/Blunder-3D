from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from pathlib import Path
import os
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parents[1]/'src/main/assets')))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 page=b.new_page(viewport={'width':395,'height':850})
 page.set_default_timeout(5000)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto('http://127.0.0.1:%d/'%server.server_port)
 page.wait_for_timeout(600)
 page.wait_for_timeout(950)
 page.click('.project')
 f=page.frame_locator('iframe')
 f.locator('#plus').click()
 assert f.locator('#counter').inner_text()=='1'
 page.click('#add')
 page.click('[data-type=button]')
 page.fill('#event','Oke!')
 page.click('#block button')
 f.locator('#btn1').click()
 assert f.locator('#out1').inner_text()=='Oke!'
 page.click('[data-tab=code]')
 page.click('#split')
 page.fill('#text',page.locator('#text').input_value()+'<p id="isolate"></p><script>try{parent.document.body.innerHTML="oops"}catch{isolate.textContent="isolated"}</script>')
 f.get_by_text('isolated').wait_for()
 page.click('#exit')
 page.click('[data-template=notes]')
 page.fill('#name','Catatan Test')
 page.click('#form .primary')
 page.reload()
 page.wait_for_timeout(1600)
 assert 'Catatan Test' in page.locator('#projects').inner_text()
 assert not errors,errors
 print('PASS')
