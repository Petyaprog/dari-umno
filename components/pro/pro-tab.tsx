'use client'

import { Heart, History, ShieldCheck, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { formatPrice } from '@/lib/gifts'
import { STORAGE_KEYS, useLocalStorage, type HistoryEntry, type WishItem } from '@/lib/storage'
import { cn } from '@/lib/utils'
import { inputClass } from '../calendar/add-occasion-form'
import { useToast } from '../toast'

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60 sm:p-7', className)}>
      {children}
    </section>
  )
}

export function ProTab() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Бесплатно</p>
        <h1 className="text-balance font-serif text-4xl leading-[1.1] sm:text-5xl">
          Дарите <em className="text-primary">без повторов</em>
        </h1>
      </div>
      <ExtrasContent />
    </div>
  )
}

function ExtrasContent() {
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
            Пока пусто. Нажмите «+ В историю» на карточке подарка.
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
            className={cn(
              'relative h-7 w-12 shrink-0 rounded-full transition-colors',
              antiRepeat ? 'bg-primary' : 'bg-input',
            )}
          >
            <span
              className={cn(
                'absolute top-1 size-5 rounded-full bg-white shadow transition-all',
                antiRepeat ? 'left-6' : 'left-1',
              )}
            />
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
          <label htmlFor="wish-title" className="sr-only">
            Желание
          </label>
          <input
            id="wish-title"
            value={wishTitle}
            onChange={(e) => setWishTitle(e.target.value)}
            placeholder="Что хочется?"
            className={inputClass}
          />
          <label htmlFor="wish-person" className="sr-only">
            Чьё желание
          </label>
          <input
            id="wish-person"
            value={wishPerson}
            onChange={(e) => setWishPerson(e.target.value)}
            placeholder="Кому"
            className={inputClass}
          />
          <Button type="submit" className="h-11 rounded-full px-5 hover:bg-primary/90">
            Добавить
          </Button>
        </form>
        {wishlist.length === 0 ? (
          <p className="text-sm text-muted-foreground">Вишлист пуст.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {wishlist.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-2 rounded-full bg-accent py-1.5 pr-1.5 pl-4 text-sm text-accent-foreground"
              >
                <span>
                  {item.title} <span className="text-muted-foreground">· {item.person}</span>
                </span>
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