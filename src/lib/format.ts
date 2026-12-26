import { product } from '../config'

export const formattedPrice = new Intl.NumberFormat(product.locale, {
  style: 'currency',
  currency: product.currency,
  maximumFractionDigits: 0,
}).format(product.price)
