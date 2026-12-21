/**
 * The workbench dataset. Each document is served by the mocked Content Lake in `mock-api.mjs`.
 * Add documents here for new screenshot scenarios.
 */
const now = '2026-01-01T00:00:00Z'

export const IMAGE_ASSET_ID = 'image-0f1e2d3c4b5a69788796a5b4c3d2e1f00f1e2d3c-1200x630-png'

export const documents = [
  {
    _id: IMAGE_ASSET_ID,
    _type: 'sanity.imageAsset',
    _createdAt: now,
    _updatedAt: now,
    _rev: 'r1',
    url: `https://cdn.sanity.io/images/mock1234/production/0f1e2d3c4b5a69788796a5b4c3d2e1f00f1e2d3c-1200x630.png`,
    path: 'images/mock1234/production/0f1e2d3c4b5a69788796a5b4c3d2e1f00f1e2d3c-1200x630.png',
    assetId: '0f1e2d3c4b5a69788796a5b4c3d2e1f00f1e2d3c',
    extension: 'png',
    mimeType: 'image/png',
    originalFilename: 'share.png',
    size: 1024,
    metadata: {
      _type: 'sanity.imageMetadata',
      dimensions: {_type: 'sanity.imageDimensions', width: 1200, height: 630, aspectRatio: 1.9047},
      lqip: '',
    },
  },
  {
    _id: 'settings',
    _type: 'settings',
    _createdAt: now,
    _updatedAt: now,
    _rev: 'r1',
    title: 'Site settings',
    homepage: {_type: 'reference', _ref: 'page-home'},
    shopAll: {_type: 'reference', _ref: 'page-shop'},
    notFoundPage: {_type: 'reference', _ref: 'page-404'},
    // The site's own listing: every other listing's fallback.
    seo: {
      _type: 'seo',
      image: {_type: 'image', asset: {_type: 'reference', _ref: IMAGE_ASSET_ID}},
      title: 'Acme Store | Durable everyday goods',
      description: 'Durable everyday goods, made in small batches and built to last for years.',
    },
  },
  // The pages the settings document routes: /, /collections/all and 404.
  {
    _id: 'page-home',
    _type: 'page',
    _createdAt: now,
    _updatedAt: now,
    _rev: 'r1',
    title: 'Homepage',
  },
  {
    _id: 'page-shop',
    _type: 'page',
    _createdAt: now,
    _updatedAt: now,
    _rev: 'r1',
    title: 'Shop All',
  },
  {
    _id: 'page-404',
    _type: 'page',
    _createdAt: now,
    _updatedAt: now,
    _rev: 'r1',
    title: 'Page not found',
    description: 'The page you were looking for has moved or no longer exists.',
  },
  {
    _id: 'page-about',
    _type: 'page',
    _createdAt: now,
    _updatedAt: now,
    _rev: 'r1',
    title: 'About Us',
    description:
      'Acme makes durable everyday goods in small batches. Learn about our story, the people behind the work, and the materials we choose for every product we make.',
  },
  {
    _id: 'page-long',
    _type: 'page',
    _createdAt: now,
    _updatedAt: now,
    _rev: 'r1',
    title: 'Contact',
    slug: {_type: 'slug', current: 'contact'},
    seo: {
      _type: 'seo',
      title:
        'Contact Acme Store customer support for orders, returns, wholesale and press enquiries today',
      url: {_type: 'slug', current: 'about-us'},
    },
  },
  // A draft of `page-long` whose handle was edited: it moves the published page.
  {
    _id: 'drafts.page-long',
    _type: 'page',
    _createdAt: now,
    _updatedAt: now,
    _rev: 'r2',
    title: 'Contact',
    slug: {_type: 'slug', current: 'contact'},
    seo: {
      _type: 'seo',
      title:
        'Contact Acme Store customer support for orders, returns, wholesale and press enquiries today',
      url: {_type: 'slug', current: 'contact-us'},
    },
  },
  {
    _id: 'page-error',
    _type: 'page',
    _createdAt: now,
    _updatedAt: now,
    _rev: 'r1',
    title: 'Careers',
    seo: {_type: 'seo', url: {_type: 'slug', current: 'Join Us!'}},
  },
  {
    _id: 'page-empty',
    _type: 'page',
    _createdAt: now,
    _updatedAt: now,
    _rev: 'r1',
  },
  {
    _id: 'product-tote',
    _type: 'product',
    _createdAt: now,
    _updatedAt: now,
    _rev: 'r1',
    store: {
      title: 'Canvas Tote Bag',
      descriptionHtml:
        '<p>A <strong>heavyweight</strong> canvas tote with an inside pocket and reinforced handles.</p>',
      previewImageUrl: 'https://cdn.shopify.com/s/files/tote.png',
      slug: {_type: 'slug', current: 'canvas-tote-bag'},
      priceRange: {minVariantPrice: 1299},
    },
  },
  // French documents (`localization` option): each lives under /fr, and its listing falls back
  // to the French settings document.
  {
    _id: 'settings-fr',
    _type: 'settings',
    _createdAt: now,
    _updatedAt: now,
    _rev: 'r1',
    language: 'fr',
    title: 'Réglages du site',
    homepage: {_type: 'reference', _ref: 'page-home-fr'},
    notFoundPage: {_type: 'reference', _ref: 'page-404-fr'},
    seo: {
      _type: 'seo',
      image: {_type: 'image', asset: {_type: 'reference', _ref: IMAGE_ASSET_ID}},
      title: 'Acme Store | Des objets du quotidien durables',
      description:
        'Des objets du quotidien durables, fabriqués en petites séries et conçus pour durer des années.',
    },
  },
  {
    _id: 'page-home-fr',
    _type: 'page',
    _createdAt: now,
    _updatedAt: now,
    _rev: 'r1',
    language: 'fr',
    title: 'Accueil',
  },
  {
    _id: 'page-404-fr',
    _type: 'page',
    _createdAt: now,
    _updatedAt: now,
    _rev: 'r1',
    language: 'fr',
    title: 'Page introuvable',
    description: "La page que vous cherchez a été déplacée ou n'existe plus.",
  },
  {
    _id: 'page-about-fr',
    _type: 'page',
    _createdAt: now,
    _updatedAt: now,
    _rev: 'r1',
    language: 'fr',
    title: 'À propos',
    description:
      'Acme fabrique des objets du quotidien durables en petites séries. Découvrez notre histoire, les personnes derrière le travail et les matériaux que nous choisissons.',
    seo: {_type: 'seo', url: {_type: 'slug', current: 'a-propos'}},
  },
  // The French twin of `page-long`: the same handle as an English page, which is fine.
  {
    _id: 'page-contact-fr',
    _type: 'page',
    _createdAt: now,
    _updatedAt: now,
    _rev: 'r1',
    language: 'fr',
    title: 'Contact',
    slug: {_type: 'slug', current: 'contact'},
    seo: {_type: 'seo', url: {_type: 'slug', current: 'contact'}},
  },
]
