'use client'

import { Crown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LogoMark } from './logo-mark'

type SiteHeaderProps = {
  isPro: boolean
  onBuyPro: () => void
}

export function SiteHeader({ isPro, onBuyPro }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:h-20 sm:px-6">
        <a href="#" className="flex items-center gap-3" aria-label="ДариУмно — на главную">
          <LogoMark className="size-10 sm:size-11" />
          <span className="font-serif text-xl italic font-semibold tracking-tight sm:text-2xl">ДариУмно</span>
        </a>
        {isPro ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-foreground">
            <Crown className="size-4" aria-hidden="true" />
            PRO активен
            <span className="rounded-full bg-card px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              тест
            </span>
          </span>
        ) : (
          <Button onClick={onBuyPro} className="h-10 rounded-full px-5 text-sm hover:bg-primary/90 sm:h-11 sm:px-6">
            <Crown aria-hidden="true" />
            Купить PRO
          </Button>
        )}
      </div>
    </header>
  )
}
