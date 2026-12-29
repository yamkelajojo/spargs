'use client'



import Link from 'next/link'

import { motion, useReducedMotion } from 'motion/react'

import { ArrowRight, Clock3, CreditCard, Fuel, MapPin, Paraffin, Phone, RefreshCw } from '@/components/icons'

import MapContainer from '@/components/MapContainer'

import { useFuelPrices } from '@/lib/query'

import { formatZar } from '@/lib/money'

import { todayHours, tradingState } from '@/lib/trading-hours'

import { ease } from '@/lib/motion/tokens'



const SERVICES = [

  { icon: Fuel, title: 'Petrol & diesel', text: 'Unleaded 93 and 95, plus 50ppm and 500ppm diesel.' },

  { icon: Paraffin, title: 'Paraffin', text: 'Illuminating paraffin sold by the litre at the forecourt.' },

  { icon: CreditCard, title: 'Card & cash', text: 'Pay at the pump counter with card or cash.' },

]



export default function FuelClient() {

  const shouldReduce = useReducedMotion()

  const { data: board, isLoading, error, refetch } = useFuelPrices()

  const store = board?.store

  const grades = board?.grades ?? []

  const openState = tradingState(store?.trading_hours)

  const hoursToday = todayHours(store?.trading_hours)



  return (

    <div>

      <section className="border-b border-border bg-powder">

        <div className="mx-auto max-w-7xl px-4 py-12 sm:py-16">

          <motion.div

            initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 16 }}

            animate={{ opacity: 1, y: 0 }}

            transition={{ duration: 0.5, ease: ease.apple }}

          >

            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">

              <Fuel size={15} aria-hidden="true" /> Spargs Fuel

            </p>

            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-midnight sm:text-4xl">

              The forecourt at your Spargs hub

            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">

              Petrol, diesel and paraffin in Kokstad. Prices are updated at the forecourt; fill up

              and grab everyday essentials on the way through.

            </p>

          </motion.div>

        </div>

      </section>



      <section className="mx-auto max-w-7xl px-4 py-10">

        {error ? (

          <div role="alert" className="flex flex-col items-center rounded-card border border-border bg-white px-5 py-10 text-center shadow-sm">

            <p className="text-lg font-semibold text-foreground">Fuel prices are unavailable right now</p>

            <p className="mt-1 text-sm text-slate-600">The forecourt board will be back as soon as the connection is.</p>

            <button

              type="button"

              onClick={() => void refetch()}

              className="mt-4 inline-flex items-center gap-2 rounded-button bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"

            >

              <RefreshCw size={15} aria-hidden="true" /> Try again

            </button>

          </div>

        ) : (

          <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">

            {/* Price board */}

            <motion.div

              initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12 }}

              animate={{ opacity: 1, y: 0 }}

              transition={{ duration: 0.4, ease: ease.apple }}

            >

              <div className="flex items-baseline justify-between gap-3">

                <h2 className="font-display text-xl font-bold uppercase tracking-tight sm:text-2xl">Price board</h2>

                {board?.updated_at && (

                  <p className="text-xs text-gray-500">

                    Updated {new Date(board.updated_at).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' })}

                  </p>

                )}

              </div>

              <p className="mt-1 text-sm text-gray-500">Per litre, including VAT. Prices change with the fuel levy.</p>



              {isLoading ? (

                <div className="mt-4 grid gap-3 sm:grid-cols-2" aria-hidden="true">

                  {Array.from({ length: 5 }).map((_, i) => (

                    <div key={i} className="h-28 animate-pulse rounded-card bg-gray-50" />

                  ))}

                </div>

              ) : grades.length === 0 ? (

                <div className="mt-4 rounded-card border border-border bg-white p-8 text-center shadow-sm">

                  <Fuel size={36} className="mx-auto mb-2 text-gray-300" />

                  <p className="font-medium text-gray-600">No fuel prices published yet</p>

                  <p className="mt-1 text-sm text-gray-500">Call the forecourt for today&apos;s rates.</p>

                </div>

              ) : (

                <ul className="mt-4 grid gap-3 sm:grid-cols-2">

                  {grades.map(grade => (

                    <li key={grade.grade} className="rounded-card border border-border bg-white p-4 shadow-sm">

                      <p className="text-sm font-semibold text-foreground">{grade.label}</p>

                      <p className="mt-1 flex items-baseline gap-1">

                        <span className="text-2xl font-bold tabular-nums tracking-tight text-primary sm:text-3xl">

                          {formatZar(grade.price_per_litre)}

                        </span>

                        <span className="text-xs text-gray-500">/ litre</span>

                      </p>

                      <p className="mt-1 text-[11px] uppercase tracking-wider text-gray-400">{grade.grade}</p>

                    </li>

                  ))}

                </ul>

              )}

            </motion.div>



            {/* Station card */}

            <motion.div

              initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12 }}

              animate={{ opacity: 1, y: 0 }}

              transition={{ duration: 0.4, ease: ease.apple, delay: 0.05 }}

              className="rounded-card border border-border bg-white p-5 shadow-sm"

            >

              <div className="flex items-start justify-between gap-3">

                <div>

                  <h2 className="font-display text-xl font-bold tracking-tight text-foreground">{store?.name ?? 'Spargs Fuel Kokstad'}</h2>

                  <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">

                    <MapPin size={15} className="shrink-0 text-primary" aria-hidden="true" />

                    {store?.address ?? 'Harding Road, Kokstad'}

                  </p>

                </div>

                <span

                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${

                    openState === 'open'

                      ? 'bg-green-100 text-green-700'

                      : openState === 'closed'

                        ? 'bg-red-100 text-red-700'

                        : 'bg-gray-100 text-gray-600'

                  }`}

                >

                  {openState === 'open' ? 'Open now' : openState === 'closed' ? 'Closed' : 'Hours'}

                </span>

              </div>



              <dl className="mt-4 space-y-2 text-sm">

                <div className="flex items-start gap-2">

                  <dt className="sr-only">Today&apos;s hours</dt>

                  <Clock3 size={15} className="mt-0.5 shrink-0 text-gray-400" aria-hidden="true" />

                  <dd className="text-slate-600">{hoursToday ?? 'Trading hours unavailable'}</dd>

                </div>

                {store?.phone ? (

                  <div className="flex items-start gap-2">

                    <dt className="sr-only">Phone</dt>

                    <Phone size={15} className="mt-0.5 shrink-0 text-gray-400" aria-hidden="true" />

                    <dd><a href={`tel:${store.phone}`} className="text-slate-600 hover:text-primary">{store.phone}</a></dd>

                  </div>

                ) : null}

              </dl>



              <div className="mt-4 h-48 overflow-hidden rounded-xl border border-border">

                <MapContainer

                  center={store ? [Number(store.latitude) || -30.55, Number(store.longitude) || 29.42] : undefined}

                  zoom={15}

                  markers={store ? [{ position: [Number(store.latitude) || -30.55, Number(store.longitude) || 29.42], tooltip: store.name }] : []}

                  className="h-full w-full"

                />

              </div>



              <div className="mt-4 flex flex-wrap gap-2">

                <Link

                  href="/stores/kokstad-fuel"

                  className="inline-flex items-center gap-2 rounded-button border border-border px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"

                >

                  Store details

                </Link>

              </div>

            </motion.div>

          </div>

        )}



        <div className="mt-10">

          <h2 className="font-display text-xl font-bold tracking-tight text-midnight sm:text-2xl">At the pumps</h2>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

            {SERVICES.map(({ icon: Icon, title, text }) => (

              <article key={title} className="rounded-card border border-border bg-white p-5 shadow-sm">

                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-powder text-primary"><Icon size={24} treatment="accent" /></span>

                <h3 className="mt-4 font-semibold text-foreground">{title}</h3>

                <p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p>

              </article>

            ))}

          </div>

        </div>



        <p className="mt-8 text-xs leading-relaxed text-gray-500">

          Fuel is sold at the forecourt only; there is no fuel delivery or pre-payment online.

        </p>

      </section>

    </div>

  )

}

