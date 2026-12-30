import Link from 'next/link'

import { ArrowRight } from '@/components/icons'

import { SpargsLogo } from '@/components/brand/SpargsLogo'

import type { BrandState } from '@/brand/morphs'

import type { Dispatch } from '@/types'

import { formatZar } from '@/lib/money'
import { refundedPaymentMessage } from '@/lib/payment-service'



interface OrderReceiptData {

  items?: { name: string; quantity: number; lineTotal: number }[]

  subtotal?: number

  deliveryFee?: number

  discount?: number

  total?: number

  paymentMethod?: string

}



interface OrderConfirmationProps {

  order: { order_number: string; id: number; payment_status?: string } & OrderReceiptData

  dispatch?: Dispatch | null

}



/** The brand mark carries the moment: success, error or a pending load. */

function BrandMoment({ state, tone }: { state: BrandState; tone: string }) {

  return (

    <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${tone}`}>

      <SpargsLogo variant="monogram-mark" size={44} state={state} decorative />

    </div>

  )

}



/** What was bought and what it cost - the confirmation has to work as a receipt. */

function OrderReceipt({ order }: { order: OrderConfirmationProps['order'] }) {

  if (!order.items?.length) return null



  return (

    <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left text-sm">

      <p className="font-medium text-gray-700 mb-2">Order summary</p>

      <ul className="space-y-1">

        {order.items.map((item, index) => (

          <li key={index} className="flex justify-between gap-3 text-gray-600">

            <span className="truncate">{item.quantity} × {item.name}</span>

            <span className="shrink-0 tabular-nums">{formatZar(item.lineTotal)}</span>

          </li>

        ))}

      </ul>

      {order.subtotal != null && (

        <dl className="mt-2 space-y-1 border-t border-gray-200 pt-2 text-gray-600">

          <div className="flex justify-between">

            <dt>Subtotal</dt>

            <dd className="tabular-nums">{formatZar(order.subtotal)}</dd>

          </div>

          {order.deliveryFee != null && (

            <div className="flex justify-between">

              <dt>Delivery</dt>

              <dd className="tabular-nums">{order.deliveryFee === 0 ? 'Free' : formatZar(order.deliveryFee)}</dd>

            </div>

          )}

          {!!order.discount && (

            <div className="flex justify-between text-green-600">

              <dt>Discount</dt>

              <dd className="tabular-nums">−{formatZar(order.discount)}</dd>

            </div>

          )}

        </dl>

      )}

      {order.total != null && (

        <p className="mt-2 flex justify-between border-t border-gray-200 pt-2 font-semibold text-gray-900">

          <span>Total</span>

          <span className="tabular-nums">{formatZar(order.total)}</span>

        </p>

      )}

      <p className="mt-1 text-xs text-gray-500">

        {order.payment_status === 'paid'

          ? 'Paid'

          : order.paymentMethod === 'cash_on_delivery'

            ? 'Pay on delivery / collection'

            : 'Payment pending'}

      </p>

    </div>

  )

}



export default function OrderConfirmation({ order, dispatch }: OrderConfirmationProps) {

  if (dispatch?.status === 'retrying') {

    return (

      <div className="max-w-md mx-auto px-4 py-20 text-center">

        <BrandMoment state="loading" tone="bg-yellow-100" />

        <h1 className="font-display text-lg sm:text-2xl font-bold mb-2">Finding a Rider</h1>

        <p className="text-gray-500 mb-1">Order #{order.order_number}</p>

        <p className="text-sm text-gray-500 mb-8">

          We&apos;re looking for an available rider at nearby stores. You&apos;ll be notified as soon as one is assigned.

        </p>

        <Link

          href={`/account/orders/${order.id}`}

          className="inline-flex items-center justify-center gap-2 bg-primary text-white px-6 py-2.5 rounded-lg font-medium hover:bg-primary-dark transition-colors"

        >

          Track Order <ArrowRight size={16} />

        </Link>

      </div>

    )

  }



  if (dispatch?.status === 'cancelled') {

    const paid = order.payment_status === 'paid'
    const refunded = order.payment_status === 'refunded'

    return (

      <div className="max-w-md mx-auto px-4 py-20 text-center">

        <BrandMoment state="error" tone="bg-red-100" />

        <h1 className="font-display text-lg sm:text-2xl font-bold mb-2">Order Cancelled</h1>

        <p className="text-gray-500 mb-1">Order #{order.order_number}</p>

        <p className="text-sm text-gray-500 mb-8">

          {refunded

            ? `${refundedPaymentMessage(order.paymentMethod)} Your cart is ready to try again.`

            : paid

              ? 'Your order was cancelled — a refund will be issued if you were charged.'

              : "Your order was cancelled before dispatch and you haven't been charged."}

        </p>

        <Link

          href="/products"

          className="inline-flex items-center justify-center gap-2 bg-primary text-white px-6 py-2.5 rounded-lg font-medium hover:bg-primary-dark transition-colors"

        >

          Continue Shopping <ArrowRight size={16} />

        </Link>

      </div>

    )

  }



  if (dispatch?.status === 'pickup') {

    return (

      <div className="max-w-md mx-auto px-4 py-20 text-center">

        <BrandMoment state="success" tone="bg-green-100" />

        <h1 className="font-display text-lg sm:text-2xl font-bold mb-2">Order Placed!</h1>

        <p className="text-gray-500 mb-1">Your order number is</p>

        <p className="font-mono text-2xl font-bold text-primary mb-6">#{order.order_number}</p>

        <OrderReceipt order={order} />

        {dispatch.store_name && (

          <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left text-sm space-y-1.5">

            <p>

              <span className="font-medium text-gray-700">Collect from: </span>

              {dispatch.store_name}

            </p>

          </div>

        )}

        <p className="text-sm text-gray-500 mb-8">

          We&apos;ll notify you when your order is packed and ready for collection — no delivery fee.

        </p>

        <div className="flex flex-col gap-3">

          <Link

            href={`/account/orders/${order.id}`}

            className="bg-primary text-white px-6 py-2.5 rounded-lg font-medium hover:bg-primary-dark transition-colors inline-flex items-center justify-center gap-2"

          >

            Track Order <ArrowRight size={16} />

          </Link>

          <Link

            href="/products"

            className="border border-gray-200 text-gray-700 px-6 py-2.5 rounded-lg font-medium hover:bg-gray-50 transition-colors"

          >

            Continue Shopping

          </Link>

        </div>

      </div>

    )

  }



  if (dispatch?.status === 'assigned') {

    return (

      <div className="max-w-md mx-auto px-4 py-20 text-center">

        <BrandMoment state="success" tone="bg-green-100" />

        <h1 className="font-display text-lg sm:text-2xl font-bold mb-2">Order Placed!</h1>

        <p className="text-gray-500 mb-1">Your order number is</p>

        <p className="font-mono text-2xl font-bold text-primary mb-6">#{order.order_number}</p>

        <OrderReceipt order={order} />

        {dispatch.rider_name && dispatch.store_name && (

          <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left text-sm space-y-1.5">

            <p>

              <span className="font-medium text-gray-700">Store: </span>

              {dispatch.store_name}

            </p>

            <p>

              <span className="font-medium text-gray-700">Rider: </span>

              {dispatch.rider_name}

            </p>

          </div>

        )}

        <p className="text-sm text-gray-500 mb-8">We&apos;ll start preparing your order shortly. You can track it in real-time.</p>

        <div className="flex flex-col gap-3">

          <Link

            href={`/account/orders/${order.id}`}

            className="bg-primary text-white px-6 py-2.5 rounded-lg font-medium hover:bg-primary-dark transition-colors inline-flex items-center justify-center gap-2"

          >

            Track Order <ArrowRight size={16} />

          </Link>

          <Link

            href="/products"

            className="border border-gray-200 text-gray-700 px-6 py-2.5 rounded-lg font-medium hover:bg-gray-50 transition-colors"

          >

            Continue Shopping

          </Link>

        </div>

      </div>

    )

  }



  return (

    <div className="max-w-md mx-auto px-4 py-20 text-center">

      <BrandMoment state="loading" tone="bg-gray-100" />

      <h1 className="font-display text-lg sm:text-2xl font-bold mb-2">Confirming your order</h1>

      <p className="text-gray-500 mb-1">Order #{order.order_number}</p>

      <OrderReceipt order={order} />

      <p className="text-sm text-gray-500 mb-8">

        Your order has been received. You can check its status in your account.

      </p>

      <Link

        href={`/account/orders/${order.id}`}

        className="inline-flex items-center justify-center gap-2 bg-primary text-white px-6 py-2.5 rounded-lg font-medium hover:bg-primary-dark transition-colors"

      >

        Track Order <ArrowRight size={16} />

      </Link>

    </div>

  )

}

