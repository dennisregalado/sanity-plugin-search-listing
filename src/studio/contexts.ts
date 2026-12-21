import React from 'react'

import {type ResolvedFieldOptions, resolveFieldOptions} from './options'
import type {ResolvedFallbacks} from './types'
import {getHost} from './utils'

export const SiteNameContext = React.createContext(null as string | null)
export const PathPrefixContext = React.createContext('/')
/** The document's language prefix, such as `/fr`; empty for the default language. */
export const LanguagePrefixContext = React.createContext('')
/**
 * Parameters every fallback query receives besides `$id`, `$draftId` and `$type`:
 * `$language` and `$siteDocument`, when the plugin's options give them.
 */
export const QueryParamsContext = React.createContext<Record<string, string>>({})
/** The document's language and its field, for slugs unique per language; unset without one. */
export const SlugLanguageContext = React.createContext<{field: string; id: string} | undefined>(
  undefined,
)
export const SlugFallbackContext = React.createContext('')
export const HasHandleContext = React.createContext(true)
export const FallbacksContext = React.createContext<ResolvedFallbacks>({})
export const FieldOptionsContext = React.createContext<ResolvedFieldOptions>(
  resolveFieldOptions({}),
)

/** The site URL from the field's or the plugin's `siteUrl` option, normalized; `null` when unset. */
export const SiteUrlContext = React.createContext<string | null>(null)

/**
 * The prefix shown before a URL handle: the field's path prefix under the language's,
 * `/pages/` in English and `/fr/pages/` in French.
 */
export function useHandlePrefix(): string {
  const pathPrefix = React.useContext(PathPrefixContext)
  const languagePrefix = React.useContext(LanguagePrefixContext)
  if (!languagePrefix) return pathPrefix
  return `${languagePrefix}${pathPrefix.startsWith('/') ? pathPrefix : `/${pathPrefix}`}`
}

/**
 * The site URL the listing shows before its path: the `siteUrl` option (the field's, then the
 * plugin's), or the Studio's own origin when neither is set.
 */
export function useSiteUrl(): string {
  return React.useContext(SiteUrlContext) ?? getHost()
}

/** Provides the site name and site URL the listing preview shows. */
export function SiteProvider(props: {
  siteName: string | null
  siteUrl: string | null
  children: React.ReactNode
}) {
  return React.createElement(
    SiteNameContext.Provider,
    {value: props.siteName},
    React.createElement(SiteUrlContext.Provider, {value: props.siteUrl}, props.children),
  )
}
