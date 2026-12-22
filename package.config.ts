import {defineConfig} from '@sanity/pkg-utils'

export default defineConfig({
  dist: 'dist',
  tsconfig: 'tsconfig.dist.json',
  exports: {
    '.': {
      source: './src/index.ts',
      import: './dist/index.js',
      default: './dist/index.js',
    },
    './slug': {
      source: './src/exports/slug.ts',
      import: './dist/slug.js',
      default: './dist/slug.js',
    },
    './functions': {
      source: './src/exports/functions.ts',
      import: './dist/functions.js',
      default: './dist/functions.js',
    },
  },

  // Keeps `"sideEffects": false` in package.json: the stylesheet import sits in `dist/index.js`
  // next to the components that need it, so it is kept whenever they are.
  sideEffects: false,

  // Remove this block to enable strict release-tag validation
  tsdoc: {
    rules: {
      'ae-incompatible-release-tags': 'off',
      'ae-internal-missing-underscore': 'off',
      'ae-missing-release-tag': 'off',
    },
  },
})
