'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

import { X } from '@/components/icons'
import { useDialogFocus } from '@/hooks/useDialogFocus'
import { trans } from '@/lib/motion/variants'
import { time } from '@/lib/motion/tokens'

interface MorphingModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  /** Shared layout ids. Omit either to disable that morph. */
  panelLayoutId?: string
  labelLayoutId?: string
  dialogId?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

/**
 * Admin dialog that morphs out of its trigger button with shared layout ids
 * (panel rect + title label), following motion-primitives' MorphingPopover.
 *
 * Content waits for the shell to start moving, then rises in; on close the
 * content fades out first, then the shell collapses back into the trigger and
 * the backdrop fades. All timing comes from the repo motion tokens, and
 * reduced motion skips the choreography entirely.
 */
export function MorphingModal({
  open,
  onClose,
  title,
  children,
  panelLayoutId,
  labelLayoutId,
  dialogId,
  size = 'md',
}: MorphingModalProps) {
  const shouldReduce = useReducedMotion()
  const panelRef = useRef<HTMLDivElement>(null)

  // On close we let the content fade out first, then release the shell so it
  // can collapse back into the trigger.
  const [render, setRender] = useState(open)
  const [contentVisible, setContentVisible] = useState(open)

  useDialogFocus({ open: render, onClose, panelRef })

  useEffect(() => {
    if (open) {
      setRender(true)
      setContentVisible(true)
      return
    }
    setContentVisible(false)
    if (shouldReduce) {
      setRender(false)
      return
    }
    if (!render) return
    const timeout = window.setTimeout(
      () => setRender(false),
      Math.round(time.fast * 1000),
    )
    return () => window.clearTimeout(timeout)
  }, [open, shouldReduce, render])

  const width =
    size === 'sm'
      ? 'max-w-sm'
      : size === 'lg'
        ? 'max-w-3xl'
        : size === 'xl'
          ? 'max-w-5xl'
          : 'max-w-md'

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {render && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 bg-black/40"
            initial={shouldReduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={
              shouldReduce
                ? undefined
                : {
                    opacity: 0,
                    transition: { duration: time.fast, delay: 0.25 },
                  }
            }
            transition={
              shouldReduce
                ? { duration: 0 }
                : { duration: time.fast, ease: 'easeOut' }
            }
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            id={dialogId}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            layoutId={shouldReduce ? undefined : panelLayoutId}
            className={`relative bg-white rounded-2xl shadow-xl w-full ${width} max-h-[90vh] overflow-y-auto outline-none`}
            // Start transparent so the first mounted frame (before projection
            // moves the panel onto the trigger) never flashes at full size.
            initial={shouldReduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={
              shouldReduce
                ? undefined
                : {
                    opacity: 0,
                    transition: { duration: 0.12, delay: 0.28 },
                  }
            }
            transition={
              shouldReduce
                ? { duration: 0 }
                : {
                    layout: trans.layout,
                    opacity: { duration: time.fast, ease: 'easeOut' },
                  }
            }
          >
            <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between gap-3">
              <motion.h2
                layoutId={shouldReduce ? undefined : labelLayoutId}
                transition={
                  shouldReduce ? { duration: 0 } : { layout: trans.layout }
                }
                className="font-semibold text-gray-900"
              >
                {title}
              </motion.h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="p-1.5 -m-1.5 text-gray-400 hover:text-gray-600 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5">
              <AnimatePresence>
                {contentVisible && (
                  <motion.div
                    key="content"
                    initial={
                      shouldReduce
                        ? false
                        : { opacity: 0, y: 8, filter: 'blur(2px)' }
                    }
                    animate={{
                      opacity: 1,
                      y: 0,
                      filter: 'blur(0px)',
                      transition: shouldReduce
                        ? { duration: 0 }
                        : { ...trans.enter, delay: 0.12 },
                    }}
                    exit={
                      shouldReduce
                        ? undefined
                        : {
                            opacity: 0,
                            y: 4,
                            filter: 'blur(2px)',
                            transition: trans.exit,
                          }
                    }
                  >
                    {children}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

interface MorphingModalTriggerProps {
  label: string
  onClick: () => void
  active?: boolean
  icon?: ReactNode
  panelLayoutId?: string
  labelLayoutId?: string
  controlsId?: string
  className?: string
}

/** Button whose rectangle and label morph into the matching MorphingModal. */
export function MorphingModalTrigger({
  label,
  onClick,
  active = false,
  icon,
  panelLayoutId,
  labelLayoutId,
  controlsId,
  className,
}: MorphingModalTriggerProps) {
  const shouldReduce = useReducedMotion()

  return (
    <motion.div
      layoutId={shouldReduce ? undefined : panelLayoutId}
      transition={shouldReduce ? { duration: 0 } : { layout: trans.layout }}
      className="inline-flex"
    >
      <button
        type="button"
        onClick={onClick}
        aria-expanded={active}
        aria-controls={controlsId}
        className={className}
      >
        {icon && (
          <motion.span
            aria-hidden="true"
            className="inline-flex"
            initial={false}
            animate={{
              opacity: active ? 0 : 1,
              scale: active ? 0.8 : 1,
            }}
            transition={shouldReduce ? { duration: 0 } : trans.micro}
          >
            {icon}
          </motion.span>
        )}
        <motion.span
          layoutId={shouldReduce ? undefined : labelLayoutId}
          transition={
            shouldReduce ? { duration: 0 } : { layout: trans.layout }
          }
          className="inline-block"
        >
          {label}
        </motion.span>
      </button>
    </motion.div>
  )
}
