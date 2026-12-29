'use client';



import Link from 'next/link';

import SafeImage from '@/components/SafeImage';

import { motion } from 'motion/react';

import { MapPin, Phone, Clock, ArrowRight } from '@/components/icons';



export default function StoreCard({ store }: { store: any }) {

  return (

    <motion.div

      initial={{ opacity: 0, y: 20 }}

      whileInView={{ opacity: 1, y: 0 }}

      viewport={{ once: true }}

      className="bg-white rounded-xl border border-border overflow-hidden shadow-sm hover:shadow-md transition-shadow cursor-pointer"

    >

      {store.image && (

        <div className="relative aspect-[2/1] bg-powder">

          <SafeImage

            src={store.image}

            alt={store.name}

            fill

            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"

            className="object-cover"

          />

        </div>

      )}

      <div className="p-5">

        <h3 className="font-display text-base sm:text-lg font-semibold mb-2 text-midnight">

          {store.name}

        </h3>

        <div className="flex flex-col gap-2 text-sm text-gray-600">

          <div className="flex items-center gap-2">

            <MapPin size={14} className="text-primary" />

            <span>{store.address}, {store.city}</span>

          </div>

          <div className="flex items-center gap-2">

            <Phone size={14} className="text-primary" />

            <span>{store.phone}</span>

          </div>

          {store.delivery_radius_km && (

            <div className="flex items-center gap-2">

              <Clock size={14} className="text-primary" />

              <span>{store.delivery_radius_km}km delivery radius</span>

            </div>

          )}

        </div>

        <div className="mt-4">

          <Link

            href={`/stores/${store.slug}`}

            className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-primary-dark transition-colors"

          >

            <ArrowRight className="size-4 mr-1" /> View details

          </Link>

        </div>

      </div>

    </motion.div>

  );

}
