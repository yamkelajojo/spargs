'use client';

import { usePathname } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartToast from '@/components/CartToast';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      {/* Entrance-only, CSS-driven page transition keyed by route. It replaces
          an AnimatePresence mode="wait" wrapper whose exit/enter handoff could
          leave the page body stuck invisible (opacity 0) after client-side
          navigation or going back. A CSS animation always ends visible. */}
      <main key={pathname} className="page-enter flex-1">
        {children}
      </main>
      <Footer />
      <CartToast />
    </div>
  );
}
