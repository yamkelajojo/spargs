'use client'

import { useEffect, useState, type MouseEvent, type ReactNode } from 'react'

import Link from 'next/link'

import {
  PRODUCTS_PATH,
  getSessionStorage,
  markScrollRestore,
  readProductsReturn,
} from '@/lib/productsFilters'

/**
 * "Back to Products" link used by the product detail page.
 *
 * The browse page records the exact filtered list (and scroll offset) in a
 * per-tab session record. After mount we point the link at that recorded
 * `/products?…` href so returning from a product — or after hopping through
 * size variants / related products — restores the same search and filters.
 *
 * The href starts as plain `/products` so server and first client render
 * match (sessionStorage is unavailable during SSR), then hydrates.
 */
export default function ProductsBackLink({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  const [href, setHref] = useState<string>(PRODUCTS_PATH)

  useEffect(() => {
    const record = readProductsReturn(getSessionStorage())
    if (record?.href) setHref(record.href)
  }, [])

  // Match the list page's link-capture guard: modified clicks open a new
  // tab/window and must not arm a one-shot restore in this tab's storage.
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }
    markScrollRestore(getSessionStorage())
  }

  return (
    <Link href={href} className={className} onClick={handleClick}>
      {children}
    </Link>
  )
}
