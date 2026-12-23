"""Rebuild offline and source packages with Python 3, standard library only."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import re,base64
root=Path(__file__).resolve().parent
d=root/'docs'
assets='icon.png icon192.png hill.webp night.webp rail.webp win.mp3 click.mp3 sea.mp3'.split()
files=['index.html','game.webmanifest','worker.js',*assets]
def uri(name):
 ext=name.split('.')[-1]
 return 'data:'+('audio/mpeg' if ext=='mp3' else 'image/'+ext)+';base64,'+base64.b64encode((d/name).read_bytes()).decode()
html=(d/'index.html').read_text(encoding='utf8')
html=re.sub('<a [^>]*target="_blank"[^>]*>[^<]*</a>|<a [^>]*download[^>]*>[^<]*</a>|<link rel="manifest"[^>]*>','',html)
html=re.sub('let extras=await Promise.all.*','let extras=[]',html)
for f in assets:
 if f=='icon192.png':continue
 html=html.replace('"'+f+'"','"'+uri(f)+'"').replace("'"+f+"'", "'"+uri(f)+"'")
with ZipFile(d/'Windows-Offline.zip','w',ZIP_DEFLATED) as z:
 z.writestr('Shiguang.html',html)
 z.write(root/'README.md','README.md')
with ZipFile(d/'Shiguang-V0.6.0.zip','w',ZIP_DEFLATED) as z:
 for name in ['README.md','package.py',*['docs/'+f for f in files]]:
  z.write(root/name,name)
