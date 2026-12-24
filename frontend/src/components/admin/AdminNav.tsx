'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuthStore } from '@/stores/auth-store'
import { SpargsLogo } from '@/components/brand/SpargsLogo'
import { userRoles } from '@/types'
import {
  Users,
  Package, Tags, Store, UserCog, HeartHandshake, Briefcase,
  MessageSquare, HeartPulse, Menu, X,
} from '@/components/icons'
import { RiderMoto, SpargsIcon, type WorldName } from '@/icons/spargs'
import { useRouter } from 'next/navigation'
import AdminCommandPalette from './AdminCommandPalette'

/**
 * Persistent admin navigation — the (admin) area has 16 pages but no
 * navigation of its own: every screen was reachable only by bouncing back
 * through the dashboard's link grid. This sidebar (desktop) / drawer
 * (mobile) groups the screens by job, filters them by role, and marks the
 * active page. The dashboard stays the overview; this is how you get around.
 *
 * Role lists mirror the backend route middleware exactly.
 */

type Role = 'developer' | 'store_owner' | 'store_manager' | 'logistics_officer'

/**
 * A row's mark. Dedicated Spargs admin worlds come first; the rider family
 * covers the Riders tab; Phosphor stays only for screens with no world yet.
 */
type NavGlyph =
  | { kind: 'world'; name: WorldName }
  | { kind: 'rider' }
  | { kind: 'phosphor'; icon: React.ElementType }

interface NavItem {
  href: string
  label: string
  glyph: NavGlyph
  roles: Role[]
}

function NavGlyphIcon({ glyph, active = false }: { glyph: NavGlyph; active?: boolean }) {
  if (glyph.kind === 'world') {
    return (
      <SpargsIcon
        name={glyph.name}
        size={20}
        treatment={active ? 'accent' : 'line'}
        motion={active ? 'arrive' : 'hover'}
      />
    )
  }
  if (glyph.kind === 'rider') {
    return (
      <RiderMoto
        size={20}
        treatment={active ? 'accent' : 'line'}
        motion={active ? 'arrive' : 'hover'}
      />
    )
  }
  const Icon = glyph.icon
  return <Icon size={16} className={active ? '' : 'text-gray-400'} />
}

interface NavGroup {
  label: string
  items: NavItem[]
}

const ALL_STAFF: Role[] = ['developer', 'store_owner', 'store_manager', 'logistics_officer']
const OPS_ROLES: Role[] = ['developer', 'store_owner', 'store_manager', 'logistics_officer']

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Store',
    items: [
      { href: '/admin/orders', label: 'Orders', glyph: { kind: 'world', name: 'orders' }, roles: OPS_ROLES },
      { href: '/admin/inventory', label: 'Inventory', glyph: { kind: 'world', name: 'inventory' }, roles: OPS_ROLES },
      { href: '/admin/specials', label: 'Discounts', glyph: { kind: 'world', name: 'discounts' }, roles: ['developer', 'store_owner', 'store_manager'] },
      { href: '/admin/banners', label: 'Banners', glyph: { kind: 'world', name: 'banners' }, roles: ['developer', 'store_owner', 'store_manager'] },
      { href: '/admin/staff', label: 'Staff', glyph: { kind: 'phosphor', icon: Users }, roles: ['developer', 'store_owner'] },
    ],
  },
  {
    label: 'Fulfillment',
    items: [
      { href: '/operations', label: 'Live Operations', glyph: { kind: 'world', name: 'live' }, roles: OPS_ROLES },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { href: '/admin/products', label: 'Products', glyph: { kind: 'phosphor', icon: Package }, roles: ['developer'] },
      { href: '/admin/categories', label: 'Categories', glyph: { kind: 'phosphor', icon: Tags }, roles: ['developer'] },
      { href: '/admin/stores', label: 'Stores', glyph: { kind: 'phosphor', icon: Store }, roles: ['developer'] },
    ],
  },
  {
    label: 'People',
    items: [
      { href: '/admin/users', label: 'Users', glyph: { kind: 'phosphor', icon: UserCog }, roles: ['developer'] },
      { href: '/admin/riders', label: 'Riders', glyph: { kind: 'rider' }, roles: OPS_ROLES },
    ],
  },
  {
    label: 'Content',
    items: [
      { href: '/admin/community', label: 'Community', glyph: { kind: 'phosphor', icon: HeartHandshake }, roles: ['developer'] },
      { href: '/admin/careers', label: 'Careers', glyph: { kind: 'phosphor', icon: Briefcase }, roles: ['developer'] },
    ],
  },
  {
    label: 'System',
    items: [
      { href: '/admin/messages', label: 'Messages', glyph: { kind: 'phosphor', icon: MessageSquare }, roles: ['developer'] },
      { href: '/operations/audit-logs', label: 'Audit Logs', glyph: { kind: 'world', name: 'audit' }, roles: OPS_ROLES },
      { href: '/admin/health', label: 'Health', glyph: { kind: 'phosphor', icon: HeartPulse }, roles: ['developer'] },
    ],
  },
]

function NavLinks({ roles, pathname, onNavigate }: { roles: Role[]; pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Admin">
      <Link
        href="/admin/dashboard"
        onClick={onNavigate}
        aria-current={pathname === '/admin/dashboard' ? 'page' : undefined}
        className={`group flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
          pathname === '/admin/dashboard'
            ? 'bg-primary/10 text-primary'
            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
        }`}
      >
        <NavGlyphIcon glyph={{ kind: 'world', name: 'dashboard' }} active={pathname === '/admin/dashboard'} />
        Dashboard
      </Link>

      {OPS_ROLES.some((role) => roles.includes(role)) && (
        <Link
          href="/admin/analytics"
          onClick={onNavigate}
          aria-current={pathname === '/admin/analytics' ? 'page' : undefined}
          className={`group mt-0.5 flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
            pathname === '/admin/analytics'
              ? 'bg-primary/10 text-primary font-medium'
              : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
          }`}
        >
          <NavGlyphIcon glyph={{ kind: 'world', name: 'analytics' }} active={pathname === '/admin/analytics'} />
          Analytics
        </Link>
      )}

      {NAV_GROUPS.map((group) => {
        const items = group.items.filter((i) => i.roles.some((role) => roles.includes(role)))
        if (items.length === 0) return null
        return (
          <div key={group.label} className="mt-5">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {items.map((item) => {
                const active = pathname === item.href
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={`group flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                        active
                          ? 'bg-primary/10 text-primary font-medium'
                          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                      }`}
                    >
                      <NavGlyphIcon glyph={item.glyph} active={active} />
                      {item.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </nav>
  )
}

export default function AdminNav() {
  const { user, logout } = useAuthStore()
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  async function handleLogout() {
    setOpen(false)
    try {
      await logout()
    } catch {
      // store clears auth state regardless of network outcome
    }
    // End the admin session explicitly: leaving navigation to the auth
    // guards can race checkAuth and bounce the user back into the
    // dashboard before the session is gone.
    router.push('/auth/login')
  }

  // Close the mobile drawer on navigation and lock body scroll while open.
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open])

  const roles = userRoles(user).filter((r): r is Role => ALL_STAFF.includes(r as Role))
  if (!user || roles.length === 0) return null

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-60 bg-white border-r border-gray-200 z-40 flex flex-col">
        <div className="px-5 py-5 shrink-0">
          <Link href="/admin/dashboard" className="flex items-center gap-2 font-display text-xl font-bold text-gray-900">
            <SpargsLogo variant="monogram-mark" size={34} decorative />
            <span className="text-xs font-sans font-medium text-gray-400">Admin</span>
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-4">
          <NavLinks roles={roles} pathname={pathname} />
        </div>
        <div className="px-3 py-3 border-t border-gray-100 shrink-0 space-y-0.5">
          <Link
            href="/admin/profile"
            className={`group flex w-full items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              pathname === '/admin/profile'
                ? 'bg-primary/10 text-primary'
                : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
            }`}
          >
            <NavGlyphIcon glyph={{ kind: 'world', name: 'profile' }} active={pathname === '/admin/profile'} />
            Profile
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="group flex w-full items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors"
          >
            <SpargsIcon name="logout" size={20} motion="hover" />
            Log out
          </button>
        </div>
      </aside>

      {/* Mobile header: menu + brand only. */}
      <div className="lg:hidden sticky top-0 z-40 bg-white border-b border-gray-200">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open admin navigation"
            aria-expanded={open}
            className="p-2 -ml-2 text-gray-600 hover:text-gray-900 rounded-lg"
          >
            <Menu size={20} />
          </button>
          <Link href="/admin/dashboard" className="flex items-center gap-2 font-display text-lg font-bold text-gray-900">
            <SpargsLogo variant="monogram-mark" size={28} decorative />
            <span className="text-xs font-sans font-medium text-gray-400">Admin</span>
          </Link>
        </div>
      </div>

      {/* Floating search trigger, top right: no bar behind it. */}
      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        aria-label="Search"
        className="group fixed right-4 top-4 z-40 flex items-center gap-2 rounded-full border border-gray-200 bg-white/95 p-2.5 text-gray-600 shadow-sm backdrop-blur transition-colors hover:border-gray-300 hover:text-gray-900 md:right-6 md:top-5 md:px-3.5 md:py-2"
      >
        <NavGlyphIcon glyph={{ kind: 'world', name: 'search' }} />
        <span className="hidden text-sm font-[300] md:inline">Search</span>
        <kbd className="hidden rounded border border-gray-200 px-1.5 py-0.5 text-[10px] font-normal text-gray-400 lg:inline">
          Ctrl K
        </kbd>
      </button>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation"
            className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-white overflow-y-auto shadow-xl"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <span className="font-display text-lg font-bold text-gray-900">Spargs Admin</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close navigation"
                className="p-2 -mr-2 text-gray-500 hover:text-gray-900 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>
            <div className="px-3 py-4">
              <NavLinks roles={roles} pathname={pathname} onNavigate={() => setOpen(false)} />
            </div>
            <div className="px-3 py-3 border-t border-gray-100">
              <button
                type="button"
                onClick={handleLogout}
                className="group flex w-full items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors"
              >
                <SpargsIcon name="logout" size={20} motion="hover" />
                Log out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Outside the drawer so it survives the drawer closing. */}
      <AdminCommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  )
}
