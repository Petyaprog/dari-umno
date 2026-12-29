'use client'

import { Gift as GiftIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { GIFTS, RECIPIENTS, type Gift } from '@/lib/gifts'
import { loadGiftCatalog, matchGifts } from '@/lib/matchGifts'
import { EMPTY_ANSWERS, type QuizAnswers, type RecommendOptions } from '@/lib/recommend'
import { STORAGE_KEYS, useLocalStorage, type HistoryEntry } from '@/lib/storage'
import { useToast } from '../toast'
import { GiftCard } from './gift-card'
import { PostcardModal } from './postcard-modal'
import { QuizForm } from './quiz-form'

export function GiftTab() {
  const toast = useToast()
  const [answers, setAnswers] = useState<QuizAnswers>(EMPTY_ANSWERS)
  const [results, setResults] = useState<Gift[]>([])
  const [postcardGift, setPostcardGift] = useState<Gift | null>(null)
  const [stopList, setStopList] = useLocalStorage<string[]>(STORAGE_KEYS.stopList, [])
  const [history, setHistory] = useLocalStorage<HistoryEntry[]>(STORAGE_KEYS.history, [])
  const [antiRepeat] = useLocalStorage<boolean>(STORAGE_KEYS.antiRepeat, true)
  const resultsRef = useRef<HTMLDivElement>(null)
  const [catalog, setCatalog] = useState<Gift[]>(GIFTS)
  const [catalogNotice, setCatalogNotice] = useState('')
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [source, setSource] = useState('')

  const antiRepeatIds = antiRepeat ? history.map((h) => h.giftId) : []

  useEffect(() => {
    let active = true
    loadGiftCatalog()
      .then((loaded) => {
        if (active) setCatalog(loaded)
      })
      .catch(() => {
        if (active) setCatalogNotice('JSON-каталог недоступен — используется встроенный каталог.')
      })
    return () => {
      active = false
    }
  }, [])

  const showResults = (gifts: Gift[]) => {
    setResults(gifts)
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const recommend = (options: RecommendOptions) => {
    const result = matchGifts(catalog, answers, options)
    setReasons(Object.fromEntries(result.items.map(({ gift, reason }) => [gift.id, reason])))
    setSource(
      [catalogNotice, result.notice ?? `Локальный подбор из каталога (${catalog.length} идей).`]
        .filter(Boolean)
        .join(' '),
    )
    showResults(result.items.map(({ gift }) => gift))
  }

  const handleSubmit = () => {
    recommend({ stopList, antiRepeatIds })
  }

  const handleAnotherWay = () => {
    const rejected = results.map((g) => g.id)
    const nextStopList = Array.from(new Set([...stopList, ...rejected]))
    const available = catalog.length - nextStopList.length - antiRepeatIds.length
    const finalStopList = available < 5 ? rejected : nextStopList
    setStopList(finalStopList)
    if (available < 5) toast('Идеи закончились — стоп-лист обновлён')
    const avoidInterests = Array.from(new Set(results.flatMap((g) => g.interests)))
    recommend({ stopList: finalStopList, antiRepeatIds, avoidInterests })
  }

  const addToHistory = (gift: Gift) => {
    const recipientLabel = RECIPIENTS.find((r) => r.id === answers.recipient)?.label ?? 'Без получателя'
    setHistory((prev) => [
      {
        id: crypto.randomUUID(),
        giftId: gift.id,
        title: gift.title,
        price: gift.price,
        recipient: recipientLabel,
        savedAt: new Date().toISOString(),
      },
      ...prev,
    ])
    toast('Добавлено в историю подарков')
  }

  return (
    <div className="flex flex-col gap-10">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.5fr] lg:items-start">
        <div className="flex flex-col gap-4 lg:sticky lg:top-28">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Подбор подарка</p>
          <h1 className="text-balance font-serif text-4xl leading-[1.1] sm:text-5xl">
            Подарок, который <em className="text-primary">точно</em> попадёт в сердце
          </h1>
          <p className="max-w-md text-pretty leading-relaxed text-muted-foreground">
            {`Ответьте на пару вопросов — и мы подберём 5 идей из локального каталога в ${catalog.length} подарков.`}
          </p>
        </div>
        <QuizForm
          answers={answers}
          onChange={setAnswers}
          onSubmit={handleSubmit}
          onAnotherWay={handleAnotherWay}
          hasResults={results.length > 0}
          stopListCount={stopList.length}
          onClearStopList={() => {
            setStopList([])
            toast('Стоп-лист очищен')
          }}
        />
      </div>

      <section ref={resultsRef} aria-label="Идеи подарков" className="scroll-mt-28">
        {results.length > 0 ? (
          <div>
            <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-serif text-3xl italic">Ваши 5 идей</h2>
              {source && <p className="text-sm text-muted-foreground">{source}</p>}
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((gift, index) => (
                <GiftCard
                  key={gift.id}
                  gift={gift}
                  rank={index + 1}
                  reason={reasons[gift.id]}
                  urgent={answers.urgent}
                  onPostcard={() => setPostcardGift(gift)}
                  onAddToHistory={() => addToHistory(gift)}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-border px-6 py-14 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-accent text-primary">
              <GiftIcon className="size-6" aria-hidden="true" />
            </span>
            <p className="font-serif text-xl italic">Здесь появятся идеи подарков</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Заполните квиз и нажмите «Подобрать 5 идей подарков».
            </p>
          </div>
        )}
      </section>

      <PostcardModal gift={postcardGift} recipient={answers.recipient} onClose={() => setPostcardGift(null)} />
    </div>
  )
}