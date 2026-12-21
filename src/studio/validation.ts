import type {SlugValidationContext} from 'sanity'

import {getDocumentLanguage, getLanguageFilter, type NormalizedLocalization} from '../localization'
import {DEFAULT_SLUG_CURRENT, getCanonicalDocumentId} from '../resolveSlug'
import {API_VERSION} from './constants'
import {getValidationFieldOptions} from './options'

/**
 * A handle must not collide with another document's handle or routing slug. With
 * `localization`, only documents in the same language count: `/about` and `/fr/about` are
 * different URLs, so English and French can both use `about`.
 */
export function createUrlHandleUniqueCheck(localization?: NormalizedLocalization) {
  return async function isUrlHandleUnique(slug: string, context: SlugValidationContext) {
    const {document, getClient} = context
    const id = getCanonicalDocumentId(document?._id)

    if (!document?._type || !id) {
      return true
    }

    // The handle, and every routing slug field the type uses (`slug`, or e.g. `store.slug`).
    const configured = getValidationFieldOptions(context).slug?.current
    const currentPaths = configured?.length ? configured : DEFAULT_SLUG_CURRENT
    const owned = ['seo.url', ...currentPaths.filter((path) => /^[A-Za-z_][\w.]*$/.test(path))]
      .map((path) => `${path}.current == $slug`)
      .join(' || ')
    const language = getDocumentLanguage(document, localization)
    const languageFilter = getLanguageFilter(localization, language)

    const isTaken = await getClient({apiVersion: API_VERSION})
      .withConfig({perspective: 'raw'})
      .fetch<boolean>(
        `defined(*[
        _type == $type &&
        !(_id in path("versions.**")) &&
        !(_id in [$id, $draftId]) &&${languageFilter ? `\n        ${languageFilter} &&` : ''}
        (${owned})
      ][0]._id)`,
        {draftId: `drafts.${id}`, id, slug, type: document._type, language: language ?? null},
      )

    return !isTaken
  }
}

/** The check without `localization`: a handle is unique across every language. */
export const isUrlHandleUnique = createUrlHandleUniqueCheck()
