'use strict'
const fs = require('node:fs/promises')
const path = require('node:path')
const {randomInt} = require('node:crypto')
const image = /\.(jpe?g|webp|png|gif|avif|bmp)$/i

// The renderer never supplies a path or gets a directory listing.
async function scan(root) {
  if (!path.isAbsolute(root) || await fs.realpath(root) !== root) throw Error('unavailable')
  const pending = [root], list = []
  let skipped = 0
  while (pending.length) {
    const dir = pending.pop()
    try {
      if (await fs.realpath(dir) !== dir) { skipped++; continue }
      for (const entry of await fs.readdir(dir, {withFileTypes:true})) {
        if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue
        const file = path.join(dir,entry.name)
        if (entry.isDirectory()) pending.push(file)
        else if (entry.isFile() && image.test(entry.name)) list.push(file)
      }
    } catch (e) {
      if (dir === root) throw e
      skipped++
    }
  }
  return {list, skipped}
}
async function take(pool, importing=false) {
  while (pool.list.length) {
    const i = importing ? pool.list.length-1 : randomInt(pool.list.length)
    const file = pool.list[i]
    pool.list[i] = pool.list.at(-1)
    pool.list.pop()
    try {
      if (await fs.realpath(file) !== file) continue
      const st = await fs.lstat(file)
      if (!st.isFile() || st.size > 64*1024*1024 || !st.size) continue
      const bytes = await fs.readFile(file)
      return {bytes, left:pool.list.length, name:importing ? path.parse(file).name : ''}
    } catch { /* disconnected volume, no access, or moved photo */ }
  }
  return null
}
module.exports = {scan,take}
