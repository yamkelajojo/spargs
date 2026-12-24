import { redirect } from 'next/navigation'

/**
 * `/admin` has no dashboard of its own; middleware redirects visitors here
 * (via `?redirect=/admin`) and a bare 404 was the result. Land them on the
 * real dashboard instead.
 */
export default function AdminIndexPage() {
  redirect('/admin/dashboard')
}
