import TrackingClient from './TrackingClient'

export const metadata = { title: 'Order Tracking — Canna Collective' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <TrackingClient id={id} />
}
