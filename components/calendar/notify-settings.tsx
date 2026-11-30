'use client'

import { AlertTriangle, Bell, CheckCircle2, Loader2, Mail, Save, Send, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { STORAGE_KEYS, useLocalStorage, type NotifySettings } from '@/lib/storage'
import { cn } from '@/lib/utils'
import { useToast } from '../toast'
import { inputClass } from './add-occasion-form'

const DEFAULT_SETTINGS: NotifySettings = { channel: 'telegram', telegram: '', email: '', daysBefore: 3 }

const TELEGRAM_CHAT = /^(-?\d{5,20}|@[A-Za-z][A-Za-z0-9_]{4,31})$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

type NotifyStatus = 'sent' | 'not_configured' | 'invalid_recipient' | 'error'
type NotifyResult = { status: NotifyStatus; message: string; preview: { subject: string; text: string } }

const STATUS_VIEW: Record<NotifyStatus, { title: string; icon: typeof CheckCircle2; className: string }> = {
  sent: { title: 'Доставлено', icon: CheckCircle2, className: 'border-primary/30 bg-accent text-primary' },
  not_configured: { title: 'Не отправлено: канал не настроен', icon: AlertTriangle, className: 'border-gold/40 bg-gold/10 text-gold' },
  invalid_recipient: { title: 'Не отправлено: проверьте получателя', icon: AlertTriangle, className: 'border-gold/40 bg-gold/10 text-gold' },
  error: { title: 'Ошибка отправки', icon: XCircle, className: 'border-destructive/30 bg-destructive/5 text-destructive' },
}

export function NotifySettingsCard() {
  const [saved, setSaved] = useLocalStorage<NotifySettings>(STORAGE_KEYS.notify, DEFAULT_SETTINGS)
  return <NotifyForm key={JSON.stringify(saved)} saved={saved} onSave={setSaved} />
}

function NotifyForm({ saved, onSave }: { saved: NotifySettings; onSave: (s: NotifySettings) => void }) {
  const toast = useToast()
  const [draft, setDraft] = useState<NotifySettings>(saved)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<NotifyResult | null>(null)
  const isTelegram = draft.channel === 'telegram'
  const contact = (isTelegram ? draft.telegram : draft.email).trim()
  const valid = isTelegram ? TELEGRAM_CHAT.test(contact) : EMAIL.test(contact)

  const sendTest = async () => {
    setSending(true)
    setResult(null)
    try {
      const res = await fetch('/api/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel: draft.channel, recipient: contact, daysBefore: draft.daysBefore }),
      })
      const data = (await res.json()) as NotifyResult
      setResult(data)
    } catch {
      setResult({
        status: 'error',
        message: 'Сервер уведомлений недоступен. Проверьте соединение.',
        preview: { subject: 'ДариУмно: тестовое напоминание о поводе', text: 'Превью недоступно без сервера.' },
      })
    } finally {
      setSending(false)
    }
  }

  const view = result ? STATUS_VIEW[result.status] : null

  return (
    <section aria-labelledby="notify-title" className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60 sm:p-7">
      <h2 id="notify-title" className="flex items-center gap-2 font-serif text-2xl italic">
        <Bell className="size-5 text-primary" aria-hidden="true" />
        Уведомления
      </h2>
      <div className="grid grid-cols-2 gap-2 rounded-full bg-muted p-1" role="radiogroup" aria-label="Канал уведомлений">
        {(['telegram', 'email'] as const).map((channel) => (
          <button
            key={channel}
            type="button"
            role="radio"
            aria-checked={draft.channel === channel}
            onClick={() => {
              setDraft({ ...draft, channel })
              setResult(null)
            }}
            className={cn(
              'flex items-center justify-center gap-2 rounded-full py-2 text-sm font-medium transition-colors',
              draft.channel === channel ? 'bg-card text-primary shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {channel === 'telegram' ? <Send className="size-4" aria-hidden="true" /> : <Mail className="size-4" aria-hidden="true" />}
            {channel === 'telegram' ? 'Telegram' : 'Email'}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="notify-contact" className="text-sm font-medium">
          {isTelegram ? 'Telegram chat ID' : 'Email'}
        </label>
        <input
          id="notify-contact"
          type={isTelegram ? 'text' : 'email'}
          inputMode={isTelegram ? 'text' : 'email'}
          value={isTelegram ? draft.telegram : draft.email}
          onChange={(e) => setDraft({ ...draft, [isTelegram ? 'telegram' : 'email']: e.target.value })}
          placeholder={isTelegram ? '123456789 или @канал' : 'you@example.ru'}
          aria-describedby="notify-hint"
          className={inputClass}
        />
        <p id="notify-hint" className="text-xs leading-relaxed text-muted-foreground">
          {isTelegram
            ? 'Напишите нашему боту /start, затем узнайте свой числовой ID у @userinfobot.'
            : 'На этот адрес придут напоминания о поводах.'}
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="notify-days" className="text-sm font-medium">Напоминать заранее</label>
        <select
          id="notify-days"
          value={draft.daysBefore}
          onChange={(e) => setDraft({ ...draft, daysBefore: Number(e.target.value) })}
          className={inputClass}
        >
          {[1, 3, 7, 14].map((d) => (
            <option key={d} value={d}>{`За ${d} ${d === 1 ? 'день' : d === 3 ? 'дня' : 'дней'}`}</option>
          ))}
        </select>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button
          disabled={!valid}
          onClick={() => {
            onSave(draft)
            toast('Настройки уведомлений сохранены')
          }}
          className="h-11 rounded-full hover:bg-primary/90"
        >
          <Save aria-hidden="true" />
          Сохранить
        </Button>
        <Button
          variant="outline"
          disabled={!valid || sending}
          onClick={sendTest}
          className="h-11 rounded-full border-primary/30 text-primary hover:bg-accent hover:text-primary"
        >
          {sending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
          {sending ? 'Отправляем…' : 'Отправить тест'}
        </Button>
      </div>
      {!valid && contact.length > 0 && (
        <p className="text-xs text-destructive">
          {isTelegram ? 'Укажите числовой chat ID (от 5 цифр) или @канал' : 'Введите корректный email'}
        </p>
      )}

      <div aria-live="polite">
        {result && view && (
          <div className="flex flex-col gap-3">
            <div className={cn('flex gap-3 rounded-2xl border p-3 text-sm', view.className)}>
              <view.icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">{view.title}</p>
                <p className="text-foreground/80">{result.message}</p>
              </div>
            </div>
            <figure className="rounded-2xl bg-muted p-4">
              <figcaption className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {`Превью · ${isTelegram ? 'Telegram' : 'Email'}`}
              </figcaption>
              <p className="mb-1 text-sm font-semibold">{result.preview.subject}</p>
              <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{result.preview.text}</p>
            </figure>
          </div>
        )}
      </div>
    </section>
  )
}
