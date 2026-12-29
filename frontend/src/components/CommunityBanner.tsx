"use client";



import { motion } from "motion/react";

import Link from "next/link";

import { MapPin, Store } from "@/components/icons";

import { fadeUp } from "@/lib/motion/variants";



export function CommunityBanner() {

  return (

    <motion.section

      initial="hidden"

      whileInView="show"

      viewport={{ once: true, margin: "-80px" }}

      variants={fadeUp}

      className="py-16"

    >

      <div className="max-w-7xl mx-auto px-4">

        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-powder to-white p-8 text-center ring-1 ring-border md:p-12">

          <div

            className="absolute top-4 right-4 text-primary/10"

            aria-hidden="true"

          >

            <Store size={120} />

          </div>

          <div className="relative">

            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-6">

              <MapPin className="text-primary" size={32} />

            </div>

            <h2 className="text-2xl sm:text-3xl font-bold text-foreground font-sans">

              Your local Spargs

            </h2>

            <p className="mt-4 text-text-muted text-lg max-w-2xl mx-auto">

              Serving Kokstad and the Eastern Cape with the groceries, convenience and everyday services your household needs.

            </p>

            <Link

              href="/contact"

              className="inline-flex items-center gap-2 mt-8 bg-primary text-white px-6 py-3 rounded-lg font-medium hover:bg-primary-dark transition-colors"

            >

              Explore Spargs <span aria-hidden="true">→</span>

            </Link>

          </div>

        </div>

      </div>

    </motion.section>

  );

}

