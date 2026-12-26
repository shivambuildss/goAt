import { useLayoutEffect } from 'react'

const key = () => `scroll:${location.pathname}`

/**
 * Restores the scroll position after a refresh or when coming back to the page.
 * The browser's own version races with React building the page and sometimes
 * lands at the top. Call this before smooth scrolling starts.
 */
export function useScrollMemory() {
  useLayoutEffect(() => {
    history.scrollRestoration = 'manual'
    const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
    const saved = Number(sessionStorage.getItem(key()))
    if (saved > 0 && entry && entry.type !== 'navigate') window.scrollTo(0, saved)

    const save = () => sessionStorage.setItem(key(), String(Math.round(window.scrollY)))
    window.addEventListener('pagehide', save)
    return () => window.removeEventListener('pagehide', save)
  }, [])
}
