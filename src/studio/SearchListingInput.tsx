import {EditIcon} from '@sanity/icons/Edit'
import {Box, Button, Stack, Text} from '@sanity/ui'
import {Tooltip} from '@sanity/ui/tooltip'
import React from 'react'
import {
  type ObjectFieldProps,
  type ObjectInputProps,
  type ObjectMember,
  useClient,
  useFormValue,
  useSchema,
} from 'sanity'
import {useTranslation} from 'sanity/i18n'

import {getImageUrl} from '../fallbacks'
import {searchListingLocaleNamespace} from '../i18n'
import {getDocumentLanguage, getLanguagePrefix, type NormalizedLocalization} from '../localization'
import type {SearchListingFallbacks} from '../types'
import {API_VERSION} from './constants'
import {
  FallbacksContext,
  FieldOptionsContext,
  HasHandleContext,
  LanguagePrefixContext,
  PathPrefixContext,
  QueryParamsContext,
  SiteProvider,
  SlugFallbackContext,
  SlugLanguageContext,
} from './contexts'
import {
  getHiddenProblems,
  getHighestLevel,
  getLevelTone,
  type HiddenProblem,
  type HiddenProblemLevel,
  isFocusOnHiddenMember,
} from './editMode'
import {FallbackImage, FallbackSource} from './FallbackSource'
import {useFallbacks, useResolvedSlugFallback} from './hooks'
import {getFieldOptions, getPathPrefixFromOptions, resolveFieldOptions} from './options'
import {FallbackImageContext} from './SearchListingImage'
import {SearchListingPreview} from './SearchListingPreview'
import {isRootRoute, type NormalizedSite} from './site'
import type {StudioFormDocument} from './types'
import {useSiteRole} from './useSiteRole'
import {getFallbackImageValue, getImageOnlyValue, hasImage, resolveSiteUrlOption} from './utils'

export type SearchListingInputProps = ObjectInputProps & {
  siteName?: string
  /** The plugin's `siteUrl`, normalized. */
  siteUrl?: string
  /** The plugin's `site` option, normalized. */
  site?: NormalizedSite
  /** The plugin's `localization` option, normalized. */
  localization?: NormalizedLocalization
  pluginFallbacks?: SearchListingFallbacks
}

/** Anchors the Edit toggle, so the listing itself starts flush under the field title. */
const LISTING_STYLE: React.CSSProperties = {position: 'relative'}

/**
 * The toggle sits in the field's header row: raised above the listing and centred on the title.
 * The field renders without its own actions (see `SearchListingField`), so the row is free.
 */
const TOGGLE_STYLE: React.CSSProperties = {position: 'absolute', right: 0, top: -33, zIndex: 1}

export function SearchListingField(props: ObjectFieldProps) {
  const pathPrefix = getPathPrefixFromOptions(props.schemaType.options) || '/'

  return (
    <PathPrefixContext.Provider value={pathPrefix}>
      {props.renderDefault({
        ...props,
        // No field actions or comment button: the header row holds the Edit toggle instead.
        actions: [],
        // eslint-disable-next-line camelcase -- Sanity's prop name for the field's comment button
        __internal_comments: undefined,
      })}
    </PathPrefixContext.Provider>
  )
}

export function SearchListingInput(props: SearchListingInputProps) {
  const document = useFormValue([]) as StudioFormDocument
  const schema = useSchema()
  const fieldPathPrefix = React.useContext(PathPrefixContext)
  const fieldOptions = getFieldOptions(props, schema, document?._type)
  const pathPrefix = getPathPrefixFromOptions(fieldOptions) || fieldPathPrefix || '/'
  const siteUrl = resolveSiteUrlOption(fieldOptions.siteUrl, 'field') ?? props.siteUrl ?? null
  // The document's language (`localization` option): its prefix, its own site document, and
  // the documents its URL handle has to be unique among.
  const {localization, site} = props
  const language = getDocumentLanguage(document, localization)
  const languagePrefix = getLanguagePrefix(language, localization)
  const slugLanguage = React.useMemo(
    () => (localization && language ? {field: localization.field, id: language} : undefined),
    [localization, language],
  )
  const queryParams = React.useMemo(() => {
    const params: Record<string, string> = {}
    if (localization) params.language = language ?? localization.defaultLanguage
    if (site) params.siteDocument = site.documentFor(language)
    return params
  }, [localization, site, language])
  // The site document's own listing, a page at a fixed route, or neither (`site` option).
  const siteRole = useSiteRole(site, document?._id, props.path[0], language)
  const resolvedOptions = React.useMemo(
    () => resolveFieldOptions(fieldOptions, siteRole),
    [fieldOptions, siteRole],
  )
  // `home`, a route and `handle: false` mark a document that lives at a fixed URL.
  const hasHandle = resolvedOptions.hasHandle
  const slugFallback = useResolvedSlugFallback(document, {
    disabled: !hasHandle,
    slug: resolvedOptions.slug,
    language: slugLanguage,
  })
  const fallbacks = useFallbacks(
    document,
    fieldOptions.fallbacks as SearchListingFallbacks | undefined,
    props.pluginFallbacks,
    // The site's own listing and the homepage skip their document's own title and description.
    resolvedOptions.home || isRootRoute(resolvedOptions.route),
    queryParams,
  )
  const metadataMembers = React.useMemo(
    () =>
      props.members.filter(
        (member) => !isImageMember(member) && (hasHandle || !isUrlMember(member)),
      ),
    [props.members, hasHandle],
  )
  // Title, description and URL handle only render in edit mode, so their validation is
  // surfaced on the toggle while it's closed.
  const {t} = useTranslation(searchListingLocaleNamespace)
  const hiddenProblems = React.useMemo(
    () => getHiddenProblems(metadataMembers, (name) => getMemberTitle(t, name)),
    [metadataMembers, t],
  )
  const hasHiddenError = getHighestLevel(hiddenProblems) === 'error'

  const hiddenOnFocus = isFocusOnHiddenMember(props.focusPath)
  const [isEditing, setIsEditing] = useEditMode({hiddenOnFocus, hasHiddenError})

  const client = useClient({apiVersion: API_VERSION})
  const {projectId, dataset} = client.config()
  // While previewing (not in edit mode), a listing with no image of its own shows its fallback.
  // A Sanity image fallback is shown in the image field itself: its input (see
  // `SearchListingImageInput`) is handed a stand-in value pointing at the fallback's asset, so it
  // renders filled while the document stays empty. Only Upload or Select write, a real image. Any other fallback (a URL) is shown
  // as a plain image in place of the field. Edit mode always shows the document's own field.
  const showFallback = !isEditing && !hasImage(props.value) && Boolean(fallbacks.image)
  const fallbackImage = showFallback ? getFallbackImageValue(fallbacks.image?.value) : undefined
  const fallbackImageUrl =
    showFallback && !fallbackImage
      ? getImageUrl(fallbacks.image?.value, {projectId, dataset}) || undefined
      : undefined
  const {onPathFocus} = props
  const handleEditToggle = React.useCallback(() => {
    setIsEditing((value) => !value)
    // Closing hides the focused field: move focus to the listing itself, so a later
    // validation click on the same field opens edit mode again.
    if (isEditing && hiddenOnFocus) onPathFocus([])
  }, [isEditing, hiddenOnFocus, onPathFocus, setIsEditing])
  const imageMembers = React.useMemo(() => props.members.filter(isImageMember), [props.members])

  let imageField: React.ReactNode
  if (fallbackImageUrl) {
    imageField = (
      <FallbackSource source={fallbacks.image!.source} renderPreview={props.renderPreview}>
        <FallbackImage url={fallbackImageUrl} />
      </FallbackSource>
    )
  } else {
    // The image input reads the stand-in from `FallbackImageContext` and guards its writes.
    const imageInput = (
      <FallbackImageContext.Provider value={fallbackImage}>
        {props.renderDefault({
          ...props,
          members: imageMembers,
          value: getImageOnlyValue(props.value),
        })}
      </FallbackImageContext.Provider>
    )
    imageField = fallbackImage ? (
      <FallbackSource source={fallbacks.image!.source} renderPreview={props.renderPreview}>
        {imageInput}
      </FallbackSource>
    ) : (
      imageInput
    )
  }

  return (
    <SiteProvider siteName={props.siteName ?? null} siteUrl={siteUrl}>
      <LanguagePrefixContext.Provider value={languagePrefix}>
        <SlugLanguageContext.Provider value={slugLanguage}>
          <QueryParamsContext.Provider value={queryParams}>
            <PathPrefixContext.Provider value={pathPrefix}>
              <SlugFallbackContext.Provider value={slugFallback}>
                <HasHandleContext.Provider value={hasHandle}>
                  <FallbacksContext.Provider value={fallbacks}>
                    <FieldOptionsContext.Provider value={resolvedOptions}>
                      <Box style={LISTING_STYLE}>
                        {/* Raised into the field's header row, beside its title. */}
                        <Box style={TOGGLE_STYLE}>
                          <EditToggle
                            isEditing={isEditing}
                            problems={hiddenProblems}
                            onToggle={handleEditToggle}
                          />
                        </Box>
                        <Stack gap={5}>
                          {imageField}
                          <SearchListingPreview />
                          {isEditing &&
                            props.renderDefault({
                              ...props,
                              members: metadataMembers,
                            })}
                        </Stack>
                      </Box>
                    </FieldOptionsContext.Provider>
                  </FallbacksContext.Provider>
                </HasHandleContext.Provider>
              </SlugFallbackContext.Provider>
            </PathPrefixContext.Provider>
          </QueryParamsContext.Provider>
        </SlugLanguageContext.Provider>
      </LanguagePrefixContext.Provider>
    </SiteProvider>
  )
}

/**
 * Whether edit mode is open, and its setter. It opens when focus moves into a hidden member
 * (a validation panel click, a link, presence), so the field it points to is rendered, and
 * when a hidden member gets an error. Each opens it once, when it starts: the editor can still
 * close it. Warnings never open it; they only tint the toggle.
 */
function useEditMode({
  hiddenOnFocus,
  hasHiddenError,
}: {
  hiddenOnFocus: boolean
  hasHiddenError: boolean
}) {
  const [isEditing, setIsEditing] = React.useState(hiddenOnFocus || hasHiddenError)
  const [previous, setPrevious] = React.useState({hiddenOnFocus, hasHiddenError})

  // Adjusted while rendering, not in an effect: the field it opens renders in the same pass.
  if (previous.hiddenOnFocus !== hiddenOnFocus || previous.hasHiddenError !== hasHiddenError) {
    setPrevious({hiddenOnFocus, hasHiddenError})
    if (
      (hiddenOnFocus && !previous.hiddenOnFocus) ||
      (hasHiddenError && !previous.hasHiddenError)
    ) {
      setIsEditing(true)
    }
  }

  return [isEditing, setIsEditing] as const
}

/**
 * Opens and closes edit mode. While closed, it takes the tone of the most severe problem on
 * the hidden fields and lists them in its tooltip.
 */
export function EditToggle({
  isEditing,
  problems,
  onToggle,
}: {
  isEditing: boolean
  problems: readonly HiddenProblem[]
  onToggle: () => void
}) {
  const {t} = useTranslation(searchListingLocaleNamespace)
  const shownProblems = isEditing ? [] : problems
  const level = getHighestLevel(shownProblems)
  const label = isEditing ? t('edit-toggle.done.label') : t('edit-toggle.edit.label')

  return (
    <Tooltip
      animate
      delay={5}
      placement="top"
      portal
      content={
        <Stack gap={3} padding={1} style={{maxWidth: 320}}>
          <Text size={1} weight="medium">
            {label}
          </Text>
          {level && (
            <Text size={1} muted>
              {getLevelHeading(t, level)}
            </Text>
          )}
          {shownProblems.map((problem) => (
            <Text key={`${problem.title}\n${problem.message}`} size={1}>
              {t('edit-toggle.problem', {title: problem.title, message: problem.message})}
            </Text>
          ))}
        </Stack>
      }
    >
      <Button
        mode={level ? 'ghost' : 'bleed'}
        tone={getLevelTone(level)}
        icon={EditIcon}
        text={isEditing ? t('edit-toggle.done') : t('edit-toggle.edit')}
        fontSize={1}
        padding={2}
        onClick={onToggle}
        selected={isEditing}
        aria-label={label}
        aria-pressed={isEditing}
      />
    </Tooltip>
  )
}

type TFunction = ReturnType<typeof useTranslation>['t']

/** The Edit toggle tooltip's heading above problems of the given (highest) level. */
function getLevelHeading(t: TFunction, level: NonNullable<HiddenProblemLevel>): string {
  if (level === 'error') return t('edit-toggle.level.error')
  if (level === 'warning') return t('edit-toggle.level.warning')
  return t('edit-toggle.level.info')
}

/** A listing member's title as its field shows it, or `undefined` for the schema's own. */
function getMemberTitle(t: TFunction, name: string): string | undefined {
  if (name === 'title') return t('field.title.title')
  if (name === 'description') return t('field.description.title')
  if (name === 'url') return t('field.url.title')
  return undefined
}

export function isImageMember(member: ObjectMember) {
  return member.kind === 'field' && member.name === 'image'
}

export function isUrlMember(member: ObjectMember) {
  return member.kind === 'field' && member.name === 'url'
}
