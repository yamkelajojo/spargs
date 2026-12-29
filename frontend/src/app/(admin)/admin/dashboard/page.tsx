import type { Metadata } from 'next'

import AdminDashboardClient from './AdminDashboardClient'



export const metadata: Metadata = {

  title: 'Admin Dashboard — Spargs',

  description: 'Spargs system administration panel.',

}



export default function AdminDashboardPage() {

  return <AdminDashboardClient />

}

