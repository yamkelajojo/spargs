import { describe, it, expect } from 'vitest'
import { FILTER_GROUPS } from '../ProductsClient'

describe('ProductsClient filter groups', () => {
  it('exposes the 14 Spargs aisles plus All', () => {
    expect(FILTER_GROUPS).toHaveLength(15)
    expect(FILTER_GROUPS[0].label).toBe('All')
    expect(FILTER_GROUPS.map(group => group.label)).toEqual([
      'All', 'Fruits & Vegetables', 'Meat & Poultry', 'Bakery', 'Dairy & Eggs', 'Beverages',
      'Snacks & Treats', 'Pantry Staples', 'Frozen Foods', 'Household', 'Baby & Toddler',
      'Health & Beauty', 'Pet Supplies', 'Ready Meals & Deli', 'Stationery & School',
    ])
  })

  it('maps each aisle to one unique category slug', () => {
    const slugs = FILTER_GROUPS.flatMap(group => group.slugs ?? [])
    expect(slugs).toHaveLength(14)
    expect(new Set(slugs).size).toBe(14)
    expect([...slugs].sort()).toEqual([
      'baby-toddler', 'bakery', 'beverages', 'dairy-eggs', 'frozen-foods', 'fruits-vegetables',
      'health-beauty', 'household', 'meat-poultry', 'pantry-staples', 'pet-supplies',
      'ready-meals-deli', 'snacks-treats', 'stationery-school',
    ])
  })

  it('maps produce and beverages correctly', () => {
    expect(FILTER_GROUPS.find(group => group.label === 'Fruits & Vegetables')?.slugs).toEqual(['fruits-vegetables'])
    expect(FILTER_GROUPS.find(group => group.label === 'Beverages')?.slugs).toEqual(['beverages'])
  })
})
