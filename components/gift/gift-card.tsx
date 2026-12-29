'use client'

import { ExternalLink, Mail, Plus, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MARKETPLACES, formatPrice, type Gift } from '@/lib/gifts'
import { SafeImage } from '../safe-image'

type GiftCardProps = {
  gift: Gift
  rank: number
  reason?: string
  urgent: boolean
  onPostcard: () => void
  onAddToHistory: () => void
}

function UnbanalityScale({ value }: { value: number }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">Небанальность</span>
        <span className="font-semibold text-primary">{value}/10</span>
      </div>
      <div
        className="flex gap-1"
        role="meter"
        aria-label="Шкала небанальности"
        aria-valuemin={1}
        aria-valuemax={10}
        aria-valuenow={value}
      >
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className={i < value ? 'h-1.5 flex-1 rounded-full bg-primary' : 'h-1.5 flex-1 rounded-full bg-muted'} />
        ))}
      </div>
    </div>
  )
}

export function GiftCard({ gift, rank, reason, urgent, onPostcard, onAddToHistory }: GiftCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl bg-card shadow-sm ring-1 ring-border/60 transition-shadow hover:shadow-lg">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <SafeImage
          key={gift.id}
          image={gift.image}
          fallback={gift.fallback}
          alt={gift.title}
          className="size-full transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute top-3 left-3 flex size-10 items-center justify-center rounded-full bg-card font-serif text-lg italic font-semibold text-primary shadow">
          {rank}
        </span>
        {urgent && gift.fast && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1 text-xs font-medium text-white">
            <Zap className="size-3" aria-hidden="true" />
            Успеть сегодня
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex flex-col gap-1.5">
          <h3 className="text-pretty font-serif text-xl leading-snug">{gift.title}</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">{gift.description}</p>
        </div>
        {reason && <p className="text-xs leading-relaxed text-muted-foreground">{reason}</p>}
        <p className="font-serif text-2xl italic text-primary">
          {gift.priceAvailable === false ? 'Цена не указана' : `~ ${formatPrice(gift.price)}`}
        </p>
        <UnbanalityScale value={gift.unbanality} />

        <div className="mt-auto flex flex-col gap-3 pt-1">
          {gift.url ? (
            <a
              href={gift.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1 rounded-full border border-border px-2 py-2 text-xs font-medium transition-colors hover:border-primary hover:bg-accent hover:text-primary"
            >
              Открыть товар
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {MARKETPLACES.map((market) => (
                <a
                  key={market.id}
                  href={market.url(gift.query)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1 rounded-full border border-border px-2 py-2 text-xs font-medium transition-colors hover:border-primary hover:bg-accent hover:text-primary"
                >
                  {market.label}
                  <ExternalLink className="size-3" aria-hidden="true" />
                  <span className="sr-only">{`— искать «${gift.title}» (откроется в новой вкладке)`}</span>
                </a>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={onPostcard} className="h-10 rounded-full">
              <Mail aria-hidden="true" />
              Открытка
            </Button>
            <Button onClick={onAddToHistory} className="h-10 rounded-full hover:bg-primary/90">
              <Plus aria-hidden="true" />
              В историю
            </Button>
          </div>
        </div>
      </div>
    </article>
  )
}