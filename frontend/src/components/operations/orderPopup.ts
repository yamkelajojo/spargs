import type { Order } from '@/types'
import { escapeHtml } from '@/lib/escapeHtml'
import { mediaUrl } from '@/lib/media'
import { formatZar } from '@/lib/money'
import { formatDateTime } from '@/lib/dates'
import { orderStatusLabel, riderName } from '@/lib/labels'

/**
 * Map-pin popup for an order: the whole order at a glance instead of just its
 * number. Leaflet renders popups as raw HTML, so every interpolated value is
 * escaped and the markup is styled by the .spop rules in MapContainer.css.
 *
 * Deliberately summarised: identity + status, when/how much, address, rider
 * and the first few products with their images (the rest collapses into a
 * "+N more" line) so the popup stays readable at 320px.
 */
const MAX_ITEMS = 4

const STATUS_TONE: Record<string, string> = {
  pending: 'neutral',
  confirmed: 'info',
  preparing: 'warn',
  ready: 'accent',
  assigned: 'info',
  picked_up: 'info',
  out_for_delivery: 'info',
  retrying: 'warn',
  delivered: 'success',
  cancelled: 'danger',
}

export function buildOrderPopupHtml(order: Order): string {
  const items = order.items ?? []
  const shown = items.slice(0, MAX_ITEMS)
  const hidden = items.length - shown.length

  const itemRows = shown
    .map((item) => {
      const name = item.product_snapshot?.name ?? `Product ${item.product_id}`
      const image = mediaUrl(item.product_snapshot?.image)
      const thumb = image
        ? `<img src="${escapeHtml(image)}" alt="" loading="lazy" />`
        : `<span class="spop-thumb-fallback"></span>`
      return `<div class="spop-item">
        ${thumb}
        <div class="spop-item-info">
          <p>${escapeHtml(name)}</p>
          <span>×${escapeHtml(String(item.quantity))} · ${escapeHtml(formatZar(item.unit_price))} each</span>
        </div>
        <span class="spop-item-total">${escapeHtml(formatZar(item.total_price))}</span>
      </div>`
    })
    .join('')

  return `<div class="spop">
    <div class="spop-head">
      <span class="spop-num">#${escapeHtml(order.order_number)}</span>
      <span class="spop-status" data-tone="${STATUS_TONE[order.status] ?? 'neutral'}">${escapeHtml(orderStatusLabel(order.status))}</span>
    </div>
    <div class="spop-meta">
      <span>${escapeHtml(formatDateTime(order.created_at))}</span>
      <span class="spop-dot">·</span>
      <strong>${escapeHtml(formatZar(order.total))}</strong>
      ${order.payment_status ? `<span class="spop-pay">${escapeHtml(String(order.payment_status))}</span>` : ''}
    </div>
    ${order.delivery_address ? `<p class="spop-addr">${escapeHtml(order.delivery_address)}</p>` : ''}
    ${order.rider ? `<p class="spop-rider">Rider: ${escapeHtml(riderName(order.rider))}</p>` : ''}
    ${items.length > 0 ? `<div class="spop-items">${itemRows}</div>` : ''}
    ${hidden > 0 ? `<p class="spop-more">+ ${hidden} more item${hidden === 1 ? '' : 's'}</p>` : ''}
  </div>`
}
