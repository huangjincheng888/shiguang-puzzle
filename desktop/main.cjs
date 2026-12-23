'use strict'
const {app, BrowserWindow, ipcMain, dialog, session, protocol, Menu} = require('electron')
const fs = require('node:fs/promises')
const path = require('node:path')
const {scan,take} = require('./library.cjs')
const url = 'shiguang://game/index.html'
const assets = {
  'index.html':'text/html; charset=utf-8','icon.png':'image/png',
  'night.webp':'image/webp','hill.webp':'image/webp','rail.webp':'image/webp',
  'click.mp3':'audio/mpeg','win.mp3':'audio/mpeg','sea.mp3':'audio/mpeg'
}
protocol.registerSchemesAsPrivileged([{scheme:'shiguang',privileges:{standard:true,secure:true,supportFetchAPI:true}}])
app.setPath('userData',path.join(app.getPath('appData'),'ShiguangPuzzle'))
app.commandLine.appendSwitch('disable-background-networking')
app.commandLine.appendSwitch('disable-component-update')
let win, root, pool, batch, locked = false
function state() {
  return {folder:root ? path.basename(root)||'已关联' : '', left:pool?.list.length, skipped:pool?.skipped}
}
async function select() {
  const r = await dialog.showOpenDialog(win,{title:'选择照片文件夹（包含子文件夹）',properties:['openDirectory','dontAddToRecent']})
  if (!r.canceled && r.filePaths.length) return fs.realpath(r.filePaths[0])
}
async function command(action,config) {
  switch(action) {
    case 'state': return state()
    case 'forget':
      await fs.rm(config,{force:true})
      root=pool=batch=null
      return state()
    case 'link': {
      const dir = await select()
      if (!dir) return null
      const result = await scan(dir)
      if (!result.list.length) return {error:'没有找到支持的照片，原关联未更改。'}
      await fs.writeFile(config+'.new', JSON.stringify(dir), {mode:0o600})
      await fs.rename(config+'.new',config)
      root=dir; pool=result
      return state()
    }
    case 'refresh':
      pool=null
      pool=await scan(root)
      return state()
    case 'draw':
      if (!pool) pool=await scan(root)
      return take(pool)
    case 'import': {
      const dir = await select()
      if (!dir) return null
      batch=await scan(dir)
      return {count:batch.list.length,skipped:batch.skipped}
    }
    case 'next': return batch ? take(batch,true) : null
    case 'finish': batch=null; return true
    default: throw Error('unsupported')
  }
}
async function launch() {
  const config = path.join(app.getPath('userData'),'linked-folder.json')
  await fs.mkdir(app.getPath('userData'),{recursive:true})
  try {
    const saved=JSON.parse(await fs.readFile(config,'utf8'))
    if (typeof saved==='string' && path.isAbsolute(saved)) root=saved
  } catch {}
  const ses=session.defaultSession
  ses.setPermissionRequestHandler((_w,_p,cb)=>cb(false))
  ses.setPermissionCheckHandler(()=>false)
  ses.webRequest.onBeforeRequest((req,cb)=>cb({cancel:! /^(shiguang:\/\/game\/|blob:|data:)/.test(req.url)}))
  protocol.handle('shiguang',async req=>{
    const file=new URL(req.url).pathname.slice(1)
    if (!Object.hasOwn(assets,file)) return new Response(null,{status:404})
    return new Response(await fs.readFile(path.join(__dirname,file)),{headers:{'Content-Type':assets[file]}})
  })
  ipcMain.handle('photos',async (event,action)=>{
    if (!win || event.sender!==win.webContents || event.senderFrame!==win.webContents.mainFrame ||
        event.senderFrame.url!==url || locked) return {error:'请稍后重试'}
    locked=true
    try {return await command(action,config)}
    catch {return {error:'无法完成操作。请检查目录权限、磁盘空间或移动硬盘连接后重试。'}}
    finally {locked=false}
  })
  Menu.setApplicationMenu(process.platform==='darwin'?Menu.buildFromTemplate([{role:'appMenu'},{role:'editMenu'},{role:'windowMenu'}]):null)
  win=new BrowserWindow({width:1160,height:820,minWidth:720,minHeight:520,
    title:'拾光拼图',backgroundColor:'#f7f3e9',icon:path.join(__dirname,'icon.png'),
    webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,
      webviewTag:false,devTools:false,preload:path.join(__dirname,'preload.cjs')}})
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  win.webContents.on('will-navigate',e=>e.preventDefault())
  await win.loadURL(url)
}
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance',()=>{if(win){win.restore();win.focus()}})
  app.on('window-all-closed',()=>app.quit())
  app.whenReady().then(launch).catch(()=>{dialog.showErrorBox('拾光拼图','无法打开本地应用，请检查解压目录与存储权限。');app.quit()})
}
