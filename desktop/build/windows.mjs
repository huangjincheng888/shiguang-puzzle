import * as pe from 'pe-library'
import * as r from 'resedit'
import fs from 'node:fs'
const exe=pe.NtExecutable.from(fs.readFileSync('electron.exe'),{ignoreCert:true})
const res=pe.NtExecutableResource.from(exe)
const icon=r.Data.IconFile.from(fs.readFileSync('../game.ico'))
r.Resource.IconGroupEntry.replaceIconsForResource(res.entries,1,1033,icon.icons.map(i=>i.data))
const ver=r.Resource.VersionInfo.fromEntries(res.entries)[0]
ver.setFileVersion(0,6,1,0,1033)
ver.setProductVersion(0,6,1,0,1033)
ver.setStringValues({lang:1033,codepage:1200},{FileDescription:'拾光拼图',ProductName:'Shiguang Puzzle',CompanyName:'Shiguang Puzzle',OriginalFilename:'Shiguang.exe',InternalName:'Shiguang'})
ver.outputToResourceEntries(res.entries)
res.outputResource(exe)
fs.writeFileSync('Shiguang.exe',Buffer.from(exe.generate()))
