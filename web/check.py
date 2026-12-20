from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(channel='chrome',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':360,'height':780})
 p.on('pageerror',lambda e:print(e))
 p.goto('https://rakit-market.vercel.app/')
 p.locator('#q').fill('Rakit Studio')
 p.locator('#items a').first.click(timeout=15000)
 assert 'Unduh APK' in p.locator('#download').inner_text()
 assert p.evaluate('document.body.scrollWidth<=360')
 p.goto('https://rakit-market.vercel.app/developer.html#name=Uji&dev=Studio&number=2&version=1.1')
 assert p.locator('#name').input_value()=='Uji'
 assert p.evaluate("typeof window.blobUpload==='function'")
 assert p.evaluate("document.getElementById('secret').value.length===48")
 assert p.evaluate('document.body.scrollWidth<=360')
 print('Market search and developer form OK')
