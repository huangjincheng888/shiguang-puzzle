"""Run from a staging directory with verified Electron archives. See desktop/README.md."""
from pathlib import Path
from subprocess import run,check_output
import plistlib,sys,struct,hashlib,shutil,os
from render import render,docs,src
hashes={
 'win32-x64':'995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3',
 'darwin-arm64':'4b70082b29acbb746d1a0d4f20290ca7f988f2c07a29a2082b2b3b88bac79b1e',
 'darwin-x64':'5f24b6b10fdc4c40ca1ff4927cc4f7f29a3743f63230a4970d10c282f5b8ab2f'}
target=sys.argv[1]
archive=Path(f'electron-v45.8.2-{target}.zip')
if hashlib.sha256(archive.read_bytes()).hexdigest()!=hashes[target]:sys.exit('Runtime checksum mismatch')
iswin=target.startswith('win')
name='Windows-x64' if iswin else ('Mac-AppleSilicon' if target.endswith('arm64') else 'Mac-Intel')
out=Path('Shiguang-'+name+'-0.6.1.zip').absolute()
if out.exists():sys.exit('Archive already exists')
stage=Path(name)
stage.mkdir()
run(['unzip','-q',archive,'-d',stage],check=True)
if iswin:
 res=stage/'resources'
 run(['convert',docs/'icon.png','-define','icon:auto-resize=256,128,64,48,32,16','game.ico'],check=True)
 shutil.copy(src/'build/windows.mjs','windows.mjs')
 run(['node','../windows.mjs'],cwd=stage,check=True)
 (stage/'electron.exe').unlink()
else:
 app=stage/'Shiguang.app'
 (stage/'Electron.app').rename(app)
 contents=app/'Contents'
 res=contents/'Resources'
 info=contents/'Info.plist'
 plist=plistlib.loads(info.read_bytes())
 for k in list(plist):
  if k.endswith('UsageDescription') or k in ('ElectronAsarIntegrity','NSAppTransportSecurity'): del plist[k]
 plist.update(CFBundleDisplayName='拾光拼图',CFBundleName='Shiguang',CFBundleIdentifier='io.github.huangjincheng888.shiguang',CFBundleVersion='0.6.1',CFBundleShortVersionString='0.6.1',LSApplicationCategoryType='public.app-category.puzzle-games')
 info.write_bytes(plistlib.dumps(plist))
 for h in (contents/'Frameworks').glob('*.app/Contents/Info.plist'):
  meta=plistlib.loads(h.read_bytes())
  meta['CFBundleExecutable']=next((h.parent/'MacOS').iterdir()).name
  meta['CFBundleIdentifier']=meta['CFBundleIdentifier'].replace('com.github.Electron',plist['CFBundleIdentifier'])
  h.write_bytes(plistlib.dumps(meta))
 icons=b''
 for n,k in [(16,b'icp4'),(32,b'icp5'),(64,b'icp6'),(128,b'ic07'),(256,b'ic08'),(512,b'ic09')]:
  data=check_output(['convert',docs/'icon.png','-resize',str(n),'PNG32:-'])
  icons+=struct.pack('>4sI',k,len(data)+8)+data
 (res/'electron.icns').write_bytes(struct.pack('>4sI',b'icns',len(icons)+8)+icons)
(res/'default_app.asar').unlink()
render(res/'app')
if not iswin:run(['rcodesign','sign',app],check=True)
shutil.copy(src/'使用说明.txt',stage/'使用说明.txt')
run(['zip','-q','-y','-r','-5',out,'.'],cwd=stage,check=True)
run(['unzip','-tqq',out],check=True)
print(out,hashlib.sha256(out.read_bytes()).hexdigest())
