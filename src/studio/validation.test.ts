import {evaluate, parse} from 'groq-js'
import type {SlugValidationContext} from 'sanity'
import {describe, expect, it} from 'vitest'

import {normalizeLocalization} from '../localization'
import {createUrlHandleUniqueCheck, isUrlHandleUnique} from './validation'

const dataset = [
  {_id: 'about-en', _type: 'page', language: 'en', seo: {url: {current: 'about'}}},
  {_id: 'drafts.contact-fr', _type: 'page', language: 'fr', slug: {current: 'contact'}},
]

/** A validation context whose client evaluates GROQ against `dataset`. */
function context(document: Record<string, unknown>): SlugValidationContext {
  const client = {
    withConfig: () => client,
    fetch: async (query: string, params: Record<string, unknown>) =>
      (await evaluate(parse(query, {params}), {dataset, params})).get(),
  }
  return {document, getClient: () => client, path: ['seo', 'url']} as never
}

describe('URL handle uniqueness', () => {
  const localized = createUrlHandleUniqueCheck(normalizeLocalization({defaultLanguage: 'en'}))
  const french = {_id: 'about-fr', _type: 'page', language: 'fr'}

  it('lets each language use the same handle', async () => {
    expect(await localized('about', context(french))).toBe(true)
  })

  it('still refuses a handle taken in the same language, drafts included', async () => {
    expect(await localized('contact', context(french))).toBe(false)
    expect(await localized('about', context({_id: 'x', _type: 'page', language: 'en'}))).toBe(false)
  })

  it('without localization, every language counts', async () => {
    expect(await isUrlHandleUnique('about', context(french))).toBe(false)
  })
})
