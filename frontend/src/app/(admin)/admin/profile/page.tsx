import type { Metadata } from 'next'
import ProfileClient from '@/app/(account)/account/profile/ProfileClient'

export const metadata: Metadata = {
  title: 'My Profile — Spargs Admin',
}

export default function AdminProfilePage() {
  return <ProfileClient />
}
