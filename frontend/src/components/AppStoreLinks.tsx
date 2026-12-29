import Image from 'next/image'



const stores = [

  {

    label: 'App Store',

    caption: 'Download on the',

    href: 'https://apps.apple.com/app/spargs',

    logo: '/images/logos/apple-app-store-logo.png',

  },

  {

    label: 'Google Play',

    caption: 'Get it on',

    href: 'https://play.google.com/store/apps/details?id=za.co.spargs.mobile',

    logo: '/images/logos/google-play-store-logo.png',

  },

]



export default function AppStoreLinks({ className = '' }: { className?: string }) {

  return (

    <div className={`flex flex-wrap gap-2.5 ${className}`.trim()}>

      {stores.map((store) => (

        <a

          key={store.label}

          href={store.href}

          target="_blank"

          rel="noopener noreferrer"

          aria-label={store.label}

          className="inline-flex min-h-12 min-w-[136px] items-center gap-2.5 rounded-xl border border-white/10 bg-[#111713] px-3.5 text-left text-white transition-colors hover:border-white/30 hover:bg-[#1A221D] focus-visible:outline-white"

        >

          <Image

            src={store.logo}

            alt=""

            width={24}

            height={24}

            className="h-6 w-6 shrink-0 object-contain"

          />

          <span className="flex flex-col leading-none">

            <span className="text-[9px] text-white/65">{store.caption}</span>

            <span className="mt-1 text-[13px] font-semibold">{store.label}</span>

          </span>

        </a>

      ))}

    </div>

  )

}

