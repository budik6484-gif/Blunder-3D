from playwright.sync_api import sync_playwright
import os
with sync_playwright() as w:
 b=w.chromium.launch(channel='chrome',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':360,'height':780});p.on('pageerror',lambda e:print(e))
 p.goto('file://'+os.path.abspath('studio/src/main/assets/index.html'))
 p.get_by_text('＋ Proyek baru').click(timeout=5000)
 p.locator('#name').fill('Coba')
 p.get_by_text('Buka desainer').click()
 p.locator('#caption').fill('Tambahan')
 p.get_by_text('＋ Judul').click()
 p.frame_locator('#preview').get_by_text('Tambahan').wait_for(timeout=3000)
 p.locator('#tabs button').nth(3).click()
 p.frame_locator('#preview').get_by_text('Coba').click()
 print(p.frame_locator('#preview').locator('#status').inner_text(),p.evaluate('document.body.scrollWidth'))
 p.reload()
 print(p.locator('#list').inner_text())
