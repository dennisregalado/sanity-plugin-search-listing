import type {SearchListingLocalization} from './localization'
import type {SlugOptions} from './resolveSlug'

export type {SearchListingLanguage, SearchListingLocalization} from './localization'

/**
 * Where a fallback comes from when the search listing field is empty:
 *
 * - A path on the document being edited, such as `'store.previewImageUrl'`.
 * - A GROQ query, such as `{query: '*[_id == "preferences"][0].seo.image'}`. It receives
 *   `$id`, `$draftId` and `$type` for the document being edited, plus any `params`, and
 *   updates live while the Studio is open. With the `localization` option it also receives
 *   `$language`, the document's language (the default language when it has none), and with
 *   `site`, `$siteDocument`: the site document of that language.
 *
 * `label` names the source under the fallback, such as `'Shopify'` or `'Preferences'`.
 */
export type SearchListingFallbackSource =
  | string
  | {path: string; label?: string}
  | {query: string; params?: Record<string, string>; label?: string}

/**
 * A fallback value. An image fallback can be a Sanity image object, an image asset, or a
 * URL; a title or description fallback is a string, HTML, or Portable Text.
 */
export type SearchListingFallbackValue = string | Record<string, unknown> | unknown[]

/** One source or several, tried in order, for each field of the search listing. */
export interface SearchListingFallbacks {
  image?: SearchListingFallbackSource | SearchListingFallbackSource[]
  title?: SearchListingFallbackSource | SearchListingFallbackSource[]
  description?: SearchListingFallbackSource | SearchListingFallbackSource[]
}

/**
 * The site document, read live while the Studio is open:
 *
 * - Its listing (`field`) shows the site's address alone, has no URL handle, its title field
 *   reads "Site title", and its title, description and image are the fallback for every other
 *   listing (before the plugin's `fallbacks`).
 * - Each page a route points to shows that route (`https://acme.com › /`, `› 404`) instead of
 *   a URL handle. The homepage (`/`) falls back to the site's listing rather than its own
 *   fields; other routed pages read their own fields first.
 *
 * ```ts
 * searchListing({
 *   site: {
 *     document: 'preferences',
 *     routes: {'/': 'homepage', '/collections/all': 'shopAll', '404': 'notFoundPage'},
 *   },
 * })
 * ```
 */
export interface SearchListingSiteOptions {
  /**
   * The site document's `_id`. With the `localization` option, a function of the language
   * gives each language its own site document, which is then its listings' fallback and its
   * routes' source: `(language) => 'preferences-' + language`.
   */
  document: string | ((language: string) => string)
  /** Its `seo` field. @defaultValue `'seo'` */
  field?: string
  /**
   * Fixed routes and the page at each: the name of a reference field on the site document
   * (`'homepage'`), or a GROQ query for the page's `_id` (`{query, params?}`).
   */
  routes?: Record<string, string | {query: string; params?: Record<string, string>}>
}

export interface SearchListingPluginOptions {
  /**
   * The site name shown above the search result preview.
   * Falls back to the current workspace title when omitted.
   */
  siteName?: string
  /**
   * The site's own URL, such as `'https://acme.com'`, shown before the path in the listing
   * preview and under the URL handle. A trailing slash is fine; anything other than an absolute
   * http(s) URL is ignored with a warning. Falls back to the Studio's own origin when omitted.
   * A field's own `siteUrl` option overrides it.
   */
  siteUrl?: string
  /**
   * Fallbacks for every `seo` field, tried after the field's own `fallbacks`. Use it for
   * site-wide defaults, such as a sharing image set in a settings document.
   */
  fallbacks?: SearchListingFallbacks
  /**
   * Duplicating a document with an `seo` field leaves out its URL handle and routing slug and
   * appends `titleSuffix` to its title, so "Homepage" is copied as "Homepage Copy" at
   * `homepage-copy` instead of claiming the original's URL. `false` keeps the Studio's
   * default Duplicate; `omit` names the routing slug fields; `titleSuffix: false` keeps the title.
   * @defaultValue `true` (omits `slug`, appends `' Copy'`)
   */
  duplicate?: boolean | {omit?: string[]; titleSuffix?: string | false}
  /**
   * The site document: a singleton (such as `preferences`) whose listing is the site's own
   * and whose reference fields say which pages live at fixed routes. See
   * `SearchListingSiteOptions`.
   */
  site?: SearchListingSiteOptions
  /**
   * A site served in several languages, one document per language
   * (`sanity-plugin-markets`, document-internationalization). Each listing then:
   *
   * - shows its language's prefix in the preview and before the URL handle:
   *   `acme.com › fr › pages › about`, and `acme.com › fr` for the French homepage;
   * - only has to be unique within its language: English and French can both be `about`;
   * - falls back to its own language's site document (see `site.document`).
   *
   * Pass `marketsLocalization(config)` from `sanity-plugin-markets/core`, or
   * `{defaultLanguage: 'en'}` for documents with a `language` field and `/fr`-style prefixes.
   */
  localization?: SearchListingLocalization
}

export type SearchListingValue = {
  _type?: 'seo'
  image?: unknown
  title?: string | null
  description?: string | null
  url?: {
    _type?: 'slug'
    current?: string | null
  } | null
}

/** Set as `options` on a field of type `seo`. */
export interface SearchListingFieldOptions {
  /** The route the document lives under, shown before the URL handle. Defaults to `/`. */
  pathPrefix?: string
  /**
   * The site URL for this field, overriding the plugin's `siteUrl`: for schemas that serve
   * several sites, such as `'https://shop.acme.com'`.
   */
  siteUrl?: string
  /**
   * Set to `false` for a document with a fixed URL, such as a landing page singleton. The
   * preview then shows `pathPrefix` as the whole path and the URL handle field is removed.
   */
  handle?: boolean
  /**
   * Fallbacks for this field, tried before the plugin's. Setting `title` or `description`
   * here replaces the defaults read from the document (`title`, then `name`; `description`);
   * extend them with `defaultFallbacks`: `title: [...defaultFallbacks.title, 'headline']`.
   */
  fallbacks?: SearchListingFallbacks
  /**
   * The site's own listing, set on a settings document when the `site` plugin option is not
   * used (prefer `site`, which also routes the homepage and 404 page). It has no URL handle,
   * the preview shows the host alone, the description may run to 320 characters, and the
   * title field reads "Site title". Title and description skip the document's own fields and
   * fall back to the plugin's `fallbacks`; this field's `fallbacks` still come first.
   */
  home?: boolean
  /**
   * Lengths past which the listing warns that search engines may truncate it.
   * @defaultValue `{title: 70, description: 160}` (description 320 with `home`)
   */
  maxLength?: {title?: number; description?: number}
  /**
   * Where the URL comes from when the document has no URL handle of its own: the fields a
   * slug is derived from, and the slug fields it may already route on. Dot paths.
   * @defaultValue `{source: ['title', 'name'], current: ['slug']}`
   */
  slug?: SlugOptions
  /** Extra lines in the listing preview. */
  preview?: {
    /**
     * A price shown under the description: a path to a number, such as Sanity Connect's
     * `store.priceRange.minVariantPrice`, and its currency (default `USD`).
     */
    price?: string | {path: string; currency?: string}
  }
}
