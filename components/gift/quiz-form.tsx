'use client'

import { Flame, RotateCcw, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AGES, BUDGETS, CHARACTERS, INTERESTS, RECIPIENTS } from '@/lib/gifts'
import type { QuizAnswers } from '@/lib/recommend'
import { cn } from '@/lib/utils'
import { ChipGroup } from './chip-group'

type QuizFormProps = {
  answers: QuizAnswers
  onChange: (answers: QuizAnswers) => void
  onSubmit: () => void
  onAnotherWay: () => void
  hasResults: boolean
  stopListCount: number
  onClearStopList: () => void
}

export function QuizForm({
  answers,
  onChange,
  onSubmit,
  onAnotherWay,
  hasResults,
  stopListCount,
  onClearStopList,
}: QuizFormProps) {
  const set = <K extends keyof QuizAnswers>(key: K, value: QuizAnswers[K]) =>
    onChange({ ...answers, [key]: value })

  const toggleSingle = <K extends 'recipient' | 'age' | 'budget' | 'character'>(key: K, id: QuizAnswers[K]) =>
    set(key, answers[key] === id ? (null as QuizAnswers[K]) : id)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
      className="flex flex-col gap-7 rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60 sm:p-8"
    >
      <ChipGroup
        label="Кому дарим?"
        options={RECIPIENTS}
        selected={answers.recipient ? [answers.recipient] : []}
        onToggle={(id) => toggleSingle('recipient', id)}
      />
      <div className="flex flex-col gap-2">
        <label htmlFor="occasion" className="text-sm font-semibold">
          Повод
        </label>
        <input
          id="occasion"
          value={answers.occasion}
          onChange={(e) => set('occasion', e.target.value)}
          placeholder="Например: день рождения, свадьба, 8 Марта"
          className="rounded-2xl border border-input bg-background px-4 py-3 text-sm focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/20 focus-visible:outline-none"
        />
      </div>
      <div className="grid gap-7 lg:grid-cols-2">
        <ChipGroup
          label="Возраст"
          options={AGES}
          selected={answers.age ? [answers.age] : []}
          onToggle={(id) => toggleSingle('age', id)}
        />
        <ChipGroup
          label="Бюджет"
          options={BUDGETS}
          selected={answers.budget ? [answers.budget] : []}
          onToggle={(id) => toggleSingle('budget', id)}
        />
      </div>
      <ChipGroup
        label="Интересы"
        hint="можно несколько"
        multiple
        options={INTERESTS}
        selected={answers.interests}
        onToggle={(id) =>
          set(
            'interests',
            answers.interests.includes(id) ? answers.interests.filter((i) => i !== id) : [...answers.interests, id],
          )
        }
      />
      <ChipGroup
        label="Характер"
        options={CHARACTERS}
        selected={answers.character ? [answers.character] : []}
        onToggle={(id) => toggleSingle('character', id)}
      />

      <button
        type="button"
        role="switch"
        aria-checked={answers.urgent}
        onClick={() => set('urgent', !answers.urgent)}
        className={cn(
          'flex items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-colors',
          answers.urgent ? 'border-gold/60 bg-gold/10' : 'border-border bg-background hover:bg-muted',
        )}
      >
        <span className="flex items-center gap-3">
          <span
            className={cn(
              'flex size-10 items-center justify-center rounded-full',
              answers.urgent ? 'bg-gold text-white' : 'bg-muted text-muted-foreground',
            )}
          >
            <Flame className="size-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-sm font-semibold">Горят сроки</span>
            <span className="block text-xs text-muted-foreground">
              Покажем то, что можно купить или подарить онлайн сегодня
            </span>
          </span>
        </span>
        <span
          aria-hidden="true"
          className={cn(
            'relative h-6 w-11 shrink-0 rounded-full transition-colors',
            answers.urgent ? 'bg-gold' : 'bg-input',
          )}
        >
          <span
            className={cn(
              'absolute top-0.5 size-5 rounded-full bg-white shadow transition-all',
              answers.urgent ? 'left-[22px]' : 'left-0.5',
            )}
          />
        </span>
      </button>

      <div className="flex flex-col gap-2">
        <label htmlFor="details" className="text-sm font-semibold">
          Детали и исключения
        </label>
        <textarea
          id="details"
          rows={3}
          value={answers.details}
          onChange={(e) => set('details', e.target.value)}
          placeholder="Например: любит кофе и походы, без косметики, не алкоголь"
          className="resize-none rounded-2xl border border-input bg-background px-4 py-3 text-sm leading-relaxed placeholder:text-muted-foreground/80 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/20 focus-visible:outline-none"
        />
        <p className="text-xs text-muted-foreground">
          {'Слова после «без», «не», «кроме» исключаются, остальные — усиливают совпадение.'}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" className="h-12 flex-1 rounded-full text-base hover:bg-primary/90">
          <Sparkles aria-hidden="true" />
          Подобрать 5 идей подарков
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!hasResults}
          onClick={onAnotherWay}
          className="h-12 flex-1 rounded-full border-primary/30 bg-card text-base text-primary hover:bg-accent hover:text-primary"
        >
          <RotateCcw aria-hidden="true" />
          Не то, давай в другую сторону
        </Button>
      </div>
      {stopListCount > 0 && (
        <p className="-mt-3 text-center text-xs text-muted-foreground">
          {`В стоп-листе: ${stopListCount} идей · `}
          <button type="button" onClick={onClearStopList} className="font-medium text-primary underline-offset-4 hover:underline">
            очистить
          </button>
        </p>
      )}
    </form>
  )
}
