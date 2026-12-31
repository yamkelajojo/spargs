/**
 * Products browse filter URL + return-memory helpers.
 *
 * The browse page treats the URL (`?search=&category=`) as the canonical
 * filter state so browser Back/Forward, refresh and shared links restore the
 * exact list. A small per-tab session record additionally lets the product
 * page's "Back to Products" control return to that list (and its scroll
 * position) after variant/related-product navigation.
 *
 * Everything here is pure and storage-injected so it can be unit-tested
 * without a browser.
 */

export const PRODUCTS_PATH = '/products'

export const PRODUCTS_RETURN_STORAGE_KEY = 'spargs:products-return'

/** One-shot flag: the next ProductsClient mount should restore saved scroll. */
export const PRODUCTS_SCROLL_RESTORE_KEY = 'spargs:products-restore-scroll'

export interface ProductsFilterState {
  search: string
  category: string | null
}

export interface ProductsReturnRecord {
  /** Canonical `/products?…` path+query the back control should open. */
  href: string
  /** Grid scroll offset to restore after the filtered results render. */
  scrollY: number
  savedAt: number
}

/** Minimal Storage surface (window.sessionStorage satisfies it). */
export interface KvStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/**
 * Resolve sessionStorage without letting the property access itself throw.
 * Some sandboxed iframes / locked-down webviews throw merely on reading
 * `window.sessionStorage`; the helpers' internal try/catch cannot cover that
 * because the argument is evaluated before the call.
 */
export function getSessionStorage(): KvStorage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export function normalizeSearch(value: string | null | undefined): string {
  return (value ?? '').trim()
}

function normalizeCategory(value: string | null | undefined): string | null {
  const trimmed = (value ?? '').trim()
  return trimmed.length > 0 ? trimmed : null
}

/** Read the filter state from any URLSearchParams-like object. */
export function parseProductsParams(
  params: { get(name: string): string | null } | null | undefined,
): ProductsFilterState {
  if (!params) return { search: '', category: null }
  return {
    search: normalizeSearch(params.get('search')),
    category: normalizeCategory(params.get('category')),
  }
}

/** Serialize the filter state to a query string (no leading `?`). */
export function buildProductsQuery(state: ProductsFilterState): string {
  const params = new URLSearchParams()
  const search = normalizeSearch(state.search)
  const category = normalizeCategory(state.category)
  if (search) params.set('search', search)
  if (category) params.set('category', category)
  return params.toString()
}

/** Canonical `/products` href (with query when filters are active). */
export function buildProductsHref(state: ProductsFilterState): string {
  const query = buildProductsQuery(state)
  return query ? `${PRODUCTS_PATH}?${query}` : PRODUCTS_PATH
}

/**
 * True only for the products route itself — rejects look-alikes
 * (`/products-evil`), absolute URLs and protocol-relative URLs so a stored
 * return href can never become an open redirect.
 */
export function isProductsHref(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0) return false
  if (!value.startsWith(PRODUCTS_PATH)) return false
  const rest = value.slice(PRODUCTS_PATH.length)
  return rest === '' || rest.startsWith('?') || rest.startsWith('#')
}

function isReturnRecord(value: unknown): value is ProductsReturnRecord {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    isProductsHref(record.href) &&
    typeof record.scrollY === 'number' &&
    Number.isFinite(record.scrollY) &&
    record.scrollY >= 0 &&
    typeof record.savedAt === 'number' &&
    Number.isFinite(record.savedAt)
  )
}

/** Load and validate the remembered browse view. Null when absent/corrupt. */
export function readProductsReturn(
  storage: KvStorage | null | undefined,
): ProductsReturnRecord | null {
  if (!storage) return null
  let raw: string | null
  try {
    raw = storage.getItem(PRODUCTS_RETURN_STORAGE_KEY)
  } catch {
    return null
  }
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    return isReturnRecord(parsed) ? parsed : null
  } catch {
    return null
  }
}

/** Persist the current browse view. Invalid hrefs are never written. */
export function writeProductsReturn(
  storage: KvStorage | null | undefined,
  record: { href: string; scrollY: number },
): void {
  if (!storage || !isProductsHref(record.href)) return
  const full: ProductsReturnRecord = {
    href: record.href,
    scrollY: Number.isFinite(record.scrollY) && record.scrollY > 0 ? Math.round(record.scrollY) : 0,
    savedAt: Date.now(),
  }
  try {
    storage.setItem(PRODUCTS_RETURN_STORAGE_KEY, JSON.stringify(full))
  } catch {
    /* storage full / unavailable — persistence is best-effort */
  }
}

/** Arm the one-shot scroll restore (called by the PDP back control). */
export function markScrollRestore(storage: KvStorage | null | undefined): void {
  if (!storage) return
  try {
    storage.setItem(PRODUCTS_SCROLL_RESTORE_KEY, '1')
  } catch {
    /* best-effort */
  }
}

/**
 * Consume the one-shot restore flag. Returns the saved scroll offset when a
 * restore was armed, `0` when armed without a record, or `null` when no
 * restore is pending. The flag is removed so a remount cannot restore twice.
 */
export function consumeScrollRestore(storage: KvStorage | null | undefined): number | null {
  if (!storage) return null
  let flag: string | null
  try {
    flag = storage.getItem(PRODUCTS_SCROLL_RESTORE_KEY)
  } catch {
    return null
  }
  if (flag !== '1') return null
  try {
    storage.removeItem(PRODUCTS_SCROLL_RESTORE_KEY)
  } catch {
    /* best-effort */
  }
  return readProductsReturn(storage)?.scrollY ?? 0
}
