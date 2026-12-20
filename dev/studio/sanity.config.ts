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
      // Like a Preferences document: its listing is every listing's fallback, and its
      // references put pages at fixed routes.
      // One settings document per language: `settings` for English, `settings-fr` for French.
      site: {
        document: (language) => (language === 'en' ? 'settings' : `settings-${language}`),
        routes: {'/': 'homepage', '/collections/all': 'shopAll', '404': 'notFoundPage'},
      },
      // Documents with `language: 'fr'` live under /fr, as sanity-plugin-markets twins do.
      localization: {defaultLanguage: 'en'},
    }),
  ],
  schema: {types: schemaTypes},
  // Before US English: the Studio opens in the last locale unless one was picked.
  i18n: {locales: (prev) => [norwegianLocale, ...prev]},
})
