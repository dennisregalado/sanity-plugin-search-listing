import {describe, expect, it} from 'vitest'

import {
  defaultFallbacks,
  getFallbackSources,
  getImageUrl,
  getPathValue,
  getQueryKey,
  hasFallbackValue,
  type NormalizedSource,
  resolveFallback,
  splitDocumentQuery,
} from './fallbacks'
import {shopifyProduct} from './presets'

const GLOBAL_IMAGE = {query: '*[_id == "preferences"][0].seo.image', label: 'Preferences'}

describe('getFallbackSources', () => {
  it('skips the document defaults on a home listing and uses the plugin fallbacks', () => {
    const plugin = {
      title: {query: '*[_id == "site"][0].title', label: 'Site'},
      description: 'tagline',
    }
    const paths = (sources: ReturnType<typeof getFallbackSources>) =>
      sources.map((s) => (s.kind === 'path' ? s.path : s.query))

    expect(paths(getFallbackSources('title', undefined, plugin, {home: true}))).toEqual([
      '*[_id == "site"][0].title',
    ])
    expect(paths(getFallbackSources('description', undefined, plugin, {home: true}))).toEqual([
      'tagline',
    ])
    expect(getFallbackSources('title', undefined, undefined, {home: true})).toEqual([])
  })

  it("lets a home listing's own fallbacks override, before the plugin's", () => {
    const sources = getFallbackSources(
      'title',
      {title: 'headline'},
      {title: 'siteTitle'},
      {home: true},
    )
    expect(sources.map((s) => s.kind === 'path' && s.path)).toEqual(['headline', 'siteTitle'])
  })

  it('reads title and description from the document by default', () => {
    expect(
      getFallbackSources('title', undefined, undefined).map((s) => s.kind === 'path' && s.path),
    ).toEqual(['title', 'name'])
    expect(
      getFallbackSources('description', undefined, undefined).map(
        (s) => s.kind === 'path' && s.path,
      ),
    ).toEqual(['description'])
    expect(getFallbackSources('image', undefined, undefined)).toEqual([])
  })

  it('tries the field fallbacks, then the plugin fallbacks', () => {
    const sources = getFallbackSources(
      'image',
      {image: {path: 'store.previewImageUrl', label: 'Shopify'}},
      {image: GLOBAL_IMAGE},
    )

    expect(sources).toEqual([
      {kind: 'path', path: 'store.previewImageUrl', label: 'Shopify'},
      {kind: 'query', query: GLOBAL_IMAGE.query, params: {}, label: 'Preferences'},
    ])
  })

  it('replaces the document defaults when the field sets its own', () => {
    expect(getFallbackSources('title', {title: 'headline'}, {title: 'siteTitle'})).toEqual([
      {kind: 'path', path: 'headline'},
      {kind: 'path', path: 'siteTitle'},
    ])
    // An empty list turns the defaults off.
    expect(getFallbackSources('title', {title: []}, undefined)).toEqual([])
  })

  it('keeps the document defaults when the field only sets another field', () => {
    expect(getFallbackSources('title', {image: 'mainImage'}, undefined)).toHaveLength(2)
  })

  it('extends the defaults with defaultFallbacks, as the Shopify preset does', () => {
    expect(
      getFallbackSources('title', {title: [...defaultFallbacks.title, 'headline']}, undefined).map(
        (s) => s.kind === 'path' && s.path,
      ),
    ).toEqual(['title', 'name', 'headline'])
    expect(
      getFallbackSources('description', shopifyProduct.fallbacks, undefined).map(
        (s) => s.kind === 'path' && s.path,
      ),
    ).toEqual(['description', 'store.descriptionHtml'])
  })

  it('drops sources it cannot use', () => {
    expect(getFallbackSources('image', {image: ['', {path: ' '}, {} as never]}, undefined)).toEqual(
      [],
    )
  })
})

describe('getPathValue', () => {
  it('walks objects and array indexes', () => {
    const document = {store: {slug: {current: 'chair'}}, images: [{url: 'a'}]}
    expect(getPathValue(document, 'store.slug.current')).toBe('chair')
    expect(getPathValue(document, 'images.0.url')).toBe('a')
    expect(getPathValue(document, 'store.missing.deep')).toBeUndefined()
  })
})

describe('hasFallbackValue', () => {
  it('rejects empty values, including an image with only a _type', () => {
    expect(hasFallbackValue('')).toBe(false)
    expect(hasFallbackValue('  ')).toBe(false)
    expect(hasFallbackValue([])).toBe(false)
    expect(hasFallbackValue({_type: 'image'})).toBe(false)
    expect(hasFallbackValue(null)).toBe(false)
    expect(hasFallbackValue({_type: 'image', asset: {_ref: 'x'}})).toBe(true)
    expect(hasFallbackValue('https://cdn.shopify.com/a.jpg')).toBe(true)
  })
})

describe('resolveFallback', () => {
  const shopify: NormalizedSource = {kind: 'path', path: 'store.previewImageUrl', label: 'Shopify'}
  const global: NormalizedSource = {kind: 'query', query: GLOBAL_IMAGE.query, params: {}}

  it('uses the first source with a value', () => {
    const document = {store: {previewImageUrl: 'https://cdn.shopify.com/a.jpg'}}
    const results = new Map([[getQueryKey(global), {asset: {_ref: 'image-abc-10x10-png'}}]])

    expect(resolveFallback([shopify, global], document, results)).toEqual({
      value: 'https://cdn.shopify.com/a.jpg',
      source: shopify,
    })
  })

  it('falls through to the global query', () => {
    const results = new Map([[getQueryKey(global), {asset: {_ref: 'image-abc-10x10-png'}}]])

    expect(resolveFallback([shopify, global], {store: {}}, results)?.source).toBe(global)
  })

  it('skips a query that has not returned yet', () => {
    expect(resolveFallback([global, shopify], {}, new Map())).toBeUndefined()
  })
})

describe('getImageUrl', () => {
  const project = {projectId: 'p1', dataset: 'production'}

  it('builds a CDN URL from an image reference', () => {
    expect(getImageUrl({_type: 'image', asset: {_ref: 'image-abc123-1200x630-jpg'}}, project)).toBe(
      'https://cdn.sanity.io/images/p1/production/abc123-1200x630.jpg?w=1200&fit=max&auto=format',
    )
  })

  it('accepts URLs and dereferenced assets', () => {
    expect(getImageUrl('https://cdn.shopify.com/a.jpg', project)).toBe(
      'https://cdn.shopify.com/a.jpg',
    )
    expect(getImageUrl({asset: {url: 'https://cdn.sanity.io/x.png'}}, project)).toBe(
      'https://cdn.sanity.io/x.png',
    )
    expect(getImageUrl({_id: 'image-abc-10x10-png'}, project)).toContain('/abc-10x10.png')
  })

  it('returns nothing for values it cannot show', () => {
    expect(getImageUrl('not a url', project)).toBeUndefined()
    expect(getImageUrl({asset: {_ref: 'file-abc-pdf'}}, project)).toBeUndefined()
    expect(getImageUrl({asset: {_ref: 'image-abc-10x10-png'}}, {})).toBeUndefined()
  })
})

describe('splitDocumentQuery', () => {
  it('splits a document query from the field path it reads', () => {
    expect(splitDocumentQuery('*[_type == "preferences"][0].seo.image')).toEqual({
      documentQuery: '*[_type == "preferences"][0]',
      path: 'seo.image',
    })
    expect(splitDocumentQuery(' *[_id == $id][0] . image ')).toEqual({
      documentQuery: '*[_id == $id][0]',
      path: 'image',
    })
  })

  it('leaves other queries alone', () => {
    expect(splitDocumentQuery('*[_type == "preferences"][0]')).toBeUndefined()
    expect(
      splitDocumentQuery('coalesce(*[_id == "a"][0].image, *[_id == "b"][0].image)'),
    ).toBeUndefined()
    expect(splitDocumentQuery('*[_type == "settings"][0].images[0].asset')).toBeUndefined()
    expect(splitDocumentQuery('"static"')).toBeUndefined()
  })
})
