'use client'

import { Gift as GiftIcon, Loader2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { GIFTS, RECIPIENTS, type Gift } from '@/lib/gifts'
import { EMPTY_ANSWERS, recommendGifts, type QuizAnswers } from '@/lib/recommend'

type RecommendOptions = NonNullable<Parameters<typeof recommendGifts>[1]>
type GiftsResponse = { source: 'gemini' | 'base'; notice?: string; items: { id: string; reason?: string }[] }
import { STORAGE_KEYS, useLocalStorage, type HistoryEntry } from '@/lib/storage'
import { useToast } from '../toast'
import { GiftCard } from './gift-card'
import { PostcardModal } from './postcard-modal'
import { QuizForm } from './quiz-form'

export function GiftTab({ isPro }: { isPro: boolean }) {
  const toast = useToast()
  const [answers, setAnswers] = useState<QuizAnswers>(EMPTY_ANSWERS)
  const [results, setResults] = useState<Gift[]>([])
  const [postcardGift, setPostcardGift] = useState<Gift | null>(null)
  const [stopList, setStopList] = useLocalStorage<string[]>(STORAGE_KEYS.stopList, [])
  const [history, setHistory] = useLocalStorage<HistoryEntry[]>(STORAGE_KEYS.history, [])
  const [antiRepeat] = useLocalStorage<boolean>(STORAGE_KEYS.antiRepeat, true)
  const resultsRef = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState(false)
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [source, setSource] = useState('')

  const antiRepeatIds = isPro && antiRepeat ? history.map((h) => h.giftId) : []

  const showResults = (gifts: Gift[]) => {
    setResults(gifts)
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const fetchGifts = async (options: RecommendOptions) => {
    if (loading) return
    setLoading(true)
    try {
      const res = await fetch('/api/gifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers, ...options }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = (await res.json()) as GiftsResponse
      const gifts = data.items.map((item) => GIFTS.find((g) => g.id === item.id)).filter((g): g is Gift => Boolean(g))
      if (gifts.length === 0) throw new Error('empty')
      setReasons(Object.fromEntries(data.items.filter((i) => i.reason).map((i) => [i.id, i.reason as string])))
      setSource(data.source === 'gemini' ? 'ИИ-подбор (Gemini) на основе проверенной базы' : data.notice ?? 'Идеи из проверенной базы')
      showResults(gifts)
    } catch {
      setReasons({})
      setSource('Сервер недоступен — идеи подобраны локально из проверенной базы')
      showResults(recommendGifts(answers, options))
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = () => {
    fetchGifts({ stopList, antiRepeatIds })
  }

  const handleAnotherWay = () => {
    const rejected = results.map((g) => g.id)
    const nextStopList = Array.from(new Set([...stopList, ...rejected]))
    const available = GIFTS.length - nextStopList.length - antiRepeatIds.length
    const finalStopList = available < 5 ? rejected : nextStopList
    setStopList(finalStopList)
    if (available < 5) toast('Идеи закончились — стоп-лист обновлён')
    const avoidInterests = Array.from(new Set(results.flatMap((g) => g.interests)))
    fetchGifts({ stopList: finalStopList, antiRepeatIds, avoidInterests })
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
    toast(isPro ? 'Добавлено в историю подарков' : 'Сохранено. История доступна в PRO')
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
            {`Ответьте на пару вопросов — и мы соберём 5 идей из базы в ${GIFTS.length} проверенных подарков с ценами и ссылками на маркетплейсы.`}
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

      <section ref={resultsRef} aria-label="Идеи подарков" aria-busy={loading} className="scroll-mt-28">
        <p aria-live="polite" className="sr-only">{loading ? 'Подбираем идеи…' : ''}</p>
        {loading && results.length === 0 ? (
          <div className="flex items-center justify-center gap-3 rounded-3xl border border-dashed border-border px-6 py-14 text-muted-foreground">
            <Loader2 className="size-5 animate-spin text-primary" aria-hidden="true" />
            Подбираем идеи…
          </div>
        ) : results.length > 0 ? (
          <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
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
