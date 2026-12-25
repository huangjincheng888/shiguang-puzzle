from pathlib import Path
import re,shutil,sys
src=Path(__file__).resolve().parent
docs=src.parent/'docs'
def render(out):
 out.mkdir(parents=True,exist_ok=True)
 for f in 'package.json main.cjs preload.cjs library.cjs'.split():shutil.copy(src/f,out/f)
 for f in 'icon.png hill.webp rail.webp night.webp win.mp3 click.mp3 sea.mp3'.split():shutil.copy(docs/f,out/f)
 s=(docs/'index.html').read_text().replace('07-1','06-1')
 s=re.sub(r'<!--memories-->.*?<!--/memories-->\n|// memories\n.*?// end-memories\n','',s,flags=re.S)
 s=re.sub(r'<a href="https://github.com/[^>]+>网页源码</a>','',s)
 s=re.sub(r'\n<!--mobile-guide-->.*?<!--/mobile-guide-->|// mobile-guide.*?// end-mobile-guide\n','',s,flags=re.S)
 s=re.sub(r'<a href="https://github.com/[^>]+>Windows / Mac 桌面版</a>','',s)
 def section(a,b,t):
  nonlocal s
  i=s.index(a);j=s.index(b,i)
  s=s[:i]+t+s[j:]
 def sub(a,b):
  nonlocal s
  assert a in s,a
  s=s.replace(a,b)
 section('<section id=personal','<details id=album',(src/'photos.html').read_text())
 section('files.onchange=', 'let last\n',(src/'panel.js').read_text()+'\n')
 sub("folder=$('folder'),again=$('again'),",'')
 sub('v0.7.0','桌面版 v0.6.1')
 sub("connect-src 'self'", "connect-src 'none'; frame-src 'none'; base-uri 'none'")
 s=re.sub('<a [^>]*download[^>]*>[^<]*</a>|<link rel="manifest"[^>]*>|<button onclick="manualUpdate.*?</button>','',s)
 section('async function checkOffline','album.ontoggle',"""function checkOffline(){
 $('health').textContent='离线桌面版 / 备份与恢复'
 $('report').textContent='全部素材已内置 · '+(db?'本机存储已连接':'存储待检查')+' · 图库 '+keys('p').length+' 张 · '+keys('g').length+' 局'
}
setTimeout(checkOffline,450)
""")
 section('备份含私人照片','</p>','备份包含未加密的照片，请妥善保存。恢复时会新增副本。关联路径不会写入备份。')
 section('自动存档保存在当前浏览器','建议使用','存档保存在当前用户的应用数据目录。每次启动后首次盲抽会重新扫描关联目录。')
 section('在线访问和检查更新','<h3>导入与删除','''桌面版内置素材，不连接游戏服务器。系统云盘可能会自行下载原件。</p>
<h3>关联文件夹</h3><p>只读扫描所选目录及子目录，不跟随符号链接。应用数据中以明文记住一个路径，完整清单只在内存中。只为抽中的局面保存拼图副本。解除关联会移除路径，不清除存档。整夹扫描支持 JPEG、PNG、WebP、GIF、AVIF、BMP，跳过超过 64 MiB 或无法解码的文件。</p>''')
 sub('请在浏览器清除本网站数据，或使用下方按钮','请使用下方按钮，同时解除目录关联')
 sub('function eraseGame(){','async function eraseGame(){')
 sub("let t=db.transaction('all','readwrite');t.objectStore('all').clear()", """try{await call('forget')}catch(e){return alert(e.message)}
 let t=db.transaction('all','readwrite');t.objectStore('all').clear()""")
 sub('n.onchange=()=>','n.onchange=async()=>')
 sub('Number(prompt(', 'Number(await ask(')
 sub('function newBox(){','async function newBox(){')
 sub("prompt('收纳盒名称，如「天空」')","(await ask('收纳盒名称，如「天空」'))")
 sub('<script>',"""<style>
 #linked{background:#e5eee6;border-radius:20px;padding:22px;margin:8px 0 18px}
 #directory{font-size:19px;overflow-wrap:anywhere}#linked span{white-space:nowrap;color:#276659}
 #linked p{margin:8px 0 16px}#linked small,#statusText{display:block;margin:12px 0;line-height:1.6;font-size:13px}
 #manage{flex-wrap:wrap;margin-top:10px}#manage button{background:transparent;font-size:14px}
 #personal .row{justify-content:space-between}#personal .pieces{margin:0}
 #answer{width:100%;padding:10px;margin:16px 0}#working{min-width:280px;text-align:center}
 </style><dialog id=working><p id=work></p><button id=stop>停止导入</button></dialog>
 <dialog id=entry><form method=dialog><b id=question></b><input id=answer maxlength=32><div class=grid><button value=cancel type=button onclick="this.closest('dialog').close()">取消</button><button class=primary value=ok>确定</button></div></form></dialog>
 <script>""")
 (out/'index.html').write_text(s)
if __name__=='__main__':render(Path(sys.argv[1]))
