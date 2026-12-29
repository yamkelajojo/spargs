import Link from 'next/link'

import { Mail, Phone } from '@/components/icons'

import { SpargsLogo } from '@/components/brand/SpargsLogo'



const links = [

  { href: '/products', label: 'Shop groceries' },

  { href: '/specials', label: 'Specials' },

  { href: '/fuel', label: 'Fuel' },

  { href: '/contact', label: 'Contact' },

]



export default function Footer() {

  return (

    <footer className="relative mt-16 overflow-hidden border-t border-border bg-white pb-16 pt-8 sm:pb-20 sm:pt-10">

      <div className="mx-auto flex w-full max-w-7xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">

        <div className="max-w-xl">

          <Link href="/" aria-label="Spargs home" className="inline-flex rounded-md transition-opacity hover:opacity-85">

            <SpargsLogo variant="horizontal-lockup" size={220} decorative />

          </Link>

          <p className="mt-1 text-[11px] font-semibold tracking-[0.15em] text-primary/70">SPARGS SUPERMARKET</p>

          <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-slate-600">

            Serving Kokstad and the Eastern Cape with everyday groceries, Fuel Forecourt and Nxiba Clothing.

          </p>

          <nav aria-label="Footer" className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-slate-600">

            {links.map((link) => <Link key={link.href} href={link.href} className="transition-colors hover:text-primary">{link.label}</Link>)}

          </nav>

        </div>



        <div className="flex flex-wrap gap-2.5 text-sm font-semibold text-midnight">

          <a href="tel:0437117500" className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-powder px-4 py-2.5 transition-colors hover:bg-paleBlue">

            <Phone size={16} aria-hidden="true" className="text-primary" />

            <span>043 711 7500</span>

          </a>

          <a href="mailto:info@spargsgroup.co.za" className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-powder px-4 py-2.5 transition-colors hover:bg-paleBlue">

            <Mail size={16} aria-hidden="true" className="text-primary" />

            <span>info@spargsgroup.co.za</span>

          </a>

        </div>

      </div>



      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-12 sm:h-16">

        <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="h-full w-full">

          <path d="M0 108 Q680 104 1440 8 L1440 120 L0 120 Z" fill="#F37021" />

          <path d="M0 114 Q720 112 1440 26 L1440 120 L0 120 Z" fill="#00468B" />

        </svg>

      </div>

    </footer>

  )

}

