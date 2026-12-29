'use client';



import { useEffect, useRef } from 'react';

import { usePathname } from 'next/navigation';

import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

import {

  useNavigationState,

  completeNavigation,

  startNavigation,

  getNavStatus,

} from '@/lib/navigation/transition-service';

import { ease } from '@/lib/motion/tokens';



export function NavigationProgress() {

  const { status, progress } = useNavigationState();

  const shouldReduceMotion = useReducedMotion();

  const pathname = usePathname();

  const prevPath = useRef(pathname);



  // Nothing in the tree settles the bar except a pathname change — the

  // moment the new route commits, sweep the bar to full and let it fade.

  useEffect(() => {

    if (prevPath.current === pathname) return;

    prevPath.current = pathname;

    completeNavigation();

  }, [pathname]);



  // NavLinks start the bar themselves, but most of the app (the whole admin

  // area included) navigates with plain <Link>s. Watch clicks on internal

  // anchors and history moves so every client navigation gets the bar.

  // Bubble phase on purpose: NavLink's React handler runs first and flips

  // the status to loading, so we skip its clicks instead of restarting.

  useEffect(() => {

    const startIfIdle = () => {

      if (getNavStatus() === 'loading') return;

      startNavigation();

    };



    const onClick = (e: MouseEvent) => {

      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const anchor = e.target instanceof Element ? e.target.closest('a[href]') : null;

      if (!(anchor instanceof HTMLAnchorElement)) return;

      if ((anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download')) return;

      if (anchor.getAttribute('rel') === 'external') return;

      const href = anchor.getAttribute('href');

      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;

      const url = new URL(anchor.href, window.location.href);

      if (url.origin !== window.location.origin) return;

      // Same-pathname clicks (nav active item, query-only filters) never

      // change the pathname, so the bar could never be settled.

      if (url.pathname === window.location.pathname) return;

      startIfIdle();

    };



    const onPopState = () => {

      // popstate fires after the URL updated; query/hash-only moves never

      // change the pathname the settling effect watches, so skip them.

      if (window.location.pathname === prevPath.current) return;

      startIfIdle();

    };



    document.addEventListener('click', onClick);

    window.addEventListener('popstate', onPopState);

    return () => {

      document.removeEventListener('click', onClick);

      window.removeEventListener('popstate', onPopState);

    };

  }, []);



  return (

    <AnimatePresence initial={false}>

      {(status === 'loading' || progress > 0) && (

        <motion.div

          key="progress-bar"

          initial={{ opacity: 0, y: -2, filter: 'blur(2px)' }}

          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}

          exit={{ opacity: 0, y: -2, filter: 'blur(2px)' }}

          transition={{ duration: shouldReduceMotion ? 0.1 : 0.25, ease: ease.apple }}

          className="fixed top-0 left-0 right-0 z-[60] h-[2.5px] bg-gradient-to-r from-primary via-[#C4510F] to-primary shadow-[0_0_12px_rgba(138,91,34,0.4)] origin-left"

          style={{

            scaleX: progress,

          }}

        />

      )}

    </AnimatePresence>

  );

}

