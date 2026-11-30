import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'

import {searchListing} from '../../src'
import {norwegianLocale} from './nbLocale'
import {schemaTypes} from './schema'

export default defineConfig({
  name: 'default',
  title: 'Workbench',
  projectId: 'mock1234',
  dataset: 'production',
  plugins: [
    structureTool(),
    searchListing({
      siteName: 'Acme Store',
      siteUrl: 'https://acme.example',
      // Site-wide: tried after each field's own fallbacks, and first on the home listing.
      fallbacks: {
        title: {query: '*[_id == "settings"][0].siteTitle', label: 'Settings'},
        description: {query: '*[_id == "settings"][0].tagline', label: 'Settings'},
      },
    }),
  ],
  schema: {types: schemaTypes},
  // Before US English: the Studio opens in the last locale unless one was picked.
  i18n: {locales: (prev) => [norwegianLocale, ...prev]},
})
