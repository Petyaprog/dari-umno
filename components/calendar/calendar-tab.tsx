'use client'

import { CalendarDays, Trash2 } from 'lucide-react'
import { useMemo } from 'react'
import { daysLabel, formatDate, getUpcomingOccasions } from '@/lib/occasions'
import { STORAGE_KEYS, useLocalStorage, type UserOccasion } from '@/lib/storage'
import { cn } from '@/lib/utils'
import { useToast } from '../toast'
import { AddOccasionForm } from './add-occasion-form'
import { NotifySettingsCard } from './notify-settings'

export function CalendarTab() {
  const toast = useToast()
  const [events, setEvents] = useLocalStorage<UserOccasion[]>(STORAGE_KEYS.events, [])
  const upcoming = useMemo(() => getUpcomingOccasions(events).slice(0, 8), [events])

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Календарь и уведомления</p>
        <h1 className="text-balance font-serif text-4xl leading-[1.1] sm:text-5xl">
          Ни одного <em className="text-primary">забытого</em> повода
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <section aria-labelledby="upcoming-title" className="rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60 sm:p-7">
          <h2 id="upcoming-title" className="mb-5 flex items-center gap-2 font-serif text-2xl italic">
            <CalendarDays className="size-5 text-primary" aria-hidden="true" />
            Ближайшие поводы
          </h2>
          <ul className="flex flex-col divide-y divide-border">
            {upcoming.map((item) => (
              <li key={item.id} className="flex items-center gap-4 py-3.5">
                <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-accent text-primary">
                  <span className="font-serif text-xl font-semibold leading-none">{item.date.getDate()}</span>
                  <span className="text-[10px] uppercase tracking-wide">
                    {new Intl.DateTimeFormat('ru-RU', { month: 'short' }).format(item.date).replace('.', '')}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{item.title}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {item.person} · {formatDate(item.date)}
                  </p>
                </div>
                <span
                  className={cn(
                    'shrink-0 rounded-full px-3 py-1 text-xs font-medium',
                    item.daysLeft <= 7 ? 'bg-gold/15 text-gold' : 'bg-muted text-muted-foreground',
                  )}
                >
                  {daysLabel(item.daysLeft)}
                </span>
                {item.custom && (
                  <button
                    type="button"
                    aria-label={`Удалить повод «${item.title}»`}
                    onClick={() => {
                      setEvents((prev) => prev.filter((e) => e.id !== item.id))
                      toast('Повод удалён')
                    }}
                    className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-col gap-6">
          <AddOccasionForm
            onAdd={(occasion) => {
              setEvents((prev) => [...prev, occasion])
              toast('Повод добавлен в календарь')
            }}
          />
          <NotifySettingsCard />
        </div>
      </div>
    </div>
  )
}
