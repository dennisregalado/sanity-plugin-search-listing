---
name: search-listing-setup
description: >
  Set up sanity-plugin-search-listing in a Sanity Studio, or migrate a project to it: register
  the plugin, add the `seo` field to each document type with its route, URL handle and
  fallbacks, and hide the routing slug. Use when adding SEO/search listing fields, URL handles
  or sharing-image fallbacks to a Sanity schema, or replacing a hand-rolled SEO object.
---

# Search listing setup

`sanity-plugin-search-listing` registers one object type, `seo` (`image`, `title`, `description`, `url`), with a Google-style preview. Editors set the page's URL handle in `seo.url`; nothing else about routing is shown to them.

Three skills cover a full setup. Do them in order:

1. **This skill**: Studio config and schema.
2. **`search-listing-functions`**: Sanity Functions that save the slug and create redirects.
3. **`search-listing-metadata`**: frontend metadata using the same fallbacks.

## 1. Inventory before writing anything

Answer these from the code, not from assumptions. Write the answers down; later steps use them.

- **Routed types.** Which document types have their own URL, and what is each route? Read the frontend router (e.g. `src/routes/pages/[slug]`, `app/blog/[slug]`). Record `type → path prefix`.
- **Routing field.** What does each route query on? Usually `slug.current`. Shopify-synced types (Sanity Connect) route on `store.slug.current` and are owned by Shopify.
- **Fixed-URL documents.** Singletons with one URL (`/`, `/about`, a landing page).
- **Site URL.** The production origin (`https://acme.com`), from the frontend's env or deploy config. Several sites in one schema: one origin per type.
- **Site-wide settings.** A singleton (`preferences`, `settings`, `siteSettings`) that holds the site's own listing (the default title, description and sharing image), and usually reference fields naming the homepage, the 404 page and other fixed pages. Name it in the plugin's `site` option (below); type names alone do nothing. Without one, `home: true` on its `seo` field marks the site's listing.
- **Languages.** One document per language (a `language` field; `sanity-plugin-markets` or document-internationalization)? Record the field, the default language and the prefix of the others (`/fr`). Pass them as the plugin's `localization` option (with Markets: `marketsLocalization(config)` from `sanity-plugin-markets/core`), and make `site.document` a function of the language when each language has its own settings document. Then remove any hand-rolled per-language handle uniqueness, `/fr` routes or `$language` fallback queries: the plugin does them. See the README's Languages section.
- **Existing SEO data.** Any type already named `seo` (it collides with the plugin's), and any fields such as `metaTitle`, `ogImage`, `seoDescription` that hold content.

## 2. Install and register

```sh
npm install sanity-plugin-search-listing
```

The plugin requires Sanity Studio 6.27 or later, or Studio 7 (`sanity` ^6.27.0 || ^7.0.0, React 19.2, Node.js 22.12 or later). It depends on `@sanity/ui` 4 and `@sanity/icons` 5, the versions `sanity` installs, so do not add them separately. If the project is on an earlier Sanity 6, upgrade the Studio to 6.27 or later first, or pin `sanity-plugin-search-listing@2`; on Sanity 5, pin `sanity-plugin-search-listing@1.3`.

```ts
// sanity.config.ts
import {searchListing} from 'sanity-plugin-search-listing'

export default defineConfig({
  plugins: [
    structureTool(/* ... */),
    // After structureTool(): it adds the Duplicate action this plugin wraps, so a duplicate
    // is titled "… Copy" with its own URL instead of the original's. `duplicate: false` turns that off.
    searchListing({
      siteName: 'Site Name', // defaults to the workspace title
      // The live site's origin, shown in the preview instead of the Studio's host
      // (localhost / *.sanity.studio). Must be an absolute http(s) URL, or it is ignored.
      siteUrl: 'https://acme.com',
      // The settings singleton: its listing (title, description, image) is every listing's
      // fallback, and its reference fields put pages at fixed routes.
      site: {
        document: 'preferences',
        routes: {'/': 'homepage', '/collections/all': 'shopAll', '404': 'notFoundPage'},
      },
    }),
  ],
})
```

TypeScript weak-type checking rejects an options object whose properties are all unknown to an older plugin version. If a project must type-check against an older version, include `siteName` so at least one property overlaps.

## 3. Add the field to each type

```ts
defineField({
  name: 'seo',
  title: 'Search engine listing',
  type: 'seo',
  group: 'seo', // if the type uses groups
  options: {
    pathPrefix: '/blog/', // the route from the inventory
  },
})
```

Field options (`SearchListingFieldOptions`):

| Option       | Use                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------- |
| `pathPrefix` | Route before the handle. `/` for top-level pages.                                            |
| `handle`     | `false` for a fixed-URL document: the preview shows `pathPrefix` alone and the URL field is removed. |
| `home`       | `true` on the site's own listing when the plugin's `site` option isn't used: no handle, host alone, "Site title". |
| `siteUrl`    | This type's site, overriding the plugin's `siteUrl`, when one schema serves several sites.   |
| `fallbacks`  | Per-field fallbacks, tried before the plugin's. See below.                                   |

Several types sharing the same options (a route, a preset) can use a named subtype instead of repeating them; a field's own options are merged on top, shallowly:

```ts
defineType({name: 'productSeo', type: 'seo', options: {pathPrefix: '/products/', ...shopifyProduct}})
```

An `seo` field nested in an object or array gets its own options too, but the Functions only read a top-level field named `seo`. Put the routed listing there.

### Routing slug

For every routed type, keep the `slug` field the frontend queries but **hide it**: functions set it from `seo.url` (see `search-listing-functions`). Remove `options.source` and `required` validation, since editors never fill it.

```ts
defineField({name: 'slug', type: 'slug', hidden: true})
```

Do not hide or change `store.slug` on Shopify types. Make their `seo` field `readOnly: true` if Shopify owns their SEO.

### Fallbacks

When a listing field is empty, the Studio shows a fallback in its place. Mirror exactly what the frontend will use, so the preview never promises something the site does not render.

```ts
import {defaultFallbacks, shopifyCollection, shopifyProduct} from 'sanity-plugin-search-listing'

// Sanity Connect product / collection: title, description, image, URL and price from `store`
options: {pathPrefix: '/products/', ...shopifyProduct}
options: {pathPrefix: '/collections/', ...shopifyCollection}
// The settings document holding the site's own listing: prefer the plugin's `site` option
options: {home: true}
// Extend the defaults rather than replacing them
options: {pathPrefix: '/blog/', fallbacks: {title: [...defaultFallbacks.title, 'headline'], description: 'excerpt'}}
// A person: their portrait
options: {pathPrefix: '/team/', fallbacks: {image: {path: 'portrait', label: 'Portrait'}}}
// A landing page whose intro copy is the description
options: {pathPrefix: '/makers', handle: false, fallbacks: {description: 'content'}}
```

Rules:

- A source is a document path (`'portrait'` or `{path, label}`) or a live GROQ query (`{query, params?, label?}`, given `$id`, `$draftId`, `$type`).
- Order: the field's sources, then the plugin's.
- Without field fallbacks, `title` reads `title`, `name`, and `description` reads `description`. Nothing reads `store.*` or `body` unless configured. Setting `title` or `description` on a field **replaces** these; extend with `defaultFallbacks`; `[]` turns them off.
- **Sanity Connect** (a `store` object with `gid`, `title`, `descriptionHtml`, `slug`, `previewImageUrl`/`imageUrl`): always use `shopifyProduct` / `shopifyCollection`, never hand-written `store.*` paths. They also set the URL source (`store.title`, `store.slug`) and the price line.
- The plugin's `site` option names the settings document: `site: {document: 'preferences', routes: {'/': 'homepage', '404': 'notFoundPage'}}` (route values are its reference fields, or `{query}` for a page id). Its listing becomes every listing's fallback (after the field's own, before the plugin's `fallbacks`), so don't also write fallback queries for it. Routed pages lose the URL handle and show their route; the homepage skips its own title/description and falls back to the site's listing.
- Other options: `home: true` for the site's own listing without `site` (no handle, host alone, 320-character description); `maxLength: {title, description}`; `slug: {source, current}` when the URL comes from fields other than `title`/`name` and `slug`.
- Image values may be a Sanity image, an image asset, or a URL.

Check the real field names before writing a path: other sync tools than Sanity Connect name them differently, and then the presets do not apply.

## 4. Migrating an existing project

Work through `migrating.md` in this folder when the project already has slugs, SEO fields or redirects.

## 5. Verify

- Run the Studio, open one document of each routed type, and check the preview: site URL and breadcrumb, title, description, image (or fallback with its label). The site URL must be the live site, not localhost.
- Type a handle with a space: the field must show a validation error. Type another document's handle: it must say the slug is in use.
- Open a fixed-URL document: no URL handle field.
- Run the schema/type generation the project uses (e.g. `sanity schema extract && sanity typegen generate`).
