'use client'

import { LogoMark } from './logo-mark'

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:h-20 sm:px-6">
        <a href="#" className="flex items-center gap-3" aria-label="ДариУмно — на главную">
          <LogoMark className="size-10 sm:size-11" />
          <span className="font-serif text-xl italic font-semibold tracking-tight sm:text-2xl">ДариУмно</span>
        </a>
      </div>
    </header>
  )
}