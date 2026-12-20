import React from 'react'
import {useDocumentStore} from 'sanity'

import {API_VERSION} from './constants'
import {getSiteRoutesQuery, type NormalizedSite, resolveSiteRole, type SiteRole} from './site'

/**
 * The listing's role given the site document (see `resolveSiteRole`), kept live: changing the
 * homepage on the site document relabels both pages at once. `undefined` without a `site`
 * option, for any other listing, and while the routes load.
 */
export function useSiteRole(
  site: NormalizedSite | undefined,
  documentId: unknown,
  fieldName: unknown,
  /** The document's language: its own site document's routes are read. */
  language?: string,
): SiteRole | undefined {
  const documentStore = useDocumentStore()
  const routesQuery = React.useMemo(
    () => (site?.routes.length ? getSiteRoutesQuery(site, site.documentFor(language)) : undefined),
    [site, language],
  )
  const [routeIds, setRouteIds] = React.useState<Record<string, unknown> | null>(null)

  React.useEffect(() => {
    if (!routesQuery) return undefined
    const subscription = documentStore
      .listenQuery(routesQuery.query, routesQuery.params, {
        apiVersion: API_VERSION,
        perspective: 'drafts',
        tag: 'search-listing.site-routes',
      })
      .subscribe({
        next: (result: unknown) =>
          setRouteIds(
            result && typeof result === 'object' ? (result as Record<string, unknown>) : null,
          ),
        error: () => setRouteIds(null),
      })
    return () => subscription.unsubscribe()
  }, [documentStore, routesQuery])

  return React.useMemo(
    () => resolveSiteRole(site, routeIds, documentId, fieldName, language),
    [site, routeIds, documentId, fieldName, language],
  )
}
