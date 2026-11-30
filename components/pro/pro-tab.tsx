'use client'

import { Crown, Heart, History, Lock, ShieldCheck, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { formatPrice } from '@/lib/gifts'
import { STORAGE_KEYS, useLocalStorage, type HistoryEntry, type WishItem } from '@/lib/storage'
import { cn } from '@/lib/utils'
import { inputClass } from '../calendar/add-occasion-form'
import { useToast } from '../toast'

const LOCKED = [
  { icon: History, title: 'История подарков', text: 'Все подарки, которые вы дарили, — с датой, ценой и получателем.' },
  { icon: ShieldCheck, title: 'Анти-повтор', text: 'Подбор не предложит то, что вы уже дарили раньше.' },
  { icon: Heart, title: 'Вишлист', text: 'Желания близких в одном месте — больше никаких догадок.' },
]

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <section className={cn('rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60 sm:p-7', className)}>{children}</section>
}

export function ProTab({ isPro, onBuyPro }: { isPro: boolean; onBuyPro: () => void }) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">PRO-функции</p>
        <h1 className="text-balance font-serif text-4xl leading-[1.1] sm:text-5xl">
          Дарите <em className="text-primary">без повторов</em>
        </h1>
      </div>
      {isPro ? <ProContent /> : <LockedContent onBuyPro={onBuyPro} />}
    </div>
  )
}

function LockedContent({ onBuyPro }: { onBuyPro: () => void }) {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {LOCKED.map(({ icon: Icon, title, text }) => (
        <Card key={title} className="relative overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none select-none blur-[5px]">
            <Icon className="mb-4 size-8 text-primary" />
            <p className="font-serif text-xl italic">{title}</p>
            <div className="mt-4 flex flex-col gap-2">
              {[80, 60, 70].map((w) => (
                <div key={w} className="h-3 rounded-full bg-muted" style={{ width: `${w}%` }} />
              ))}
            </div>
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-card/60 p-6 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Lock className="size-5" aria-hidden="true" />
            </span>
            <h2 className="font-serif text-xl italic">{title}</h2>
            <p className="text-sm text-muted-foreground">{text}</p>
            <Button onClick={onBuyPro} className="h-10 rounded-full px-5 hover:bg-primary/90">
              <Crown aria-hidden="true" />
              Купить PRO
            </Button>
          </div>
        </Card>
      ))}
    </div>
  )
}

function ProContent() {
  const toast = useToast()
  const [history, setHistory] = useLocalStorage<HistoryEntry[]>(STORAGE_KEYS.history, [])
  const [antiRepeat, setAntiRepeat] = useLocalStorage<boolean>(STORAGE_KEYS.antiRepeat, true)
  const [wishlist, setWishlist] = useLocalStorage<WishItem[]>(STORAGE_KEYS.wishlist, [])
  const [wishTitle, setWishTitle] = useState('')
  const [wishPerson, setWishPerson] = useState('')

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <Card className="lg:row-span-2">
        <h2 className="mb-5 flex items-center gap-2 font-serif text-2xl italic">
          <History className="size-5 text-primary" aria-hidden="true" />
          История подарков
        </h2>
        {history.length === 0 ? (
          <p className="rounded-2xl bg-muted p-5 text-sm text-muted-foreground">
            {'Пока пусто. Нажмите «+ В историю» на карточке подарка.'}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {history.map((entry) => (
              <li key={entry.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{entry.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {entry.recipient} · {new Date(entry.savedAt).toLocaleDateString('ru-RU')} · {formatPrice(entry.price)}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Удалить «${entry.title}» из истории`}
                  onClick={() => setHistory((prev) => prev.filter((h) => h.id !== entry.id))}
                  className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 font-serif text-2xl italic">
              <ShieldCheck className="size-5 text-primary" aria-hidden="true" />
              Анти-повтор
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {`Исключаем из подбора ${history.length} уже подаренных идей.`}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={antiRepeat}
            aria-label="Анти-повтор"
            onClick={() => setAntiRepeat(!antiRepeat)}
            className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', antiRepeat ? 'bg-primary' : 'bg-input')}
          >
            <span className={cn('absolute top-1 size-5 rounded-full bg-white shadow transition-all', antiRepeat ? 'left-6' : 'left-1')} />
          </button>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 flex items-center gap-2 font-serif text-2xl italic">
          <Heart className="size-5 text-primary" aria-hidden="true" />
          Вишлист
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!wishTitle.trim()) return
            setWishlist((prev) => [
              { id: crypto.randomUUID(), title: wishTitle.trim(), person: wishPerson.trim() || 'Я', note: '' },
              ...prev,
            ])
            setWishTitle('')
            setWishPerson('')
            toast('Добавлено в вишлист')
          }}
          className="mb-4 grid gap-2 sm:grid-cols-[1fr_8rem_auto]"
        >
          <label htmlFor="wish-title" className="sr-only">Желание</label>
          <input id="wish-title" value={wishTitle} onChange={(e) => setWishTitle(e.target.value)} placeholder="Что хочется?" className={inputClass} />
          <label htmlFor="wish-person" className="sr-only">Чьё желание</label>
          <input id="wish-person" value={wishPerson} onChange={(e) => setWishPerson(e.target.value)} placeholder="Кому" className={inputClass} />
          <Button type="submit" className="h-11 rounded-full px-5 hover:bg-primary/90">Добавить</Button>
        </form>
        {wishlist.length === 0 ? (
          <p className="text-sm text-muted-foreground">Вишлист пуст.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {wishlist.map((item) => (
              <li key={item.id} className="flex items-center gap-2 rounded-full bg-accent py-1.5 pr-1.5 pl-4 text-sm text-accent-foreground">
                <span>{item.title} <span className="text-muted-foreground">· {item.person}</span></span>
                <button
                  type="button"
                  aria-label={`Удалить «${item.title}»`}
                  onClick={() => setWishlist((prev) => prev.filter((w) => w.id !== item.id))}
                  className="flex size-6 items-center justify-center rounded-full hover:bg-card"
                >
                  <Trash2 className="size-3" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
