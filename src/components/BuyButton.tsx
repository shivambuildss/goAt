import { product } from '../config'

export function BuyButton({ size = 'lg' }: { size?: 'sm' | 'lg' }) {
  const sizing = size === 'lg' ? 'h-14 px-10 text-lg' : 'h-11 px-6 text-[15px]'
  return (
    <a
      href={product.buyUrl}
      aria-label={`${product.buyLabel} ${product.name}`}
      className={`inline-flex items-center justify-center rounded-full bg-accent font-medium text-white transition-[background-color,scale] duration-200 hover:bg-accent-hover active:scale-[0.97] ${sizing}`}
    >
      {product.buyLabel}
    </a>
  )
}
