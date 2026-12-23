const api=window.photosAPI
let linked=false, exhausted=false
async function call(action){
 const res=await api[action]()
 if(res?.error)throw Error(res.error)
 return res
}
async function folderPanel(){
 const {folder,left,skipped}=await call('state')
 linked=!!folder
 exhausted=left===0
 $('manage').hidden=!linked
 $('directory').textContent=linked?'已关联 · '+folder:'从自己的相册里，抽一段回忆'
 $('detail').textContent=!linked?'选择照片文件夹，包含子文件夹。下次打开就能继续抽。':
   (left==null?'已记住目录，抽取时再扫描。':left===0?'本轮已抽完或没有可用照片。':'本轮还剩 '+left+' 张候选 · 随机不重复')+(skipped?' · 部分目录无法读取':'')
 $('draw').textContent=!linked?'关联照片文件夹':exhausted?'重新扫描并抽一张':'抽一张 · 盲拼'
}
async function task(fn){
 if(busy||G||!db)return tip('请等待本机存储就绪')
 busy=true
 const dlg=$('working')
 $('work').textContent='准备照片…'
 $('stop').hidden=true
 dlg.showModal()
 try{await fn()}catch(e){note('操作未完成',e.message)}
 finally{busy=false;dlg.close();refresh();await folderPanel()}
}
async function drawLinked(count){
 if(!linked){await call('link');return}
 $('work').textContent='正在查找照片…'
 if(exhausted)await call('refresh')
 let made=0
 while(made<count){
   const pic=await call('draw')
   if(!pic)break
   let blob
   try{blob=await resize(new Blob([pic.bytes]))}catch{continue}
   await start(blob,true,count>1)
   made++
 }
 if(!made)tip('没有可读取的照片，请检查目录或换一个文件夹')
 else if(count>1)tip('已预抽 '+made+' 局，请看拼图记录')
}
$('draw').onclick=()=>task(()=>drawLinked(1))
$('five').onclick=()=>task(()=>drawLinked(5))
$('change').onclick=()=>task(()=>call('link'))
$('rescan').onclick=()=>task(()=>call('refresh'))
$('unlink').onclick=()=>task(()=>call('forget'))
$('working').oncancel=e=>e.preventDefault()
function storePhoto(blob,title){
 const k='p'+uid()
 return new Promise((resolve,reject)=>{
   const t=db.transaction('all','readwrite'),a=t.objectStore('all')
   a.put(blob,k);a.put({title},'m'+k)
   t.oncomplete=()=>{mem.set(k,blob);mem.set('m'+k,{title});resolve()}
   t.onabort=()=>reject(Error('无法保存更多照片，请检查磁盘空间。已导入的副本会保留。'))
 })
}
async function importImages(list){
 let total=list?.length,done=0,seen=0,stop=false
 try{
   if(!list){
     const scan=await call('import')
     if(!scan)return
     total=scan.count
     if(!total)return tip('没有找到支持的图片')
     if(!confirm('包含子文件夹，共 '+total+' 张候选照片。'+(scan.skipped?'部分子目录无法读取。':'')+'将保存图片副本和名称，重复导入会新增副本。确定继续？'))return
   }
   $('stop').hidden=false
   $('stop').onclick=()=>{stop=true}
   while(!stop&&seen<total){
     $('work').textContent='正在导入 '+(seen+1)+' / '+total
     const item=list?list[seen]:await call('next')
     if(!item){seen=total;break}
     seen=list?seen+1:total-item.left
     let blob
     try{blob=await resize(list?item:new Blob([item.bytes]))}catch{continue}
     await storePhoto(blob,list?item.name.replace(/\.[^.]+$/,''):item.name)
     done++
   }
 }finally{
   if(!list)await call('finish')
   if(seen||stop)statusText.textContent=(stop?'已停止 · ':'')+'已导入 '+done+' 张，跳过 '+(seen-done)+' 张'
 }
}
$('bulk').onclick=()=>task(()=>importImages())
files.onchange=()=>{const list=[...files.files];files.value='';task(()=>importImages(list))}
function ask(title,value=''){
 return new Promise(resolve=>{
   const dlg=$('entry')
   $('question').textContent=title
   $('answer').value=value
   dlg.returnValue=''
   dlg.onclose=()=>resolve(dlg.returnValue==='ok'?$('answer').value:null)
   dlg.showModal();$('answer').select()
 })
}
folderPanel()
