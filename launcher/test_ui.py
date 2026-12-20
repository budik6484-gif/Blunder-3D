"""Run with Python, playwright and Chromium. Android bridge data is simulated."""
from pathlib import Path
from os import environ
from playwright.sync_api import sync_playwright

from threading import Thread
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial

assets = Path(__file__).parent / 'src/main/assets'
server = ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(assets)))
Thread(target=server.serve_forever,daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
fixtures = [
    ['com.android.dialer/Main', 'Telepon'], ['com.android.messaging/Main', 'Pesan'],
    ['org.browser/Main', 'Internet'], ['org.camera/Main', 'Kamera'],
    ['com.gallery/Main', 'Galeri'], ['com.calendar/Main', 'Kalender'],
    ['com.music/Main', 'Musik'], ['com.android.vending/Main', 'Play Store'],
    ['com.files/Main', 'File'], ['com.android.deskclock/Main', 'Jam'],
    ['com.android.settings/Main', 'Setelan'], ['org.maps/Main', 'Peta'],
    ['org.email/Main', 'Email'], ['org.calc/Main', 'Kalkulator'],
    ['org.youtube/Main', 'Video'], ['org.unknown/Main', '<img onerror=alert(1)>']
]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=environ.get('CHROMIUM'))
    page = browser.new_page(viewport={'width':390,'height':844},has_touch=True)
    errors = []
    page.route('**/icon?*', lambda route: route.abort())
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("""window.Luma = {
        settings:()=>localStorage.getItem('ui') || '{}',
        save:json=>localStorage.setItem('ui',json),
        request:action=>window.action=action,
        adjust:(key,n)=>window.adjusted=[key,n],
        launch:(id,x,y,size)=>{window.launched=id;window.bounds=[x,y,size]}
    }""")
    def load():
        page.goto(url)
        page.evaluate('data=>luma.apps(data)',fixtures)
        page.evaluate('luma.insets(30,0,22,0,0)')
        page.evaluate('luma.status(false,false,false,84)')
        page.evaluate('luma.controls(true,true,false,true,176,6,15,0,1,1,false,false)')
        page.evaluate("luma.updates('2.0','',false,'')")
        page.evaluate('document.fonts.ready')
    def capture(name):
        if environ.get('SCREENSHOTS'):
            page.wait_for_timeout(300)
            page.screenshot(path=f"{environ['SCREENSHOTS']}/{name}.png")
    def click(selector):
        page.locator(selector).first.click()
    load()
    for width,height in [(390,844),(320,568),(360,800),(768,1024),(800,360)]:
        page.set_viewport_size({'width':width,'height':height})
        assert page.locator('#dock').bounding_box()['y']+page.locator('#dock').bounding_box()['height'] <= height-21
        assert page.locator('#hero').bounding_box()['y']>=29
        capture(f'home-{width}')
    page.set_viewport_size({'width':390,'height':844})
    click('#quick')
    assert page.locator('#wifiStatus').inner_text() == 'Terhubung'
    capture('panel')
    click('#wifi')
    capture('wifi')
    click('[data-action=wifi]')
    assert page.evaluate('action') == 'wifi'
    page.evaluate('luma.back()')
    assert page.locator('#wifiModal').is_hidden()
    page.locator('#volume').press('ArrowRight')
    assert page.evaluate('adjusted') == ['volume',7]
    click('#auto')
    assert page.evaluate('adjusted') == ['light',-1]
    page.evaluate('luma.back()')
    page.mouse.move(190,335)
    page.mouse.down()
    page.mouse.move(190,520,steps=6)
    page.mouse.up()
    assert page.locator('#controls').is_visible()
    page.evaluate('luma.back()')
    page.wait_for_timeout(150)
    click('#search')
    page.wait_for_selector('#results .fallback')
    assert page.locator('#results img[onerror]').count() == 0
    capture('drawer')
    page.fill('#query','PETA')
    assert page.locator('#results button').count() == 1
    click('#results button')
    assert page.evaluate('launched') == 'org.maps/Main'
    assert page.evaluate('bounds[2]') > 0
    page.evaluate('luma.home()')
    page.evaluate("luma.updates('1.1','2.0',true,'')")
    click('#newVersion')
    capture('update')
    click('[data-action=download]')
    assert page.evaluate('action') == 'download'
    page.evaluate("luma.updates('2.0','',false,'')")
    assert page.locator('#offer').is_hidden()
    page.evaluate('luma.home()')
    click('#hero')
    capture('settings')
    click('#default')
    assert page.evaluate('action') == 'home'
    click('#overlay')
    assert page.evaluate('action') == 'overlay'
    click('[data-wall=aurora]')
    click('[data-face=light]')
    click('[data-toggle=h12]')
    click('[data-go=lock]')
    click('[data-position=center]')
    click('[data-toggle=glance]')
    assert page.locator('#hero .time').inner_html() == page.locator('.lockTime .time').inner_html()
    page.locator('#lock').evaluate('el => el.scrollTop=0')
    capture('lock')
    click('[data-toggle=glance]')
    click('[data-toggle=clock]')
    assert page.locator('.lockTime').is_visible()
    click('[data-toggle=clock]')
    assert page.locator('[data-toggle=clock]').get_attribute('aria-checked') == 'false'
    assert page.locator('.signature').is_hidden()
    click('[data-action=live]')
    assert page.evaluate('action') == 'live'
    click('[data-action=static]')
    assert page.evaluate('action') == 'static'
    page.evaluate('luma.back()')
    click('[data-go=slots]')
    click('#editHome button')
    click('#results [aria-label=Peta]')
    load()
    assert page.locator('#favorites button').first.get_attribute('aria-label') == 'Peta'
    assert page.locator('body').get_attribute('data-style') == 'light'
    assert page.locator('#hero em').count() == 1
    capture('custom')
    click('#hero')
    click('[data-toggle=motion]')
    page.evaluate('luma.back()')
    click('#favorites button')
    assert page.evaluate('bounds[2]') == 0
    page.evaluate('luma.apps([])')
    assert page.locator('#home [aria-label=Tambah\\ aplikasi]').count() > 0
    assert not errors,errors
    browser.close()
    print('Luma UI OK')
