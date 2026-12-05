'use client'

import { PlaceholderImage } from '@/components/PlaceholderImage'
import { SERVICES } from '@/app/(public)/page' // Re-export or import directly
import Link from 'next/link'
import { motion, useReducedMotion } from 'motion/react'
import { ease } from '@/lib/motion/tokens'

export default function ServicesPage() {
  const shouldReduce = useReducedMotion()

  return (
    <section className="max-w-7xl mx-auto px-4 py-16">
      <motion.div
        initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(4px)' }}
        whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, ease: ease.apple }}
        className="text-center max-w-[60ch] mx-auto mb-16"
      >
        <h1 className="font-display text-[32px] sm:text-[44px] font-bold tracking-tight text-midnight leading-[1.1] mb-4">
          Spargs Services
        </h1>
        <p className="text-[16px] text-gray-600 leading-relaxed">
          From groceries and express convenience to Nxiba clothing and Spargs Fuel (Petrol, Diesel, Paraffin).
        </p>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        {SERVICES.map((svc) => (
          <motion.div
            key={svc.key}
            initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(4px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, ease: ease.apple }}
            className="group relative block h-64 rounded-card bg-paper border border-midnight/5 hover:border-orange-200 transition-all shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] overflow-hidden"
          >
            <Link href={svc.path} className="absolute inset-0" />
            <PlaceholderImage src={svc.placeholder} alt={svc.title} fill className="object-cover opacity-60 group-hover:opacity-100 transition-opacity" badge={false} />
            <div className="absolute inset-0 bg-gradient-to-t from-midnight/80 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4">
              <h3 className="text-[18px] font-bold text-white leading-tight">{svc.title}</h3>
              <p className="text-[12px] text-white/80 mt-1">{svc.desc}</p>
            </div>
            <div className="absolute top-4 right-4 p-2 rounded-full {svc.bg} {svc.color} transition-transform group-hover:scale-110">
              <svc.icon size={20} strokeWidth={2} />
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
