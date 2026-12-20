from playwright.sync_api import sync_playwright
import os,threading,http.server
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as w:
 b=w.chromium.launch(channel='chrome',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':360,'height':780});p.on('pageerror',lambda e:print(e))
 p.on('console',lambda v:print(v.text))
 p.goto('http://127.0.0.1:%d/studio/src/main/assets/index.html'%server.server_port)
 p.get_by_text('＋ Proyek baru').click(timeout=5000)
 p.locator('#name').fill('Coba')
 p.get_by_text('Buka desainer').click()
 p.locator('#caption').fill('Tambahan')
 p.get_by_text('＋ Judul').click()
 p.locator('#preview').evaluate("e=>e.scrollIntoView({block:'center'})")
 frame=p.frames[-1]
 p.wait_for_timeout(600)
 print(frame.evaluate("[location.href,innerWidth,innerHeight,document.readyState,document.visibilityState,getComputedStyle(document.documentElement).display,getComputedStyle(document.body).display,getComputedStyle(document.body).visibility,document.head.innerHTML,document.documentElement.outerHTML.slice(0,500)]"))
 print(frame.evaluate("document.body.outerHTML"),frame.evaluate("document.body.getBoundingClientRect().toJSON()"),p.locator("#preview").bounding_box())
 assert frame.evaluate("document.querySelector('h2')?.innerText==='Tambahan' && document.querySelector('h2').offsetHeight>0")
 p.locator('#tabs button').nth(3).click()
 p.wait_for_timeout(500)
 p.locator('#preview').evaluate("e=>e.scrollIntoView({block:'center'})")
 frame=p.frames[-1]
 pos=frame.evaluate("()=>{let b=document.querySelector('button').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]}")
 box=p.locator('#preview').bounding_box()
 print(box,pos)
 p.mouse.click(box['x']+pos[0],box['y']+pos[1])
 assert frame.evaluate("document.getElementById('status').innerText")=='Berhasil!'
 p.reload()
 assert 'Coba' in p.locator('#list').inner_text()
 print('Preview layout, click and persistence OK')
