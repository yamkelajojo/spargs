'use client'

import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'motion/react'
import { ArrowRight, Leaf, PackageCheck, ShoppingBasket } from 'lucide-react'

const highlights = [
  { label: 'Fresh picks', image: '/images/products/fruits-vegetables/bananas-1-2kg.webp' },
  { label: 'Bakery favourites', image: '/images/products/bakery/albany-superior-brown-bread-700g.webp' },
  { label: 'Home essentials', image: '/images/products/household/checkers-housebrand-aluminium-foil-5m.webp' },
]

export function DownloadTheApp() {
  return (
    <motion.section initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }} transition={{ duration: 0.55 }} className="overflow-hidden bg-midnight py-14 text-white sm:py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 md:grid-cols-[1fr_1.1fr] lg:px-8">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/85">
            <ShoppingBasket size={14} aria-hidden="true" /> The everyday shop, made easier
          </span>
          <h2 className="mt-5 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">Good things for every basket.</h2>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-white/70">Browse familiar favourites across fresh food, pantry staples and the essentials that keep home running.</p>
          <Link href="/products" className="mt-7 inline-flex items-center gap-2 rounded-button bg-accent px-5 py-3 font-semibold text-white transition-colors hover:bg-accent-dark">
            Browse the aisles <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <div className="mt-8 flex flex-wrap gap-5 text-xs font-medium text-white/70">
            <span className="inline-flex items-center gap-2"><Leaf size={15} className="text-[#FF8538]" /> Fresh produce</span>
            <span className="inline-flex items-center gap-2"><PackageCheck size={15} className="text-[#FF8538]" /> Everyday essentials</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {highlights.map((item, index) => (
            <Link key={item.label} href="/products" className={`group relative overflow-hidden rounded-card bg-white/10 ${index === 1 ? 'mt-7' : index === 2 ? 'mt-14' : ''}`}>
              <div className="relative aspect-[4/5]">
                <Image src={item.image} alt="" fill sizes="(max-width: 768px) 30vw, 18vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-midnight/80 via-midnight/5 to-transparent" />
                <span className="absolute inset-x-2 bottom-3 text-center text-xs font-semibold leading-tight text-white sm:inset-x-3 sm:bottom-4 sm:text-sm">{item.label}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </motion.section>
  )
}
