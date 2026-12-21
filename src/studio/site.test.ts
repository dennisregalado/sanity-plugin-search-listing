import {afterEach, describe, expect, it, vi} from 'vitest'

import {normalizeLocalization} from '../localization'
import {resolveFieldOptions} from './options'
import {
  getListingPathSegments,
  getRouteSegments,
  getSiteFallbacks,
  getSiteRoutesQuery,
  isRootRoute,
  mergeFallbacks,
  normalizeSiteOption,
  resolveSiteRole,
} from './site'

const site = normalizeSiteOption({
  document: 'preferences',
  routes: {'/': 'homepage', '/collections/all': 'shopAll', '404': 'notFoundPage'},
})!

afterEach(() => vi.restoreAllMocks())

describe('normalizeSiteOption', () => {
  it('defaults the field to seo and reads reference fields and queries as routes', () => {
    const normalized = normalizeSiteOption({
      document: 'drafts.preferences',
      routes: {'/': 'homepage', blog: {query: '*[_type == "blog"][0]._id'}},
    })
    expect(normalized).toMatchObject({
      document: 'preferences',
      field: 'seo',
      routes: [
        {path: '/', source: {kind: 'field', path: 'homepage'}},
        {path: 'blog', source: {kind: 'query', query: '*[_type == "blog"][0]._id', params: {}}},
      ],
    })
  })

  it('ignores a site option without a document, and routes that are not fields', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(normalizeSiteOption({routes: {}})).toBeUndefined()
    expect(normalizeSiteOption({document: 'p', routes: {'/': 'not a path'}})?.routes).toEqual([])
    expect(warn).toHaveBeenCalledTimes(2)
    expect(normalizeSiteOption(undefined)).toBeUndefined()
  })
})

describe('getSiteRoutesQuery', () => {
  it('reads every route in one query', () => {
    expect(getSiteRoutesQuery(site)).toEqual({
      // Integer-like keys ('404') come first in a JavaScript object; the order only has to
      // match `site.routes`, which resolveSiteRole reads with the same indexes.
      query:
        '{"r0": *[_id == $siteDocument][0].notFoundPage._ref, "r1": *[_id == $siteDocument][0].homepage._ref, "r2": *[_id == $siteDocument][0].shopAll._ref}',
      params: {siteDocument: 'preferences'},
    })
  })
})

describe('resolveSiteRole', () => {
  // In `site.routes` order: 404, /, /collections/all.
  const routeIds = {r0: null, r1: 'page-home', r2: 'collection-all'}

  it('marks the site document, and only its own listing field', () => {
    expect(resolveSiteRole(site, routeIds, 'drafts.preferences', 'seo')).toEqual({kind: 'site'})
    expect(resolveSiteRole(site, routeIds, 'preferences', 'otherSeo')).toBeUndefined()
  })

  it('finds a routed page by its published or draft id', () => {
    expect(resolveSiteRole(site, routeIds, 'drafts.page-home', 'seo')).toEqual({
      kind: 'route',
      path: '/',
    })
    expect(resolveSiteRole(site, routeIds, 'collection-all', 'seo')).toEqual({
      kind: 'route',
      path: '/collections/all',
    })
  })

  it('leaves other documents alone, and everything without a site option', () => {
    expect(resolveSiteRole(site, routeIds, 'page-about', 'seo')).toBeUndefined()
    expect(resolveSiteRole(undefined, routeIds, 'page-home', 'seo')).toBeUndefined()
  })
})

describe('routes', () => {
  it('shows the root as / and splits longer routes', () => {
    expect(getRouteSegments('/')).toEqual(['/'])
    expect(getRouteSegments('404')).toEqual(['404'])
    expect(getRouteSegments('/collections/all')).toEqual(['collections', 'all'])
    expect(isRootRoute('/')).toBe(true)
    expect(isRootRoute('404')).toBe(false)
    expect(isRootRoute(undefined)).toBe(false)
  })

  it('gives each kind of listing its breadcrumb', () => {
    expect(getListingPathSegments({home: true, route: undefined}, '/pages/', 'x')).toEqual([])
    expect(getListingPathSegments({home: false, route: '/'}, '/pages/', 'x')).toEqual(['/'])
    expect(getListingPathSegments({home: false, route: '404'}, '/pages/', 'x')).toEqual(['404'])
    expect(getListingPathSegments({home: false, route: undefined}, '/pages/', 'about')).toEqual([
      'pages',
      'about',
    ])
  })
})

describe('a site in several languages', () => {
  const localization = normalizeLocalization({defaultLanguage: 'en'})
  const localized = normalizeSiteOption(
    {document: (language: string) => `preferences-${language}`, routes: {'/': 'homepage'}},
    localization,
  )!

  it('gives each language its own site document, the default one without a language', () => {
    expect(localized.document).toBe('preferences-en')
    expect(localized.documentFor('fr')).toBe('preferences-fr')
    expect(localized.documentFor()).toBe('preferences-en')
    expect(getSiteRoutesQuery(localized, localized.documentFor('fr')).params).toEqual({
      siteDocument: 'preferences-fr',
    })
  })

  it("marks each language's site document as the site, for documents in that language", () => {
    expect(resolveSiteRole(localized, null, 'drafts.preferences-fr', 'seo', 'fr')).toEqual({
      kind: 'site',
    })
    expect(resolveSiteRole(localized, null, 'preferences-en', 'seo', 'en')).toEqual({
      kind: 'site',
    })
    expect(resolveSiteRole(localized, null, 'preferences-fr', 'seo', 'en')).toBeUndefined()
  })

  it('needs `localization` for a function, and a string still works without it', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(normalizeSiteOption({document: () => 'preferences'})).toBeUndefined()
    expect(warn).toHaveBeenCalledTimes(1)
    expect(normalizeSiteOption({document: 'preferences'}, localization)?.documentFor('fr')).toBe(
      'preferences',
    )
  })

  it('puts the language prefix first in the breadcrumb, and alone for its homepage', () => {
    expect(getListingPathSegments({home: true, route: undefined}, '/', '', '/fr')).toEqual(['fr'])
    expect(getListingPathSegments({home: false, route: '/'}, '/pages/', '', '/fr')).toEqual(['fr'])
    expect(getListingPathSegments({home: false, route: '404'}, '/pages/', '', '/fr')).toEqual([
      'fr',
      '404',
    ])
    expect(
      getListingPathSegments({home: false, route: undefined}, '/pages/', 'about', '/fr'),
    ).toEqual(['fr', 'pages', 'about'])
    expect(
      getListingPathSegments({home: false, route: undefined}, '/pages/', 'about', '/fr-ca'),
    ).toEqual(['fr-ca', 'pages', 'about'])
  })
})

describe('resolveFieldOptions with a site role', () => {
  it('treats the site document like home: no handle, longer description', () => {
    const options = resolveFieldOptions({}, {kind: 'site'})
    expect(options).toMatchObject({home: true, route: undefined, hasHandle: false})
    expect(options.maxLength.description).toBe(320)
  })

  it('gives a routed page no handle but the usual lengths', () => {
    const options = resolveFieldOptions({pathPrefix: '/pages/'}, {kind: 'route', path: '404'})
    expect(options).toMatchObject({home: false, route: '404', hasHandle: false})
    expect(options.maxLength.description).toBe(160)
  })
})

describe('site fallbacks', () => {
  it('reads the site listing, before the plugin fallbacks', () => {
    const merged = mergeFallbacks(getSiteFallbacks(site), {title: 'headline'})
    expect(merged?.title).toEqual([
      // `$siteDocument` is set per listing: the site document of its language.
      {query: '*[_id == $siteDocument][0].seo.title'},
      'headline',
    ])
    expect(mergeFallbacks(undefined, {title: 'x'})).toEqual({title: 'x'})
  })
})
