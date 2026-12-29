'use client'

import { Gift } from 'lucide-react'
import { useState } from 'react'
import { GIFT_FALLBACK_IMAGE, unsplash } from '@/lib/gifts'
import { cn } from '@/lib/utils'

type SafeImageProps = {
  image: string
  fallback: string
  alt: string
  className?: string
}

export function SafeImage({ image, fallback, alt, className }: SafeImageProps) {
  const imageSource = (value: string) =>
    /^https?:\/\//i.test(value) || (value.startsWith('/') && !value.startsWith('//')) ? value : unsplash(value)
  const sources = [imageSource(image), imageSource(fallback), unsplash(GIFT_FALLBACK_IMAGE)]
  const [index, setIndex] = useState(0)

  if (index >= sources.length) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn('flex items-center justify-center bg-accent text-primary', className)}
      >
        <Gift className="size-12" aria-hidden="true" />
      </div>
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={sources[index]}
      src={sources[index]}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setIndex((i) => i + 1)}
      className={cn('object-cover', className)}
    />
  )
}
