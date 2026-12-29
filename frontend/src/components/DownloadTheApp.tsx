import Image from 'next/image'

import Link from 'next/link'

import { motion } from 'motion/react'

import type { ReactNode } from 'react'

import {

  ArrowRight,

  Heart,

  Home,

  LayoutDashboard,

  MapPin,

  Search,

  ShoppingCart,

  Store,

  Tag,

  User,

  type IconComponent,

} from '@/components/icons'

import AppStoreLinks from '@/components/AppStoreLinks'

import { SpargsLogo } from '@/components/brand/SpargsLogo'



/**

 * The phone preview mirrors the mobile app's HomeScreen, so it is drawn with

 * the app's own design tokens (mobile/src/theme/colors.ts), light palette.

 * The one substitution is type: Spargs ink instead of the warm-black the app

 * still carries from its previous theme. The web brand guard rejects those

 * warm-black hexes, and ink is the brand-correct colour anyway.

 */

const app = {

  background: '#F8FAFC',

  surface: '#DDEAF6',

  elevated: '#FFFFFF',

  border: '#B9CDE0',

  text: '#0A1628',

  textSecondary: '#233A54',

  textTertiary: '#33465C',

  textDisabled: '#52647A',

  primary: '#00468B',

  ink: '#0A1628',

} as const



/**

 * The preview is laid out against a 320px-wide reference and every length is

 * emitted in container units, so the whole phone (bezel, island, type, cards)

 * scales together with the column instead of breaking below 320px.

 */

const REFERENCE_WIDTH = 320

const cq = (value: number) => `${(value / (REFERENCE_WIDTH / 100)).toFixed(3)}cqw`



export function DownloadTheApp() {

  return (

    <motion.section

      initial={{ opacity: 0, y: 20 }}

      whileInView={{ opacity: 1, y: 0 }}

      viewport={{ once: true, margin: '-80px' }}

      transition={{ duration: 0.55 }}

      className="relative isolate overflow-hidden bg-midnight py-16 text-white sm:py-20"

    >

      <div aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 hidden w-[44%] border-l border-white/5 bg-[#17251D] lg:block" />

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_0.85fr] lg:gap-16 lg:px-8">

        <div className="max-w-xl">

          <h2 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-[42px]">

            Your Spargs shop,

            <br />

            in your pocket.

          </h2>

          <p className="mt-4 max-w-[48ch] text-base leading-relaxed text-white/75">

            Browse the everyday range from your phone and get your Kokstad order ready whenever it suits you.

          </p>

          <AppStoreLinks className="mt-7" />

          <Link

            href="/products"

            className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-white/80 transition-colors hover:text-white"

          >

            Or shop online <ArrowRight size={16} aria-hidden="true" />

          </Link>

        </div>



        <div className="flex justify-center lg:justify-end">

          <div

            role="img"

            aria-label="Spargs app preview with Kokstad shopping"

            className="relative w-full max-w-[320px] select-none"

            style={{ containerType: 'inline-size' }}

          >

            <div aria-hidden="true" className="absolute inset-x-8 bottom-2 h-6 rounded-full bg-black/40 blur-xl" />

            <PhoneFrame>

              <AppHomeScreen />

            </PhoneFrame>

          </div>

        </div>

      </div>

    </motion.section>

  )

}



/**

 * iPhone 17 hardware: 149.6 × 71.5 × 7.95 mm body, 6.3-inch 2622 × 1206

 * display. The screen inset is the real bezel: a 66.59mm-wide display inside

 * the 71.5mm body (2622/460 ppi).

 */

function PhoneFrame({ children }: { children: ReactNode }) {

  const button = 'linear-gradient(180deg, #3A403B, #171A18)'



  return (

    <div

      className="relative mx-auto"

      style={{

        width: '100%',

        aspectRatio: '71.5 / 149.6',

        borderRadius: cq(47),

        padding: cq(3),

        background:

          'linear-gradient(150deg, #4A514C 0%, #20241F 16%, #0C0F0D 52%, #313632 80%, #0A0C0B 100%)',

        boxShadow: `0 ${cq(26)} ${cq(60)} rgba(0,0,0,0.42)`,

      }}

    >

      <span aria-hidden="true" style={{ position: 'absolute', left: cq(-1.6), top: cq(112), width: cq(2.4), height: cq(24), borderRadius: cq(2), background: button }} />

      <span aria-hidden="true" style={{ position: 'absolute', left: cq(-1.6), top: cq(158), width: cq(2.4), height: cq(38), borderRadius: cq(2), background: button }} />

      <span aria-hidden="true" style={{ position: 'absolute', left: cq(-1.6), top: cq(204), width: cq(2.4), height: cq(38), borderRadius: cq(2), background: button }} />

      <span aria-hidden="true" style={{ position: 'absolute', right: cq(-1.6), top: cq(178), width: cq(2.4), height: cq(56), borderRadius: cq(2), background: button }} />

      <span

        aria-hidden="true"

        style={{

          position: 'absolute',

          inset: cq(2),

          borderRadius: cq(45),

          border: `${cq(0.7)} solid rgba(255,255,255,0.10)`,

          pointerEvents: 'none',

        }}

      />

      <div

        className="relative overflow-hidden"

        style={{

          position: 'absolute',

          inset: '1.6% 3.43%',

          borderRadius: cq(36),

          background: app.background,

          color: app.text,

        }}

      >

        {children}

      </div>

    </div>

  )

}



/** HomeScreen: hero header, banner carousel, product rails and the 5-tab bar. */

function AppHomeScreen() {

  return (

    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', height: '100%', background: app.background }}>

      <div style={{ flex: 1, overflow: 'hidden' }}>

        {/* Hero gradient header */}

        <div

          style={{

            paddingTop: cq(41),

            paddingBottom: cq(6),

            background: `linear-gradient(150deg, rgba(0,70,139,0.10) 0%, rgba(0,70,139,0.025) 45%, ${app.background} 100%)`,

          }}

        >

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `0 ${cq(12)}` }}>

            <SpargsLogo variant="horizontal-compact" size={88} decorative />

            <div style={{ display: 'flex', alignItems: 'center', gap: cq(6) }}>

              <span

                style={{

                  maxWidth: cq(56),

                  overflow: 'hidden',

                  textOverflow: 'ellipsis',

                  whiteSpace: 'nowrap',

                  fontSize: cq(8),

                  fontWeight: 500,

                  color: app.textTertiary,

                }}

              >

                Kokstad

              </span>

              <HeaderButton>

                <AppIcon icon={MapPin} size={15} color={app.textSecondary} />

              </HeaderButton>

              <HeaderButton>

                <AppIcon icon={Search} size={16} color={app.textSecondary} />

              </HeaderButton>

            </div>

          </div>

        </div>



        {/* Banner carousel */}

        <div

          style={{

            margin: `${cq(2)} ${cq(12)} 0`,

            borderRadius: cq(11),

            minHeight: cq(85),

            position: 'relative',

            overflow: 'hidden',

            padding: `${cq(10)} ${cq(12)}`,

            background: 'linear-gradient(135deg, #0A1628 0%, #06101E 100%)',

            border: '1px solid rgba(255,255,255,0.10)',

            display: 'flex',

            flexDirection: 'column',

            justifyContent: 'center',

            alignItems: 'flex-start',

          }}

        >

          <span aria-hidden="true" style={{ position: 'absolute', right: cq(-18), top: cq(-18), width: cq(90), height: cq(90), borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,70,139,0.55) 0%, rgba(0,70,139,0) 70%)' }} />

          <span aria-hidden="true" style={{ position: 'absolute', right: cq(28), bottom: cq(-26), width: cq(72), height: cq(72), borderRadius: '50%', border: `${cq(10)} solid rgba(0,70,139,0.10)` }} />

          <span style={{ position: 'relative', fontSize: cq(8.5), fontWeight: 500, letterSpacing: cq(0.3), color: 'rgba(255,255,255,0.85)' }}>KOKSTAD WEEKLY</span>

          <span style={{ position: 'relative', fontSize: cq(17), fontWeight: 700, lineHeight: 1.08, letterSpacing: cq(-0.3), color: '#fff' }}>

            Fresh deals,

            <br />

            every week.

          </span>

          <span style={{ position: 'relative', marginTop: cq(4), borderRadius: 999, border: '1px solid rgba(255,255,255,0.20)', background: 'rgba(255,255,255,0.18)', padding: `${cq(3)} ${cq(9)}`, fontSize: cq(7.5), fontWeight: 600, color: '#fff' }}>Shop specials</span>

        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: cq(4), marginTop: cq(6) }}>

          <span style={{ width: cq(15), height: cq(4.5), borderRadius: 999, background: app.primary }} />

          <span style={{ width: cq(4.5), height: cq(4.5), borderRadius: 999, background: app.border, opacity: 0.45 }} />

          <span style={{ width: cq(4.5), height: cq(4.5), borderRadius: 999, background: app.border, opacity: 0.45 }} />

        </div>



        {/* Best Deals rail */}

        <AppSectionHeader

          title="Best Deals"

          icon={<AppIcon icon={Tag} size={11} color={app.primary} />}

          trailing={<span style={{ fontSize: cq(8), fontWeight: 600, color: app.primary }}>View all</span>}

        />

        <div style={{ display: 'flex', gap: cq(6), padding: `0 ${cq(12)}`, overflow: 'hidden' }}>

          <AppProductCard

            image="/images/products/fruits-vegetables/bananas-1-2kg.webp"

            name="Bananas 1.2kg"

            price="R 24.99"

            badge="20% OFF"

          />

          <AppProductCard

            image="/images/products/bakery/sunbake-white-bread-700g.webp"

            name="Sunbake White Bread 700g"

            price="R 18.49"

          />

        </div>



        {/* Category cards */}

        <AppSectionHeader title="Shop by category" icon={<AppIcon icon={Store} size={11} color={app.primary} />} />

        <div style={{ display: 'flex', gap: cq(6), padding: `0 ${cq(12)}`, overflow: 'hidden' }}>

          {[

            ['Fresh', '/images/products/fruits-vegetables/bananas-1-2kg.webp'],

            ['Bakery', '/images/products/bakery/albany-superior-brown-bread-700g.webp'],

            ['Pantry', '/images/products/pantry-staples/health-connection-wholefoods-almond-flour-300g.webp'],

          ].map(([label, image]) => (

            <div key={label} style={{ flexShrink: 0, width: cq(72), height: cq(96), borderRadius: cq(9), overflow: 'hidden',

              background: `linear-gradient(to top, rgba(0,43,92,0.94), transparent 65%), url("${image}") center / cover`,

              display: 'flex', alignItems: 'flex-end', padding: cq(6), color: '#FFFFFF', fontSize: cq(9), fontWeight: 700 }}>

              {label}

            </div>

          ))}

        </div>



        {/* Trending rail peeking above the tab bar, exactly like a scrollable home */}

        <AppSectionHeader title="Trending Now" icon={<AppIcon icon={Tag} size={11} color={app.primary} />} />

        <div style={{ display: 'flex', gap: cq(6), padding: `0 ${cq(12)}`, overflow: 'hidden' }}>

          <AppProductCard

            image="/images/products/bakery/sasko-premium-slices-white-bread-700g.webp"

            name="Sasko Premium White Bread 700g"

            price="R 19.99"

          />

          <AppProductCard

            image="/images/products/frozen-foods/grain-field-chickens-frozen-whole-chicken-in-brine-with-giblets.webp"

            name="Grain Field Whole Chicken"

            price="R 89.99"

            badge="12% OFF"

          />

        </div>

      </div>



      <AppTabBar />

      <AppStatusBar />

    </div>

  )

}



function HeaderButton({ children }: { children: ReactNode }) {

  return (

    <span

      style={{

        width: cq(33),

        height: cq(33),

        borderRadius: 999,

        background: app.surface,

        border: `1px solid ${app.border}`,

        display: 'inline-flex',

        alignItems: 'center',

        justifyContent: 'center',

      }}

    >

      {children}

    </span>

  )

}



function AppSectionHeader({ title, icon, trailing }: { title: string; icon: ReactNode; trailing?: ReactNode }) {

  return (

    <div style={{ display: 'flex', alignItems: 'center', gap: cq(7), padding: `0 ${cq(12)}`, margin: `${cq(12)} 0 ${cq(10)}` }}>

      <span

        style={{

          width: cq(21),

          height: cq(21),

          borderRadius: 999,

          background: app.elevated,

          border: `1px solid ${app.border}`,

          display: 'inline-flex',

          alignItems: 'center',

          justifyContent: 'center',

          flexShrink: 0,

        }}

      >

        {icon}

      </span>

      <span style={{ fontSize: cq(15), fontWeight: 700, letterSpacing: cq(-0.3), color: app.text }}>{title}</span>

      <span style={{ flex: 1 }} />

      {trailing}

    </div>

  )

}



function AppProductCard({ image, name, price, badge }: { image: string; name: string; price: string; badge?: string }) {

  return (

    <div

      style={{

        width: cq(134),

        height: cq(205),

        flexShrink: 0,

        borderRadius: cq(12),

        background: app.surface,

        border: `1px solid ${app.border}`,

        padding: cq(12),

        display: 'flex',

        flexDirection: 'column',

        gap: cq(9),

      }}

    >

      <div

        style={{

          height: cq(100),

          borderRadius: cq(15),

          background: 'rgba(255,255,255,0.9)',

          position: 'relative',

          display: 'flex',

          alignItems: 'center',

          justifyContent: 'center',

          overflow: 'hidden',

        }}

      >

        {badge ? (

          <span

            style={{

              position: 'absolute',

              top: cq(6),

              left: cq(6),

              borderRadius: 999,

              background: app.ink,

              color: '#fff',

              padding: `${cq(2)} ${cq(7)}`,

              fontSize: cq(7.5),

              fontWeight: 700,

              letterSpacing: cq(0.3),

            }}

          >

            {badge}

          </span>

        ) : null}

        <span style={{ position: 'absolute', top: cq(6), right: cq(6) }}>

          <AppIcon icon={Heart} size={10} color={app.textTertiary} />

        </span>

        <span

          style={{

            width: cq(71),

            height: cq(71),

            borderRadius: '50%',

            background: 'rgba(10,22,40,0.05)',

            display: 'inline-flex',

            alignItems: 'center',

            justifyContent: 'center',

          }}

        >

          <Image

            src={image}

            alt=""

            width={65}

            height={65}

            style={{ width: cq(65), height: cq(65), objectFit: 'contain', transform: 'rotate(-12deg)' }}

          />

        </span>

      </div>



      <span style={{ height: cq(30), overflow: 'hidden', fontSize: cq(12.5), lineHeight: 1.15, fontWeight: 600, letterSpacing: cq(-0.3), color: app.text }}>{name}</span>

      <span style={{ fontSize: cq(9), color: app.textSecondary }}>{price} / each</span>

      <span

        style={{

          marginTop: 'auto',

          alignSelf: 'flex-start',

          display: 'inline-flex',

          alignItems: 'center',

          justifyContent: 'center',

          height: cq(23),

          minWidth: cq(52),

          borderRadius: 999,

          background: app.primary,

          color: app.ink,

          fontSize: cq(8.5),

          fontWeight: 700,

          letterSpacing: cq(0.3),

          textTransform: 'uppercase',

        }}

      >

        Add +

      </span>

    </div>

  )

}



/** AnimatedTabBar: sliding orange indicator, five tabs, cart badge, home indicator. */

function AppTabBar() {

  const tabs: { label: string; Icon: IconComponent; active?: boolean; badge?: number }[] = [

    { label: 'Home', Icon: Home, active: true },

    { label: 'Browse', Icon: LayoutDashboard },

    { label: 'Saved', Icon: Heart },

    { label: 'Cart', Icon: ShoppingCart, badge: 2 },

    { label: 'Account', Icon: User },

  ]



  return (

    <div

      style={{

        flexShrink: 0,

        position: 'relative',

        background: app.elevated,

        borderTop: `0.5px solid ${app.border}`,

      }}

    >

      <span aria-hidden="true" style={{ position: 'absolute', top: 0, left: 0, width: '20%', height: cq(2.5), borderRadius: cq(1.25), background: app.primary, boxShadow: `0 0 ${cq(6)} rgba(0,70,139,0.4)` }} />

      <div style={{ display: 'flex', alignItems: 'center', height: cq(46) }}>

        {tabs.map(({ label, Icon, active, badge }) => (

          <span key={label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: cq(2) }}>

            <span style={{ position: 'relative', display: 'inline-flex' }}>

              <AppIcon icon={Icon} size={17} color={active ? app.primary : app.textDisabled} />

              {badge ? (

                <span

                  style={{

                    position: 'absolute',

                    top: cq(-3),

                    right: cq(-6),

                    minWidth: cq(10),

                    height: cq(10),

                    borderRadius: 999,

                    background: app.primary,

                    color: app.ink,

                    fontSize: cq(6.5),

                    fontWeight: 700,

                    display: 'inline-flex',

                    alignItems: 'center',

                    justifyContent: 'center',

                    padding: `0 ${cq(2)}`,

                  }}

                >

                  {badge}

                </span>

              ) : null}

            </span>

            <span style={{ fontSize: cq(7.5), fontWeight: active ? 600 : 500, letterSpacing: cq(0.2), color: active ? app.primary : app.textDisabled }}>{label}</span>

          </span>

        ))}

      </div>

      <div style={{ display: 'flex', justifyContent: 'center', paddingBottom: cq(8) }}>

        <span style={{ width: cq(100), height: cq(4), borderRadius: 999, background: '#1A1A18' }} />

      </div>

    </div>

  )

}



/** iOS status bar: time, Dynamic Island, signal, Wi-Fi, battery. */

function AppStatusBar() {

  return (

    <div

      style={{

        position: 'absolute',

        top: 0,

        left: 0,

        right: 0,

        zIndex: 30,

        height: cq(41),

        display: 'flex',

        alignItems: 'flex-start',

        justifyContent: 'space-between',

        padding: `${cq(9)} ${cq(22)} 0`,

        color: app.text,

        pointerEvents: 'none',

      }}

    >

      <span style={{ fontSize: cq(13), fontWeight: 600, letterSpacing: cq(0.1) }}>9:41</span>

      <span aria-hidden="true" style={{ position: 'absolute', top: cq(9), left: '50%', transform: 'translateX(-50%)', width: cq(94), height: cq(27), borderRadius: 999, background: '#000' }} />

      <span style={{ display: 'inline-flex', alignItems: 'center', gap: cq(5) }}>

        <svg viewBox="0 0 15 10" style={{ width: cq(15), height: cq(10) }} fill="currentColor" aria-hidden="true">

          <rect x="0" y="6" width="2.5" height="4" rx="0.6" />

          <rect x="4" y="4" width="2.5" height="6" rx="0.6" />

          <rect x="8" y="2" width="2.5" height="8" rx="0.6" />

          <rect x="12" y="0" width="2.5" height="10" rx="0.6" />

        </svg>

        <svg viewBox="0 0 13 10" style={{ width: cq(13), height: cq(10) }} fill="currentColor" aria-hidden="true">

          <path d="M6.5 1.2c2.3 0 4.4.9 6 2.4L11.2 5.1a7 7 0 0 0-9.4 0L.5 3.6a8.7 8.7 0 0 1 6-2.4Zm0 3.4c1.3 0 2.5.5 3.4 1.3L8.6 7.4a3 3 0 0 0-4.2 0L3.1 5.9A5 5 0 0 1 6.5 4.6Zm0 3.4c.5 0 1 .2 1.3.5L6.5 10 5.2 8.5c.3-.3.8-.5 1.3-.5Z" />

        </svg>

        <svg viewBox="0 0 19 10" style={{ width: cq(19), height: cq(10) }} fill="none" aria-hidden="true">

          <rect x="0.5" y="0.5" width="15" height="9" rx="2.4" stroke="currentColor" opacity="0.45" />

          <rect x="2" y="2" width="12" height="6" rx="1.4" fill="currentColor" />

          <path d="M17 3.4v3.2a2 2 0 0 0 0-3.2Z" fill="currentColor" opacity="0.45" />

        </svg>

      </span>

    </div>

  )

}



/** Renders an app icon at the preview's scale (Phosphor sizes are fixed px). */

function AppIcon({ icon: Icon, size, color }: { icon: IconComponent; size: number; color: string }) {

  return <Icon size={size} color={color} style={{ width: cq(size), height: cq(size) }} />

}

