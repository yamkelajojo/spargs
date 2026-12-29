import Link from 'next/link';

import { SpargsLogo } from '@/components/brand/SpargsLogo';



export default function NotFound() {

  return (

    <div className="flex min-h-[80vh] flex-col items-center justify-center px-6 text-center">

      <SpargsLogo variant="primary-stacked" size={120} decorative />



      <h1

        className="mt-8 font-display text-[6rem] font-bold leading-none text-foreground"

      >

        404

      </h1>



      <p className="mt-3 max-w-sm text-lg text-foreground/70">

        Sorry, we couldn&apos;t find that page. It may have been moved or doesn&apos;t exist.

      </p>



      <Link

        href="/"

        className="mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 font-semibold text-surface transition-colors hover:bg-primary-dark"

      >

        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">

          <path

            d="M10 12L6 8l4-4"

            stroke="currentColor"

            strokeWidth="2"

            strokeLinecap="round"

            strokeLinejoin="round"

          />

        </svg>

        Go Home

      </Link>

    </div>

  );

}

