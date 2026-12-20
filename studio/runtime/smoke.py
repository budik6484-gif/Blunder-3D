"""Exercise Android's on-device builder on a clean emulator with a debug installation."""
import subprocess as sp, time, re, xml.etree.ElementTree as ET

def adb(*args):
    return sp.check_output(['adb',*args])
def shell(*args):
    return adb('shell',*args).decode().strip()
def capture(name):
    with open(name+'.png','wb') as image:
        image.write(adb('exec-out','screencap','-p'))
def tap(text,retries=3):
    time.sleep(2)
    shell('uiautomator','dump','/sdcard/view.xml')
    xml = shell('cat','/sdcard/view.xml')
    if "Pixel Launcher isn" in xml and retries:
        shell('input','keyevent','4')
        time.sleep(4)
        return tap(text,retries-1)
    for node in reversed(list(ET.fromstring(xml).iter('node'))):
        if any(text in node.get(key,'') for key in ('text','content-desc')):
            x,y,a,b = map(int,re.findall(r'\d+',node.get('bounds')))
            shell('input','tap',str((x+a)//2),str((y+b)//2))
            return
    if retries: return tap(text,retries-1)
    raise AssertionError(re.findall('(?:text|content-desc)="([^"]+)"',xml))

def launch():
    shell('am','force-stop','id.rakit.studio')
    shell('am','start','-f','0x10008000','-W','-n','id.rakit.studio/.Studio')
    time.sleep(4)
    capture('workspace')
    tap('Penghitung')
    time.sleep(1)
    capture('editor')

for mode in ['apk','aab','zip']:
    launch()
    if mode=='apk':
        tap('Jalankan APK')
    else:
        tap('Ekspor')
        tap('Android App Bundle' if mode=='aab' else 'ZIP sumber')
    time.sleep(1.6)
    capture(mode)
    time.sleep(5)
    files=shell('run-as','id.rakit.studio','ls','cache').splitlines()
    print(mode,files,flush=True)
    target=next(name for name in files if name.endswith('.'+mode) and not name.startswith('unsigned'))
    raw=adb('exec-out','run-as','id.rakit.studio','cat','cache/'+target)
    assert raw[:2]==b'PK'
    open('generated.'+mode,'wb').write(raw)
    shell('input','keyevent','4')
    time.sleep(2)
    shell('input','keyevent','3')
adb('install','-r','generated.apk')
