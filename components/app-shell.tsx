'use client'

import { CalendarDays, Gift, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { CalendarTab } from './calendar/calendar-tab'
import { GiftTab } from './gift/gift-tab'
import { LegalModal, type LegalDocType } from './legal/legal-modal'
import { ProTab } from './pro/pro-tab'
import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'
import { ToastProvider } from './toast'

const TABS = [
  { id: 'gift', label: 'Подбор подарка', short: 'Подбор', icon: Gift },
  { id: 'calendar', label: 'Календарь и уведомления', short: 'Календарь', icon: CalendarDays },
  { id: 'pro', label: 'История и вишлист', short: 'Идеи и история', icon: Sparkles },
] as const

type TabId = (typeof TABS)[number]['id']

export function AppShell() {
  return (
    <ToastProvider>
      <App />
    </ToastProvider>
  )
}

function App() {
  const [tab, setTab] = useState<TabId>('gift')
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null)

  return (
    <div className="min-h-dvh">
      <SiteHeader />

      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8">
        <nav aria-label="Разделы" className="overflow-x-auto">
          <div
            role="tablist"
            className="inline-flex min-w-full gap-1 rounded-full bg-card p-1.5 shadow-sm ring-1 ring-border/60 sm:min-w-0"
          >
            {TABS.map(({ id, label, icon: Icon, ...rest }) => {
              const active = tab === id
              const short = 'short' in rest ? rest.short : label
              return (
                <button
                  key={id}
                  id={`tab-${id}`}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  aria-controls={`panel-${id}`}
                  onClick={() => setTab(id)}
                  className={cn(
                    'flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-medium transition-colors sm:flex-none sm:px-5',
                    active
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  <span className="sm:hidden">{short}</span>
                  <span className="hidden sm:inline">{label}</span>
                </button>
              )
            })}
          </div>
        </nav>
      </div>

      <main
        id={`panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12"
      >
        {tab === 'gift' && <GiftTab />}
        {tab === 'calendar' && <CalendarTab />}
        {tab === 'pro' && <ProTab />}
      </main>

      <SiteFooter onOpenLegal={setLegalDoc} />

      <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />
    </div>
  )
}