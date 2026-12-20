import time,subprocess,urllib.request,json,websocket
def adb(*args):
 return subprocess.check_output(['adb',*args]).decode().strip()
pid=adb('shell','pidof','id.rakit.studio')
adb('forward','tcp:9222','localabstract:webview_devtools_remote_'+pid)
tabs=json.load(urllib.request.urlopen('http://127.0.0.1:9222/json'))
ws=websocket.create_connection(tabs[0]['webSocketDebuggerUrl'],suppress_origin=True,timeout=10)
def evaluate(code):
 ws.send(json.dumps(dict(id=1,method="Runtime.evaluate",params=dict(expression=code,returnByValue=True))))
 while True:
  x=json.loads(ws.recv())
  if x.get('id')==1:
   print(x)
   return
evaluate("create();document.getElementById('name').value='DeviceTest';tab(5);send('apk')")
for i in range(20):
 time.sleep(1)
 files=adb('shell','run-as','id.rakit.studio','ls','cache/out')
 if 'DeviceTest' in files:
  print(files)
  break
else:
 evaluate("document.querySelector('#msg').innerText")
 raise Exception('Missing device build')
time.sleep(2)
f=next(x for x in files.splitlines() if x.endswith('.apk'))
apk=subprocess.check_output(['adb','exec-out','run-as','id.rakit.studio','cat','cache/out/'+f])
open('device.apk','wb').write(apk)
print(adb('install','device.apk'))
