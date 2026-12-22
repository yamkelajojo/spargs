'use client'

/**
 * Animated modal, adapted from motion-primitives' Dialog
 * (https://github.com/ibelick/motion-primitives, MIT) to this codebase:
 * motion.dev for the transitions, a native <dialog> for focus trapping and
 * Escape handling, and this app's own tokens/icons instead of its deps.
 */

import {
  AnimatePresence,
  motion,
  type Transition,
  type Variants,
} from 'motion/react'
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { X } from '@/components/icons'
import { cn } from '@/lib/cn'

const ModalContext = createContext<{
  isOpen: boolean
  setIsOpen: (open: boolean) => void
  dialogRef: React.RefObject<HTMLDialogElement | null>
  variants: Variants
  transition?: Transition
  ids: { dialog: string; title: string; description: string }
  onAnimationComplete: (definition: string) => void
  handleTrigger: () => void
} | null>(null)

const defaultVariants: Variants = {
  initial: { opacity: 0, scale: 0.96, y: 8 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.97, y: 6 },
}

const defaultTransition: Transition = { ease: 'easeOut', duration: 0.2 }

export type ModalProps = {
  children: React.ReactNode
  variants?: Variants
  transition?: Transition
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  open?: boolean
}

function Modal({
  children,
  variants = defaultVariants,
  transition = defaultTransition,
  defaultOpen,
  onOpenChange,
  open,
}: ModalProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen || false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const isOpen = open !== undefined ? open : uncontrolledOpen

  const setIsOpen = useCallback(
    (value: boolean) => {
      setUncontrolledOpen(value)
      onOpenChange?.(value)
    },
    [onOpenChange],
  )

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen) {
      const prev = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = prev
      }
    }
  }, [isOpen])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleCancel = (e: Event) => {
      e.preventDefault()
      if (isOpen) setIsOpen(false)
    }

    dialog.addEventListener('cancel', handleCancel)
    return () => dialog.removeEventListener('cancel', handleCancel)
  }, [isOpen, setIsOpen])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || dialog.open === isOpen) return
    if (isOpen) {
      if (typeof dialog.showModal === 'function') dialog.showModal()
      else dialog.setAttribute('open', '')
    } else if (typeof dialog.close === 'function') {
      dialog.close()
    } else {
      dialog.removeAttribute('open')
    }
  }, [isOpen])

  const onAnimationComplete = (definition: string) => {
    if (definition === 'exit' && !isOpen) {
      const dialog = dialogRef.current
      if (dialog?.open) dialog.close()
    }
  }

  const baseId = useId()
  const ids = {
    dialog: `modal-${baseId}`,
    title: `modal-title-${baseId}`,
    description: `modal-description-${baseId}`,
  }

  return (
    <ModalContext.Provider
      value={{
        isOpen,
        setIsOpen,
        dialogRef,
        variants,
        transition,
        ids,
        onAnimationComplete,
        handleTrigger: () => setIsOpen(true),
      }}
    >
      {children}
    </ModalContext.Provider>
  )
}

export type ModalTriggerProps = {
  children: React.ReactNode
  className?: string
}

function ModalTrigger({ children, className }: ModalTriggerProps) {
  const context = useContext(ModalContext)
  if (!context) throw new Error('ModalTrigger must be used within Modal')

  return (
    <button type="button" onClick={context.handleTrigger} className={className}>
      {children}
    </button>
  )
}

function ModalPortal({
  children,
  container,
}: {
  children: React.ReactNode
  container?: HTMLElement | null
}) {
  const [mounted, setMounted] = useState(false)
  const target = container ?? (typeof document !== 'undefined' ? document.body : null)

  useEffect(() => {
    setMounted(true)
    return () => setMounted(false)
  }, [])

  if (!mounted || !target) return null
  return createPortal(children, target)
}

export type ModalContentProps = {
  children: React.ReactNode
  className?: string
  container?: HTMLElement
}

function ModalContent({ children, className, container }: ModalContentProps) {
  const context = useContext(ModalContext)
  if (!context) throw new Error('ModalContent must be used within Modal')
  const { isOpen, setIsOpen, dialogRef, variants, transition, ids, onAnimationComplete } = context

  const content = (
    <AnimatePresence mode="wait">
      {isOpen && (
        <motion.dialog
          key={ids.dialog}
          ref={dialogRef}
          id={ids.dialog}
          aria-labelledby={ids.title}
          aria-describedby={ids.description}
          aria-modal="true"
          role="dialog"
          onClick={(e) => {
            if (e.target === dialogRef.current) setIsOpen(false)
          }}
          initial="initial"
          animate="animate"
          exit="exit"
          variants={variants}
          transition={transition}
          onAnimationComplete={onAnimationComplete}
          className={cn(
            'fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transform rounded-2xl border border-gray-100 bg-white p-0 shadow-xl m-0',
            'backdrop:bg-black/50 backdrop:backdrop-blur-sm',
            'open:flex open:flex-col max-w-[calc(100vw-2rem)]',
            className,
          )}
        >
          <div className="w-full min-h-0">{children}</div>
        </motion.dialog>
      )}
    </AnimatePresence>
  )

  return <ModalPortal container={container}>{content}</ModalPortal>
}

function ModalHeader({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('flex flex-col space-y-1.5', className)}>{children}</div>
}

function ModalTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  const context = useContext(ModalContext)
  if (!context) throw new Error('ModalTitle must be used within Modal')
  return (
    <h2 id={context.ids.title} className={cn('text-base font-semibold', className)}>
      {children}
    </h2>
  )
}

function ModalDescription({ children, className }: { children: React.ReactNode; className?: string }) {
  const context = useContext(ModalContext)
  if (!context) throw new Error('ModalDescription must be used within Modal')
  return (
    <p id={context.ids.description} className={cn('text-sm text-gray-500', className)}>
      {children}
    </p>
  )
}

function ModalClose({ className, children, disabled }: { className?: string; children?: React.ReactNode; disabled?: boolean }) {
  const context = useContext(ModalContext)
  if (!context) throw new Error('ModalClose must be used within Modal')
  return (
    <button
      onClick={() => context.setIsOpen(false)}
      type="button"
      aria-label="Close dialog"
      className={cn(
        'absolute top-4 right-4 rounded-md p-1 text-gray-400 transition-colors hover:text-gray-700',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:pointer-events-none',
        className,
      )}
      disabled={disabled}
    >
      {children || <X size={16} />}
      <span className="sr-only">Close</span>
    </button>
  )
}

export {
  Modal,
  ModalTrigger,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalDescription,
  ModalClose,
}
