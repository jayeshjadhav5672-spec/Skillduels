import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router'

/**
 * Root route wrapper. Moves focus to the active layout's <main id="main-content">
 * after client-side pathname transitions (including cross-layout navigation and
 * redirects), while leaving initial page load focus untouched.
 */
export function RootRoute() {
  const location = useLocation()
  const previousPathname = useRef(location.pathname)

  useEffect(() => {
    if (previousPathname.current === location.pathname) {
      return
    }
    previousPathname.current = location.pathname
    const main = document.getElementById('main-content')
    main?.focus()
  }, [location.pathname])

  return <Outlet />
}
