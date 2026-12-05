'use client'

import SafeImage from '@/components/SafeImage'
import { isPlaceholder } from '@/lib/placeholders'

interface PlaceholderImageProps {
  src: string | null | undefined
  alt: string
  fill?: boolean
  width?: number
  height?: number
  sizes?: string
  className?: string
  /** Show a small "Placeholder" badge (dev / pre-launch). Defaults to true. */
  badge?: boolean
}

/**
 * SafeImage + a visible placeholder badge. Use for service / store / hero
 * surfaces where a real Spargs photo is still coming, so the team can spot
 * every remaining placeholder at a glance. Product cards keep using
 * SafeImage directly (the raster fallback is enough there).
 */
export default function PlaceholderImage({
  src,
  alt,
  fill,
  width,
  height,
  sizes,
  className,
  badge = true,
}: PlaceholderImageProps) {
  const placeholder = isPlaceholder(src)
  return (
    <span className="relative block h-full w-full">
      <SafeImage
        src={src}
        alt={alt}
        fill={fill}
        width={width}
        height={height}
        sizes={sizes}
        className={className}
      />
      {badge && placeholder && (
        <span className="absolute bottom-2 left-2 rounded-full bg-midnight/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur">
          Placeholder
        </span>
      )}
    </span>
  )
}
