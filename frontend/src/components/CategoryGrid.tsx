'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'motion/react'
import SafeImage from '@/components/SafeImage'
import type { Category } from '@/types'
import { categoryImages } from '@/lib/category-images'
import { spring, ease } from '@/lib/motion/tokens'

interface Props {
  categories: Array<Category & { image?: string | null }>
}

export default function CategoryGrid({ categories }: Props) {
  const shouldReduce = useReducedMotion()

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-40px' }}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.04, delayChildren: 0.05 } },
      }}
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:gap-5 xl:grid-cols-5"
    >
      {categories.map((cat, idx) => {
        const image = cat.image || categoryImages[cat.slug] || null
        return (
          <motion.div
            key={cat.id}
            variants={{
              hidden: shouldReduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.94, filter: 'blur(6px)' },
              visible: { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', transition: { type: 'spring', ...spring.apple, delay: idx * 0.02 } },
            }}
            whileHover={shouldReduce ? undefined : { y: -4, scale: 1.02, transition: { type: 'spring', ...spring.snap } }}
            whileTap={{ scale: 0.97 }}
          >
            <Link
              href={`/products?category=${cat.slug}`}
              className="group block rounded-card border border-border/80 bg-white p-2.5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/25 hover:shadow-lg"
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-button bg-powder">
                <div className="absolute inset-0 z-10 bg-gradient-to-t from-midnight/25 via-transparent to-white/10" />
                {image ? (
                  <SafeImage
                    src={image}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                    className="object-contain p-3 opacity-95 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    {cat.icon ? (
                      <span className="text-4xl">{cat.icon}</span>
                    ) : (
                      <span className="font-medium text-sm text-midnight/60">{cat.name}</span>
                    )}
                  </div>
                )}
              </div>

              <div className="px-1 pb-1 pt-2.5">
                <p className="truncate text-sm font-semibold leading-5 tracking-tight text-foreground transition-colors group-hover:text-primary">
                  {cat.name}
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">Shop this aisle <span aria-hidden="true">→</span></p>
              </div>
            </Link>
          </motion.div>
        )
      })}
    </motion.div>
  )
}
