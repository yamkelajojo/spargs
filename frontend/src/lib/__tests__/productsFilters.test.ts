import { describe, it, expect } from 'vitest'
import {
  PRODUCTS_PATH,
  PRODUCTS_RETURN_STORAGE_KEY,
  PRODUCTS_SCROLL_RESTORE_KEY,
  parseProductsParams,
  buildProductsQuery,
  buildProductsHref,
  isProductsHref,
  readProductsReturn,
  writeProductsReturn,
  markScrollRestore,
  consumeScrollRestore,
  getSessionStorage,
  type KvStorage,
} from '../productsFilters'

function memoryStorage(): KvStorage {
  const map = new Map<string, string>()
  return {
    getItem: (key) => (map.has(key) ? (map.get(key) as string) : null),
    setItem: (key, value) => void map.set(key, String(value)),
    removeItem: (key) => void map.delete(key),
  }
}

describe('products URL filter helpers', () => {
  it('parses missing params as an empty search and no category', () => {
    expect(parseProductsParams(null)).toEqual({ search: '', category: null })
    expect(parseProductsParams(undefined)).toEqual({ search: '', category: null })
  })

  it('reads and trims search and category', () => {
    const params = new URLSearchParams('search=%20milk%20&category=%20dairy-eggs%20')
    expect(parseProductsParams(params)).toEqual({ search: 'milk', category: 'dairy-eggs' })
  })

  it('treats a whitespace-only category as absent', () => {
    const params = new URLSearchParams('search=milk&category=%20%20')
    expect(parseProductsParams(params)).toEqual({ search: 'milk', category: null })
  })

  it('builds an empty query and bare products href for no filters', () => {
    expect(buildProductsQuery({ search: '   ', category: null })).toBe('')
    expect(buildProductsHref({ search: '', category: null })).toBe(PRODUCTS_PATH)
  })

  it('builds search-only and combined hrefs in a stable order', () => {
    expect(buildProductsQuery({ search: 'milk', category: null })).toBe('search=milk')
    expect(buildProductsHref({ search: 'milk', category: null })).toBe('/products?search=milk')
    expect(buildProductsHref({ search: 'milk', category: 'dairy-eggs' })).toBe(
      '/products?search=milk&category=dairy-eggs',
    )
  })

  it('round-trips spaces and special characters through URLSearchParams', () => {
    const qs = buildProductsQuery({ search: 'fresh milk & eggs', category: 'dairy-eggs' })
    const parsed = new URLSearchParams(qs)
    expect(parsed.get('search')).toBe('fresh milk & eggs')
    expect(parsed.get('category')).toBe('dairy-eggs')
  })
})

describe('isProductsHref', () => {
  it('accepts the products route with no, query, or hash suffix', () => {
    expect(isProductsHref('/products')).toBe(true)
    expect(isProductsHref('/products?search=milk')).toBe(true)
    expect(isProductsHref('/products?search=milk&category=x')).toBe(true)
    expect(isProductsHref('/products#grid')).toBe(true)
  })

  it('rejects look-alikes, absolute URLs, protocol-relative URLs and other routes', () => {
    expect(isProductsHref('/products-evil')).toBe(false)
    expect(isProductsHref('/products/../admin')).toBe(false)
    expect(isProductsHref('//evil.example/products')).toBe(false)
    expect(isProductsHref('https://evil.example/products')).toBe(false)
    expect(isProductsHref('/specials?search=milk')).toBe(false)
    expect(isProductsHref('')).toBe(false)
    expect(isProductsHref(null)).toBe(false)
    expect(isProductsHref(undefined)).toBe(false)
  })
})

describe('products return-memory storage', () => {
  it('round-trips a valid return record', () => {
    const storage = memoryStorage()
    writeProductsReturn(storage, { href: '/products?search=milk', scrollY: 480 })
    const record = readProductsReturn(storage)
    expect(record).not.toBeNull()
    expect(record?.href).toBe('/products?search=milk')
    expect(record?.scrollY).toBe(480)
    expect(typeof record?.savedAt).toBe('number')
  })

  it('returns null when nothing is stored', () => {
    expect(readProductsReturn(memoryStorage())).toBeNull()
  })

  it('returns null for malformed JSON without throwing', () => {
    const storage = memoryStorage()
    storage.setItem(PRODUCTS_RETURN_STORAGE_KEY, '{not json')
    expect(readProductsReturn(storage)).toBeNull()
  })

  it('rejects a record whose href is not an internal products path', () => {
    const storage = memoryStorage()
    storage.setItem(
      PRODUCTS_RETURN_STORAGE_KEY,
      JSON.stringify({ href: 'https://evil.example', scrollY: 10, savedAt: 1 }),
    )
    expect(readProductsReturn(storage)).toBeNull()
  })

  it('rejects a record with an invalid scroll position', () => {
    const storage = memoryStorage()
    storage.setItem(
      PRODUCTS_RETURN_STORAGE_KEY,
      JSON.stringify({ href: '/products?search=milk', scrollY: -5, savedAt: 1 }),
    )
    expect(readProductsReturn(storage)).toBeNull()
  })

  it('does not persist an invalid href', () => {
    const storage = memoryStorage()
    writeProductsReturn(storage, { href: 'https://evil.example', scrollY: 10 })
    expect(storage.getItem(PRODUCTS_RETURN_STORAGE_KEY)).toBeNull()
  })

  it('is safe when storage is unavailable (SSR)', () => {
    expect(() => readProductsReturn(undefined)).not.toThrow()
    expect(() => writeProductsReturn(null, { href: '/products', scrollY: 0 })).not.toThrow()
    expect(readProductsReturn(undefined)).toBeNull()
  })
})

describe('one-shot scroll restore flag', () => {
  it('returns null when no flag is set', () => {
    const storage = memoryStorage()
    expect(consumeScrollRestore(storage)).toBeNull()
  })

  it('returns the saved scroll position once, then clears the flag', () => {
    const storage = memoryStorage()
    writeProductsReturn(storage, { href: '/products?search=milk', scrollY: 642 })
    markScrollRestore(storage)
    expect(storage.getItem(PRODUCTS_SCROLL_RESTORE_KEY)).toBe('1')
    expect(consumeScrollRestore(storage)).toBe(642)
    expect(storage.getItem(PRODUCTS_SCROLL_RESTORE_KEY)).toBeNull()
    // The flag is one-shot: a second consume does not restore again.
    expect(consumeScrollRestore(storage)).toBeNull()
  })

  it('clears the flag and returns 0 when the record is missing', () => {
    const storage = memoryStorage()
    markScrollRestore(storage)
    expect(consumeScrollRestore(storage)).toBe(0)
    expect(storage.getItem(PRODUCTS_SCROLL_RESTORE_KEY)).toBeNull()
  })
})

describe('getSessionStorage', () => {
  it('returns the live sessionStorage in a normal browser/jsdom', () => {
    expect(getSessionStorage()).toBe(window.sessionStorage)
  })

  it('returns null instead of throwing when the property access is blocked', () => {
    // Shadow the prototype getter with an own throwing property, then remove
    // it so the real jsdom storage is restored afterwards.
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      get() {
        throw new Error('blocked storage')
      },
    })
    try {
      expect(getSessionStorage()).toBeNull()
    } finally {
      Reflect.deleteProperty(window, 'sessionStorage')
    }
    expect(getSessionStorage()).toBe(window.sessionStorage)
  })
})
