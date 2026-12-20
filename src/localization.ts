/**
 * Sites served in several languages, one document per language (sanity-plugin-markets,
 * document-internationalization): a document's language is a field on it, and every language
 * but the default lives under a path prefix (`/fr/about`). No React or Studio imports: the
 * Studio, the Functions and a frontend read the same rules.
 */

/** A language the site is served in. Only `id` is read here; the rest is for other tools. */
export interface SearchListingLanguage {
  id: string
  title?: string
  icon?: string
}

/**
 * The `localization` option. The same shape as `marketsLocalization(config)` from
 * `sanity-plugin-markets/core` returns, so one object can be passed to every plugin:
 *
 * ```ts
 * searchListing({localization: {defaultLanguage: 'en'}})
 * ```
 */
export interface SearchListingLocalization {
  /** The language served without a prefix, usually the source language: `'en'`. */
  defaultLanguage: string
  /** The field that holds a document's language. @defaultValue `'language'` */
  field?: string
  /**
   * The path prefix of a language other than `defaultLanguage`.
   * @defaultValue `(language) => '/' + language`
   */
  prefix?: (language: string) => string
  /** Every language, the default included. Not read by this plugin. */
  languages?: readonly SearchListingLanguage[]
}

/** The `localization` option, checked and with its defaults. */
export interface NormalizedLocalization {
  defaultLanguage: string
  field: string
  prefix: (language: string) => string
}

const FIELD_PATTERN = /^[A-Za-z_]\w*$/

const defaultPrefix = (language: string) => `/${language}`

/** The `localization` option, or `undefined` (with a warning) when it can't be used. */
export function normalizeLocalization(value: unknown): NormalizedLocalization | undefined {
  if (value === undefined || value === null) return undefined
  const option = value as Partial<SearchListingLocalization>
  if (typeof option.defaultLanguage !== 'string' || !option.defaultLanguage) {
    warn('`localization.defaultLanguage` must be a language id; `localization` is ignored.')
    return undefined
  }
  const field = option.field ?? 'language'
  if (typeof field !== 'string' || !FIELD_PATTERN.test(field)) {
    warn(`\`localization.field\` must be a top-level field name: ${String(field)}.`)
    return undefined
  }
  const prefix = typeof option.prefix === 'function' ? option.prefix : defaultPrefix
  return {defaultLanguage: option.defaultLanguage, field, prefix}
}

/** The language a document is in, or `undefined` for one without (or without `localization`). */
export function getDocumentLanguage(
  document: unknown,
  localization: NormalizedLocalization | undefined,
): string | undefined {
  if (!localization || !document || typeof document !== 'object') return undefined
  const language = (document as Record<string, unknown>)[localization.field]
  return typeof language === 'string' && language ? language : undefined
}

/**
 * A language's path prefix, normalized to `/fr` (leading slash, none trailing). Empty for the
 * default language, a document with no language, and without `localization`.
 */
export function getLanguagePrefix(
  language: string | undefined,
  localization: NormalizedLocalization | undefined,
): string {
  if (!localization || !language || language === localization.defaultLanguage) return ''
  const segments = localization.prefix(language).split('/').filter(Boolean)
  return segments.length ? `/${segments.join('/')}` : ''
}

/**
 * `path` under a language's prefix: `/about` in French is `/fr/about`, and the French
 * homepage (`/`) is `/fr`, never `/fr/`. A path without a leading slash (`404`) gets one.
 */
export function withLanguagePrefix(path: string, languagePrefix: string): string {
  if (!languagePrefix) return path
  const rest = path.replace(/^\/+/, '')
  return rest ? `${languagePrefix}/${rest}` : languagePrefix
}

/**
 * A GROQ filter that keeps the documents in the same language as the one being checked, for
 * `$language`; empty when the document has no language, so every document still counts.
 */
export function getLanguageFilter(
  localization: NormalizedLocalization | undefined,
  language: string | undefined,
): string {
  return localization && language ? `${localization.field} == $language` : ''
}

function warn(message: string) {
  // eslint-disable-next-line no-console -- a configuration mistake the developer must see
  console.warn(`sanity-plugin-search-listing: ${message}`)
}
