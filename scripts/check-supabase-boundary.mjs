import { readdir, readFile } from 'node:fs/promises'
import { join, relative } from 'node:path'

const sourceRoot = new URL('../src/', import.meta.url)
const offenders = []

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) await walk(path)
    if (entry.isFile() && /\.(ts|tsx|astro)$/.test(entry.name)) {
      const contents = await readFile(path, 'utf8')
      const sourcePath = relative(new URL('../', import.meta.url).pathname, path)
      if (contents.includes('supabase.from(') && !sourcePath.startsWith('src/lib/data/')) offenders.push(sourcePath)
    }
  }
}

await walk(sourceRoot.pathname)
if (offenders.length) {
  console.error(`supabase.from() is only allowed in src/lib/data/:\n${offenders.join('\n')}`)
  process.exit(1)
}
console.log('Supabase repository boundary passed.')
