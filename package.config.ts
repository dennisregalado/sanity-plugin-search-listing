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

  strictOptions: {
    // Deliberate: the plugin uses the Studio's own `@sanity/ui` and `@sanity/icons` (which
    // `sanity` installs) as optional peers, so a Studio never gets a second copy.
    noSanityUiPeerDependency: 'off',
    noSanityIconsPeerDependency: 'off',
  },

  // Remove this block to enable strict release-tag validation
  tsdoc: {
    rules: {
      'ae-incompatible-release-tags': 'off',
      'ae-internal-missing-underscore': 'off',
      'ae-missing-release-tag': 'off',
    },
  },
})
