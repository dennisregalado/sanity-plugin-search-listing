/**
 * The site document (`site` plugin option): one document whose listing is the site's own and
 * the fallback for every other listing, and whose reference fields say which pages live at
 * fixed routes (the homepage at `/`, the 404 page at `404`). No React: tested on its own.
 */
import type {NormalizedLocalization} from '../localization'
import {getCanonicalDocumentId} from '../resolveSlug'
import type {SearchListingFallbacks, SearchListingSiteOptions} from '../types'
import {getPathBreadcrumbSegments} from './utils'

/** A route's page: a reference field on the site document, or a query for the page's id. */
export type SiteRouteSource =
  {kind: 'field'; path: string} | {kind: 'query'; query: string; params: Record<string, string>}

export type SiteRoute = {path: string; source: SiteRouteSource}

/** The `site` option, checked and with its defaults. */
export type NormalizedSite = {
  /** The site document of the default language (or the only one). */
  document: string
  /**
   * The site document of a language: `document` itself unless the option is a function of the
   * language (`(language) => 'preferences-' + language`). No language reads the default one.
   */
  documentFor: (language?: string) => string
  field: string
  routes: SiteRoute[]
}

/** What a listing is, given the site document. */
export type SiteRole = {kind: 'site'} | {kind: 'route'; path: string}

const FIELD_PATH_PATTERN = /^[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*$/

/** The `site` option, or `undefined` (with a warning) when it can't be used. */
export function normalizeSiteOption(
  site: unknown,
  localization?: NormalizedLocalization,
): NormalizedSite | undefined {
  if (site === undefined) return undefined
  const value = site as Partial<SearchListingSiteOptions> | null
  const documentFor = getDocumentFor(value?.document, localization)
  if (!value || !documentFor) {
    warn(
      '`site.document` must be the _id of the site document, or a function of the language ' +
        '(with the `localization` option) that returns it; `site` is ignored.',
    )
    return undefined
  }
  const field = typeof value.field === 'string' && value.field ? value.field : 'seo'
  if (!FIELD_PATH_PATTERN.test(field)) {
    warn(`\`site.field\` is not a field name: ${field}; \`site\` is ignored.`)
    return undefined
  }

  const routes: SiteRoute[] = []
  for (const [path, source] of Object.entries(value.routes ?? {})) {
    if (typeof source === 'string' && FIELD_PATH_PATTERN.test(source)) {
      routes.push({path, source: {kind: 'field', path: source}})
    } else if (source && typeof source === 'object' && typeof source.query === 'string') {
      routes.push({path, source: {kind: 'query', query: source.query, params: source.params ?? {}}})
    } else {
      warn(`\`site.routes['${path}']\` must be a reference field on the site document or {query}.`)
    }
  }

  return {document: documentFor(), documentFor, field, routes}
}

/** `site.document` as a function of the language, or `undefined` when it isn't usable. */
function getDocumentFor(
  document: SearchListingSiteOptions['document'] | undefined,
  localization: NormalizedLocalization | undefined,
): NormalizedSite['documentFor'] | undefined {
  if (typeof document === 'string') {
    const id = getCanonicalDocumentId(document.trim())
    return id ? () => id : undefined
  }
  if (typeof document !== 'function' || !localization) return undefined
  const byLanguage = new Map<string, string>()
  return (language = localization.defaultLanguage) => {
    let id = byLanguage.get(language)
    if (id === undefined) {
      const value = document(language)
      id = typeof value === 'string' ? getCanonicalDocumentId(value.trim()) : ''
      byLanguage.set(language, id)
    }
    return id
  }
}

/**
 * One query for the id of every route's page, as `{"r0": id, "r1": id}` in the order of
 * `site.routes`. Run it with the `drafts` perspective, so a draft of the site document counts.
 * `siteDocument` is the site document to read: the one of the edited document's language.
 */
export function getSiteRoutesQuery(
  site: NormalizedSite,
  siteDocument: string = site.document,
): {
  query: string
  params: Record<string, string>
} {
  const params: Record<string, string> = {siteDocument}
  const entries = site.routes.map((route, index) => {
    const {source} = route
    if (source.kind === 'query') Object.assign(params, source.params)
    const value =
      source.kind === 'field'
        ? `*[_id == $siteDocument][0].${source.path}._ref`
        : `(${source.query})`
    return `"r${index}": ${value}`
  })
  return {query: `{${entries.join(', ')}}`, params}
}

/**
 * The site document's listing, as fallbacks for every other listing. `$siteDocument` is set
 * per listing (see `getQueryParams`), so each language falls back to its own site document.
 */
export function getSiteFallbacks(site: NormalizedSite): SearchListingFallbacks {
  const source = (part: string) => ({
    query: `*[_id == $siteDocument][0].${site.field}.${part}`,
  })
  return {image: source('image'), title: source('title'), description: source('description')}
}

/**
 * The site document's fallbacks first, then the plugin's own `fallbacks`, for each part of
 * the listing.
 */
export function mergeFallbacks(
  first: SearchListingFallbacks | undefined,
  second: SearchListingFallbacks | undefined,
): SearchListingFallbacks | undefined {
  if (!first) return second
  if (!second) return first
  const toArray = <T>(value: T | T[] | undefined): T[] => {
    if (value === undefined) return []
    return Array.isArray(value) ? value : [value]
  }
  return {
    image: [...toArray(first.image), ...toArray(second.image)],
    title: [...toArray(first.title), ...toArray(second.title)],
    description: [...toArray(first.description), ...toArray(second.description)],
  }
}

/**
 * Whether the listing at `fieldName` on document `documentId` is the site's own, a page at a
 * fixed route, or neither. `routeIds` is the result of `getSiteRoutesQuery` for the site
 * document of `language`, the document's own.
 */
export function resolveSiteRole(
  site: NormalizedSite | undefined,
  routeIds: Record<string, unknown> | null | undefined,
  documentId: unknown,
  fieldName: unknown,
  language?: string,
): SiteRole | undefined {
  const id = getCanonicalDocumentId(documentId)
  if (!site || !id) return undefined
  if (id === site.documentFor(language)) {
    return fieldName === site.field ? {kind: 'site'} : undefined
  }

  const index = site.routes.findIndex(
    (_route, routeIndex) => getCanonicalDocumentId(routeIds?.[`r${routeIndex}`]) === id,
  )
  return index < 0 ? undefined : {kind: 'route', path: site.routes[index].path}
}

/** A route as breadcrumb segments: `/` stays `/`, `/collections/all` is two segments. */
export function getRouteSegments(path: string): string[] {
  const segments = path.split('/').filter(Boolean)
  return segments.length ? segments : ['/']
}

/** Whether a route is the homepage, whose listing falls back to the site's like `home`. */
export function isRootRoute(path: string | undefined): boolean {
  return path !== undefined && getRouteSegments(path)[0] === '/'
}

/**
 * The breadcrumb after the site's address: nothing for the site's own listing
 * (`https://acme.com`), the route for a routed page (`› /`, `› 404`), else the path prefix
 * and handle (`› pages › about`). A language prefix (`/fr`) comes first, and stands for the
 * language's homepage on its own: `› fr`, `› fr › 404`, `› fr › pages › about`.
 */
export function getListingPathSegments(
  options: {home: boolean; route: string | undefined},
  pathPrefix: string,
  handle: string,
  languagePrefix = '',
): string[] {
  const language = languagePrefix.split('/').filter(Boolean)
  if (options.home) return language
  if (options.route !== undefined) {
    const route = getRouteSegments(options.route)
    if (!language.length) return route
    return route[0] === '/' ? language : [...language, ...route]
  }
  return [...language, ...getPathBreadcrumbSegments(pathPrefix, handle)]
}

function warn(message: string) {
  // eslint-disable-next-line no-console -- a configuration mistake the developer must see
  console.warn(`sanity-plugin-search-listing: ${message}`)
}
