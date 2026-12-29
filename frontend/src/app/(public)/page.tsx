'use client'



import { useState } from 'react'

import { motion, useReducedMotion } from 'motion/react'

import Image from 'next/image'

import Link from 'next/link'

import { useRouter } from 'next/navigation'

import { ArrowRight, ShoppingBag, Bike, Store, Shield, Star, Search, MapPin, Fuel, Shirt, ClipboardCheck } from '@/components/icons'

import { AirtimeTicker } from '@/components/AirtimeTicker'

import { DownloadTheApp } from '@/components/DownloadTheApp'

import { CommunityBanner } from '@/components/CommunityBanner'

import { BannerCarousel } from '@/components/BannerCarousel'

import CategoryGrid from '@/components/CategoryGrid'

import { CategoryGridSkeleton } from '@/components/Skeleton'

import { ProductCarousel } from '@/components/ProductCarousel'

import { categoryImages, spargsAisles } from '@/lib/category-images'

import { useBanners, useCategories, useTrendingProducts, usePopularProducts, useNewArrivals } from '@/lib/query'

import { spring, ease } from '@/lib/motion/tokens'



export default function HomePage() {

  const router = useRouter()

  const [searchValue, setSearchValue] = useState('')

  const shouldReduce = useReducedMotion()



  const { data: banners = [], isLoading: bannersLoading } = useBanners()

  const { data: categories = [], isLoading: categoriesLoading } = useCategories()

  const trending = useTrendingProducts()

  const popular = usePopularProducts()

  const arrivals = useNewArrivals()

  const liveAisles = categories.filter(category => Boolean(categoryImages[category.slug]))

  const aisles = liveAisles.length ? liveAisles : spargsAisles



  return (

    <>

      <div>

        <section className="relative overflow-hidden">

          <HeroBackground />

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

              <motion.h1

                variants={{

                  hidden: shouldReduce ? { opacity: 0 } : { opacity: 0, y: 24, filter: 'blur(12px)', scale: 0.98 },

                  visible: { opacity: 1, y: 0, filter: 'blur(0px)', scale: 1, transition: { duration: 0.7, ease: ease.appleSpring } },

                }}

                className="font-display text-[32px] sm:text-[44px] md:text-[52px] lg:text-[60px] font-bold text-gray-900 leading-[0.95] tracking-[-0.03em]"

              >

                Your local Spargs,

                <br />

                <span className="text-primary">for every day.</span>

              </motion.h1>



              <motion.p

                variants={{

                  hidden: shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(4px)' },

                  visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.5, ease: ease.apple, delay: 0.1 } },

                }}

                className="mt-5 text-[16px] sm:text-[18px] text-gray-600 leading-relaxed max-w-[48ch]"

              >

                From fresh produce and bakery favourites to household essentials, shop your everyday list with Spargs.

              </motion.p>



              <motion.div

                variants={{

                  hidden: {},

                  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.2 } },

                }}

                className="mt-8 flex flex-wrap gap-3"

              >

                <motion.div

                  variants={{

                    hidden: shouldReduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.96 },

                    visible: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', ...spring.apple } },

                  }}

                  whileHover={{ scale: 1.02 }}

                  whileTap={{ scale: 0.98 }}

                >

                  <Link

                    href="/products"

                    className="inline-flex items-center gap-2 bg-primary text-white px-7 py-3.5 rounded-button font-semibold hover:bg-primary-dark transition-all shadow-sm duration-200 border border-transparent"

                  >

                    Shop Now <ArrowRight size={18} strokeWidth={2.5} />

                  </Link>

                </motion.div>

                <motion.div

                  variants={{

                    hidden: shouldReduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.96 },

                    visible: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', ...spring.apple, delay: 0.05 } },

                  }}

                  whileHover={{ scale: 1.02 }}

                  whileTap={{ scale: 0.98 }}

                >

                  <Link

                    href="/contact"

                    className="inline-flex items-center gap-2 bg-white/80 backdrop-blur-md border border-gray-200 text-gray-700 px-6 py-3.5 rounded-button font-semibold hover:bg-white hover:border-gray-300 transition-all shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)]"

                  >

                    <MapPin size={16} strokeWidth={2} />

                    Find a Store

                  </Link>

                </motion.div>

              </motion.div>



              <motion.div

                variants={{

                  hidden: shouldReduce ? { opacity: 0 } : { opacity: 0, y: 8, filter: 'blur(3px)' },

                  visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.4, ease: ease.apple, delay: 0.3 } },

                }}

                className="mt-8 flex items-center gap-5 text-[13px] text-gray-500"

              >

                <span className="inline-flex items-center gap-1.5">

                  <span className="w-5 h-5 rounded-full bg-green-50 border border-green-100 flex items-center justify-center">

                    <Shield size={12} className="text-green-600" strokeWidth={2.5} />

                  </span>

                  <span className="font-medium">Picked with care</span>

                </span>

                <span className="inline-flex items-center gap-1.5">

                  <span className="w-5 h-5 rounded-full bg-powder border border-border flex items-center justify-center">

                    <Star size={12} className="text-primary" strokeWidth={2.5} fill="currentColor" />

                  </span>

                  <span className="font-medium">Proudly serving Kokstad</span>

                </span>

              </motion.div>

            </motion.div>

          </div>

        </section>



        {(bannersLoading || banners.length > 0) && <motion.div

          initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(4px)' }}

          whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}

          viewport={{ once: true, margin: '-80px' }}

          transition={{ duration: 0.5, ease: ease.apple }}

          className="max-w-7xl mx-auto px-4 py-8"

        >

          {bannersLoading ? (

            <div className="w-full h-48 md:h-64 rounded-xl shimmer border border-gray-100" />

          ) : (

            <BannerCarousel banners={banners} />

          )}

        </motion.div>}



        <motion.section

          initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12 }}

          whileInView={{ opacity: 1, y: 0 }}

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

            className="flex items-center gap-3 w-full max-w-xl mx-auto px-5 py-3.5 rounded-button border border-gray-200/80 bg-white/90 backdrop-blur-sm hover:border-gray-300 hover:shadow-[0_2px_12px_rgba(0,0,0,0.06)] transition-all shadow-[0_1px_4px_rgba(0,0,0,0.04)] group"

          >

            <Search size={18} className="text-gray-400 group-focus-within:text-primary transition-colors shrink-0" strokeWidth={2} />

            <input

              type="text"

              value={searchValue}

              onChange={e => setSearchValue(e.target.value)}

              placeholder="Search groceries, fresh produce, household…"

              className="w-full text-[14px] bg-transparent outline-none placeholder:text-gray-400 text-gray-900"

            />

          </motion.form>



          <div className="mt-8">

            <div className="mb-4 flex items-end justify-between gap-4">

              <div>

                <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">Shop by aisle</h2>

                <p className="mt-1 text-sm text-slate-600">Find the everyday essentials and favourites you need.</p>

              </div>

              <Link href="/products" className="hidden shrink-0 text-sm font-semibold text-primary hover:text-primary-dark sm:inline-flex">Browse all products <span aria-hidden="true" className="ml-1">→</span></Link>

            </div>

            {categoriesLoading ? (

              <CategoryGridSkeleton />

            ) : (

              <CategoryGrid categories={aisles} />

            )}

          </div>

        </motion.section>



        {[{ title: 'Trending Now', query: trending }, { title: 'Most Bought', query: popular }, { title: 'New Arrivals', query: arrivals }].map(({ title, query }) =>

          query.isLoading || query.data?.length ? (

            <div key={title} className="mx-auto max-w-7xl px-4">

              <ProductCarousel title={title} products={query.data ?? []} href="/products" queryResult={query} />

            </div>

          ) : null

        )}



        <motion.section

          initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12 }}

          whileInView={{ opacity: 1, y: 0 }}

          viewport={{ once: true }}

          transition={{ duration: 0.4, ease: ease.apple }}

          className="max-w-7xl mx-auto px-4 py-8"

        >

          <div className="mb-4 flex items-end justify-between gap-4">

            <div>

              <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">More with Spargs</h2>

              <p className="mt-1 text-sm text-slate-600">Groceries, fuel and clothing from one local group.</p>

            </div>

            <Link href="/services" className="hidden shrink-0 text-sm font-semibold text-primary hover:text-primary-dark sm:inline-flex">All services <span aria-hidden="true" className="ml-1">→</span></Link>

          </div>

          <div className="grid gap-4 sm:grid-cols-3">

            {[

              { icon: ShoppingBag, title: 'Spargs Supermarket', description: 'Everyday groceries, fresh food and household essentials.', href: '/products' },

              { icon: Fuel, title: 'Fuel Forecourt', description: 'Petrol, diesel and paraffin prices at the Kokstad forecourt.', href: '/fuel' },

              { icon: Shirt, title: 'Nxiba Clothing', description: 'Clothing and local style from the Spargs group.', href: '/nxiba' },

            ].map(({ icon: Icon, title, description, href }) => (

              <Link

                key={title}

                href={href}

                className="group rounded-card border border-border bg-white p-5 shadow-sm transition-all hover:border-primary/30 hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)]"

              >

                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-powder text-primary transition-transform group-hover:scale-105"><Icon size={24} treatment="accent" motion="hover" /></span>

                <h3 className="mt-4 font-semibold text-foreground">{title}</h3>

                <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>

              </Link>

            ))}

          </div>

        </motion.section>



        <section className="max-w-7xl mx-auto px-4 py-16 sm:py-20">

          <motion.div initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(4px)' }} whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }} viewport={{ once: true }} transition={{ ease: ease.apple }} className="text-center max-w-[60ch] mx-auto mb-12">

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-900 text-white text-[11px] font-bold tracking-widest uppercase mb-4">Simple flow</span>

            <h2 className="font-display text-[26px] sm:text-[32px] font-bold tracking-tight leading-[1.1] mb-3">How it works</h2>

            <p className="text-[14px] text-gray-500 leading-relaxed">Three steps, zero hassle. From shelf to doorstep.</p>

          </motion.div>



          <div className="relative max-w-4xl mx-auto">

            <div className="hidden md:block absolute top-[48px] left-[12%] right-[12%] h-[1px] bg-gradient-to-r from-transparent via-gray-200 to-transparent" />

            <motion.div

              initial="hidden"

              whileInView="visible"

              viewport={{ once: true }}

              variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } } }}

              className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-6 relative"

            >

              {[

                { icon: ShoppingBag, title: 'Build your basket', desc: 'Browse the aisles and add your household favourites to one easy order.', accent: 'bg-gray-900', light: 'bg-gray-50' },

                { icon: ClipboardCheck, title: 'We pick your order', desc: 'Your Spargs team selects your groceries and packs them with care.', accent: 'bg-primary', light: 'bg-primary-light' },

                { icon: Bike, title: 'Choose delivery', desc: 'Arrange delivery or collection with your local store.', accent: 'bg-success', light: 'bg-green-50' },

              ].map((item, i) => (

                <motion.div

                  key={i}

                  variants={{

                    hidden: shouldReduce ? { opacity: 0 } : { opacity: 0, y: 20, filter: 'blur(6px)', scale: 0.96 },

                    visible: { opacity: 1, y: 0, filter: 'blur(0px)', scale: 1, transition: { type: 'spring', ...spring.apple } },

                  }}

                  className="relative text-center md:text-left group"

                >

                  <div className="relative">

                    <motion.div

                      initial={shouldReduce ? undefined : { scale: 0.8, rotate: -4 }}

                      whileInView={{ scale: 1, rotate: 0 }}

                      viewport={{ once: true }}

                      transition={{ type: 'spring', ...spring.appleBounce, delay: i * 0.08 + 0.2 }}

                      className={`w-12 h-12 rounded-button ${item.light} border border-gray-100 flex items-center justify-center mx-auto md:mx-0 mb-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)] group-hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-shadow`}

                    >

                      <item.icon className={i === 1 ? 'text-primary' : i === 2 ? 'text-success' : 'text-gray-900'} size={24} motion="hover" />

                    </motion.div>

                    <div className={`hidden md:flex absolute -top-1 -left-1 w-6 h-6 rounded-full ${item.accent} text-white text-[11px] font-bold items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.15)] border-2 border-white`}>{i + 1}</div>

                  </div>

                  <h3 className="font-display text-[16px] font-semibold tracking-tight mb-2">{item.title}</h3>

                  <p className="text-[13px] text-gray-500 leading-relaxed max-w-[32ch] mx-auto md:mx-0">{item.desc}</p>

                  {i < 2 && <div className="md:hidden w-px h-8 bg-gray-200 mx-auto my-4" />}

                </motion.div>

              ))}

            </motion.div>

          </div>

        </section>



        <motion.div initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 16, filter: 'blur(6px)' }} whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }} viewport={{ once: true }} transition={{ ease: ease.apple }}>

          <DownloadTheApp />

        </motion.div>



        <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.4 }}>

          <AirtimeTicker />

        </motion.div>



        <motion.div initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ ease: ease.apple }}>

          <CommunityBanner />

        </motion.div>

      </div>

    </>

  )

}



function HeroBackground() {

  const [imageFailed, setImageFailed] = useState(false)

  const shouldReduce = useReducedMotion()



  return (

    <div className="absolute inset-0" aria-hidden="true">

      {!imageFailed && (

        <motion.div

          initial={shouldReduce ? { opacity: 0 } : { opacity: 0, scale: 1.06, filter: 'blur(8px)' }}

          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}

          transition={{ duration: 1.2, ease: ease.apple }}

          className="absolute inset-0"

        >

          <Image

            src="/images/web-background/SpargsSupermaeketFrontEntrance.JPEG"

            alt=""

            fill

            priority

            sizes="100vw"

            aria-hidden="true"

            className="object-cover object-[68%_center] md:object-center"

            onError={() => setImageFailed(true)}

          />

        </motion.div>

      )}



      <div className="absolute inset-0 bg-gradient-to-r from-white/88 via-white/34 to-powder/10" />

      <div className="absolute inset-0 bg-gradient-to-t from-white/38 via-transparent to-powder/10" />



      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.3 }} className="absolute -top-32 right-0 w-[34rem] h-[34rem] rounded-full bg-primary/10 blur-3xl" />

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.5 }} className="absolute bottom-0 left-1/4 w-96 h-64 rounded-full bg-primary/10 blur-3xl" />



      <div className="absolute inset-0 bg-gradient-to-bl from-transparent via-transparent to-midnight/15" />

      <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-[0.04]" />

    </div>

  )

}

