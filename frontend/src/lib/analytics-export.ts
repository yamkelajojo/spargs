import type { AnalyticsOverview } from '@/types'

export interface ExportSheet {
  name: string
  rows: Array<Array<string | number | null>>
}

export interface ExportContext {
  storeName: string
  period: string
  generatedAt: Date
}

type Cell = string | number | null

const money = (value: number) => Math.round(value * 100) / 100

/**
 * The workbook as plain rows, one sheet per analytics section.
 *
 * Pure on purpose: the exceljs writer below is a thin shell over this, so the
 * file content can be unit-tested without a browser or a binary workbook.
 */
export function analyticsSheets(data: AnalyticsOverview, context: ExportContext): ExportSheet[] {
  const { kpis, order_mix, cancellations, delivery, fleet, search, search_zero, top_products, categories, timeseries } = data

  const summary: Cell[][] = [
    ['Metric', 'Value'],
    ['Store', context.storeName],
    ['Period', context.period],
    ['Generated at', context.generatedAt.toISOString()],
    ['Revenue (R)', money(kpis.revenue)],
    ['Revenue previous period (R)', money(kpis.revenue_previous)],
    ['Revenue change (%)', kpis.revenue_delta_pct],
    ['Orders', kpis.orders],
    ['Units sold', kpis.units],
    ['Average basket (R)', kpis.orders > 0 ? money(kpis.revenue / kpis.orders) : 0],
  ]

  const orderMix: Cell[][] = [
    ['Dimension', 'Segment', 'Orders'],
    ['Fulfilment', 'Delivery', order_mix.fulfilment.delivery],
    ['Fulfilment', 'Pickup', order_mix.fulfilment.pickup],
    ['Payment', 'Card', order_mix.payment.card],
    ['Payment', 'Cash on delivery', order_mix.payment.cash],
    ['Customer', 'New', order_mix.customer.new],
    ['Customer', 'Returning', order_mix.customer.returning],
  ]

  const deliveryRows: Cell[][] = [
    ['Metric', 'Value'],
    ['Delivered orders', delivery.delivered_count],
    ['Average minutes', delivery.avg_minutes],
    ['Median minutes (p50)', delivery.p50_minutes],
    ['90th percentile minutes (p90)', delivery.p90_minutes],
    ['On time (%)', delivery.on_time_pct],
    ['Late orders', delivery.late_orders],
  ]

  return [
    { name: 'Summary', rows: summary },
    {
      name: 'Sales over time',
      rows: [
        ['Date', 'Revenue (R)', 'Units', 'Orders', 'Previous revenue (R)'],
        ...timeseries.map((point) => [point.date, money(point.revenue), point.units, point.orders, money(point.revenue_previous)] as Cell[]),
      ],
    },
    {
      name: 'Top products',
      rows: [
        ['Rank', 'Product', 'Revenue (R)', 'Units', 'Orders', 'Share (%)'],
        ...top_products.map((product, index) => [index + 1, product.name, money(product.revenue), product.units, product.orders, product.share] as Cell[]),
      ],
    },
    {
      name: 'Categories',
      rows: [
        ['Category', 'Revenue (R)', 'Share (%)', 'Change vs previous (%)'],
        ...categories.map((category) => [category.name, money(category.revenue), category.share, category.delta_pct] as Cell[]),
      ],
    },
    { name: 'Order mix', rows: orderMix },
    { name: 'Delivery promise', rows: deliveryRows },
    {
      name: 'Delivery fleet',
      rows: [
        ['Rider', 'Available', 'Deliveries', 'Distance (km)'],
        ...fleet.map((rider) => [rider.name, rider.available ? 'yes' : 'no', rider.deliveries, rider.distance_km] as Cell[]),
      ],
    },
    {
      name: 'Cancellations',
      rows: [
        ['Reason', 'Count', 'Lost revenue (R)'],
        ...cancellations.reasons.map((reason) => [reason.reason, reason.count, money(reason.lost_revenue)] as Cell[]),
        ['Total', cancellations.count, money(cancellations.lost_revenue)],
        ['Cancellation rate (%)', cancellations.rate_pct, null],
      ],
    },
    {
      name: 'Search terms',
      rows: [['Term', 'Searches'], ...search.map((term) => [term.query, term.count] as Cell[])],
    },
    {
      name: 'Zero-result searches',
      rows: [['Term', 'Searches'], ...search_zero.map((term) => [term.query, term.count] as Cell[])],
    },
  ]
}

/**
 * Builds and downloads the workbook. exceljs is imported on demand so the
 * analytics page does not pay for it on every visit.
 */
export async function downloadAnalyticsWorkbook(data: AnalyticsOverview, context: ExportContext): Promise<void> {
  const ExcelJS = (await import('exceljs')).default
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Spargs'
  workbook.created = context.generatedAt

  for (const sheet of analyticsSheets(data, context)) {
    const worksheet = workbook.addWorksheet(sheet.name)
    for (const row of sheet.rows) worksheet.addRow(row)

    worksheet.getRow(1).font = { bold: true }
    const columnCount = sheet.rows.reduce((widest, row) => Math.max(widest, row.length), 0)
    for (let column = 1; column <= columnCount; column += 1) {
      const longest = sheet.rows.reduce((length, row) => Math.max(length, String(row[column - 1] ?? '').length), 0)
      worksheet.getColumn(column).width = Math.min(48, Math.max(10, longest + 2))
    }
  }

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `spargs-analytics-${context.period}-${context.generatedAt.toISOString().slice(0, 10)}.xlsx`
  anchor.click()
  URL.revokeObjectURL(url)
}
