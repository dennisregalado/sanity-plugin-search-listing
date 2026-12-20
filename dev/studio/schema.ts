import {defineField, defineType} from 'sanity'

import {shopifyProduct} from '../../src'

export const schemaTypes = [
  defineType({
    name: 'page',
    title: 'Page',
    type: 'document',
    fields: [
      // The document's language (`localization` option), as sanity-plugin-markets stores it.
      defineField({name: 'language', type: 'string', readOnly: true}),
      defineField({name: 'title', type: 'string'}),
      defineField({name: 'slug', type: 'slug'}),
      defineField({name: 'description', type: 'text'}),
      defineField({
        name: 'seo',
        title: 'Search engine listing',
        type: 'seo',
        // The image, title and description fall back to the site document (the `site` option).
        options: {pathPrefix: '/pages/'},
      }),
    ],
  }),
  defineType({
    name: 'product',
    title: 'Product',
    type: 'document',
    fields: [
      defineField({name: 'title', type: 'string'}),
      defineField({
        name: 'store',
        title: 'Shopify',
        type: 'object',
        fields: [
          defineField({name: 'title', type: 'string'}),
          defineField({name: 'descriptionHtml', type: 'text'}),
          defineField({name: 'previewImageUrl', title: 'Preview image URL', type: 'string'}),
          defineField({name: 'slug', type: 'slug'}),
          defineField({
            name: 'priceRange',
            type: 'object',
            fields: [defineField({name: 'minVariantPrice', type: 'number'})],
          }),
        ],
      }),
      defineField({
        name: 'seo',
        title: 'Search engine listing',
        type: 'seo',
        options: {pathPrefix: '/products/', ...shopifyProduct},
      }),
    ],
  }),
  defineType({
    name: 'settings',
    title: 'Settings',
    type: 'document',
    fields: [
      defineField({name: 'language', type: 'string', readOnly: true}),
      defineField({name: 'title', type: 'string'}),
      // Like a Preferences document: which pages live at fixed routes (the `site` option).
      defineField({name: 'homepage', type: 'reference', to: [{type: 'page'}]}),
      defineField({
        name: 'shopAll',
        title: 'Shop All page',
        type: 'reference',
        to: [{type: 'page'}],
      }),
      defineField({
        name: 'notFoundPage',
        title: '404 page',
        type: 'reference',
        to: [{type: 'page'}],
      }),
      defineField({
        name: 'seo',
        title: 'Search engine listing',
        // The site's own listing: the `site` option in sanity.config.ts names this document.
        type: 'seo',
      }),
    ],
  }),
]
