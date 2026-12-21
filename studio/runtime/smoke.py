"""Exercise Android's on-device builder with the separate instrumentation APK."""
import subprocess as sp, re, pathlib

def adb(*args):
    return sp.check_output(['adb',*args],timeout=150)

for mode in ['apk','aab','zip']:
    log=adb('shell','am','instrument','-w','-e','format',mode,
            'id.rakit.studio.test/id.rakit.studio.ExportTest').decode()
    print(log,flush=True)
    match=re.search(r'output=([a-f0-9-]{36}\.'+mode+r')',log)
    assert match and 'INSTRUMENTATION_CODE: -1' in log, mode+' did not finish'
    raw=adb('exec-out','run-as','id.rakit.studio','cat','cache/'+match.group(1))
    assert raw[:2]==b'PK'
    pathlib.Path('generated.'+mode).write_bytes(raw)
    adb('shell','input','keyevent','4')
print(adb('install','-r','generated.apk').decode(),flush=True)
