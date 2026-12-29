'use client'



import { useMemo } from 'react'

import { motion } from 'motion/react'

import StoreCard from '@/components/StoreCard'

import MapContainer, { KOKSTAD_CENTER } from '@/components/MapContainer'

import type { MapMarker } from '@/components/MapContainer'

import { useStores } from '@/lib/query'

import { escapeHtml } from '@/lib/escapeHtml'

import Link from 'next/link'



export default function StoresClient() {

  const { data: stores = [], isLoading: loading, error } = useStores()

  const fetchError = error ? "Couldn't load stores" : null



  const markers: MapMarker[] = useMemo(

    () =>

      stores.map(s => ({

        position: [s.latitude, s.longitude] as [number, number],

        popup: `<strong>${escapeHtml(s.name)}</strong><br/>${escapeHtml(s.address)}, ${escapeHtml(s.city)}`,

      })),

    [stores]

  )



  return (

    <>

      <div className="mx-auto max-w-6xl px-4 py-8">

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>

          <h2 className="font-display text-xl sm:text-2xl font-bold mb-2">Our stores</h2>

          <p className="text-gray-500 mb-8">Find your local Spargs in Kokstad and the Eastern Cape.</p>

        </motion.div>



        {stores.length > 0 && <motion.div

          initial={{ opacity: 0, y: 20 }}

          animate={{ opacity: 1, y: 0 }}

          transition={{ delay: 0.1 }}

          className="h-[400px] rounded-xl overflow-hidden border border-white/5 mb-12"

        >

          <MapContainer

            center={KOKSTAD_CENTER}

            zoom={14}

            markers={markers}

          />

        </motion.div>}



        {fetchError ? (

          <div className="text-center py-16 text-red-500">

            <p className="text-lg font-medium">{fetchError}</p>

            <p className="text-sm mt-1">Please contact us for store details in the meantime.</p>

            <Link href="/contact" className="mt-4 inline-flex text-sm font-semibold text-primary hover:text-primary-dark">Contact Spargs →</Link>

          </div>

        ) : loading ? (

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

            {Array.from({ length: 3 }).map((_, i) => (

              <div key={i} className="bg-gray-50 rounded-xl h-64 animate-pulse" />

            ))}

          </div>

        ) : (

          <motion.div

            initial="hidden"

            animate="show"

            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1 } } }}

            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"

          >

            {stores.map(store => (

              <StoreCard key={store.id} store={store} />

            ))}

            {stores.length === 0 && (

              <p className="col-span-full text-center py-12 text-gray-500">

                No stores to show yet — check back soon.

              </p>

            )}

          </motion.div>

        )}

      </div>

    </>

  )

}

