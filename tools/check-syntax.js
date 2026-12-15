const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

const root = path.resolve(__dirname, '..')
const skipDirs = new Set(['.git', 'node_modules', 'miniprogram_npm', 'reference'])
const files = []

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) walk(path.join(dir, entry.name))
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(path.join(dir, entry.name))
    }
  }
}

walk(root)
let failed = 0
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' })
  if (result.status !== 0) failed += 1
}
if (failed) {
  console.error(`Syntax check failed for ${failed} file(s).`)
  process.exit(1)
}
console.log(`Syntax OK: ${files.length} JS files`)
