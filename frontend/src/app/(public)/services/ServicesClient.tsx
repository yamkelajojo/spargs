'use client'

import { motion } from 'motion/react'
import { Bike, HelpCircle, Store } from 'lucide-react'
import { fadeUp, stagger } from '@/lib/motion/variants'

const services = [
  {
    icon: Bike,
    title: 'Member Delivery',
    desc: "60-minute delivery for members within 10km of our stores in Durban, Johannesburg, Pretoria and Cape Town. Your allocation is packed by the store and brought to your door by a Rider.",
  },
  {
    icon: Store,
    title: 'In-Store Collection',
    desc: 'Place your allocation online and collect it from your nearest Canna Collective store during trading hours. Membership card and ID checked on collection.',
  },
  {
    icon: HelpCircle,
    title: 'Member Support',
    desc: 'Free membership with identity and age verification at registration (18+ only). Every allocation is recorded for the collective’s compliance register.',
  },
]

export default function ServicesClient() {
  return (
    <>
      <div>
        <section className="relative bg-gradient-to-br from-primary-light via-white to-white overflow-hidden">
          <div className="max-w-4xl mx-auto px-4 py-20 md:py-28 text-center">
            <motion.div initial="hidden" animate="show" variants={stagger}>
              <motion.h1 variants={fadeUp} className="font-display text-2xl sm:text-4xl md:text-5xl font-bold text-gray-900">
                How the Collective Works
              </motion.h1>
              <motion.p variants={fadeUp} className="mt-4 text-lg text-gray-500 max-w-2xl mx-auto leading-relaxed">
                Canna Collective is a private members&apos; collective for adults 18
                and over — cannabis edibles, drinks and oils, allocated to
                members and delivered by Rider.
              </motion.p>
            </motion.div>
          </div>
        </section>

        <section className="max-w-5xl mx-auto px-4 py-16">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
          >
            {services.map((s, i) => (
              <motion.div
                key={i}
                variants={fadeUp}
                className="bg-white rounded-xl border border-gray-100 p-8 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="w-14 h-14 bg-primary-light rounded-2xl flex items-center justify-center mb-5">
                  <s.icon className="text-primary" size={28} />
                </div>
                <h3 className="font-display text-base sm:text-xl font-semibold mb-3">{s.title}</h3>
                <p className="text-gray-500 leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </section>

        <section className="bg-gray-50 py-16">
          <div className="max-w-4xl mx-auto px-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center"
            >
              <h2 className="font-display text-lg sm:text-2xl font-bold mb-6">Members&apos; Access</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-left">
                <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                  <div className="flex items-center gap-3 mb-3">
                    <Bike size={24} className="text-primary" />
                    <h3 className="font-display font-semibold">Member Delivery</h3>
                  </div>
                  <p className="text-sm text-gray-500 leading-relaxed">
                    Order your allocation online and get it delivered by motorbike Rider. Free delivery within our service area. Members 18+ only.
                  </p>
                </div>
                <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                  <div className="flex items-center gap-3 mb-3">
                    <Store size={24} className="text-primary" />
                    <h3 className="font-display font-semibold">In-Store Collection</h3>
                  </div>
                  <p className="text-sm text-gray-500 leading-relaxed">
                    Collect your allocation from any Canna Collective store. Bring your membership card and ID — we verify every member at the counter.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      </div>
    </>
  )
}
