'use client'

import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, ShoppingBag, Bike, Store, Shield, Star, Search, MapPin, Fuel, TShirt, Home, Coffee } from 'lucide-react'
import { PlaceholderImage } from '@/components/PlaceholderImage'
import { categoryImages, spargsAisles } from '@/lib/category-images'
import { useBanners, useCategories } from '@/lib/query'
import { spring, ease } from '@/lib/motion/tokens'
import { PLACEHOLDERS } from '@/lib/placeholders'

// Service definitions per spec §8.1 & §8.3
const SERVICES = [
  { key: 'grocery', title: 'Groceries', icon: ShoppingBag, color: 'text-primary', bg: 'bg-primary/10', desc: 'Core supermarket catalogue & fresh food', path: '/products', placeholder: PLACEHOLDERS.grocery },
  { key: 'express', title: '24-hour Express', icon: Coffee, color: 'text-orange-600', bg: 'bg-orange-50', desc: 'Hot food, coffee & late-night essentials', path: '/express', placeholder: PLACEHOLDERS.express },
  { key: 'nxiba', title: 'Nxiba Clothing', icon: TShirt, color: 'text-midnight', bg: 'bg-midnight/10', desc: 'Eastern Cape seasonal clothing', path: '/nxiba', placeholder: PLACEHOLDERS.nxiba },
  { key: 'fuel', title: 'Spargs Fuel', icon: Fuel, color: 'text-orange-700', bg: 'bg-orange-50', desc: 'Petrol, Diesel, Paraffin & pump collection', path: '/fuel', placeholder: PLACEHOLDERS.fuel },
  { key: 'homeware', title: 'Homeware', icon: Home, color: 'text-navy', bg: 'bg-navy/10', desc: 'Larger-format store essentials', path: '/homeware', placeholder: PLACEHOLDERS.homeware },
]

export default function HomePage() {
  const router = useRouter()
  const [searchValue, setSearchValue] = useState('')
  const shouldReduce = useReducedMotion()

  const { data: banners = [], isLoading: bannersLoading } = useBanners()
  const { data: categories = [], isLoading: categoriesLoading } = useCategories()
  const liveAisles = categories.filter(category => Boolean(categoryImages[category.slug]))
  const aisles = liveAisles.length ? liveAisles : spargsAisles

  return (
    <>
      <div>
        {/* HERO SECTION WITH SERVICE CARDS */}
        <section className="relative overflow-hidden bg-paper">
          <div className="relative max-w-7xl mx-auto px-4 py-20 md:py-28 lg:py-36">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={{
                hidden: {},
                visible: { transition: { staggerChildren: 0.08, delayChildren: 0.15 } },
              }}
              className="max-w-[600px]"
            >
              <motion.div
                variants={{
                  hidden: shouldReduce ? { opacity: 0 } : { opacity: 0, y: 16, filter: 'blur(8px)' },
                  visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.6, ease: ease.apple } },
                }}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-midnight/5 border border-midnight/10 shadow-sm mb-6"
              >
                <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse shadow-[0_0_6px_rgba(243,112,33,0.5)]" />
                <span className="text-[11px] font-semibold tracking-wide text-midnight">Kokstad Hub — Groceries, Express, Nxiba & Fuel</span>
              </motion.div>

              <motion.h1
                variants={{
                  hidden: shouldReduce ? { opacity: 0 } : { opacity: 0, y: 24, filter: 'blur(12px)', scale: 0.98 },
                  visible: { opacity: 1, y: 0, filter: 'blur(0px)', scale: 1, transition: { duration: 0.7, ease: ease.appleSpring } },
                }}
                className="font-display text-[32px] sm:text-[44px] md:text-[52px] lg:text-[60px] font-bold text-midnight leading-[0.95] tracking-[-0.03em]"
              >
                Spargs Kokstad —
                <br />
                <span className="text-orange-600">Every service, one app.</span>
              </motion.h1>

              <motion.p
                variants={{
                  hidden: shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(4px)' },
                  visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.5, ease: ease.apple, delay: 0.1 } },
                }}
                className="mt-5 text-[16px] sm:text-[18px] text-gray-600 leading-relaxed max-w-[48ch]"
              >
                Groceries, 24-hour Express, Nxiba clothing and Spargs Fuel (Petrol, Diesel, Paraffin) from your local Eastern Cape store.
              </motion.p>

              <motion.div
                variants={{
                  hidden: { opacity: 0 },
                  visible: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.2 } },
                }}
                className="mt-8 flex flex-wrap gap-3"
              >
                {SERVICES.map((svc) => (
                  <motion.div
                    key={svc.key}
                    variants={{
                      hidden: shouldReduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.96 },
                      visible: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', ...spring.apple } },
                    }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Link
                      href={svc.path}
                      className={`inline-flex items-center gap-2 ${svc.color} px-7 py-3.5 rounded-button font-semibold hover:${svc.color} transition-all shadow-[0_4px_12px_rgba(0,0,0,0.15),0_0_0_1px_rgba(0,0,0,0.05)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.2)] duration-200 bg-white`}
                    >
                      <svc.icon size={18} strokeWidth={2.5} />
                      {svc.title} <ArrowRight size={18} strokeWidth={2.5} />
                    </Link>
                  </motion.div>
                ))}
              </motion.div>
            </motion.div>
          </div>

          {/* SERVICE CARDS GRID */}
          <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {SERVICES.map((svc) => (
              <Link key={svc.key} href={svc.path} className="group relative block h-48 rounded-card bg-paper border border-midnight/5 hover:border-orange-200 transition-all shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] overflow-hidden">
                <PlaceholderImage src={svc.placeholder} alt={svc.title} fill className="object-cover opacity-60 group-hover:opacity-100 transition-opacity" badge={false} />
                <div className="absolute inset-0 bg-gradient-to-t from-midnight/80 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <h3 className="text-[18px] font-bold text-white leading-tight">{svc.title}</h3>
                  <p className="text-[12px] text-white/80 mt-1">{svc.desc}</p>
                </div>
                <div className="absolute top-4 right-4 p-2 rounded-full {svc.bg} {svc.color} transition-transform group-hover:scale-110">
                  <svc.icon size={16} strokeWidth={2} />
                </div>
              </Link>
            ))}
          </div>

          <motion.div
            initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(4px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, ease: ease.apple, delay: 0.3 }}
            className="mt-8 flex items-center gap-5 text-[13px] text-gray-500"
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-orange-50 border border-orange-100 flex items-center justify-center">
                <Shield size={12} className="text-orange-600" strokeWidth={2.5} />
              </span>
              <span className="font-medium">Family-owned, local</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-paper border border-midnight/10 flex items-center justify-center">
                <Star size={12} className="text-midnight" strokeWidth={2.5} fill="currentColor" />
              </span>
              <span className="font-medium">Proudly Spargs</span>
            </span>
          </motion.div>
        </section>

        {/* SEARCH & AISLES */}
        <motion.section
          initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(4px)' }}
          whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, ease: ease.apple }}
          className="max-w-7xl mx-auto px-4 py-8"
        >
          <motion.form
            initial={shouldReduce ? undefined : { scale: 0.98, filter: 'blur(2px)' }}
            whileInView={{ scale: 1, filter: 'blur(0px)' }}
            viewport={{ once: true }}
            transition={{ type: 'spring', ...spring.appleGentle }}
            onSubmit={e => {
              e.preventDefault()
              const q = searchValue.trim()
              router.push(q ? `/products?search=${encodeURIComponent(q)}` : '/products')
            }}
            className="flex items-center gap-3 w-full max-w-xl mx-auto px-5 py-3.5 rounded-button border border-midnight/10 bg-paper/90 backdrop-blur-sm hover:border-orange-200 hover:shadow-[0_2px_12px_rgba(0,0,0,0.06)] transition-all shadow-[0_1px_4px_rgba(0,0,0,0.04)] group"
          >
            <Search size={18} className="text-midnight/60 group-focus-within:text-orange-600 transition-colors shrink-0" strokeWidth={2} />
            <input
              type="text"
              value={searchValue}
              onChange={e => setSearchValue(e.target.value)}
              placeholder="Search groceries, express, nxiba, fuel…"
              className="w-full text-[14px] bg-transparent outline-none placeholder:text-midnight/40 text-midnight"
            />
          </motion.form>

          <div className="mt-8">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-midnight sm:text-2xl">Shop by aisle</h2>
                <p className="mt-1 text-sm text-slate-600">Find the everyday essentials and favourites you need.</p>
              </div>
              <Link href="/products" className="hidden shrink-0 text-sm font-semibold text-orange-600 hover:text-orange-700 sm:inline-flex">Browse all products <span aria-hidden="true" className="ml-1">→</span></Link>
            </div>
            {categoriesLoading ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="h-20 rounded-card shimmer border border-gray-100" />
                ))}
              </div>
            ) : (
              <CategoryGrid categories={aisles} />
            )}
          </div>
        </motion.section>
      </div>
    </>
  )
}
