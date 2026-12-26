import { brand } from '../config'
import { BrandIcon } from './BrandIcon'

/** Small sign-off. Phase 4 adds the giant gradient brand name here. */
export function Footer() {
  return (
    <footer className="relative bg-bg px-5 py-14 md:px-10">
      <a
        href="#top"
        className="mx-auto flex min-h-11 w-fit items-center gap-3 text-2xl font-semibold tracking-[-0.04em]"
      >
        <BrandIcon className="size-10" />
        {brand.name}
      </a>
    </footer>
  )
}
