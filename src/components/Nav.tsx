import { brand, nav } from '../config'
import { BuyButton } from './BuyButton'

export function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-linear-to-b from-bg to-transparent">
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
          <BuyButton size="sm" />
        </div>
      </nav>
    </header>
  )
}
