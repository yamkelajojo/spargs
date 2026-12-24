import { redirect } from 'next/navigation'

/**
 * Tracking was merged into the order page (one page for the whole order),
 * so the old route forwards there instead of showing a duplicate screen.
 */
export default async function TrackingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  redirect(`/account/orders/${id}`)
}
