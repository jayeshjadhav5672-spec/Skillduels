import { useEffect } from 'react'
import { useMatches } from 'react-router'

export interface RouteHandle {
  title?: string
}

export const DEFAULT_DOCUMENT_TITLE = 'SkillDuels — Competitive learning arena'

export function formatDocumentTitle(title: string): string {
  return title === 'Overview' ? DEFAULT_DOCUMENT_TITLE : `${title} · SkillDuels`
}

export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = formatDocumentTitle(title)
  }, [title])
}

/**
 * Derives the page title from the deepest route handle with a `title` and
 * applies the SkillDuels document title convention. Layouts call this once so
 * titles update even when navigating between pages inside the same layout.
 */
export function useRouteTitle(fallback = 'Overview'): string {
  const matches = useMatches()
  let routeTitle = fallback
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const match = matches[index]
    const handle = match?.handle as RouteHandle | undefined
    if (handle?.title) {
      routeTitle = handle.title
      break
    }
  }
  useDocumentTitle(routeTitle)
  return routeTitle
}
