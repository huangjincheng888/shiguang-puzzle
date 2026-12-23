const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('photosAPI',Object.fromEntries(
  ['state','link','forget','draw','refresh','import','next','finish'].map(key=>[key,()=>ipcRenderer.invoke('photos',key)])))
