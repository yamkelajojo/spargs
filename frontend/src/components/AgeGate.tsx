'use client'

import { useEffect, useRef, useState } from 'react'
import { useDialogFocus } from '@/hooks/useDialogFocus'
import { BRAND } from '@/lib/brand'

interface AgeGateProps {
  /**
   * Where an under-18 visitor is sent if they decline. Injectable so the
   * behaviour is testable without navigating jsdom.
   */
  onLeave?: () => void
}

function leaveSite() {
  window.location.assign('https://www.google.com')
}

/**
 * First-visit age confirmation.
 *
 * Canna Collective is an adults-only membership platform, so the storefront
 * cannot be browsed until the visitor confirms they are 18+. The confirmation
 * is deliberately local-only and revocable: it is not an account check, it is
 * the front door. Registration still validates a real date of birth on the
 * server, so clearing localStorage cannot create a member.
 *
 * Escape does not dismiss the gate: there is no "close" state, only "enter" or
 * "leave". Focus is trapped and body scroll is locked while it is open.
 */
export function AgeGate({ onLeave }: AgeGateProps) {
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let verified = false
    try {
      verified = window.localStorage.getItem(BRAND.ageStorageKey) === 'true'
    } catch {
      // Storage can be unavailable (private mode, blocked cookies). Failing
      // closed is safer than letting an unconfirmed visitor through.
      verified = false
    }
    if (!verified) setOpen(true)
  }, [])

  useDialogFocus({
    open,
    // Escape is intentionally a no-op: closing without a choice would defeat
    // the gate. The two visible buttons are the only exits.
    onClose: () => {},
    panelRef,
    initialFocusRef: confirmRef,
  })

  if (!open) return null

  function confirm() {
    try {
      window.localStorage.setItem(BRAND.ageStorageKey, 'true')
    } catch {
      // If storage fails the gate will return next visit, which is the safe
      // fallback. Do not block a consenting adult on a storage error.
    }
    setOpen(false)
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-ink/70 p-4 backdrop-blur-md">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="age-gate-title"
        aria-describedby="age-gate-description"
        tabIndex={-1}
        className="w-full max-w-md overflow-hidden rounded-3xl border border-forest/15 bg-canvas shadow-2xl outline-none"
      >
        <div className="relative bg-forest px-8 pb-8 pt-9 text-canvas">
          <div className="flex items-center gap-3">
            <span className="inline-block h-8 w-1 rounded-full bg-bronze" aria-hidden="true" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-canvas/70">
              Private members&apos; collective
            </p>
          </div>
          <h2 id="age-gate-title" className="mt-4 font-display text-3xl leading-tight">
            {BRAND.name}
          </h2>
          <p className="mt-1 text-sm text-canvas/70">Durban · Members only</p>
        </div>

        <div className="px-8 py-7">
          <p id="age-gate-description" className="text-[15px] leading-relaxed text-foreground">
            You must be {BRAND.minimumAge} or older to enter. Our collective is for adults, and
            every member&apos;s age is verified when they join.
          </p>

          <div className="mt-6 space-y-3">
            <button
              ref={confirmRef}
              type="button"
              onClick={confirm}
              className="w-full rounded-full bg-forest px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-forest-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              I am {BRAND.minimumAge} or older — enter
            </button>
            <button
              type="button"
              onClick={onLeave ?? leaveSite}
              className="w-full rounded-full border border-border bg-transparent px-6 py-3 text-sm font-medium text-moss transition-colors hover:border-moss hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              I am under {BRAND.minimumAge} — leave
            </button>
          </div>

          <p className="mt-6 text-xs leading-relaxed text-moss">
            By entering you confirm you are {BRAND.minimumAge} or older and accept our membership
            terms. We never sell to minors.
          </p>
        </div>
      </div>
    </div>
  )
}
