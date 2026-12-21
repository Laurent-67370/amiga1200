// Fabrique un disque dur Amiga (RDB + FFS) à partir d'un dossier : node wasm/monaros/mkhdf.mjs <dossier> <sortie.hdf> <Mo> <nom du volume>
import { makeHardDisk } from '../web/hdf.js'
import { listPartitions, AmigaVolume, amigaName } from '../web/ffs.js'
import fs from 'fs'
import path from 'path'
const [src, out, mb, label] = process.argv.slice(2)
const img = makeHardDisk(+mb, label || 'AROS', new Date(), 'DH0', 0)
const io = { block: n => img.subarray(n * 512, n * 512 + 512), touch: () => {} }
const part = listPartitions(io, img.length / 512)[0]
const vol = new AmigaVolume(io, part)
let n = 0, longs = []
function walk(dir, amigaDir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const name = amigaName(e.name); if (name !== e.name) longs.push(path.join(dir, e.name))
    const full = path.join(dir, e.name), st = fs.statSync(full)
    if (e.isDirectory()) walk(full, (amigaDir ? amigaDir + '/' : '') + name)
    else { const d = vol.dir(amigaDir); vol.writeFile(d, name, new Uint8Array(fs.readFileSync(full)), st.mtime); n++ }
  }
}
walk(src, '')
vol.finish()
fs.writeFileSync(out, img)
console.log(n, 'fichiers ; libre', (vol.freeCount() * 512 / 1e6).toFixed(1), 'Mo ; noms raccourcis :', longs.length ? longs.join(', ') : 'aucun')
