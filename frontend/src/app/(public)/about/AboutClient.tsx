import Link from 'next/link'
import { ArrowRight, Clock3, Fuel, Shirt, ShoppingBasket, Store } from '@/components/icons'

const departments = [
  { icon: ShoppingBasket, title: 'Supermarket', text: 'Everyday groceries and household favourites for the whole home.' },
  { icon: Clock3, title: '24-hour Express', text: 'Convenience for the early starts, late finishes and everything between.' },
  { icon: Fuel, title: 'Fuel Forecourt', text: 'A convenient stop for your journey through the Eastern Cape.' },
  { icon: Shirt, title: 'Nxiba Clothing', text: 'Clothing and local style under the Spargs group.' },
]

export default function AboutClient() {
  return (
    <div className="min-h-[60vh]">
      <section className="bg-gradient-to-br from-powder via-white to-white">
        <div className="mx-auto max-w-5xl px-4 py-16 text-center sm:py-24">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-white shadow-lg shadow-primary/15"><Store size={22} /></div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Local to Kokstad</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-midnight sm:text-5xl">Your local Spargs</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Spargs brings together the supermarket, 24-hour Express, Fuel Forecourt and Nxiba Clothing for Kokstad and the Eastern Cape.
          </p>
          <Link href="/products" className="mt-7 inline-flex items-center gap-2 rounded-button bg-primary px-5 py-3 font-semibold text-white transition-colors hover:bg-primary-dark">Browse groceries <ArrowRight size={17} /></Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:py-20">
        <div className="mb-8 max-w-xl">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">More for the everyday</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">One local group, bringing useful stops and services together in one place.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {departments.map(({ icon: Icon, title, text }) => (
            <article key={title} className="rounded-card border border-border bg-white p-5 shadow-sm">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-powder text-primary"><Icon size={19} /></span>
              <h3 className="mt-4 font-semibold text-foreground">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
