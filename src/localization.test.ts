import {afterEach, describe, expect, it, vi} from 'vitest'

import {
  getDocumentLanguage,
  getLanguageFilter,
  getLanguagePrefix,
  normalizeLocalization,
  withLanguagePrefix,
} from './localization'

afterEach(() => vi.restoreAllMocks())

describe('normalizeLocalization', () => {
  it('defaults the field to language and the prefix to /<language>', () => {
    const localization = normalizeLocalization({defaultLanguage: 'en'})!
    expect(localization.field).toBe('language')
    expect(localization.prefix('fr')).toBe('/fr')
  })

  it('ignores an option without a default language or with a nested field', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(normalizeLocalization({})).toBeUndefined()
    expect(normalizeLocalization({defaultLanguage: 'en', field: 'meta.language'})).toBeUndefined()
    expect(warn).toHaveBeenCalledTimes(2)
    expect(normalizeLocalization(undefined)).toBeUndefined()
  })
})

describe('language prefixes', () => {
  const localization = normalizeLocalization({defaultLanguage: 'en', field: 'locale'})!

  it("reads the document's language from the configured field", () => {
    expect(getDocumentLanguage({locale: 'fr'}, localization)).toBe('fr')
    expect(getDocumentLanguage({language: 'fr'}, localization)).toBeUndefined()
    expect(getDocumentLanguage({locale: 'fr'}, undefined)).toBeUndefined()
  })

  it('has no prefix for the default language or no language', () => {
    expect(getLanguagePrefix('en', localization)).toBe('')
    expect(getLanguagePrefix(undefined, localization)).toBe('')
    expect(getLanguagePrefix('fr', undefined)).toBe('')
    expect(getLanguagePrefix('fr', localization)).toBe('/fr')
  })

  it('normalizes a custom prefix', () => {
    const custom = normalizeLocalization({
      defaultLanguage: 'en-US',
      prefix: (language) => `${language.toLowerCase()}/`,
    })!
    expect(getLanguagePrefix('fr-CA', custom)).toBe('/fr-ca')
  })

  it('puts paths under the prefix, the homepage without a trailing slash', () => {
    expect(withLanguagePrefix('/pages/about', '/fr')).toBe('/fr/pages/about')
    expect(withLanguagePrefix('/', '/fr')).toBe('/fr')
    expect(withLanguagePrefix('404', '/fr')).toBe('/fr/404')
    expect(withLanguagePrefix('/about', '')).toBe('/about')
  })

  it('filters by language only when the document has one', () => {
    expect(getLanguageFilter(localization, 'fr')).toBe('locale == $language')
    expect(getLanguageFilter(localization, undefined)).toBe('')
    expect(getLanguageFilter(undefined, 'fr')).toBe('')
  })
})
