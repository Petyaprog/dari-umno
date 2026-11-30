import { SELLER } from '@/lib/legal'
import type { LegalDocType } from './legal/legal-modal'
import { LogoMark } from './logo-mark'

type SiteFooterProps = {
  onOpenLegal?: (doc: LegalDocType) => void
}

export function SiteFooter({ onOpenLegal }: SiteFooterProps) {
  return (
    <footer className="border-t border-border/70 bg-card/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 text-sm sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="flex items-center gap-3">
          <LogoMark className="size-9" />
          <p className="font-serif italic text-muted-foreground">ДариУмно — умный помощник по подаркам и поводам</p>
        </div>
        <address className="flex flex-col gap-1 not-italic text-muted-foreground md:text-right">
          <span className="font-medium text-foreground">{`${SELLER.fullName} · самозанятый (НПД)`}</span>
          <span>{`ИНН ${SELLER.inn}`}</span>
          <span>{`${SELLER.email} · ${SELLER.phone} · ${SELLER.telegram}`}</span>
          <span className="flex gap-4 md:justify-end">
            <a
              href="#rekvizity"
              onClick={(e) => {
                e.preventDefault()
                onOpenLegal?.('requisites')
              }}
              className="text-primary underline-offset-4 hover:underline"
            >
              Реквизиты
            </a>
            <a
              href="#oferta"
              onClick={(e) => {
                e.preventDefault()
                onOpenLegal?.('offer')
              }}
              className="text-primary underline-offset-4 hover:underline"
            >
              Публичная оферта
            </a>
          </span>
        </address>
      </div>
    </footer>
  )
}