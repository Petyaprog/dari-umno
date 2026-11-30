'use client'

import { useEffect } from 'react'
import { ChevronDown, FileText, UserRound, X } from 'lucide-react'
import { OFFER_SECTIONS, OFFER_UPDATED, PLANS, SELLER } from '@/lib/legal'
import { formatPrice } from '@/lib/gifts'

export type LegalDocType = 'requisites' | 'offer' | 'both' | null

const DETAILS = [
  { label: 'Исполнитель', value: SELLER.fullName },
  { label: 'Статус', value: SELLER.status },
  { label: 'ИНН', value: SELLER.inn },
  { label: 'Город', value: SELLER.city },
  { label: 'Email', value: SELLER.email },
  { label: 'Телефон', value: SELLER.phone },
  { label: 'Telegram', value: SELLER.telegram },
]

interface LegalModalProps {
  docType: LegalDocType
  onClose: () => void
}

export function LegalModal({ docType, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!docType) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [docType, onClose])

  if (!docType) return null

  const showRequisites = docType === 'requisites' || docType === 'both'
  const showOffer = docType === 'offer' || docType === 'both'

  const modalTitle =
    docType === 'requisites'
      ? 'Реквизиты самозанятого'
      : docType === 'offer'
        ? 'Публичная оферта и условия PRO'
        : 'Реквизиты и условия'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-card p-5 shadow-xl ring-1 ring-border/70 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between gap-4 border-b border-border/70 pb-4">
          <h2 id="legal-modal-title" className="font-serif text-2xl italic sm:text-3xl">
            {modalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-foreground transition-colors hover:bg-accent/80"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex flex-col gap-6">
          {showRequisites && (
            <section className="rounded-2xl bg-background/70 p-4 ring-1 ring-border/60 sm:p-5">
              <h3 className="mb-3 flex items-center gap-2 font-serif text-xl">
                <UserRound className="size-5 text-primary" aria-hidden="true" />
                Реквизиты самозанятого
              </h3>
              <dl className="flex flex-col divide-y divide-border/70 text-sm">
                {DETAILS.map((row) => (
                  <div key={row.label} className="flex flex-col gap-0.5 py-2 sm:flex-row sm:gap-4">
                    <dt className="shrink-0 text-muted-foreground sm:w-28">{row.label}</dt>
                    <dd className="font-medium">{row.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Чеки формируются в приложении «Мой налог». НДС не облагается.
              </p>
            </section>
          )}

          {showOffer && (
            <section className="rounded-2xl bg-background/70 p-4 ring-1 ring-border/60 sm:p-5">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="flex items-center gap-2 font-serif text-xl">
                  <FileText className="size-5 text-primary" aria-hidden="true" />
                  Публичная оферта и условия подписки PRO
                </h3>
                <span className="text-xs text-muted-foreground">{`Редакция от ${OFFER_UPDATED}`}</span>
              </div>

              <ul className="mb-4 grid gap-2 sm:grid-cols-2">
                {PLANS.map((plan) => (
                  <li key={plan.id} className="rounded-2xl bg-accent px-4 py-3 text-sm">
                    <span className="font-medium">{plan.title}</span>
                    <span className="block font-serif text-lg italic text-primary">
                      {`${formatPrice(plan.price)} · ${plan.period}`}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-col divide-y divide-border/70">
                {OFFER_SECTIONS.map((section) => (
                  <details key={section.title} className="group py-1">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-2.5 text-sm font-medium [&::-webkit-details-marker]:hidden">
                      {section.title}
                      <ChevronDown
                        className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>
                    <div className="flex flex-col gap-2 pb-3 text-sm leading-relaxed text-muted-foreground">
                      {section.items.map((item) => (
                        <p key={item}>{item}</p>
                      ))}
                    </div>
                  </details>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}