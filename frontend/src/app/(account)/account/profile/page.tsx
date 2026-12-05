import type { Metadata } from 'next'
import ProfileClient from './ProfileClient'

export const metadata: Metadata = {
  title: 'My Profile — Spargs',
  description: 'Manage your Canna Collective account profile.',
}

export default function ProfilePage() {
  return <ProfileClient />
}
