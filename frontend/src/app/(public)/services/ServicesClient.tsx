import Link from 'next/link'

import { Fuel, Shirt, ShoppingBasket, ArrowRight } from '@/components/icons'



const departments = [

  { icon: ShoppingBasket, title: 'Spargs Supermarket', href: '/products', description: 'Everyday groceries, fresh food and household essentials.' },

  { icon: Fuel, title: 'Fuel Forecourt', href: '/fuel', description: 'Fuel and convenience for the road ahead.' },

  { icon: Shirt, title: 'Nxiba Clothing', href: '/nxiba', description: 'Clothing and local style from the Spargs group.' },

]



export default function ServicesClient() {

  return (

    <div>

      <section className="bg-gradient-to-br from-powder via-white to-white">

        <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:py-24">

          <p className="text-xs font-bold uppercase tracking-[0.18em] text-foreground">Kokstad &amp; Eastern Cape</p>

          <h1 className="mt-3 text-4xl font-bold tracking-tight text-midnight sm:text-5xl">More with Spargs</h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">One local group bringing together groceries, convenience, fuel and clothing.</p>

        </div>

      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:py-20">

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          {departments.map(({ icon: Icon, title, description, href }) => (

            <article key={title} className="rounded-card border border-border bg-white p-5 shadow-sm">

              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-powder text-primary"><Icon size={24} treatment="accent" motion="hover" /></span>

              <h2 className="mt-4 font-semibold text-foreground"><Link href={href} className="hover:underline">{title}</Link></h2>

              <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>

            </article>

          ))}

        </div>

        <Link href="/contact" className="mx-auto mt-8 inline-flex items-center gap-2 rounded-button bg-primary px-5 py-3 font-semibold text-white transition-colors hover:bg-primary-dark">Find a Spargs store <ArrowRight size={17} /></Link>

      </section>

    </div>

  )

}

