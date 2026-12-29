import { describe, expect, it } from 'vitest'
import { discountPercent, finalPrice, minimumPrice, withinCap, discountReason } from '../discount'
import type { Product } from '@/types'

const product = (fields: Partial<Product>): Product => ({
  id: 1, category_id: 1, name: 'Test', slug: 'test', description: null,
  image: null, images: null, unit: 'each', price: 100, sale_price: null,
  tags: null, is_featured: false, ...fields,
})

describe('discount display', () => {
  it('uses the resolved price even when a product sale is more expensive', () => {
    const p = product({ sale_price: 90, final_price: 75, winning_source: 'special', sale_name: 'Weekend' })
    expect(finalPrice(p)).toBe(75)
    expect(discountReason(p)).toBe('Weekend — 25% off')
  })
  it('handles zero and regular prices', () => {
    expect(finalPrice(product({ final_price: 0 }))).toBe(0)
    expect(discountReason(product({}))).toBeNull()
    expect(discountPercent(0, 0)).toBe(0)
  })
  it('checks the rounded cap floor', () => {
    expect(minimumPrice(100, 70)).toBe(30)
    expect(withinCap(100, 29.99, 70)).toBe(false)
    expect(withinCap(100, 30, 70)).toBe(true)
  })
})
