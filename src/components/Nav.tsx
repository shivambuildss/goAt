import { brand, nav } from '../config'
import { BrandIcon } from './BrandIcon'
import { BuyButton } from './BuyButton'

export function Nav({ showBuy }: { showBuy: boolean }) {
  return (
    <header className="fixed inset-x-0 top-0 z-40">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-4 focus:z-10 focus:rounded-full focus:bg-fg focus:px-5 focus:py-3 focus:text-bg"
      >
        {nav.skipLabel}
      </a>
      {/* Keeps the nav readable while the page passes under it */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-b from-bg/90 to-transparent transition-opacity duration-300 ${showBuy ? 'opacity-100' : 'opacity-0'}`}
      />
      <nav aria-label="Main" className="relative mx-auto flex h-15 max-w-[1400px] items-center justify-between px-5 md:px-10">
        <a href="#top" className="flex h-11 items-center gap-2 text-xl font-semibold tracking-[-0.04em]">
          <BrandIcon className="size-7" />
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
