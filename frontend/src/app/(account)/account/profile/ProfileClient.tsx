'use client'

import Link from 'next/link'
import { motion } from 'motion/react'
import { User, Mail, Phone, ArrowRight, type IconComponent } from '@/components/icons'
import { useAuthStore } from '@/stores/auth-store'
import { SpargsLoadingIndicator } from '@/components/brand/SpargsLoadingIndicator'
import AddressBookSection from './AddressBookSection'
import OrdersClient from '../orders/OrdersClient'
import FavoritesClient from '../favorites/FavoritesClient'
import { hasRole } from '@/types'

/** Roles that get the staff-tools shortcuts at the bottom of the page. */
const STAFF_ROLES = ['store_owner', 'store_manager', 'logistics_officer', 'developer']

function IdentityRow({
  icon: Icon,
  label,
  value,
}: {
  icon: IconComponent
  label: string
  value?: string | null
}) {
  return (
    <div className="flex items-center gap-3 py-3">
      <Icon size={16} className="text-gray-400 shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-gray-400">{label}</p>
        <p className="text-sm font-medium text-gray-900 truncate">{value || 'Not provided'}</p>
      </div>
    </div>
  )
}

export default function ProfileClient() {
  // Auth bootstrap + redirect live in the (account) layout AuthGuard.
  const { isLoading: authLoading, user } = useAuthStore()
  const isStaff = hasRole(user, STAFF_ROLES)

  if (authLoading) {
    return (
      <main className="flex min-h-[40vh] items-center justify-center px-4 py-20">
        <SpargsLoadingIndicator size={40} />
      </main>
    )
  }

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-2xl sm:text-3xl font-bold mb-6 sm:mb-8">My Account</h1>

        <section id="profile" className="scroll-mt-20">
          <h2 className="font-display text-2xl font-bold mb-4">Profile</h2>
          {/* Read-only by design: name, email and phone are fixed at
              registration, so there is nothing to edit here. */}
          <div className="bg-white border border-gray-100 rounded-xl p-6">
            <div className="flex items-center gap-4 mb-4 pb-4 border-b border-gray-100">
              <div className="w-14 h-14 bg-primary-light rounded-full flex items-center justify-center">
                <User size={24} className="text-primary" />
              </div>
              <p className="font-semibold text-lg">{user?.name}</p>
            </div>

            <div className="divide-y divide-gray-50">
              <IdentityRow icon={Mail} label="Email" value={user?.email} />
              <IdentityRow icon={Phone} label="Phone" value={user?.phone} />
            </div>

            <p className="text-xs text-gray-400 mt-4">
              These details are fixed at registration. Contact support if something is wrong.
            </p>
          </div>
        </section>

        <section id="addresses" className="scroll-mt-20 mt-8 sm:mt-10">
          <AddressBookSection />
        </section>

        <section id="orders" className="scroll-mt-20 mt-8 sm:mt-10">
          <OrdersClient embedded />
        </section>

        <section id="favorites" className="scroll-mt-20 mt-8 sm:mt-10">
          <FavoritesClient embedded />
        </section>

        {isStaff && (
          <section id="staff" className="scroll-mt-20 mt-8 sm:mt-10">
            <h2 className="font-display text-2xl font-bold mb-4">Staff tools</h2>
            <div className="flex flex-wrap gap-3">
              <Link href="/admin/dashboard" className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                Admin dashboard <ArrowRight size={14} className="text-gray-400" />
              </Link>
              <Link href="/account/dispatch" className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                Dispatch console <ArrowRight size={14} className="text-gray-400" />
              </Link>
            </div>
          </section>
        )}
      </motion.div>
    </main>
  )
}
