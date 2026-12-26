import { useEffect, useState } from 'react'
import { brand, nav } from '../config'
import { BuyButton } from './BuyButton'

/** True once the hero's own Buy button has scrolled out of view. */
function useHeroBuyGone() {
  const [gone, setGone] = useState(false)
  useEffect(() => {
    const target = document.getElementById('buy')
    if (!target) return
    const observer = new IntersectionObserver(([entry]) => setGone(!entry.isIntersecting))
    observer.observe(target)
    return () => observer.disconnect()
  }, [])
  return gone
}

export function Nav() {
  const showBuy = useHeroBuyGone()
  return (
    <header className="fixed inset-x-0 top-0 z-40">
      {/* Keeps the nav readable over content, but never dims the hero */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 -z-10 bg-linear-to-b from-bg to-transparent transition-opacity duration-300 ${showBuy ? 'opacity-100' : 'opacity-0'}`}
      />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-4 focus:z-10 focus:rounded-full focus:bg-fg focus:px-5 focus:py-3 focus:text-bg"
      >
        {nav.skipLabel}
      </a>
      <nav aria-label="Main" className="mx-auto flex h-15 max-w-[1400px] items-center justify-between px-5 md:px-10">
        <a href="#top" className="flex h-11 items-center text-xl font-semibold tracking-[-0.04em]">
          {brand.name}
        </a>
        <div className="flex items-center gap-8">
          {nav.links.length > 0 && (
            <ul className="hidden gap-8 md:flex">
              {nav.links.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="flex h-11 items-center text-sm text-muted transition-colors duration-200 hover:text-fg"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
          {/* invisible also takes it out of the tab order */}
          <div
            className={`transition-[opacity,visibility] duration-300 ${showBuy ? 'visible opacity-100' : 'invisible opacity-0'}`}
          >
            <BuyButton size="sm" />
          </div>
        </div>
      </nav>
    </header>
  )
}
