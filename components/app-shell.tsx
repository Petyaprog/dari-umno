'use client'

import { CalendarDays, Crown, Gift } from 'lucide-react'
import { useState } from 'react'
import { STORAGE_KEYS, useLocalStorage, type ProOrder } from '@/lib/storage'
import { cn } from '@/lib/utils'
import { CalendarTab } from './calendar/calendar-tab'
import { GiftTab } from './gift/gift-tab'
import { LegalModal, type LegalDocType } from './legal/legal-modal'
import { SiteFooter } from './site-footer'
import { ProTab } from './pro/pro-tab'
import { ProPurchaseModal } from './pro-purchase-modal'
import { SiteHeader } from './site-header'
import { ToastProvider, useToast } from './toast'

const TABS = [
  { id: 'gift', label: 'Подбор подарка', short: 'Подбор', icon: Gift },
  { id: 'calendar', label: 'Календарь и уведомления', short: 'Календарь', icon: CalendarDays },
  { id: 'pro', label: 'PRO-функции', short: 'PRO', icon: Crown },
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
  const toast = useToast()
  const [tab, setTab] = useState<TabId>('gift')
  const [order, setOrder] = useLocalStorage<ProOrder | null>(STORAGE_KEYS.proOrder, null)
  const isPro = Boolean(order?.confirmedAt)
  const [buyOpen, setBuyOpen] = useState(false)
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null)

  return (
    <div className="min-h-dvh">
      <SiteHeader isPro={isPro} onBuyPro={() => setBuyOpen(true)} />

      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8">
        <nav aria-label="Разделы" className="overflow-x-auto">
          <div role="tablist" className="inline-flex min-w-full gap-1 rounded-full bg-card p-1.5 shadow-sm ring-1 ring-border/60 sm:min-w-0">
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
                    active ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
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
        {tab === 'gift' && <GiftTab isPro={isPro} />}
        {tab === 'calendar' && <CalendarTab />}
        {tab === 'pro' && <ProTab isPro={isPro} onBuyPro={() => setBuyOpen(true)} />}
      </main>

      <SiteFooter onOpenLegal={setLegalDoc} />

      <ProPurchaseModal
        open={buyOpen}
        onClose={() => setBuyOpen(false)}
        onOpenLegal={setLegalDoc}
        onConfirm={(order) => {
          setOrder(order)
          setBuyOpen(false)
          setTab('pro')
          toast(`Заказ ${order.id} подтверждён (тест) — PRO активирован`)
        }}
      />

      <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />
    </div>
  )
}