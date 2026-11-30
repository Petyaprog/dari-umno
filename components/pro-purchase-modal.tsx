'use client'

import { ArrowLeft, Check, FlaskConical, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { formatPrice } from '@/lib/gifts'
import type { LegalDocType } from './legal/legal-modal'
import { PLANS, SELLER, type PlanId } from '@/lib/legal'
import type { ProOrder } from '@/lib/storage'
import { cn } from '@/lib/utils'
import { inputClass } from './calendar/add-occasion-form'
import { Modal } from './modal'

const FEATURES = [
  'История всех подаренных подарков',
  'Анти-повтор: не предложим то, что уже дарили',
  'Вишлисты близких в одном месте',
]

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

type Draft = { id: string; planId: PlanId; email: string; createdAt: string }

type ProPurchaseModalProps = {
  open: boolean
  onClose: () => void
  onConfirm: (order: ProOrder) => void
  onOpenLegal?: (doc: LegalDocType) => void
}

export function ProPurchaseModal({ open, onClose, onConfirm, onOpenLegal }: ProPurchaseModalProps) {
  const [planId, setPlanId] = useState<PlanId>('month')
  const [email, setEmail] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [draft, setDraft] = useState<Draft | null>(null)

  const plan = PLANS.find((p) => p.id === (draft?.planId ?? planId)) ?? PLANS[0]
  const emailValid = EMAIL.test(email.trim())

  const close = () => {
    setDraft(null)
    onClose()
  }

  return (
    <Modal open={open} onClose={close} title={draft ? 'Подтверждение заказа' : 'ДариУмно PRO'}>
      {draft ? (
        <div className="flex flex-col gap-5">
          <div role="note" className="flex gap-3 rounded-2xl border border-gold/40 bg-gold/10 p-4 text-sm leading-relaxed">
            <FlaskConical className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden="true" />
            <p>
              <strong className="font-semibold">Тестовое подтверждение.</strong>{' '}
              Платёжный шлюз ещё не подключён: деньги не списываются, чек не формируется. PRO будет активирован
              только в этом браузере.
            </p>
          </div>

          <dl className="flex flex-col divide-y divide-border/70 rounded-2xl bg-accent px-4 text-sm">
            {[
              ['Номер заказа', draft.id],
              ['Тариф', `${plan.title} (${plan.period})`],
              ['Сумма к оплате', formatPrice(plan.price)],
              ['Email для чека', draft.email],
              ['Исполнитель', `${SELLER.fullName}, ИНН ${SELLER.inn}`],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right font-medium">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <Button
              onClick={() => {
                onConfirm({
                  id: draft.id,
                  planId: plan.id,
                  planTitle: plan.title,
                  amount: plan.price,
                  email: draft.email,
                  createdAt: draft.createdAt,
                  confirmedAt: new Date().toISOString(),
                  paymentMode: 'test',
                })
                setDraft(null)
                setAgreed(false)
              }}
              className="h-12 flex-1 rounded-full text-base hover:bg-primary/90"
            >
              <ShieldCheck aria-hidden="true" />
              Подтвердить заказ (тест)
            </Button>
            <Button variant="ghost" onClick={() => setDraft(null)} className="h-12 rounded-full">
              <ArrowLeft aria-hidden="true" />
              Назад
            </Button>
          </div>
        </div>
      ) : (
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            if (!emailValid || !agreed) return
            setDraft({
              id: `DU-${Date.now().toString(36).toUpperCase()}`,
              planId,
              email: email.trim(),
              createdAt: new Date().toISOString(),
            })
          }}
        >
          <ul className="flex flex-col gap-2.5">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex items-start gap-2.5 text-sm">
                <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                {feature}
              </li>
            ))}
          </ul>

          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="mb-2 text-sm font-medium">Тариф</legend>
            {PLANS.map((p) => (
              <label
                key={p.id}
                className={cn(
                  'flex cursor-pointer flex-col gap-0.5 rounded-2xl border p-4 transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/30',
                  planId === p.id ? 'border-primary bg-accent' : 'border-border hover:border-primary/50',
                )}
              >
                <input
                  type="radio"
                  name="plan"
                  value={p.id}
                  checked={planId === p.id}
                  onChange={() => setPlanId(p.id)}
                  className="sr-only"
                />
                <span className="text-sm font-medium">{p.title}</span>
                <span className="font-serif text-2xl italic text-primary">{formatPrice(p.price)}</span>
                <span className="text-xs text-muted-foreground">{p.note}</span>
              </label>
            ))}
          </fieldset>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="order-email" className="text-sm font-medium">
              Email для чека
            </label>
            <input
              id="order-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.ru"
              className={inputClass}
              required
            />
          </div>

          <label className="flex cursor-pointer items-start gap-3 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span>
              Принимаю условия{' '}
              <a
                href="#oferta"
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  onOpenLegal?.('offer')
                }}
                className="text-primary underline underline-offset-4"
              >
                публичной оферты и подписки PRO
              </a>
            </span>
          </label>

          <Button
            type="submit"
            disabled={!agreed || !emailValid}
            className="h-12 w-full rounded-full text-base hover:bg-primary/90"
          >
            {`Перейти к оплате · ${formatPrice(plan.price)}`}
          </Button>
        </form>
      )}
    </Modal>
  )
}