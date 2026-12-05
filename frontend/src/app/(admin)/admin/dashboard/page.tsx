import type { Metadata } from 'next'
import AdminDashboardClient from './AdminDashboardClient'

export const metadata: Metadata = {
  title: 'Admin Dashboard — Canna Collective',
  description: 'Canna Collective system administration panel.',
}

export default function AdminDashboardPage() {
  return <AdminDashboardClient />
}
