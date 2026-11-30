'use client'

import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import type { UserOccasion } from '@/lib/storage'

export const inputClass =
  'h-11 w-full rounded-xl border border-input bg-background px-4 text-sm placeholder:text-muted-foreground/80 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/20 focus-visible:outline-none'

export function AddOccasionForm({ onAdd }: { onAdd: (occasion: UserOccasion) => void }) {
  const [title, setTitle] = useState('')
  const [person, setPerson] = useState('')
  const [date, setDate] = useState('')
  const [yearly, setYearly] = useState(true)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!title.trim() || !date) return
        onAdd({ id: crypto.randomUUID(), title: title.trim(), person: person.trim() || 'Без имени', date, yearly })
        setTitle('')
        setPerson('')
        setDate('')
      }}
      className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60 sm:p-7"
    >
      <h2 className="font-serif text-2xl italic">Добавить свой повод</h2>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="occ-title" className="text-sm font-medium">Повод</label>
        <input id="occ-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="День рождения Ани" className={inputClass} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="occ-person" className="text-sm font-medium">Для кого</label>
          <input id="occ-person" value={person} onChange={(e) => setPerson(e.target.value)} placeholder="Сестра" className={inputClass} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="occ-date" className="text-sm font-medium">Дата</label>
          <input id="occ-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
        </div>
      </div>
      <label className="flex cursor-pointer items-center gap-3 text-sm text-muted-foreground">
        <input type="checkbox" checked={yearly} onChange={(e) => setYearly(e.target.checked)} className="size-4 accent-primary" />
        Повторять каждый год
      </label>
      <Button type="submit" className="h-11 rounded-full hover:bg-primary/90">
        <Plus aria-hidden="true" />
        Добавить повод
      </Button>
    </form>
  )
}
