'use client'

/**
 * Checkbox — adapted from Shopify Polaris' Checkbox
 * (https://github.com/Shopify/polaris, MIT) to this codebase:
 *
 *   - the real <input type="checkbox"> stays in the DOM, laid invisibly over
 *     the control, so `<label>`, form submission, keyboard focus, screen
 *     readers and testing-library queries all keep native behaviour;
 *   - the painted backdrop and the checkmark are siblings driven from React
 *     state, letting the mark draw itself in with the shared motion tokens;
 *   - supports the checked / unchecked / indeterminate states, sizes and
 *     disabled styling used across the storefront and admin.
 */

import * as React from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/cn'
import { ease } from '@/lib/motion/tokens'

export type CheckboxSize = 'sm' | 'md' | 'lg'

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> {
  /** Visual control size. @defaultValue 'md' */
  size?: CheckboxSize
  /** Mixed state: renders a dash instead of a checkmark. */
  indeterminate?: boolean
}

const boxSize: Record<CheckboxSize, string> = {
  sm: 'h-3.5 w-3.5 rounded-[4px]',
  md: 'h-4 w-4 rounded-[5px]',
  lg: 'h-5 w-5 rounded-md',
}

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  {
    checked,
    defaultChecked,
    onChange,
    className,
    disabled,
    size = 'md',
    indeterminate = false,
    ...props
  },
  forwardedRef,
) {
  const [uncontrolled, setUncontrolled] = React.useState(Boolean(defaultChecked))
  const isControlled = checked !== undefined
  const isChecked = isControlled ? Boolean(checked) : uncontrolled
  const active = indeterminate || isChecked
  const reduceMotion = useReducedMotion()

  const innerRef = React.useRef<HTMLInputElement>(null)
  const setRef = React.useCallback(
    (node: HTMLInputElement | null) => {
      innerRef.current = node
      if (typeof forwardedRef === 'function') forwardedRef(node)
      else if (forwardedRef) forwardedRef.current = node
    },
    [forwardedRef],
  )

  React.useEffect(() => {
    if (innerRef.current) innerRef.current.indeterminate = indeterminate
  }, [indeterminate])

  const markTransition = React.useMemo(
    () => (reduceMotion ? { duration: 0 } : { duration: 0.2, ease: ease.apple }),
    [reduceMotion],
  )

  const boxAnimation = React.useMemo(
    () =>
      reduceMotion
        ? { scale: 1 }
        : { scale: active ? [1, 0.9, 1.04, 1] : [1, 0.94, 1] },
    [active, reduceMotion],
  )

  const boxTransition = React.useMemo(
    () =>
      reduceMotion
        ? { duration: 0 }
        : { duration: active ? 0.28 : 0.16, ease: ease.apple },
    [active, reduceMotion],
  )

  return (
    <span
      data-state={indeterminate ? 'indeterminate' : isChecked ? 'checked' : 'unchecked'}
      className={cn(
        'group/checkbox relative inline-flex shrink-0 items-center justify-center align-middle',
        boxSize[size],
        disabled && 'cursor-not-allowed',
        className,
      )}
    >
      <input
        {...props}
        ref={setRef}
        type="checkbox"
        checked={isControlled ? isChecked : undefined}
        defaultChecked={isControlled ? undefined : defaultChecked}
        disabled={disabled}
        aria-checked={indeterminate ? 'mixed' : undefined}
        onChange={(event) => {
          if (!isControlled) setUncontrolled(event.target.checked)
          onChange?.(event)
        }}
        className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer appearance-none rounded-[inherit] opacity-0 disabled:cursor-not-allowed"
      />

      {/* Painted control. Sits under the transparent input so pointer events
          still land on the real checkbox. */}
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={boxAnimation}
        transition={boxTransition}
        className={cn(
          'pointer-events-none relative grid place-items-center border-[1.5px] transition-[background-color,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
          boxSize[size],
          active
            ? 'border-primary bg-primary'
            : 'border-slate-300 bg-white peer-hover:border-primary/60 peer-hover:bg-powder',
          active && !disabled && 'peer-hover:border-primary-dark peer-hover:bg-primary-dark',
          'peer-focus-visible:border-primary peer-focus-visible:ring-4 peer-focus-visible:ring-primary/20',
          disabled && 'opacity-50',
        )}
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <motion.path
            d="M3.5 8.5L6.5 11.5L12.5 4.5"
            stroke="white"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={
              indeterminate
                ? { pathLength: 0, opacity: 0 }
                : { pathLength: isChecked ? 1 : 0, opacity: isChecked ? 1 : 0 }
            }
            transition={markTransition}
          />
          <motion.path
            d="M4.25 8H11.75"
            stroke="white"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: indeterminate ? 1 : 0, opacity: indeterminate ? 1 : 0 }}
            transition={markTransition}
          />
        </svg>
      </motion.span>
    </span>
  )
})

export { Checkbox }
export default Checkbox
