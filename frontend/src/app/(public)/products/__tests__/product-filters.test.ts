import { describe, it, expect } from 'vitest'
import { FILTER_GROUPS } from '../ProductsClient'
import fs from 'node:fs'
import path from 'node:path'

describe('ProductsClient filter groups', () => {
  it('exposes exactly 4 pills (All + 3 cannabis category groups)', () => {
    expect(FILTER_GROUPS).toHaveLength(4)
    expect(FILTER_GROUPS[0].label).toBe('All')
    expect(FILTER_GROUPS.map(g => g.label)).toEqual(['All', 'Edibles', 'Beverages', 'Oils & Tinctures'])
  })

  it('covers all 3 category slugs exactly once across 3 groups', () => {
    const allSlugs = FILTER_GROUPS.filter(g => (g as any).slugs !== null).flatMap(g => (g as any).slugs as string[])
    expect(allSlugs).toHaveLength(3)
    expect(new Set(allSlugs).size).toBe(3)
    expect([...allSlugs].sort()).toEqual(['beverages', 'edibles', 'oils-tinctures'])
  })

  it('maps Edibles correctly', () => {
    expect(FILTER_GROUPS.find(g => g.label === 'Edibles')?.slugs).toEqual(['edibles'])
  })
  it('maps Beverages correctly', () => {
    expect(FILTER_GROUPS.find(g => g.label === 'Beverages')?.slugs).toEqual(['beverages'])
  })
  it('maps Oils & Tinctures correctly', () => {
    expect(FILTER_GROUPS.find(g => g.label === 'Oils & Tinctures')?.slugs).toEqual(['oils-tinctures'])
  })

  it('filter logic: All matches everything, groups match only their slugs', () => {
    const products = [
      { category: { slug: 'edibles' }, category_id: 1 },
      { category: { slug: 'beverages' }, category_id: 2 },
      { category: { slug: 'oils-tinctures' }, category_id: 3 },
    ]
    const filterByGroup = (groupLabel: string) => {
      const activeSlugs = (FILTER_GROUPS.find(g => g.label === groupLabel) as any)?.slugs
      return products.filter(p => (activeSlugs ? (activeSlugs as string[]).includes(p.category.slug) : true))
    }
    expect(filterByGroup('All')).toHaveLength(3)
    expect(filterByGroup('Edibles')).toEqual([{ category: { slug: 'edibles' }, category_id: 1 }])
    expect(filterByGroup('Beverages')).toEqual([{ category: { slug: 'beverages' }, category_id: 2 }])
    expect(filterByGroup('Oils & Tinctures')).toEqual([{ category: { slug: 'oils-tinctures' }, category_id: 3 }])
  })

  it('ProductsClient has only one set of category buttons and is single-line horizontally scrollable', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'ProductsClient.tsx'), 'utf8')
    // No CategoryGrid on products page
    expect(src).not.toMatch(/CategoryGrid/)
    expect(src).not.toMatch(/flex flex-wrap/)
    // Must have horizontal scroll single-line constraints
    expect(src).toMatch(/overflow-x-auto/)
    expect(src).toMatch(/flex-nowrap/)
    expect(src).toMatch(/whitespace-nowrap/)
    expect(src).toMatch(/shrink-0/)
    expect(src).toMatch(/scrollbar-none/)
    expect(src).toMatch(/w-full/)
    expect(src).toMatch(/max-w-full/)
    // Must respect page padding — no bleed outside container
    expect(src).not.toMatch(/-mx-4/)
    expect(src).toMatch(/overflow-hidden/)
    // Exactly one tablist
    const tablists = (src.match(/role="tablist"/g) ?? []).length
    expect(tablists).toBe(1)
    // Exactly one pills map over FILTER_GROUPS
    expect(src).toMatch(/FILTER_GROUPS\.map/)
    // Bilateral fade affordance — subtle, not heavy overlay
    expect(src).toMatch(/bg-gradient-to-l/)
    expect(src).toMatch(/bg-gradient-to-r/)
    expect(src).toMatch(/w-6/)
    expect(src).not.toMatch(/w-8 bg-gradient/)
  })

  it('filter scroll fade responds dynamically to scroll position (left/right)', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'ProductsClient.tsx'), 'utf8')
    expect(src).toMatch(/canScrollLeft/)
    expect(src).toMatch(/canScrollRight/)
    expect(src).toMatch(/scrollLeft/)
    expect(src).toMatch(/scrollWidth/)
    expect(src).toMatch(/clientWidth/)
    expect(src).toMatch(/ResizeObserver/)
    expect(src).toMatch(/transition-opacity/)
    // Left fade only when scrolled, right fade only when not at end
    expect(src).toMatch(/opacity-100.*opacity-0|opacity-0.*opacity-100/)
  })

  it('ProductsClient respects mobile spacing (reduced top gap)', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'ProductsClient.tsx'), 'utf8')
    // Main should have responsive padding, not uniform py-8 which creates large gap on mobile
    expect(src).toMatch(/pt-4/)
    expect(src).toMatch(/sm:pt-6/)
    expect(src).not.toMatch(/className="max-w-7xl mx-auto px-4 py-8"/)
    // Heading and subtext tighter on mobile
    expect(src).toMatch(/text-\[1\.75rem\]/)
    expect(src).toMatch(/mb-1\.5/)
  })
})
