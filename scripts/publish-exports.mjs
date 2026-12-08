#!/usr/bin/env node
/**
 * Packs `publishConfig.exports` as `exports`, since npm (unlike pnpm) does not apply it.
 *
 * `pkg-utils build` writes `exports` with `source` conditions pointing at `./src`, which is not
 * published, and the `source`-less map consumers should get to `publishConfig.exports`.
 *
 *   node scripts/publish-exports.mjs apply    # prepack: swap in the publish exports
 *   node scripts/publish-exports.mjs restore  # postpack: put package.json back
 */
import {existsSync, readFileSync, renameSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

const root = join(import.meta.dirname, '..')
const manifest = join(root, 'package.json')
const backup = join(root, '.package.json.prepack')

function restore() {
  if (existsSync(backup)) renameSync(backup, manifest)
}

const mode = process.argv[2]
if (mode === 'restore') {
  restore()
} else if (mode === 'apply') {
  // A pack that failed before `postpack` left the swapped manifest behind: start from the original.
  restore()
  const source = readFileSync(manifest, 'utf8')
  const pkg = JSON.parse(source)
  const publishExports = pkg.publishConfig?.exports
  if (!publishExports) {
    console.error('package.json has no publishConfig.exports: run `npm run build` first.')
    process.exit(1)
  }
  writeFileSync(backup, source)
  const {exports: _publishExports, ...publishConfig} = pkg.publishConfig
  const packed = {...pkg, exports: publishExports, publishConfig}
  if (!Object.keys(publishConfig).length) delete packed.publishConfig
  writeFileSync(manifest, `${JSON.stringify(packed, null, 2)}\n`)
} else {
  console.error('Usage: node scripts/publish-exports.mjs apply|restore')
  process.exit(1)
}
