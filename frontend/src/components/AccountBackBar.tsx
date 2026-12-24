'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { ArrowLeft } from '@/components/icons'
import { SpargsLogo } from '@/components/brand/SpargsLogo'

/** Human labels for route segments used by the "one step up" back button. */
const ROUTE_LABELS: Record<string, string> = {
  orders: 'orders',
  favorites: 'favorites',
  dispatch: 'dispatch',
}

/**
 * Single header for the account area.
 *
 * The back button walks one step UP the route hierarchy (the parent path),
 * never browser history: from /account/orders it goes to /account, from an
 * order page to /account/orders. On the account home there is nothing above
 * it, so the header shows the Spargs logo linking home instead.
 */
export default function AccountBackBar() {
  const router = useRouter()
  const pathname = usePathname()
  const segments = pathname.split('/').filter(Boolean)
  // Pages that carry their own back control (or are the account home) show
  // the logo instead: /account/orders keeps its back button under the filters.
  const showsLogo = pathname === '/account' || pathname === '/account/profile' || pathname === '/account/orders'
  const parentPath = '/' + segments.slice(0, -1).join('/')
  const parentSegment = segments[segments.length - 2]
  const parentLabel = parentSegment ? ROUTE_LABELS[parentSegment] : undefined
  const backLabel = parentPath === '/account' || !parentLabel ? 'Back' : `Back to ${parentLabel}`

  return (
    <header className="sticky top-0 z-20 bg-white border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 h-12 flex items-center">
        {showsLogo ? (
          <Link href="/" aria-label="Spargs home" className="flex items-center -ml-1">
            <SpargsLogo variant="horizontal-compact" size={120} state="idle" decorative />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => router.push(parentPath || '/')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 -ml-2.5 rounded-lg text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft size={16} />
            {backLabel}
          </button>
        )}
      </div>
    </header>
  )
}
